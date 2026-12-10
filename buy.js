// ITRIQ · Compra (Paddle), la sección de precios de index.html.
// Con PADDLE_READY en false, los botones no abren el pago: muestran el aviso «muy pronto».
(function () {
  "use strict";
  var PADDLE_READY = true;
  var PADDLE_ENV = "production";
  var PADDLE_TOKEN = "live_aec2f808b623fddb6bff5048c33"; // client-side token Live (público)
  // Precio y descuento de Paddle de cada plan.
  var PLANS = {
    perpetual: { price: "pri_01m8mf3bc57jhanfs5jkk8m2hs", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" },
    annual:    { price: "pri_01m8mfh37yyk79702g0vazhb3e", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" },
    monthly:   { price: "pri_01m8mfpe89t2aq3mned25ak7ce", disc: "dsc_01m8mg79gpjxr8x1sjm88r5yfd" },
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
