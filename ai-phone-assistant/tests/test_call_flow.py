"""Gemini 없이 가짜 Live 세션으로 통화 한 건을 처음부터 끝까지 돌려보는 테스트.

실행: cd ai-phone-assistant && python -m pytest -q tests
"""
import asyncio
import math
import struct
import sys
import uuid
from datetime import date, datetime, time
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
import pytest
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import audio  # noqa: E402
import calendar_tool  # noqa: E402
import reporting  # noqa: E402
from config import settings  # noqa: E402
from google.genai import types  # noqa: E402


def tone(seconds: float, rate: int, freq: float = 440.0) -> bytes:
    t = np.arange(int(seconds * rate)) / rate
    return (np.sin(2 * math.pi * freq * t) * 8000).astype("<i2").tobytes()


# ---------------- 음성 변환 ----------------
def test_mulaw_roundtrip_is_close():
    pcm = tone(0.1, 8000)
    back = np.frombuffer(audio.mulaw_decode(audio.mulaw_encode(pcm)), dtype="<i2").astype(int)
    orig = np.frombuffer(pcm, dtype="<i2").astype(int)
    assert np.max(np.abs(back - orig)) < 300  # μ-law 양자화 오차 범위


def test_mulaw_known_values():
    assert audio.mulaw_encode(struct.pack("<h", 0)) == b"\xff"
    assert audio.mulaw_decode(b"\xff") == struct.pack("<h", 0)


def test_resample_lengths():
    assert len(audio.phone_to_gemini(tone(1, 8000))) == 16000 * 2
    assert len(audio.gemini_to_phone(tone(1, 24000))) == 8000 * 2


# ---------------- 캘린더 빈 시간 계산 ----------------
def test_free_slots():
    tz = ZoneInfo("Asia/Seoul")
    day = date(2030, 1, 8)
    busy = [(datetime.combine(day, time(10, 0), tz), datetime.combine(day, time(11, 30), tz)),
            (datetime.combine(day, time(14, 0), tz), datetime.combine(day, time(15, 0), tz))]
    slots = calendar_tool.free_slots_from_busy(day, busy, tz, time(9), time(18), 60,
                                               now=datetime(2030, 1, 1, tzinfo=tz))
    assert slots == ["09:00", "12:00", "13:00", "15:00", "16:00", "17:00"]


# ---------------- 가짜 Gemini Live ----------------
def msg(**kw) -> types.LiveServerMessage:
    return types.LiveServerMessage(**kw)


def ai_says(text: str, end_turn=True):
    return [msg(server_content=types.LiveServerContent(
                model_turn=types.Content(parts=[types.Part(inline_data=types.Blob(
                    data=tone(0.3, 24000), mime_type="audio/pcm;rate=24000"))]))),
            msg(server_content=types.LiveServerContent(
                output_transcription=types.Transcription(text=text),
                turn_complete=end_turn or None))]


def caller_says(text: str):
    return msg(server_content=types.LiveServerContent(input_transcription=types.Transcription(text=text)))


def tool_call(name: str, args: dict):
    return msg(tool_call=types.LiveServerToolCall(function_calls=[
        types.FunctionCall(id=f"call-{name}", name=name, args=args)]))


class FakeLive:
    """대본대로 응답하는 가짜 Live 세션. receive()는 실제처럼 turn_complete에서 끊긴다."""

    def __init__(self):
        self.audio_in = 0
        self.tool_responses = []
        self.queue: asyncio.Queue = asyncio.Queue()
        self._script = asyncio.create_task(self._run_script())

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        self._script.cancel()

    async def send_client_content(self, **kw):
        pass

    async def send_realtime_input(self, audio=None, **kw):
        assert audio.mime_type == "audio/pcm;rate=16000"
        self.audio_in += len(audio.data)

    async def send_tool_response(self, function_responses):
        self.tool_responses.extend(function_responses)

    async def receive(self):
        while True:
            m = await self.queue.get()
            yield m
            if m.server_content and m.server_content.turn_complete:
                return

    async def _wait(self, cond):
        while not cond():
            await asyncio.sleep(0.02)

    async def _run_script(self):
        for m in ai_says("안녕하세요, 홍길동 대표님 전화입니다. 어떤 일로 연락 주셨을까요?"):
            await self.queue.put(m)
        await self._wait(lambda: self.audio_in > 16000)  # 상대방 음성이 0.5초 이상 들어올 때까지
        await self.queue.put(caller_says("김철수입니다. 다음 주 화요일에 미팅 가능할까요?"))
        await self.queue.put(tool_call("check_availability", {"date": "2030-01-08"}))
        await self._wait(lambda: len(self.tool_responses) >= 1)
        for m in ai_says("화요일은 대표님께 확인 후 연락드리겠습니다."):
            await self.queue.put(m)
        await self.queue.put(tool_call("save_call_note", {
            "caller_name": "김철수 (한빛상사)", "purpose": "다음 주 화요일 미팅 요청",
            "category": "예약·일정", "callback_needed": True, "callback_time": "오후",
            "requested_schedule": "2030-01-08 오후", "urgency": "보통"}))
        await self._wait(lambda: len(self.tool_responses) >= 2)
        await self.queue.put(tool_call("end_call", {"reason": "용건 완료"}))
        for m in ai_says("감사합니다. 좋은 하루 보내세요."):
            await self.queue.put(m)


@pytest.fixture
def tmp_excel(tmp_path, monkeypatch):
    path = tmp_path / "통화기록.xlsx"
    monkeypatch.setattr(settings, "excel_path", path)
    monkeypatch.setattr(settings, "slack_webhook_url", "")
    monkeypatch.setattr(settings, "smtp_user", "")
    return path


