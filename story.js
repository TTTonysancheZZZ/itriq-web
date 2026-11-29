// iTRIQ web, the scroll story: the pinned screen switches mode as you read, each mode plays a tiny example;
// the "how it works" diagram draws its wires with the scroll; soft flares drift (parallax); the speaker demo runs.
(function () {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var es = function () { return document.documentElement.lang !== "en"; };
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }

  // ── Modes: the step in the middle of the screen picks the mini UI.
  var muis = {}, current = "lista";
  document.querySelectorAll(".mui").forEach(function (m) { muis[m.getAttribute("data-mode")] = m; });
  var nameEl = document.querySelector("[data-mode-name]");
  var namesEN = { "Lista": "List", "Botonera": "Button board", "Timeline": "Timeline", "Cabina": "Booth", "Presentación": "Presentation", "Vídeo": "Video" };
  var steps = Array.prototype.slice.call(document.querySelectorAll(".mode-step"));
  function setMode(step) {
    var m = step.getAttribute("data-mode");
    steps.forEach(function (s) { s.classList.toggle("on", s === step); });
    if (m === current && muis[m].classList.contains("on")) return;
    current = m;
    Object.keys(muis).forEach(function (k) { muis[k].classList.toggle("on", k === m); });
    var n = step.getAttribute("data-name");
    if (nameEl) nameEl.textContent = es() ? n : (namesEN[n] || n);
  }
  if (steps.length && "IntersectionObserver" in window) {
    var mio = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) setMode(e.target); }); },
      { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(function (s) { mio.observe(s); });
    setMode(steps[0]);
  }
  var device = document.querySelector(".device");

  // Tiny examples, one tick every 1.6 s for whichever mode is showing.
  var tick = 0;
  var rows = document.querySelectorAll(".m-row"), pads = document.querySelectorAll(".m-pads i"), cols = document.querySelectorAll(".m-col");
  var thumbs = document.querySelectorAll(".m-thumbs i"), slideIn = document.querySelector(".m-slide-in");
  var slides = [["El futuro del directo", "The future of live"], ["Menos cables, más show", "Fewer cables, more show"], ["Un PLAY para todo", "One PLAY for everything"], ["El ponente, en el centro", "The speaker at the centre"], ["¡Gracias!", "Thank you!"]];
  var pvPic = document.querySelector(".m-mon.pv .m-pic"), pgPic = document.querySelector(".m-mon.pg .m-pic");
  var cut = document.querySelector(".m-sw .cut"), auto = document.querySelector(".m-sw .auto"), fader = document.querySelector(".m-fader");
  function flash(el, cls, ms) { if (!el) return; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 300); }
  function step() {
    if (!visible(device)) return;
    tick++;
    if (current === "lista" && rows.length) {
      var sb = tick % rows.length;
      rows.forEach(function (r, i) { r.classList.toggle("sb", i === sb); r.classList.remove("run"); });
      var prev = rows[(sb - 1 + rows.length) % rows.length]; void prev.offsetWidth; prev.classList.add("run");
    } else if (current === "botonera" && pads.length) {
      flash(pads[Math.floor(Math.random() * pads.length)], "hit", 420);
      setTimeout(function () { flash(pads[Math.floor(Math.random() * pads.length)], "hit", 420); }, 700);
    } else if (current === "cabina" && cols.length) {
      cols.forEach(function (c, i) { c.classList.toggle("live", i === tick % cols.length); });
    } else if (current === "presentacion" && slideIn) {
      var n = tick % slides.length;
      slideIn.style.opacity = 0;
      setTimeout(function () { slideIn.textContent = slides[n][es() ? 0 : 1]; slideIn.style.opacity = 1; }, 300);
      thumbs.forEach(function (t, i) { t.classList.toggle("on", i === n); });
    } else if (current === "video" && pvPic && pgPic) {
      var useAuto = tick % 2 === 0;
      flash(useAuto ? auto : cut, "hit", 500);
      function swap() { var a = pvPic.className, b = pgPic.className; pvPic.className = b; pgPic.className = a; }
      if (useAuto && fader) { fader.classList.toggle("go"); pgPic.style.transition = "opacity .9s"; pgPic.style.opacity = 0; setTimeout(function () { swap(); pgPic.style.opacity = 1; }, 900); }
      else swap();
    }
  }
  if (slideIn) slideIn.textContent = slides[0][0];
  if (!still) setInterval(step, 1600);

  // ── Flow diagram: the wires draw in with the scroll, then the nodes pop and the pulses run.
  var svg = document.querySelector(".flow-svg");
  if (svg) svg.querySelectorAll(".wires path").forEach(function (p) { p.setAttribute("pathLength", "1"); });
  // ── Flares: drift at different depths.
  var flares = document.querySelector(".flares"), fl = flares ? flares.querySelectorAll("i") : [];
  if (flares && !still) flares.classList.add("on");
  function onScroll() {
    var y = window.scrollY, vh = window.innerHeight;
    if (svg) {
      var r = svg.getBoundingClientRect();
      var p = still ? 1 : Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.7)));
      svg.style.setProperty("--draw", (1 - p).toFixed(3));
      svg.style.setProperty("--node", p > 0.85 ? 1 : 0);
      svg.style.setProperty("--pulse", p > 0.95 ? 1 : 0);
    }
    for (var i = 0; i < fl.length; i++) fl[i].style.transform = "translate3d(0," + (-y * (0.15 + i * 0.12)).toFixed(1) + "px,0)";
  }
  window.addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // ── Presentation: the deck advances by itself; the speaker screen follows (now, next, notes),
  //    the clock counts up and turns orange near the limit, and the booth sends "5 minutes left".
  var deck = document.querySelectorAll(".deck .sl"), mini = document.querySelector(".sp-mini"), next = document.querySelector(".sp-next");
  var count = document.querySelector(".sp-count"), clock = document.querySelector(".sp-clock"), clockN = clock && clock.querySelector("em");
  var note = document.querySelector(".sp-note"), msg = document.querySelector(".sp-msg");
  var notes = [["Saluda y presenta el tema. Respira.", "Say hello and introduce the topic. Breathe."],
               ["Tres ideas: cuenta una anécdota en la segunda.", "Three ideas: tell a story on the second one."],
               ["Datos: 91 % en 2026. Pausa para que lo lean.", "Data: 91% in 2026. Pause so they can read it."],
               ["Abre el turno de preguntas.", "Open the Q&A."]];
  var cur = 0, secs = 40 * 60 + 12, stage = document.querySelector(".pres-stage");
  function clone(i, into) { if (!into || !deck[i]) return; into.innerHTML = ""; var c = deck[i].cloneNode(true); c.classList.add("on"); into.appendChild(c); }
  function show(i) {
    deck.forEach(function (s, k) { s.classList.toggle("on", k === i); });
    clone(i, mini); clone((i + 1) % deck.length, next);
    if (count) count.textContent = (es() ? "Diapositiva " : "Slide ") + (i + 1) + (es() ? " de " : " of ") + deck.length;
    if (note) note.textContent = notes[i][es() ? 0 : 1];
  }
  function fmt(s) { var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r; }
  if (deck.length) {
    show(0);
    var t = 0;
    setInterval(function () {
      if (!visible(stage) || still) return;
      t++;
      secs += 7; // the demo runs fast: a full talk in under a minute
      if (secs >= 45 * 60) secs = 38 * 60;
      if (clockN) clockN.textContent = fmt(secs);
      var left = 45 * 60 - secs;
      if (clock) { clock.classList.toggle("warn", left <= 5 * 60); clock.classList.toggle("blink", left <= 5 * 60 && t % 2 === 0); }
      if (msg) msg.classList.toggle("on", left <= 5 * 60 && left > 3 * 60);
      if (t % 4 === 0) { cur = (cur + 1) % deck.length; show(cur); }
    }, 1000);
  }
  // Language changes: refresh the texts we write ourselves.
  var lb = document.querySelector(".lang");
  if (lb) lb.addEventListener("click", function () { setTimeout(function () { show(cur); var s = steps.filter(function (x) { return x.classList.contains("on"); })[0]; if (s) { current = ""; setMode(s); } }, 0); });
})();

