// Content below the fold eases in as you reach it. Skipped if the visitor prefers less motion.
(function () {
  if (!("IntersectionObserver" in window) || !Element.prototype.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ease = "cubic-bezier(.22,.8,.24,1)";
  function rise(el, delay, distance) {
    el.animate([{ opacity: 0, translate: "0 " + distance + "px" }, { opacity: 1, translate: "0 0" }],
      { duration: 800, delay: delay, easing: ease, fill: "backwards" });
  }

  // a single gentle entrance for the top of the page
  document.querySelectorAll(".hero .w > *, .pagehead .w > *, .auth > *").forEach(function (el, i) { rise(el, i * 120, 16); });

  var watch = new IntersectionObserver(function (entries) {
    entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
      watch.unobserve(e.target);
      e.target.style.opacity = "";
      rise(e.target, i * 110, 28);
    });
  }, { rootMargin: "0px 0px -60px 0px" });

  document.querySelectorAll("main h2, .why li, .land, .cards > *, .calc, ol.steps li, main > section details, .cta, .page .card, .page .form-card, .foot > div")
    .forEach(function (el) {
      if (el.closest(".hero, .pagehead, .auth, dialog") || el.getBoundingClientRect().top < innerHeight) return;
      el.style.opacity = "0";
      watch.observe(el);
    });
})();
