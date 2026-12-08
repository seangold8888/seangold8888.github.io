"""설정값. 모두 .env 파일(또는 환경변수)에서 읽는다. 예시는 .env.example 참고."""
import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def _load_dotenv(path: Path) -> None:
    """의존성 없이 .env를 읽는다. 이미 설정된 환경변수는 덮어쓰지 않는다."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv(BASE_DIR / ".env")


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


@dataclass
class Settings:
    # --- 비서 인물 설정 ---
    owner_name: str = os.getenv("OWNER_NAME", "홍길동")
    owner_title: str = os.getenv("OWNER_TITLE", "대표님")
    business_name: str = os.getenv("BUSINESS_NAME", "")
    business_info: str = os.getenv("BUSINESS_INFO", "")  # 영업시간, 주소, 자주 묻는 질문 등 자유 기술
    assistant_voice: str = os.getenv("ASSISTANT_VOICE", "Kore")

    # --- Gemini ---
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    # Live 모델 이름은 자주 바뀐다. https://ai.google.dev/gemini-api/docs/live 에서 최신 이름을 확인해 바꿀 것.
    live_model: str = os.getenv("GEMINI_LIVE_MODEL", "gemini-2.5-flash-native-audio-preview-09-2025")
    summary_model: str = os.getenv("GEMINI_SUMMARY_MODEL", "gemini-2.5-flash")

    # --- 통화 제한 ---
    max_call_seconds: int = int(os.getenv("MAX_CALL_SECONDS", "300"))

    # --- Google 캘린더 (선택) ---
    calendar_id: str = os.getenv("GOOGLE_CALENDAR_ID", "")
    calendar_credentials: str = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "")
    timezone: str = os.getenv("TIMEZONE", "Asia/Seoul")
    work_start: str = os.getenv("WORK_START", "09:00")
    work_end: str = os.getenv("WORK_END", "18:00")
    slot_minutes: int = int(os.getenv("SLOT_MINUTES", "60"))
    work_days: str = os.getenv("WORK_DAYS", "0,1,2,3,4")  # 0=월 ... 6=일

    # --- 보고 ---
    excel_path: Path = Path(os.getenv("CALL_LOG_XLSX", str(BASE_DIR / "data" / "통화기록.xlsx")))
    slack_webhook_url: str = os.getenv("SLACK_WEBHOOK_URL", "")
    smtp_host: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
    smtp_user: str = os.getenv("SMTP_USER", "")
    smtp_password: str = os.getenv("SMTP_PASSWORD", "")  # Gmail은 '앱 비밀번호'
    report_email_to: str = os.getenv("REPORT_EMAIL_TO", "")

    # --- 서버 ---
    http_port: int = int(os.getenv("HTTP_PORT", "8080"))
    public_host: str = os.getenv("PUBLIC_HOST", "")  # Twilio용 공개 도메인 (예: phone.example.com)
    enable_twilio: bool = _bool("ENABLE_TWILIO", True)
    enable_audiosocket: bool = _bool("ENABLE_AUDIOSOCKET", True)
    audiosocket_port: int = int(os.getenv("AUDIOSOCKET_PORT", "9092"))

    @property
    def calendar_enabled(self) -> bool:
        return bool(self.calendar_id and self.calendar_credentials)


settings = Settings()


def now_local():
    """서버 시간대와 상관없이 설정된 시간대(기본 한국)의 현재 시각."""
    from datetime import datetime
    from zoneinfo import ZoneInfo
    return datetime.now(ZoneInfo(settings.timezone)).replace(tzinfo=None)