// ── Cue rows, the rack and the big name.
(function () {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var es = function () { return document.documentElement.lang !== "en"; };
  var EN = { "Funciones": "Features", "Modos": "Modes", "Cómo funciona": "How it works", "Presentaciones": "Presentations", "Mesas": "Desks",
             "Pruébalo": "Try it", "Descargar": "Download", "Contacto": "Contact",
             "Por dentro": "Inside", "Interfaz": "Interface", "Programas": "Programs", "Preguntas": "FAQ" };
  // Every section that is a "cue" gets its row: CUE nn · NAME ─────── timecode · STANDBY → GO → EN CURSO.
  var secs = Array.prototype.slice.call(document.querySelectorAll("main > section[data-cue]")).filter(function (s) {
    return !s.classList.contains("hero") && !s.classList.contains("name-strip");
  });
  var contact = document.querySelector("main > section.contact");
  if (contact && !contact.hasAttribute("data-cue")) { contact.setAttribute("data-cue", "Contacto"); secs.push(contact); }
  var bars = [];
  secs.forEach(function (s, i) {
    var tc = "--:--:--:--";
    var b = document.createElement("div");
    b.className = "cuebar"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = '<span class="cb-n">CUE ' + String(i + 3).padStart(2, "0") + '</span><span class="cb-name"></span><span class="cb-line"></span><span class="cb-tc">' + tc + '</span><span class="cb-st"></span>';
    var host = s.querySelector(".modes-head") || s;
    host.insertBefore(b, host.firstChild);
    bars.push({ el: b, sec: s, name: s.getAttribute("data-cue"), state: "sb" });
  });
  // Each row's timecode is the show clock (the HUD: 45 min at 25 fps over the page) at the moment that cue takes over.
  function stamp() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight), pad = function (n) { return String(n).padStart(2, "0"); };
    bars.forEach(function (b) {
      var y = b.sec.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45;
      var fr = Math.round(Math.min(1, Math.max(0, y / max)) * 45 * 60 * 25);
      b.el.querySelector(".cb-tc").textContent = pad(Math.floor(fr / 90000)) + ":" + pad(Math.floor(fr / 1500) % 60) + ":" + pad(Math.floor(fr / 25) % 60) + ":" + pad(fr % 25);
    });
  }
  stamp();
  if ("ResizeObserver" in window) new ResizeObserver(function () { requestAnimationFrame(stamp); }).observe(document.body);
  else window.addEventListener("resize", stamp);
  function label(b) {
    b.el.querySelector(".cb-name").textContent = es() ? b.name : (EN[b.name] || b.name);
    b.el.querySelector(".cb-st").textContent = b.state === "sb" ? "STANDBY" : (b.state === "go" ? "GO" : (es() ? "EN CURSO" : "RUNNING"));
  }
  bars.forEach(label);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var b = bars.filter(function (x) { return x.el === e.target; })[0];
        if (!b || b.state !== "sb") return;
        io.unobserve(e.target);
        b.state = "go"; b.el.classList.add("fired", "go"); label(b);
        setTimeout(function () { b.state = "run"; b.el.classList.remove("go"); label(b); }, still ? 0 : 650);
      });
    }, { rootMargin: "0px 0px -18% 0px" });
    bars.forEach(function (b) { io.observe(b.el); });
  } else bars.forEach(function (b) { b.state = "run"; b.el.classList.add("fired"); label(b); });

  // The rack: modules power on as they come into view (and off when they leave, so nothing animates off-screen).
  var units = Array.prototype.slice.call(document.querySelectorAll(".unit"));
  if ("IntersectionObserver" in window) {
    var uo = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var u = e.target, i = units.indexOf(u);
        if (e.isIntersecting) setTimeout(function () { u.classList.add("on"); }, still ? 0 : 90 * (i % 6));
        else u.classList.remove("on");
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    units.forEach(function (u) { uo.observe(u); });
  } else units.forEach(function (u) { u.classList.add("on"); });
  // Its timecode runs (25 fps) while the module is on.
  var tcv = document.querySelector(".u-disp.tc .tcv"), tcUnit = tcv && tcv.closest(".unit"), t0 = performance.now() - 754000;
  if (tcv) setInterval(function () {
    if (!tcUnit.classList.contains("on")) return;
    var ms = performance.now() - t0, fr = Math.floor(ms / 40) % 25, sec = Math.floor(ms / 1000);
    tcv.textContent = "00:" + String(Math.floor(sec / 60) % 60).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0") + ":" + String(fr).padStart(2, "0");
  }, 40);

  // The big name fills with light as it crosses the screen, letter by letter.
  var letters = Array.prototype.slice.call(document.querySelectorAll(".wb-l"));
  function fill() {
    var vh = window.innerHeight;
    letters.forEach(function (l, i) {
      var r = l.getBoundingClientRect(), p = (vh * 0.92 - r.top) / (vh * 0.55) - i * 0.12;
      l.style.setProperty("--fill", (still ? 100 : Math.max(0, Math.min(1, p)) * 100).toFixed(1) + "%");
    });
  }
  if (letters.length) { window.addEventListener("scroll", function () { requestAnimationFrame(fill); }, { passive: true }); window.addEventListener("resize", fill); fill(); }
  var lb = document.querySelector(".lang");
  if (lb) lb.addEventListener("click", function () { setTimeout(function () { bars.forEach(label); }, 0); });
})();

