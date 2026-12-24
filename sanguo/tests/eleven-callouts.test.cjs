// 12-24 일레븐랩스 기술 외침(eleven-v3): 모든 장수의 필살·무쌍이 기본으로 나오고, 못 읽으면 Gemini판 → v6 차례로 내려간다.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'audio/hero-callouts-eleven-v3');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const old = JSON.parse(fs.readFileSync(path.join(root, 'audio/hero-callouts-gemini-v1/manifest.json'), 'utf8'));
const source = fs.readFileSync(path.join(root, 'src/game/sideScroller.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, '../sw.js'), 'utf8');
const names = Object.fromEntries([...source.matchAll(/\n  (\w+): \{ special: \{ name: '([^']+)'.*?musou: \{ name: '([^']+)'/g)]
  .map(m => [m[1], { special: m[2], musou: m[3] }]));
const FAMILY = ['taeo', 'jaei', 'yunchan', 'yungeon'];
const load = () => import('../src/game/elevenVoicePacks.js');

test('모든 장수의 필살·무쌍은 새 녹음이거나 weak 에 적힌 Gemini 줄이고, 우리 아이들은 그대로다', async () => {
  const { elevenCallout } = await load();
  for (const id of Object.keys(names).filter(id => !FAMILY.includes(id))) for (const action of ['special', 'musou']) {
    const take = manifest.heroes[id]?.[action], weak = manifest.weak.includes(`${id}-${action}`);
    assert.ok(!!take !== weak, `${id}-${action}`);
    assert.equal(elevenCallout(id, action), take ? `audio/hero-callouts-eleven-v3/${take.file}` : null);
    assert.ok(fs.existsSync(path.join(root, `audio/hero-callouts-gemini-v1/${old.heroes[id][action].file}`)), `${id}-${action} 예비 녹음`);
  }
  for (const id of FAMILY) for (const action of ['special', 'musou', 'dash']) assert.equal(elevenCallout(id, action), null, id);
});

test('목록의 글은 게임의 기술 이름과 같고, 길이·크기가 알맞고, 캐시에 들어 있다', () => {
  let bytes = 0;
  for (const [id, lines] of Object.entries(manifest.heroes)) {
    assert.equal(new Set(Object.values(lines).map(t => t.voice_id)).size, 1, id + ' 한 장수 한 목소리');
    for (const [action, take] of Object.entries(lines)) {
      assert.equal(take.text, names[id][action], `${id} ${action}`);
      assert.equal(take.file, `${id}-${action}-e3.mp3`);
      assert.ok(take.duration > .8 && take.duration < 3, `${id} ${action} ${take.duration}초`);
      const size = fs.statSync(path.join(dir, take.file)).size; bytes += size;
      assert.ok(size > 6000 && size < 40000, `${id} ${action} ${size}`);
      assert.ok(sw.includes(`"./sanguo/audio/hero-callouts-eleven-v3/${take.file}"`), take.file);
    }
  }
  assert.ok(sw.includes('"./sanguo/audio/hero-callouts-eleven-v3/manifest.json"'));
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).sort(), Object.values(manifest.heroes).flatMap(h => Object.values(h).map(t => t.file)).sort());
  assert.ok(bytes < 2 * 1024 * 1024);
});

test('차례는 eleven-v3 → Gemini → v6 이고, 도전장 족자와 듣기 화면도 새 녹음을 먼저 쓴다', () => {
  assert.match(source, /completeTakes = \(action\) => \[elevenCallout\(heroId, action\), geminiCallout\(action\)\]/);
  assert.match(source, /urls: v6Callout\(action\), complete: false/);
  assert.match(fs.readFileSync(path.join(root, 'src/ui/duelScroll.js'), 'utf8'), /load\(fresh\)\.catch\(\(\) => load\(old\)\)/);
  assert.match(fs.readFileSync(path.join(root, 'src/ui/voicePreview.js'), 'utf8'), /clip\.src = elevenCallout\(id, action\) \|\|/);
});
