/* A short, read-only scene for each day in the four existing story arcs.
   This file loads only when the child opens an earned chapter. */
(() => {
  "use strict";
  const books = [
    [ // Olive follows a scent.
      ["field","play","trail",
        "I put my nose in the grass. Sniff, sniff. Warm bread? A red thread tickled my whiskers.",
        "풀밭에 코를 쏙 묻었어. 킁킁, 따뜻한 빵 냄새가 나! 빨간 실 한 올이 코끝을 간질였어.",
        {tease:{en:"What is tickling my nose in the grass?",ko:"풀밭에서 내 코를 간질인 건 뭘까?"},was:{en:"a red thread",ko:"빨간 실이었어"}}],
      ["brook","run","banks",
        "Two paw prints on this bank, two on the other. I jumped the stream in one big leap!",
        "개울 이쪽에 발자국 둘, 건너편에 또 둘. 나도 힘껏 뛰어서 개울을 폴짝 건넜어!",
        {tease:{en:"What did someone leave by the water?",ko:"개울을 건넌 친구가 뭘 남겼을까?"},was:{en:"paw prints",ko:"발자국이었어"}}],
      ["brook","happy","scarf",
        "A red scarf fluttered in the reeds. One end was coming undone. The thread in the grass fit perfectly.",
        "갈대 사이로 빨간 목도리가 팔랑였어. 풀린 끝자락에 아까 그 빨간 실이 꼭 맞았지.",
        {tease:{en:"What is that red thing in the reeds?",ko:"갈대 사이에서 팔랑이는 빨간 건 뭘까?"},was:{en:"a red scarf",ko:"빨간 목도리였어"}}],
      ["hill","play","scarf",
        "A shivering rabbit tried on the scarf. It went around twice, with just enough left for a bow.",
        "오들오들 떨던 토끼에게 목도리를 둘러 줬어. 두 바퀴 감으니 딱 리본을 묶을 만큼 남았지.",
        {tease:{en:"What can keep a shivery friend warm?",ko:"오들오들 떠는 친구를 뭐가 따뜻하게 해 줄까?"},was:{en:"the red scarf",ko:"빨간 목도리였어"}}],
      ["field","run","crumbs",
        "“Come and meet my grandma!” called the rabbit. Around the bend I saw three crumbs, then two more.",
        "“우리 할머니를 만나러 가자!” 토끼가 앞장섰어. 모퉁이에 빵 부스러기 세 개, 그 너머에 두 개가 더 보였어.",
        {tease:{en:"What did someone drop around the bend?",ko:"모퉁이에 누가 뭘 흘리고 갔을까?"},was:{en:"bread crumbs",ko:"빵 부스러기였어"}}],
      ["hill","happy","flour",
        "The air smelled sweet and spicy. The rabbit sneezed. Three little puffs of flour rose over the fence.",
        "달콤하고 알싸한 계피 향에 토끼가 재채기했어. 담장 너머로 하얀 밀가루 구름이 세 번, 퐁퐁퐁!",
        {tease:{en:"What goes puff, puff, puff over the fence?",ko:"담장 너머로 퐁퐁퐁 솟는 하얀 건 뭘까?"},was:{en:"puffs of flour",ko:"밀가루 구름이었어"}}],
      ["bakery","happy","twist",
        "Grandma had twisted two strips of dough into a scarf. “For our best detective!” she said. It was still warm.",
        "할머니가 반죽 두 줄을 꼬아 목도리 빵을 구웠어. “우리 꼬마 탐정에게!” 빵에서 따끈한 김이 모락모락 났지.",
        {tease:{en:"What warm treat is waiting for me?",ko:"나를 기다리는 따끈한 건 뭘까?"},was:{en:"a twisty bread",ko:"꽈배기 빵이었어"}}],
      // 8-14: who is the party on the plaza for? One clue a day, in the order of the morning walks (street/street.js).
      ["field","play","trail",
        "I finished my scarf bread and found another red thread. It led to a red tablecloth on the plaza. Who is going to eat here?",
        "목도리 빵을 다 먹고 나니 빨간 실이 또 있었어. 살금살금 따라가 보니 광장에 빨간 식탁보! 누가 여기서 밥을 먹지?",
        {tease:{en:"What thin thing leads me to the plaza?",ko:"나를 광장까지 데려간 가느다란 건 뭘까?"},was:{en:"a red thread",ko:"빨간 실이었어"}}],
      ["garden","sit","eyes",
        "The little lamps were all dark. But below them two green lights blinked. A kitten! We yawned and pretended not to look.",
        "꼬마전구는 모두 꺼져 있었어. 그런데 그 밑에서 초록 불 두 개가 깜박! 아기 고양이였어. 우린 모르는 척 하품했지.",
        {tease:{en:"What is blinking under the dark lamps?",ko:"꺼진 전구 밑에서 깜박이는 건 뭘까?"},was:{en:"a kitten’s eyes",ko:"아기 고양이 눈이었어"}}],
      ["bakery","play","prints",
        "I walked across the empty tray. Eight steps! Sadly, that's too big for one. Oops, two shiny paw prints. Both are mine.",
        "빈 쟁반을 가로질러 재 보니 여덟 걸음! 아쉽지만 혼자 먹기엔 너무 커. 앗, 쟁반에 내 발자국이 두 개 찍혔네.",
        {tease:{en:"What did I leave on something very shiny?",ko:"반짝이는 것 위에 내가 뭘 남겼을까?"},was:{en:"my own paw prints",ko:"내 발자국이었어"}}],
      ["field","happy","feather",
        "I tried four cushions. The third was so soft that I fell asleep. A feather on my nose woke me. Who are the other three for?",
        "방석 네 개에 차례로 누웠어. 세 번째에서 깜박 잠들었는데 깃털이 코를 간질였지. 나는 하나인데 왜 네 개일까?",
        {tease:{en:"What soft thing woke me from my nap?",ko:"쿨쿨 자던 나를 뭐가 깨웠을까?"},was:{en:"a feather",ko:"깃털이었어"}}],
      ["hill","play","flour",
        "I tapped three party letters. Puff, puff, puff! Flour from the bakery! I sniffed them all, but none had my name. Hmm.",
        "파티 편지 세 통을 톡톡 치니 하얀 밀가루가 퐁, 퐁, 퐁! 빵집 냄새야. 그런데 내 이름은 없었어. 흠, 수상한데?",
        {tease:{en:"What puffs out of the party mail?",ko:"파티 우편물을 톡 치면 뭐가 나올까?"},was:{en:"puffs of flour",ko:"밀가루 구름이었어"}}],
      ["field","sit","crumbs",
        "Three crumbs in front of the table, two more behind it. Six ears ducked down! I licked my paw as if I saw nothing.",
        "탁자 앞에 부스러기 세 개, 뒤에 두 개 더. 따라가니 귀 여섯 개가 쏙 숨었어! 나는 못 본 척 앞발만 핥았지.",
        {tease:{en:"What little things lead me to a secret?",ko:"비밀을 향해 콕콕 떨어진 건 뭘까?"},was:{en:"bread crumbs",ko:"빵 부스러기였어"}}],
      ["bakery","happy","twist",
        "I chewed and counted. Four cushions, three letters, six ears… aha! I think I know who the party is for. Don't tell!",
        "꽈배기 빵을 씹으며 세어 봤어. 방석 넷, 편지 셋, 귀 여섯… 아하! 누구를 위한 파티인지 알 것 같아. 말하지 마, 쉿!",
        {tease:{en:"What do I chew while I think?",ko:"곰곰이 생각하면서 내가 먹은 건 뭘까?"},was:{en:"a twisty bread",ko:"꽈배기 빵이었어"}}]
    ],
    [ // Dough waits for the young bird's family.
      ["hill","play","song",
        "I was counting the leaves that fell on my nose. One, two… peep! Leaves don't usually sing.",
        "코 위에 떨어진 나뭇잎을 세고 있었어. 하나, 둘… 삐약! 나뭇잎이 노래도 하나?",
        {tease:{en:"What do I hear among the leaves?",ko:"나뭇잎 사이에서 뭐가 들려왔을까?"},was:{en:"a little song",ko:"작은 노랫소리였어"}}],
      ["field","play","chick",
        "Two bright eyes blinked under the hedge. A little bird tried its wings. Flap, flap, plop!",
        "울타리 밑에서 까만 눈 두 개가 깜박였어. 아기 새가 날개를 폈어. 파닥파닥, 폴짝!",
        {tease:{en:"Whose bright eyes are blinking down low?",ko:"저 아래에서 눈을 깜박이는 건 누굴까?"},was:{en:"a baby bird",ko:"아기 새였어"}}],
      ["field","sit","chick",
        "I backed up three steps to give the bird some room. Then I sat very still. Even my tail waited.",
        "아기 새가 편하게 움직이도록 세 걸음 물러났어. 꼬리도 살랑이지 않고 가만히 기다렸지.",
        {tease:{en:"Who needs me to sit very, very still?",ko:"누구를 위해 꼬리까지 꾹 참았을까?"},was:{en:"the baby bird",ko:"아기 새였어"}}],
      ["hill","happy","family",
        "One chirp came from below. Two came from above. Mama bird landed beside her little one.",
        "아래에서 짹 한 번, 위에서 짹짹 두 번. 엄마 새가 아기 새 옆에 사뿐히 내려앉았어.",
        {tease:{en:"Who is calling from up above?",ko:"위에서 짹짹 대답한 건 누굴까?"},was:{en:"a bird family",ko:"아기 새네 가족이었어"}}],
      ["hill","play","feather",
        "A striped feather drifted down. Four pale stripes, then a dark tip. I tucked it into our adventure book.",
        "깃털 하나가 빙글빙글 내려왔어. 연한 줄무늬 네 개에 까만 끝. 우리 모험책에 책갈피로 꽂았어.",
        {tease:{en:"What comes spinning down to say thank you?",ko:"빙글빙글 내려온 고마운 선물은 뭘까?"},was:{en:"a striped feather",ko:"줄무늬 깃털이었어"}}],
      ["field","sit","song",
        "Mama sang two short notes and one long one. The little bird sang them back. Can you whistle that tune?",
        "엄마 새가 짧게 두 번, 길게 한 번 노래했어. 아기 새도 따라 했어. 짹짹, 째애액! 너도 해 볼래?",
        {tease:{en:"What will the birds teach us?",ko:"새들이 우리에게 뭘 가르쳐 줄까?"},was:{en:"a little song",ko:"짧은 노래였어"}}],
      ["hill","run","bird",
        "The little bird flew from the first fence post to the third. I ran beside it, all four paws in the air!",
        "아기 새가 첫 번째 말뚝에서 세 번째 말뚝까지 날았어. 나도 네 발이 모두 뜨도록 옆에서 달렸지!",
        {tease:{en:"Who races me along the fence posts?",ko:"말뚝 옆에서 나랑 시합한 건 누굴까?"},was:{en:"our baby bird",ko:"아기 새였어"}}],
      ["field","run","bird",
        "I ran after our little bird to the plaza. A red tablecloth was about to fly off too! I held it down with my big paw.",
        "하늘을 나는 아기 새를 따라 광장까지 달렸어. 빨간 식탁보도 날아가려고 해서 큰 발로 꾹! 누가 깔아 뒀을까?",
        {tease:{en:"Who do I follow to the plaza?",ko:"누구를 따라 광장까지 달렸을까?"},was:{en:"our baby bird",ko:"아기 새였어"}}],
      ["field","sit","chick",
        "I counted the dark little lamps. One, two, three, four, five… peep! Number six was our bird, the brightest of them all.",
        "꺼진 꼬마전구를 세어 봤어. 하나, 둘, 셋, 넷, 다섯… 삐약! 여섯 번째는 아기 새였어. 그래도 제일 반짝거렸지.",
        {tease:{en:"Five lamps are dark. Who is number six?",ko:"꺼진 전구 다섯 개, 여섯 번째는 누굴까?"},was:{en:"our baby bird",ko:"아기 새였어"}}],
      ["bakery","play","paw",
        "I have the biggest paws of all my friends. On that empty tray they looked tiny! It must be dinner for four, at least.",
        "친구들 중에 내 발이 제일 커. 그런데 빈 쟁반에 올리니 콩알만 해 보여! 넷이 배불리 먹어도 남겠는걸.",
        {tease:{en:"What did I put down to see how big it is?",ko:"얼마나 큰지 재 보려고 내가 뭘 올렸을까?"},was:{en:"my paw",ko:"내 발이었어"}}],
      ["field","sit","feather",
        "I sat on one of four cushions, very gently. Puff! Out came a feather. Only half of me fit. Who will sit on the other three?",
        "방석 네 개 중 하나에 살살 앉았어. 푸슉, 깃털이 날아올랐지! 엉덩이는 반만 올라갔어. 나머지 셋은 누구 자리일까?",
        {tease:{en:"What flies up when I sit down?",ko:"내가 살살 앉자 뭐가 날아올랐을까?"},was:{en:"a feather",ko:"깃털이었어"}}],
      ["hill","happy","family",
        "Mama bird had two party letters, the little one had one. I gave them a ride. “Whose party is it?” They only giggled.",
        "엄마 새가 파티 편지 두 통, 아기 새가 한 통을 들고 왔어. 등에 태워 주며 누구 파티냐고 물으니 짹짹 웃기만 했어.",
        {tease:{en:"Who wants a ride on my back?",ko:"내 등에 올라탄 건 누굴까?"},was:{en:"a bird family",ko:"아기 새네 가족이었어"}}],
      ["field","sit","song",
        "Someone hummed behind the table. Two short notes, one long. Our song! Six ears hid, so I turned around and counted to ten.",
        "탁자 뒤에서 짧게 두 번, 길게 한 번. 아기 새 노래잖아! 귀 여섯 개가 쏙 숨기에 나는 뒤돌아 열까지 세어 줬어.",
        {tease:{en:"What is that sound behind the table?",ko:"탁자 뒤에서 뭐가 들려왔을까?"},was:{en:"our little song",ko:"우리가 배운 노래였어"}}],
      ["hill","happy","chick",
        "Four cushions, three letters, six ears… peep! Oh, I think I know who it is for! I sat on my wagging tail. Don't tell!",
        "방석 넷, 편지 셋, 귀 여섯… 삐약! 아, 누구 파티인지 알 것 같아! 흔들리는 꼬리를 얼른 깔고 앉았어. 말하지 마, 쉿!",
        {tease:{en:"Who says peep when I solve it?",ko:"내가 답을 알아낼 때 누가 옆에 있었을까?"},was:{en:"our baby bird",ko:"아기 새였어"}}]
    ],
    [ // Roni makes room for someone smaller.
      ["hill","play","prints",
        "The gate was shut, but a gap at the bottom was just my size. Ears down, tummy flat, and through!",
        "문은 닫혔지만 아래에 내 몸만 한 틈이 있었어. 귀를 접고 배를 바닥에 붙여서 쏙!",
        {tease:{en:"What did I leave on the other side?",ko:"내가 건너편에 뭘 남기고 왔을까?"},was:{en:"my paw prints",ko:"내 발자국이었어"}}],
      ["garden","play","bloom",
        "I turned left at two pink flowers and right at a yellow one. The stems made a tunnel over my head.",
        "분홍 꽃 두 송이에서 왼쪽으로, 노란 꽃 한 송이에서 오른쪽으로! 꽃줄기들이 머리 위로 터널을 만들었어.",
        {tease:{en:"What tells me left or right?",ko:"왼쪽인지 오른쪽인지 뭐가 알려 줄까?"},was:{en:"pink and yellow flowers",ko:"분홍 꽃과 노란 꽃이었어"}}],
      ["garden","run","trail",
        "The long way home took ten jumps. Through the flowers it took just six. I went back to check.",
        "집까지 큰길로 가면 열 번 뛰어야 하는데 꽃길로 가니 여섯 번이면 됐어. 다시 뛰어 봐도 같았지!",
        {tease:{en:"How do I get home in only six jumps?",ko:"열 번 뛸 길을 여섯 번 만에! 뭘 찾았을까?"},was:{en:"a path through the flowers",ko:"꽃밭 사이 오솔길이었어"},shade:"path"}],
      ["hill","run","prints",
        "I raced my shadow home. At the corner I stopped. My shadow stopped too, but the footsteps kept going.",
        "그림자랑 집까지 달리기 시합을 했어. 내가 멈추자 그림자도 멈췄는데, 뒤에서 또각또각 소리가 났어.",
        {tease:{en:"I stop, and tap, tap! What is behind me?",ko:"내가 멈춰도 또각또각, 내 뒤에 뭐가 생겼을까?"},was:{en:"someone’s paw prints",ko:"누군가의 발자국이었어"}}],
      ["field","play","paw",
        "Beside my paw print was a much smaller one. I put my paw next to it. Two of those would fit inside mine!",
        "내 발자국 옆에 아주 작은 발자국이 있었어. 발을 대 보니 작은 발자국 두 개가 쏙 들어갈 것 같았지.",
        {tease:{en:"What small thing is right beside my foot?",ko:"내 발 바로 옆에 찍힌 조그만 건 뭘까?"},was:{en:"a tiny paw print",ko:"아주 작은 발자국이었어"}}],
      ["garden","sit","eyes",
        "Two green eyes peeked through the flowers. I took one step back. A tiny nose came one step closer.",
        "꽃 사이에서 초록 눈 두 개가 빼꼼 보였어. 내가 한 걸음 물러나자 작은 코가 한 걸음 다가왔지.",
        {tease:{en:"What is glowing between the flowers?",ko:"꽃 사이에서 반짝인 초록빛은 뭘까?"},was:{en:"two green eyes",ko:"초록 눈 두 개였어"}}],
      ["garden","happy","kitten",
        "“Meow!” The kitten showed me an even smaller path. This time I let my new friend lead the way.",
        "“야옹!” 아기 고양이가 더 작은 오솔길을 보여 줬어. 이번엔 새 친구가 앞장서고 내가 뒤따라갔어.",
        {tease:{en:"Whose green eyes were they?",ko:"그 초록 눈은 누구 눈이었을까?"},was:{en:"a kitten",ko:"아기 고양이였어"}}],
      ["field","run","kitten",
        "The kitten's path came out at the plaza! I zoomed three times under a red tent. Oh! It was a tablecloth on a table.",
        "아기 고양이를 따라가니 광장이 나왔어! 빨간 천막 밑을 쌩쌩 세 바퀴 돌았지. 어? 천막이 아니라 식탁보였네.",
        {tease:{en:"Who shows me the way to the plaza?",ko:"광장 가는 길을 누가 알려 줬을까?"},was:{en:"my kitten friend",ko:"아기 고양이였어"}}],
      ["field","play","trail",
        "The string of lamps was all twisted. I ran three circles the other way, and it came loose! Still no light. Waiting is hard.",
        "꼬마전구 줄이 뱅글뱅글 꼬여 있었어. 내가 거꾸로 세 바퀴 도니 스르륵! 불은 언제 켜질까? 기다리는 게 제일 어려워.",
        {tease:{en:"What went round and round and got stuck?",ko:"뱅글뱅글 돌다가 엉켜 버린 건 뭘까?"},was:{en:"a string of little lamps",ko:"꼬마전구 줄이었어"},shade:"lamps"}],
      ["bakery","run","crumbs",
        "I raced around the empty tray. Twenty steps! I stopped so fast that five biscuit crumbs flew off me. What goes on it?",
        "빈 쟁반 둘레를 쌩 달렸어. 스무 걸음! 급히 멈추니 비스킷 부스러기 다섯 개가 튀었지. 여기에 뭘 담을까? 궁금해!",
        {tease:{en:"What flew off me when I stopped?",ko:"급히 멈추자 나한테서 뭐가 튀었을까?"},was:{en:"biscuit crumbs",ko:"비스킷 부스러기였어"}}],
      ["garden","run","bloom",
        "I hopped over four cushions and into the flowers! Two pink, one yellow. But why four cushions? There is only one of me.",
        "방석 네 개를 콩콩콩콩 건너 꽃밭에 쏙! 분홍 꽃 둘, 노란 꽃 하나. 그런데 방석이 왜 네 개지? 나는 하난데.",
        {tease:{en:"Four hops, then plop! What did I land in?",ko:"콩콩콩콩 쏙! 내가 어디에 빠졌을까?"},was:{en:"flowers",ko:"꽃밭이었어"}}],
      ["hill","play","paw",
        "Three party letters! My teeth got tickly, but I held on. A tiny paw print sat next to mine. My kitten friend came to look!",
        "파티 편지 세 통! 이빨이 근질근질했지만 꾹 참았어. 내 발자국 옆에 아주 작은 발자국. 고양이도 궁금했구나?",
        {tease:{en:"What tiny mark is next to mine?",ko:"내 옆에 콕 찍힌 작은 건 뭘까?"},was:{en:"the kitten’s paw print",ko:"아기 고양이 발자국이었어"}}],
      ["field","run","eyes",
        "Two green eyes behind the table! And six ears! I got there in one blink, but they were gone. Who is faster than me?",
        "탁자 뒤에서 초록 눈 두 개가 반짝, 귀 여섯 개가 쫑긋! 쌩 달려갔는데 벌써 없어. 나보다 빠른 애들이 있다고?",
        {tease:{en:"What flashes behind the table?",ko:"탁자 뒤에서 뭐가 반짝했을까?"},was:{en:"two green eyes",ko:"초록 눈 두 개였어"}}],
      ["hill","run","prints",
        "Four cushions, three letters, six ears… zing! I think I know who it is for! I ran ten laps to keep it in. Don't tell!",
        "방석 넷, 편지 셋, 귀 여섯… 번쩍! 누구 파티인지 알 것 같아! 말하고 싶어서 열 바퀴나 뛰었어. 너도 말하지 마, 쉿!",
        {tease:{en:"What is left after ten happy laps?",ko:"신나서 열 바퀴 뛰면 뭐가 남을까?"},was:{en:"lots of my paw prints",ko:"내 발자국이었어"}}]
    ],
    [ // Cheddar chases a ball and takes a bubbly bath.
      ["field","run","ball",
        "My ball bounced once on the path, twice on the grass, then vanished. I heard a great big splash.",
        "공이 길에서 한 번, 풀밭에서 두 번 튀더니 사라졌어. 잠깐 뒤에 첨벙 소리가 났지.",
        {tease:{en:"What goes bounce, bounce, splash?",ko:"통, 통통, 첨벙! 이건 무슨 소리일까?"},was:{en:"my red ball",ko:"내 빨간 공이었어"}}],
      ["pond","play","float",
        "A round red dot bobbed between two lily pads. My ball! The ripples made it look like two balls.",
        "연잎 두 장 사이로 빨간 점이 둥실둥실. 내 공이야! 물결에 비친 모습까지 보니 두 개 같았어.",
        {tease:{en:"What is bobbing between the lily pads?",ko:"연잎 사이에 둥실둥실 뜬 건 뭘까?"},was:{en:"my ball on the water",ko:"물에 뜬 내 공이었어"}}],
      ["pond","happy","splash",
        "I paddled with my front paws, then my back paws. All four together worked best. I was swimming!",
        "앞발로 저어 보고 뒷발로도 저어 봤어. 네 발을 다 쓰니 쭉쭉 나아갔어. 나, 헤엄치고 있어!",
        {tease:{en:"What flies up when four paws paddle?",ko:"네 발로 힘껏 저으면 뭐가 튈까?"},was:{en:"drops of water",ko:"물방울이었어"}}],
      ["pond","play","ball",
        "I nudged the ball to the bank with my nose. One last push and it rolled straight into your hands.",
        "코로 공을 톡톡 밀며 물가로 돌아왔어. 마지막으로 한 번 더 톡! 공이 네 손 안으로 굴러갔어.",
        {tease:{en:"What do I push along with my nose?",ko:"내가 코로 톡톡 밀고 온 건 뭘까?"},was:{en:"my red ball",ko:"내 빨간 공이었어"}}],
      ["hill","happy","splash",
        "I shook from my nose to my tail. Drops flew in every direction. A little rainbow appeared over your shoes.",
        "코끝부터 꼬리까지 탈탈탈! 물방울이 사방으로 튀었어. 네 신발 위에 작은 무지개가 떴지.",
        {tease:{en:"I wiggle from nose to tail. What flies off?",ko:"코끝부터 꼬리까지 흔들면 뭐가 날아갈까?"},was:{en:"drops of water",ko:"물방울이었어"}}],
      ["hall","play","mud",
        "I left two rows of muddy paw prints. Three on the left and three on the right. Who made that seventh one?",
        "진흙 발자국이 두 줄로 남았어. 왼쪽에 세 개, 오른쪽에 세 개. 그런데 일곱 번째 발자국은 누구 거지?",
        {tease:{en:"What did I leave on the clean floor?",ko:"깨끗한 바닥에 내가 뭘 남겼을까?"},was:{en:"muddy paw prints",ko:"진흙 발자국이었어"}}],
      ["hall","happy","bubbles",
        "The ball had made a round muddy stamp! Into the bath we went. Now two clean noses peek out of the bubbles. One is the ball.",
        "공이 동그란 진흙 도장을 찍었구나! 같이 목욕했어. 거품 위로 내 코랑 빨간 공이 나란히 뽀송뽀송!",
        {tease:{en:"What is white and round and on my nose?",ko:"내 코에 붙은 하얗고 동그란 건 뭘까?"},was:{en:"soap bubbles",ko:"비누 거품이었어"}}],
      ["field","run","bubbles",
        "After our bath my bubbly ball rolled under a red tablecloth on the plaza. Red ball, red cloth! I walked past it three times.",
        "목욕한 공이 데굴데굴, 광장의 빨간 식탁보 밑으로 쏙! 빨간 공이랑 색이 똑같아서 세 번이나 그냥 지나쳤어.",
        {tease:{en:"What rolls away, still wet from the bath?",ko:"목욕하자마자 데굴데굴 굴러간 건 뭘까?"},was:{en:"my bubbly ball",ko:"거품 묻은 내 공이었어"}}],
      ["field","happy","splash",
        "The little lamps sparkled! Were they on? No, it was raindrops in the sun. I bumped the table and they all fell on my nose.",
        "꼬마전구가 반짝! 불이 켜졌나? 아니, 햇빛에 빛난 빗방울이었어. 탁자에 콩 부딪히니 내 코 위로 후드득!",
        {tease:{en:"I bump the table. What lands on my nose?",ko:"탁자에 콩! 내 코에 뭐가 떨어졌을까?"},was:{en:"drops of rain",ko:"빗방울이었어"}}],
      ["field","happy","float",
        "A giant tray of rainwater, with two leaves in it! I put in my ball, then me. Splash! Oh. It's a tray for food? Sorry!",
        "빗물 고인 커다란 쟁반에 나뭇잎 두 장이 동동. 공도 띄우고 나도 풍덩! 어? 음식 담는 쟁반이라고? 미안해!",
        {tease:{en:"What floats next to me in the plaza?",ko:"광장에서 나랑 같이 둥둥 뜬 건 뭘까?"},was:{en:"my ball and two leaves",ko:"내 공이랑 나뭇잎이었어"}}],
      ["hall","play","bubbles",
        "I sat on four cushions in turn. Oops, one got muddy! My ball and I washed it with bubbles. Who are they all for?",
        "방석 네 개에 차례로 앉았어. 앗, 하나에 진흙이! 공이랑 같이 거품으로 싹싹 빨았지. 그런데 다 누구 방석일까?",
        {tease:{en:"What washes a muddy spot away?",ko:"얼룩을 뭐로 싹싹 지웠을까?"},was:{en:"soap bubbles",ko:"비누 거품이었어"}}],
      ["hill","run","mud",
        "The wind took three party letters! I chased them. Three muddy prints left, three right, one round stamp. Got them all!",
        "파티 편지 세 통이 날아갔어! 왼쪽에 셋, 오른쪽에 셋, 진흙 발자국을 찍으며 쫓아갔지. 공도 콩! 휴, 다 잡았어.",
        {tease:{en:"What do I leave behind when I chase the wind?",ko:"바람을 쫓아 달리면 뭐가 남을까?"},was:{en:"muddy paw prints",ko:"진흙 발자국이었어"}}],
      ["field","play","ball",
        "I rolled my ball behind the table, and it rolled back. Again! Again! What a nice table. But do tables have six ears?",
        "공을 탁자 뒤로 굴리니 도로 굴러 나왔어. 또 굴려도 또 나와! 그런데 귀가 여섯 개 달린 탁자도 있나?",
        {tease:{en:"What keeps rolling back to me?",ko:"굴리면 자꾸 되돌아오는 건 뭘까?"},was:{en:"my red ball",ko:"내 빨간 공이었어"}}],
      ["field","happy","ball",
        "Four cushions, three letters, six ears… OH! I think I know who it is for! I bit my ball to keep quiet. Mmmf! Don't tell!",
        "방석 넷, 편지 셋, 귀 여섯… 아하! 누구 파티인지 알 것 같아! 말이 나올까 봐 공을 앙 물었어. 읍읍, 쉿!",
        {tease:{en:"What do I bite so that I stay quiet?",ko:"말이 나올까 봐 내가 뭘 앙 물었을까?"},was:{en:"my red ball",ko:"내 빨간 공이었어"}}]
    ]
  ];
  // tease: the question the day before, never the chapter's title. was: what the shadow turned out to be. shade: its shadow, when that is not the clue's own.
  // Each counted object in the story has a matching cut-out in the picture.
  const paw='<g fill="#a95b39" stroke="#6f3926" stroke-width="2"><ellipse cx="55" cy="68" rx="26" ry="20"/><ellipse cx="23" cy="43" rx="9" ry="13" transform="rotate(-20 23 43)"/><ellipse cx="44" cy="27" rx="9" ry="14"/><ellipse cx="68" cy="28" rx="9" ry="14"/><ellipse cx="88" cy="44" rx="9" ry="13" transform="rotate(22 88 44)"/></g>';
  const ball='<circle cx="55" cy="53" r="38" fill="#ed4036" stroke="#9e3027" stroke-width="2"/><g fill="none" stroke="#fef2a1" stroke-width="8"><path d="M22 36Q59 22 84 77M37 86Q59 39 89 37"/></g><ellipse cx="38" cy="32" rx="11" ry="6" fill="#fff" opacity=".8" transform="rotate(-31 38 32)"/>';
  const chick='<g stroke="#9b5221" stroke-width="2"><path d="M34 79v10h-9M61 78v11H49" stroke-width="4" fill="none"/><path fill="#ffd653" d="M85 44l19-11-7 25c-5 33-60 37-73 12C-2 20 55 4 68 27Q80 35 85 44Z"/><path fill="#ff9c2d" d="M25 40 6 48l19 7Z"/><path fill="#f6a732" d="M56 44q3 31 31 4-15 3-31-4Z"/></g><circle fill="#403537" cx="38" cy="37" r="5"/><circle fill="white" cx="37" cy="35" r="1.8"/><ellipse fill="#e5803d" cx="42" cy="50" rx="8" ry="4"/>';
  const kitten='<path fill="#f7ac50" stroke="#954f2d" stroke-width="3" d="M20 45 21 8 45 26Q55 23 65 26L91 8 90 45Q113 91 55 91T20 45Z"/><path fill="#ffe5bf" d="M55 57C17 42 12 88 55 88S93 42 55 57"/><path stroke="#c6763d" stroke-width="5" stroke-linecap="round" d="M45 29l2 6m8-7v10m10-9-2 6"/><g fill="#65c989" stroke="#234941" stroke-width="2"><ellipse cx="38" cy="54" rx="6" ry="8"/><ellipse cx="72" cy="54" rx="6" ry="8"/></g><path d="M38 50v8m34-8v8" stroke="#162e27" stroke-width="4" stroke-linecap="round"/><g stroke="#6a4432" fill="none" stroke-width="2"><path d="M53 67l2 2 2-2ZM55 68q-2 10-9 5m9-5q2 10 9 5M35 70l-30-3m31 9L7 82m68-12 30-3m-31 9 29 6"/></g>';
  const drops='<g fill="#92e4fb" stroke="#edffff" stroke-width="2"><path d="M36 9C43 34 64 47 41 56S18 42 36 9M13 58Q47 70 31 83T13 58M79 19Q49 43 69 50T79 19M98 59Q70 68 83 79T98 59"/></g>';
  const track=(x,y,scale)=>'<g data-track="" transform="translate('+x+' '+y+') scale('+scale+')">'+paw+'</g>';
  const prints='<g transform="translate(13 0) rotate(15 50 30) scale(.56)">'+paw+'</g><g transform="translate(55 50) rotate(-14 20 30) scale(.46)">'+paw+'</g>';
  const art={
    trail:'<path d="M9 74 Q85 104 92 54 C96 20 26 27 42 54 S76 36 50 26 Q29 18 14 28" stroke="#b12331" stroke-width="6" fill="none" stroke-linecap="round"/>',
    prints, ball, chick, kitten, splash:drops,
    banks:'<path d="M46 4Q70 29 52 53T62 102" stroke="#b5f4fc" stroke-width="16" stroke-linecap="round" fill="none"/>'+
      track(1,3,.38)+track(0,51,.38)+track(73,8,.38)+track(69,60,.38),
    paw:track(-4,14,.77)+track(73,2,.36),
    flour:[20,57,92].map((x,i)=>'<g transform="translate('+x+' '+[61,23,71][i]+')" fill="#fff9e7" stroke="#b98556" stroke-width="2"><path d="M-15 7C-28-2-20-12-11-10C-8-25 13-21 11-9C25-8 23 10 12 10Q-1 18-15 7Z"/></g>').join(""),
    twist:'<g transform="rotate(-26 56 52)" fill="none" stroke-linecap="round"><path d="M10 55Q22 22 40 52T72 53T103 54M10 49Q24 79 40 53T72 51T103 53" stroke="#8e4320" stroke-width="21"/><path d="M10 55Q22 22 40 52T72 53T103 54" stroke="#e18738" stroke-width="16"/><path d="M10 49Q24 79 40 53T72 51T103 53" stroke="#ffbc5b" stroke-width="16"/><path d="M39 51Q57 83 72 54" stroke="#e18738" stroke-width="16"/><path d="M13 46Q23 29 32 42M45 51Q55 33 65 45M80 40Q90 31 98 43" stroke="#ffe29c" stroke-width="4"/></g>',
    scarf:'<g stroke="#902b3a" stroke-width="2"><path fill="#dd2e47" d="M36 28 18 88 46 92 62 33ZM55 28 74 95 99 85 76 24Z"/><path fill="#ed4d58" d="M18 13Q64 24 91 9C107 21 96 37 85 40Q53 53 20 41Q2 36 18 13Z"/></g><path stroke="#ffe186" stroke-width="6" d="M25 65l26 6m-29 4 27 6m20-11 23-10M71 80l23-10"/>',
    crumbs:'<g fill="#ffbd54" stroke="#934721" stroke-width="1.5"><circle cx="12" cy="64" r="8"/><circle cx="31" cy="76" r="7"/><circle cx="36" cy="53" r="9"/><circle cx="79" cy="29" r="8"/><circle cx="98" cy="20" r="7"/></g>',
    family:'<g transform="translate(15 -3) scale(.9)">'+chick+'</g><g transform="translate(44 59) scale(-.38 .38)">'+chick+'</g>',
    bird:'<g transform="translate(9 -5) rotate(15 55 50)">'+chick+'</g>',
    song:'<path fill="#ffdf63" stroke="#7e4d26" stroke-width="2" d="M32 25 88 8v57c1 17-33 22-32 6 0-8 10-13 23-13V32L41 43v35c1 17-33 22-32 6 0-8 10-13 23-13Z"/>',
    feather:'<path fill="#8cbbe1" stroke="#355575" stroke-width="2" d="M26 73Q12 12 94 4Q94 79 26 73Z"/><path stroke="#fcf3d5" fill="none" stroke-width="5" d="M29 61l27 7M36 46l35 12M47 31l34 11M61 20l28 8"/><path stroke="#344963" stroke-width="4" d="M15 91 86 12"/>',
    bloom:'<g fill="#ffc8d4" stroke="#a53257" stroke-width="2">'+[25,77].map(x=>'<circle cx="'+x+'" cy="65" r="18"/><circle cx="'+x+'" cy="65" r="6" fill="#e49b28"/>').join("")+'</g><circle cx="57" cy="24" r="18" fill="#ffd257"/><circle cx="57" cy="24" r="7" fill="#945324"/>',
    eyes:'<g fill="#65c989" stroke="#173e2d" stroke-width="3"><ellipse cx="31" cy="50" rx="19" ry="22"/><ellipse cx="80" cy="50" rx="19" ry="22"/></g><path stroke="#142e20" stroke-width="7" stroke-linecap="round" d="M31 39v23m49-23v23"/>',
    float:'<ellipse cx="55" cy="73" rx="54" ry="19" fill="#65d5e8" stroke="#cef7ff" stroke-width="3"/>'+
      '<g transform="translate(24 7) scale(.56)">'+ball+'</g><ellipse cx="55" cy="76" rx="18" ry="7" fill="#ba574d" opacity=".65"/>'+
      '<g stroke="#2a7d46" stroke-width="2" fill="#a1d74f"><path d="M19 59l12-9a19 12 0 1 0 3 13Z"/><path d="M91 67l-14-6a19 11 0 1 1-3 11Z"/></g>',
    mud:[0,33,66].map(y=>track(1,y,.35)+track(43,y,.35)).join("")+
      '<circle cx="96" cy="51" r="14" fill="#a95b39" stroke="#6f3926" stroke-width="2"/>',
    bubbles:'<g transform="translate(1 6) scale(.93)">'+ball+'<g fill="#b1edfc" fill-opacity=".7" stroke="#fff" stroke-width="2"><circle cx="31" cy="62" r="22"/><circle cx="93" cy="33" r="11"/><circle cx="61" cy="36" r="25"/><circle cx="70" cy="81" r="12"/></g><path stroke="white" stroke-width="5" fill="none" stroke-linecap="round" d="M44 31q2-9 13-11M17 61q3-9 11-10"/>'
  };
  // Tomorrow's clue as a shadow. The drawings above run together in one dark colour, so each has a plain outline of its own, with the light left in (.lit).
  const pawOf=(x,y,k,turn)=>'<g transform="translate('+x+' '+y+') rotate('+(turn||0)+') scale('+k+')"><ellipse cy="17" rx="26" ry="20"/><ellipse cx="-33" cy="-8" rx="9" ry="13" transform="rotate(-20 -33 -8)"/><ellipse cx="-12" cy="-24" rx="9" ry="14"/><ellipse cx="13" cy="-24" rx="9" ry="14"/><ellipse cx="33" cy="-8" rx="9" ry="13" transform="rotate(22 33 -8)"/></g>';
  const drop=(x,y,k)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="M0-30C6-12 21-2 21 12A21 21 0 0 1-21 12C-21-2-6-12 0-30Z"/>';
  const puff=(x,y,k)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="M-30 18a15 15 0 0 1-3-29a19 19 0 0 1 34-11a17 17 0 0 1 28 10a15 15 0 0 1 3 30Z"/>';
  const flower=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+[0,72,144,216,288].map(a=>'<ellipse cy="-17" rx="11" ry="15" transform="rotate('+a+')"/>').join("")+'<circle class="lit" r="8"/></g>';
  const ballShade='<circle cx="56" cy="52" r="42"/><path class="line" d="M19 34Q60 18 88 80M36 89Q60 34 95 37"/>';
  const chickShade='<path d="M84 44l22-13-8 29c-6 34-64 38-78 10L2 58l16-14C18 2 66 6 73 32q5 8 11 12Z"/><path d="M40 82v19h-9M62 82v19H53" class="ink"/><circle class="lit" cx="38" cy="38" r="5.5"/><path class="line" d="M52 56q10 22 30 4"/>';
  const eyesShade='<path d="M0 50Q24 2 52 58Q26 98 0 50ZM112 50Q88 2 60 58Q86 98 112 50Z"/><path class="line slit" d="M27 36v34M85 36v34"/>';
  const shade={
    trail:'<path d="M20 10h50v13H20ZM20 81h50v13H20ZM27 25h36v54H27Z"/><path class="line" d="M27 36l36-6M27 47l36-6M27 58l36-6M27 69l36-6"/><path class="ink" d="M63 72C88 74 74 40 92 40S96 78 80 92S98 104 108 92"/>',
    prints:pawOf(27,32,.68,-14)+pawOf(80,74,.68,14), banks:pawOf(20,86,.42,20)+pawOf(66,88,.42,20)+pawOf(46,22,.42,20)+pawOf(92,24,.42,20)+'<path class="ink" d="M4 56q13-11 26 0t26 0 26 0 26 0"/>',
    mud:pawOf(22,84,.46,8)+pawOf(68,86,.46,8)+pawOf(40,32,.46,8)+pawOf(88,28,.46,8), paw:pawOf(56,56,1.28),
    scarf:'<path d="M14 16Q56 34 98 14Q112 32 94 44Q56 60 18 46Q4 34 14 16Z"/><path d="M34 54 22 98 52 102 62 56ZM60 56 78 100 106 90 84 50Z"/><path class="line" d="M30 72l27 5M27 84l27 5M70 76l23-9M75 88l24-9M30 50Q56 60 84 48"/>',
    crumbs:'<path d="M10 40C2 14 34 2 48 12C66 2 92 16 80 38V56Q70 54 68 64Q56 62 56 74H14V42Z"/><path class="line" d="M22 40q-4-20 16-18"/><circle cx="82" cy="72" r="8"/><circle cx="67" cy="88" r="6"/><circle cx="97" cy="88" r="7"/><circle cx="84" cy="98" r="4"/><circle cx="102" cy="68" r="4"/>',
    flour:puff(38,68,1.05)+puff(84,32,.72)+puff(94,86,.48),
    twist:'<g transform="rotate(-24 56 52)"><path d="M4 52C4 28 28 26 38 38C48 22 66 22 76 38C88 26 108 30 108 52C108 76 86 78 76 66C66 82 48 82 38 66C28 78 4 76 4 52Z"/><path class="line" d="M24 38Q32 62 50 72M48 32Q56 58 74 70M76 38Q82 56 94 64"/></g>',
    bird:chickShade, chick:chickShade, family:'<g transform="translate(30 -2) scale(.74)">'+chickShade+'</g><g transform="translate(0 54) scale(.46)">'+chickShade+'</g>',
    song:'<path d="M34 24 92 6v62c2 20-38 26-37 8 0-10 13-15 26-14V32L45 43v37c2 20-38 26-37 8 0-10 13-15 26-14Z"/>',
    feather:'<path d="M28 82C16 52 44 18 106 2C108 14 104 24 98 32L82 33 92 41C86 50 80 56 72 61L56 60 64 69C54 77 42 82 28 82Z"/><path class="ink" d="M8 102 32 76"/><path class="line" d="M32 76Q52 40 90 14M28 60l14 2M36 42l15 6" style="stroke-width:3.5px"/>',
    bloom:flower(34,68,1.05)+flower(82,34,1.05)+flower(88,86,.55), eyes:eyesShade,
    kitten:'<path d="M18 46 18 4 44 24Q56 20 68 24L94 4 94 46Q112 96 56 96T18 46Z"/><path class="ink" d="M24 66 2 60M24 74 2 78M88 66l22-6M88 74l22 4" style="stroke-width:3px"/><g class="lit"><ellipse cx="38" cy="52" rx="8" ry="10"/><ellipse cx="74" cy="52" rx="8" ry="10"/><path d="M50 67h12l-6 7Z"/></g><path class="ink" d="M38 45v14M74 45v14"/><path class="line" d="M56 74q-2 9-11 6M56 74q2 9 11 6" style="stroke-width:3px"/>',
    splash:drop(38,42,1.2)+drop(82,34,.8)+drop(80,82,.72),
    ball:ballShade, float:'<g transform="translate(20 -4) scale(.64)">'+ballShade+'</g><path class="ink" d="M4 76q13-11 26 0t26 0 26 0 26 0M16 94q13-11 26 0t26 0 26 0"/>',
    bubbles:'<g transform="translate(-2 22) scale(.76)">'+ballShade+'</g><g class="ring"><circle cx="82" cy="28" r="20"/><circle cx="52" cy="13" r="9"/><circle cx="97" cy="62" r="11"/><circle cx="86" cy="88" r="7"/></g>',
    path:'<path d="M20 102C8 74 78 74 62 54S20 42 44 14H58C40 42 88 38 92 60S62 78 70 102Z"/>'+flower(20,30,.62)+flower(92,24,.62)+flower(100,88,.5),
    lamps:'<path class="ink" d="M2 20C30 60 58 4 48 34S20 70 58 58 86 10 110 24"/>'+[[20,50],[50,78],[88,40]].map(p=>'<path d="M'+(p[0]-6)+' '+(p[1]-10)+'h12v8c14 10 6 28-6 28s-20-18-6-28Z"/>').join("")
  };
  // What the child can say the shadow is: a picture and a name for each clue. The two others stand beside the right one because they could be it, too.
  const names={
    trail:["a red thread","빨간 실"],banks:["paw prints","발자국"],prints:["paw prints","발자국"],paw:["a paw print","발자국"],mud:["muddy prints","진흙 발자국"],
    scarf:["a scarf","목도리"],crumbs:["crumbs","부스러기"],flour:["flour","밀가루 구름"],twist:["a twisty bread","꽈배기 빵"],
    chick:["a baby bird","아기 새"],bird:["a baby bird","아기 새"],family:["a bird family","새 가족"],song:["a song","노랫소리"],feather:["a feather","깃털"],
    bloom:["flowers","꽃"],eyes:["green eyes","초록 눈"],kitten:["a kitten","아기 고양이"],splash:["water drops","물방울"],
    ball:["a red ball","빨간 공"],float:["a floating ball","물에 뜬 공"],bubbles:["bubbles","거품"],path:["a flower path","꽃길"],lamps:["little lamps","꼬마전구"]
  };
  const others={
    trail:["feather","crumbs"],banks:["feather","ball"],prints:["scarf","crumbs"],paw:["ball","crumbs"],mud:["bubbles","crumbs"],
    scarf:["ball","twist"],crumbs:["prints","bloom"],flour:["bubbles","feather"],twist:["scarf","flour"],
    chick:["kitten","ball"],bird:["kitten","ball"],family:["kitten","ball"],song:["splash","ball"],feather:["flour","trail"],
    bloom:["prints","splash"],eyes:["ball","splash"],kitten:["chick","ball"],splash:["feather","bubbles"],
    ball:["twist","bloom"],float:["bloom","feather"],bubbles:["flour","feather"],path:["trail","ball"],lamps:["trail","scarf"]
  };
  // The path and the lamps have only a shadow of their own, so here they are in colour.
  const picture={...art,
    path:'<path fill="#edcf92" stroke="#a8763e" stroke-width="3" d="M20 102C8 74 78 74 62 54S20 42 44 14H58C40 42 88 38 92 60S62 78 70 102Z"/><g fill="#ffb3c4" stroke="#a53257" stroke-width="3">'+flower(20,30,.62)+flower(92,24,.62)+flower(100,88,.5)+'</g>',
    lamps:'<path fill="none" stroke="#2f5b50" stroke-width="5" stroke-linecap="round" d="M2 20C30 60 58 4 48 34S20 70 58 58 86 10 110 24"/><g fill="#ffd34d" stroke="#8a5a12" stroke-width="2">'+[[20,50],[50,78],[88,40]].map(p=>'<path d="M'+(p[0]-6)+' '+(p[1]-10)+'h12v8c14 10 6 28-6 28s-20-18-6-28Z"/>').join("")+'</g>'};
  const clueOf=(id,n)=>books[id][n][5].shade||books[id][n][2];
  function choices(id,n){   // always in the same order for one chapter, the right one now here, now there
    const key=clueOf(id,n), row=n%2?[...others[key]]:[...others[key]].reverse();
    row.splice((n*n+id+(n>>1))%3,0,key);
    return row;
  }
  const lock='<svg class="book-lock" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#fff9e9" stroke-width="3"/><rect x="4" y="10" width="16" height="11" rx="3" fill="#fff9e9"/></svg>';
  // Earned counts come from the existing journal. Navigating never writes to it.
  window.ZChapterTease=(id,n)=>books[id]?.[n]?.[5].tease;   // welcome.js asks for it on the home card
  // The day after: what the shadow was, and what the child had said, if anything.
  window.ZChapterAnswer=(id,n,pick,ko)=>{
    if(!books[id]?.[n])return null;
    const key=clueOf(id,n), {was}=books[id][n][5], other=pick!==key && Object.hasOwn(names,pick) && names[pick];
    const last=other?other[1].charCodeAt(other[1].length-1):0, ra=(last-0xAC00)%28?"이라고":"라고";
    return {svg:picture[key],
      line:ko?(pick===key?"맞았어! ":"")+"그 그림자는 "+was.ko+"!":(pick===key?"You got it! ":"")+"That shadow was "+was.en+"!",
      said:!other?"":ko?"너는 "+other[1]+ra+" 했지?":"You said "+other[0]+", remember?"};
  };
  // options.guess: only on the day the newest chapter was earned. {n: that many chapters, pick: the saved guess, save(pick), say(line)}
  window.ZChapterPages = function(dlg,options){
    const {counts,tales,files,start,chapter,ko,guess}=options;
    const t=(en,kr)=>ko?kr:en;
    const body=dlg.querySelector(".book-body");
    const path=(id,pose)=>"village/mypup/"+files[id]+"_baby"+(pose==="sit"?"":"_"+pose)+".webp";
    const unlocked=counts.map((n,i)=>Math.min(n,tales[i].length));
    const ids=files.map((_,id)=>id).filter(id=>unlocked[id]>0);
    let current=ids.includes(start)?start:ids[0], page=0;
    const name=options.name;
    const tabs=ids.map(id=>'<button type="button" data-book-pup="'+id+'"><img src="'+path(id,"sit")+'" alt=""></button>').join("");
    body.innerHTML='<p class="book-was" hidden></p><div class="book-art" aria-hidden="true"><img alt=""><svg viewBox="0 0 112 104"></svg></div>'+
      '<div class="book-paper"><div class="book-shelf">'+
      '<div class="book-identity"><b></b><span></span></div>'+
      (ids.length>1?'<div role="group" class="book-pups" aria-label="'+t("Choose a pup","강아지 고르기")+'">'+tabs+'</div>':'')+
      '</div><article aria-live="polite" aria-atomic="true"><h3></h3><p class="episode-copy"></p></article>'+
      '<div class="book-next" hidden><span aria-hidden="true"><svg viewBox="0 0 112 104"></svg></span>'+
      '<p><small>'+t("Tomorrow","내일")+'</small><b>'+t("What will we find tomorrow?","내일은 뭘 찾게 될까?")+'</b></p></div>'+
      '<div class="book-guess" hidden><div role="group" aria-label="'+t("What is the shadow?","그림자는 뭘까?")+'"></div><p class="guess-say" role="status"></p>'+
      '<button type="button" class="guess-ok">'+t("OK!","좋아!")+'</button></div>'+
      '<div class="book-strip"><ol aria-label="'+t("Chapters you can read","읽을 수 있는 이야기")+'"></ol><div class="book-ahead" aria-hidden="true"></div></div>'+
      '<button type="button" class="book-go" hidden>'+t("Guess tomorrow’s shadow","내일의 그림자 맞히기")+'</button></div>';
    const find=selector=>body.querySelector(selector);
    const artwork=find(".book-art"), list=find("ol");
    const tabsByDog=[...body.querySelectorAll("[data-book-pup]")];
    const labels=tabsByDog.map(tab=>name(+tab.dataset.bookPup));
    for(const [i,tab] of tabsByDog.entries()){
      const id=+tab.dataset.bookPup, label=labels[i];
      // Keep the visible nickname first. Only shared names need a second cue.
      const shared=labels.some((other,j)=>j!==i&&other.toLowerCase()===label.toLowerCase());
      const base=shared&&window.ZMyPup?.defaultName?.(id);
      tab.setAttribute("aria-label",base&&base!==label?label+" · "+base:label);
      tab.onclick=()=>open(id,counts[id]-1);
    }
    function open(id,z){
      current=id;
      const n=counts[id], title=name(id);
      find(".book-identity b").textContent=title;
      find(".book-identity span").textContent=t(n+(n===1?" day":" days")+" together","함께한 모험 "+n+"일");
      for(const tab of tabsByDog)tab.setAttribute("aria-pressed",String(+tab.dataset.bookPup===id));
      list.innerHTML=tales[id].slice(0,unlocked[id]).map((pair,i)=>
        '<li><button type="button" data-page="'+i+'"><svg viewBox="0 0 112 104" aria-hidden="true">'+art[books[id][i][2]]+'</svg></button></li>').join("");
      list.hidden=find(".book-strip").hidden=unlocked[id]===1;
      // The chapters still to come lie in the same grid, after the earned ones. They are not buttons.
      find(".book-ahead").innerHTML=tales[id].map((_,i)=>i<unlocked[id]?"<i></i>":'<i class="locked">'+lock+'</i>').join("");
      for(const btn of list.querySelectorAll("button")){
        const i=+btn.dataset.page;
        btn.setAttribute("aria-label",t("Chapter "+(i+1),(i+1)+"화")+" · "+t(...tales[id][i]));
        btn.onclick=e=>{show(i);if(e.detail)dlg.scrollTop=0;};   // a tap on a small phone goes back up to the picture
      }
      show(z%unlocked[id]);
    }
    function show(n){
      if(n<0 || n>=unlocked[current])return;
      page=n;
      const [scene,pose,prop,en,kr,{was}]=books[current][n];
      const hero=artwork.querySelector("img");
      hero.src=path(current,pose);
      artwork.dataset.scene=scene;
      artwork.dataset.prop=prop;
      artwork.querySelector("svg").innerHTML=art[prop];
      find("article h3").textContent=t(...tales[current][page]);
      find(".episode-copy").textContent=t(en,kr);
      // The newest chapter first answers the question the last one asked.
      const line=find(".book-was"), lit=n>0 && n+1===counts[current];
      line.hidden=!lit;
      line.textContent=lit?t("That shadow was "+was.en+"!","그 그림자는 "+was.ko+"!"):"";
      // Only the newest chapter looks ahead. The next clue stays a shadow without its title, which would give it away, and the last chapter keeps its secret.
      const next=find(".book-next"), ahead=n+1===unlocked[current] && books[current][n+1];
      next.hidden=!ahead;
      if(ahead){
        next.querySelector("svg").innerHTML=shade[ahead[5].shade||ahead[2]];
        next.querySelector("b").textContent=t(ahead[5].tease.en,ahead[5].tease.ko);
        next.dataset.prop=ahead[2];
      }
      // On the day the chapter is earned the shadow waits on a page of its own, where the child says what it is.
      const mine=!!ahead && !!guess && current===start && guess.n===n+1;
      find(".book-go").hidden=!mine;
      if(mine)next.hidden=true;
      for(const btn of list.querySelectorAll("button")){
        if(+btn.dataset.page===page)btn.setAttribute("aria-current","page");
        else btn.removeAttribute("aria-current");
      }
    }
    const ask=find(".book-guess"), row=ask.querySelector("[role=group]"), line=ask.querySelector(".guess-say"), ok=ask.querySelector(".guess-ok");
    let picked=guess?.pick;
    function drawGuess(failed){
      for(const b of row.children)b.setAttribute("aria-pressed",String(b.dataset.guess===picked));
      const chosen=!!row.querySelector("[aria-pressed=true]");
      ok.hidden=!chosen;
      line.textContent=failed?t("Couldn’t save. Check storage.","저장하지 못했어요. 저장 공간을 확인해 주세요."):
        guess.say(chosen?t("I’ll tell you tomorrow!","내일 알려 줄게!"):t("What do you think? Pick one!","뭐 같아? 하나 골라 봐!"));
    }
    find(".book-go").onclick=()=>{
      row.innerHTML=choices(current,page+1).map(key=>'<button type="button" data-guess="'+key+'"><svg viewBox="0 0 112 104" aria-hidden="true">'+picture[key]+'</svg><span>'+t(...names[key])+'</span></button>').join("");
      dlg.classList.add("guessing");
      find(".book-next").hidden=ask.hidden=false;
      dlg.scrollTop=0;
      drawGuess();
      (row.querySelector("[aria-pressed=true]")||row.firstChild).focus({preventScroll:true});
    };
    row.onclick=e=>{
      const b=e.target.closest("[data-guess]");
      if(!b)return;
      const saved=guess.save(b.dataset.guess);
      if(saved)picked=b.dataset.guess;
      drawGuess(!saved);
    };
    ok.onclick=()=>dlg.close();
    dlg.addEventListener("keydown",e=>{
      if(dlg.classList.contains("guessing")||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key!=="ArrowLeft" && e.key!=="ArrowRight")return;
      e.preventDefault();
      show(page+(e.key==="ArrowRight"?1:-1));
      if(!list.hidden)list.querySelector("[aria-current]").focus({preventScroll:true});
    });
    open(current,current===start && chapter!=null?chapter:counts[current]-1);
    dlg.classList.add("illustrated");
  };
})();
