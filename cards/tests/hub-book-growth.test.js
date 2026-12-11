"use strict";
// 옛 그림책 성장 단계(story/english/books.js)는 2026-12-11에 그림책과 함께 없어졌다. 허브 쪽 약속만 남긴다.
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('the hub reading growth stays on the conversation reader, not the retired picture books',()=>{
  const root=path.resolve(__dirname,'../..'),hub=fs.readFileSync(path.join(root,'game/index.html'),'utf8');
  a.doesNotMatch(hub,/EnglishBooks\.recordPass/);
  a.match(hub,/!!\(current\.reading && firstTry && recordReadingPass/);
  const errors=hub.slice(hub.indexOf('onUnavailable: function'),hub.indexOf('// Preserve the full microphone'));
  a.doesNotMatch(errors,/recordPass|noteFocus/);
});
