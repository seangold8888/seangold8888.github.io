/* ZIZZAN Korean layer (home, parent area, mail, Family, stickers, closet, Dog Book, village, lounge, my pup).
   Runs only when <html lang="ko">. English is the source: nothing is touched in EN.
   - window.ZKo(text) returns the Korean text (or the same text in EN / when unknown).
   - DOM: one first pass, then a MutationObserver translates only nodes that were added or changed (no per-frame scans).
   - Canvas text inside #village (lounge / yard toasts and pills) goes through the same cached lookup.
   - Never translate entered values, numbers, the price, pup nicknames, math questions or saved data. Add data-noko to opt out.
     (12-19: the four default pup names Olive / Dough / Roni / Cheddar are shown in Hangul, see tr().) */
(function () {
  "use strict";
  var root = document.documentElement;
  function ko() { return root.lang === "ko"; }

  /* ---------- exact strings ---------- */
  var E = {
    "Pup Club":"강아지 클럽","Sums practised today":"오늘 연습한 문제","Practice buddy":"연습 친구",
    "Pick the right gate, grow your pup pack!":"강아지가 더 많아지는 문을 골라요!",
    "Fly up and pop the right answer!":"정답 풍선을 향해 날아가요!",
    "Answer right to build towers, save the pizza!":"문제를 풀고 탑을 세워 피자를 지켜요!",
    "Royal buddy":"왕실 친구",
    /* home */
    /* 12-19 Treasure Dig (dig.js renders its own Korean; these are the home button and the parent section label) */
    "Dig": "보물", "Treasure Dig": "보물 파기",
    "Not enough bones. Solve sums to earn more!": "뼈다귀가 모자라요. 문제를 풀어 더 모아요!",
    "Could not save. Your bones were not spent.": "저장할 수 없어서 뼈다귀를 쓰지 않았어요.",
    "Items changed. Check the price before buying.": "보관함이 바뀌었어요. 사기 전에 가격을 확인해 주세요.",
    "Take off": "벗기",
    "Could not confirm the save. Check your items and bones before trying again.": "저장 여부를 확인하지 못했어요. 다시 누르기 전에 아이템과 뼈다귀를 확인해 주세요.",
    "My stickers": "내 스티커", "Stickers": "스티커", "Pup closet": "강아지 옷장", "Closet": "옷장", "Bones": "뼈다귀", "bones": "뼈다귀",
    "Sound": "소리", "Sound on": "소리 켜짐", "Sound off": "소리 꺼짐", "Parents": "부모님", "How old are you?": "몇 살이에요?", "My age": "내 나이",
    "Practice journey": "연습 여행", "Pup Village": "강아지 마을", "Meet your pup!": "내 강아지를 만나요!", "Go": "출발", "Dog Book": "강아지 도감",
    "Close": "닫기", "Coming soon": "곧 만나요", "Delete": "지우기", "OK": "확인", "Village": "마을",
    "Pizza Parade": "피자 퍼레이드", "Pizza Top Pups": "피자 탑 퍼피", "Top Pups": "탑 퍼피", "Pizza Defenders": "피자 디펜더스", "any game": "아무 게임",
    /* parent gate + parent area */
    "Try the new question.": "새 문제를 풀어 주세요.",
    "Grown-ups only": "어른만 들어와요", "For Parents": "부모님 공간", "No ads · No tracking · No ZIZZAN account": "광고 없음 · 추적 없음 · ZIZZAN 계정 없음",
    "Progress stays on this device.": "진행 기록은 이 기기에만 저장돼요.",
    "ZIZZAN Family": "ZIZZAN 패밀리", "Lifetime": "평생 이용", "Active": "이용 중", "Unlock": "잠금 해제", "Restore purchases": "구매 복원", "Price unavailable": "가격을 불러올 수 없어요",
    "See how many questions your child solved on a later day, with up to 3 matching sums. Try an activity together and a new question tomorrow.": "틀렸다가 다른 날 맞힌 문제 수와 수식 예시를 최대 3개까지 확인하세요. 오늘은 함께 활동하고 내일은 새 문제에 도전해 보세요.",
    "Family adds pups three and four. Your first pup is free and your second costs 150 bones. All three games, growth and the basic report stay free.": "셋째와 넷째 강아지도 입양할 수 있어요. 첫째는 무료, 둘째는 뼈다귀 150개예요. 게임 세 가지와 성장, 기본 리포트는 계속 무료예요.",
    "Free": "무료", "Family": "패밀리", "Yes": "있음", "No": "없음", "All games and all 27 math steps": "모든 게임과 수학 27단계", "Weekly report": "주간 리포트", "Pups one and two": "첫째·둘째 강아지", "Pups three and four": "셋째·넷째 강아지", "Weekly guide with a task to try together": "함께 하는 활동이 담긴 주간 가이드",
    "Your first pup is free. The second costs 150 bones, earned by playing.": "첫째 강아지는 무료예요. 둘째는 놀면서 모은 뼈다귀 150개로 데려와요.",
    "Family is active. Your weekly guide and both extra adoptions are unlocked.": "패밀리를 이용 중이에요. 주간 가이드와 추가 입양 두 마리가 열렸어요.",
    "Waiting for store approval. You will not need to buy again.": "스토어 승인을 기다리고 있어요. 다시 구매하지 않아도 돼요.",
    "Purchase cancelled. No changes made.": "구매를 취소했어요. 바뀐 것은 없어요.",
    "No purchase found. Check that you are using the original store account.": "구매 내역이 없어요. 구매할 때 쓴 스토어 계정인지 확인해 주세요.",
    "The store is unavailable. Try again when connected.": "스토어에 연결할 수 없어요. 인터넷에 연결한 뒤 다시 해 보세요.",
    "Could not verify the purchase. Please try Restore purchases.": "구매를 확인하지 못했어요. 구매 복원을 눌러 보세요.",
    "One payment. No subscription. Your store will ask you to confirm.": "한 번만 결제해요. 구독이 아니에요. 스토어에서 한 번 더 확인해요.",
    "Purchases and restores are only available in the store app.": "구매와 복원은 스토어 앱에서만 할 수 있어요.",
    "Waiting for the store…": "스토어를 기다리는 중…", "Checking your purchase…": "구매를 확인하는 중…",
    "One-time purchase ·": "한 번 결제 ·",
    "Includes the weekly guide and pups three and four. Your second pup still costs 150 bones. No subscription. Restore with the same store account. Back up progress separately.": "주간 연습 가이드와 셋째·넷째 강아지가 포함돼요. 둘째는 뼈다귀 150개예요. 구독 없이 한 번만 결제해요. 같은 스토어 계정에서 구매를 복원할 수 있어요. 게임 진도는 따로 백업하세요.",
    "Parents, type BUY to continue to the store.": "부모님, 스토어로 가려면 BUY를 입력해 주세요.", "Cancel": "취소", "Continue": "계속",
    "This week": "이번 주", "Sections": "바로 가기", "Week": "이번 주", "Strengths": "잘함·연습", "Level": "단계", "Settings": "설정", "How the level moves": "단계가 바뀌는 방법", "Practice": "연습", "Thinking time": "생각하는 시간",
    "Pause Pizza Defenders while a math question is open. Turn this off for a moving challenge.": "수학 문제가 나오면 피자 디펜더스를 잠깐 멈춰요. 멈추지 않는 도전을 하려면 꺼 주세요.",
    "Thinking time: on": "생각하는 시간: 켜짐", "Thinking time: off": "생각하는 시간: 꺼짐",
    "Backup": "백업", "Backup code": "백업 코드", "Copy backup code": "백업 코드 복사", "Restore from code": "코드로 복원", "Restore": "복원",
    "Copy partial backup": "일부 제외하고 백업 코드 복사",
    "Partial backup copied. Store it where only you can access it.": "일부 답을 제외한 백업 코드를 복사했어요. 본인만 볼 수 있는 곳에 보관하세요.",
    "This is a partial backup. Select the code above and copy it.": "일부 답이 빠진 백업이에요. 위 코드를 선택해서 복사해 주세요.",
    "The answer history changed. Select Copy backup code to check it again.": "답 기록이 바뀌었어요. 백업 코드 복사를 다시 눌러 확인해 주세요.",
    "We could not verify the answers. No backup was made. Records on this device stay unchanged.": "답 기록을 확인하지 못해 백업을 만들지 않았어요. 이 기기의 기록은 그대로예요.",
    "What happened? Please do not include names, personal details or your backup code.": "어떤 일이 있었나요?\n이름 등 개인정보와 백업 코드는 보내지 마세요.",
    "The history is incomplete. These totals use readable answers only. Backup shows how many answers would be left out.": "일부 답을 읽지 못해 확인된 기록만 보여 드려요. 백업에서 제외할 답의 수를 먼저 확인할 수 있어요.",
    "We couldn't read the answer history. Keep your previous backup safe.": "답 기록을 읽을 수 없어요. 기존 백업을 따로 보관해 주세요.",
    "Go to backup": "백업으로 이동",
    "The backup code contains your child's play history. Keep it where only you can access it. Paste it here to restore pups, items and progress on a new device.": "백업 코드에는 아이의 놀이 기록이 들어 있어요. 본인만 볼 수 있는 곳에 보관하세요. 새 기기에서 여기에 붙여 넣으면 강아지, 아이템과 학습 기록이 돌아와요.",
    "Select the code above and copy it.": "위 코드를 선택해서 복사해 주세요.", "Could not make a backup on this device.": "이 기기에서는 백업을 만들지 못했어요.",
    "Paste your backup code above, then tap Restore.": "위에 백업 코드를 붙여 넣고 복원을 눌러 주세요.",
    "Restore was not confirmed. Nothing was changed.": "복원을 확인하지 않았어요. 바뀐 것은 없어요.",
    "Tap again to replace this device's progress": "한 번 더 누르면 이 기기의 기록이 바뀌어요",
    "Could not restore on this device. Nothing was changed.": "이 기기에서는 복원하지 못했어요. 바뀐 것은 없어요.",
    "Saved progress changed. Check the latest records and try again.": "저장된 기록이 바뀌었어요. 최신 기록을 확인하고 다시 시도해 주세요.",
    "Progress is in use. Try again in a moment.": "다른 창에서 기록을 사용 중이에요. 잠시 후 다시 시도해 주세요.",
    "Could not erase progress. Nothing was changed.": "기록을 지우지 못했어요. 바뀐 것은 없어요.",
    "Some progress could not be recovered. Check your saved data.": "기록 일부를 되돌리지 못했어요. 저장된 기록을 확인해 주세요.",
    "Could not restore (not enough space). Nothing was changed.": "복원하지 못했어요(저장 공간 부족). 바뀐 것은 없어요.",
    "Restored! Reloading…": "복원했어요! 다시 불러오는 중…",
    "This phone's browser is too old to open this code. Update it and try again.": "이 휴대폰의 브라우저가 오래되어 코드를 열 수 없어요. 업데이트한 뒤 다시 해 보세요.",
    "That code does not look right. Copy the whole code and try again.": "코드가 맞지 않아요. 코드 전체를 복사해서 다시 해 보세요.",
    "The code changed. Tap Restore to check it again.": "코드가 바뀌었어요. 복원을 눌러 다시 확인해 주세요.",
    "Feedback": "의견 보내기", "Email feedback": "메일로 의견 보내기",
    "Tell us what you liked or where you got stuck. The email includes the app version. Please do not send names, personal details or your backup code.": "좋았던 점이나 어려웠던 점을 알려 주세요. 메일에는 앱 버전이 포함돼요. 이름 등 개인정보와 백업 코드는 보내지 마세요.",
    "Privacy Policy": "개인정보 처리방침", "Credits & Licenses": "크레딧과 라이선스", "Reset all progress": "모든 기록 지우기",
    "Tap again to erase everything": "한 번 더 누르면 모두 지워져요", "All progress erased": "모든 기록을 지웠어요",
    /* report */
    "Math level": "수학 단계", "Easier": "더 쉽게", "Harder": "더 어렵게", "Not set yet": "아직 정해지지 않았어요",
    "Practising selected operations keeps the saved step unchanged.": "선택한 연산만 연습할 때는 저장된 단계가 그대로예요.",
    "This is the last step. Your child can keep practising here.": "마지막 단계예요. 여기서 계속 연습할 수 있어요.",
    "One correct first try here opens a closer challenge.": "이번 문제를 한 번에 맞히면 현재 단계에 더 가까운 단계로 다시 도전해요.",
    "A challenge usually opens after 5 correct first tries in a row.": "지금은 보통 5문제를 연속으로 한 번에 맞히면 도전할 수 있어요.",
    "A challenge usually opens with 9 of the last 10 questions right on the first try.": "지금은 보통 최근 10문제 중 9문제 이상을 한 번에 맞히면 도전할 수 있어요.",
    "Getting both challenge questions right on the first try moves your child up.": "도전 문제 2개를 모두 한 번에 맞히면 단계가 올라요.",
    "Extra questions count toward medals but do not change the step.": "‘한 문제 더’는 메달 기록에 들어가지만 단계 조정에는 쓰이지 않아요.",
    "Two misses in a row can bring easier practice without lowering the saved step.": "두 번 연속 틀리면 저장된 단계는 유지하고 더 쉬운 문제로 연습할 수 있어요.",
    "Turn on all practice types below to start a level check.": "단계 찾기를 시작하려면 아래 연습에서 모든 종류를 켜 주세요.",
    "Choose Level check in the village to answer 6 short questions.": "마을의 ‘단계 찾기’에서 짧은 문제 6개를 풀어요.",
    /* 12-19 curriculum choice, level check, strengths and needs */
    "Curriculum": "교육과정", "Korea": "한국", "Level check": "단계 다시 확인", "Level check in progress": "단계 확인 중",
    "Cancel level check": "단계 확인 취소", "Check the level again": "단계 다시 확인하기",
    "The level check continues in games and the village. Only the first answer to each question counts. Cancelling keeps the saved level. High scores and progress are never reset.": "게임과 마을에서 단계 찾기를 이어가요. 문제마다 첫 답만 반영해요. 취소하면 저장된 단계가 그대로 남아요. 최고 점수와 기록은 지워지지 않아요.",
    "The level check uses the first answer to each of 6 questions in games or the village. High scores and progress are never reset. Cancelling keeps the saved level.": "게임과 마을에서 푸는 6문제의 첫 답으로 단계를 다시 정해요. 최고 점수와 기록은 지워지지 않아요. 취소하면 저장된 단계가 그대로 남아요.",
    "Turn every Practice kind back on below to check the level again.": "단계를 다시 확인하려면 아래 연습에서 모든 종류를 다시 켜 주세요.",
    "Choose an age on the home screen first.": "먼저 홈 화면에서 나이를 골라 주세요.",
    "Six level-check questions set the first step. The daily adventure has a separate goal.": "단계 찾기 6문제로 처음 단계를 정해요. 오늘의 모험 목표는 따로 세요.",
    "The level check could not start.": "단계 확인을 시작하지 못했어요.", "Level check cancelled. Nothing was changed.": "단계 확인을 취소했어요. 바뀐 것은 없어요.",
    "The curriculum could not be changed.": "교육과정을 바꾸지 못했어요.",
    "Strengths and needs": "잘하는 것과 더 연습할 것", "Going well": "잘하고 있어요", "Getting there": "익히는 중이에요", "Needs practice": "연습이 더 필요해요", "Too early to say": "아직 판단하기 일러요",
    "We use the last 20 first tries at each step. After 8 tries, 85% or more counts as going well and below 65% needs practice.": "단계별로 최근 20문제의 첫 시도를 살펴봐요. 8문제 이상 풀었을 때 85% 이상이면 잘하고 있고, 65% 미만이면 연습이 더 필요해요.",
    "No step answers yet. A step is rated after 8 first tries.": "아직 단계별 기록이 없어요. 한 단계에서 처음 푼 문제가 8개가 되면 보여 드려요.",
    "Dog Book · All time": "강아지 도감 · 전체 기록", "dogs collected": "모은 강아지", "cards solved": "푼 카드", "best friends": "단짝 친구", "compare: right first try": "비교: 한 번에 정답",
    "No compare questions yet. Your child compares the weight and height of two dogs they own.": "아직 비교 문제를 풀지 않았어요. 아이가 가진 강아지 두 마리의 몸무게와 키를 비교해요.",
    "Last 7 days": "최근 7일",
    "saved answers": "저장된 응답",
    "Answer counts and accuracy use the latest 800 saved answers. Earlier practice days may be missing.": "저장된 최근 800개 응답으로 계산했어요. 실제로 연습한 날과 푼 문제는 더 많을 수 있어요.",
    "No answers recorded in the last 7 days. Dog Book practice is shown separately.": "최근 7일 동안 기록된 응답이 없어요. 강아지 도감 연습은 따로 보여 드려요.",
    "How to help": "함께 풀어 보는 방법",
    "questions": "문제", "right first try": "한 번에 정답", "games played": "플레이한 게임", "days played": "플레이한 날",
    "The game count is unavailable. Your answers are shown separately.": "플레이 횟수는 확인할 수 없어요. 문제 풀이 기록은 따로 보여 드려요.",
    "Questions each day": "날마다 푼 문제", "By type": "종류별", "Next small step": "다음 작은 목표", "Missed at least once in the last 7 days": "최근 7일에 한 번이라도 틀린 문제",
    "1 question has incomplete text. Included in totals only.": "지문이 일부만 남은 문제 1개는 합계에만 포함했어요.",
    "Today": "오늘", "Sun": "일", "Mon": "월", "Tue": "화", "Wed": "수", "Thu": "목", "Fri": "금", "Sat": "토",
    "Adding": "덧셈", "Taking away": "뺄셈", "Times": "곱셈", "Sharing (÷)": "나눗셈(÷)", "Other": "기타",
    "Adding +": "덧셈 +", "Taking away −": "뺄셈 −", "Times ×": "곱셈 ×", "Sharing ÷": "나눗셈 ÷",
    "All kinds of sums, picked for your child's age.": "아이 나이에 맞춰 모든 종류의 문제가 나와요.", "Games only ask the ticked kinds.": "게임에서 선택한 종류만 나와요.",
    "Green = 80%+ right first try · yellow = 60–79% · red = below 60%. Kept only on this device.": "초록 = 한 번에 정답 80% 이상 · 노랑 = 60–79% · 빨강 = 60% 미만. 이 기기에만 저장돼요.",
    /* skills (medals, report) */
    "Make 5": "5 만들기", "Make 9": "9 만들기", "Add & take to 9": "9까지 더하고 빼기", "Make 10": "10 만들기", "Numbers to 100": "100까지의 수", "Teen sums": "십몇 계산",
    "Two-digit + one": "두 자리 + 한 자리", "Tens & two-digit": "몇십과 두 자리 수", "Carry over 10": "받아올림", "Borrow from 10": "받아내림", "Two-digit carry": "두 자리 받아올림",
    "Two-digit borrow": "두 자리 받아내림", "Times 2·3·4·5": "곱셈 2·3·4·5단", "Times 6·7·8·9": "곱셈 6·7·8·9단", "Three-digit sums": "세 자리 계산", "Two-digit × one": "두 자리 × 한 자리",
    "Remainders": "나머지", "Fractions & big numbers": "분수와 큰 수", "Two-digit × and ÷": "두 자리 ×와 ÷", "Fraction & decimal sums": "분수와 소수 계산", "Order of operations": "계산 순서",
    "Factors & multiples": "약수와 배수", "Unlike fractions": "분모가 다른 분수", "Fraction & decimal ×, averages": "분수와 소수 ×, 평균", "Fraction & decimal ÷, percent": "분수와 소수 ÷, 백분율", "Ratios": "비와 비율",
    /* stickers */
    "My Stickers": "내 스티커", "Medals": "메달", "Page complete! Great job!": "한 쪽을 다 모았어요! 정말 멋져요!",
    "Win stars in Pizza Parade to get stickers.": "피자 퍼레이드에서 별을 따면 스티커를 받아요.",
    "3 right answers in one flight = 1 new sticker.": "한 번 비행에서 3문제 정답 = 새 스티커 1장.", "3 right answers in one game = 1 new sticker.": "한 게임에서 3문제 정답 = 새 스티커 1장.",
    "Get 9 right on your first try at one step. Up to 10 recent questions count. Finish any game to collect your medal.": "같은 단계에서 9문제를 첫 시도에 맞혀요. 최근 10문제까지만 세요. 아무 게임이나 마치면 메달을 받아요.",
    "Try a few questions to see your progress.": "문제를 풀면 여기서 연습 기록을 볼 수 있어요.",
    "Choose your age on the home screen to start.": "먼저 홈에서 나이를 골라 주세요.",
    "Reload on the home screen to open Puppy Village.": "강아지 마을을 열려면 홈에서 새로고침해 주세요.",
    "Meet my puppy": "내 강아지 만나기", "Find my level": "내 단계 찾기", "Review with my pup": "강아지와 다시 풀기",
    "Broccoli Cheese Ball": "브로콜리 치즈볼", "Carrot Cake": "당근 케이크", "Eggplant Pizza": "가지 피자", "Bone Biscuit": "뼈다귀 비스킷", "Paw Cookie": "발바닥 쿠키", "Meaty Bone": "고기 뼈다귀",
    "Heart Cookie": "하트 쿠키", "Giant Pizza": "왕 피자", "Veggie Pot": "채소 냄비", "Shiny Duck": "반짝 오리", "Bubble King": "거품 대왕", "Dream Star": "꿈나라 별", "Nightmare Cloud": "악몽 구름",
    "Sparkly Tooth": "반짝 이빨", "Captain Cavity": "충치 대장", "Toy Box": "장난감 상자", "Toy Monster": "장난감 괴물", "Neon Star": "네온 별", "Lord Boredom": "심심 대왕",
    "Pilot Olive": "조종사 Olive", "Pilot Roni": "조종사 Roni", "Pilot Cheddar": "조종사 Cheddar", "Pilot Dough": "조종사 Dough",
    "Squirrel Boss": "다람쥐 대장", "Bubble Tub": "거품 욕조", "Storm King": "폭풍 대왕", "Rival Cat": "라이벌 고양이", "Vacuum Bot": "청소 로봇", "Hair Dryer": "드라이어",
    "Grumpy Cloud": "심술 구름", "Squirrel Thief": "도둑 다람쥐", "Wise Owl": "지혜로운 부엉이", "Goblin Boss": "고블린 대장", "Troll": "트롤", "Goblin": "고블린", "Ghost": "유령",
    "Sneaky Imp": "살금살금 꼬마 도깨비", "Bat Goblin": "박쥐 고블린", "Shield Goblin": "방패 고블린",
    /* closet */
    "Pup Closet": "강아지 옷장", "Which pup": "어느 강아지", "Each pup wears its own outfit in every game. You have": "강아지마다 자기 옷을 모든 게임에서 입어요. 내 뼈다귀:",
    "Pizza recipes": "피자 레시피", "for the lounge oven: tap one to bake it next": "라운지 오븐용: 누르면 다음에 그 피자를 구워요",
    "Backward Cap": "거꾸로 모자", "Gamer Headphones": "게이머 헤드폰", "Ninja Headband": "닌자 머리띠", "Viking Helmet": "바이킹 투구", "Hero Cape": "영웅 망토", "Space Helmet": "우주 헬멧",
    "Rainbow Wings": "무지개 날개", "Golden Crown": "황금 왕관", "Pepperoni Beret": "페퍼로니 베레모", "Mushroom Cap": "버섯 모자", "Olive Headband": "올리브 머리띠", "Cheese Hat": "치즈 모자",
    "Pineapple Crown": "파인애플 왕관", "Tomato Hat": "토마토 모자", "Wearing": "입는 중", "Wear": "입기", "🍕 Pizza Defenders": "🍕 피자 디펜더스",
    "Cheese": "치즈", "Pepperoni": "페퍼로니", "Mushroom": "버섯", "Pineapple": "파인애플", "Golden Cheese": "황금 치즈",
    "Plain cheer": "기본 응원", "+5 bones after the game": "게임 뒤 뼈다귀 +5", "Stronger cheer": "더 센 응원", "Cheer lasts 2 games": "응원이 2게임 동안", "Two pups cheer": "두 마리가 응원",
    "Baking next": "다음에 구워요", "Use": "쓰기",
    /* pup mail */
    "Pup Mail": "강아지 편지", "Open!": "열어 봐!", "Letters": "편지", "Mail": "편지", "Listen": "듣기", "Open your new puppy letter": "새 강아지 편지를 열어요",
    "Pup Mail. Five right answers earn a letter.": "강아지 편지. 다섯 문제를 맞히면 편지가 와요.",
    "Get 5 right on the first try": "한 번에 5문제 맞히기", "Earn a puppy letter in any game. Take a break and keep your stars.": "어느 게임에서든 강아지 편지를 받을 수 있어요. 쉬었다 와도 별은 그대로예요.",
    "Choose my age": "내 나이 고르기", "Play Number Fetch": "숫자 공놀이 하기", "Meet my pup": "내 강아지 만나기", "Older letter": "이전 편지", "Newer letter": "다음 편지",
    "A different friend writes each day you finish. Meet all 30!": "문제를 다 푼 날마다 다른 친구가 편지를 써요. 30마리를 모두 만나요!",
    "Your letter is here! Play again another day for more mail.": "편지가 도착했어요! 다른 날 또 놀면 편지가 더 와요.",
    "I heard a crumb fall in the kitchen. These big ears catch everything!": "부엌에서 과자 부스러기 떨어지는 소리를 들었어. 내 큰 귀는 뭐든 다 들어!",
    "A little cloud followed me home. It was my reflection in a puddle!": "작은 구름이 집까지 따라왔어. 알고 보니 물웅덩이에 비친 나였지 뭐야!",
    "I dug a tiny tunnel under the blanket. Meet me on the other side!": "이불 밑에 작은 굴을 팠어. 반대쪽에서 만나자!",
    "My tail is a little cinnamon roll. What shape is yours?": "내 꼬리는 작은 시나몬 롤 같아. 네 꼬리는 무슨 모양이야?",
    "A leaf got stuck in my curls. I wore it like a crown.": "곱슬털에 나뭇잎이 붙었어. 왕관처럼 쓰고 다녔지.",
    "I followed a delicious smell all the way back to my own bowl.": "맛있는 냄새를 쭉 따라갔더니 내 밥그릇이었어.",
    "Both ears went swimming in my water bowl today. Splash!": "오늘 두 귀가 물그릇에서 수영을 했어. 첨벙!",
    "I saved a surprise in my beard. It was a noodle.": "수염 속에 깜짝 선물을 숨겨 놨어. 국수 한 가닥이었어.",
    "I tried to sing your name. It came out as a yodel!": "네 이름을 노래로 불러 봤어. 요들송이 되어 버렸지 뭐야!",
    "My nose made a little heart on the window. I left it there for you.": "내 코가 창문에 작은 하트를 찍었어. 너 보라고 그대로 뒀어.",
    "I tried to count my spots. Can you help me with the ones on my back?": "내 점을 세어 보려고 했어. 등에 있는 점은 네가 세어 줄래?",
    "I shook after a swim. Now everyone else is wet too!": "수영하고 나서 몸을 털었어. 이제 모두 다 젖었어!",
    "I swept the porch with my tail. Then the wind brought all the leaves back!": "꼬리로 현관을 쓸었어. 그런데 바람이 나뭇잎을 다 도로 가져왔어!",
    "I challenged my shadow to a race. We tied!": "내 그림자랑 달리기 시합을 했어. 비겼어!",
    "My ears saw the sunrise first. I was still asleep.": "내 귀가 먼저 해돋이를 봤어. 나는 아직 자고 있었거든.",
    "I got all the sheep home. Even the one pretending to be a rock!": "양들을 모두 집에 데려왔어. 바위인 척하던 양까지!",
    "The grass was taller than me. Did you see my ears go by?": "풀이 나보다 더 컸어. 내 귀가 지나가는 거 봤어?",
    "A tiny bird tried to borrow some of my fluff for a nest.": "작은 새가 둥지를 짓겠다고 내 솜털을 빌려 가려고 했어.",
    "I lined up my balls by color. The red one keeps rolling away!": "공을 색깔별로 줄 세웠어. 빨간 공이 자꾸 굴러가!",
    "I checked every corner of the garden. Your favourite ball is safe!": "정원 구석구석을 살펴봤어. 네가 제일 좋아하는 공은 무사해!",
    "I carried our picnic up the hill. You bring the blanket!": "소풍 도시락을 언덕 위까지 날랐어. 돗자리는 네가 가져와!",
    "I pulled the sled up the hill. Ready to ride down together?": "썰매를 언덕 위로 끌고 왔어. 같이 타고 내려갈 준비됐어?",
    "I smiled at a snowman. He smiled right back!": "눈사람한테 웃어 줬어. 눈사람도 나한테 웃어 줬어!",
    "I took one giant step over the puddle. My back paws missed!": "물웅덩이를 크게 한 걸음에 넘었어. 뒷발은 못 넘었지만!",
    "I paddled out to fetch a stick. I came back with a whole branch!": "헤엄쳐서 막대기를 가지러 갔어. 커다란 나뭇가지를 통째로 물고 왔지!",
    "I heard a rustle by the gate. A sparrow was hopping in my paw prints!": "대문 옆에서 바스락 소리가 났어. 참새가 내 발자국 위를 콩콩 뛰고 있었어!",
    "I chased my curly tail. It knew every turn I was going to make!": "돌돌 말린 내 꼬리를 쫓아갔어. 내가 어디로 돌지 꼬리가 다 알더라!",
    "I curled my tail over my nose for a cozy nap. Sweet dreams!": "꼬리로 코를 덮고 포근하게 낮잠을 잤어. 좋은 꿈 꿔!",
    "I stuck out my dark tongue at the mirror. Another pup did it too!": "거울 보고 까만 혀를 쏙 내밀었어. 다른 강아지도 똑같이 하더라!",
    "I crawled under the sofa. Good news! I found your missing sock.": "소파 밑으로 기어 들어갔어. 좋은 소식! 네 잃어버린 양말을 찾았어.",
    /* weekly guide */
    "Weekly practice guide": "주간 연습 가이드", "See a sample": "예시 보기", "Example · Got it later!": "예시 · 나중에 해냈어요!",
    "Family shows what clicked on a later day and suggests a short activity to try together.": "패밀리는 며칠 뒤에 이해한 문제를 보여 주고, 함께 해 볼 짧은 활동을 알려 드려요.",
    "8 − 3 was tricky on Monday. Right first try on Thursday.": "8 − 3이 월요일에는 어려웠어요. 목요일에는 한 번에 맞혔어요.",
    "Try subtraction with toys. Start with 8, hide 3, then ask how many are left.": "장난감으로 뺄셈을 해 보세요. 8개에서 3개를 숨기고 몇 개가 남았는지 물어보세요.",
    "Gold marks practice. Today is on the right.": "금색은 연습한 날이에요. 오른쪽 끝이 오늘이에요.", "No answers yet": "아직 푼 문제가 없어요",
    "Got it on a later day": "다른 날 해낸 문제", "Try together": "함께 해 보세요",
    "Ask your child to teach you one answer they got right.": "아이가 맞힌 문제 하나를 부모님께 설명해 달라고 해 보세요.", "Play one short round together.": "짧게 한 판 같이 해 보세요.",
    "Based on the latest 800 answers.": "최근 800문제를 바탕으로 했어요.",
    "Addition": "덧셈", "Subtraction": "뺄셈", "Multiplication": "곱셈", "Division": "나눗셈",
    "Put 6 toys with 5 more. How many now? (11)": "장난감 6개에 5개를 더 놓아요. 모두 몇 개일까요? (11)", "Take 3 toys away from 8. How many are left? (5)": "장난감 8개에서 3개를 치워요. 몇 개가 남을까요? (5)",
    "Count the paws on 4 dogs. (16)": "강아지 4마리의 발을 세어 보세요. (16)", "Share 12 treats equally among 3 pups. (4 each)": "간식 12개를 강아지 3마리에게 똑같이 나눠 주세요. (4개씩)",
    "Add 38 and 27 by making 40 first. (65)": "40을 먼저 만들어서 38과 27을 더해 보세요. (65)", "Count up from 37 to 62. How far is it? (25)": "37에서 62까지 세어 올라가요. 얼마나 차이 날까요? (25)",
    "Work out 7 × 8 as 5 × 8 plus 2 × 8. (56)": "7 × 8을 5 × 8과 2 × 8의 합으로 구해 보세요. (56)", "Split 72 biscuits into 8 equal bags. (9 each)": "비스킷 72개를 8봉지에 똑같이 담아 보세요. (9개씩)",
    /* pup club */
    "My Pup Club": "내 강아지 클럽", "Close pup club": "강아지 클럽 닫기", "Choose your practice buddy": "연습 친구를 골라요", "Try 3 sums in each game to earn its badge.": "게임마다 3문제를 풀면 배지를 받아요.",
    "My story": "내 이야기", "New friend": "새 친구", "Explorer": "탐험가", "Adventurer": "모험가", "Superstar": "슈퍼스타", "Royal card unlocked!": "로열 카드가 열렸어요!", "New reward!": "새 선물!",
    "Royal buddy": "로열 친구", "Friend": "친구", "All badges earned!": "배지를 모두 모았어요!", "Every try counts.": "해 보는 것만으로도 멋져요.", "Collect all 3 badges.": "배지 3개를 모두 모아요.",
    "Pup level": "강아지 레벨", "Earned!": "받았어요!", "Try another buddy whenever you like.": "언제든 다른 친구와도 해 봐요.",
    "Reach level 4 and collect all 3 badges for a royal card.": "레벨 4가 되고 배지 3개를 모으면 로열 카드를 받아요.", "Can't save on this device.": "이 기기에는 저장할 수 없어요.",
    "Sums practised today": "오늘 연습한 문제", "Parade": "퍼레이드", "Pilot": "조종사", "Defenders": "디펜더스", "Flight": "비행", "Defense": "방어",
    /* village */
    "Tap a pup to pet it or tap the grass to throw a ball. Press enter to play fetch.": "강아지를 눌러 쓰다듬거나 잔디를 눌러 공을 던져요. 엔터를 누르면 공놀이를 해요.",
    "Pet Olive or throw the ball on the lawn. Press Enter to throw.": "Olive를 쓰다듬거나 잔디밭에 공을 던져요. 엔터를 누르면 던져요.",
    "3D Village": "3D 마을", "Pizza Street": "피자 골목", "More to do": "더 할 일", "More": "더 보기", "Games: go to the game list": "게임: 게임 목록으로 가기", "Games": "게임", "3D view": "3D 보기", "Reset camera": "카메라 처음으로", "Zoom in or out": "확대 또는 축소",
    "Tap a pup or toss a ball!": "강아지를 누르거나 공을 던져요!", "My pup": "내 강아지", "My village": "내 마을", "Pet": "쓰다듬기", "Revenge Pizza": "다시 도전 피자", "Number Fetch": "숫자 공놀이",
    "Throw": "던지기", "Pup tricks": "강아지 재주", "Trick moves": "재주 동작", "Jump": "점프", "Spin": "빙글", "Happy": "신나", "Nap": "낮잠", "Bow": "인사", "Wag": "꼬리 흔들기", "Weave": "지그재그", "Sit": "앉아",
    "Almost! Watch again. The glowing button will help.": "한 번 더 봐요. 밝아진 버튼이 힌트예요.",
    "Could not save the trick. Try again later.": "재주를 저장하지 못했어요. 나중에 다시 해 봐요.",
    "Watch again": "다시 보기", "Done": "완료", "Decorate": "꾸미기", "House": "집", "Play": "놀이", "Garden": "정원", "Choose a decoration": "장식을 골라요", "Pick the answer": "정답을 골라요",
    "Beach hut": "바닷가 오두막", "Pizza shop": "피자 가게", "Castle": "성", "Slide": "미끄럼틀", "Tree house": "나무 위의 집", "Carousel": "회전목마", "Daisies": "데이지꽃", "Fountain": "분수", "Star tree": "별 나무",
    "Pizza Lounge": "피자 라운지", "Drag a treat!": "간식을 끌어 줘요!", "Free play": "자유 놀이",
    "Find the right ball!": "정답 공을 찾아요!", "Drag to look · Tap to play": "끌어서 둘러보기 · 눌러서 놀기",
    "Got it! Next one is a bit easier.": "좋아요! 다음은 조금 더 쉬워요.", "⭐ Level check": "⭐ 단계 찾기",
    "Keep going! Pick the right ball.": "계속해요! 정답 공을 골라요.", "Join the pack! 6 quick sums so the games fit you.": "우리 팀에 들어와요! 짧은 문제 6개를 풀면 게임이 나에게 딱 맞아져요.",
    "🔥 Burnt pizza!": "🔥 탄 피자!", "✨ Golden pizza!": "✨ 황금 피자!",
    "Try this one again.": "이 문제를 다시 풀어 봐요.", "Take your time.": "천천히 풀어 봐요.",
    "Fixed! A golden pizza! +5 bones": "고쳤어요! 황금 피자예요! 뼈다귀 +5", "Got it! Keep practicing.": "맞혔어요! 계속 연습해요.",
    "Get 3 stars to win a golden ball!": "별 3개를 모으면 황금 공을 받아요!", "Great fetch! Saving is off.": "잘 잡았어요! 저장은 꺼져 있어요.", "You won the golden ball!": "황금 공을 받았어요!",
    "Three stars! Great fetch!": "별 세 개! 잘 잡았어요!", "Golden ball + 1 pizza slice! Tap the floor.": "황금 공 + 피자 한 조각! 바닥을 눌러요.", "Golden ball unlocked! Tap the floor.": "황금 공이 열렸어요! 바닥을 눌러요.",
    "Three stars! +1 pizza slice for the oven.": "별 세 개! 오븐에 넣을 피자 한 조각 +1.", "Three stars! Tap the floor to play.": "별 세 개! 바닥을 눌러 놀아요.",
    "Your golden ball is ready!": "황금 공이 준비됐어요!", "Earn a golden ball with 3 stars!": "별 3개로 황금 공을 받아요!", "All three unlocked! Pick your favorite.": "세 개 모두 열렸어요! 마음에 드는 걸 골라요.",
    "Ready for this visit. Saving is off.": "이번에만 쓸 수 있어요. 저장은 꺼져 있어요.", "Pictures unavailable. Close and try again.": "그림을 불러오지 못했어요. 닫았다가 다시 해 보세요.",
    "+ Teach": "+ 가르치기", "Olive wants 5 yummy answers for a treat!": "Olive가 간식으로 맛있는 정답 5개를 원해요!", "Dough needs 5 strong answers to guard the shop!": "Dough가 가게를 지키려면 튼튼한 정답 5개가 필요해요!",
    "Roni is too fast! Catch 5 answers with me!": "Roni는 너무 빨라요! 같이 정답 5개를 잡아요!", "Cheddar lost 5 balls! Solve 5 sums to find them!": "Cheddar가 공 5개를 잃어버렸어요! 5문제 풀어 찾아 줄래요?",
    "adding": "덧셈", "taking away": "뺄셈", "times": "곱셈", "sharing": "나눗셈",
    /* lounge + yard (canvas) */
    "Shh… they’re napping. Tap to wake them!": "쉿… 낮잠 자고 있어요. 눌러서 깨워요!", "Tap to bake!": "눌러서 구워요!", "Baking…": "굽는 중…", "Shelf full": "선반이 꽉 찼어요",
    "The water bowl is full.": "물그릇이 가득해요.", "Fresh water!": "시원한 물!", "Clean!": "깨끗해요!", "Say hi": "인사하기", "Treat": "간식", "Pizza": "피자", "OPEN": "영업 중", "CLOSED": "문 닫음",
    "See you tomorrow!": "내일 또 만나요!", "Olive: hmph.": "Olive: 흥.", "Give the pizza to a pup!": "피자를 강아지에게 줘요!", "One more slice! Play a game.": "한 조각만 더! 게임을 해 봐요.",
    "Play a game to get pizza slices!": "게임을 하면 피자 조각을 받아요!", "Pizza! Give it to a pup.": "피자다! 강아지에게 줘요.", "Yum!": "냠냠!", "Ang!": "앙!", "water": "물", "soap": "비누", "medicine": "약",
    "I'm full!": "배불러요!", "Too sleepy…": "너무 졸려요…", "All rested!": "푹 쉬었어요!",
    /* my pup */
    "Strategist": "전략가", "Guardian": "수호자", "Trail Scout": "길잡이", "Team Buddy": "팀 친구", "Spots patterns.": "규칙을 찾아내요.", "Stands watch.": "든든하게 지켜요.", "Finds the way.": "길을 찾아요.",
    "Rallies friends.": "친구들을 모아요.", "Spots patterns": "규칙을 찾아내요", "Stands watch": "든든하게 지켜요", "Finds the way": "길을 찾아요", "Rallies friends": "친구들을 모아요",
    "Baby": "아기", "Junior": "어린이", "Grown": "다 큰", "Scout": "스카우트", "Ranger": "레인저", "Captain": "캡틴", "Champion": "챔피언", "Legend": "레전드", "Mentor": "멘토", "Pro": "프로",
    "A pizza delivery… for you?": "피자 배달… 나한테 온 걸까?", "Open the pizza box": "피자 상자 열기", "Tap the box!": "상자를 눌러 봐요!", "Not now": "나중에",
    "Puppies! Pick your very own pup.": "강아지들이에요! 나만의 강아지를 골라요.", "Pup name": "강아지 이름", "Back": "뒤로", "Yay!": "야호!", "Try it": "해 보기", "Later": "나중에", "Wow!": "우와!",
    "🎂 Happy birthday!": "🎂 생일 축하해요!", "Thanks!": "고마워요!", "My pups": "내 강아지들", "Out now": "함께하는 중", "New baby": "새 아기", "or": "또는",
    "Grow together": "함께 자라요", "Teach a puppy": "아기 강아지 가르치기", "Try a new skill or review an old sum": "새 기술을 해 보거나 예전 문제를 다시 풀어요",
    "Jump the logs": "통나무 넘기", "Find the treasure": "보물 찾기", "Fetch together": "함께 공놀이", "Signature trick": "나만의 재주",
    /* story + training */
    "The day we met": "처음 만난 날", "All grown up": "다 자랐어요", "Dinner together": "함께한 저녁밥", "Over the logs": "통나무를 넘어", "Treasure found": "보물 발견", "Teamwork!": "힘을 합쳐요!",
    "My first growth spurt": "처음으로 쑥 자랐어요", "A new friend": "새 친구가 생겼어요", "My first catch": "처음 공을 잡았어요",
    "My first trick": "첫 재주", "I taught a puppy": "아기 강아지를 가르쳤어요", "My first lesson": "첫 수업",
    "I tried again and got it!": "다시 풀어서 맞혔어요!", "My first boss victory": "보스를 처음 이겼어요",
    "My first gate": "처음 문을 통과했어요", "My first flight": "처음 하늘을 날았어요", "My first tower sum": "처음 푼 타워 문제",
    "Parade finish": "퍼레이드 완주", "Sky victory": "하늘의 승리", "Village saved": "마을을 지켰어요", "Parade pro": "퍼레이드 프로", "Ace pilot": "에이스 조종사", "Castle keeper": "성 지킴이",
    "Our adventure": "우리의 모험", "Earlier": "예전에", "Close album": "앨범 닫기", "Training field": "훈련장", "Training Field": "훈련장", "Our memories": "우리의 추억", "My next moves": "다음에 배울 동작", "Bond": "우정", "Math": "수학",
    "Try different sums. Solve old mistakes on another day. Solve six new sums in a new skill for a math star. Play and train together for a closer bond.": "여러 가지 문제를 풀어 봐요. 틀렸던 문제는 다른 날 다시 풀어요. 새 기술의 새 문제 6개를 풀면 수학 별을 받아요. 함께 놀고 훈련하면 더 친해져요.",
    "Back to activities": "활동 목록으로", "Close training": "훈련 닫기", "Jump Course": "점프 코스", "Give the right cue at hurdles and cones.": "허들과 고깔에서 알맞은 신호를 줘요.",
    "Memory Find": "기억 찾기", "Remember where the toy is hiding.": "장난감이 숨은 곳을 기억해요.", "Team Fetch": "팀 공놀이", "Play fetch with a pack friend.": "친구 강아지와 공놀이를 해요.",
    "Signature Trick": "나만의 재주", "Learn the trick only this pup does.": "이 강아지만 하는 재주를 배워요.", "Mentor Mode": "멘토 모드", "Teach a little pup the moves.": "아기 강아지에게 동작을 가르쳐요.",
    "Clever Twirl": "똑똑한 빙글", "Guardian Leap": "수호자 점프", "Shadow Zoom": "그림자 질주", "Sunny Wiggle": "햇살 씰룩", "Play again": "다시 하기", "More training": "다른 훈련", "I remember!": "기억했어요!",
    "Peek again": "다시 살짝 보기", "Throw!": "던져요!", "Show again": "다시 보여 줘", "Run together!": "같이 달려요!", "The finish mat! Which cue ends the course?": "도착 매트예요! 어떤 신호로 코스를 끝낼까요?",
    "Who is closer to the ball? Call that pup!": "누가 공에 더 가까울까요? 그 강아지를 불러요!", "This pup is not in your pack yet.": "이 강아지는 아직 우리 팀이 아니에요.", "ball": "공", "bone": "뼈다귀", "teddy": "곰 인형",
    "Look where the ball landed. Who is closer to the ball? Call that pup!": "공이 떨어진 곳을 봐요. 공에 더 가까운 강아지를 불러요!",
    /* dog book */
    "Little paws": "작은 발 친구들", "Trail buddies": "산책 친구들", "Big friends": "큰 친구들", "Sheep herders": "양치기 친구들", "Working dogs": "일하는 강아지들", "World tour": "세계 여행",
    "Butterflies": "나비", "Pine trees": "소나무", "Birdhouse": "새집", "Bunting": "깃발 장식", "Best friend": "단짝 친구", "Just met": "방금 만났어요",
    "A new friend is here!": "새 친구가 왔어요!", "Skip to your new card": "새 카드 바로 보기", "Tap to reveal": "눌러서 열기", "Dog Park": "강아지 공원",
    "All 30 friends!": "친구 30마리 모두!", "A surprise for you!": "깜짝 선물이에요!", "Free card pack": "무료 카드 팩", "The dog park is open.": "강아지 공원이 열렸어요.", "Always a new breed.": "항상 새로운 강아지가 나와요.",
    "2 free packs a day. More tomorrow, or choose a card with bones!": "무료 팩은 하루에 2개예요. 내일 더 받거나 뼈다귀로 카드를 골라요!", "How?": "어떻게?",
    "★ Best friend": "★ 단짝 친구", "✓ Solved": "✓ 풀었어요", "Play math": "수학 놀이", "In a pack": "팩에서 나와요", "All boosts ready": "모든 강화 준비 완료",
    "My kit": "내 장비", "Free packs": "무료 팩", "Correct answers grow your kit, up to 20 a day. New boosts start next round.": "정답을 맞히면 장비가 자라요(하루 20개까지). 새 강화는 다음 판부터 시작돼요.",
    "🐾 More friends & Super Move": "🐾 친구 늘리기와 슈퍼 무브", "🛡 First shield": "🛡 첫 번째 방패", "⚡ Power boost & 10 gems": "⚡ 파워 강화와 보석 10개", "🛡 Second shield": "🛡 두 번째 방패",
    "⚡ Extra power & 10 more gems": "⚡ 추가 파워와 보석 10개 더", "Start": "시작", "🐾 Parade grows your team and Super Move.": "🐾 퍼레이드에서는 팀과 슈퍼 무브가 커져요.",
    "🧲 Flight pulls stars closer at each level.": "🧲 비행에서는 레벨마다 별을 더 가까이 끌어당겨요.", "🛡 Protect your plane and pizza with shields.": "🛡 방패로 비행기와 피자를 지켜요.",
    "Make friends": "친구가 되어요", "One new dog in every pack": "팩마다 새 강아지 한 마리",
    "Earn a star treat for 5 right answers in games, solving a new dog card or getting a comparison right on your first try. Give 2 to become friends and 6 for a gold card. Your hearts never fade.": "게임에서 5문제를 맞히거나, 새 강아지 카드를 풀거나, 비교 문제를 한 번에 맞히면 별 간식을 받아요. 2개를 주면 친구가 되고 6개를 주면 황금 카드가 돼요. 하트는 사라지지 않아요.",
    "Finish your first game. Beat a new boss. Get 10 answers right in games or Number Fetch.": "첫 게임을 끝내요. 새 보스를 이겨요. 게임이나 숫자 공놀이에서 10문제를 맞혀요.",
    "Your first game earns a bonus pack. After that, earn up to 2 packs a day. Solving 5 different dog cards counts too.": "첫 게임을 하면 보너스 팩을 받아요. 그다음에는 하루에 팩을 2개까지 받아요. 서로 다른 강아지 카드 5장을 풀어도 돼요.",
    "Or choose a card for 50 bones. A star card costs 100. These dogs visit, so you can still adopt your own pup.": "뼈다귀 50개로 카드를 고를 수도 있어요. 별 카드는 100개예요. 이 강아지들은 놀러 오는 친구라서, 내 강아지는 따로 입양할 수 있어요.",
    "Find all 5 dogs on a page to decorate the village. Collect all 30 to open the park.": "한 쪽의 강아지 5마리를 모두 찾으면 마을을 꾸며요. 30마리를 모두 모으면 공원이 열려요.",
    "Back to cards": "카드로 돌아가기", "Compare dogs": "강아지 비교하기", "Today's 3 compare treats are done. Keep practising, more treats tomorrow!": "오늘의 비교 간식 3개를 다 받았어요. 계속 연습해요, 내일 간식이 또 있어요!",
    "Village garden": "마을 정원", "Play fetch together!": "같이 공놀이해요!", "Throw the ball": "공 던지기", "Complete a page to add a gift. Meet all 30 dogs to open the park.": "한 쪽을 다 모으면 선물이 생겨요. 강아지 30마리를 모두 만나면 공원이 열려요.",
    "Dog math": "강아지 수학", "New friend!": "새 친구예요!", "This dog": "이 강아지", "Take your time.": "천천히 생각해요.", "✓ Play again": "✓ 다시 하기", "Visit village": "마을 가기", "Invite dog": "강아지 초대하기",
    "Compare two dogs": "강아지 두 마리 비교하기", "Collect two dogs to compare them.": "강아지 두 마리를 모으면 비교할 수 있어요.", "All dogs found!": "강아지를 모두 찾았어요!",
    "Every 5 different cards earn a pack": "서로 다른 카드 5장마다 팩 1개", "Open free pack": "무료 팩 열기", "Close book": "도감 닫기", "Next": "다음", "My cards": "내 카드", "Fetch!": "물어 와!", "Throw again": "다시 던지기",
    "Could not save. Please check your storage and try again.": "저장하지 못했어요. 저장 공간을 확인하고 다시 해 보세요.", "All 30! Dog Park is open.": "30마리 모두! 강아지 공원이 열렸어요.",
    "Look for the bigger number.": "더 큰 수를 찾아봐요.", "Card": "카드", "Gold card": "황금 카드", "Could not save": "저장하지 못했어요", "Guest": "손님",
    "Earn a star treat by solving a new card, comparing correctly on your first try or getting 5 answers right in games.": "새 카드를 풀거나, 비교 문제를 한 번에 맞히거나, 게임에서 5문제를 맞히면 별 간식을 받아요.",
    "Add the two numbers, then divide by 2.": "두 수를 더한 다음 2로 나눠요.", "Divide both numbers of the ratio by the same number.": "비의 두 수를 같은 수로 나눠요.",
    /* breeds */
    "Chihuahua": "치와와", "Maltese": "몰티즈", "Yorkshire Terrier": "요크셔테리어", "Pug": "퍼그", "Toy Poodle": "토이 푸들", "Beagle": "비글", "English Cocker Spaniel": "잉글리시 코커 스패니얼",
    "Miniature Schnauzer": "미니어처 슈나우저", "Basenji": "바센지", "Bulldog": "불도그", "Dalmatian": "달마티안", "Labrador Retriever": "래브라도 리트리버", "Golden Retriever": "골든 리트리버", "Boxer": "복서",
    "Pharaoh Hound": "파라오 하운드", "Border Collie": "보더 콜리", "Pembroke Welsh Corgi": "펨브록 웰시 코기", "Shetland Sheepdog": "셰틀랜드 쉽독", "Australian Shepherd": "오스트레일리안 셰퍼드",
    "German Shepherd": "저먼 셰퍼드", "Bernese Mountain Dog": "버니즈 마운틴 도그", "Siberian Husky": "시베리안 허스키", "Samoyed": "사모예드", "Great Dane": "그레이트 데인", "Newfoundland": "뉴펀들랜드",
    "Korean Jindo": "진돗개", "Shiba Inu": "시바견", "Akita Inu": "아키타견", "Chow Chow": "차우차우", "Dachshund": "닥스훈트",
    "Yorkie": "요키", "Cocker Spaniel": "코커 스패니얼", "Mini Schnauzer": "미니 슈나우저", "Labrador": "래브라도", "Corgi": "코기", "Sheltie": "셸티", "Aussie": "오시", "Bernese": "버니즈", "Jindo": "진돗개",
    "Mexico": "멕시코", "Mediterranean": "지중해", "Britain": "영국", "China": "중국", "France": "프랑스", "Germany": "독일", "Central Africa": "중앙아프리카", "Croatia": "크로아티아", "Malta": "몰타",
    "United States": "미국", "Switzerland": "스위스", "Siberia": "시베리아", "Canada": "캐나다", "South Korea": "대한민국", "Japan": "일본",
    "Huge ears on a tiny head": "작은 머리에 커다란 귀", "A silky white coat": "비단처럼 부드러운 하얀 털", "A blue and tan coat": "푸른빛과 황갈색 털", "A curly tail": "돌돌 말린 꼬리", "Tight springy curls": "탱글탱글한 곱슬털",
    "Long soft ears": "길고 부드러운 귀", "Wavy ears like ribbons": "리본처럼 물결치는 귀", "A beard and bushy brows": "수염과 덥수룩한 눈썹", "A voice like a yodel": "요들송 같은 목소리", "A broad wrinkled face": "넓적하고 주름진 얼굴",
    "Spots appear as pups grow": "자라면서 점이 생겨요", "A thick tail like an otter": "수달처럼 굵은 꼬리", "A feathery golden tail": "깃털 같은 황금빛 꼬리", "A short coat and square jaw": "짧은 털과 네모난 턱",
    "Tall ears and amber eyes": "쫑긋한 귀와 호박색 눈", "Watches sheep with a steady gaze": "양을 가만히 지켜봐요", "Short legs for herding cattle": "소를 몰기 좋은 짧은 다리", "A fluffy collar of fur": "목도리 같은 복슬복슬한 털",
    "Can have two different eye colors": "두 눈 색깔이 다를 수 있어요", "Pointed ears and a long stride": "뾰족한 귀와 성큼성큼 걷는 걸음", "A black, rust and white coat": "검정, 적갈색, 하양 세 가지 색 털",
    "A sled dog with a thick coat": "털이 두꺼운 썰매견", "Upturned lips look like a smile": "올라간 입꼬리가 웃는 것 같아요", "Long legs and giant paws": "긴 다리와 커다란 발", "Webbed feet help with swimming": "물갈퀴 발로 수영을 잘해요",
    "Erect ears and a double coat": "쫑긋 선 귀와 두 겹 털", "A curled or curved tail": "말리거나 휘어진 꼬리", "A broad head and curled tail": "넓은 머리와 말린 꼬리", "A blue-black tongue": "검푸른 혀", "A long body and short legs": "긴 몸통과 짧은 다리"
  };
  var own = Object.prototype.hasOwnProperty;
  var PLACE_UP = {};   // "FROM MEXICO" on a letter: the place is upper-cased in the source
  ["Mexico", "Mediterranean", "Britain", "China", "France", "Germany", "Central Africa", "Croatia", "Malta", "United States", "Switzerland", "Siberia", "Canada", "South Korea", "Japan"].forEach(function (p) { PLACE_UP[p.toUpperCase()] = E[p]; });

  /* ---------- helpers ---------- */
  function T(x) { var r = core(x); return r === null ? x : r; }   // translate a part, keep it as it is when unknown (names)
  function jong(w) {   // does the word end in a final consonant? (Hangul exactly, Latin by a rough guess)
    var c = w.charCodeAt(w.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0;
    if (c >= 48 && c <= 57) return "013678".indexOf(w[w.length - 1]) >= 0;   // 영 일 삼 육 칠 팔 (and 십 백 천 만) end in a consonant
    return /(?:[lmn]|ng)$/i.test(w);
  }
  function J(w, a, b) { return w + (jong(w) ? a : b); }
  function pupil(name) { return name === "little Pip" ? "아기 핍" : name; }
  /* 12-18: "(으)로" after a number: 0 3 6 (영 삼 육, and 십 백 천 만) take 으로; 1 7 8 end in ㄹ and the rest in a vowel, so 로 */
  function RO(n) { return n + ("036".indexOf(String(n).slice(-1)) >= 0 ? "으로" : "로"); }
  var NOUN = { weight: "몸무게", height: "키" }, UNIT = { kg: "kg", cm: "cm", grams: "g", millimetres: "mm" };
  var MORE = { heavier: "더 무거울까요", lighter: "더 가벼울까요", taller: "키가 더 클까요", shorter: "키가 더 작을까요" };
  var MOREA = { heavier: "더 무거운", lighter: "더 가벼운", taller: "키가 더 큰", shorter: "키가 더 작은" };
  function trickName(s) { return s==="Hello" ? "안녕" : s==="Party" ? "잔치" : s==="Star" ? "반짝" : T(s); }
  var STAGES = "Baby|Junior|Grown|Scout|Ranger|Captain|Champion|Legend|Mentor", CLASSES = "Strategist|Guardian|Trail Scout|Team Buddy";

  /* ---------- patterns: [regex, function(match) -> text] ---------- */
  var R = [
    [/^(\d+) more to level up$/,m=>"다음 단계까지 "+m[1]+"문제"],
    [/^(\d+)\/5 today$/,m=>"오늘 "+m[1]+"/5"],
    [/^(\d+) \/ (\d+) sums$/,m=>m[1]+" / "+m[2]+"문제"],
    [/^Lv (\d+)$/,m=>m[1]+"단계"],
    [/^(.+): Hungry! Play Number Fetch!$/,m=>m[1]+" 배고파요! 숫자 공놀이 해요!"],
    /* home */
    [/^Age (\d+)$/, function (m) { return m[1] + "살"; }],
    [new RegExp("^(.+) · (" + STAGES + ") (" + CLASSES + ")$"), function (m) { return m[1] + " · " + E[m[2]] + " " + E[m[3]]; }],
    [new RegExp("^(" + STAGES + ") (" + CLASSES + ")$"), function (m) { return E[m[1]] + " " + E[m[2]]; }],
    [/^(\d+) \/ (\d+) sums to grow$/, function (m) { return "쑥쑥 자라기까지 " + m[1] + " / " + m[2] + "문제"; }],
    [/^(.+) tomorrow!$/, function (m) { return T(m[1]) + " 내일 만나요!"; }],
    [/^Version (.+)$/, function (m) { return "버전 " + m[1]; }],
    /* family */
    [/^Unlock · (.+)$/, function (m) { return "잠금 해제 · " + m[1]; }],
    /* backup */
    [/^This copy will include (\d+) learning records? and leave out (\d+) with unverified dates or results\. Records on this device stay unchanged\.$/, m =>
      "학습 기록 " + m[1] + "건을 포함하고 날짜나 결과를 확인할 수 없는 " + m[2] + "건은 제외해요. 이 기기의 기록은 그대로예요."],
    [/^Backup code copied \((\d+) KB of text\)\. Store it where only you can access it\.$/, function (m) { return "백업 코드를 복사했어요(" + m[1] + " KB). 본인만 볼 수 있는 곳에 보관하세요."; }],
    [/^Backup from (.+) \((\d+) saved items\)\. It replaces (?:everything on this device|your ZIZZAN progress)\.$/, function (m) { return (m[1] === "an unknown day" ? "날짜를 알 수 없는" : m[1]) + " 백업(저장 항목 " + m[2] + "개)이에요. 이 기기의 ZIZZAN 학습 기록을 바꿔요."; }],
    [/^Partial backup from (\d{4}-\d{2}-\d{2}|an unknown day)\. (\d+) learning records? (?:was|were) left out\. It replaces your ZIZZAN progress\.$/, m =>
      (m[1] === "an unknown day" ? "날짜를 알 수 없는" : m[1]) + " 일부 백업이에요. 학습 기록 " + m[2] + "건이 제외됐어요. 이 기기의 ZIZZAN 학습 기록을 바꿔요."],
    /* report */
    [/^Step (\d+) of (\d+)$/, function (m) { return m[2] + "단계 중 " + m[1] + "단계"; }],
    /* 12-19 curriculum choice, level check, strengths and needs */
    [/^The starting point for this age and curriculum is step (\d+)\.$/, m=>"이 나이와 교육과정의 기준은 "+m[1]+"단계예요."],
    [/^Practice is on step (\d+)\. The saved step stays the same\.$/, m=>"지금은 "+m[1]+"단계에서 연습해요. 저장된 단계는 그대로예요."],
    [/^One more correct first try in the step (\d+) challenge moves your child up\.$/, m=>m[1]+"단계 도전 중이에요. 한 문제만 더 한 번에 맞히면 단계가 올라요."],
    [/^The next challenge is step (\d+)\. Two correct first tries in a row move your child up\.$/, m=>"다음은 "+m[1]+"단계 도전이에요. 두 문제를 연속으로 한 번에 맞히면 단계가 올라요."],
    [/^First-try accuracy over the last (\d+) answers at this step was (\d+)%\.$/, m=>"이 단계에서 최근 "+m[1]+"문제의 첫 시도 정답률은 "+m[2]+"%예요."],
    [/^(?:Estimated placement at age (\d+) is (?:grade (\d)|kindergarten)\. )?Switching keeps your language, saved step and answers\. It ends an unfinished level check and resets the practice plan\.$/, function (m) {
      return (m[1] ? "만 " + m[1] + "세의 예상 학년은 " + (m[2] ? m[2] + "학년" : "입학 전") + "이에요. " : "") + "교육과정을 바꿔도 화면 언어, 저장된 단계와 답 기록은 남아요. 진행 중인 단계 확인은 끝나고 연습 계획은 다시 정해요."; }],
    [/^(Korean|US) curriculum: about (?:grade (\d)|kindergarten)$/, function (m) { return (m[1] === "Korean" ? "한국" : "미국") + " 교육과정 기준 약 " + (m[2] ? m[2] + "학년" : "유치원") + " 수준"; }],
    [/^(\d) of 6 answered$/, function (m) { return "6문제 중 " + m[1] + "문제 풀었어요"; }],
    [/^(\d+) tr(?:y|ies)$/, function (m) { return m[1] + "번"; }],
    [/^Comparing two dogs: (\d+)% right on the first try \(weight (\d+), height (\d+)\)\.$/, function (m) { return "강아지 두 마리 비교: 한 번에 정답 " + m[1] + "% (몸무게 " + m[2] + "문제, 키 " + m[3] + "문제)."; }],
    [/^(\d+) questions have incomplete text\. Included in totals only\.$/, m=>"지문이 일부만 남은 문제 "+m[1]+"개는 합계에만 포함했어요."],
    [/^(\d+) misses$/, m=>"오답 "+m[1]+"회"],
    [/^(\d+(?:\.\d)?)% right$/, function (m) { return "정답 " + m[1] + "%"; }],
    [/^(\d+(?:\.\d)?)% of (\d+)$/, function (m) { return m[2] + "문제 중 " + m[1] + "%"; }],
    [/^Skill medals$/, function () { return "기술 메달"; }],
    [/^First try · (\d+\/\d+)$/, function (m) { return "첫 시도 · " + m[1]; }],
    [/^Latest step · (\d+)\/(\d+) right first try$/, function (m) { return "최근 단계 · " + m[2] + "문제 중 " + m[1] + "문제 첫 시도 정답"; }],
    [/^Last 7 days · First review · (\d+) of (\d+) correct$/, function (m) { return "최근 7일 · 다른 날 첫 복습 " + m[2] + "문제 중 " + m[1] + "문제 정답"; }],
    [/^Skill medals (\d+\/\d+)$/, function (m) { return "기술 메달 " + m[1]; }],
    [/^(?:Earned: (.+?)\. )?(?:Working on: (.+?)\. )?For a medal, get 9 right on the first try at one step\. Up to 10 recent questions count\.$/, function (m) {
      // A skill title can contain a comma. Match the longest known title before its score.
      var width = Object.keys(E).reduce(function (n, key) {
        return key.includes(", ") ? Math.max(n, key.split(", ").length) : n;
      }, 1);
      var list = function (s) {
        var parts = s.split(", "), labels = [];
        for (var i = 0; i < parts.length;) {
          for (var end = Math.min(parts.length, i + width); end > i; end--) {
            var title = parts.slice(i, end).join(", "), score = / \(\d+\/(?:[1-9]|10)\)$/.exec(title);
            if (score) title = title.slice(0, score.index);
            if (end > i + 1 && !own.call(E, title)) continue;
            labels.push(T(title) + (score ? score[0] : ""));
            i = end;
            break;
          }
        }
        return labels.join(", ");
      };
      return (m[1] ? "받은 메달: " + list(m[1]) + ". " : "") + (m[2] ? "도전 중: " + list(m[2]) + ". " : "") + "같은 단계에서 9문제를 첫 시도에 맞히면 메달 조건을 채워요. 최근 10문제까지만 세요."; }],
    /* mail + weekly guide */
    [/^Mail (\d+)\/5$/, function (m) { return "편지 " + m[1] + "/5"; }],
    [/^(\d+) of 5$/, function (m) { return "5개 중 " + m[1] + "개"; }],
    [/^(\d+) of (\d+)$/, function (m) { return m[2] + "개 중 " + m[1] + "개"; }],
    [/^(\d+) of 3 stars$/, function (m) { return "별 3개 중 " + m[1] + "개"; }],
    [/^(\d+) play days$/, function (m) { return "논 날 " + m[1] + "일"; }],
    [/^FROM (.+)$/, function (m) { return own.call(PLACE_UP, m[1]) ? PLACE_UP[m[1]] + "에서 온 편지" : null; }],
    [/^(.+) · (\d+) cm · (\d+) kg$/, function (m) { return T(m[1]) + " · " + m[2] + " cm · " + m[3] + " kg"; }],
    [/^Last 7 days · (\d+) practice days?$/, function (m) { return "최근 7일 · 연습한 날 " + m[1] + "일"; }],
    [/^(\d+) of (\d+) right first try(?: · Previous week (\d+)\/(\d+))?$/, function (m) { return m[2] + "문제 중 " + m[1] + "문제 한 번에 정답" + (m[3] ? " · 지난주 " + m[3] + "/" + m[4] : ""); }],
    [/^No answers yet · Previous week (\d+)\/(\d+)$/, function (m) { return "아직 푼 문제가 없어요 · 지난주 " + m[1] + "/" + m[2]; }],
    [/^(Addition|Subtraction|Multiplication|Division) \((\d+)\/(\d+)\)\. (.+)$/, function (m) { return E[m[1]] + " (" + m[2] + "/" + m[3] + "). " + T(m[4]); }],
    /* closet / recipes */
    [/^([^:]+): (Plain cheer|\+5 bones after the game|Stronger cheer|Cheer lasts 2 games|Two pups cheer)(?:, (\d+) bones)?$/, function (m) { return T(m[1]) + ": " + E[m[2]] + (m[3] ? ", 뼈다귀 " + m[3] + "개" : ""); }],
    /* club */
    [/^(.+) is a village friend\. Say hi in Pup Village!$/, function (m) { return m[1] + ": 마을 친구예요. 강아지 마을에서 인사해요!"; }],
    [/^Royal (.+)$/, function (m) { return "로열 " + T(m[1]); }],
    [/^(Parade|Pilot|Defenders) badge, (.+?)(?:, play (.+))?$/, function (m) { return E[m[1]] + " 배지, " + T(m[2]) + (m[3] ? ", " + T(m[3]) + " 하기" : ""); }],
    /* village */
    [/^Visit (.+)’s Cove ›$/, function (m) { return m[1] + "의 바닷가 가기 ›"; }],
    [/^Visit (.+) ›$/, function (m) { return T(m[1]) + " 가기 ›"; }],
    [/^(.+)’s Cove$/, function (m) { return m[1] + "의 바닷가"; }],
    [/^(.+)’s Yard$/, function (m) { return m[1] + "의 마당"; }],
    [/^Your turn! Move (\d) of (\d)$/, function (m) { return "내 차례! 동작 " + m[2] + "개 중 " + m[1] + "번째"; }],
    [/^Watch ([^!:]+)!$/, function (m) { return m[1] + "의 동작을 봐요!"; }],
    [/^Oops! Watch (.+) one more time\.$/, function (m) { return m[1] + "의 동작을 한 번 더 봐요."; }],
    [/^(.+) learned the (Hello|Party|Star) trick! (\d)\/3$/, function (m) { return J(m[1],"이","가") + " " + trickName(m[2]) + " 재주를 배웠어요! " + m[3] + "/3"; }],
    [/^Great teaching! (.+) knows (Hello|Party|Star)!$/, function (m) { return "잘 가르쳤어요! " + J(m[1],"이","가") + " " + trickName(m[2]) + " 재주를 알아요!"; }],
    [/^Tricks (\d)\/3$/, function (m) { return "재주 " + m[1] + "/3"; }],
    [/^⭐ (.+)$/, function (m) { return "⭐ " + trickName(m[1]); }],
    [/^Show the (.+) trick$/, function (m) { return trickName(m[1]) + " 재주 보여 주기"; }],
    [/^Teach trick (\d) of 3$/, function (m) { return "재주 3개 중 " + m[1] + "번째 가르치기"; }],
    [/^Trick (\d) is locked$/, function (m) { return m[1] + "번째 재주는 잠겨 있어요"; }],
    [/^Next goal: teach (.+) the (.+) trick!$/, function (m) { return "다음 목표: " + m[1] + "에게 " + trickName(m[2]) + " 재주 가르치기!"; }],
    [/^(.+) knows all 3 tricks! Tap a star to see one\.$/, function (m) { return m[1] + ": 재주 3개를 다 알아요! 별을 누르면 보여 줘요."; }],
    [/^(.+): (.+) trick!$/, function (m) { return m[1] + ": " + trickName(m[2]) + " 재주!"; }],
    [/^(.+) wags! Next one is a bit harder\.$/, function (m) { return m[1] + ": 꼬리를 살랑살랑! 다음은 조금 더 어려워요."; }],
    [/^You made the pack! Math step (\d+)\. \+10 bones, \+1 pizza slice$/, function (m) { return "우리 팀이 됐어요! 수학 " + m[1] + "단계. 뼈다귀 +10, 피자 조각 +1"; }],
    [/^Yes! (\d+) more for (.+)\.$/, function (m) { return "맞아요! " + m[2] + "에게 " + m[1] + "개 더."; }],
    [/^Got it! (\d+) more\.$/, function (m) { return "좋아요! " + m[1] + "개 더."; }],
    [/^Wish granted! (.+) loves you! \+15 bones$/, function (m) { return "소원을 들어줬어요! " + m[1] + ": 정말 좋아해요! 뼈다귀 +15"; }],
    [/^(.+): You're the best!$/, function (m) { return m[1] + ": 네가 최고야!"; }],
    [/^(?:Pup )?Village: [Ll]evel check$/, function () { return "강아지 마을: 단계 찾기"; }],
    [/^(?:Pup )?Village: (\d+) burnt pizzas$/, function (m) { return "강아지 마을: 탄 피자 " + m[1] + "개"; }],
    [/^(?:Pup )?Village: (.+) has a wish$/, function (m) { return "강아지 마을: " + m[1] + "의 소원이 있어요"; }],
    [/^(.+) has a wish: 5 sums$/, function (m) { return m[1] + "의 소원: 5문제"; }],
    [/^Burnt pizzas: (\d+) sums you missed before$/, function (m) { return "탄 피자: 전에 틀린 문제 " + m[1] + "개"; }],
    [/^(.+), locked until (\d+) sums$/, function (m) { return T(m[1]) + ", " + m[2] + "문제를 풀면 열려요"; }],
    [/^(\d+) sums$/, function (m) { return m[1] + "문제"; }],
    [/^(\d+)\/(\d+) sums$/, function (m) { return m[1] + "/" + m[2] + "문제"; }],
    [/^(\d+) \/ (\d+) sums · Play any game to unlock more\.$/, function (m) { return m[1] + " / " + m[2] + "문제 · 아무 게임이나 하면 더 열려요."; }],
    [/^(.+) · Try (\d+) more sums? in the three games\.$/, function (m) { return T(m[1]) + " · 세 게임에서 " + m[2] + "문제를 더 풀어요."; }],
    [/^(.+) ready! Tap the floor to play\.$/, function (m) { return T(m[1]) + " 준비 완료! 바닥을 눌러 놀아요."; }],
    [/^(💬 )?(.+)'s wish(?: (\d+) \/ (\d+))?$/, function (m) { return (m[1] || "") + m[2] + "의 소원" + (m[3] ? " " + m[3] + " / " + m[4] : ""); }],
    [/^Some (adding|taking away|times|sharing) practice, just for (.+)!$/, function (m) { return m[2] + "만을 위한 " + E[m[1]] + " 연습이에요!"; }],
    [/^Question (\d+) \/ (\d+)$/, function (m) { return "문제 " + m[1] + " / " + m[2]; }],
    [/^Burnt pizza (\d+) \/ (\d+)$/, function (m) { return "탄 피자 " + m[1] + " / " + m[2]; }],
    [/^Pick a ball for (.+)!$/, function (m) { return m[1] + "에게 줄 공을 골라요!"; }],
    [/^(\d+) is too (small|big)\. Try a (?:bigger|smaller) number\.$/, function (m) { return J(m[1], "은", "는") + " 너무 " + (m[2] === "small" ? "작아요. 더 큰" : "커요. 더 작은") + " 수를 골라 봐요."; }],
    [/^Yes! (.+) got it!$/, function (m) { return "맞아요! " + m[1] + ": 잡았다!"; }],
    [/^(All fixed!|Nice try!) (\+1 pizza slice|Oven full: \+5 bones)( · Up to 3 reviews a day\.)?$/, function (m) {
      return (m[1] === "All fixed!" ? "모두 고쳤어요! " : "잘했어요! ") + (m[2] === "+1 pizza slice" ? "피자 조각 +1" : "오븐이 꽉 찼어요: 뼈다귀 +5") + (m[3] ? " · 복습은 하루에 최대 3문제예요." : ""); }],
    [/^(\d) more stars? for a golden ball!$/, function (m) { return "별 " + m[1] + "개만 더 모으면 황금 공!"; }],
    [/^Tap (.+) or toss the ball!$/, function (m) { return m[1] + " 누르기 또는 공 던지기!"; }],
    /* lounge / yard (canvas) */
    [/^([✓○]) (.+)$/, function (m) { return m[1] + " " + T(m[2]); }],
    [/^(.+) cheers: (.+)$/, function (m) { return m[1] + " 응원: " + T(m[2]); }],
    [/^(.+) is clean!$/, function (m) { return m[1] + ": 깨끗해요!"; }],
    [/^(.+) is not sick\. Yay!$/, function (m) { return m[1] + ": 아프지 않아요. 야호!"; }],
    [/^(.+) is squeaky clean!$/, function (m) { return m[1] + ": 뽀드득 깨끗해졌어요!"; }],
    [/^(.+) feels better!$/, function (m) { return m[1] + ": 다 나았어요!"; }],
    [/^(.+) is sick! Tap the name bar to switch pups\.$/, function (m) { return m[1] + ": 아파요! 이름표를 눌러 강아지를 바꿔 주세요."; }],
    [/^(Water|Soap|Medicine) comes first\. (Water|Soap|Medicine) in (\d+) sums!$/, function (m) { return T(m[1].toLowerCase()) + " 먼저예요. " + T(m[2].toLowerCase()) + "까지 " + m[3] + "문제!"; }],
    [/^No (water|soap|medicine) left\. Tap again to buy one for (\d+) bones!$/, function (m) { return J(E[m[1]], "이", "가") + " 없어요. 한 번 더 누르면 뼈다귀 " + m[2] + "개로 사요!"; }],
    [/^(Wood|Gold|Rainbow) frame · ★(\d+)$/, function (m) { return { Wood: "나무", Gold: "금", Rainbow: "무지개" }[m[1]] + " 액자 · ★" + m[2]; }],
    [/^Earn star treats in games, then frame this card\. ★ (\d+) \/ (\d+)$/, function (m) { return "게임에서 별 간식을 모아 이 카드에 액자를 달아요. ★ " + m[1] + " / " + m[2]; }],
    [/^No (water|soap|medicine) yet\. (.+) Play any game below\. Or save (\d+) bones to buy one\.$/, function (m) { return J(E[m[1]], "이", "가") + " 없어요. " + T(m[2]) + " 아래 게임 아무거나 해요. 뼈다귀 " + m[3] + "개를 모아 살 수도 있어요."; }],
    [/^(Water|Soap|Medicine) (\d) ?\/ ?(\d)$/, function (m) { return E[m[1].toLowerCase()] + " " + m[2] + "/" + m[3]; }],
    [/^Next item: (\d+)\/(\d+) sums$/, function (m) { return "다음 물건: " + m[1] + "/" + m[2] + "문제"; }],
    [/^Solve (\d+) more sums? to get (water|soap|medicine)!$/, function (m) { return m[1] + "문제를 더 풀면 " + J(E[m[2]], "을", "를") + " 받아요!"; }],
    [/^Math gift: (.+)!$/, function (m) { return "수학 선물: " + m[1].split(", ").map(function (p) { var q = /^(\+\d+) (.+)$/.exec(p); return q ? T(q[2]) + " " + q[1] : p; }).join(", ") + "!"; }],
    [/^Today: (\d+) math problems!$/, function (m) { return "오늘: 수학 " + m[1] + "문제!"; }],
    [/^Hi, (.+)! \+(\d+) bones$/, function (m) { return "안녕, " + m[1] + "! 뼈다귀 +" + m[2]; }],
    [/^All done today! \+(\d+) bones$/, function (m) { return "오늘 할 일 끝! 뼈다귀 +" + m[1]; }],
    [/^Best friends (.+)! \+(\d+) bones$/, function (m) { return "단짝 친구 " + m[1] + "! 뼈다귀 +" + m[2]; }],
    [/^(.+) \+(\d+) bones$/, function (m) { return T(m[1]) + " 뼈다귀 +" + m[2]; }],
    [/^(.+) and (.+) will cheer!$/, function (m) { return m[1] + ", " + m[2] + ": 응원할게요!"; }],
    [/^(.+) will cheer for 2 games!$/, function (m) { return m[1] + ": 2게임 동안 응원해요!"; }],
    [/^(.+) is super strong now!$/, function (m) { return m[1] + ": 엄청 힘이 세졌어요!"; }],
    [/^(.+) will cheer in (.+)!$/, function (m) { return m[1] + ": " + T(m[2]) + "에서 응원해요!"; }],
    [/^Bring it to (.+)’s mouth!$/, function (m) { return m[1] + "의 입으로 가져가요!"; }],
    /* my pup */
    [/^Name your (.+)!$/, function (m) { return "내 강아지에게 이름을 지어 줘요!"; }],
    [/^Welcome, (.+)!$/, function (m) { return "반가워, " + m[1] + "!"; }],
    [/^Solve sums with (.+) and watch your pup grow\.$/, function (m) { return J(m[1], "과", "와") + " 함께 문제를 풀면 강아지가 쑥쑥 자라요."; }],
    [/^(.+) is a (.+)!$/, function (m) { return own.call(E, m[2]) ? m[1] + ": " + E[m[2]] + "가 됐어요!" : null; }],
    [/^New activity · (.+)$/, function (m) { return "새 활동 · " + T(m[1]); }],
    [/^(.+) grew up!$/, function (m) { return m[1] + ": 쑥 자랐어요!"; }],
    [/^Now a$/, function () { return "이제"; }],
    [new RegExp("^(" + CLASSES + ")\\.$"), function (m) { return E[m[1]] + "예요."; }],
    [/^You are (\d+) now\. New math steps are open!$/, function (m) { return "이제 " + m[1] + "살이에요. 새 수학 단계가 열렸어요!"; }],
    [new RegExp("^(" + STAGES + ") · tap to play$"), function (m) { return E[m[1]] + " · 눌러서 함께 놀기"; }],
    [/^You have (\d+)$/, function (m) { return "내 뼈다귀: " + m[1]; }],
    [/^(.+) is your friend\. Friends visit and play in the village!$/, function (m) { return m[1] + ": 내 친구예요. 친구들은 마을에 놀러 와서 같이 놀아요!"; }],
    [/^You need (\d+) more bones\. Play games to earn bones!$/, function (m) { return "뼈다귀가 " + m[1] + "개 더 필요해요. 게임을 하면 뼈다귀를 받아요!"; }],
    [/^(\d+) more and I grow!$/, function (m) { return m[1] + "문제만 더 풀면 쑥쑥!"; }],
    [/^(\d+) more sums to go!$/, function (m) { return "앞으로 " + m[1] + "문제!"; }],
    [/^Almost grown!$/, function () { return "이제 거의 다 컸어!"; }],
    [/^(\d+) more to the next rank!$/, function (m) { return "다음 등급까지 " + m[1] + "문제!"; }],
    [/^Steps (\d+)\/(\d+)$/, function (m) { return "단계 " + m[1] + "/" + m[2]; }],
    [/^Parade badges (\d+)\/(\d+)$/, function (m) { return "퍼레이드 배지 " + m[1] + "/" + m[2]; }],
    [/^· (\d+) more right$/, function (m) { return "· 정답 " + m[1] + "개 더"; }],
    [/^(.+), (.+)\. Choose pup$/, function (m) { return m[1] + ", " + m[2].split(", ").map(T).join(", ") + ". 강아지 고르기"; }],
    [new RegExp("^(.+), (" + STAGES + "), (\\d+ / \\d+ sums)?.*$"), function (m) { return m[1] + ", " + E[m[2]] + (m[3] ? ", " + T(m[3]) : ""); }],
    /* story + training */
    [/^(.+)’s story$/, function (m) { return m[1] + "의 이야기"; }],
    /* 12-18 playtest: story card stats and training steps stayed English */
    [/^Best streak · (\d+)\s+Pups taught · (\d+)(?: · Original rank (\d+))?$/, function (m) { return "최고 연속 정답 " + m[1] + " · 가르친 강아지 " + m[2] + (m[3] ? " · 처음 등급 " + m[3] : ""); }],
    [/^(\d)\. (.+)$/, function (m) { var r = core(m[2]); return r === null ? null : m[1] + ". " + r; }],
    [/^With ([^·]+)$/, function (m) { return J(m[1], "과", "와") + " 함께"; }],
    [/^Became a (.+)$/, function (m) { return J(T(m[1]), "이", "가") + " 됐어요"; }],
    [/^(\d+)\/(\d+) stars$/, function (m) { return "별 " + m[2] + "개 중 " + m[1] + "개"; }],
    [new RegExp("^(\\d+) new sums to (" + STAGES + ")$"), function (m) { return E[m[2]] + " 등급까지 새 문제 " + m[1] + "개"; }],
    [new RegExp("^Unlocks at (" + STAGES + ") rank$"), function (m) { return E[m[1]] + " 등급부터 열려요"; }],
    [/^Wonderful! (.+) finished (.+)!$/, function (m) { return "참 잘했어요! " + J(m[1], "이", "가") + " " + J(T(m[2]), "을", "를") + " 마쳤어요!"; }],
    [/^Math star (.+)$/, function (m) { return "수학 별 " + m[1]; }],
    [/^Progress: (.+)$/, function (m) { return "진행: " + T(m[1]); }],
    [/^(Almost! Try again\.|Good try! Look at the field again\.|Not in that one\. No rush!|Not that one yet\. Check the glowing move\.) ?(.*)$/, function (m) {
      var p = { "Almost! Try again.": "거의 다 됐어요! 다시 해 봐요.", "Good try! Look at the field again.": "잘했어요! 운동장을 다시 봐요.", "Not in that one. No rush!": "거기엔 없어요. 천천히 해요!", "Not that one yet. Check the glowing move.": "그건 아직 아니에요. 빛나는 동작을 봐요." }[m[1]];
      return p + (m[2] ? " " + T(m[2]) : ""); }],
    [/^A hurdle is ahead! Which cue helps .*$/, function () { return "앞에 허들이 있어요! 어떤 신호를 줄까요?"; }],
    [/^Cones! Which cue takes (.+) zigzag through\?$/, function (m) { return "고깔이에요! " + m[1] + ": 지그재그로 지나가려면 어떤 신호를 줄까요?"; }],
    [/^Look! Remember where the (ball|bone|teddy) .*$/, function (m) { return "잘 봐요! " + E[m[1]] + " 어디에 숨는지 기억해요."; }],
    [/^Where is the (ball|bone|teddy)\? Tap the box\.$/, function (m) { return E[m[1]] + " 어디 있을까요? 상자를 눌러요."; }],
    [/^Box (\d+)$/, function (m) { return "상자 " + m[1]; }],
    [/^Box (\d+): (ball|bone|teddy|empty)$/, function (m) { return "상자 " + m[1] + ", " + (m[2] === "empty" ? "비었어요" : E[m[2]]); }],
    [/^(.+) runs to get the (ball|bone|teddy)!$/, function (m) { return J(m[1], "이", "가") + " " + J(E[m[2]], "을", "를") + " 가지러 달려가요!"; }],
    [/^(.+) brings the ball to (.+)!$/, function (m) { return J(m[1], "이", "가") + " " + m[2] + "에게 공을 가져다줘요!"; }],
    [/^Watch (.+)’s signature trick: the (.+)!$/, function (m) { return m[1] + "의 특별한 재주, " + J(T(m[2]), "을", "를") + " 봐요!"; }],
    [/^Now the whole (.+)!$/, function (m) { return "이번엔 " + J(T(m[1]), "을", "를") + " 처음부터 끝까지 해 봐요!"; }],
    [/^(.+) will teach (.+)\. Watch closely!$/, function (m) { return J(m[1], "이", "가") + " " + m[2] + "에게 가르쳐 줘요. 잘 봐요!"; }],
    [/^A visiting puppy, Pip, came to learn from (.+)!$/, function (m) { return "아기 강아지 핍이 " + m[1] + "에게 배우러 왔어요!"; }],
    [/^(.+) shows a move\. Watch!$/, function (m) { return J(m[1], "이", "가") + " 동작을 보여 줘요. 잘 봐요!"; }],
    [/^Oops, (.+) tilts its head\. (.+)$/, function (m) { return J(pupil(m[1]), "이", "가") + " 고개를 갸웃해요. " + T(m[2]); }],
    [/^Help (.+) copy (.+)\. Which move was it\?$/, function (m) { return J(pupil(m[1]), "이", "가") + " " + m[2] + "의 동작을 따라 하게 도와줘요. 어떤 동작이었나요?"; }],
    [/^Who will play fetch with (.+)\?$/, function (m) { return "누가 " + J(m[1], "과", "와") + " 공놀이를 할까요?"; }],
    [/^Round (\d) of 3\. Throw the ball!$/, function (m) { return "3판 중 " + m[1] + "판. 공을 던져요!"; }],
    [/^Your turn! Move (\d) of 3: tap the cue\.$/, function (m) { return "내 차례! 동작 3개 중 " + m[1] + "번째: 신호를 눌러요."; }],
    [/^(.+) learned every move! Time for a victory lap\.$/, function (m) { return J(pupil(m[1]), "이", "가") + " 모든 동작을 배웠어요! 신나게 한 바퀴 달려요."; }],
    [/^Training opens when (.+) is all grown up\.$/, function (m) { return m[1] + ": 다 자라면 훈련이 열려요."; }],
    [/^(.+) · pick a training$/, function (m) { return T(m[1]) + " · 훈련을 골라요"; }],
    [new RegExp("^(" + STAGES + ") rank$"), function (m) { return E[m[1]] + " 등급"; }],
    /* dog book */
    [/^Open pack ×(\d+)$/, function (m) { return "팩 열기 ×" + m[1]; }],
    [/^Open ×(\d+)$/, function (m) { return "열기 ×" + m[1]; }],
    [/^Kit (\d+) ›$/, function (m) { return "장비 " + m[1] + " ›"; }],
    [/^Auto kit · Level (\d+)$/, function (m) { return "자동 장비 · 레벨 " + m[1]; }],
    [/^(\d+) \/ 10 correct · Keep playing!$/, function (m) { return "정답 " + m[1] + " / 10 · 계속 놀아요!"; }],
    [/^(\d) \/ 6 · (Got|Earn) (.+?)( \S+)?$/, function (m) { return m[1] + " / 6 · " + T(m[3]) + (m[4] || "") + (m[2] === "Got" ? " 받았어요" : " 받기"); }],
    [/^(\d+) bones$/, function (m) { return "뼈다귀 " + m[1] + "개"; }],
    [/^(\d) \/ 6 gifts$/, function (m) { return "선물 " + m[1] + " / 6"; }],
    [/^(\d) \/ 6 garden gifts$/, function (m) { return "정원 선물 " + m[1] + " / 6"; }],
    [/^(\d+) more right answers to level up$/, function (m) { return "레벨 업까지 정답 " + m[1] + "개"; }],
    [/^(\d+) right$/, function (m) { return "정답 " + m[1] + "개"; }],
    [/^Get it right on your first try for a star treat! \((\d) left today\)$/, function (m) { return "한 번에 맞히면 별 간식을 받아요! (오늘 " + m[1] + "개 남음)"; }],
    [/^(\S+) (.+) added to your village!$/, function (m) { return m[1] + " " + T(m[2]) + " 마을에 생겼어요!"; }],
    [/^Keep (.+)$/, function (m) { return T(m[1]) + " 그대로 두기"; }],
    [/^Invite (.+)$/, function (m) { return T(m[1]) + " 초대하기"; }],
    [/^(\d+) \/ 30 solved · (.+)$/, function (m) { return m[1] + " / 30 풀었어요 · " + T(m[2]); }],
    [/^You have (\d+) bones\. A card brings a visitor to your village\.$/, function (m) { return "뼈다귀가 " + m[1] + "개 있어요. 카드를 고르면 마을에 손님이 와요."; }],
    [/^Earn (\d+) more bones in games\.$/, function (m) { return "게임에서 뼈다귀 " + m[1] + "개를 더 모아요."; }],
    [/^Adopt · (\d+)$/, function (m) { return "데려오기 · " + m[1]; }],
    [/^Spend (\d+) bones$/, function (m) { return "뼈다귀 " + m[1] + "개 쓰기"; }],
    [/^Choose for (\d+) bones$/, function (m) { return "뼈다귀 " + m[1] + "개로 고르기"; }],
    [/^Right! (\S+)( · \+1 ★ treat)?( · Free pack!)?$/, function (m) { return "정답! " + m[1] + (m[2] ? " · ★ 간식 +1" : "") + (m[3] ? " · 무료 팩!" : ""); }],
    [/^Meet (.+) · visiting dog$/, function (m) { return T(m[1]) + " 만나기 · 놀러 온 강아지"; }],
    [/^Care for (.+)$/, function (m) { return T(m[1]) + " 돌보기"; }],
    [/^(.+) loves that!$/, function (m) { return T(m[1]) + ": 정말 좋아해요!"; }],
    [/^Yum! (.+) is happy!$/, function (m) { return "냠냠! " + T(m[1]) + ": 행복해요!"; }],
    [/^Give ★ · (\d+) left$/, function (m) { return "★ 주기 · " + m[1] + "개 남음"; }],
    [/^Earn ★ · (\d)\/5$/, function (m) { return "★ 모으기 · " + m[1] + "/5"; }],
    [/^(Best friend|Friend|Just met) · (\d)\/6 ♥$/, function (m) { return E[m[1]] + " · " + m[2] + "/6 ♥"; }],
    /* dog math (card puzzles) */
    [/^Which weighs more\? (\d+) kg or (\d+) kg\?$/, function (m) { return "어느 쪽이 더 무거울까요? " + m[1] + " kg 아니면 " + m[2] + " kg?"; }],
    [/^Your pup has (\d+) toys\. Add 3 more\. How many now\?$/, function (m) { return "강아지에게 장난감이 " + m[1] + "개 있어요. 3개를 더 줘요. 모두 몇 개일까요?"; }],
    [/^Start at (\d+) and count up 3\.$/, function (m) { return m[1] + "에서 시작해서 3만큼 세어 올라가요."; }],
    [/^(\d+) dogs have 4 paws each\. How many paws\?$/, function (m) { return "강아지 " + m[1] + "마리는 발이 4개씩 있어요. 발은 모두 몇 개일까요?"; }],
    [/^Share (\d+) balls equally among (\d+) dogs\. How many each\?$/, function (m) { return "공 " + m[1] + "개를 강아지 " + m[2] + "마리에게 똑같이 나눠 줘요. 한 마리에 몇 개일까요?"; }],
    [/^This dog is (\d+) cm tall\. How much taller than a 12 cm toy\?$/, function (m) { return "이 강아지는 키가 " + m[1] + " cm예요. 12 cm 장난감보다 얼마나 더 클까요?"; }],
    [/^Three dogs weigh (\d+), (\d+) and (\d+) kg\. What is the mean in kg\?$/, function (m) { return "강아지 세 마리의 몸무게가 " + m[1] + ", " + m[2] + ", " + m[3] + " kg이에요. 평균은 몇 kg일까요?"; }],
    [/^Add the 3 weights, then divide by 3\.$/, function () { return "몸무게 3개를 더한 다음 3으로 나눠요."; }],
    [/^Each day uses (\d+) g of treats at the park\. How many days will (\d+) kg last\?$/, function (m) { return "공원에서 하루에 간식을 " + m[1] + " g씩 먹어요. " + m[2] + " kg이면 며칠 동안 먹을 수 있을까요?"; }],
    [/^Convert kg to g, then divide by (\d+)\.$/, function (m) { return "kg을 g으로 바꾼 다음 " + RO(m[1]) + " 나눠요."; }],
    /* compare two dogs */
    [/^(.+) and (.+) have the same (weight|height)\. How many (kg|cm) is each dog\?$/, function (m) { return J(T(m[1]), "과", "와") + " " + J(T(m[2]), "은", "는") + " " + NOUN[m[3]] + "가 같아요. 한 마리는 몇 " + m[4] + "일까요?"; }],
    [/^Which dog is (heavier|lighter|taller|shorter), (.+) or (.+)\? Choose its (weight|height) in (kg|cm)\.$/, function (m) { return J(T(m[2]), "과", "와") + " " + T(m[3]) + " 중 누가 " + MORE[m[1]] + "? 그 강아지의 " + NOUN[m[4]] + "(" + m[5] + ")를 골라요."; }],
    [/^How many (kg|cm|grams|millimetres) (heavier|taller) is (.+) than (.+)\?$/, function (m) { return J(T(m[3]), "은", "는") + " " + T(m[4]) + "보다 몇 " + UNIT[m[1]] + " " + (m[2] === "heavier" ? "더 무거울까요?" : "더 클까요?"); }],
    [/^What is the difference between the two (weight|height)s, in (kg|cm|grams|millimetres)\?$/, function (m) { return "두 " + NOUN[m[1]] + "의 차이는 몇 " + UNIT[m[2]] + "일까요?"; }],
    [/^Add the two (weight|height)s of (.+) and (.+)\. How many (kg|cm) in all\?$/, function (m) { return J(T(m[2]), "과", "와") + " " + T(m[3]) + "의 " + NOUN[m[1]] + "를 더해요. 모두 몇 " + m[4] + "일까요?"; }],
    [/^What is the mean \(average\) (weight|height) of (.+) and (.+), in (kg|cm|grams|millimetres)\?$/, function (m) { return J(T(m[2]), "과", "와") + " " + T(m[3]) + "의 평균 " + NOUN[m[1]] + "는 몇 " + UNIT[m[4]] + "일까요?"; }],
    [/^(.+)'s (weight|height) is what percent of (.+)'s (?:weight|height)\?$/, function (m) { return T(m[1]) + "의 " + NOUN[m[2]] + "는 " + T(m[3]) + "의 " + NOUN[m[2]] + "의 몇 퍼센트일까요?"; }],
    [/^The (weight|height)s of (.+) and (.+) are in the ratio (\d+) : (\d+)\. (In simplest form that is|Keep the same ratio:) (\d+) : \?$/, function (m) {
      return J(T(m[2]), "과", "와") + " " + T(m[3]) + "의 " + NOUN[m[1]] + "의 비는 " + m[4] + " : " + m[5] + "예요. " + (m[6].charAt(0) === "I" ? "가장 간단한 비로 나타내면 " : "같은 비가 되게 해요: ") + m[7] + " : ?"; }],
    [/^Read the (kg|cm) number on a card\.$/, function (m) { return "카드에 있는 " + m[1] + " 숫자를 읽어요."; }],
    [/^Look at the (kg|cm) numbers\. The (bigger|smaller) number is the (heavier|lighter|taller|shorter) dog\.$/, function (m) { return m[1] + " 숫자를 봐요. " + (m[2] === "bigger" ? "더 큰" : "더 작은") + " 수가 " + MOREA[m[3]] + " 강아지예요."; }],
    [/^Take the smaller number away from the bigger one: (.+)\.$/, function (m) { return "큰 수에서 작은 수를 빼요: " + m[1] + "."; }],
    [/^Add the ones first, then the tens: (.+)\.$/, function (m) { return "일의 자리를 먼저 더하고, 그다음 십의 자리를 더해요: " + m[1] + "."; }],
    [/^Subtract first, then change the unit: (.+)\.$/, function (m) { return "먼저 뺀 다음 단위를 바꿔요: " + m[1] + "."; }],
    [/^Change to (?:grams|millimetres) first \((.+)\), add them, then divide by 2\.$/, function (m) { return "먼저 단위를 바꿔요(" + m[1] + "). 더한 다음 2로 나눠요."; }],
    [/^Divide (\d+) by (\d+), then multiply by 100\.$/, function (m) { return J(m[1], "을", "를") + " " + RO(m[2]) + " 나눈 다음 100을 곱해요."; }],
    [/^Find what (\d+) was multiplied by\. Multiply (\d+) by the same number\.$/, function (m) { return m[1] + "에 얼마를 곱했는지 찾아요. " + m[2] + "에도 같은 수를 곱해요."; }]
  ];

  function core(c) {
    if (own.call(E, c)) return E[c];
    for (var i = 0; i < R.length; i++) {
      var m = R[i][0].exec(c);
      if (m) { var r = R[i][1](m); if (r != null) return r; }
    }
    if (c.indexOf(" · ") > 0) {   // "A · B": translate the parts that are known
      var hit = false, parts = c.split(" · ").map(function (p) { var r2 = core(p); if (r2 !== null) { hit = true; return r2; } return p; });
      if (hit) return parts.join(" · ");
    }
    return null;
  }
  var cache = new Map();
  var PUP_KO = { Olive: "올리브", Dough: "도우", Roni: "로니", Cheddar: "체다" }, PUP_RE = /\b(?:Olive|Dough|Roni|Cheddar)\b/;
  function tr(s) {
    if (typeof s !== "string" || s.length < 2) return s;
    var got = cache.get(s); if (got !== undefined) return got;
    var out = s;
    if (/[A-Za-z]{2}/.test(s)) {
      var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), r = null;
      try { r = core(m[2].replace(/\s+/g, " ")); } catch (e) { r = null; }
      if (r !== null) out = m[1] + r + m[3];
      /* 12-19: the four default pup names are written in Hangul (Olive -> 올리브), also inside a longer line
         ("조종사 Olive", "Olive가 ..."). mypup.js saves an unrenamed pup as the English default, so this is what turns it
         into Korean on every screen. Any other nickname stays as typed. Known limit: a nickname that is exactly one of
         these four English words is shown in Hangul too. */
      if (PUP_RE.test(out)) out = out.replace(/\b(?:Olive|Dough|Roni|Cheddar)\b/g, function (n) { return PUP_KO[n]; });
    }
    if (cache.size > 4000) cache.clear();
    cache.set(s, out);
    return out;
  }

  /* ---------- DOM ---------- */
  var SKIP = "script,style,[data-noko],#familyAmount,#gateQ,#gateTyped,#vSum,#bankN,#closetN,.wordmark,#albumN";
  var ATTRS = ["aria-label", "title", "placeholder", "alt"];
  function skipped(el) { return !el || el.nodeType !== 1 || !!el.closest(SKIP); }
  function doText(n) {
    // Keep answers and form values intact while still localizing their accessible labels.
    if (skipped(n.parentNode) || n.parentNode.closest("textarea,input,select,#vBalls")) return;
    var v = n.nodeValue, t = tr(v);
    if (t !== v) n.nodeValue = t;
  }
  function doAttr(el, a) { var v = el.getAttribute(a); if (v) { var t = tr(v); if (t !== v) el.setAttribute(a, t); } }
  function doAttrs(el) { for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute(ATTRS[i])) doAttr(el, ATTRS[i]); }
  function scan(node) {
    if (!node) return;
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    doAttrs(node);
    var w = document.createTreeWalker(node, 5 /* elements + text */), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (!n.closest(SKIP)) doAttrs(n);
    }
  }
  function onChange(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === "childList") { for (var k = 0; k < r.addedNodes.length; k++) scan(r.addedNodes[k]); }
      else if (r.type === "characterData") doText(r.target);
      else if (r.attributeName && !skipped(r.target)) doAttr(r.target, r.attributeName);
    }
  }

  /* ---------- canvas text inside the village dialog (lounge, yard, cove) ---------- */
  var inVillage = new WeakMap();
  function hookCanvas() {
    var C = window.CanvasRenderingContext2D; if (!C) return;
    ["fillText", "strokeText", "measureText"].forEach(function (name) {
      var orig = C.prototype[name]; if (typeof orig !== "function") return;
      C.prototype[name] = function (text) {
        if (typeof text === "string" && text.length > 1 && root.lang === "ko") {
          var cv = this.canvas, on = cv ? inVillage.get(cv) : false;
          if (on === undefined) { on = !!(cv.closest && cv.closest("#village")); inVillage.set(cv, on); }
          if (on) arguments[0] = tr(text);
        }
        return orig.apply(this, arguments);
      };
    });
  }

  var started = false;
  function start() {
    if (started || !ko()) return; started = true;
    hookCanvas();
    var go = function () {
      scan(document.body);
      new MutationObserver(onChange).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }

  window.ZKo = function (text) { return ko() ? tr(text) : text; };
  window.ZKo.active = ko;
  window.ZKo.scan = function (el) { if (ko()) scan(el || document.body); };

  if (ko()) start();
  else new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ["lang"] });   // the language switch sets lang later (EN: nothing else runs)
})();
