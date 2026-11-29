/* AUD-1: a real waveform, drawn as iTRIQ's audio editor draws it.
   The data is our own 12-bar house loop (128 BPM, synthesised for the site, no third-party music), analysed with
   the app's method: peaks per 10 ms, and three bands (one-pole low-passes at 180 Hz and 2.2 kHz), each against its
   own mean × 2.2. Drawing: peaks pooled by their maximum, bands by their mean, each moment's energy against its
   ±0.4 s surroundings; the coloured core (bass red, mids green, highs blue, a full mix magenta), its glow, the level
   in white and the peaks in the accent — the same layers and alphas as AudioEditorView.drawWave. */
(function () {
  var box = document.querySelector(".u-disp.wave");
  if (!box || !window.atob) return;
  var DATA = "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";
  var PER_SEC = 100, LOOP = 22.5, VISIBLE = 12, PLAY_AT = 0.32;
  var raw = atob(DATA), n = Math.min(raw.length / 4 | 0, Math.round(LOOP * PER_SEC));
  var PK = new Float32Array(n), BL = new Float32Array(n), BM = new Float32Array(n), BH = new Float32Array(n);
  for (var i = 0; i < n; i++) {
    PK[i] = raw.charCodeAt(i * 4) / 255; BL[i] = raw.charCodeAt(i * 4 + 1) / 255;
    BM[i] = raw.charCodeAt(i * 4 + 2) / 255; BH[i] = raw.charCodeAt(i * 4 + 3) / 255;
  }
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  box.appendChild(cv);
  var unit = box.closest(".unit");
  var strip = null, W = 0, H = 0, DPR = 1, pxPerSec = 1, pos = 6, running = false, last = 0, raf = 0, power = 0;

  // WaveColor.rgbFast: the hue from each band's share, full saturation, brightness from the loudness.
  var C1 = Math.cos(2 * Math.PI / 3), S1 = Math.sin(2 * Math.PI / 3), C2 = Math.cos(4 * Math.PI / 3), S2 = Math.sin(4 * Math.PI / 3);
  function rgb(l, m, h) {
    var total = Math.max(l + m + h, 0.0001), pl = l / total, pm = m / total, ph = h / total;
    var vx = pl + pm * C1 + ph * C2, vy = pm * S1 + ph * S2;
    var hue = Math.atan2(vy, vx) / (2 * Math.PI); if (hue < 0) hue += 1;
    if (Math.hypot(vx, vy) < 0.1) hue = 0.88;
    var b = 0.45 + 0.55 * Math.pow(Math.min(1, (l + m + h) / 1.5), 0.8);
    var hh = hue * 6, k = Math.floor(hh) % 6, f = hh - Math.floor(hh), q = b * (1 - f), t = b * f;
    return k === 0 ? [b, t, 0] : k === 1 ? [q, b, 0] : k === 2 ? [0, b, t] : k === 3 ? [0, q, b] : k === 4 ? [t, 0, b] : [b, 0, q];
  }

  // The whole loop rasterised once at this size (columns of nested runs), then slid under the play position.
  function build() {
    W = box.clientWidth; H = box.clientHeight;
    if (W < 2 || H < 2) return false;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    pxPerSec = W * DPR / VISIBLE;
    var cols = Math.ceil(LOOP * pxPerSec), rows = cv.height, midPx = rows / 2, full = Math.max(1, midPx - 4 * DPR);
    var perCol = PER_SEC / pxPerSec, k = Math.max(1, Math.ceil(perCol * 2)), kb = Math.max(Math.ceil(perCol * 2), 1);
    var np = Math.ceil(n / k), pk = new Float32Array(np);
    for (var i = 0; i < n; i++) { var p = (i / k) | 0; if (PK[i] > pk[p]) pk[p] = PK[i]; }
    var nb = Math.ceil(n / kb), pl = new Float32Array(nb), pm = new Float32Array(nb), ph = new Float32Array(nb), cnt = new Float32Array(nb);
    for (i = 0; i < n; i++) { var q = (i / kb) | 0; pl[q] += BL[i]; pm[q] += BM[i]; ph[q] += BH[i]; cnt[q]++; }
    for (q = 0; q < nb; q++) if (cnt[q]) { pl[q] /= cnt[q]; pm[q] /= cnt[q]; ph[q] /= cnt[q]; }
    // Each moment against its surroundings (±0.4 s), around the loop.
    var win = Math.max(1, Math.floor(0.4 * PER_SEC / kb)), energy = new Float32Array(nb), contrast = new Float32Array(nb);
    for (q = 0; q < nb; q++) energy[q] = pl[q] + pm[q] + ph[q];
    for (q = 0; q < nb; q++) {
      var s = 0;
      for (var d = -win; d <= win; d++) s += energy[(q + d + nb) % nb];
      var mean = s / (2 * win + 1);
      contrast[q] = mean > 1e-4 ? energy[q] / mean : 1;
    }
    function lerp(a, x) {
      var len = a.length, i0 = Math.floor(x), f = x - i0;
      var v0 = a[((i0 % len) + len) % len], v1 = a[(((i0 + 1) % len) + len) % len];
      return v0 + (v1 - v0) * f;
    }
    var amps = new Float32Array(cols), cores = new Float32Array(cols), colors = new Array(cols);
    for (var c = 0; c < cols; c++) {
      var tm = (c + 0.5) / pxPerSec;
      var v = lerp(pk, tm * PER_SEC / k - 0.5);
      var pa = Math.min(1, v) * full;
      amps[c] = pa;
      var bp = tm * PER_SEC / kb - 0.5;
      var l = lerp(pl, bp), m = lerp(pm, bp), h = lerp(ph, bp);
      var ct = Math.min(Math.max(lerp(contrast, bp), 0.3), 2.5);
      var en = Math.min(1, (l + m + h) / 1.5);
      cores[c] = Math.max(0.5, Math.min(pa, Math.min(1, 0.62 * Math.pow(en, 0.7) * Math.pow(ct, 1.4)) * full));
      colors[c] = rgb(l, m, h);
    }
    var off = document.createElement("canvas"); off.width = cols; off.height = rows;
    var oc = off.getContext("2d"), img = oc.createImageData(cols, rows), px = img.data;
    var accent = [0, 0.922, 0.639], white = [1, 1, 1], spread = Math.round(DPR);
    function fill(x, from, to, r, g, b, a) {
      var y0 = Math.max(0, Math.round(from)), y1 = Math.min(rows, Math.round(to));
      for (var y = y0; y < y1; y++) { var o = (y * cols + x) * 4; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = a; }
    }
    for (c = 0; c < cols; c++) {
      var glow = 0;
      for (var cx = Math.max(0, c - spread); cx <= Math.min(cols - 1, c + spread); cx++) glow = Math.max(glow, cores[cx]);
      var layers = [[cores[c], colors[c], 1], [glow * 1.2, colors[c], 0.16], [amps[c], white, 0.14], [amps[c], accent, 0.08]];
      var radii = [cores[c], glow * 1.2, amps[c]].sort(function (a, b) { return a - b; });
      var inner = 0;
      for (var ri = 0; ri < radii.length; ri++) {
        var r = radii[ri];
        if (r <= inner) continue;
        var dr = 0, dg = 0, db = 0, da = 0;
        for (var li = 0; li < layers.length; li++) {
          var ly = layers[li];
          if (ly[0] <= inner) continue;
          var a = ly[2];
          dr = ly[1][0] * a + dr * (1 - a); dg = ly[1][1] * a + dg * (1 - a); db = ly[1][2] * a + db * (1 - a); da = a + da * (1 - a);
        }
        var A = da > 0 ? da : 1;
        var R = Math.round(dr / A * 255), G = Math.round(dg / A * 255), Bc = Math.round(db / A * 255), Al = Math.round(da * 255);
        fill(c, midPx - r, midPx - inner, R, G, Bc, Al);
        fill(c, midPx + inner, midPx + r, R, G, Bc, Al);
        inner = r;
      }
    }
    oc.putImageData(img, 0, 0);
    strip = off;
    return true;
  }

  // The loop under the play position: what has played full, what is coming a step back, the line in white.
  function draw() {
    if (!strip) return;
    var w = cv.width, h = cv.height, cols = strip.width, playX = Math.round(w * PLAY_AT);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var head = pos * pxPerSec, x0 = head - playX;
    function slice(from, to, alpha) {
      ctx.globalAlpha = alpha * (0.25 + 0.75 * power);
      var sx = ((from + x0) % cols + cols) % cols, x = from;
      while (x < to) {
        var run = Math.min(to - x, cols - sx);
        ctx.drawImage(strip, sx, 0, run, h, x, 0, run, h);
        x += run; sx = 0;
      }
    }
    slice(0, playX, 1);
    slice(playX, w, 0.55);
    ctx.globalAlpha = 1;
    var ink = document.documentElement.getAttribute("data-theme") === "light" ? "17,19,23" : "255,255,255"; // light mode: dark ink
    ctx.fillStyle = "rgba(" + ink + ",.09)";
    ctx.fillRect(0, Math.round(h / 2), w, Math.max(1, Math.round(DPR * 0.5)));
    ctx.fillStyle = "rgba(" + ink + "," + (0.35 + 0.6 * power).toFixed(3) + ")";
    ctx.fillRect(playX, 0, Math.max(1, Math.round(DPR)), h);
  }

  function tick(t) {
    raf = 0;
    var dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    var target = unit && unit.classList.contains("on") ? 1 : 0;
    power += (target - power) * Math.min(1, dt * 5);
    if (running && !still) pos = (pos + dt) % LOOP;
    draw();
    if ((running && !still) || Math.abs(target - power) > 0.01) raf = requestAnimationFrame(tick);
    else { power = target; draw(); last = 0; }
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function setRunning(on) { running = on; kick(); }

  if (build()) { power = 0; draw(); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { en.forEach(function (e) { setRunning(e.isIntersecting && (!unit || unit.classList.contains("on"))); }); }).observe(box);
  } else setRunning(true);
  if (unit && "MutationObserver" in window) {
    new MutationObserver(function () { setRunning(unit.classList.contains("on")); }).observe(unit, { attributes: true, attributeFilter: ["class"] });
  }
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (box.clientWidth !== W || box.clientHeight !== H) { if (build()) draw(); } }, 150);
  });
})();
