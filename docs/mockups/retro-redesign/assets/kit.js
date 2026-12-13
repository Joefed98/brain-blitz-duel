/* Retro redesign gallery: the shared page kit (mockups only; nothing here is app code).
 *
 * Every page is one file that draws a game screen. Opened on a phone-sized window (or with ?phone=1) it is the game
 * screen, edge to edge. Opened wider it is the review page: the screen at 375x667 and 390x844 side by side (as
 * iframes of itself), with the design notes. ?dir=A|B picks a direction, ?t=<ms> freezes the clock (screenshots).
 */
(function () {
  "use strict";
  const Q = new URLSearchParams(location.search);
  const R = (window.Retro = {});
  R.q = Q;
  R.fixedT = Q.has("t") ? Number(Q.get("t")) : null;
  R.reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  R.PIX = "'Press Start 2P', ui-monospace, monospace";
  R.tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  // ------------------------------------------------------------------ maths
  R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.lerp = (a, b, k) => a + (b - a) * k;
  R.ease = (k) => 1 - Math.pow(1 - R.clamp(k, 0, 1), 3);
  R.easeIO = (k) => { k = R.clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  R.seg = (t, a, b) => R.clamp((t - a) / (b - a), 0, 1);
  R.rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  };
  R.pulse = (t, period) => 0.5 + 0.5 * Math.sin((t / period) * Math.PI * 2);

  // ------------------------------------------------------------------ drawing
  R.rr = (ctx, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  R.glow = (ctx, colour, blur) => { ctx.shadowColor = colour; ctx.shadowBlur = blur; };
  R.noGlow = (ctx) => { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; };
  /** Pixel-font text (game art). Never under 10 px (the gallery's floor). */
  R.ptext = (ctx, s, x, y, px, colour, align = "left", glow = 0, outline = null) => {
    px = Math.max(10, px);
    ctx.save();
    ctx.font = `${px}px ${R.PIX}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    if (outline) {
      ctx.fillStyle = outline;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) ctx.fillText(s, x + dx, y + dy);
    }
    if (glow) R.glow(ctx, colour, glow);
    ctx.fillStyle = colour;
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  R.textW = (ctx, s, px) => { ctx.save(); ctx.font = `${Math.max(10, px)}px ${R.PIX}`; const w = ctx.measureText(s).width; ctx.restore(); return w; };

  /** A deep-space backdrop: navy gradient, two nebula washes and parallax stars (deterministic). */
  R.space = (ctx, W, H, t, o = {}) => {
    const top = o.top || "#070B1C", bottom = o.bottom || "#03040A";
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (const [cx, cy, r, c] of o.nebula || [[0.2, 0.3, 0.7, "rgba(80,60,200,0.16)"], [0.85, 0.75, 0.6, "rgba(20,160,200,0.12)"]]) {
      const n = ctx.createRadialGradient(cx * W, cy * H, 0, cx * W, cy * H, r * W);
      n.addColorStop(0, c);
      n.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = n;
      ctx.fillRect(0, 0, W, H);
    }
    const rnd = R.rng(o.seed || 7);
    const n = o.count || 140;
    const vx = o.vx || 0, vy = o.vy || 0;
    for (let i = 0; i < n; i++) {
      const depth = 0.25 + rnd() * 0.75;
      let x = rnd() * W - (vx * depth * t) / 1000;
      let y = rnd() * H + (vy * depth * t) / 1000;
      x = ((x % W) + W) % W;
      y = ((y % H) + H) % H;
      const tw = 0.55 + 0.45 * Math.sin(t / 600 + i);
      ctx.globalAlpha = (0.25 + 0.6 * depth) * tw;
      ctx.fillStyle = i % 9 === 0 ? "#9FE8FF" : "#FFFFFF";
      const s = depth > 0.85 ? 2 : 1;
      ctx.fillRect(Math.round(x), Math.round(y), s, s);
    }
    ctx.globalAlpha = 1;
  };

  /** Sparks: a burst of short strokes from a point (age 0..1). */
  R.burst = (ctx, x, y, age, colour, n = 10, reach = 40, seed = 3) => {
    if (age <= 0 || age >= 1) return;
    const rnd = R.rng(seed);
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineCap = "round";
    R.glow(ctx, colour, 10);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
      const d0 = reach * R.ease(age) * 0.55, d1 = reach * R.ease(age);
      ctx.globalAlpha = 1 - age;
      ctx.lineWidth = 2.5 * (1 - age) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0);
      ctx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** A callout that pops in, holds and fades (age in ms). */
  R.callout = (ctx, s, x, y, age, colour, px = 14, life = 900) => {
    if (age < 0 || age > life) return;
    const k = age / life;
    const pop = 1 + 0.4 * (1 - R.ease(age / 160));
    ctx.save();
    ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ctx.translate(x, y - 14 * R.ease(k));
    ctx.scale(pop, pop);
    R.ptext(ctx, s, 0, 0, px, colour, "center", 10, "#05060C");
    ctx.restore();
  };

  /** The Retro finish: the RUN BANKED marquee (canvas art, Press Start 2P), its counts rising in turn. */
  R.marquee = (ctx, W, H, age, o) => {
    if (age < 0) return;
    const accent = o.accent || "#36E2F5";
    const stats = o.stats || [];
    const titlePx = W < 380 ? 20 : 22, statPx = 11, kickPx = 11;
    const panelH = 26 + (o.kicker ? kickPx + 14 : 0) + titlePx + 22 + stats.length * (statPx + 14) + 8;
    const top = Math.round(o.y != null ? o.y : H * 0.42 - panelH / 2);
    const left = 14, w = W - 28;
    const inK = R.ease(age / 260);
    ctx.save();
    // the scrim over the world
    ctx.fillStyle = `rgba(3,4,10,${0.45 * inK})`;
    ctx.fillRect(0, 0, W, H);
    ctx.translate(0, (1 - inK) * 18);
    ctx.globalAlpha = inK;
    R.rr(ctx, left, top, w, panelH, 10);
    ctx.fillStyle = "rgba(6,8,18,0.94)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    R.glow(ctx, accent, 14);
    ctx.stroke();
    R.noGlow(ctx);
    // chasing bulbs along the top and bottom edges
    const bulbs = Math.floor(w / 14);
    for (let i = 0; i < bulbs; i++) {
      const lit = Math.floor(age / 90 + i) % 3 === 0;
      ctx.fillStyle = lit ? "#FFFFFF" : accent;
      ctx.globalAlpha = inK * (lit ? 1 : 0.45);
      ctx.fillRect(left + 7 + i * 14, top - 6, 3, 3);
      ctx.fillRect(left + 7 + i * 14, top + panelH + 3, 3, 3);
    }
    ctx.globalAlpha = inK;
    let y = top + 22;
    if (o.kicker) {
      R.ptext(ctx, o.kicker, W / 2, y, kickPx, o.kickerColour || "#E2C07A", "center", 8);
      y += kickPx + 14;
    }
    const tAge = age - 160;
    if (tAge > 0) {
      const pop = R.reduced ? 1 : 1 + 0.35 * (1 - R.ease(tAge / 200));
      ctx.save();
      ctx.globalAlpha = Math.min(1, tAge / 120);
      ctx.translate(W / 2, y + titlePx / 2);
      ctx.scale(pop, pop);
      R.ptext(ctx, o.title || "RUN BANKED", 0, 0, titlePx, accent, "center", 10, "#05060C");
      ctx.restore();
      const sweep = (tAge - 200) / 500;
      if (!R.reduced && sweep > 0 && sweep < 1) {
        const sx = left + w * sweep;
        const g = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.5, "rgba(255,255,255,0.5)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.globalCompositeOperation = "lighter";
        ctx.fillRect(sx - 30, y - 6, 60, titlePx + 12);
        ctx.globalCompositeOperation = "source-over";
      }
    }
    y += titlePx + 26;
    stats.forEach((s, i) => {
      const sAge = age - 360 - i * 180;
      if (sAge <= 0) return;
      const v = R.reduced ? s.value : Math.round(s.value * R.ease(sAge / 650));
      ctx.globalAlpha = Math.min(1, sAge / 120) * inK;
      R.ptext(ctx, s.label, W / 2 - 8, y, statPx, "#C9C2E6", "right");
      R.ptext(ctx, `${v.toLocaleString("en-GB")}${s.suffix || ""}`, W / 2 + 8, y, statPx, s.colour || "#FFFFFF", "left", 4);
      y += statPx + 14;
    });
    ctx.restore();
  };

  /** The charge timer's colour for the share of the round left (DESIGN.md section 2: quarters, red in the last 10 s). */
  R.timerColour = (left, roundS) => {
    if (left * roundS <= 10) return "var(--jz-timer-5)";
    const used = 1 - (left * roundS - 10) / (roundS - 10);
    return `var(--jz-timer-${1 + Math.min(3, Math.floor(used * 4))})`;
  };

  // ------------------------------------------------------------------ the page
  R.page = (cfg) => {
    const phone = Q.has("phone") || window.innerWidth <= 480;
    document.title = `Retro redesign: ${cfg.title || cfg.name}`;
    const ready = document.fonts ? Promise.all([document.fonts.load(`12px ${R.PIX}`), document.fonts.load("800 24px Archivo"), document.fonts.load("600 13px Archivo")]) : Promise.resolve();
    ready.then(() => (phone ? phoneMode(cfg) : deckMode(cfg)));
  };

  function phoneMode(cfg) {
    const dirs = cfg.dirs || [{ key: "A" }];
    const dir = Q.get("dir") || dirs[0].key;
    const root = document.createElement("div");
    root.className = "phone";
    root.innerHTML = cfg.noHeader
      ? `<div class="world"><canvas></canvas><div class="hud"><div class="hud-side l"></div><div class="hud-side r"></div></div></div>`
      : `<header class="gh"><span class="gh-mark" aria-hidden="true"></span><span class="gh-name"><b>${cfg.name}</b></span>
        <span class="gh-score" aria-label="Your score">0</span><span class="gh-menu" aria-label="Game menu"><i></i></span></header>
        <div class="timer" role="timer" aria-label="Time left"><i></i></div>
        <div class="world"><canvas></canvas><div class="hud"><div class="hud-side l"></div><div class="hud-side r"></div></div><div class="hud-big" aria-live="polite"></div></div>`;
    document.body.appendChild(root);
    const world = root.querySelector(".world");
    const canvas = world.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const hudL = world.querySelector(".hud-side.l"), hudR = world.querySelector(".hud-side.r"), hudBig = world.querySelector(".hud-big");
    let lastBig = "";
    const scoreEl = root.querySelector(".gh-score"), timerEl = root.querySelector(".timer > i");
    if (cfg.controls) cfg.controls(world, dir);
    const S = {}; // per-page scratch
    let W = 0, H = 0, dpr = 1;
    const size = () => {
      dpr = Math.min(3, window.devicePixelRatio || 1);
      W = world.clientWidth;
      H = world.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };
    size();
    window.addEventListener("resize", size);
    let lastL = "", lastR = "", lastScore = "";
    const chips = (list) => (list || []).map((c) => `<span class="chip ${c.tone || ""}">${c.label ? `${c.label} ` : ""}${c.html || `<b>${c.value}</b>`}</span>`).join("");
    const t0 = performance.now();
    const cycle = cfg.cycle || 8000;
    const frame = (now) => {
      let t = R.fixedT != null ? R.fixedT : Math.max(0, now - t0);
      if (R.reduced && R.fixedT == null) t = cfg.restT != null ? cfg.restT : cycle * 0.5;
      const ct = t % cycle;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      cfg.draw(ctx, ct, W, H, dir, S, t);
      const hud = cfg.hud ? cfg.hud(ct, dir, S) : {};
      const l = chips(hud.l), r = chips(hud.r);
      if (l !== lastL) { hudL.innerHTML = l; lastL = l; }
      if (r !== lastR) { hudR.innerHTML = r; lastR = r; }
      const big = hud.big || "";
      if (hudBig && big !== lastBig) { hudBig.innerHTML = big; lastBig = big; hudBig.style.display = big ? "flex" : "none"; }
      if (scoreEl && cfg.score) {
        const s = String(Math.round(cfg.score(ct, dir, S)));
        if (s !== lastScore) { scoreEl.textContent = s; lastScore = s; }
      }
      if (timerEl) {
        const roundS = cfg.roundS || 90;
        const left = cfg.timeLeft ? cfg.timeLeft(ct, dir) : 0.55;
        timerEl.style.width = `${(left * 100).toFixed(2)}%`;
        timerEl.style.background = R.timerColour(left, roundS);
      }
      window.__frames = (window.__frames || 0) + 1;
      if (R.fixedT == null && !R.reduced) requestAnimationFrame(frame);
      else window.__ready = true;
      if (window.__frames > 2) window.__ready = true;
    };
    requestAnimationFrame(frame);
  }

  function deckMode(cfg) {
    const dirs = cfg.dirs || [{ key: "A" }];
    const sizes = cfg.sizes || [[375, 667], [390, 844]];
    const file = location.pathname.split("/").pop();
    const esc = (s) => String(s);
    const section = (sec) => `<div class="${sec.kind || ""}"><h3>${esc(sec.h)}</h3><ul>${sec.items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
    const deck = document.createElement("main");
    deck.className = "deck";
    deck.innerHTML = `<div class="deck-top"><h1>${cfg.title || cfg.name}</h1><span class="crumb"><a href="index.html">Retro redesign gallery</a>, mockup only</span></div>
      <p class="lede">${cfg.lede || ""}</p>
      ${dirs
        .map((d) => {
          const notes = typeof cfg.notes === "function" ? cfg.notes(d.key) : cfg.notes || [];
          const head = dirs.length > 1 ? `<h2>Direction ${d.key}: ${d.name}${d.pick ? ' <span class="tag">My pick</span>' : ' <span class="tag alt">Alternative</span>'}</h2>${d.lede ? `<p class="lede">${d.lede}</p>` : ""}` : "";
          return `<section class="dir">${head}<div class="dir-row">${sizes
            .map(([w, h]) => `<div class="shot"><span>${w} × ${h}</span><iframe title="${cfg.name} at ${w} by ${h}" width="${w}" height="${h}" src="${file}?phone=1&dir=${d.key}"></iframe></div>`)
            .join("")}<div class="notes">${notes.map(section).join("")}</div></div></section>`;
        })
        .join("")}`;
    document.body.appendChild(deck);
    window.__ready = true;
  }
})();
