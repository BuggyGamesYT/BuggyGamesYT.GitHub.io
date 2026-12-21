/* Pause the moving rings and outlines while they're off screen or the tab is hidden. */
(function () {
  if (!("IntersectionObserver" in window)) return;
  var els = document.querySelectorAll(".x-rgb, .x-rainbow, .x-outline, .stat__fig, .nav");
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("x-off", !e.isIntersecting); }); });
  els.forEach(function (el) { io.observe(el); });
  document.addEventListener("visibilitychange", function () { document.documentElement.classList.toggle("x-hidden", document.hidden); });
})();