// ── The name: a letter (or its entry) under the pointer lights white and its entry stands out; the others step back.
(function () {
  var wb = document.querySelector(".wordbig");
  if (!wb) return;
  var letters = Array.prototype.slice.call(wb.querySelectorAll(".wb-l")), cols = Array.prototype.slice.call(wb.querySelectorAll(".wb-col"));
  function on(i) {
    wb.classList.add("focus");
    letters.forEach(function (l, k) { l.classList.toggle("hot", k === i); });
    cols.forEach(function (c, k) { c.classList.toggle("hot", k === i); });
  }
  function off() {
    wb.classList.remove("focus");
    letters.concat(cols).forEach(function (e) { e.classList.remove("hot"); });
  }
  [letters, cols].forEach(function (list) {
    list.forEach(function (el, i) {
      el.addEventListener("mouseenter", function () { on(i); });
      el.addEventListener("mouseleave", off);
    });
  });
})();

// ── Only one iTRIQ on screen at a time: the header wordmark appears when the hero's big mark has scrolled away.
(function () {
  var hero = document.querySelector(".hero"), top = document.querySelector(".top");
  if (!hero || !top || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("has-hero");
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) { top.classList.toggle("brand-on", !e.isIntersecting); });
  }, { rootMargin: "-72px 0px 0px 0px", threshold: 0 });
  io.observe(document.getElementById("logo") || hero);
})();

