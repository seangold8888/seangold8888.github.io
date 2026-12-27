/* 왜 그럴까? 1년 과정표. 주마다 원리 하나. file 이 있는 주만 열린다.
   끝낸 주는 why_progress_v1 에만 적는다(수학놀이터 기록·티켓과 따로). */
(function () {
  "use strict";
  const TERMS = [
    { id: "winter", name: "겨울 · 1학년 다지기", when: "1~2월" },
    { id: "spring", name: "1학기 · 2학년", when: "3~7월" },
    { id: "summer", name: "여름 · 다지기", when: "8월" },
    { id: "fall", name: "2학기 · 2학년", when: "9~12월" },
    { id: "wrap", name: "마무리 · 3학년 미리 보기", when: "겨울" }
  ];
  const W = [
    ["winter", "가르기와 모으기", "한 접시를 두 접시로", "w01.html"],
    ["winter", "10 짝꿍", "빈칸만큼 채우면 10", "w02.html"],
    ["winter", "받아올림 덧셈", "10을 만들고 남은 수", "w03.html"],
    ["winter", "받아내림 뺄셈", "10 상자를 열어 꺼내기", "w04.html"],
    ["winter", "십과 일", "낱개 10개는 상자 하나", "w05.html"],
    ["winter", "덧셈과 뺄셈은 한 가족", "가려진 수 찾기", "w06.html"],
    ["winter", "세 수 더하기", "10이 되는 짝부터", "w07.html"],
    ["winter", "시계 첫걸음", "몇 시, 몇 시 30분", "w08.html"],
    ["spring", "백은 십이 열 개", "상자 10개는 큰 상자 하나", "w09.html"],
    ["spring", "자리마다 값이 달라", "352의 3과 2", "w10.html"],
    ["spring", "뛰어 세기", "1씩, 10씩, 100씩", "w11.html"],
    ["spring", "어느 수가 더 클까", "높은 자리부터 견주기", "w12.html"],
    ["spring", "삼각형과 사각형", "꼭짓점과 변 세기", "w13.html"],
    ["spring", "원과 칠교", "조각으로 모양 만들기", "w14.html"],
    ["spring", "두 자리 받아올림", "낱개 10개를 상자로 바꾸기", "w15.html"],
    ["spring", "두 자리 받아내림", "상자 하나를 풀기", "w16.html"],
    ["spring", "쪼개서 더하기", "여러 가지 방법으로", "w17.html"],
    ["spring", "덧셈식과 뺄셈식", "한 그림, 네 가지 식", "w18.html"],
    ["spring", "세 수 계산", "앞에서부터 차례로", "w19.html"],
    ["spring", "길이 재기", "뼈다귀 몇 개만큼", "w20.html"],
    ["spring", "1cm와 자", "모두가 같은 자를 쓰는 까닭", "w21.html"],
    ["spring", "분류하기", "기준을 정해 나누기", "w22.html"],
    ["spring", "묶어 세기", "둘씩, 다섯씩", "w23.html"],
    ["spring", "곱셈의 뜻", "몇씩 몇 묶음, 몇 배", "w24.html"],
    ["summer", "받아올림·받아내림 다시", "큰 수에서도 똑같이", "w25.html"],
    ["summer", "곱셈 놀이", "접시마다 똑같이 담기", "w26.html"],
    ["summer", "어림하기", "대충 얼마쯤일까", "w27.html"],
    ["summer", "문제 만들기", "식을 이야기로", "w28.html"],
    ["fall", "천은 백이 열 개", "네 자리 수", "w29.html"],
    ["fall", "네 자리 수의 자리값", "2,345의 2", "w30.html"],
    ["fall", "2단과 5단", "짝과 손가락", "w31.html"],
    ["fall", "3단과 6단", "두 배가 되는 단", "w32.html"],
    ["fall", "4단과 8단", "두 배의 두 배", "w33.html"],
    ["fall", "7단과 9단", "10단에서 빼기", "w34.html"],
    ["fall", "1단과 0의 곱", "곱해도 그대로, 곱하면 0", "w35.html"],
    ["fall", "곱셈표는 네모", "돌려도 같은 수", "w36.html"],
    ["fall", "1m는 100cm", "큰 자와 작은 자", "w37.html"],
    ["fall", "길이 더하기와 빼기", "m는 m끼리, cm는 cm끼리", "w38.html"],
    ["fall", "몇 시 몇 분", "긴바늘 한 칸은 5분", "w39.html"],
    ["fall", "1시간은 60분", "긴바늘 한 바퀴", "w40.html"],
    ["fall", "달력", "일주일은 7일씩", "w41.html"],
    ["fall", "표로 정리하기", "세어서 칸에 적기", "w42.html"],
    ["fall", "그래프", "한눈에 보이게", "w43.html"],
    ["fall", "수 규칙 찾기", "덧셈표와 곱셈표", "w44.html"],
    ["fall", "모양 규칙 찾기", "쌓기와 무늬", "w45.html"],
    ["wrap", "2학년 돌아보기 1", "수와 계산", "w46.html"],
    ["wrap", "2학년 돌아보기 2", "도형과 재기", "w47.html"],
    ["wrap", "나눗셈 맛보기", "똑같이 나눠 주기", "w48.html"]
  ].map(function (w, i) { return { n: i + 1, term: w[0], title: w[1], hint: w[2], file: w[3] || "" }; });
  const KEY = "why_progress_v1";
  function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function finish(n, miss) { try { if (window.WhyMemory) window.WhyMemory.finish(n, miss); } catch (e) {} try { const v = load(); v[n] = (v[n] || 0) + 1; localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  window.WhyWeeks = { terms: TERMS, weeks: W, done: load, finish: finish };
})();
