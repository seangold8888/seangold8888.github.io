# AI 전화비서 (Gemini Live)

내 휴대폰으로 온 전화를 못 받으면, AI 비서가 대신 받아 용건을 묻고 대표님 캘린더의 빈 시간을 안내한 뒤,
통화 내용을 **엑셀 통화기록표**에 남기고 슬랙/메일로 보고합니다.

```
누군가 내 휴대폰 번호로 전화
   │  (못 받음 / 통화 중 / 꺼져 있음)
   ▼
통신사 "조건부 착신전환"  →  내 070 인터넷전화 번호
   ▼
Asterisk (070 SIP 계정에 등록된 전화 교환기, 통화 녹음)
   ▼  AudioSocket (같은 서버 안)
AI 비서 서버 (server.py)  ⇄  Gemini Live 실시간 음성 대화
   │                         ├ check_availability → Google 캘린더 빈 시간 (읽기 전용)
   │                         ├ save_call_note    → 용건 메모
   │                         └ end_call          → 인사 후 끊기
   ▼
통화 종료 → Gemini 요약 → data/통화기록.xlsx 한 줄 추가 → 슬랙·메일 보고
```

상대방은 **내 휴대폰 번호로 걸었기 때문에** 1544 같은 대행 번호를 보지 않습니다.
AI는 첫마디에 "AI 비서가 대신 받았습니다"라고 밝히고, **일정은 확정하지 않습니다** (확정은 사람이 함).

---

## 1. 준비물

| 항목 | 설명 | 대략 비용 |
|---|---|---|
| 070 인터넷전화 번호 | **SIP 계정 정보(서버주소·아이디·비밀번호)를 주는** 상품이어야 합니다. 일반 가정용 070은 전용 단말기에 묶여 SIP 정보를 안 주는 경우가 많으니, 가입 전에 "SIP 계정 발급(소프트폰/IP-PBX 연동) 가능한지" 꼭 물어보세요. | 월 수천 원~ |
| 서버 1대 | 24시간 켜져 있는 리눅스(Ubuntu 22.04/24.04). 국내 리전 클라우드 VM 권장 (지연이 짧아야 대화가 자연스러움). 2 vCPU / 2GB RAM이면 충분. | 월 1~3만 원 |
| Gemini API 키 | https://aistudio.google.com/apikey | 사용량 과금 |
| 휴대폰 착신전환 | 통신사 부가서비스(대부분 무료 가입). **전환된 통화의 통화료는 내가 부담**합니다. | 통화료 |

> 빠르게 맛만 보고 싶다면 070 대신 Twilio 해외 번호로도 붙일 수 있습니다 (아래 7번). 다만 국내 휴대폰에서 해외 번호로 착신전환하면 국제전화 요금이 나오므로 실사용은 070을 권장합니다.

## 2. 서버 설치

```bash
sudo apt update && sudo apt install -y python3-venv git asterisk
sudo git clone https://github.com/seangold8888/seangold8888.github.io /opt/repo
sudo ln -s /opt/repo/ai-phone-assistant /opt/ai-phone-assistant
cd /opt/ai-phone-assistant
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env && nano .env      # GEMINI_API_KEY, OWNER_NAME 등 입력
.venv/bin/python -m pytest -q tests    # 8 passed 가 나오면 정상
```

상시 실행 (재부팅해도 자동 시작):

```bash
sudo tee /etc/systemd/system/ai-phone.service >/dev/null <<'EOF'
[Unit]
Description=AI phone assistant
After=network-online.target asterisk.service

[Service]
WorkingDirectory=/opt/ai-phone-assistant
ExecStart=/opt/ai-phone-assistant/.venv/bin/python server.py
Restart=always

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl enable --now ai-phone
journalctl -u ai-phone -f              # 실시간 로그
```

## 3. Asterisk에 070 연결

1. `asterisk/pjsip.conf`의 `<...>` 부분을 070 사업자에게 받은 SIP 정보로 바꿔 `/etc/asterisk/pjsip.conf`에 넣습니다.
2. `asterisk/extensions.conf`를 `/etc/asterisk/extensions.conf`에 넣습니다.
3. AudioSocket·CURL 모듈이 켜져 있는지 확인 후 재시작합니다.

```bash
sudo asterisk -rx "module show like audiosocket"   # app_audiosocket.so 가 보여야 함
sudo asterisk -rx "module show like curl"          # func_curl.so
sudo systemctl restart asterisk
sudo asterisk -rx "pjsip show registrations"       # Registered 이면 성공
```

> 배포판 Asterisk에 `app_audiosocket`이 없으면 Asterisk 18 이상을 소스로 설치해야 합니다.
> 방화벽: SIP(UDP 5060)와 RTP(UDP 10000-20000)를 070 사업자 서버 방향으로 열어야 합니다.
> 8080·9092 포트는 **외부에 열지 마세요** (서버 내부 통신용).

이 단계가 끝나면 **070 번호로 직접 전화를 걸어** AI 비서가 받는지 먼저 확인하세요.

## 4. 갤럭시 휴대폰 조건부 착신전환

전화 앱 → 오른쪽 위 `⋮` → **설정** → **추가 서비스**(또는 "부가 서비스") → **착신 전환** → **음성 통화**

| 항목 | 설정 |
|---|---|
| 항상 착신 전환 | **끔** (켜면 모든 전화가 AI로 감) |
| 통화 중일 때 | 070 번호 |
| 받지 않을 때 | 070 번호 (몇 초 뒤 넘길지 선택 가능하면 15~20초) |
| 연결되지 않을 때 | 070 번호 (전원 꺼짐·비행기 모드) |

