"""Google 캘린더에서 빈 시간을 찾는다 (읽기 전용).

AI는 일정을 확정하지 않는다. 빈 시간을 안내하고 상대가 원하는 시간을 기록만 하면,
최종 확정은 사람이 한다(Human-in-the-loop).

설정: 서비스 계정 JSON 키를 만들고, 내 캘린더의 '특정 사용자와 공유'에
서비스 계정 이메일을 '모든 일정 세부정보 보기' 이상 권한으로 추가한다.
"""
import asyncio
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from config import settings

WEEKDAYS_KO = "월화수목금토일"


def _parse_hm(s: str) -> time:
    h, m = s.split(":")
    return time(int(h), int(m))


def free_slots_from_busy(day: date, busy: list[tuple[datetime, datetime]], tz: ZoneInfo,
                         start: time, end: time, slot_minutes: int,
                         now: datetime | None = None) -> list[str]:
    """업무시간을 slot_minutes 단위로 나눠 busy와 겹치지 않는 칸을 'HH:MM' 목록으로 돌려준다."""
    now = now or datetime.now(tz)
    cursor = datetime.combine(day, start, tz)
    stop = datetime.combine(day, end, tz)
    step = timedelta(minutes=slot_minutes)
    slots = []
    while cursor + step <= stop:
        slot_end = cursor + step
        overlaps = any(b_start < slot_end and b_end > cursor for b_start, b_end in busy)
        if not overlaps and cursor > now:
            slots.append(cursor.strftime("%H:%M"))
        cursor = slot_end
    return slots


def _query_busy_sync(day: date, tz: ZoneInfo) -> list[tuple[datetime, datetime]]:
    from google.auth.transport.requests import AuthorizedSession
    from google.oauth2 import service_account

    creds = service_account.Credentials.from_service_account_file(
        settings.calendar_credentials,
        scopes=["https://www.googleapis.com/auth/calendar.readonly"],
    )
    session = AuthorizedSession(creds)
    body = {
        "timeMin": datetime.combine(day, time(0, 0), tz).isoformat(),
        "timeMax": datetime.combine(day + timedelta(days=1), time(0, 0), tz).isoformat(),
        "timeZone": settings.timezone,
        "items": [{"id": settings.calendar_id}],
    }
    r = session.post("https://www.googleapis.com/calendar/v3/freeBusy", json=body, timeout=10)
    r.raise_for_status()
    busy = r.json()["calendars"][settings.calendar_id].get("busy", [])
    return [(datetime.fromisoformat(b["start"].replace("Z", "+00:00")),
             datetime.fromisoformat(b["end"].replace("Z", "+00:00"))) for b in busy]


async def check_availability(date_str: str) -> dict:
    """도구 함수: 'YYYY-MM-DD' 날짜의 빈 시간을 돌려준다."""
    tz = ZoneInfo(settings.timezone)
    try:
        day = date.fromisoformat(date_str)
    except ValueError:
        return {"error": "날짜 형식은 YYYY-MM-DD 여야 합니다."}

    label = f"{day.month}월 {day.day}일({WEEKDAYS_KO[day.weekday()]})"
    work_days = {int(d) for d in settings.work_days.split(",") if d.strip()}
    if day.weekday() not in work_days:
        return {"date": label, "free_slots": [], "note": "업무일이 아닙니다."}
    if not settings.calendar_enabled:
        return {"date": label, "free_slots": [],
                "note": "캘린더가 연결되지 않았습니다. 희망 일시를 여쭤 기록만 하세요."}
    try:
        busy = await asyncio.to_thread(_query_busy_sync, day, tz)
    except Exception as e:  # 네트워크·권한 오류 시 통화는 계속되어야 한다
        return {"date": label, "free_slots": [], "note": f"캘린더 조회 실패: {e}. 희망 일시만 기록하세요."}
    slots = free_slots_from_busy(day, busy, tz, _parse_hm(settings.work_start),
                                 _parse_hm(settings.work_end), settings.slot_minutes)
    return {"date": label, "free_slots": slots, "slot_minutes": settings.slot_minutes,
            "note": "가능한 시간으로 안내만 하고, 확정은 대표님이 직접 연락드린다고 말하세요."}
