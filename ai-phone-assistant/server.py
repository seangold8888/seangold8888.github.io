"""AI 전화비서 서버.

두 가지 전화 연결 방식을 지원한다.
  A) Asterisk + 070 인터넷전화(SIP)  ← 국내 번호로 운영할 때 권장
     Asterisk가 AudioSocket(TCP)으로 통화 음성을 이 서버에 넘긴다.
  B) Twilio Media Streams           ← 빠른 테스트용 (해외 번호)
     Twilio가 웹소켓으로 통화 음성을 이 서버에 넘긴다.

실행: python server.py
"""
import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import struct
import time
import uuid as uuidlib
from xml.sax.saxutils import escape

import uvicorn
from fastapi import FastAPI, Request, Response, WebSocket, WebSocketDisconnect

from assistant import CallSession
from audio import mulaw_decode, mulaw_encode
from config import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
log = logging.getLogger("server")

app = FastAPI(title="AI 전화비서")
active_calls: set[asyncio.Task] = set()


def _track(task: asyncio.Task) -> None:
    active_calls.add(task)
    task.add_done_callback(active_calls.discard)


@app.get("/health")
async def health():
    return {"ok": True, "active_calls": len(active_calls)}


# ============================================================
# A) Asterisk AudioSocket
# ============================================================
# 프로토콜: [종류 1바이트][길이 2바이트 big-endian][데이터]
AS_HANGUP, AS_UUID, AS_DTMF, AS_AUDIO, AS_ERROR = 0x00, 0x01, 0x03, 0x10, 0xFF
FRAME_BYTES = 320  # 8kHz PCM16 20ms

# 다이얼플랜이 AudioSocket 연결 직전에 /asterisk/precall 로 발신번호를 알려준다.
_pending_caller_ids: dict[str, tuple[str, float]] = {}


@app.get("/asterisk/precall")
async def asterisk_precall(uuid: str, caller: str = "", request: Request = None):
    if request and request.client and request.client.host not in ("127.0.0.1", "::1", "localhost"):
        return Response(status_code=403)
    now = time.time()
    for k, (_, t) in list(_pending_caller_ids.items()):
        if now - t > 120:
            _pending_caller_ids.pop(k, None)
    _pending_caller_ids[uuid.lower()] = (caller, now)
    return Response("OK", media_type="text/plain")


class AudioSocketLink:
    def __init__(self, writer: asyncio.StreamWriter):
        self.writer = writer
        self.out: asyncio.Queue[bytes] = asyncio.Queue()
        self.closed = False
        self._pacer = asyncio.create_task(self._pace())

    async def send_audio(self, pcm8k: bytes) -> None:
        for i in range(0, len(pcm8k), FRAME_BYTES):
            frame = pcm8k[i:i + FRAME_BYTES]
            if len(frame) < FRAME_BYTES:
                frame += b"\x00" * (FRAME_BYTES - len(frame))
            self.out.put_nowait(frame)

    async def clear(self) -> None:
        while not self.out.empty():
            self.out.get_nowait()

    async def hangup(self) -> None:
        if self.closed:
            return
        self.closed = True
        self._pacer.cancel()
        try:
            self.writer.write(struct.pack(">BH", AS_HANGUP, 0))
            await self.writer.drain()
            self.writer.close()
        except (ConnectionError, RuntimeError):
            pass

    async def _pace(self) -> None:
        """Asterisk에는 실제 재생 속도(20ms마다 1프레임)로 보낸다."""
        next_t = time.monotonic()
        while True:
            frame = await self.out.get()
            self.writer.write(struct.pack(">BH", AS_AUDIO, len(frame)) + frame)
            await self.writer.drain()
            next_t = max(next_t + 0.02, time.monotonic() - 0.06)
            await asyncio.sleep(max(0, next_t - time.monotonic()))


