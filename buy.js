// iTRIQ · Compra (Paddle). La sección de precios de index.html.
// Mientras PADDLE_READY sea false, los botones NO abren el checkout (evita cobros con precios antiguos
// o en sandbox en el sitio público): muestran el aviso «muy pronto». Al lanzar:
//   1) Crear en Paddle (Live) los 3 precios nuevos (299 / 179 / 19,99) y un descuento del 20%.
//   2) Pegar aquí los pri_.../dsc_... en PLANS, poner PADDLE_TOKEN (live_...) y PADDLE_ENV='production'.
//   3) Poner PADDLE_READY = true.
// Los mismos IDs van en el PRICE_MAP del servidor de licencias (src/index.ts) para que el webhook case la compra.
(function () {
  "use strict";
  var PADDLE_READY = true;                  // LIVE — Paddle aprobó cuenta+dominio 2026-11-29, venta activa
  var PADDLE_ENV = "production";             // Live
  var PADDLE_TOKEN = "live_aec2f808b623fddb6bff5048c33"; // client-side token Live (público)
  // IDs de precio/descuento de Paddle. PENDIENTE: recrear con los precios nuevos y pegar aquí.
  var PLANS = {
    perpetual: { price: "pri_01m8mf3bc57jhanfs5jkk8m2hs", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" }, // 299,99 € → 239,99 € (−20%)
    annual:    { price: "pri_01m8mfh37yyk79702g0vazhb3e", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" }, // 179,99 € → 143,99 €
    monthly:   { price: "pri_01m8mfpe89t2aq3mned25ak7ce", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" }, // 19,99 € → 15,99 €
  };

  function ready() {
    return PADDLE_READY && window.Paddle && PLANS.perpetual.price;
  }
  try {
    if (ready()) {
      if (PADDLE_ENV === "sandbox") window.Paddle.Environment.set("sandbox"); // en producción NO se llama a set()
      window.Paddle.Initialize({ token: PADDLE_TOKEN });
    }
  } catch (e) {}

  function soon() {
    var n = document.getElementById("pr-soon");
    if (n) { n.hidden = false; n.scrollIntoView({ behavior: "smooth", block: "center" }); }
  }

  function buy(plan) {
    var p = PLANS[plan];
    if (!ready() || !p || !p.price) { soon(); return; }
    var opts = { items: [{ priceId: p.price, quantity: 1 }] };
    if (p.disc) opts.discountId = p.disc;
    try { window.Paddle.Checkout.open(opts); } catch (e) { soon(); }
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".pr-buy") : null;
    if (b) { e.preventDefault(); buy(b.dataset.plan); }
  });
})();
