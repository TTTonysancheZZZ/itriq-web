// Contra el encuadre: GitHub Pages no deja enviar frame-ancestors ni X-Frame-Options, y en <meta> no valen.
// Si otra web mete esta página en un marco, la página no se enseña.
(function () {
  try { if (window.top === window.self || window.top.location.origin === window.location.origin) return; } catch (e) {}
  document.documentElement.style.display = "none";
})();
// Claro / oscuro. Sin elegir, sigue al sistema (y cambia con él); el botón del menú fija uno (se recuerda solo si
// el visitante aceptó las preferencias en el aviso de cookies, como el idioma).
(function () {
  var h = document.documentElement, key = "itriq.theme", saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  if (saved !== "light" && saved !== "dark") saved = null;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  function system() { return mq && mq.matches ? "light" : "dark"; }
  function apply(t) {
    h.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "light" ? "#f5f6f8" : "#000000");
    var b = document.querySelector(".theme");
    if (b) {
      var es = (h.lang || "es").indexOf("es") === 0;
      b.setAttribute("aria-pressed", t === "light" ? "true" : "false");
      b.setAttribute("aria-label", t === "light" ? (es ? "Cambiar a modo oscuro" : "Switch to dark mode") : (es ? "Cambiar a modo claro" : "Switch to light mode"));
      b.title = b.getAttribute("aria-label");
    }
  }
  apply(saved || system());
  if (mq) {
    var follow = function () { if (!saved) apply(system()); };
    if (mq.addEventListener) mq.addEventListener("change", follow); else if (mq.addListener) mq.addListener(follow);
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.querySelector(".theme");
    if (!b) return;
    apply(h.getAttribute("data-theme"));
    b.addEventListener("click", function () {
      saved = h.getAttribute("data-theme") === "light" ? "dark" : "light";
      h.classList.add("theme-anim");
      apply(saved);
      setTimeout(function () { h.classList.remove("theme-anim"); }, 600);
      try { if (window.iTRIQPrefsAllowed && window.iTRIQPrefsAllowed()) localStorage.setItem(key, saved); } catch (e) {}
    });
    var lang = document.querySelector(".lang");
    if (lang) lang.addEventListener("click", function () { setTimeout(function () { apply(h.getAttribute("data-theme")); }, 0); });
  });
})();
