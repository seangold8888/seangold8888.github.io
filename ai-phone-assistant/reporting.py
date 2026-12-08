"""통화가 끝나면: 요약 -> 엑셀 통화기록에 한 줄 추가 -> (선택) 슬랙/메일 보고."""
import asyncio
import json
import logging
import smtplib
from dataclasses import dataclass, field
from datetime import datetime
from email.mime.text import MIMEText
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from config import now_local, settings

log = logging.getLogger("reporting")

COLUMNS = [
    ("통화일시", 17), ("발신번호", 15), ("이름/소속", 18), ("용건 분류", 12),
    ("요약", 50), ("회신 필요", 10), ("희망 회신 시간", 18), ("희망 일정", 22),
    ("긴급도", 8), ("통화시간(초)", 11), ("처리상태", 10), ("전체 대화", 60),
]
STATUS_OPTIONS = '"미처리,회신완료,일정확정,보류"'


@dataclass
class CallRecord:
    caller_number: str
    started_at: datetime
    ended_at: datetime | None = None
    transcript: list[tuple[str, str]] = field(default_factory=list)  # (화자, 내용)
    notes: list[dict] = field(default_factory=list)  # save_call_note 도구로 AI가 남긴 메모

    def transcript_text(self) -> str:
        return "\n".join(f"{who}: {text}" for who, text in self.transcript if text.strip())

    @property
    def duration(self) -> int:
        end = self.ended_at or now_local()
        return int((end - self.started_at).total_seconds())


SUMMARY_PROMPT = """다음은 AI 전화비서가 받은 통화 기록이다. JSON으로만 답하라.
키: caller_name(이름/소속, 모르면 ""), category(문의/예약·일정/거래처/영업·광고/기타 중 하나),
summary(대표님이 3초 안에 파악할 수 있는 1~2문장), callback_needed(true/false),
callback_time(희망 회신 시간, 없으면 ""), requested_schedule(희망 일정, 없으면 ""),
urgency(높음/보통/낮음).

AI가 통화 중 남긴 메모: {notes}

통화 기록:
{transcript}"""


def _fallback_summary(rec: CallRecord) -> dict:
    """Gemini 요약이 실패해도 AI 메모로 최소한의 기록은 남긴다."""
    note = rec.notes[-1] if rec.notes else {}
    return {
        "caller_name": note.get("caller_name", ""),
        "category": note.get("category", "기타"),
        "summary": note.get("purpose", "") or (rec.transcript_text()[:120] or "(대화 없음)"),
        "callback_needed": bool(note.get("callback_needed", True)),
        "callback_time": note.get("callback_time", ""),
        "requested_schedule": note.get("requested_schedule", ""),
        "urgency": note.get("urgency", "보통"),
    }


async def summarize(rec: CallRecord, client=None) -> dict:
    if client is None or not rec.transcript:
        return _fallback_summary(rec)
    try:
        resp = await client.aio.models.generate_content(
            model=settings.summary_model,
            contents=SUMMARY_PROMPT.format(
                notes=json.dumps(rec.notes, ensure_ascii=False), transcript=rec.transcript_text()),
            config={"response_mime_type": "application/json"},
        )
        data = json.loads(resp.text)
        return {**_fallback_summary(rec), **{k: v for k, v in data.items() if v not in (None,)}}
    except Exception as e:
        log.warning("요약 실패, 메모로 대체: %s", e)
        return _fallback_summary(rec)


_excel_lock = asyncio.Lock()


def _new_workbook(path: Path) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "통화기록"
    ws.append([c for c, _ in COLUMNS])
    header_fill = PatternFill("solid", fgColor="1F4E78")
    for i, (_, width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=i)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        ws.column_dimensions[cell.column_letter].width = width
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{ws.cell(row=1, column=len(COLUMNS)).column_letter}1"
    status_col = ws.cell(row=1, column=[c for c, _ in COLUMNS].index("처리상태") + 1).column_letter
    dv = DataValidation(type="list", formula1=STATUS_OPTIONS, allow_blank=True)
    dv.add(f"{status_col}2:{status_col}5000")
    ws.add_data_validation(dv)
    path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)


