/* Shared gallery (memes + photos). The page sets <main data-coll="memes|photos">. Data: <coll>.json { sections, items }. */
(function () {
  var root = document.querySelector("[data-coll]");
  if (!root) return;
  var coll = root.getAttribute("data-coll");
  var $ = function (id) { return document.getElementById(id); };
  var grid = $("glGrid"), chips = $("glChips"), count = $("glCount"), search = $("glSearch");
  var data = { sections: [], items: [] }, active = "", visible = [], cur = -1;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); }
  // Caption text with http(s)/www links turned into real links (built as DOM nodes, never as HTML).
  function linkify(box, text) {
    box.textContent = "";
    var re = /\b(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+)/gi, last = 0, m;
    while ((m = re.exec(text))) {
      var url = m[0].replace(/[.,!?;:)\]'"]+$/, "");
      box.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = document.createElement("a"); a.href = /^www\./i.test(url) ? "https://" + url : url; a.textContent = url;
      a.target = "_blank"; a.rel = "noopener noreferrer ugc"; a.className = "gl-link";
      box.appendChild(a); last = m.index + url.length; re.lastIndex = last;
    }
    box.appendChild(document.createTextNode(text.slice(last)));
  }
  function dur(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  function tile(m) {
    var a = el("a", "gl-tile"); a.href = m.src; a.setAttribute("data-id", m.id);
    a.setAttribute("aria-label", (m.type === "video" ? "Video: " : "") + m.title);
    var img = el("img"); img.src = m.poster || m.src; img.alt = m.title; img.loading = "lazy"; img.decoding = "async";
    if (m.w && m.h) { img.width = m.w; img.height = m.h; }
    a.appendChild(img);
    if (m.type === "video") a.appendChild(el("span", "gl-badge", "▶ " + (m.duration ? dur(m.duration) : "")));
    a.addEventListener("click", function (e) { e.preventDefault(); openAt(visible.indexOf(m)); });
    return a;
  }

  function render() {
    var q = norm(search.value).trim(), secs = data.sections;
    var match = data.items.filter(function (m) {
      if (active && m.section !== active) return false;
      return !q || norm(m.title + " " + (m.caption || "")).indexOf(q) >= 0;
    });
    grid.textContent = ""; visible = [];
    if (!data.items.length) { grid.appendChild(el("p", "gl-empty", "Nothing here yet. Check back soon.")); count.textContent = ""; return; }
    if (!match.length) { grid.appendChild(el("p", "gl-empty", "Nothing matches.")); count.textContent = "0 results"; return; }
    var groups = [];
    if (!active && secs.length) {
      secs.forEach(function (s) { groups.push({ name: s.name, items: match.filter(function (m) { return m.section === s.id; }) }); });
      groups.push({ name: "More", items: match.filter(function (m) { return !m.section || !secs.some(function (s) { return s.id === m.section; }); }) });
    } else groups.push({ name: null, items: match });
    groups.forEach(function (g) {
      if (!g.items.length) return;
      var g2 = el("div", "gl-grid");
      g.items.forEach(function (m) { visible.push(m); g2.appendChild(tile(m)); });
      if (g.name) { var sec = el("section", "gl-sec"); sec.appendChild(el("h2", null, g.name)); sec.appendChild(g2); grid.appendChild(sec); }
      else grid.appendChild(g2);
    });
    count.textContent = match.length + (match.length === 1 ? " item" : " items");
  }

  function renderChips() {
    chips.textContent = "";
    if (!data.sections.length) { chips.hidden = true; return; }
    chips.hidden = false;
    [{ id: "", name: "All" }].concat(data.sections).forEach(function (s) {
      var b = el("button", "gl-chip", s.name); b.type = "button"; b.setAttribute("aria-pressed", String(active === s.id));
      b.onclick = function () { active = s.id; renderChips(); render(); };
      chips.appendChild(b);
    });
  }

  // ----- lightbox -----
  var lb = $("glLb"), stage = $("glStage");
  function show() {
    var m = visible[cur]; if (!m) return;
    stage.querySelectorAll("img,video").forEach(function (n) { if (n.pause) n.pause(); n.remove(); });
    var node;
    if (m.type === "video") {
      node = el("video"); node.controls = true; node.playsInline = true; node.autoplay = true; node.preload = "metadata";
      if (m.poster) node.poster = m.poster; node.src = m.src;
    } else { node = el("img"); node.src = m.src; node.alt = m.title; }
    stage.insertBefore(node, stage.firstChild);
    $("glLbTitle").textContent = m.title;
    var when = "";
    try { if (m.created) when = "Added " + new Date(m.created).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); } catch (e) {}
    $("glLbDate").textContent = when; $("glLbDate").hidden = !when; linkify($("glLbCap"), m.caption || ""); $("glLbCap").hidden = !m.caption;
    $("glLbPos").textContent = (cur + 1) + " / " + visible.length;
    if (location.hash !== "#" + m.id) history.replaceState(null, "", "#" + m.id);
  }
  function openAt(i) { if (i < 0) return; cur = i; lb.hidden = false; document.body.style.overflow = "hidden"; show(); $("glClose").focus(); }
  function close() {
    lb.hidden = true; document.body.style.overflow = "";
    stage.querySelectorAll("video").forEach(function (v) { v.pause(); });
    history.replaceState(null, "", location.pathname + location.search);
  }
  function step(d) { if (!visible.length) return; cur = (cur + d + visible.length) % visible.length; show(); }
  $("glClose").onclick = close; $("glPrev").onclick = function () { step(-1); }; $("glNext").onclick = function () { step(1); };
  $("glShare").onclick = function () {
    var m = visible[cur], url = location.origin + location.pathname + "#" + m.id;
    if (navigator.share) navigator.share({ title: m.title, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { $("glShare").textContent = "Copied"; setTimeout(function () { $("glShare").textContent = "Share"; }, 1500); });
  };
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") step(-1); else if (e.key === "ArrowRight") step(1);
  });
  stage.addEventListener("click", function (e) { if (e.target === stage) close(); });
  var sx = null, sy = 0;
  stage.addEventListener("touchstart", function (e) { if (e.target.tagName === "VIDEO" && e.touches[0].clientY > stage.getBoundingClientRect().bottom - 60) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (sx == null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
  });

  search.addEventListener("input", render);
  fetch(coll + ".json?v=" + Date.now()).then(function (r) { return r.json(); }).then(function (d) {
    if (Array.isArray(d)) d = { items: d };
    data = { sections: d.sections || [], items: d.items || [] };
    renderChips(); render();
    var id = decodeURIComponent(location.hash.slice(1));
    if (id) { var i = visible.findIndex(function (m) { return m.id === id; }); if (i >= 0) openAt(i); }
  }).catch(function () { if (!grid.querySelector(".gl-tile")) grid.textContent = "Couldn't load right now."; });
})();
