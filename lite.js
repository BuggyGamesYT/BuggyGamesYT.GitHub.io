/* Lite mode: turns off the moving effects (rain, glitches, glowing rings) for older or slower phones.
   Saved per device; switched on by itself on weak devices until the visitor picks. */
(function () {
  var root = document.documentElement, KEY = 'buggy-lite', subs = [];
  var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function weak() {
    var n = navigator, c = n.connection;
    return (n.deviceMemory && n.deviceMemory <= 2) || (n.hardwareConcurrency && n.hardwareConcurrency <= 2) || (c && c.saveData);
  }
  var s = saved(), lite = s === '1' || (s === null && !!weak());
  root.classList.toggle('lite', lite);
  function fire() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }
  if (rm.addEventListener) rm.addEventListener('change', fire); else if (rm.addListener) rm.addListener(fire);
  // Works like a reduced-motion media query, so the effect scripts can treat both the same way.
  window.buggyCalm = {
    get matches() { return lite || rm.matches; },
    addEventListener: function (t, f) { subs.push(f); },
    addListener: function (f) { subs.push(f); }
  };
  window.buggyLite = {
    get on() { return lite; },
    set: function (v) {
      lite = !!v; root.classList.toggle('lite', lite);
      try { localStorage.setItem(KEY, lite ? '1' : '0'); } catch (e) {}
      fire();
    }
  };
})();