// ── Por dentro: the tabs show one window of the app at a time (arrows move between them).
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".gal-tabs [role=tab]"));
  var figs = Array.prototype.slice.call(document.querySelectorAll(".gal-view figure"));
  if (!tabs.length || tabs.length !== figs.length) return;
  function show(i, focus) {
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
    figs.forEach(function (f, k) { f.classList.toggle("on", k === i); });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { show(i); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show((i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length, true);
      }
    });
  });
  show(0);
})();

// ── Interfaz: pick a skin and light or dark; the picture changes with a cross-fade (arrows move within each group).
(function () {
  var sec = document.getElementById("interfaz"); if (!sec) return;
  var skin = "studio", look = "dark";
  var skins = Array.prototype.slice.call(sec.querySelectorAll(".skin-pick [role=radio]"));
  var looks = Array.prototype.slice.call(sec.querySelectorAll(".skin-mode [role=radio]"));
  var imgs = Array.prototype.slice.call(sec.querySelectorAll(".skin-view img"));
  function render() {
    skins.forEach(function (b) { var on = b.getAttribute("data-skin") === skin; b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
    looks.forEach(function (b) { var on = b.getAttribute("data-look") === look; b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
    imgs.forEach(function (im) { im.classList.toggle("on", im.getAttribute("data-key") === skin + "-" + look); });
    Array.prototype.forEach.call(sec.querySelectorAll(".skin-cap"), function (c) { c.classList.toggle("on", c.getAttribute("data-skin") === skin); });
    sec.classList.toggle("is-light", look === "light");
  }
  function group(list, attr, set) {
    list.forEach(function (b, i) {
      b.addEventListener("click", function () { set(b.getAttribute(attr)); render(); });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault(); var n = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
        set(n.getAttribute(attr)); render(); n.focus();
      });
    });
  }
  group(skins, "data-skin", function (v) { skin = v; });
  group(looks, "data-look", function (v) { look = v; });
  render();
})();