def _append_row_sync(path: Path, row: list) -> None:
    if not path.exists():
        _new_workbook(path)
    wb = load_workbook(path)
    ws = wb["통화기록"]
    ws.append(row)
    r = ws.max_row
    for c in range(1, len(COLUMNS) + 1):
        ws.cell(row=r, column=c).alignment = Alignment(vertical="top", wrap_text=True)
    if row[8] == "높음":
        ws.cell(row=r, column=9).font = Font(bold=True, color="C00000")
    ws.auto_filter.ref = f"A1:{ws.cell(row=1, column=len(COLUMNS)).column_letter}{r}"
    wb.save(path)


async def append_to_excel(rec: CallRecord, s: dict, path: Path | None = None) -> None:
    path = path or settings.excel_path
    row = [
        rec.started_at.strftime("%Y-%m-%d %H:%M"), rec.caller_number or "(번호 없음)",
        s["caller_name"], s["category"], s["summary"],
        "예" if s["callback_needed"] else "아니오", s["callback_time"], s["requested_schedule"],
        s["urgency"], rec.duration, "미처리", rec.transcript_text(),
    ]
    async with _excel_lock:
        try:
            await asyncio.to_thread(_append_row_sync, path, row)
        except PermissionError:
            # 엑셀에서 파일을 열어두면 저장이 막힌다. 기록을 잃지 않도록 옆에 따로 남긴다.
            alt = path.with_name(f"{path.stem}_대기_{rec.started_at:%Y%m%d%H%M%S}.json")
            alt.write_text(json.dumps(dict(zip([c for c, _ in COLUMNS], row)), ensure_ascii=False, indent=1),
                           encoding="utf-8")
            log.warning("엑셀 파일이 열려 있어 %s 에 임시 저장했습니다.", alt)


def format_report(rec: CallRecord, s: dict) -> str:
    lines = [
        f"📞 AI 비서 통화 보고 ({rec.started_at:%m/%d %H:%M}, {rec.duration}초)",
        f"발신: {rec.caller_number or '번호 없음'} {s['caller_name']}".rstrip(),
        f"분류: {s['category']} · 긴급도 {s['urgency']}",
        f"요약: {s['summary']}",
    ]
    if s["callback_needed"]:
        lines.append(f"회신 필요 → {s['callback_time'] or '시간 미정'}")
    if s["requested_schedule"]:
        lines.append(f"희망 일정: {s['requested_schedule']} (확정 필요)")
    return "\n".join(lines)


def _send_slack_sync(text: str) -> None:
    import requests
    requests.post(settings.slack_webhook_url, json={"text": text}, timeout=10).raise_for_status()


def _send_email_sync(subject: str, body: str) -> None:
    msg = MIMEText(body, _charset="utf-8")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_user
    msg["To"] = settings.report_email_to
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.send_message(msg)


async def report_call(rec: CallRecord, client=None) -> dict:
    s = await summarize(rec, client)
    await append_to_excel(rec, s)
    text = format_report(rec, s)
    if settings.slack_webhook_url:
        try:
            await asyncio.to_thread(_send_slack_sync, text)
        except Exception as e:
            log.warning("슬랙 보고 실패: %s", e)
    if settings.smtp_user and settings.smtp_password and settings.report_email_to:
        subject = f"[AI비서] {s['urgency']} · {s['caller_name'] or rec.caller_number} · {s['category']}"
        try:
            await asyncio.to_thread(_send_email_sync, subject, text + "\n\n---\n" + rec.transcript_text())
        except Exception as e:
            log.warning("메일 보고 실패: %s", e)
    log.info("\n%s", text)
    return s
