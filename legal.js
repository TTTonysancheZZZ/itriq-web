// Legal pages: the index is a cue list. The section you're reading is the running cue (▶, with its progress bar),
// the ones you've read are dimmed, and the header counts "CUE n / N".
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll(".cuelist li a"));
  if (!links.length) return;
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  var count = document.querySelector(".cl-count");
  function update() {
    var mid = window.innerHeight * 0.35, cur = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= mid) cur = i; });
    links.forEach(function (a, i) {
      a.classList.toggle("on", i === cur);
      a.classList.toggle("done", i < cur);
      if (i === cur && secs[i]) {
        var r = secs[i].getBoundingClientRect();
        var p = Math.max(0, Math.min(1, (mid - r.top) / Math.max(1, r.height)));
        a.style.setProperty("--p", (p * 100).toFixed(1) + "%");
      }
    });
    if (count) count.textContent = "CUE " + (cur + 1) + " / " + links.length;
  }
  window.addEventListener("scroll", function () { requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
