// ITRIQ web: languages, the mark (draws itself, 3D parallax, PLAY fires the arrow), scroll reveals, card lights.
document.documentElement.classList.add("js");
(function () {
  // ── Spanish / English: every text carries both (data-es, data-en); the visitor's choice is remembered.
  var key = "itriq.lang", saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  var asked = /[?&]lang=(es|en)\b/.exec(location.search); // ?lang=en / ?lang=es: a link straight to one language
  var lang = (asked && asked[1]) || saved || ((navigator.language || "es").toLowerCase().indexOf("es") === 0 ? "es" : "en");
  var button = document.querySelector(".lang");
  function apply(l) {
    lang = l;
    document.documentElement.lang = l;
    document.querySelectorAll("[data-es]").forEach(function (el) {
      var t = el.getAttribute("data-" + l);
      if (t !== null) el.textContent = t;
    });
    if (button) button.textContent = l === "es" ? "EN" : "ES";
    var h = document.documentElement, own = h.getAttribute("data-title-" + l);
    document.title = own || (l === "es" ? "ITRIQ — Professional Show Control para Mac y Windows" : "ITRIQ — Professional Show Control for Mac and Windows");
    shots(l);
  }
  // ── Screenshots in the visitor's language: src is the Spanish picture, data-src-en the English one (same name + "-en").
  // The Spanish src/alt are kept in data-src-es / data-alt-es so the switch goes both ways.
  function shots(l) {
    document.querySelectorAll("img[data-src-en]").forEach(function (im) {
      if (!im.hasAttribute("data-src-es")) im.setAttribute("data-src-es", im.getAttribute("src"));
      var want = (l === "en" && !im.hasAttribute("data-en-missing")) ? im.getAttribute("data-src-en") : im.getAttribute("data-src-es");
      if (im.getAttribute("src") !== want) im.setAttribute("src", want);
    });
    document.querySelectorAll("img[data-alt-en]").forEach(function (im) {
      if (!im.hasAttribute("data-alt-es")) im.setAttribute("data-alt-es", im.getAttribute("alt") || "");
      im.setAttribute("alt", im.getAttribute("data-alt-" + (l === "en" ? "en" : "es")));
    });
  }
  // A picture that does not load: the English one falls back to the Spanish one; if that is missing too
  // (a screenshot not captured yet), its figure is hidden. No inline handlers: one listener, in the capture phase.
  function broken(im) {
    if (!im || im.tagName !== "IMG" || !im.hasAttribute("data-src-en")) return;
    var es = im.getAttribute("data-src-es") || im.getAttribute("src"), cur = im.getAttribute("src");
    if (cur === im.getAttribute("data-src-en") && cur !== es) {
      im.setAttribute("data-en-missing", "");
      im.setAttribute("src", es);
      return;
    }
    var box = im.closest("figure") || im;
    box.classList.add("img-missing");
  }
  document.addEventListener("error", function (e) { broken(e.target); }, true);
  // Pictures that already failed before this script ran (lazy ones near the top error early): checked once now and
  // again when the page has loaded.
  function sweepBroken() {
    document.querySelectorAll("img[data-src-en]").forEach(function (im) { if (im.complete && im.naturalWidth === 0 && im.getAttribute("src")) broken(im); });
  }
  sweepBroken();
  window.addEventListener("load", sweepBroken);
  document.addEventListener("load", function (e) {
    var im = e.target;
    if (im && im.tagName === "IMG" && im.hasAttribute("data-src-en")) (im.closest("figure") || im).classList.remove("img-missing");
  }, true);
  document.querySelectorAll("img[data-src-en]").forEach(function (im) {
    if (im.getAttribute("loading") !== "lazy" && im.complete && im.naturalWidth === 0) broken(im);
  });
  // ── Download: the visitor's own system gets the main card (first, filled, «para tu Mac / tu PC»); the other stays
  // fully available. Phones, tablets and unknown systems: both cards equal, plus a note that ITRIQ is for computers.
  (function () {
    var box = document.querySelector(".dl-cards");
    if (!box) return;
    var uad = navigator.userAgentData, ua = navigator.userAgent || "";
    var plat = ((uad && uad.platform) || navigator.platform || "") + " " + ua;
    var mobile = (uad && uad.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    var os = mobile ? "" : (/Mac/i.test(plat) ? "mac" : (/Win/i.test(plat) ? "win" : ""));
    var mine = os && box.querySelector('.dl-card[data-os="' + os + '"]');
    if (!mine) {
      box.classList.add("equal");
      var note = document.querySelector(".dl-note");
      if (note) note.hidden = false;
      return;
    }
    mine.classList.add("is-mine");
    box.insertBefore(mine, box.firstChild);
    var btn = mine.querySelector(".dl-btn");
    if (btn) { btn.classList.remove("ghost"); btn.classList.add("primary"); }
    var label = mine.querySelector(".dl-btn span");
    if (label) ["es", "en"].forEach(function (l) { label.setAttribute("data-" + l, label.getAttribute("data-mine-" + l)); });
  })();
  if (button) button.addEventListener("click", function () {
    apply(lang === "es" ? "en" : "es");
    // Only remembered when the visitor allowed "preferencias" in the cookie desk.
    try { if (window.iTRIQPrefsAllowed && window.iTRIQPrefsAllowed()) localStorage.setItem(key, lang); } catch (e) {}
  });
  apply(lang);
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hero = document.querySelector(".hero");
  var stage = document.getElementById("logo");
  var mark = stage && stage.querySelector(".mark");
  var tris = stage ? [stage.querySelector(".t1"), stage.querySelector(".t2"), stage.querySelector(".t3")] : [];

  // ── The mark: ready once it has drawn itself and the arrow has come in.
  if (stage) setTimeout(function () { stage.classList.add("ready"); }, still ? 0 : 2900);

  // ── 3D parallax: the mark tilts towards the pointer, each triangle at its own depth; a light follows it.
  var target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, raf = null;
  function loop() {
    cur.x += (target.x - cur.x) * 0.08; cur.y += (target.y - cur.y) * 0.08;
    if (mark) mark.style.transform = "rotateY(" + (cur.x * 22).toFixed(2) + "deg) rotateX(" + (-cur.y * 22).toFixed(2) + "deg)";
    tris.forEach(function (t, i) {
      if (!t || stage.classList.contains("play")) return;
      var d = (i + 1) * 3.2;
      t.style.transform = "translate(" + (cur.x * d).toFixed(2) + "px," + (cur.y * d).toFixed(2) + "px)";
    });
    if (Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001) raf = requestAnimationFrame(loop); else raf = null;
  }
  function aim(clientX, clientY) {
    if (!hero || still) return;
    var r = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", (clientX - r.left) + "px");
    hero.style.setProperty("--my", (clientY - r.top) + "px");
    if (!stage) return;
    var s = stage.getBoundingClientRect();
    target.x = Math.max(-1, Math.min(1, (clientX - (s.left + s.width / 2)) / (r.width / 2)));
    target.y = Math.max(-1, Math.min(1, (clientY - (s.top + s.height / 2)) / (r.height / 2)));
    if (!raf) raf = requestAnimationFrame(loop);
  }
  if (hero) {
    hero.addEventListener("pointermove", function (e) { aim(e.clientX, e.clientY); hero.classList.add("lit"); });
    hero.addEventListener("pointerleave", function () { hero.classList.remove("lit"); target.x = 0; target.y = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }

  // ── Intro: only the mark. The first PLAY (or any attempt to scroll) unfolds the site.
  var root = document.documentElement;
  function unfold() {
    if (!root.classList.contains("intro")) return false;
    setTimeout(function () {
      root.classList.remove("intro");
      root.classList.add("unfold");
      window.dispatchEvent(new Event("resize")); // the particles glide to the mark's new place
      onScroll();
    }, 380); // the site appears through the haze
    return true;
  }
  if (root.classList.contains("intro")) {
    var nudge = function (e) {
      if (!root.classList.contains("intro")) return;
      if (e.type === "keydown" && ["ArrowDown", "PageDown", "End", " "].indexOf(e.key) < 0) return;
      if (e.type === "keydown" && e.key === " " && document.activeElement === stage) return;
      play();
    };
    window.addEventListener("wheel", nudge, { passive: true });
    window.addEventListener("touchmove", nudge, { passive: true });
    window.addEventListener("keydown", nudge);
  }

  // ── PLAY: the arrow fires across the screen, the triangles burst, a shockwave; then the show starts (scroll).
  var busy = false;
  function play() {
    if (!stage || busy) return;
    busy = true;
    var s = stage.getBoundingClientRect(), h = hero.getBoundingClientRect();
    hero.style.setProperty("--beam-y", (s.top - h.top + s.height * 0.5) + "px");
    hero.style.setProperty("--beam-x", (s.left - h.left + s.width * 0.45) + "px");
    document.body.style.setProperty("--fx", (s.left + s.width / 2) + "px");
    document.body.style.setProperty("--fy", (s.top + s.height / 2) + "px");
    tris.forEach(function (t) { if (t) t.style.transform = ""; });
    stage.classList.remove("redraw");
    void stage.offsetWidth;
    stage.classList.add("play");
    if (window.iTRIQBurst) window.iTRIQBurst();
    hero.classList.remove("fired"); document.body.classList.remove("fired");
    void hero.offsetWidth;
    hero.classList.add("fired"); document.body.classList.add("fired");
    if (navigator.vibrate) navigator.vibrate(12);
    unfold(); // later presses just play with the mark (triangle ↔ full logo); no scrolling
    setTimeout(function () {
      stage.classList.remove("play");
      stage.classList.add("redraw");
      setTimeout(function () { stage.classList.remove("redraw"); busy = false; }, 1450);
    }, 1050);
  }
  if (stage) {
    stage.addEventListener("click", play);
    stage.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(); } });
  }

  // ── Scroll: the app screenshot straightens up as it arrives; sections fade in.
  var frame = document.querySelector(".shot .frame");
  function onScroll() {
    if (!frame || still) return;
    var r = frame.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.85)));
    var e = 1 - Math.pow(1 - p, 3);
    frame.style.transform = "perspective(1600px) rotateX(" + ((1 - e) * 24).toFixed(2) + "deg) scale(" + (0.9 + 0.1 * e).toFixed(3) + ")";
    frame.style.opacity = (0.35 + 0.65 * e).toFixed(3);
  }
  window.addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();

  if (!still && "IntersectionObserver" in window) {
    var sel = ".section h2, .section-lead, .section .eyebrow, .unit, .wb-col, .ticks li, .desks figure, .tools li, .projector, .speaker, .flow-svg, .download .btn, .reqs, .contact .btn, .name-strip .eyebrow, .why-grid li, .works, .steps li, .dl-card, .qa, .split2-media figure, .ticks2 li";
    var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest(".hero"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el, i) {
      el.classList.add("reveal");
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sib, 6) * 70 + "ms";
      io.observe(el);
    });
  }

  // ── Cards: a light follows the pointer.
  document.querySelectorAll(".card, .part, .desks figure").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty("--x", (e.clientX - r.left) + "px");
      c.style.setProperty("--y", (e.clientY - r.top) + "px");
    });
  });
})();