메뉴가 없거나 설정이 실패하면 통신사 고객센터(114)에 "조건부 착신전환 부가서비스"를 신청하세요.
회의 중에 AI에게 바로 넘기고 싶으면 **수신 거절** 버튼을 누르면 "통화 중" 조건으로 넘어갑니다.

## 5. 캘린더 연결 (선택)

1. Google Cloud 콘솔에서 프로젝트 생성 → **Google Calendar API 사용 설정**
2. IAM → 서비스 계정 생성 → 키(JSON) 다운로드 → 서버의 `/opt/ai-phone-assistant/service-account.json`에 저장
3. Google 캘린더 → 내 캘린더 설정 → **특정 사용자와 공유** → 서비스 계정 이메일 추가, 권한 **"모든 일정 세부정보 보기"**
4. `.env`의 `GOOGLE_CALENDAR_ID`(보통 내 Gmail 주소)와 `GOOGLE_SERVICE_ACCOUNT_JSON` 입력

AI는 빈 시간 여부만 말하고, 다른 일정의 제목·장소는 절대 말하지 않도록 지시되어 있습니다. 쓰기 권한은 주지 않습니다.

## 6. 통화기록 엑셀

`data/통화기록.xlsx` (경로는 `.env`의 `CALL_LOG_XLSX`)

| 통화일시 | 발신번호 | 이름/소속 | 용건 분류 | 요약 | 회신 필요 | 희망 회신 시간 | 희망 일정 | 긴급도 | 통화시간(초) | 처리상태 | 전체 대화 |
|---|---|---|---|---|---|---|---|---|---|---|---|

- 첫 줄 고정 + 자동 필터가 걸려 있어 "회신 필요=예", "처리상태=미처리"로 바로 거를 수 있습니다.
- **처리상태**는 드롭다운(미처리/회신완료/일정확정/보류)이라 직접 바꿔가며 관리하면 됩니다.
- 긴급도 "높음"은 빨간 굵은 글씨.
- 서버의 엑셀 파일을 **열어둔 채로 통화가 끝나면** 저장이 막히므로, 같은 폴더에 `통화기록_대기_*.json`으로 따로 남깁니다.
- PC에서 보려면 서버의 `data` 폴더를 Google Drive/OneDrive로 동기화하거나 `scp`로 내려받으세요.
- 통화 녹음 파일은 Asterisk가 `/var/spool/asterisk/monitor/`에 저장합니다.

## 7. (선택) Twilio로 빠른 테스트

070 준비 전에 동작만 확인하고 싶을 때:

1. `.env`: `ENABLE_TWILIO=true`, `PUBLIC_HOST=내도메인`, `TWILIO_AUTH_TOKEN=...`
2. 서버 앞에 HTTPS(예: Caddy, nginx + Let's Encrypt)를 두고 8080으로 프록시 (웹소켓 포함)
3. Twilio 콘솔 → 번호 → Voice "A call comes in" → Webhook `https://내도메인/twilio/voice` (POST)
4. 그 번호로 전화

## 8. 법적·보안 주의

- **통화 녹음**: 내가 당사자인 통화의 녹음은 통신비밀보호법상 허용되지만, AI가 받는다는 사실과 기록된다는 점을 첫마디에 밝히도록 해두었습니다. 이 문구는 지우지 마세요.
- **개인정보**: 통화 내용이 Google(Gemini)로 전송됩니다. 업무상 비밀유지 의무가 있는 내용(의뢰인·환자 정보 등)이 오갈 수 있다면, 유료 API(학습에 사용되지 않는 약관)를 쓰고 내부 규정을 확인하세요.
- 통화기록 엑셀과 녹음 파일은 이 저장소에 **절대 커밋하지 마세요** (공개 저장소입니다. `.gitignore`에 `data/`가 들어 있습니다).
- `.env`(API 키·비밀번호)도 커밋 금지.
- AI는 가격·계약·법률 판단을 하지 않고 "직접 답변드리도록 전달하겠습니다"라고만 하도록 되어 있습니다.

## 9. 파일 구성

| 파일 | 역할 |
|---|---|
| `server.py` | Asterisk(AudioSocket)·Twilio 연결, 서버 실행 |
| `assistant.py` | 통화 1건 ↔ Gemini Live 연결, 비서 지시문, 도구(빈 시간 조회·메모·끊기) |
| `audio.py` | 전화 음성 8kHz ↔ Gemini 16/24kHz 변환, μ-law |
| `calendar_tool.py` | Google 캘린더 빈 시간 계산 |
| `reporting.py` | 요약 → 엑셀 기록 → 슬랙·메일 |
| `asterisk/` | 070 SIP 등록·다이얼플랜 예시 |
| `tests/` | 가짜 Gemini로 통화 전 과정을 검증하는 테스트 |

## 다음 단계 아이디어

- **AI가 대신 전화 걸기(발신)**: Asterisk에서 070으로 발신 + 같은 엔진 재사용. 다만 발신번호는 070으로 표시됩니다.
  내 휴대폰 번호로 발신하려면 안드로이드 공기계(내 번호 유심 또는 듀얼넘버)를 게이트웨이로 쓰는 별도 작업이 필요합니다.
- 화이트리스트(가족·VIP 번호는 AI가 받으면 바로 문자로 알림), 영업 전화 자동 차단.
- 통화기록 엑셀을 Google Sheets로 실시간 동기화.
