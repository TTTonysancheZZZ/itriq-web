// The iTRIQ mark made of light. Thousands of particles arrive from every direction, beyond the edges of the screen,
// curving in and settling into the three triangles (the arrow is the void between them). The pointer sweeps them
// aside (fast sweeps turn them into haze); resting on the mark makes every point glow brighter and more saturated while
// the rest of the stage dims; resting anywhere on the first screen dims it a little. Pressing the mark flashes it
// (a bloom, the arrow as out-of-focus light) and the same points flow — and multiply — into the full iTRIQ wordmark;
// pressing again flows them back into the triangle. Once every point has landed, the points become the drawing itself,
// sharp (the official triangle, or the wordmark); the pointer over it breaks it back into points (they shiver loose
// and follow the pointer), and when it leaves they settle and the sharp drawing returns.
// Plain canvas 2D, no libraries. Falls back to the SVG mark without canvas or with reduced motion.
(function () {
  var hero = document.querySelector(".hero");
  var stage = document.getElementById("logo");
  if (!hero || !stage) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = document.createElement("canvas");
  if (still || !cv.getContext) return;
  cv.className = "hero-canvas";
  hero.insertBefore(cv, hero.firstChild);
  var ctx = cv.getContext("2d");
  var canFilter = typeof ctx.filter === "string";
  document.documentElement.classList.add("particles");

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, parts = [], last = performance.now();
  // The pointer: where it is, how fast it moves (px/s, smoothed), when it last moved, and how much "energy" it has
  // stirred lately (lots of fast movement turns the particles into haze, like a show's smoke machine).
  var mouse = { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, moved: 0, energy: 0 };
  // A soft white puff (haze).
  function sprite(c0, c1) {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, c0); r.addColorStop(0.35, c1); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
  }
  var puff = sprite("rgba(235,250,245,0.95)", "rgba(200,235,225,0.35)");
  // Light mode (html[data-theme="light"]): the mark is ink on a light stage — painted over instead of added as light.
  var puffL = sprite("rgba(17,19,23,0.45)", "rgba(17,19,23,0.12)");
  var LIGHT = false, ADD = "lighter";
  // Deep space: a few faint stars drifting.
  var stars = [], look = { x: 0, y: 0 };
  for (var si = 0; si < 180; si++) stars.push({ x: (Math.random() * 2 - 1), y: (Math.random() * 2 - 1), z: 0.05 + Math.random() * 0.95 });
  // Calm: a still or slow pointer stops pushing (the mark rebuilds under it); resting 0.5 s on the mark lights it up;
  // resting 1.5 s anywhere on the first screen lowers the house lights a little.
  var pushK = 1, focus = 0, rest = 0, raised = false;
  var BK = []; for (var bi = 0; bi < 27; bi++) BK.push([]); // draw buckets: 3 colours × 9 brightness levels
  // The mark, in the units of the page's SVG (viewBox -6 -6 132 152): the official vector (LOGO iTRIQ Official,
  // 11-11-2026), its three bands as filled outlines; the arrow is the void between them (the notch and the inner
  // triangle's hollow), drawn as light when the mark is pressed.
  var GEOM = {
    polys: [
      [[8.66, 66.71], [8.7, 11.39], [108.39, 72.1], [8.62, 130.39], [8.66, 74.17], [0.85, 74.17], [0.85, 142], [121.83, 72.1], [1.01, -2], [1.01, 66.69]],
      [[21.26, 66.69], [21.26, 33.48], [85.72, 72.26], [21.66, 110.23], [21.26, 74.17], [13.97, 74.17], [13.97, 121.68], [98.67, 72.1], [13.97, 20.9], [13.97, 66.69]],
      [[33.41, 66.71], [33.57, 54.52], [63.04, 72.26], [33.4, 90.08], [33.4, 74.17], [26.44, 74.17], [26.68, 101.85], [75.83, 72.1], [26.68, 42.5], [26.44, 66.86]]
    ],
    arrow: [[-34.68, 66.71], [33.41, 66.71], [33.57, 54.52], [63.04, 72.26], [33.4, 90.08], [33.4, 74.17], [-34.68, 74.17]]
  };

  // Where the current drawing goes on screen (no sampling): the mark's origin and scale, or the wordmark's box.
  function layout() {
    var r = stage.getBoundingClientRect(), h = hero.getBoundingClientRect();
    if (mode === "word" && WM.complete && WM.naturalWidth) {
      var cx = r.left - h.left + r.width / 2, cy = r.top - h.top + r.height / 2;
      var w = Math.min(W * 0.86, 760), hh = w * WM.naturalHeight / WM.naturalWidth;
      return { word: true, x0: cx - w / 2, y0: cy - hh / 2, x1: cx + w / 2, y1: cy + hh / 2 };
    }
    var size = Math.min(Math.max(r.width, 150), 420);
    var scale = size / 132, ox = r.left - h.left + (r.width - size) / 2 + 6 * scale, oy = r.top - h.top + 6 * scale;
    return { word: false, ox: ox, oy: oy, scale: scale, x0: ox - 8 * scale, y0: oy - 6 * scale, x1: ox + 116 * scale, y1: oy + 142 * scale };
  }

  function targets() {
    var L = layout();
    if (L.word) return wordTargets(L);
    var scale = L.scale, ox = L.ox, oy = L.oy;
    var off = document.createElement("canvas"), S = 2;
    off.width = Math.ceil(132 * scale * S); off.height = Math.ceil(152 * scale * S);
    var o = off.getContext("2d");
    o.scale(scale * S, scale * S); o.translate(6, 6);
    // The three bands, filled (the arrow is the void between them: no points fall there).
    o.fillStyle = "#0f0";
    GEOM.polys.forEach(function (poly) { o.beginPath(); poly.forEach(function (p, i) { i ? o.lineTo(p[0], p[1]) : o.moveTo(p[0], p[1]); }); o.closePath(); o.fill(); });
    var d = o.getImageData(0, 0, off.width, off.height).data, out = [];
    // Dense: a point every ~1.5 px, so the mark reads almost solid (tens of thousands of points).
    var step = 3;
    for (var y = 0; y < off.height; y += step) for (var x = 0; x < off.width; x += step) {
      var i = (y * off.width + x) * 4;
      if (d[i + 3] < 128) continue;
      out.push({ x: ox - 6 * scale + (x + (Math.random() - .5) * step) / S, y: oy - 6 * scale + (y + (Math.random() - .5) * step) / S, arrow: d[i] > 128 });
    }
    MARK = { ox: ox, oy: oy, scale: scale };
    BOX = { x0: L.x0, y0: L.y0, x1: L.x1, y1: L.y1 };
    return out;
  }
  var MARK = { ox: 0, oy: 0, scale: 1 };
  // What the particles draw: "mark" (the triangles) or "word" (the full iTRIQ wordmark, whose «i» dot is the triangle).
  // Each press of the mark switches between them. BOX = what the particles cover (for hover and clicks);
  // A = where the drawing was when pressed (the bloom and the arrow light are drawn there).
  var mode = "mark", BOX = { x0: 0, y0: 0, x1: 0, y1: 0 }, A = null;
  // The wordmark, vector (drawn at whatever size: the points are sampled from it and the sharp wordmark is it).
  var WM = new Image(); WM.src = "/img/wordmark.svg?v=2";
  var WMD = new Image(); WMD.src = "/img/wordmark-dark.svg?v=1";
  var WM2 = WM;
  // 1 = the sharp drawing, 0 = points; which drawing that sharp picture is (it fades out where it was when the points
  // leave for the other one); when the pointer was last over the drawing; whether it was over it last frame.
  var crisp = 0, crispOf = "mark", lastOverDraw = -10, wasOverDraw = false, wasStirring = false;
  // Where the sharp picture is drawn (it follows the drawing only while the points sit in it).
  var CP = null;
  // Whether every point has gathered in its place (the sharp picture only takes over then): the farthest point's
  // distance from home, how long they have all been home.
  var gathered = false, settleT = 0;
  // The sharp pictures and their out-of-focus copies, drawn once at the size they show at (redrawing the vector, or
  // blurring it, every frame made the change lag); rebuilt only when that size changes. The triangle is the official
  // vector itself (GEOM, the same outlines the points are sampled from: no jump between points and picture).
  var CR = { word: { w: 0, h: 0 }, mark: { w: 0, h: 0 } };
  function crispCanvases(kind, bw, bh) {
    var w = Math.round(bw * DPR), h = Math.round(bh * DPR);
    if (w < 2 || h < 2) return null;
    var wm = LIGHT ? WMD : WM;
    if (kind === "word" && !(wm.complete && wm.naturalWidth)) return null;
    var c = CR[kind];
    if (c.sharp && c.w === w && c.h === h && c.light === LIGHT) return c;
    var pad = Math.round(18 * DPR);
    var sh = document.createElement("canvas"); sh.width = w; sh.height = h;
    var sc = sh.getContext("2d"); sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = "high";
    if (kind === "word") sc.drawImage(wm, 0, 0, w, h);
    else {
      sc.scale(w / 132, h / 152); sc.translate(6, 6); sc.fillStyle = "#00EBA3";
      GEOM.polys.forEach(function (poly) { sc.beginPath(); poly.forEach(function (p, i) { i ? sc.lineTo(p[0], p[1]) : sc.moveTo(p[0], p[1]); }); sc.closePath(); sc.fill(); });
    }
    var bl = document.createElement("canvas"); bl.width = w + pad * 2; bl.height = h + pad * 2;
    var bc = bl.getContext("2d");
    if (canFilter) bc.filter = "blur(" + Math.round(7 * DPR) + "px)";
    bc.drawImage(sh, pad, pad);
    CR[kind] = { sharp: sh, blur: bl, w: w, h: h, pad: pad, light: LIGHT };
    return CR[kind];
  }
  // The pointer near the triangle itself (not the empty corners of its box): inside the outer outline or within
  // m px of it.
  function nearMark(x, y, m) {
    var s = MARK.scale, u = (x - MARK.ox) / s, v = (y - MARK.oy) / s, mm = m / s;
    if (u < 0.85 - mm) return false;
    var top = ((u - 1.01) * 74.1 - (v + 2) * 120.82) / 141.73;      // the upper edge, (1,-2) → (121.8,72.1)
    var bot = ((u - 121.83) * 69.9 + (v - 72.1) * 120.98) / 139.72;  // the lower edge, (121.8,72.1) → (0.85,142)
    return top < mm && bot < mm;
  }
  function wordTargets(L) {
    var w = L.x1 - L.x0, hh = L.y1 - L.y0, x0 = L.x0, y0 = L.y0, S = 3;
    var off = document.createElement("canvas"); off.width = Math.ceil(w * S); off.height = Math.ceil(hh * S);
    var o = off.getContext("2d"); o.drawImage(WM, 0, 0, off.width, off.height);
    var d = o.getImageData(0, 0, off.width, off.height).data, out = [];
    // Letters: a point every `step` px at S = 3 (4 = 45k points and a stutter, 10 looked sparse); the small green
    // triangle (the «i» dot) on its own finer grid so it reads. The sharp wordmark takes over once landed.
    var step = w > 500 ? 5 : 4, fine = 2;
    for (var y = 0; y < off.height; y++) {
      var rowWhite = y % step === 0, rowFine = y % fine === 0;
      if (!rowWhite && !rowFine) continue;
      for (var x = 0; x < off.width; x++) {
        if (!(rowWhite && x % step === 0) && !(rowFine && x % fine === 0)) continue;
        var i = (y * off.width + x) * 4;
        if (d[i + 3] < 128) continue;
        var white = d[i + 1] - d[i] < 60;
        if (white ? !(rowWhite && x % step === 0) : !(rowFine && x % fine === 0)) continue;
        var jit = white ? step * 1.1 : fine;
        out.push({ x: x0 + (x + (Math.random() - .5) * jit) / S, y: y0 + (y + (Math.random() - .5) * jit) / S, arrow: false, white: white });
      }
    }
    BOX = { x0: L.x0, y0: L.y0, x1: L.x1, y1: L.y1 };
    return out;
  }
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  var launchAt = -10; // when the mark was pressed
  var MORPH = 1.1;    // a press is ignored until the previous flow has landed

  function sizeCanvas() {
    var h = hero.getBoundingClientRect();
    W = h.width; H = h.height;
    cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
  }

  function particle(q, x, y, vx, vy, delay) {
    return {
      x: x, y: y, vx: vx, vy: vy, tx: q.x, ty: q.y, gap: q.arrow, white: !!q.white, dim: 1,
      s: q.white ? 1.5 + Math.random() * 1.0 : 1.15 + Math.random() * 1.0, a: q.arrow ? 0 : 1,
      smoke: 0, glow: 0, delay: delay, tw: Math.random() * 6.28, md: 0
    };
  }

  // The first build: every point arrives from beyond the edges of the screen, curving in.
  function build() {
    sizeCanvas();
    var t = targets(), cx = MARK.ox + 54 * MARK.scale, cy = MARK.oy + 70 * MARK.scale, far = Math.sqrt(W * W + H * H) * 0.6;
    parts = t.map(function (q) {
      var an = Math.random() * 6.283, rr = far * (1 + Math.random() * 0.5), sw = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4);
      return particle(q, cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, -Math.sin(an) * sw, Math.cos(an) * sw, Math.random() * 0.55);
    });
  }

  // The window changed (or the site unfolded and the mark moved): the same points glide to the drawing's new place,
  // keeping who goes where (a flow that is running lands in the new place).
  function relayout() {
    var ob = { x0: BOX.x0, y0: BOX.y0, x1: BOX.x1, y1: BOX.y1 };
    sizeCanvas();
    var L = layout();
    if (!L.word) MARK = { ox: L.ox, oy: L.oy, scale: L.scale };
    BOX = { x0: L.x0, y0: L.y0, x1: L.x1, y1: L.y1 };
    // The drawing moved: the sharp picture stays where the points are and fades into them; they glide to the new
    // place and it comes back there once they have gathered (no jump).
    if (Math.max(Math.abs(BOX.x0 - ob.x0), Math.abs(BOX.y0 - ob.y0), Math.abs(BOX.x1 - ob.x1), Math.abs(BOX.y1 - ob.y1)) > 1.5) { gathered = false; settleT = 0; }
    var sx = (BOX.x1 - BOX.x0) / Math.max(1, ob.x1 - ob.x0), sy = (BOX.y1 - BOX.y0) / Math.max(1, ob.y1 - ob.y0);
    var now = performance.now() / 1000;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      // In flight: the destination slides to the new place over half a second (no jump mid-way).
      if (p.md) { p.ox0 = p.rt ? retarget(p, now).x : p.tx; p.oy0 = p.rt ? retarget(p, now).y : p.ty; p.rt = now; }
      p.tx = BOX.x0 + (p.tx - ob.x0) * sx; p.ty = BOX.y0 + (p.ty - ob.y0) * sy;
    }
    // The other drawing's places changed with it.
    PRE = null; schedulePre(900);
  }
  function retarget(p, now) {
    var k = Math.min(1, (now - p.rt) / 0.5); k = k * k * (3 - 2 * k);
    return { x: p.ox0 + (p.tx - p.ox0) * k, y: p.oy0 + (p.ty - p.oy0) * k, done: k >= 1 };
  }

  // Sorted mostly left to right (a little by height so ties break the same way), then, slice by slice, top to bottom:
  // the n-th slice of the triangle becomes the n-th slice of the word, so neighbours stay neighbours on the way.
  function order(arr, K) {
    for (var i = 0; i < arr.length; i++) arr[i].k = arr[i].x + arr[i].y * 0.06 + (Math.random() - .5) * 5;
    arr.sort(function (a, b) { return a.k - b.k; });
    var n = arr.length;
    for (var c = 0; c < K; c++) {
      var lo = Math.floor(c * n / K), hi = Math.floor((c + 1) * n / K);
      var sl = arr.slice(lo, hi).sort(function (a, b) { return a.y - b.y; });
      for (var j = 0; j < sl.length; j++) arr[lo + j] = sl[j];
    }
  }

  // The flow: each point leaves where it is and travels along a soft curve (it swells outwards and draws in) to its
  // place in the other drawing. Left to right, like the arrow's flight. Where the new drawing needs more points, the
  // existing ones split (a new point is born out of one and fades in); where it needs fewer, they merge and fade out.
  // The other drawing's places and the order the points leave in, worked out while nothing happens: at the press
  // only the flights are set up (working them out then froze a frame — it read as lag).
  var PRE = null, preTimer = 0;
  function schedulePre(ms) {
    clearTimeout(preTimer);
    preTimer = setTimeout(function () { (window.requestIdleCallback || function (f) { f(); })(precompute); }, ms);
  }
  function precompute() {
    var other = mode === "mark" ? "word" : "mark";
    if (other === "word" && !(WM.complete && WM.naturalWidth)) { schedulePre(800); return; }
    if (performance.now() / 1000 - launchAt < MORPH + 0.3) { schedulePre(600); return; }
    var keepMode = mode, keepBox = BOX, keepMark = MARK;
    mode = other;
    var t = targets(), box = BOX, mark = MARK;
    mode = keepMode; BOX = keepBox; MARK = keepMark;
    var tg = [], gaps = [];
    for (var i = 0; i < t.length; i++) (t[i].arrow ? gaps : tg).push(t[i]);
    var src = parts.filter(function (p) { return !p.gap && !p.dead; });
    order(src, 180); order(tg, 180);
    PRE = { mode: other, tg: tg, gaps: gaps, src: src, box: box, mark: mark, n: parts.length, W: W, H: H };
  }
  function morphTo() {
    if (mode === "mark" && !(WM.complete && WM.naturalWidth)) return; // the wordmark isn't loaded yet: just the flash
    var next = mode === "mark" ? "word" : "mark", now = performance.now() / 1000;
    var pre = PRE && PRE.mode === next && PRE.W === W && PRE.H === H && PRE.n === parts.length ? PRE : null;
    PRE = null;
    mode = next;
    gathered = false; settleT = 0;
    var tg, gaps, src;
    if (pre) { tg = pre.tg; gaps = pre.gaps; src = pre.src; BOX = pre.box; MARK = pre.mark; }
    else {
      var t = targets();
      tg = []; gaps = [];
      for (var i = 0; i < t.length; i++) (t[i].arrow ? gaps : tg).push(t[i]);
      src = parts.filter(function (p) { return !p.gap && !p.dead; });
      order(src, 180); order(tg, 180);
    }
    schedulePre((MORPH + 0.4) * 1000);
    if (!src.length || !tg.length) { build(); return; }
    var ns = src.length, nt = tg.length, used = new Uint8Array(ns), out = [];
    var C = { x: (BOX.x0 + BOX.x1) / 2, y: (BOX.y0 + BOX.y1) / 2 };
    for (var j = 0; j < nt; j++) {
      var s = src[Math.min(ns - 1, Math.floor(j * ns / nt))], si2 = Math.min(ns - 1, Math.floor(j * ns / nt)), q = tg[j], p;
      if (!used[si2]) { used[si2] = 1; p = s; p.born = 0; }
      else { p = particle(q, s.x, s.y, 0, 0, 0); p.white = s.white; p.dim = s.dim; p.born = 1; p.glow = s.glow; }
      flow(p, q, now, j / nt, C);
      out.push(p);
    }
    for (var k = 0; k < ns; k++) if (!used[k]) {
      var p2 = src[k], q2 = tg[Math.min(nt - 1, Math.floor(k * nt / ns))];
      flow(p2, q2, now, k / ns, C); p2.die = 1; p2.born = 0;
      out.push(p2);
    }
    // The arrow's void (mark only): points that are never drawn, already in place.
    for (var g = 0; g < gaps.length; g++) out.push(particle(gaps[g], gaps[g].x, gaps[g].y, 0, 0, 0));
    parts = out;
  }
  function flow(p, q, now, rank, C) {
    p.fx = p.x; p.fy = p.y; p.tx = q.x; p.ty = q.y; p.nwhite = !!q.white;
    // Off at once (a short sweep left to right), a soft landing.
    p.m0 = now + 0.02 + rank * 0.3 + Math.random() * 0.1;
    p.md = 0.5 + Math.random() * 0.25;
    var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
    // The bow: outwards from the drawing's centre, more for points that travel further.
    var mx = (p.x + q.x) / 2 - C.x, my = (p.y + q.y) / 2 - C.y, md = Math.sqrt(mx * mx + my * my) || 1;
    var bow = (0.15 + Math.random() * 0.3) * Math.min(200, d * 0.45 + 24);
    p.bx = mx / md * bow; p.by = my / md * bow;
    p.vx = p.vy = 0; p.smoke = 0; p.delay = 0; p.rt = 0;
  }

  var started = performance.now() / 1000;
  // ?fps in the address: how smooth the change is (frame times from a press until 3 s later, to the console).
  var FPS = /[?&]fps\b/.test(location.search) ? [] : null;
  function frame(now) {
    if (FPS && launchAt > 0) {
      var since = now / 1000 - launchAt;
      if (since >= 0 && since < 3) FPS.push(now - last);
      else if (since >= 3 && FPS.length) {
        var sum = FPS.reduce(function (a, b) { return a + b; }, 0), worst = Math.max.apply(null, FPS);
        console.log("iTRIQ fps: " + (1000 * FPS.length / sum).toFixed(1) + " media, peor fotograma " + worst.toFixed(1) + " ms, " + parts.length + " puntos");
        FPS = [];
      }
    }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = now / 1000 - started, sec = now / 1000;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var la = sec - launchAt;
    var idle = sec - mouse.moved;
    mouse.energy = Math.max(0, mouse.energy - dt * (idle > 0.25 ? 2.2 : 0.6));
    if (idle > 0.08) mouse.speed *= Math.pow(0.02, dt);
    var hazy = mouse.energy > 1;

    // Calm pointer and focus (resting on the mark) and rest (resting anywhere on the first screen).
    var pushT = idle > 0.5 ? 0 : Math.max(0, Math.min(1, (mouse.speed - 80) / 700));
    pushK += (pushT - pushK) * Math.min(1, dt * (pushT > pushK ? 10 : 3));
    var over = mouse.x > BOX.x0 && mouse.x < BOX.x1 && mouse.y > BOX.y0 && mouse.y < BOX.y1;
    hero.style.cursor = over ? "pointer" : "";
    // The sharp drawing (the triangle or the wordmark): once every point has gathered and while the pointer stays
    // away. The pointer arriving breaks it into points with a small shiver around it.
    // Over it, with a margin before the pointer counts as gone again (no breaking up and rebuilding at its edge).
    var OM = wasOverDraw ? 26 : 0;
    var overDraw = mode === "word"
      ? mouse.x > BOX.x0 - OM && mouse.x < BOX.x1 + OM && mouse.y > BOX.y0 - OM && mouse.y < BOX.y1 + OM
      : mouse.x > -999 && nearMark(mouse.x, mouse.y, OM + 4);
    // The pointer moving over it breaks it into points; resting on it (or going) lets it rebuild.
    var stirring = overDraw && idle < 0.3;
    if (stirring) lastOverDraw = sec;
    if (stirring && !wasStirring && crisp > 0.3) {
      for (var sh = 0; sh < parts.length; sh++) {
        var pp = parts[sh], sdx = pp.x - mouse.x, sdy = pp.y - mouse.y, sd = Math.sqrt(sdx * sdx + sdy * sdy) || 1;
        var kk = Math.max(0, 1 - sd / 280);
        if (kk <= 0) continue;
        pp.vx += ((Math.random() - 0.5) * 2.6 + sdx / sd * 1.1) * kk;
        pp.vy += ((Math.random() - 0.5) * 2.6 + sdy / sd * 1.1) * kk;
      }
    }
    wasOverDraw = overDraw; wasStirring = stirring;
    // The sharp picture belongs to one drawing: when the points leave for the other one it fades out where it was,
    // and only then does the new drawing's picture take its place.
    if (crisp <= 0) crispOf = mode;
    if (crispOf === mode && (crisp <= 0 || gathered)) {
      var ms = MARK.scale;
      CP = mode === "word" ? { x: BOX.x0, y: BOX.y0, w: BOX.x1 - BOX.x0, h: BOX.y1 - BOX.y0 }
                           : { x: MARK.ox - 6 * ms, y: MARK.oy - 6 * ms, w: 132 * ms, h: 152 * ms };
    }
    var crispT = crispOf === mode && gathered && la > MORPH + 0.15 && !stirring && sec - lastOverDraw > 0.6 &&
      (mode === "mark" || (WM2.complete && WM2.naturalWidth)) ? 1 : 0;
    // Even ramps: into the sharp drawing in 0.9 s, back to points in 0.35 s (in 0.14 s at a press, under the flash).
    crisp = crispT ? Math.min(1, crisp + dt / 0.9) : Math.max(0, crisp - dt / (la >= 0 && la < 0.5 ? 0.14 : 0.35));
    // Never a dip in the light (two half-faded pictures read as a flicker): the points stay lit while the drawing
    // comes into focus under them, and only then go; breaking up, the points light first and the drawing goes after.
    var logoA = smooth(0.12, 0.85, crisp);
    var pointsK = 1 - smooth(0.55, 1, crisp);
    var calm = la > MORPH && t > 2.4;
    var focusT = over && idle > 0.5 && calm ? 1 : 0;
    focus += (focusT - focus) * Math.min(1, dt * (focusT ? 2.4 : 4));
    var restT = mouse.x > -999 && idle > 1.5 && calm && t > 3 && window.scrollY < H * 0.25 ? 1 : 0;
    rest += (restT - rest) * Math.min(1, dt * (restT ? 1.1 : 5));
    // While the lights are down the canvas sits over the words too, so its shade dims them as well (the mark,
    // drawn after the shade, stays lit).
    var up = focus > 0.01 || rest > 0.01;
    if (up !== raised) { raised = up; cv.classList.toggle("over", up); }

    LIGHT = document.documentElement.getAttribute("data-theme") === "light"; ADD = LIGHT ? "source-over" : "lighter";
    // ── Stars (screen blend).
    ctx.globalCompositeOperation = ADD;
    var lx = mouse.x > -999 ? (mouse.x - W / 2) / W : 0, ly = mouse.y > -999 ? (mouse.y - H / 2) / H : 0;
    look.x += (lx - look.x) * Math.min(1, dt * 2.5); look.y += (ly - look.y) * Math.min(1, dt * 2.5);
    var fov = Math.max(W, H) * 0.5, scx = W / 2, scy = H * 0.48, starsIn = Math.min(1, Math.max(0, (t - 0.6) / 2));
    for (var s2 = 0; s2 < stars.length; s2++) {
      var st0 = stars[s2];
      st0.z -= 0.015 * dt;
      if (st0.z < 0.04) { st0.x = Math.random() * 2 - 1; st0.y = Math.random() * 2 - 1; st0.z = 1; continue; }
      var px = scx + st0.x / st0.z * fov * 0.5 - look.x * 50 / st0.z, py = scy + st0.y / st0.z * fov * 0.5 - look.y * 34 / st0.z;
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) { st0.z = 0; continue; }
      var al = Math.min(1, (1 - st0.z) * 1.3) * 0.5 * starsIn;
      if (al < 0.01) continue;
      var r0 = Math.max(0.5, (1 - st0.z) * 1.5);
      ctx.fillStyle = (LIGHT ? "rgba(17,19,23," : "rgba(210,255,240,") + (al * (0.55 + 0.45 * Math.sin(t * 1.6 + s2))) + ")";
      ctx.fillRect(px - r0 / 2, py - r0 / 2, r0, r0);
    }

    // ── House lights down: resting on the mark dims everything else; resting on the first screen, a little.
    var shade = Math.max(0.62 * focus, 0.42 * rest);
    if (shade > 0.01) {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = (LIGHT ? "rgba(245,246,248," : "rgba(0,0,0,") + shade + ")";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = ADD;

    // The pointer is a stage light: a soft pool of light where it goes (it fades while focusing or resting).
    var pool = 1 - Math.max(focus, rest);
    if (mouse.x > -999 && pool > 0.02) {
      var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 160);
      g.addColorStop(0, "rgba(0,235,163," + (0.10 * pool) + ")"); g.addColorStop(1, "rgba(0,235,163,0)");
      ctx.fillStyle = g; ctx.fillRect(mouse.x - 160, mouse.y - 160, 320, 320);
    }

    var intro = t < 1.4; // the dots gather into the mark quickly (it took 3.2 s and read as slow)
    for (var bk = 0; bk < BK.length; bk++) BK[bk].length = 0;
    // With tens of thousands of points only one in PUFF draws a haze puff (bigger and denser to make up for it).
    var PUFF = Math.max(1, Math.round(parts.length / 5000)), PUFFS = PUFF > 1 ? 1.35 : 1, PUFFA = Math.min(3, 0.55 * PUFF + 0.45);
    // The press: a short white haze glows off the points (the flash), then clears while they flow.
    var flashH = la >= 0 && la < 0.75 ? (la < 0.07 ? la / 0.07 : Math.pow(1 - (la - 0.07) / 0.68, 2)) : 0;
    var dead = 0, spread = 0, homeN = 0; // how far the farthest point is from its place; how many are measured
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (t < p.delay) { spread = 1e9; continue; }
      if (p.gap) continue; // the arrow is a void: it is drawn as pure light when the mark is pressed
      if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 1.1);
      var fl = 0, fade = 1;
      if (p.md) {
        // On its way to the other drawing.
        var u = (sec - p.m0) / p.md;
        if (u >= 1) {
          p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; p.md = 0; p.born = 0; p.rt = 0;
          if (p.die) { p.dead = 1; dead++; continue; }
        } else {
          if (u > 0) {
            // Quick off the mark, gentle into place (an ease-in start read as a lag after the press).
            var e = 1 - Math.pow(1 - u, 3), sw = Math.sin(Math.PI * e);
            var ex = p.tx, ey = p.ty;
            if (p.rt) { var rg = retarget(p, sec); ex = rg.x; ey = rg.y; if (rg.done) p.rt = 0; }
            p.x = p.fx + (ex - p.fx) * e + p.bx * sw; p.y = p.fy + (ey - p.fy) * e + p.by * sw;
            fl = Math.sin(Math.PI * u);
            if (u > 0.5 && p.white !== p.nwhite) p.white = p.nwhite;
            if (u > 0.5) p.dim = mode === "word" && !p.white ? 0.5 : 1;
          }
          if (p.born) fade = Math.max(0, Math.min(1, u * 2.5));
          if (p.die) fade = Math.max(0, Math.min(1, (1 - u) * 2));
        }
      }
      if (!p.md) {
        // Spring home: silky during the intro, weak while the pointer sweeps, weaker still for haze; when the pointer
        // rests, the mark rebuilds itself.
        var k = intro ? 8 : (idle < 0.3 && mouse.speed > 300 ? 1.6 : 9);
        k *= 1 - 0.9 * p.smoke;
        p.vx += (p.tx - p.x) * k * dt; p.vy += (p.ty - p.y) * k * dt;
        // The pointer sweeps them aside: a push away from it plus a drag along the way it moves.
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy, R = 70 + Math.min(70, mouse.speed * 0.03);
        if (d2 < R * R && pushK > 0.01) {
          var dd = Math.sqrt(d2) || 1, near = 1 - dd / R, sp = mouse.speed || 1;
          var f = near * (900 + Math.min(2600, sp * 0.9)) * dt * pushK;
          p.vx += (dx / dd * 0.6 + mouse.vx / sp * 0.8) * f;
          p.vy += (dy / dd * 0.6 + mouse.vy / sp * 0.8) * f;
          if (hazy) p.smoke = Math.min(1, p.smoke + near * dt * (2 + mouse.energy));
        }
        // Haze drifts and curls upwards, then condenses back into light once things calm down.
        if (p.smoke > 0) {
          p.vx += Math.sin(p.tw * 0.7 + p.y * 0.013) * p.smoke * dt * 18;
          p.vy += (Math.cos(p.tw * 0.5 + p.x * 0.011) * 10 - 14) * p.smoke * dt;
          if (idle > 0.6) p.smoke = Math.max(0, p.smoke - dt * 0.45);
        }
        var damp = Math.pow(p.smoke > 0.3 ? 0.02 : (intro ? 0.004 : 0.0009), dt);
        p.vx *= damp; p.vy *= damp;
        p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
        var hx = p.x - p.tx, hy = p.y - p.ty, he = (hx < 0 ? -hx : hx) + (hy < 0 ? -hy : hy);
        if (he > spread) spread = he;
        homeN++;
      } else spread = 1e9;
      p.tw += dt * 3;
      var a = (0.62 + 0.26 * Math.sin(p.tw)) * p.a;
      if (mode === "word" || p.dim < 1) a = p.white ? Math.min(1, a * 1.18 + 0.12) : a * p.dim; // letters lead, the «i» dot sits back
      // In the pointer's light: brighter, whiter (not while focusing: then the mark glows saturated green).
      var ldx = p.x - mouse.x, ldy = p.y - mouse.y, lit = Math.max(0, 1 - Math.sqrt(ldx * ldx + ldy * ldy) / 150) * (1 - focus);
      a = Math.min(1, a + lit * 0.6 * (0.4 + 0.6 * pushK) + p.glow * 0.9 + focus * 0.45 + fl * 0.4) * fade;
      // Haze: stirred by the pointer, the flash's glow, and a faint trail behind the points in flight.
      var hz = p.smoke > 0.05 ? 0.09 * p.smoke : 0;
      if (flashH > 0) hz = Math.max(hz, 0.05 * flashH);
      else if (fl > 0.2 && i % (PUFF * 3) === 0) hz = Math.max(hz, 0.022 * fl);
      if (hz > 0 && i % PUFF === 0) {
        var size = (p.s + 14 + (p.smoke > 0.05 ? p.smoke * 46 : 18 + fl * 20)) * PUFFS;
        ctx.globalAlpha = Math.min(1, (hz + lit * 0.06 * p.smoke) * p.a * PUFFA * fade * pointsK);
        ctx.drawImage(LIGHT ? puffL : puff, p.x - size / 2, p.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
      if (p.smoke > 0.05) a *= 1 - p.smoke;
      a *= pointsK;
      if (a > 0.02) {
        // Batched by colour and brightness: one path per bucket instead of a fill per point.
        var sz = p.s * (1 + focus * 0.35 + p.glow * 0.5 + fl * 0.3);
        var cls = p.glow > 0.35 || lit > 0.35 || fl > 0.3 ? 1 : (p.white ? 2 : 0);
        BK[cls * 9 + Math.min(8, Math.round(a * 8))].push(p.x - sz / 2, p.y - sz / 2, sz);
      }
    }
    if (dead) parts = parts.filter(function (q) { return !q.dead; });
    // Gathered: every point within a pixel of its place for a moment; scattered again once one strays 5 px.
    if (homeN && spread < 1.2) settleT += dt; else settleT = 0;
    if (settleT > 0.12) gathered = true; else if (!homeN || spread > 5) gathered = false;

    // Draw the points, bucket by bucket.
    // Painted over, not added, and always the brand's own green (#00EBA3): light added on light turned the dense
    // green into cyan, worst with the house lights down.
    var CL = LIGHT ? ["0,178,122", "17,19,23", "17,19,23"] : ["0,235,163", "225,255,245", Math.round(228 + focus * 27) + "," + Math.round(234 + focus * 21) + "," + Math.round(240 + focus * 15)];
    ctx.globalCompositeOperation = "source-over";
    for (var bc = 0; bc < BK.length; bc++) {
      var arr = BK[bc]; if (!arr.length) continue;
      ctx.fillStyle = "rgba(" + CL[Math.floor(bc / 9)] + "," + ((bc % 9) / 8).toFixed(3) + ")";
      ctx.beginPath();
      for (var q = 0; q < arr.length; q += 3) ctx.rect(arr[q], arr[q + 1], arr[q + 2], arr[q + 2]);
      ctx.fill();
      if (bc === BK.length - 1) ctx.globalCompositeOperation = ADD;
    }
    // ── The sharp drawing over the points it was built from (in the same place, drawn after the house lights).
    var cr = logoA > 0.003 && CP ? crispCanvases(crispOf, CP.w, CP.h) : null;
    if (cr) {
      // It comes into focus as it appears (out of focus → sharp, like a lens pulling focus): the soft copy under the
      // sharp one, which takes over; the soft one stays full until the sharp one is nearly there (no dip in light).
      var bw = CP.w, bh = CP.h, pd = cr.pad / DPR, sk = smooth(0.3, 1, logoA);
      var softA = logoA * (1 - smooth(0.7, 1, sk));
      // The triangle keeps a faint halo of its own light, which swells while the pointer rests on it (house lights
      // down), as its points glowed.
      var haloA = crispOf === "mark" ? logoA * sk * (0.16 + 0.5 * focus) : 0;
      if (haloA > 0.003) { ctx.globalCompositeOperation = ADD; ctx.globalAlpha = haloA; ctx.drawImage(cr.blur, CP.x - pd, CP.y - pd, bw + pd * 2, bh + pd * 2); }
      ctx.globalCompositeOperation = "source-over";
      if (softA > 0.003) { ctx.globalAlpha = softA; ctx.drawImage(cr.blur, CP.x - pd, CP.y - pd, bw + pd * 2, bh + pd * 2); }
      ctx.globalAlpha = logoA * sk;
      ctx.drawImage(cr.sharp, CP.x, CP.y, bw, bh);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = ADD;
    }
    // ── Puuum: a soft bloom of light floods the whole stage from the drawing, then ebbs away.
    if (A && la >= 0 && la < 1.1) {
      var F = la < 0.07 ? la / 0.07 : Math.pow(Math.max(0, 1 - (la - 0.07) / 1.03), 2.2);
      var fx = A.ox + 40 * A.scale, fy = A.oy + 70 * A.scale, fr = Math.max(W, H) * (0.9 + la * 0.5);
      var fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      if (LIGHT) { fg.addColorStop(0, "rgba(0,235,163," + (0.32 * F) + ")"); fg.addColorStop(0.18, "rgba(0,235,163," + (0.2 * F) + ")"); }
      else { fg.addColorStop(0, "rgba(235,255,248," + (0.75 * F) + ")"); fg.addColorStop(0.18, "rgba(150,255,215," + (0.35 * F) + ")"); }
      fg.addColorStop(0.5, "rgba(0,235,163," + (0.12 * F) + ")"); fg.addColorStop(1, "rgba(0,235,163,0)");
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    }
    // ── The arrow as light: it appears out of focus and very bright, comes into focus, glows, and fades as it drifts
    // forward, defocusing again — like a lens pulling focus on a light source.
    if (A && A.arrow && la >= 0 && la < 1.3) {
      var I = la < 0.18 ? la / 0.18 : (la < 0.55 ? 1 : Math.max(0, 1 - (la - 0.55) / 0.75));
      I = I * I * (3 - 2 * I);
      var focusPull = la < 0.45 ? 1 - la / 0.45 : Math.min(1, (la - 0.45) / 0.85); // blurry → sharp → blurry
      var drift = la > 0.45 ? Math.pow((la - 0.45) / 0.85, 2) * 26 : 0;            // mark units to the right
      var px0 = function (q) { return A.ox + (Math.max(q[0], 4.5) + drift) * A.scale; };
      var arrowPath = function () {
        ctx.beginPath();
        GEOM.arrow.forEach(function (q, k) { var x = px0(q), y = A.oy + q[1] * A.scale; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath();
      };
      var blur = (6 + focusPull * 26) * A.scale / 3;
      ctx.save();
      if (canFilter) {
        ctx.filter = "blur(" + (blur * 2.6).toFixed(1) + "px)"; ctx.fillStyle = "rgba(0,235,163," + I + ")"; arrowPath(); ctx.fill(); ctx.fill();
        ctx.filter = "blur(" + blur.toFixed(1) + "px)"; ctx.fillStyle = (LIGHT ? "rgba(0,185,128," : "rgba(235,255,248,") + I + ")"; arrowPath(); ctx.fill();
        ctx.filter = "blur(" + (blur * 0.6).toFixed(1) + "px)"; ctx.fillStyle = (LIGHT ? "rgba(0,120,85," : "rgba(255,255,255,") + (I * (1 - focusPull * 0.5)) + ")"; arrowPath(); ctx.fill();
        ctx.filter = "none";
      } else {
        ctx.shadowColor = "rgba(0,235,163," + I + ")"; ctx.shadowBlur = blur * 3; ctx.fillStyle = "rgba(235,255,248," + (0.85 * I) + ")"; arrowPath(); ctx.fill();
        ctx.shadowColor = "rgba(255,255,255," + I + ")"; ctx.shadowBlur = blur; arrowPath(); ctx.fill();
      }
      ctx.restore();
      // Its light spills onto the stage.
      var bx = px0([57.5]) - 20 * A.scale, by = A.oy + 70 * A.scale, br = 90 * A.scale;
      ctx.globalAlpha = 0.35 * I; ctx.drawImage(LIGHT ? puffL : puff, bx - br, by - br * 0.6, br * 2, br * 1.2); ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(frame);
  }

  // Pressing the mark: the flash, then the flow into the other drawing (ignored while a flow is still running).
  window.iTRIQBurst = function () {
    var now = performance.now() / 1000;
    if (now - launchAt < MORPH) return;
    launchAt = now;
    A = { ox: MARK.ox, oy: MARK.oy, scale: MARK.scale, arrow: mode === "mark" };
    if (!A.arrow) { A.ox = (BOX.x0 + BOX.x1) / 2 - 40 * MARK.scale; A.oy = (BOX.y0 + BOX.y1) / 2 - 70 * MARK.scale; }
    // The flash lights every point; a moment later they start to flow.
    for (var i = 0; i < parts.length; i++) { parts[i].glow = 1; parts[i].smoke = 0; }
    setTimeout(morphTo, 110);
  };

  hero.addEventListener("pointermove", function (e) {
    var h = hero.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top, t = performance.now() / 1000;
    var dt = Math.max(0.008, t - (mouse.moved || t));
    if (mouse.x > -999 && dt < 0.2) {
      var vx = (x - mouse.x) / dt, vy = (y - mouse.y) / dt;
      mouse.vx = mouse.vx * 0.6 + vx * 0.4; mouse.vy = mouse.vy * 0.6 + vy * 0.4;
      mouse.speed = Math.sqrt(mouse.vx * mouse.vx + mouse.vy * mouse.vy);
      if (mouse.speed > 1100) mouse.energy = Math.min(4, mouse.energy + (mouse.speed - 1100) / 1100 * dt * 8);
    }
    mouse.x = x; mouse.y = y; mouse.moved = t;
  });
  hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
  window.addEventListener("scroll", function () { mouse.moved = performance.now() / 1000; }, { passive: true });
  hero.addEventListener("click", function (e) {
    if (stage.contains(e.target) || e.target.closest("a,button")) return;
    var h = hero.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top;
    if (x > BOX.x0 && x < BOX.x1 && y > BOX.y0 && y < BOX.y1) stage.click();
  });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(relayout, 150); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    started = performance.now() / 1000;
    build(); requestAnimationFrame(frame);
    schedulePre(3800);
  });
})();
