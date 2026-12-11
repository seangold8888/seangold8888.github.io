"use strict";
// 옛 그림책(story/english/)은 2026-12-11에 없어졌다. 그림책 문장 테스트는 git 기록에 남아 있고, 허브 쪽 약속만 남긴다.
const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../.."),html=fs.readFileSync(path.join(root,"game/index.html"),"utf8").replace(/\r/g,"");
test("the hub no longer reads picture-book pages; old saved book progress is left untouched",()=>{
  a.doesNotMatch(html,/story\/english\/books\.js|BOOK_PAGES|bookCursor|storySeed|advanceBook|EnglishBooks/);
  a.doesNotMatch(html,/setItem\('hub2_book_cursor'|removeItem\('hub2_book_cursor'/);
  a.doesNotMatch(html,/id="bookReadingMode"/);
  a.doesNotMatch(html,/href="story\//,"the hub never links the retired Story Theater or English Books");
  a.equal(fs.existsSync(path.join(root,"story")),false);
});
test("VS has a constrained, centered grid track",()=>{
  const css=fs.readFileSync(path.join(root,"cards/styles.css"),"utf8"),block=css.match(/\.battle-center \{([^}]+)\}/)[1];
  a.match(block,/min-width:\s*0/);a.match(block,/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});
