/* Hero overlay: floating low-poly rock shards and green code rain over hero.jpg. */
(function () {
  var c = document.querySelector('.hero__fx');
  if (!c || !c.getContext) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { c.style.display = 'none'; return; }
  var x = c.getContext('2d'), W = 0, H = 0, dpr = 1, shards = [], drops = [], fs = 14;
  var glyphs = Array.from('ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789');
  function r(a, b) { return a + Math.random() * (b - a); }
  function shard() {
    var n = 5 + (Math.random() * 3 | 0), s = r(10, 34), pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + r(-.3, .3), d = s * r(.55, 1); pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    var tone = r(150, 215) | 0;
    return { x: r(0, W), y: r(0, H * .85), pts: pts, rot: r(0, 6.28), vr: r(-.25, .25), amp: r(6, 16), sp: r(.5, 1.1), ph: r(0, 6.28),
      dx: r(-4, 4), base: 'rgb(' + (tone - 25) + ',' + tone + ',' + (tone - 10) + ')', lite: 'rgba(230,255,235,.55)', dark: 'rgba(8,30,14,.55)', a: r(.7, .95) };
  }
  function size() {
    var b = c.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = b.width; H = b.height;
    c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    shards = []; var n = Math.round(Math.max(8, Math.min(18, W / 40)));
    for (var i = 0; i < n; i++) shards.push(shard());
    drops = []; var cols = Math.floor(W / fs);
    for (var j = 0; j < cols; j += 3) drops.push({ x: j * fs + r(0, fs), y: r(-H, H), v: r(60, 140), len: 6 + (Math.random() * 10 | 0), ch: [] });
  }
  function drawShard(s, t) {
    var y = s.y + Math.sin(t * s.sp + s.ph) * s.amp, xx = s.x + Math.sin(t * .3 + s.ph) * s.dx, a = s.rot + t * s.vr;
    x.save(); x.translate(xx, y); x.rotate(a); x.globalAlpha = s.a;
    var p = s.pts;
    x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); x.closePath();
    x.fillStyle = s.base; x.fill();
    // Facets: each edge to the centre, alternating light and dark, for the low-poly look.
    for (var k = 0; k < p.length; k++) {
      var q = p[(k + 1) % p.length];
      x.beginPath(); x.moveTo(0, 0); x.lineTo(p[k][0], p[k][1]); x.lineTo(q[0], q[1]); x.closePath();
      x.fillStyle = k % 2 ? s.dark : (k % 3 ? 'rgba(0,255,102,.10)' : s.lite); x.fill();
    }
    x.strokeStyle = 'rgba(0,255,102,.35)'; x.lineWidth = 1; x.stroke();
    x.restore();
  }
  var last = 0, prev = 0, on = true;
  function frame(now) {
    if (!on) return;
    requestAnimationFrame(frame);
    if (now - last < 33) return;
    var dt = Math.min(.1, (now - (prev || now)) / 1000); prev = now; last = now;
    var t = now / 1000;
    x.clearRect(0, 0, W, H);
    x.font = 'bold ' + fs + 'px "MS Gothic","Noto Sans Mono CJK JP","Noto Sans JP",monospace';
    x.textBaseline = 'top';
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i]; d.y += d.v * dt;
      if (d.y - d.len * fs > H) { d.y = r(-60, 0); d.v = r(60, 140); }
      for (var k = 0; k < d.len; k++) {
        if (!d.ch[k] || Math.random() < .04) d.ch[k] = glyphs[Math.random() * glyphs.length | 0];
        var gy = d.y - k * fs; if (gy < -fs || gy > H) continue;
        x.globalAlpha = k === 0 ? .95 : .7 * (1 - k / d.len);
        x.fillStyle = k === 0 ? '#ccffdd' : '#00ff66';
        x.fillText(d.ch[k], d.x, gy);
      }
    }
    x.globalAlpha = 1;
    for (var j = 0; j < shards.length; j++) drawShard(shards[j], t);
  }
  size();
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(size, 200); });
  function setOn(v) { if (v && !on) { on = true; prev = 0; requestAnimationFrame(frame); } else if (!v) on = false; }
  document.addEventListener('visibilitychange', function () { setOn(!document.hidden); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { setOn(e[0].isIntersecting && !document.hidden); }).observe(c);
  requestAnimationFrame(frame);
})();
