// 모험 상자 공용 효과음 재생기. 소리는 전부 assets/sfx/*.mp3 녹음 파일이고, 코드로 파형을 만들지 않는다.
// 규칙: AudioContext 는 게임이 손가락 입력 안에서 만들어 넘긴다. 여기서는 파일을 받아 풀고 틀기만 한다.
// 쓰는 법: const kit = GameSfx.create({ ctx: () => ac, out: () => master, names: ["tap", "star"] });
//          kit.load();  kit.play("tap", { vol: .5, rate: 1, at: 0, dur: .3 });  kit.note(523, { vol: .4 });
(function (root) {
  "use strict";
  var doc = root.document, me = doc && doc.currentScript;
  var BASE = me && me.src ? me.src.replace(/[^/]*$/, "") : "../assets/sfx/";
  var VER = "1", LATE = 0.15;
  // 음 높이가 있는 악기 한 음씩(파일의 실제 높이, Hz). 재생 속도를 바꿔 다른 음을 낸다.
  var NOTES = { note_marimba: 264.3, note_harp: 523.7, note_box: 2069.1, note_bell: 2101.7 };
  var raw = Object.create(null);

  function fetchRaw(name) {
    if (!raw[name]) {
      raw[name] = root.fetch(BASE + name + ".mp3?v=" + VER)
        .then(function (r) { if (!r.ok) throw new Error(name + " " + r.status); return r.arrayBuffer(); });
      raw[name].catch(function () { delete raw[name]; });   // 다음에 다시 받아 본다
    }
    return raw[name];
  }

  function create(opt) {
    var names = opt.names || [], max = opt.max || 32, buf = Object.create(null), wait = Object.create(null), of = null, live = 0, lim = null, limOf = null;

    function decode(name) {
      var ac = opt.ctx();
      if (!ac) return Promise.reject(new Error("no context"));
      if (of !== ac) { of = ac; buf = Object.create(null); wait = Object.create(null); }
      if (buf[name]) return Promise.resolve(buf[name]);
      if (!wait[name]) {
        wait[name] = fetchRaw(name).then(function (a) {
          return new Promise(function (ok, no) { ac.decodeAudioData(a.slice(0), ok, no); });
        }).then(function (b) { if (of === ac) buf[name] = b; return b; });
        wait[name].catch(function () { delete wait[name]; });
      }
      return wait[name];
    }

    // 여러 소리가 겹쳐도 찢어지지 않게 게임마다 누름 장치(리미터) 하나를 지난다
    function bus(ac) {
      var out = opt.out() || ac.destination;
      if (!ac.createDynamicsCompressor) return out;
      if (limOf !== ac) {
        limOf = ac; lim = ac.createDynamicsCompressor();
        lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12;
        var trim = ac.createGain(); trim.gain.value = 0.57;   // 브라우저가 리미터 뒤에 자동으로 키우는 만큼 되돌린다
        lim.connect(trim); trim.connect(out);
      }
      return lim;
    }

    function start(ac, b, o, late) {
      if (live >= max) return null;
      var t = ac.currentTime + Math.max(0, (o.at || 0) - late), rate = o.rate || 1, vol = o.vol == null ? 1 : o.vol;
      var len = Math.min(b.duration / rate, o.dur || 99);
      var s = ac.createBufferSource(), g = ac.createGain(), tail = g;
      s.buffer = b; s.playbackRate.value = rate;
      g.gain.setValueAtTime(vol, t);
      if (o.fadeIn) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + o.fadeIn); }
      if (o.dur && o.dur < b.duration / rate) {          // 길이를 자를 때는 끝을 부드럽게
        g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len);
      }
      s.connect(g);
      if (o.pan && ac.createStereoPanner) { tail = ac.createStereoPanner(); tail.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(tail); }
      tail.connect(o.out || bus(ac));
      s.start(t); s.stop(t + len + 0.03);
      live++;
      s.onended = function () { live--; try { tail.disconnect(); } catch (e) {} };
      return { source: s, gain: g, stop: function (fade) {
        var n = ac.currentTime, f = fade == null ? 0.06 : fade;
        try { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0.0001, n + f); s.stop(n + f + 0.02); } catch (e) {}
      } };
    }

    var kit = {
      // 첫 손가락 입력 뒤에 한 번: 이 게임이 쓰는 소리를 미리 풀어 둔다
      load: function (more) { return Promise.all(names.concat(more || []).map(function (n) { return decode(n).catch(function () {}); })); },
      ready: function (name) { return !!buf[name]; },
      play: function (name, o) {
        o = o || {};
        var ac = opt.ctx();
        if (!ac || ac.state === "closed") return null;
        if (of === ac && buf[name]) return start(ac, buf[name], o, 0);
        var asked = ac.currentTime, late = LATE + (o.at || 0);
        decode(name).then(function (b) { var d = ac.currentTime - asked; if (d <= late) start(ac, b, o, d); }).catch(function () {});
        return null;
      },
      // 음 하나. kind 를 안 주면 높이에 맞는 악기(낮음 마림바 · 가운데 하프 · 높음 오르골)
      note: function (freq, o) {
        o = o || {};
        var k = o.kind ? "note_" + o.kind : freq < 380 ? "note_marimba" : freq < 1000 ? "note_harp" : "note_box", c = {};
        for (var i in o) c[i] = o[i];
        c.rate = freq / NOTES[k];
        return kit.play(k, c);
      },
      // 여러 음을 차례로: [[Hz, 초], ...]
      tune: function (list, o) { list.forEach(function (n) { var c = {}; for (var i in o || {}) c[i] = o[i]; c.at = (c.at || 0) + n[1]; kit.note(n[0], c); }); }
    };
    // 화면이 다 뜬 뒤 한가할 때 파일만 받아 둔다(소리는 아직 안 건드린다)
    if (root.fetch && doc && !(root.navigator && root.navigator.webdriver)) {
      var go = function () { (root.requestIdleCallback || function (f) { root.setTimeout(f, 600); })(function () { names.forEach(function (n) { fetchRaw(n).catch(function () {}); }); }); };
      if (doc.readyState === "complete") go(); else root.addEventListener("load", go, { once: true });
    }
    return kit;
  }

  // 배경 음악 한 곡을 끊김 없이 반복한다. 파일 앞뒤 0.15초는 이음매용 여분이라 loopStart 부터 len 초만 돈다.
  function loop(ac, out, url, len, vol, fade) {
    var g = ac.createGain(), src = null, dead = false;
    g.gain.value = 0.0001; g.connect(out || ac.destination);
    var h = {
      gain: g,
      volume: function (v, sec) { var t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(Math.max(0.0001, v), t, (sec || 0.5) / 3); },
      stop: function () { dead = true; if (src) { try { src.stop(); } catch (e) {} src = null; } try { g.disconnect(); } catch (e) {} }
    };
    h.ready = root.fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ac.decodeAudioData(a, ok, no); }); })
      .then(function (b) {
        if (dead) return false;
        src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = 0.15; src.loopEnd = 0.15 + len;
        src.connect(g); src.start(0, 0.15); h.volume(vol, fade); return true;
      });
    h.ready.catch(function () {});
    return h;
  }

  root.GameSfx = { create: create, loop: loop, base: BASE, hz: function (midi) { return 440 * Math.pow(2, (midi - 69) / 12); } };
})(typeof window !== "undefined" ? window : globalThis);
