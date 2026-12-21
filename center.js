/* Pause the moving rings and outlines while they're off screen or the tab is hidden. */
(function () {
  if (!("IntersectionObserver" in window)) return;
  var els = document.querySelectorAll(".x-rgb, .x-rainbow, .x-outline, .stat__fig, .nav");
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("x-off", !e.isIntersecting); }); });
  els.forEach(function (el) { io.observe(el); });
  document.addEventListener("visibilitychange", function () { document.documentElement.classList.toggle("x-hidden", document.hidden); });
})();

/* Line the phone Menu diamonds up under the centers of the Menu and Theme buttons.
   Runs after load: hark.js builds the top bar on DOMContentLoaded. */
window.addEventListener("load", function () {
  var seg = document.querySelector(".nav .seg"), m = document.querySelector(".menu-btn"), t = document.querySelector(".theme-btn");
  if (!seg || !m || !t) return;
  function place() {
    var links = seg.querySelectorAll("a"); if (!links.length) return;
    var a = links[0].getBoundingClientRect(); if (!a.width) return;
    var bl = parseFloat(getComputedStyle(links[0]).borderLeftWidth) || 0;
    var mr = m.getBoundingClientRect(), tr = t.getBoundingClientRect();
    seg.style.setProperty("--dl", (mr.left + mr.width / 2 - a.left - bl) + "px");
    seg.style.setProperty("--dr", (tr.left + tr.width / 2 - a.left - bl) + "px");
  }
  function later() { requestAnimationFrame(place); setTimeout(place, 120); setTimeout(place, 350); }
  m.addEventListener("click", later);
  var hdr = document.querySelector("header.nav");
  if (hdr && window.MutationObserver) new MutationObserver(later).observe(hdr, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { requestAnimationFrame(place); });
  place();
});
