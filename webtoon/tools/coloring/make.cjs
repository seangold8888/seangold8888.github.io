// 얼음짐방 컬러링북 만들기 (아마존 KDP 규격: 8.5x11in 흑백 속지 + 300dpi 앞표지)
// 사용법(저장소 루트에서): node webtoon/tools/coloring/make.cjs [출력폴더]
//   1) 웹툰 컷을 말풍선·해설 없이 컬러로 찍고(얼굴은 faces/ 의 머리카락 테두리판)
//   2) line.py 로 색칠 도안으로 바꾸고
//   3) 속지 PDF(색칠 쪽 뒷면은 비움)와 앞표지 PNG 를 만든다.
// 장면·제목은 pages.json 에서 고친다. 얼굴판 다시 만들기: python3 webtoon/tools/coloring/faces.py
// 도안을 찍을 때는 진한 판 위의 흰 글씨(간판·달력 숫자)를 흰 판 위의 진한 글씨로 바꿔, 글씨가 뭉개지지 않고 색칠도 할 수 있게 한다.
// 필요한 것: node, playwright, python3, pillow, numpy
const http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const HERE = __dirname, root = path.resolve(HERE, "../..", ".."), WT = path.join(root, "webtoon");
const OUT = path.resolve(process.argv[2] || "coloring-book"), TMP = path.join(OUT, "work");
fs.mkdirSync(TMP, { recursive: true });
const cfg = JSON.parse(fs.readFileSync(path.join(HERE, "pages.json"), "utf8"));
const specs = [...new Set([...cfg.pages.map((p) => p[0]), ...cfg.cover])];
const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/webtoon/style.css"><body style="margin:0;background:#fff"><base href="/webtoon/"><div id="s" style="width:480px"></div><script src="art.js"></script><script src="words.js"></script><script src="hand.js"></script><script src="episodes.js"></script><script>
window.draw=(id,i,line)=>{const e=WebtoonData.EPISODES.find(e=>e.id===id);const p=Object.assign({},e.panels[i]);["b","n","n2","sfx","sh"].forEach(k=>delete p[k]);
document.getElementById("s").innerHTML='<figure class="panel in" style="margin:0;border:0;box-shadow:none;border-radius:0">'+WebtoonArt.panelSVG(p)+'</figure>';
if(line)document.querySelectorAll("#s text").forEach(t=>{const f=(t.getAttribute("fill")||"").toLowerCase();if(f!=="#fff"&&f!=="white"&&f!=="#ffffff")return;t.setAttribute("fill","#333");let r=t.previousElementSibling;while(r&&r.tagName!=="rect")r=r.previousElementSibling;if(r)r.setAttribute("fill","#fff");});};document.body.dataset.ready=1;</script>`;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png" };
function server(lineFaces) {
  return http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (u === "/p.html") { r.writeHead(200, { "Content-Type": types[".html"] }); return r.end(page); }
    let f = path.join(root, u);
    if (lineFaces && u.startsWith("/webtoon/faces/")) f = path.join(HERE, "faces", path.basename(u));
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" });
    r.end(fs.readFileSync(f));
  });
}
async function shoot(b, lineFaces, prefix) {
  const srv = server(lineFaces);
  await new Promise((ok) => srv.listen(0, ok));
  const p = await b.newPage({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 5 });
  await p.goto(`http://localhost:${srv.address().port}/p.html`);
  await p.waitForSelector("body[data-ready]");
  for (const sp of specs) {
    const [id, i] = sp.split(":").map(Number);
    await p.evaluate(([a, c, l]) => window.draw(a, c, l), [id, i, lineFaces]);
    await p.waitForTimeout(1500);
    await (await p.$("#s svg")).screenshot({ path: path.join(TMP, `${prefix}${id}_${i}.png`) });
  }
  await p.close();
  srv.close();
}
const img = (f) => "data:image/png;base64," + fs.readFileSync(path.join(TMP, f)).toString("base64");
const key = (sp) => sp.replace(":", "_");
(async () => {
  const b = await chromium.launch();
  await shoot(b, true, "c");   // 색칠 도안용
  await shoot(b, false, "k");  // 표지용 컬러
  execFileSync("python3", [path.join(HERE, "line.py"), ...specs.map((s) => path.join(TMP, "c" + key(s) + ".png"))], { stdio: "ignore" });
  const css = `@page{size:8.5in 11in;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Jua,sans-serif;color:#222}
.pg{width:8.5in;height:11in;padding:0.75in;display:flex;flex-direction:column;align-items:center;page-break-after:always;overflow:hidden}
.cap{font-size:30pt;text-align:center;margin:0 0 .05in}.ko{font-size:15pt;color:#666;margin-bottom:.25in}
.art{flex:1;display:flex;align-items:center;justify-content:center;width:100%;min-height:0}.art img{max-width:100%;max-height:100%;border:3px solid #222;border-radius:14px}
.title{justify-content:center;text-align:center}.title h1{font-size:54pt;margin:0}.title h2{font-size:22pt;font-weight:400;margin:.15in 0}.title p{font-size:15pt;color:#555}
.own{justify-content:center}.own .box{border:4px dashed #222;border-radius:30px;padding:.6in .8in;text-align:center;font-size:30pt}.own .line{margin-top:.5in;border-bottom:3px solid #222;width:4.5in;height:.6in}`;
  let body = `<div class="pg title"><h1>${cfg.title}</h1><h2>${cfg.subtitle}</h2><p>${cfg.tagline}</p></div><div class="pg"></div><div class="pg own"><div class="box">This book belongs to<div class="line"></div></div></div><div class="pg"></div>`;
  for (const [sp, en, ko] of cfg.pages) body += `<div class="pg"><div class="cap">${en}</div><div class="ko">${ko}</div><div class="art"><img src="${img("l_c" + key(sp) + ".png")}"></div></div><div class="pg"></div>`;
  const font = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap">`;
  const p = await b.newPage();
  await p.setContent(`<!doctype html><meta charset="utf-8">${font}<style>${css}</style>${body}`, { waitUntil: "networkidle" });
  await p.pdf({ path: path.join(OUT, "interior.pdf"), width: "8.5in", height: "11in", printBackground: true });
  const cover = `<!doctype html><meta charset="utf-8">${font}<style>
body{margin:0;width:816px;height:1056px;font-family:Jua,sans-serif;background:#fff1d9;display:flex;flex-direction:column;align-items:center;overflow:hidden}
h1{font-size:74px;margin:58px 0 0;color:#e2557f;text-shadow:3px 3px 0 #fff}h2{font-size:30px;font-weight:400;margin:6px 0 26px;color:#3a383e}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;width:700px}.grid img{width:100%;height:300px;object-fit:cover;border:5px solid #3a383e;border-radius:22px;background:#fff}
.grid img:nth-child(1){transform:rotate(-2deg)}.grid img:nth-child(2){transform:rotate(2deg)}.grid img:nth-child(3){transform:rotate(1.5deg)}.grid img:nth-child(4){transform:rotate(-1.5deg)}
.f{margin-top:30px;font-size:26px;color:#3a383e}</style><h1>${cfg.title}</h1><h2>${cfg.subtitle}</h2>
<div class="grid">${cfg.cover.map((s) => `<img src="${img("k" + key(s) + ".png")}">`).join("")}</div><div class="f">${cfg.pages.length} everyday scenes to color · 얼음짐방 컬러링북</div>`;
  const c = await b.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 3.125 });
  await c.setContent(cover, { waitUntil: "networkidle" });
  await c.screenshot({ path: path.join(OUT, "cover-front.png") });
  await b.close();
  console.log(`저장: ${OUT}/interior.pdf (${4 + cfg.pages.length * 2}쪽), ${OUT}/cover-front.png`);
})();
