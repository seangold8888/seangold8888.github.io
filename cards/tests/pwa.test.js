"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const siteRoot = path.resolve(__dirname, "..", "..");
const swPath = path.join(siteRoot, "sw.js");
const swSource = fs.readFileSync(swPath, "utf8");
const sw = require(swPath);

function localPath(asset) {
  return asset.replace(/^\.\//, "").replace(/[?#].*$/, "");
}

function walkFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(fullPath) : [fullPath];
  });
}

function pngSize(filePath) {
  const bytes = fs.readFileSync(filePath);
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", filePath);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

test("every declared shell, background and card asset exists", () => {
  const assets = [
    ...sw.CORE_SHELL,
    ...sw.BACKGROUND_ASSETS,
    ...sw.CARD_ART_FILES,
  ];
  for (const asset of assets) {
    const relative = localPath(asset);
    const target = path.join(siteRoot, relative || "index.html");
    const exists = relative.endsWith("/")
      ? fs.existsSync(path.join(target, "index.html"))
      : fs.existsSync(target);
    assert.equal(exists, true, `missing PWA asset: ${asset}`);
  }
});

test("install is strict only for core and card art; optional warmup is bounded and nonblocking", () => {
  const installStart = swSource.indexOf('self.addEventListener("install"');
  const activateStart = swSource.indexOf('self.addEventListener("activate"');
  const fetchStart = swSource.indexOf('self.addEventListener("fetch"');
  const installSource = swSource.slice(installStart, activateStart);
  const activateSource = swSource.slice(activateStart, fetchStart);

  assert.match(
    installSource,
    /cache\.addAll\(\[[\s\S]*\.\.\.CORE_SHELL,[\s\S]*\.\.\.CARD_ART_FILES,[\s\S]*\.\.\.VFX_ART_FILES/
  );
  assert.doesNotMatch(installSource, /OPTIONAL_SHELL|BACKGROUND_ASSETS|SANGUO_RUNTIME_ASSETS/);
  assert.match(activateSource, /void warmBackgroundAssets\(\)/);
  assert.ok(sw.BACKGROUND_WARM_CONCURRENCY >= 1);
  assert.ok(sw.BACKGROUND_WARM_CONCURRENCY <= 3);
  assert.equal(sw.BACKGROUND_RETRY_MS, 5 * 60 * 1000);
  assert.match(swSource, /runBounded\([\s\S]*BACKGROUND_WARM_CONCURRENCY/);
  assert.match(swSource, /warmup\.json/);
  assert.match(swSource, /retryAt/);
  for (const shell of ["./sanguo/", "./sanguo/assets/index-CiQbQyTw.js", "./sanguo/data/gamedata.json"]) {
    assert.equal(sw.backgroundCacheName(shell), sw.STATIC_CACHE, shell);
  }
  for (const runtime of [
    "./sanguo/art/side-scroller/guanyu-painted-sheet-v5.png",
    "./sanguo/audio/the_final_battle.ogg",
    "./sanguo/fonts/pretendard/PretendardVariable.woff2",
  ]) {
    assert.equal(sw.backgroundCacheName(runtime), sw.RUNTIME_CACHE, runtime);
  }
  // 카드 그림 요청은 STATIC 캐시에서만 찾는다. 미리 받을 때도 같은 캐시에 넣어야 오프라인에서 나온다.
  for (const cardArt of sw.OPTIONAL_SHELL.filter(asset => /^\.\/cards\/art\/.*\.(?:webp|png)(?:[?#]|$)/i.test(asset))) {
    assert.equal(sw.backgroundCacheName(cardArt), sw.STATIC_CACHE, cardArt);
  }

  for (const game of ["odyssey", "magic"]) {
    assert.ok(sw.OPTIONAL_SHELL.includes(`./${game}/`), game);
    assert.ok(!sw.OPTIONAL_SHELL.includes(`./${game}/index.html`), game);
  }
});

test("all production Sanguo PNG, OGG, MP3 and WAV assets are best-effort background assets", () => {
  // Screenshots and unapproved auditions are not shipped game assets.
  const expected = ['art', 'audio'].flatMap(folder => walkFiles(path.join(siteRoot, 'sanguo', folder)))
    .filter(file => !file.split(path.sep).includes('elevenlabs-auditions'))
    .filter(file => /\.(?:png|ogg|mp3|wav)$/i.test(file))
    .map(file => `./${path.relative(siteRoot, file).split(path.sep).join("/")}`)
    .sort();
  const shellAssets = sw.OPTIONAL_SHELL.filter(asset => /^\.\/sanguo\/.*\.(?:png|ogg|mp3|wav)(?:[?#].*)?$/i.test(asset));
  const declared = [...new Set([...sw.SANGUO_RUNTIME_ASSETS, ...shellAssets])].sort();
  assert.ok(expected.length >= 232, 'includes Korean generals and four family atlases');
  assert.deepEqual(declared, expected);
  assert.equal(new Set(sw.SANGUO_RUNTIME_ASSETS).size, sw.SANGUO_RUNTIME_ASSETS.length);
});

test("all 75 collection cards have an install-time webp", () => {
  const data = JSON.parse(fs.readFileSync(path.join(siteRoot, "cards", "cards.json"), "utf8"));
  assert.equal(data.collection.length, 90);
  assert.equal(sw.CARD_ART_FILES.length, 90);
  assert.equal(new Set(sw.CARD_ART_FILES).size, 90);
  for (const id of data.collection) {
    assert.ok(sw.CARD_ART_FILES.includes(`./cards/art/${id}.webp`), id);
  }
});

test("Wonder Card voices are warmed in the background and the retired Story Theater is gone", () => {
  // 이야기 극장(story/) 20편은 2026-12-11에 궁금해요(wonder/)로 바뀌었다.
  assert.equal(fs.existsSync(path.join(siteRoot, "story")), false);
  assert.equal(sw.AUDIO_FILES, undefined);
  assert.doesNotMatch(swSource, /"\.\/story\/[^"]+"/, "no Story Theater file is cached; only the retirement root remains");
  const wonder = require("../../wonder/data.js");
  const voices = sw.OPTIONAL_SHELL.filter(entry => entry.startsWith("./wonder/audio/"));
  assert.equal(voices.length, wonder.cards.length * 2);
  for (const card of wonder.cards) for (const lang of ["ko", "en"]) {
    const entry = "./wonder/" + wonder.audioPath(card.id, lang);
    assert.equal(voices.filter(item => item === entry).length, 1, entry);
    assert.ok(fs.existsSync(path.join(siteRoot, localPath(entry))), entry);
    assert.equal(sw.backgroundCacheName(entry), sw.AUDIO_CACHE, entry);
  }
  for (const asset of ["./wonder/index.html", "./wonder/style.css?v=2", "./wonder/data.js?v=2", "./wonder/progress.js?v=1", "./wonder/app.js?v=3"]) {
    assert.equal(sw.CORE_SHELL.filter(entry => entry === asset).length, 1, asset);
    assert.ok(fs.existsSync(path.join(siteRoot, localPath(asset))), asset);
  }
  assert.ok(sw.CORE_SHELL.includes("./wonder/"));
  assert.ok(sw.NAVIGATION_ROUTES.includes("wonder"));
  assert.ok(!sw.NAVIGATION_ROUTES.includes("story"));
});

test("cache generation v402 preserves versioned card assets and canonical navigation aliases", () => {
  assert.equal(sw.CACHE_VERSION, "v402");
  assert.match(sw.STATIC_CACHE, /^adventure-box-v402-/);
  for (const asset of ["./cards/js/element-theater.js?v=4", "./cards/element-theater.css?v=1"]) {
    assert.equal(sw.CORE_SHELL.filter(entry => entry === asset).length, 1);
    assert.ok(fs.existsSync(path.join(siteRoot, asset.split("?")[0])));
  }
  const studioImages = fs.readdirSync(path.join(siteRoot, "princess/assets/studio-v3")).filter(name => /\.(webp|jpg)$/.test(name));
  assert.equal(studioImages.length, 95);
  for (const name of studioImages) assert.ok(sw.OPTIONAL_SHELL.includes("./princess/assets/studio-v3/" + name), name);
  assert.ok(sw.OPTIONAL_SHELL.includes("./princess/studio.js?v=49"));
  for(const id of ["frost","sahara","lotus","sunny"])for(const part of ["body","grip"]){
    const asset="./princess/assets/characters-v36/"+part+"-"+id+".webp";
    assert.ok(sw.OPTIONAL_SHELL.includes(asset));
    assert.ok(fs.existsSync(path.join(siteRoot,asset)));
  }
  assert.ok(sw.OPTIONAL_SHELL.includes("./princess/assets/hair-v35/hair-bob.webp"));
  for (const id of "snow cinder rapunzel mermaid thumb kongjwi briar moon frost sahara lotus sunny".split(" ")) {
    const asset="./princess/assets/heads-v43/"+id+".webp";
    assert.ok(sw.OPTIONAL_SHELL.includes(asset));
    assert.ok(fs.existsSync(path.join(siteRoot,asset)));
    assert.equal(sw.OPTIONAL_SHELL.filter(item=>item===asset).length,1);
  }
  for (const id of "snow cinder rapunzel mermaid thumb kongjwi briar moon".split(" ")) {
    assert.ok(sw.OPTIONAL_SHELL.includes("./princess/assets/wear-v5/grip-" + id + ".webp"));
    assert.ok(sw.OPTIONAL_SHELL.includes("./princess/assets/bodies-v4/body-" + id + ".webp"));
  }
  for (const asset of ["styles.css", "campaign.css", "engine.js", "audio.js", "card-view.js", "vfx-recipes.js", "story-gates.js", "campaign.js", "campaign-ui.js", "combat-cinema.js", "app.js"]) {
    const version = asset === "campaign.js" ? 71 : asset === "story-gates.js" ? 72 : asset === "card-view.js" ? 73 : asset === "styles.css" ? 76 : asset === "app.js" ? 83 : asset === "campaign.css" ? 76 : asset === "campaign-ui.js" ? 75 : ["audio.js"].includes(asset) ? 73 : 70;
    assert.ok(sw.CORE_SHELL.some(entry => entry.endsWith(asset + "?v=" + version)), asset);
  }
  assert.doesNotMatch(swSource, /\.\/cards\/[^"\n]+\?v=(?:19|2\d|30|31)|adventure-box-v(?:19|2\d|3\d|4\d|5\d|6[0-5])-/);
  assert.deepEqual(sw.VFX_ART_FILES, [
    "./cards/art/vfx/frost-needle.webp",
    "./cards/art/vfx/gold-blade.webp",
    "./cards/art/vfx/monster-impact.webp",
    "./cards/art/vfx/stone-arc.webp",
  ]);
  assert.match(swSource, /\.\.\.VFX_ART_FILES/);

  const cases = new Map([
    ["https://example.test/cards?preview=all", "https://example.test/cards/"],
    ["https://example.test/cards/index.html", "https://example.test/cards/"],
    ["https://example.test/wonder", "https://example.test/wonder/"],
    ["https://example.test/wonder/index.html?x=1", "https://example.test/wonder/"],
    ["https://example.test/index.html?x=1", "https://example.test/"],
  ]);
  for (const [input, expected] of cases) {
    assert.equal(sw.navigationCacheKey(new Request(input)).url, expected, input);
  }
  for (const route of sw.NAVIGATION_ROUTES) {
    for (const suffix of [route, `${route}/`, `${route}/index.html`]) {
      const expected = `https://example.test/${route}/`;
      assert.equal(
        sw.navigationCacheKey(new Request(`https://example.test/${suffix}?offline=1`)).url,
        expected,
        suffix,
      );
    }
  }
});

test("card navigation prefers fresh HTML and preserves its canonical offline fallback", async () => {
  const oldFetch=global.fetch,oldCaches=global.caches;
  let cached=new Response("old page"),key;
  global.caches={open:async()=>({match:async()=>cached.clone(),put:async(k,v)=>{key=k.url;cached=v.clone();}})};
  try {
    global.fetch=async request=>{assert.equal(request.cache,"no-cache");return new Response("new page");};
    const request=new Request("https://example.test/cards/?v=new");
    assert.equal(await (await sw.cardNavigation(request)).text(),"new page");
    assert.equal(key,"https://example.test/cards/");
    global.fetch=async()=>{throw Error("offline");};
    assert.equal(await (await sw.cardNavigation(request)).text(),"new page");
    global.fetch=async()=>new Response("bad gateway",{status:502});
    assert.equal(await (await sw.cardNavigation(request)).text(),"new page");
  } finally {global.fetch=oldFetch;global.caches=oldCaches;}
});

test("only full 200 or opaque responses are cacheable and cache failures preserve network success", async () => {
  assert.equal(sw.canCache({ status: 200, type: "basic" }), true);
  assert.equal(sw.canCache({ status: 206, type: "basic" }), false);
  assert.equal(sw.canCache({ status: 404, type: "basic" }), false);
  assert.equal(sw.canCache({ status: 0, type: "opaque" }), true);

  const response = new Response("network-success", { status: 200 });
  const result = await sw.putIfCacheable({
    put: async () => {
      throw new Error("quota exceeded");
    },
  }, "https://example.test/asset.bin", response);
  assert.equal(result, response);
  assert.equal(await result.text(), "network-success");
});

test("Cache API read failures fall back to successful network responses", async () => {
  const originalCaches = global.caches;
  const originalFetch = global.fetch;
  try {
    global.caches = {
      open: async () => {
        throw new Error("Cache API unavailable");
      },
    };
    global.fetch = async () => new Response("online", { status: 200 });
    const request = new Request("https://example.test/data.bin");
    assert.equal(await (await sw.cacheFirst(request)).text(), "online");
    assert.equal(await (await sw.staleWhileRevalidate(request)).text(), "online");
    assert.equal(await sw.matchCacheSafely(sw.RUNTIME_CACHE, request), null);
  } finally {
    global.caches = originalCaches;
    global.fetch = originalFetch;
  }
});

test("an individual audio fetch aborts instead of hanging the save queue forever", async () => {
  const originalFetch = global.fetch;
  try {
    global.fetch = async (request, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => {
        const error = new Error("aborted");
        error.name = "AbortError";
        reject(error);
      }, { once: true });
    });
    await assert.rejects(
      sw.fetchWithTimeout(new Request("https://example.test/story/audio/test.mp3"), 5),
      /오디오 저장 시간이 초과/,
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("generic cache-first can read install-time icons from the static cache offline", async () => {
  const originalCaches = global.caches;
  const originalFetch = global.fetch;
  try {
    const expected = new Response("static-icon", { status: 200 });
    global.caches = {
      open: async cacheName => ({
        match: async () => cacheName === sw.STATIC_CACHE ? expected.clone() : undefined,
      }),
    };
    global.fetch = async () => {
      throw new Error("offline");
    };
    const response = await sw.cacheFirst(new Request("https://example.test/icon-192.png"));
    assert.equal(await response.text(), "static-icon");
  } finally {
    global.caches = originalCaches;
    global.fetch = originalFetch;
  }
});

test("Safari byte ranges parse and produce correct 206 and 416 responses", async () => {
  assert.deepEqual(sw.parseByteRange("bytes=2-5", 10), { start: 2, end: 5 });
  assert.deepEqual(sw.parseByteRange("bytes=7-", 10), { start: 7, end: 9 });
  assert.deepEqual(sw.parseByteRange("bytes=-3", 10), { start: 7, end: 9 });
  assert.equal(sw.parseByteRange("bytes=20-30", 10), null);
  assert.equal(sw.parseByteRange("bytes=0-1,4-5", 10), null);

  const full = new Response(Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), {
    headers: { "Content-Type": "audio/mpeg" },
  });
  const partial = await sw.rangeResponse(full, "bytes=2-5");
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("Content-Range"), "bytes 2-5/10");
  assert.equal(partial.headers.get("Content-Length"), "4");
  assert.deepEqual([...new Uint8Array(await partial.arrayBuffer())], [2, 3, 4, 5]);

  const invalid = await sw.rangeResponse(new Response(Uint8Array.from([1, 2, 3])), "bytes=9-10");
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get("Content-Range"), "bytes */3");
  assert.match(swSource, /event\.waitUntil\(warmFullAudio/);
});

test("non-mp3 Range slices a cached full body and passes uncached 206 through without cache.put", async () => {
  const originalCaches = global.caches;
  const originalFetch = global.fetch;
  try {
    global.caches = {
      open: async () => ({
        match: async () => new Response(Uint8Array.from([0, 1, 2, 3, 4, 5]), {
          status: 200,
          headers: { "Content-Type": "application/octet-stream" },
        }),
      }),
    };
    const cachedPartial = await sw.handleGenericRangeRequest(new Request(
      "https://example.test/video.bin",
      { headers: { Range: "bytes=1-3" } },
    ));
    assert.equal(cachedPartial.status, 206);
    assert.deepEqual([...new Uint8Array(await cachedPartial.arrayBuffer())], [1, 2, 3]);

    let networkCalls = 0;
    global.caches = { open: async () => ({ match: async () => undefined }) };
    global.fetch = async () => {
      networkCalls += 1;
      return new Response(Uint8Array.from([8, 9]), {
        status: 206,
        headers: { "Content-Range": "bytes 0-1/10" },
      });
    };
    const networkPartial = await sw.handleGenericRangeRequest(new Request(
      "https://example.test/video.bin",
      { headers: { Range: "bytes=0-1" } },
    ));
    assert.equal(networkPartial.status, 206);
    assert.equal(networkCalls, 1);
    assert.match(swSource, /request\.headers\.has\("Range"\)/);
  } finally {
    global.caches = originalCaches;
    global.fetch = originalFetch;
  }
});

test("the worker no longer accepts story-audio save messages after the Story Theater retired", () => {
  assert.equal(sw.safeAudioList, undefined);
  assert.doesNotMatch(swSource, /CACHE_ALL_AUDIO|GET_AUDIO_CACHE_STATUS|AUDIO_CACHE_PROGRESS/);
  assert.match(swSource, /SKIP_WAITING/);
  assert.match(swSource, /CLAIM_CLIENTS/);
});

test("manifest icons have truthful 180, 192 and 512 pixel declarations", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(siteRoot, "manifest.json"), "utf8"));
  assert.equal(manifest.name, "PLAYGROUND");
  assert.equal(manifest.display, "standalone");
  // 허브는 /game/ 에서 시작하지만 범위는 뿌리 전체(게임들이 뿌리 아래에 있다).
  assert.equal(manifest.start_url, "./game/");
  assert.equal(manifest.scope, "./");

  for (const size of [180, 192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === `${size}x${size}`);
    assert.ok(icon, `manifest ${size}px icon`);
    assert.deepEqual(pngSize(path.join(siteRoot, icon.src)), { width: size, height: size });
    assert.ok(sw.CORE_SHELL.includes(`./${icon.src}`));
  }
});

test("hub, Wonder Cards and cards expose the unified root PWA", () => {
  for (const relative of ["game/index.html", "cards/index.html"]) {
    const html = fs.readFileSync(path.join(siteRoot, relative), "utf8");
    assert.match(html, /rel="manifest"/i, relative);
    assert.match(html, /serviceWorker[\s\S]{0,180}\.register/i, relative);
  }
  assert.match(fs.readFileSync(path.join(siteRoot, "wonder/index.html"), "utf8"), /rel="manifest" href="\.\.\/manifest\.json"/);
  assert.match(fs.readFileSync(path.join(siteRoot, "wonder/app.js"), "utf8"), /serviceWorker[\s\S]{0,260}\.register\(new URL\("\.\.\/sw\.js"/);
});

test("audio downloads still time out instead of hanging", () => {
  assert.equal(sw.AUDIO_FETCH_TIMEOUT_MS, 45000);
  assert.match(swSource, /AbortController/);
  assert.match(swSource, /fetchWithTimeout\(key\)/);
});

test("big media and saved voices live in caches that survive a deploy", () => {
  assert.match(sw.STATIC_CACHE, /^adventure-box-v402-static$/);
  assert.equal(sw.RUNTIME_CACHE, "adventure-box-media-" + sw.MEDIA_REVISION);
  assert.equal(sw.AUDIO_CACHE, "adventure-box-audio-" + sw.MEDIA_REVISION);
  assert.doesNotMatch(sw.RUNTIME_CACHE, /v\d+/, "the media cache name must not carry the deploy number");
  assert.doesNotMatch(sw.AUDIO_CACHE, /v\d+/, "saved stories must not carry the deploy number");
  assert.ok(sw.LEGACY_MEDIA_CACHE.test("adventure-box-v143-runtime"));
  assert.ok(sw.LEGACY_MEDIA_CACHE.test("adventure-box-v99-audio"));
  assert.ok(!sw.LEGACY_MEDIA_CACHE.test("adventure-box-v143-static"));
  assert.ok(!sw.LEGACY_MEDIA_CACHE.test(sw.RUNTIME_CACHE));
});

test("old deploy media is copied into the long-lived caches before it is deleted", async () => {
  const originalCaches = global.caches;
  const store = new Map();
  const cacheFor = name => {
    if (!store.has(name)) store.set(name, new Map());
    const map = store.get(name);
    return {
      keys: async () => [...map.keys()].map(url => new Request(url)),
      match: async request => map.has(request.url || request) ? map.get(request.url || request).clone() : undefined,
      put: async (request, response) => { map.set(request.url || request, response); },
    };
  };
  try {
    global.caches = { open: async name => cacheFor(name) };
    const oldRuntime = cacheFor("adventure-box-v143-runtime");
    await oldRuntime.put(new Request("https://example.test/sanguo/art/far.png"), new Response("art", { status: 200 }));
    await oldRuntime.put(new Request("https://example.test/__pwa/v143-warmup.json"), new Response("{}", { status: 200 }));
    const oldAudio = cacheFor("adventure-box-v143-audio");
    await oldAudio.put(new Request("https://example.test/story/audio/mermaid.mp3"), new Response("story", { status: 200 }));
    const kept = cacheFor(sw.RUNTIME_CACHE);
    await kept.put(new Request("https://example.test/sanguo/art/far.png"), new Response("newer", { status: 200 }));
    const moved = await sw.migrateLegacyMediaCaches(["adventure-box-v143-static", "adventure-box-v143-runtime", "adventure-box-v143-audio", sw.RUNTIME_CACHE]);
    assert.equal(moved, 2);
    const media = store.get(sw.RUNTIME_CACHE), audio = store.get(sw.AUDIO_CACHE);
    assert.equal(await media.get("https://example.test/sanguo/art/far.png").text(), "newer", "an existing copy is not overwritten");
    assert.ok(!media.has("https://example.test/__pwa/v143-warmup.json"), "warmup bookkeeping is not carried over");
    assert.equal(await audio.get("https://example.test/story/audio/mermaid.mp3").text(), "story", "saved stories survive the deploy");
  } finally {
    global.caches = originalCaches;
  }
});

test("this deploy's static copy wins over an older long-lived media copy", async () => {
  const originalCaches = global.caches;
  const originalFetch = global.fetch;
  try {
    global.caches = {
      open: async name => ({
        match: async () => name === sw.STATIC_CACHE ? new Response("fresh", { status: 200 })
          : name === sw.RUNTIME_CACHE ? new Response("old", { status: 200 }) : undefined,
      }),
    };
    global.fetch = async () => { throw new Error("offline"); };
    assert.equal(await (await sw.cacheFirst(new Request("https://example.test/assets/study/jaei.jpg"))).text(), "fresh");
  } finally {
    global.caches = originalCaches;
    global.fetch = originalFetch;
  }
});

test("overwritten pictures and voices are dropped from the device once, everything else stays", async () => {
  const originalCaches = global.caches;
  const store = new Map();
  const cacheFor = name => {
    if (!store.has(name)) store.set(name, new Map());
    const map = store.get(name);
    return {
      keys: async () => [...map.keys()].map(url => new Request(url)),
      match: async request => map.has(request.url || request) ? map.get(request.url || request).clone() : undefined,
      put: async (request, response) => { map.set(request.url || request, response); },
      delete: async request => map.delete(request.url || request),
    };
  };
  const at = path => new URL(path, "http://localhost/").href;
  try {
    global.caches = { open: async name => cacheFor(name) };
    const media = cacheFor(sw.RUNTIME_CACHE), audio = cacheFor(sw.AUDIO_CACHE);
    await media.put(at("math/why/art/ronnie-run.webp"), new Response("old ronnie"));
    await media.put(at("math/why/art/dough-cheer.webp?v=1"), new Response("old dough"));
    await media.put(at("math/why/art/w45-keep.webp"), new Response("keep"));
    await audio.put(at("math/why/voice/keep.mp3"), new Response("keep"));
    assert.equal(await sw.dropOverwrittenMedia(), 2);
    assert.deepEqual([...store.get(sw.AUDIO_CACHE).keys()], [at("math/why/voice/keep.mp3")]);
    assert.ok(await media.match(at("math/why/art/w45-keep.webp")));
    await media.put(at("math/why/art/ronnie-run.webp"), new Response("new ronnie"));
    assert.equal(await sw.dropOverwrittenMedia(), 0, "the new copy is not downloaded again");
    for (const file of sw.OVERWRITTEN_MEDIA) assert.ok(fs.existsSync(path.join(__dirname, "../..", file)), file);
  } finally {
    global.caches = originalCaches;
  }
});
