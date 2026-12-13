/* Strategy redesign mockups: shared helpers. No network, no modules (pages open straight from the file). */
(function () {
  const params = new URLSearchParams(location.search);
  const K = {};
  K.q = (name, dflt) => (params.has(name) ? params.get(name) : dflt);
  K.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* ?t=3.2 freezes the clock at 3.2 s (screenshots); otherwise the clock runs and loops. */
  K.frozen = params.has("t") ? parseFloat(params.get("t")) : null;
  K.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  K.easeOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
  K.seg = (t, a, b) => K.clamp((t - a) / (b - a), 0, 1);

  /* Seeded stream (mulberry32), so every mockup draws the same frame each load. */
  K.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* The game frame: header, timer bar, HUD row. */
  K.frame = (root, o) => {
    const head = document.createElement("div");
    head.className = "gf-head";
    head.innerHTML =
      `<div class="gf-name"><b>${o.name}</b><span><i></i>${o.sub || "Practice"}</span></div>` +
      `<div class="gf-best"><small>Best</small><b>${o.best ?? "–"}</b></div><div class="gf-more" aria-label="More">⋮</div>` +
      `<div class="gf-timer"><i></i></div>`;
    root.appendChild(head);
    let hud = null;
    if (o.hud !== false) {
      hud = document.createElement("div");
      hud.className = "hud";
      root.appendChild(hud);
    }
    const bar = head.querySelector(".gf-timer i");
    return {
      head,
      hud,
      /* left: share of the round left, 0–1; secsLeft drives the last-10-seconds red. */
      timer(left, secsLeft) {
        bar.style.width = (K.clamp(left, 0, 1) * 100).toFixed(2) + "%";
        let tone = 1;
        if (secsLeft !== undefined && secsLeft <= 10) tone = 5;
        else tone = left > 0.75 ? 1 : left > 0.5 ? 2 : left > 0.25 ? 3 : 4;
        bar.style.background = `var(--jz-timer-${tone})`;
        bar.style.opacity = tone === 5 && !K.reduced ? String(0.65 + 0.35 * Math.abs(Math.sin(performance.now() / 300))) : "1";
      },
    };
  };

  K.chip = (hud, label, value, cls) => {
    const c = document.createElement("div");
    c.className = "chip" + (cls ? " " + cls : "");
    c.innerHTML = (label ? `<span>${label}</span>` : "") + `<b>${value}</b>`;
    hud.appendChild(c);
    return c;
  };

  /* A juice word at (x, y) in screen px that rises and fades over its life (s), driven by the clock. */
  K.juiceLayer = (root) => {
    const words = [];
    return {
      add(id, text, cls) {
        const el = document.createElement("div");
        el.className = "juice" + (cls ? " " + cls : "");
        el.textContent = text;
        el.style.opacity = "0";
        root.appendChild(el);
        words.push({ id, el });
        return el;
      },
      /* show(id, x, y, age, life): age < 0 or > life hides it. */
      show(id, x, y, age, life = 1.1) {
        const w = words.find((w) => w.id === id);
        if (!w) return;
        if (age < 0 || age > life) { w.el.style.opacity = "0"; return; }
        const k = age / life;
        const rise = K.reduced ? 0 : 22 * K.easeOut(k);
        w.el.style.left = x + "px";
        w.el.style.top = y - rise + "px";
        w.el.style.opacity = String(k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1);
        w.el.style.transform = `translate(-50%, -50%) scale(${K.reduced ? 1 : 0.85 + 0.15 * K.easeOut(k * 3)})`;
      },
    };
  };

  /* RUN BANKED plate. */
  K.banked = (root, o) => {
    const el = document.createElement("div");
    el.className = "banked" + (o.loss ? " loss" : "");
    el.innerHTML = `<div class="tag">Run banked</div><div class="why">${o.why}</div><div class="score">${o.score}</div><div class="parts">${o.parts}</div>`;
    root.appendChild(el);
    return (k) => {
      const e = K.reduced ? (k > 0 ? 1 : 0) : K.easeOut(k);
      el.style.opacity = String(e);
      el.style.transform = `translateY(${(1 - e) * 24}px)`;
    };
  };

  /* Canvas sized to its box at up to 2× pixels. */
  K.fit = (canvas) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  };

  /* The clock: fn(t) every frame; frozen with ?t=. Reduced motion holds a calm frame per loop step. */
  K.run = (fn) => {
    const t0 = performance.now();
    const tick = () => {
      const t = K.frozen !== null ? K.frozen : (performance.now() - t0) / 1000;
      fn(t);
      if (K.frozen === null) requestAnimationFrame(tick);
    };
    K.redraw = tick;
    tick();
    /* a frozen frame is drawn again once images and the font have loaded */
    if (K.frozen !== null) { setTimeout(tick, 250); window.addEventListener("load", () => setTimeout(tick, 50)); }
    Promise.all([document.fonts.ready, new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r)))])
      .then(() => setTimeout(() => { if (K.frozen !== null) tick(); document.documentElement.dataset.ready = "1"; }, 120));
  };

  K.img = (src) => {
    const i = new Image();
    i.src = src;
    return i;
  };

  window.K = K;
})();
