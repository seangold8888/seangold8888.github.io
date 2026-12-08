/* ZIZZAN web copy on the family site: same origin as PLAYGROUND, so keep every save under its own prefix.
   Without this, ZIZZAN's Pups/Time Defenders share keys with the kids' hub games (plane_*, ages_*, tp_*),
   and "Erase all progress" would clear the whole site. Must load before any other script. */
(function () {
  var P = "zizzan-web:", real;
  try { real = window.localStorage; if (!real) return; } catch (e) { return; }
  function mine() { var o = []; for (var i = 0; i < real.length; i++) { var k = real.key(i); if (k && k.indexOf(P) === 0) o.push(k.slice(P.length)); } return o; }
  var api = {
    getItem: function (k) { return real.getItem(P + k); },
    setItem: function (k, v) { real.setItem(P + k, String(v)); },
    removeItem: function (k) { real.removeItem(P + k); },
    clear: function () { mine().forEach(function (k) { real.removeItem(P + k); }); },
    key: function (i) { var m = mine(); return i >= 0 && i < m.length ? m[i] : null; }
  };
  var proxy = new Proxy({}, {
    get: function (t, k) {
      if (k === "length") return mine().length;
      if (typeof k !== "string") return undefined;
      if (Object.prototype.hasOwnProperty.call(api, k)) return api[k];
      var v = real.getItem(P + k); return v === null ? undefined : v;
    },
    set: function (t, k, v) { real.setItem(P + String(k), String(v)); return true; },
    deleteProperty: function (t, k) { real.removeItem(P + String(k)); return true; },
    has: function (t, k) { return k === "length" || Object.prototype.hasOwnProperty.call(api, k) || real.getItem(P + String(k)) !== null; },
    ownKeys: function () { return mine(); },
    getOwnPropertyDescriptor: function (t, k) { var v = real.getItem(P + String(k)); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; }
  });
  try { Object.defineProperty(window, "localStorage", { configurable: true, get: function () { return proxy; } }); } catch (e) {}
})();
