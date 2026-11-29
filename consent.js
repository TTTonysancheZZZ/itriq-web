// Cookie panel as a tiny mixing desk: every kind of cookie is a channel with a fader. Essentials are locked up,
// preferences (remember the language) are yours to push up or pull down, statistics are muted because we use none.
// The choice is kept in localStorage ("itriq.consent"), which is essential to remember it; nothing else is stored
// unless "preferencias" is up. window.iTRIQConsent.open() re-opens the desk (footer link "Ajustar cookies").
(function () {
  var KEY = "itriq.consent", LANG = "itriq.lang";
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function write(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); if (!c.prefs) { localStorage.removeItem(LANG); localStorage.removeItem("itriq.theme"); } } catch (e) {} }
  window.iTRIQPrefsAllowed = function () { var c = read(); return !!(c && c.prefs); };
  var es = function () { return document.documentElement.lang !== "en"; };
  var T = {
    title: ["Mesa de cookies", "Cookie desk"],
    lead: ["Aquí no hay cookies de seguimiento. Solo lo imprescindible para que la web funcione y, si quieres, que recuerde tu idioma y si la prefieres en claro u oscuro.",
           "No tracking cookies here. Only what the site needs to work and, if you like, remembering your language and light or dark mode."],
    ess: ["ESENCIALES", "ESSENTIAL"], essD: ["Que la web funcione y recuerde esta elección.", "Keep the site working and remember this choice."],
    pre: ["PREFERENCIAS", "PREFERENCES"], preD: ["Recordar tu idioma y el modo claro u oscuro.", "Remember your language and light or dark mode."],
    sta: ["ESTADÍSTICAS", "STATISTICS"], staD: ["No usamos ninguna. Si algún día lo hacemos, te lo preguntaremos aquí.", "We use none. If we ever do, we'll ask you here."],
    lock: ["FIJO", "LOCKED"], mute: ["MUTE", "MUTE"], on: ["ON", "ON"], off: ["OFF", "OFF"],
    only: ["Solo esenciales", "Essentials only"], save: ["Guardar mezcla", "Save mix"], all: ["Aceptar", "Accept"],
    more: ["Política de cookies", "Cookie policy"], done: ["Mezcla guardada", "Mix saved"]
  };
  function t(k) { return T[k][es() ? 0 : 1]; }

  var root, prefs = true;
  function build() {
    root = document.createElement("div");
    root.className = "cdesk";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", t("title"));
    root.innerHTML =
      '<div class="cd-beam" aria-hidden="true"></div>' +
      '<div class="cd-head"><span class="cd-led"></span><b class="cd-title"></b><span class="cd-vu" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>' +
      '<p class="cd-lead"></p>' +
      '<div class="cd-strips">' +
        strip("ess", "locked") + strip("pre", "free") + strip("sta", "muted") +
      '</div>' +
      '<div class="cd-actions"><button type="button" class="cd-btn ghost" data-act="only"></button>' +
      '<button type="button" class="cd-btn ghost" data-act="save"></button>' +
      '<button type="button" class="cd-btn play" data-act="all"><svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0 L10 6 L0 12Z"/></svg><span></span></button></div>' +
      '<a class="cd-more" href="/cookies.html"></a>';
    document.body.appendChild(root);
    texts();
    var pre = root.querySelector('[data-ch="pre"]');
    // The preferences fader: drag it, click the track, or use the arrow keys / space.
    var track = pre.querySelector(".cd-track"), knob = pre.querySelector(".cd-knob");
    function setFromY(clientY) { var r = track.getBoundingClientRect(); setPrefs((clientY - r.top) / r.height < 0.5); }
    var dragging = false;
    track.addEventListener("pointerdown", function (e) { dragging = true; track.setPointerCapture(e.pointerId); setFromY(e.clientY); });
    track.addEventListener("pointermove", function (e) { if (dragging) { var r = track.getBoundingClientRect(); knob.style.top = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 100 + "%"; } });
    track.addEventListener("pointerup", function (e) { if (!dragging) return; dragging = false; knob.style.top = ""; setFromY(e.clientY); });
    knob.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp") { setPrefs(true); e.preventDefault(); }
      else if (e.key === "ArrowDown") { setPrefs(false); e.preventDefault(); }
      else if (e.key === " " || e.key === "Enter") { setPrefs(!prefs); e.preventDefault(); }
    });
    root.querySelector('[data-act="only"]').addEventListener("click", function () { setPrefs(false); finish(); });
    root.querySelector('[data-act="save"]').addEventListener("click", finish);
    root.querySelector('[data-act="all"]').addEventListener("click", function () { setPrefs(true); setTimeout(finish, 260); });
    root.addEventListener("keydown", function (e) { if (e.key === "Escape") finish(); });
  }
  function strip(id, kind) {
    var aria = id === "pre" ? ' role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="1"' : ' aria-hidden="true"';
    return '<div class="cd-ch ' + kind + '" data-ch="' + id + '">' +
      '<span class="cd-chled"></span><b class="cd-name"></b>' +
      '<div class="cd-track"><span class="cd-scale" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="cd-knob"' + aria + '></span></div>' +
      '<span class="cd-state"></span><p class="cd-desc"></p></div>';
  }
  function texts() {
    if (!root) return;
    root.setAttribute("aria-label", t("title"));
    root.querySelector(".cd-title").textContent = t("title");
    root.querySelector(".cd-lead").textContent = t("lead");
    [["ess", "essD"], ["pre", "preD"], ["sta", "staD"]].forEach(function (p) {
      var ch = root.querySelector('[data-ch="' + p[0] + '"]');
      ch.querySelector(".cd-name").textContent = t(p[0]);
      ch.querySelector(".cd-desc").textContent = t(p[1]);
    });
    root.querySelector('[data-act="only"]').textContent = t("only");
    root.querySelector('[data-act="save"]').textContent = t("save");
    root.querySelector('[data-act="all"] span').textContent = t("all");
    root.querySelector(".cd-more").textContent = t("more");
    states();
  }
  function states() {
    root.querySelector('[data-ch="ess"] .cd-state').textContent = t("lock");
    root.querySelector('[data-ch="sta"] .cd-state').textContent = t("mute");
    var pre = root.querySelector('[data-ch="pre"]');
    pre.classList.toggle("up", prefs);
    pre.querySelector(".cd-state").textContent = prefs ? t("on") : t("off");
    var k = pre.querySelector(".cd-knob");
    k.setAttribute("aria-valuenow", prefs ? "1" : "0");
    k.setAttribute("aria-label", t("pre") + ": " + (prefs ? t("on") : t("off")));
  }
  function setPrefs(v) { prefs = v; states(); }
  function open() {
    var c = read();
    prefs = c ? !!c.prefs : true;
    if (!root) build(); else texts();
    root.classList.remove("out");
    requestAnimationFrame(function () { root.classList.add("in"); });
    setTimeout(function () { var b = root.querySelector('[data-act="all"]'); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); }, 700);
  }
  function finish() {
    write({ v: 1, prefs: prefs, at: new Date().toISOString() });
    if (prefs) { try { localStorage.setItem(LANG, document.documentElement.lang === "en" ? "en" : "es"); } catch (e) {} }
    root.classList.add("out");
    root.classList.remove("in");
    toast();
    setTimeout(function () { if (root && root.classList.contains("out")) root.classList.remove("out"); }, 900);
  }
  function toast() {
    var d = document.createElement("div");
    d.className = "cd-toast";
    d.innerHTML = '<span class="cd-check">✓</span><span>' + t("done") + "</span>";
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add("on"); });
    setTimeout(function () { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 500); }, 1800);
  }
  window.iTRIQConsent = { open: open };
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-cookies]");
    if (a) { e.preventDefault(); open(); }
    if (e.target.closest && e.target.closest(".lang")) setTimeout(texts, 0);
  });
  // On the home page the intro is only the mark: the desk waits until the site has unfolded.
  function start() {
    if (read()) return;
    var h = document.documentElement;
    if (!h.classList.contains("intro")) { setTimeout(open, document.querySelector(".hero") ? 3200 : 600); return; }
    var mo = new MutationObserver(function () {
      if (h.classList.contains("intro")) return;
      mo.disconnect(); setTimeout(open, 2200);
    });
    mo.observe(h, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
