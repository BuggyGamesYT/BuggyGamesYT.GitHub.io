/* Light matrix rain behind the page. */
(function () {
  var calm = window.buggyCalm || (window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false });
  var c = document.createElement('canvas');
  c.className = 'x-matrix';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  var x = c.getContext('2d');
  var chars = Array.from('ｦｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ012345789Z:."=*+-<>¦|');
  var fs = 18, cols = 0, drops = [], w = 0, h = 0, dpr = 1;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.ceil(w / fs);
    for (var i = cols; i < n; i++) drops[i] = Math.random() * -h / fs;
    cols = n;
    x.font = 'bold ' + fs + 'px "MS Gothic", "Noto Sans Mono CJK JP", "Noto Sans JP", "Hiragino Kaku Gothic ProN", monospace';
  }
  size();
  addEventListener('resize', size);
  var last = 0, run = true;
  function sync() { var go = !document.hidden && !calm.matches; if (go && !run) { run = true; requestAnimationFrame(tick); } else if (!go) { run = false; x.clearRect(0, 0, w, h); } }
  document.addEventListener('visibilitychange', sync);
  if (calm.addEventListener) calm.addEventListener('change', sync);
  function tick(t) {
    if (!run) return;
    requestAnimationFrame(tick);
    if (t - last < 60) return;
    last = t;
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = 'rgba(0,0,0,0.12)';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    x.font = 'bold ' + fs + 'px "MS Gothic", "Noto Sans Mono CJK JP", "Noto Sans JP", "Hiragino Kaku Gothic ProN", monospace';
    for (var i = 0; i < cols; i += 2) {
      var y = drops[i] * fs;
      if (y > 0) {
        x.fillStyle = Math.random() < 0.08 ? '#c8ffd4' : '#00ff41';
        x.save(); x.translate(i * fs + fs, y); x.scale(-1, 1); x.fillText(chars[(Math.random() * chars.length) | 0], 0, 0); x.restore();
      }
      if (y > h && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
  }
  run = false; sync();
})();
