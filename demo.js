// Pruébalo: a little iTRIQ — a cue list and a stage. PLAY (or the space bar) fires the cue in standby.
// Plus the page as a show: a playhead and a timecode that run with the scroll, each section a cue.
(function () {
  var es = function () { return document.documentElement.lang !== "en"; };
  var stage = document.querySelector(".demo-stage"), list = document.querySelector(".demo-list");
  var playBtn = document.querySelector(".demo-play"), reset = document.querySelector(".demo-reset");
  if (stage && list) {
    var cues = [
      { es: "Ambiente de sala", en: "House ambience", len: 1.6, go: function () { stage.style.setProperty("--light", "255,190,110"); stage.style.setProperty("--lvl", ".55"); } },
      { es: "Se abre el telón", en: "Curtain up", len: 2.2, go: function () { stage.classList.add("open"); } },
      { es: "Rótulo: iTRIQ", en: "Title: iTRIQ", len: 1.4, go: function () { stage.classList.add("has-title"); stage.style.setProperty("--lvl", "1"); stage.style.setProperty("--light", "255,255,255"); } },
      { es: "Vídeo en pantalla", en: "Video on screen", len: 1.6, go: function () { stage.classList.add("has-video"); } },
      { es: "Luces a verde", en: "Lights to green", len: 1.8, go: function () { stage.style.setProperty("--light", "0,235,163"); stage.classList.add("sweep"); } },
      { es: "¡Aplauso!", en: "Applause!", len: 2.4, go: function () { confetti(); } },
      { es: "Fundido a negro", en: "Fade to black", len: 2.5, go: function () { stage.classList.add("black"); } }
    ];
    var next = 0;
    function render() {
      list.innerHTML = "";
      cues.forEach(function (c, i) {
        var li = document.createElement("li");
        li.className = "cue" + (i === next ? " standby" : "") + (i < next ? " done" : "");
        li.innerHTML = "<b>" + (i + 1) + "</b><span>" + (es() ? c.es : c.en) + "</span><i class='bar'></i>";
        li.addEventListener("click", function () { next = i; render(); });
        list.appendChild(li);
      });
      if (playBtn) playBtn.disabled = next >= cues.length;
    }
    function fire() {
      if (next >= cues.length) return;
      var i = next, c = cues[i], li = list.children[i];
      c.go();
      next++;
      render();
      li = list.children[i];
      li.classList.remove("done"); li.classList.add("running");
      var bar = li.querySelector(".bar");
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: c.len * 1000, easing: "linear", fill: "forwards" })
        .onfinish = function () { li.classList.remove("running"); li.classList.add("done"); };
      if (playBtn) { playBtn.classList.add("hit"); setTimeout(function () { playBtn.classList.remove("hit"); }, 140); }
    }
    function restart() {
      next = 0;
      stage.className = "demo-stage";
      stage.style.removeProperty("--light"); stage.style.setProperty("--lvl", "0");
      render();
    }
    if (playBtn) playBtn.addEventListener("click", fire);
    if (reset) reset.addEventListener("click", restart);
    document.addEventListener("keydown", function (e) {
      if (e.code !== "Space" || /input|textarea|select/i.test((e.target.tagName || ""))) return;
      var r = stage.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;   // only while the stage is on screen
      e.preventDefault();
      fire();
    });
    document.querySelector(".lang") && document.querySelector(".lang").addEventListener("click", function () { setTimeout(render, 0); });
    render();

    // Confetti for the applause.
    var cv = stage.querySelector(".confetti"), cx = cv.getContext("2d");
    function confetti() {
      var r = stage.getBoundingClientRect(), D = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = r.width * D; cv.height = r.height * D; cx.setTransform(D, 0, 0, D, 0, 0);
      var bits = [], colors = ["#00EBA3", "#ffffff", "#7dffd6", "#2f7bff", "#ffd36e"];
      for (var i = 0; i < 160; i++) bits.push({ x: r.width * (0.2 + Math.random() * 0.6), y: r.height * 0.55, vx: (Math.random() - .5) * 9, vy: -6 - Math.random() * 9,
        s: 3 + Math.random() * 4, a: Math.random() * 6.3, va: (Math.random() - .5) * .4, c: colors[i % colors.length] });
      var t0 = performance.now();
      (function step(now) {
        var t = (now - t0) / 1000;
        cx.clearRect(0, 0, r.width, r.height);
        bits.forEach(function (b) {
          b.vy += 0.28; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.a += b.va;
          cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.globalAlpha = Math.max(0, 1 - t / 3);
          cx.fillStyle = b.c; cx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); cx.restore();
        });
        if (t < 3) requestAnimationFrame(step); else cx.clearRect(0, 0, r.width, r.height);
      })(t0);
    }
  }

  // ── The page is a show: playhead + timecode (45 min at 25 fps over the whole page), the section in view = the cue.
  var hud = document.querySelector(".tc-hud"), tc = hud && hud.querySelector(".tc"), cueEl = hud && hud.querySelector(".tc-cue");
  var head = document.querySelector(".playhead");
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-cue]"));
  var stopT;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function onScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, window.scrollY / max));
    if (head) head.style.setProperty("--p", p.toFixed(4));
    if (!hud) return;
    var frames = Math.round(p * 45 * 60 * 25);
    var f = frames % 25, s = Math.floor(frames / 25) % 60, m = Math.floor(frames / 1500) % 60, h = Math.floor(frames / 90000);
    tc.textContent = pad(h) + ":" + pad(m) + ":" + pad(s) + ":" + pad(f);
    var mid = window.innerHeight * 0.45, idx = 0;
    sections.forEach(function (sec, i) { if (sec.getBoundingClientRect().top < mid) idx = i; });
    var name = sections[idx] ? sections[idx].getAttribute("data-cue") : "";
    var en = { "Inicio": "Start", "El nombre": "The name", "Funciones": "Features", "Timeline": "Timeline", "Presentaciones": "Presentations", "Mesas": "Desks", "Pruébalo": "Try it", "Descargar": "Download" };
    cueEl.textContent = "CUE " + (idx + 1) + " · " + (es() ? name : (en[name] || name));
    hud.classList.toggle("on", window.scrollY > 120);
    hud.classList.add("rolling");
    clearTimeout(stopT); stopT = setTimeout(function () { hud.classList.remove("rolling"); }, 220);
  }
  window.addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();
})();
