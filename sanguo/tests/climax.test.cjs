// 절정 연출(적장 등장·격파·위기·연속 공격)이 부르는 소리가 실제로 있고 불러와지는지, 다시 도전이 결과표를 치우는지 본다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),battle=fs.readFileSync(path.join(root,'src/game/sideScroller.js'),'utf8');
test('every battle cue is preloaded and its recording exists', () => {
  const names=battle.match(/const FX_NAMES = \[([^\]]+)\]/)[1].match(/[a-z0-9_]+/g);
  const cues=new Set([...battle.matchAll(/audio\.cue\('([a-z0-9_]+)'/g)].map((m)=>m[1]));
  assert.ok(cues.size>=10);
  for(const cue of cues) assert.ok(names.includes(cue),cue+' missing from FX_NAMES');
  for(const name of names) assert.ok(fs.existsSync(path.join(root,'../assets/sfx',name+'.mp3')),name);
  assert.ok(fs.existsSync(path.join(root,battle.match(/BOSS_MUSIC = '([^']+)'/)[1])));
});
test('climax clocks move with the pause, retry clears the result card first', () => {
  for(const name of ['intro','outro','heartbeat']) assert.ok(battle.includes('if ('+name+') { '+name+'.at += delta;'),name);
  assert.match(battle,/onRetry: \(\) => \{ document\.getElementById\('ui'\)\.innerHTML = ''; startSideBattle\(/);
});
test('the comeback bonus can never outweigh a solved scroll', async () => {
  const {QUIZ_REWARD}=await import('../src/game/quizWeapon.js');
  const boost=Number(battle.match(/comeback === 1 \? ([\d.]+) : 1/)[1]);
  assert.ok(100-100/boost<QUIZ_REWARD.first.rage);
  assert.match(battle,/gainRage\(reward\.rage, false\)/);
});