# ---------------- Asterisk AudioSocket 경로 전체 ----------------
def test_audiosocket_call_end_to_end(tmp_excel, monkeypatch):
    import server
    from assistant import CallSession

    fakes = []

    class TestSession(CallSession):
        def __init__(self, phone, caller_number=""):
            def connect():
                fakes.append(FakeLive())
                return fakes[-1]
            super().__init__(phone, caller_number, client=None, connect=connect)

    monkeypatch.setattr(server, "CallSession", TestSession)

    async def scenario():
        srv = await asyncio.start_server(server.handle_audiosocket, "127.0.0.1", 0)
        port = srv.sockets[0].getsockname()[1]
        call_id = uuid.uuid4()
        await server.asterisk_precall(uuid=str(call_id), caller="01012345678")

        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(struct.pack(">BH", 0x01, 16) + call_id.bytes)
        caller_pcm = tone(2.0, 8000, 220)
        got_audio, got_hangup = 0, False

        async def send_caller_audio():
            for i in range(0, len(caller_pcm), 320):
                writer.write(struct.pack(">BH", 0x10, 320) + caller_pcm[i:i + 320])
                await writer.drain()
                await asyncio.sleep(0.005)

        sender = asyncio.create_task(send_caller_audio())
        while True:
            header = await asyncio.wait_for(reader.readexactly(3), timeout=20)
            kind, length = struct.unpack(">BH", header)
            payload = await reader.readexactly(length) if length else b""
            if kind == 0x10:
                got_audio += len(payload)
            elif kind == 0x00:
                got_hangup = True
                break
        sender.cancel()
        writer.close()
        # 통화 종료 후 보고(엑셀 저장)가 끝날 때까지 대기
        for _ in range(100):
            if not server.active_calls:
                break
            await asyncio.sleep(0.05)
        srv.close()
        return got_audio, got_hangup

    got_audio, got_hangup = asyncio.run(scenario())
    assert got_hangup, "end_call 후 Asterisk에 끊기 신호가 가야 한다"
    assert got_audio >= int(0.9 * 3 * 0.3 * 8000 * 2), "AI 음성 3마디가 전화로 나가야 한다"
    assert {r.name for r in fakes[0].tool_responses} == {"check_availability", "save_call_note", "end_call"}

    ws = load_workbook(tmp_excel)["통화기록"]
    header = [c.value for c in ws[1]]
    row = dict(zip(header, [c.value for c in ws[2]]))
    assert row["발신번호"] == "01012345678"
    assert row["이름/소속"] == "김철수 (한빛상사)"
    assert row["용건 분류"] == "예약·일정"
    assert row["회신 필요"] == "예"
    assert row["처리상태"] == "미처리"
    assert "김철수입니다" in row["전체 대화"] and "AI비서:" in row["전체 대화"]


# ---------------- Twilio 경로 ----------------
def test_twilio_voice_twiml_and_stream(tmp_excel, monkeypatch):
    import base64
    import json

    from fastapi.testclient import TestClient

    import server
    from assistant import CallSession

    monkeypatch.delenv("TWILIO_AUTH_TOKEN", raising=False)

    class TestSession(CallSession):
        def __init__(self, phone, caller_number=""):
            super().__init__(phone, caller_number, client=None, connect=FakeLive)

    monkeypatch.setattr(server, "CallSession", TestSession)
    client = TestClient(server.app)
    r = client.post("/twilio/voice", data={"From": "+821012345678"}, headers={"host": "phone.example.com"})
    assert r.status_code == 200 and "wss://phone.example.com/twilio/stream" in r.text
    token = r.text.split('name="token" value="')[1].split('"')[0]

    with client.websocket_connect("/twilio/stream") as ws:
        ws.send_text(json.dumps({"event": "start", "start": {
            "streamSid": "MZ1", "callSid": "CA1",
            "customParameters": {"from": "+821012345678", "token": token}}}))
        ulaw = base64.b64encode(audio.mulaw_encode(tone(0.02, 8000))).decode()
        for _ in range(60):
            ws.send_text(json.dumps({"event": "media", "media": {"payload": ulaw}}))
        media = 0
        while True:
            try:
                m = json.loads(ws.receive_text())
            except Exception:
                break  # 서버가 통화를 끝내며 소켓을 닫음
            if m["event"] == "media":
                assert m["streamSid"] == "MZ1"
                media += 1
        assert media >= 3

    for _ in range(100):
        if tmp_excel.exists():
            break
        import time as _t
        _t.sleep(0.05)
    ws_ = load_workbook(tmp_excel)["통화기록"]
    assert ws_.cell(row=2, column=2).value == "+821012345678"


def test_twilio_rejects_bad_signature(monkeypatch):
    from fastapi.testclient import TestClient

    import server
    monkeypatch.setenv("TWILIO_AUTH_TOKEN", "secret")
    r = TestClient(server.app).post("/twilio/voice", data={"From": "+1"}, headers={"X-Twilio-Signature": "bad"})
    assert r.status_code == 403


def test_excel_locked_falls_back_to_json(tmp_excel, monkeypatch):
    def locked(*a):
        raise PermissionError
    monkeypatch.setattr(reporting, "_append_row_sync", locked)
    rec = reporting.CallRecord("010", datetime(2030, 1, 1, 9, 0), datetime(2030, 1, 1, 9, 1))
    asyncio.run(reporting.append_to_excel(rec, reporting._fallback_summary(rec)))
    assert list(tmp_excel.parent.glob("통화기록_대기_*.json"))
