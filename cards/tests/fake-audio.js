"use strict";
// 진짜 녹음 재생기(assets/sfx/kit.js)를 가짜 AudioContext 위에서 돌린다. 튼 소리는 started 에 {name,startAt,stopAt} 로 쌓인다.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const KIT = path.join(__dirname, "..", "..", "assets", "sfx", "kit.js");

function fakeAudio(overrides) {
  const started = [], contexts = [];
  class Param {
    constructor(value = 1) { this.value = value; }
    setValueAtTime(value) { this.value = value; }
    linearRampToValueAtTime(value) { this.value = value; }
    setTargetAtTime(value) { this.value = value; }
    cancelScheduledValues() {}
  }
  class Node {
    constructor() { ["gain", "pan", "playbackRate", "threshold", "knee", "ratio", "attack", "release"].forEach((key) => { this[key] = new Param(); }); }
    connect(target) { return target; }
    disconnect() {}
  }
  class FakeAudioContext {
    constructor() { this.state = "running"; this.currentTime = 0; this.sampleRate = 100; this.destination = new Node(); contexts.push(this); }
    createGain() { return new Node(); }
    createDynamicsCompressor() { return new Node(); }
    createStereoPanner() { return new Node(); }
    createBufferSource() {
      const node = new Node();
      node.start = function (at = 0) { this.name = this.buffer.name; this.startAt = at; started.push(this); };
      node.stop = function (at = 0) { this.stopAt = at; };
      return node;
    }
    decodeAudioData(data, ok) { ok({ name: data.name, duration: 0.4 }); }
    resume() { this.state = "running"; return Promise.resolve(); }
    close() { this.state = "closed"; return Promise.resolve(); }
  }
  const window = {
    AudioContext: FakeAudioContext,
    fetch(url) {
      const name = url.match(/([\w-]+)\.mp3/)[1];
      if (!fs.existsSync(path.join(path.dirname(KIT), name + ".mp3"))) return Promise.reject(new Error("no file " + name));
      const data = { name, slice() { return data; } };
      return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(data) });
    }
  };
  const sandbox = Object.assign({
    window, document: { hidden: false }, localStorage: { getItem() { return null; }, setItem() {} },
    setTimeout() { return 1; }, clearTimeout() {}
  }, overrides);
  vm.runInNewContext(fs.readFileSync(KIT, "utf8"), sandbox, { filename: "assets/sfx/kit.js" });
  // 파일 받기·풀기가 끝날 때까지
  const settle = async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); await new Promise((done) => setImmediate(done)); };
  return { sandbox, window, started, contexts, settle, names: () => started.map((source) => source.name) };
}
module.exports = { fakeAudio };
