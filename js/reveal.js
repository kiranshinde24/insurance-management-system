// Fade-and-rise as content scrolls into view, plus a thin progress bar. Skipped if the visitor prefers less motion.
(function () {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var seen = new IntersectionObserver(function (entries) {
    entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
      var el = e.target;
      seen.unobserve(el);
      setTimeout(function () {
        el.classList.add("in");
        // remove both classes afterwards so hover and sticky styles behave normally
        setTimeout(function () { el.classList.remove("rv", "in"); }, 700);
      }, i * 90);
    });
  }, { threshold: 0.08 });
  document.querySelectorAll("main h1, main h2, .hero p, .acts, .facts, .shot, .arch, .land, .why li, .cards > *, .calc, .steps li, main > section details:not(.more), .cta, .card:not(.cards > *), .form-card, .journey li, .auth > *, .pagehead .note, .foot > div")
    .forEach(function (el) { el.classList.add("rv"); seen.observe(el); });

  var bar = document.createElement("div");
  bar.className = "progress";
  document.body.appendChild(bar);
  function move() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
  }
  addEventListener("scroll", move, { passive: true });
  move();
})();
