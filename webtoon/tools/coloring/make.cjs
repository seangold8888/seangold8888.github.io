// 얼음짐방 컬러링북 만들기 (아마존 KDP 규격: 8.5x11in 흑백 속지 PDF + 표지 한 장 PDF + 앞표지 PNG)
// 사용법(저장소 루트에서): node webtoon/tools/coloring/make.cjs [출력폴더]
//   1) 웹툰 컷을 말풍선·해설 없이 컬러로 찍고(얼굴은 faces/ 의 머리카락 테두리판)
//   2) line.py 로 색칠 도안으로 바꾸고
//   3) 속지 PDF(색칠 쪽 뒷면은 비움)와 앞표지 PNG 를 만든다.
// 영어 이름은 재이 = Jay, 태오 = Teo (저장소의 다른 영어 콘텐츠와 같게).
// 장면·제목·영어 말풍선(speech: 원래 말풍선 순서대로, 빈 문자열이면 그 말풍선은 뺀다)은 pages.json 에서 고친다. 얼굴판 다시 만들기: python3 webtoon/tools/coloring/faces.py
// 도안을 찍을 때는 진한 판 위의 흰 글씨(간판·달력 숫자)를 흰 판 위의 진한 글씨로 바꿔, 글씨가 뭉개지지 않고 색칠도 할 수 있게 한다.
// 필요한 것: node, playwright, python3, pillow, numpy
const http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const HERE = __dirname, root = path.resolve(HERE, "../..", ".."), WT = path.join(root, "webtoon");
const OUT = path.resolve(process.argv[2] || "coloring-book"), TMP = path.join(OUT, "work");
fs.mkdirSync(TMP, { recursive: true });
const cfg = JSON.parse(fs.readFileSync(path.join(HERE, "pages.json"), "utf8"));
const specs = [...new Set([...cfg.pages.map((p) => p[0]), ...cfg.cover, ...(cfg.back || [])])];
const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap"><link rel="stylesheet" href="/webtoon/style.css"><body style="margin:0;background:#fff"><base href="/webtoon/"><div id="s" style="width:480px"></div><script src="art.js"></script><script src="words.js"></script><script src="hand.js"></script><script src="episodes.js"></script><script>
window.draw=(id,i,line,say)=>{const e=WebtoonData.EPISODES.find(e=>e.id===id);const p=Object.assign({},e.panels[i]);const orig=p.b||[];["b","n","n2","sfx","sh"].forEach(k=>delete p[k]);
if(say)p.b=orig.map((x,j)=>say[j]?Object.assign({},x,{t:say[j]}):null).filter(Boolean);
const esc=(t)=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;");const H=p.h||320;
const bub=(p.b||[]).map(x=>'<div class="'+["bubble",x.k||"",x.tail?"tail-"+x.tail:""].join(" ").trim()+'" style="left:'+(x.x/4)+'%;top:'+(x.y/H*100)+'%;'+(x.w?"max-width:"+(x.w/4)+"%;":"")+'">'+esc(x.t)+'</div>').join("");
document.getElementById("s").innerHTML='<figure class="panel in" style="margin:0;border:0;box-shadow:none;border-radius:0">'+WebtoonArt.panelSVG(p)+bub+'</figure>';
const fig=document.querySelector("#s figure"),box=fig.getBoundingClientRect(),pad=6;fig.querySelectorAll(".bubble").forEach(el=>{const r=el.getBoundingClientRect();let dx=0,dy=0;if(r.left<box.left+pad)dx=box.left+pad-r.left;else if(r.right>box.right-pad)dx=box.right-pad-r.right;if(r.top<box.top+pad)dy=box.top+pad-r.top;else if(r.bottom>box.bottom-pad)dy=box.bottom-pad-r.bottom;el.style.marginLeft=dx+"px";el.style.marginTop=dy+"px";});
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
    await p.evaluate(([a, c, l, w]) => window.draw(a, c, l, w), [id, i, lineFaces, lineFaces ? (cfg.speech || {})[sp] || null : null]);
    await p.waitForTimeout(1500);
    await (await p.$("#s figure")).screenshot({ path: path.join(TMP, `${prefix}${id}_${i}.png`) });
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
  // KDP 표지 한 장(뒤표지 + 책등 + 앞표지, 사방 0.125in 재단 여유). 흰 종이 흑백 책등 = 쪽수 x 0.002252in
  const nPages = 4 + cfg.pages.length * 2, spine = +(nPages * 0.002252).toFixed(4), bleed = 0.125, W = bleed * 2 + 8.5 * 2 + spine, H = 11 + bleed * 2;
  const wrap = `<!doctype html><meta charset="utf-8">${font}<style>@page{size:${W}in ${H}in;margin:0}body{margin:0;font-family:Jua,sans-serif;color:#3a383e}
.w{position:relative;width:${W}in;height:${H}in;background:#fff1d9;overflow:hidden}
.back{position:absolute;left:${bleed}in;top:${bleed}in;width:8.5in;height:11in;padding:.75in .7in;box-sizing:border-box}
.spine{position:absolute;left:${bleed + 8.5}in;top:0;width:${spine}in;height:${H}in;background:#e2557f}
.front{position:absolute;left:${bleed + 8.5 + spine}in;top:${bleed}in;width:8.5in;height:11in;display:flex;flex-direction:column;align-items:center}
.front h1{font-size:74px;margin:.6in 0 0;color:#e2557f;text-shadow:3px 3px 0 #fff}.front h2{font-size:30px;font-weight:400;margin:6px 0 .27in}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:.19in;width:7.3in}.grid img{width:100%;height:3.1in;object-fit:cover;border:5px solid #3a383e;border-radius:22px;background:#fff}
.grid img:nth-child(1){transform:rotate(-2deg)}.grid img:nth-child(2){transform:rotate(2deg)}.grid img:nth-child(3){transform:rotate(1.5deg)}.grid img:nth-child(4){transform:rotate(-1.5deg)}
.f{margin-top:.3in;font-size:26px}.back h3{font-size:30px;margin:0 0 .15in;color:#e2557f}.back p{font-size:17px;line-height:1.55;margin:0 0 .15in}.back ul{font-size:16px;line-height:1.6;margin:0 0 .25in;padding-left:.25in}
.samples{display:flex;gap:.15in}.samples img{width:2.25in;height:2.4in;object-fit:cover;background:#fff;border:3px solid #3a383e;border-radius:14px}
.bar{position:absolute;right:.25in;bottom:.25in;width:2in;height:1.2in;background:#fff}</style>
<div class="w"><div class="back"><h3>${cfg.title}</h3><p>${cfg.blurb}</p><ul>${(cfg.bullets || []).map((x) => `<li>${x}</li>`).join("")}</ul>
<div class="samples">${(cfg.back || []).map((s) => `<img src="${img("l_c" + key(s) + ".png")}">`).join("")}</div><div class="bar"></div></div>
<div class="spine"></div><div class="front"><h1>${cfg.title}</h1><h2>${cfg.subtitle}</h2><div class="grid">${cfg.cover.map((s) => `<img src="${img("k" + key(s) + ".png")}">`).join("")}</div>
<div class="f">${cfg.pages.length} everyday scenes to color · 얼음짐방 컬러링북</div></div></div>`;
  const wp = await b.newPage();
  await wp.setContent(wrap, { waitUntil: "networkidle" });
  await wp.pdf({ path: path.join(OUT, "cover-full.pdf"), width: W + "in", height: H + "in", printBackground: true });
  console.log(`표지: ${W.toFixed(3)} x ${H}in (책등 ${spine}in, ${nPages}쪽)`);
  await b.close();
  console.log(`저장: ${OUT}/interior.pdf (${4 + cfg.pages.length * 2}쪽), ${OUT}/cover-front.png`);
})();