async def handle_audiosocket(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    link = AudioSocketLink(writer)
    session: CallSession | None = None
    try:
        while True:
            header = await reader.readexactly(3)
            kind, length = struct.unpack(">BH", header)
            payload = await reader.readexactly(length) if length else b""
            if kind == AS_UUID:
                call_id = str(uuidlib.UUID(bytes=payload))
                caller = _pending_caller_ids.pop(call_id, ("", 0))[0]
                session = CallSession(link, caller_number=caller)
                _track(asyncio.create_task(session.run()))
            elif kind == AS_AUDIO and session:
                session.feed(payload)
            elif kind in (AS_HANGUP, AS_ERROR):
                break
    except (asyncio.IncompleteReadError, ConnectionError):
        pass
    finally:
        link.closed = True
        link._pacer.cancel()
        if session:
            session.caller_hung_up()


# ============================================================
# B) Twilio Media Streams
# ============================================================
_twilio_tokens: dict[str, float] = {}


def _twilio_signature_ok(url: str, params: dict, signature: str) -> bool:
    token = os.getenv("TWILIO_AUTH_TOKEN", "")
    if not token:
        return True  # 토큰을 설정하지 않으면 검증 생략 (테스트용)
    data = url + "".join(k + params[k] for k in sorted(params))
    digest = base64.b64encode(hmac.new(token.encode(), data.encode(), hashlib.sha1).digest()).decode()
    return hmac.compare_digest(digest, signature or "")


@app.post("/twilio/voice")
async def twilio_voice(request: Request):
    form = {k: str(v) for k, v in (await request.form()).items()}
    host = settings.public_host or request.headers.get("host", "")
    if not _twilio_signature_ok(f"https://{host}/twilio/voice", form, request.headers.get("X-Twilio-Signature", "")):
        return Response(status_code=403)
    token = secrets.token_urlsafe(16)
    _twilio_tokens[token] = time.time()
    caller = escape(form.get("From", ""), {'"': "&quot;"})
    twiml = (
        '<?xml version="1.0" encoding="UTF-8"?><Response><Connect>'
        f'<Stream url="wss://{host}/twilio/stream">'
        f'<Parameter name="from" value="{caller}"/><Parameter name="token" value="{token}"/>'
        "</Stream></Connect><Hangup/></Response>"
    )
    return Response(twiml, media_type="application/xml")


class TwilioLink:
    def __init__(self, ws: WebSocket):
        self.ws = ws
        self.stream_sid = ""
        self.closed = False

    async def send_audio(self, pcm8k: bytes) -> None:
        if self.closed:
            return
        payload = base64.b64encode(mulaw_encode(pcm8k)).decode()
        await self.ws.send_text(json.dumps({"event": "media", "streamSid": self.stream_sid,
                                            "media": {"payload": payload}}))

    async def clear(self) -> None:
        if not self.closed:
            await self.ws.send_text(json.dumps({"event": "clear", "streamSid": self.stream_sid}))

    async def hangup(self) -> None:
        if not self.closed:
            self.closed = True
            await self.ws.close()  # <Connect>가 끝나면 TwiML의 <Hangup/>으로 넘어간다


@app.websocket("/twilio/stream")
async def twilio_stream(ws: WebSocket):
    await ws.accept()
    link = TwilioLink(ws)
    session: CallSession | None = None
    try:
        while True:
            msg = json.loads(await ws.receive_text())
            event = msg.get("event")
            if event == "start":
                start = msg["start"]
                params = start.get("customParameters", {})
                issued = _twilio_tokens.pop(params.get("token", ""), None)
                if issued is None or time.time() - issued > 60:
                    log.warning("Twilio 스트림 토큰 불일치, 연결 거부")
                    await ws.close()
                    return
                link.stream_sid = start["streamSid"]
                session = CallSession(link, caller_number=params.get("from", ""))
                _track(asyncio.create_task(session.run()))
            elif event == "media" and session:
                session.feed(mulaw_decode(base64.b64decode(msg["media"]["payload"])))
            elif event == "stop":
                break
    except WebSocketDisconnect:
        pass
    finally:
        link.closed = True
        if session:
            session.caller_hung_up()


# ============================================================
async def main() -> None:
    servers = []
    if settings.enable_audiosocket:
        as_server = await asyncio.start_server(handle_audiosocket, "127.0.0.1", settings.audiosocket_port)
        log.info("AudioSocket 대기 중: 127.0.0.1:%d", settings.audiosocket_port)
        servers.append(as_server.serve_forever())
    config = uvicorn.Config(app, host="0.0.0.0" if settings.enable_twilio else "127.0.0.1",
                            port=settings.http_port, log_level="info")
    servers.append(uvicorn.Server(config).serve())
    await asyncio.gather(*servers)


if __name__ == "__main__":
    asyncio.run(main())
