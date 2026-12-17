/* Action redesign mockups: the shared kit. Plain script (no modules, so the pages open from file://).
   One clock drives every phone, so a page can be frozen at any moment (window.__freeze(t)) for screenshots,
   and reduced motion shows each scene's still. */
(function () {
  "use strict";
  const AR = (window.AR = window.AR || {});
  const phones = [];
  let frozen = null;
  const t0 = performance.now();
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Every piece of canvas text goes through AR.text so the gallery check can read its size and content. */
  window.__canvasText = window.__canvasText || new Map();
  AR.text = function (ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    const w = o.weight || 800;
    const st = o.stretch || "normal";
    ctx.font = `${w} ${size}px Archivo, system-ui, sans-serif`;
    if ("fontStretch" in ctx) ctx.fontStretch = st === "wide" ? "expanded" : "normal";
    ctx.textAlign = o.align || "center";
    ctx.textBaseline = o.base || "middle";
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur == null ? 12 : o.blur; }
    if (o.stroke) { ctx.lineWidth = o.strokeW || 4; ctx.strokeStyle = o.stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || "#EEF2FF";
    ctx.fillText(s, x, y);
    ctx.restore();
    const k = s + "@" + Math.round(size);
    if (!window.__canvasText.has(k)) window.__canvasText.set(k, { s, size });
  };

  AR.tok = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  AR.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  AR.lerp = (a, b, k) => a + (b - a) * k;
  AR.ease = (k) => { k = AR.clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  AR.easeOut = (k) => { k = AR.clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); };
  AR.seg = (t, a, b) => AR.clamp((t - a) / (b - a), 0, 1);
  /* Seeded random so every frame and both phone sizes draw the same world. */
  AR.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  };
  AR.hexA = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  /* A phone at its exact CSS size: the 60 px game header, the arena canvas and an overlay layer for HUD pills. */
  AR.phone = function (mount, spec) {
    const W = spec.w, H = spec.h;
    const wrap = document.createElement("div");
    wrap.className = "dev";
    wrap.innerHTML = `<div class="dev-label"><b>${spec.label || ""}</b>${W} × ${H}</div>`;
    const ph = document.createElement("div");
    ph.className = "ph";
    ph.style.width = W + "px";
    ph.style.height = H + "px";
    ph.dataset.size = W + "x" + H;
    if (spec.id) ph.id = spec.id;
    wrap.appendChild(ph);
    mount.appendChild(wrap);
    const head = spec.header === false ? 0 : 60;
    if (head) {
      ph.insertAdjacentHTML("beforeend",
        `<div class="gf"><div class="gf-l"><div class="gf-name">${spec.game}</div>` +
        `<div class="gf-sub"><span class="gf-dot"></span>${spec.sub || "Round 3 of 6"}</div></div>` +
        `<div class="gf-score"><small>Score</small><b data-score>${spec.score == null ? 0 : spec.score}</b></div>` +
        `<div class="gf-av">J</div><div class="gf-menu" aria-label="Menu"><i></i><i></i><i></i></div>` +
        `<div class="gf-time"><i data-time></i></div></div>`);
    }
    const cv = document.createElement("canvas");
    cv.className = "world";
    const AH = H - head;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(AH * dpr);
    cv.style.width = W + "px";
    cv.style.height = AH + "px";
    cv.style.top = head + "px";
    ph.appendChild(cv);
    const ovl = document.createElement("div");
    ovl.className = "ovl";
    ovl.style.top = head + "px";
    ovl.style.height = AH + "px";
    ph.appendChild(ovl);
    const ctx = cv.getContext("2d");
    const p = { el: ph, ovl, ctx, W, H: AH, fullH: H, dpr, head, spec, state: {} };
    p.timeBar = ph.querySelector("[data-time]");
    p.scoreEl = ph.querySelector("[data-score]");
    if (spec.setup) spec.setup(p);
    phones.push(p);
    return p;
  };

  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => { for (const e of es) e.target.__vis = e.isIntersecting; }, { rootMargin: "200px" }) : null;
  function drawAll(t) {
    for (const p of phones) {
      if (io && !p.__obs) { io.observe(p.el); p.__obs = true; p.el.__vis = true; }
      if (frozen == null && io && p.el.__vis === false) continue;
      p.ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
      p.ctx.clearRect(0, 0, p.W, p.H);
      const tt = p.spec.period ? t % p.spec.period : t;
      p.spec.draw(p, tt);
      if (p.timeBar) p.timeBar.style.width = (p.spec.timeLeft ? p.spec.timeLeft(tt) : 0.62) * 100 + "%";
    }
  }
  AR.now = () => (frozen != null ? frozen : (performance.now() - t0) / 1000);
  window.__freeze = function (t) { frozen = t; drawAll(t); return true; };
  window.__thaw = function () { frozen = null; };
  window.__phones = phones;
  AR.start = function (still) {
    if (reduce) { frozen = still == null ? 2 : still; }
    function loop() { drawAll(AR.now()); if (frozen == null) requestAnimationFrame(loop); }
    const go = () => { drawAll(AR.now()); requestAnimationFrame(loop); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };

  /* The art standard's size rule: each scene reports its player object's on-screen width every frame; the gallery
     check reads it at the frozen moments and fails under 8 % of the phone's width. */
  window.__objects = window.__objects || {};
  AR.obj = function (p, name, w) {
    window.__objects[(p.el.id || p.el.dataset.size) + ":" + name] = { w: Math.round(w * 10) / 10, screenW: p.W, share: w / p.W };
  };

  /* HUD pill helper (DOM, so it is crisp and checkable). */
  AR.pill = function (label, value, cls) {
    return `<div class="pill ${cls || ""}"><span>${label}</span><b>${value}</b></div>`;
  };

  /* A soft gold or white pop that rises and fades (canvas). */
  AR.pop = function (ctx, s, x, y, k, o) {
    o = o || {};
    if (k <= 0 || k >= 1) return;
    const a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
    const sc = k < 0.15 ? 0.7 + 0.3 * (k / 0.15) + 0.12 * Math.sin((k / 0.15) * Math.PI) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y - (o.rise == null ? 18 : o.rise) * k);
    ctx.scale(sc, sc);
    AR.text(ctx, s, 0, 0, o.size || 20, { color: o.color || "#F6D77E", stroke: "rgba(6,8,15,.85)", strokeW: 5, weight: 900, shadow: o.glow || "rgba(246,215,126,.55)", blur: 14 });
    ctx.restore();
  };
})();
