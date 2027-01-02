/* Light matrix rain behind the page. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = document.createElement('canvas');
  c.className = 'x-matrix';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  var x = c.getContext('2d');
  var chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&*+=<>:'.split('');
  var fs = 16, cols = 0, drops = [], w = 0, h = 0, dpr = 1;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.ceil(w / fs);
    for (var i = cols; i < n; i++) drops[i] = Math.random() * -h / fs;
    cols = n;
    x.font = fs + 'px monospace';
  }
  size();
  addEventListener('resize', size);
  var last = 0, run = true;
  document.addEventListener('visibilitychange', function () { run = !document.hidden; if (run) requestAnimationFrame(tick); });
  function tick(t) {
    if (!run) return;
    requestAnimationFrame(tick);
    if (t - last < 60) return;
    last = t;
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = 'rgba(0,0,0,0.12)';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    x.font = fs + 'px monospace';
    for (var i = 0; i < cols; i += 2) {
      var y = drops[i] * fs;
      if (y > 0) {
        x.fillStyle = Math.random() < 0.08 ? '#c8ffd4' : '#00ff41';
        x.fillText(chars[(Math.random() * chars.length) | 0], i * fs, y);
      }
      if (y > h && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
  }
  requestAnimationFrame(tick);
})();
