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

  /** The Retro finish, today's RUN BANKED band upgraded: a full-width strip with lit rules, the title popping in and
   *  sweeping, the counts rising in turn (canvas art, Press Start 2P). Shown only once the play has ended. */
  R.marquee = (ctx, W, H, age, o) => {
    if (age < 0) return;
    const accent = o.accent || "#36E2F5";
    const stats = o.stats || [];
    const titlePx = W < 380 ? 22 : 24, statPx = 11, kickPx = 10;
    const bandH = 30 + (o.kicker ? kickPx + 14 : 0) + titlePx + 20 + stats.length * (statPx + 12) + 6;
    const top = Math.round(o.y != null ? o.y : H * 0.42 - bandH / 2);
    const inK = R.ease(age / 260);
    ctx.save();
    ctx.fillStyle = `rgba(3,4,10,${0.35 * inK})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = inK;
    // the band opens from its centre line
    const open = R.ease(age / 300);
    const bt = top + (bandH / 2) * (1 - open), bh = bandH * open;
    const bg = ctx.createLinearGradient(0, bt, 0, bt + bh);
    bg.addColorStop(0, "rgba(10,14,30,0.94)"); bg.addColorStop(0.5, "rgba(16,22,44,0.94)"); bg.addColorStop(1, "rgba(10,14,30,0.94)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, bt, W, bh);
    R.glow(ctx, accent, 12);
    ctx.fillStyle = accent;
    ctx.fillRect(0, bt, W, 2);
    ctx.fillRect(0, bt + bh - 2, W, 2);
    R.noGlow(ctx);
    // a lit bulb running along each rule
    const run = ((age / 1400) % 1) * W;
    for (const y of [bt + 1, bt + bh - 1]) {
      const g = ctx.createRadialGradient(run, y, 0, run, y, 40);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(run - 40, y - 3, 80, 6);
    }
    if (open < 0.98) { ctx.restore(); return; }
    let y = top + 22;
    if (o.kicker) {
      R.ptext(ctx, o.kicker, W / 2, y, kickPx, o.kickerColour || "#E2C07A", "center", 6);
      y += kickPx + 14;
    }
    const tAge = age - 300;
    if (tAge > 0) {
      const pop = R.reduced ? 1 : 1 + 0.3 * (1 - R.ease(tAge / 200));
      ctx.save();
      ctx.globalAlpha = Math.min(1, tAge / 120);
      ctx.translate(W / 2, y + titlePx / 2);
      ctx.scale(pop, pop);
      R.ptext(ctx, o.title || "RUN BANKED", 0, 0, titlePx, accent, "center", 12, "#05060C");
      ctx.restore();
      const sweep = (tAge - 200) / 500;
      if (!R.reduced && sweep > 0 && sweep < 1) {
        const sx = W * sweep;
        const g = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.globalCompositeOperation = "lighter";
        ctx.fillRect(sx - 30, y - 6, 60, titlePx + 12);
        ctx.globalCompositeOperation = "source-over";
      }
    }
    y += titlePx + 22;
    stats.forEach((st, i) => {
      const sAge = age - 460 - i * 180;
      if (sAge <= 0) return;
      const v = R.reduced ? st.value : Math.round(st.value * R.ease(sAge / 650));
      ctx.globalAlpha = Math.min(1, sAge / 120) * inK;
      R.ptext(ctx, st.label, W / 2 - 8, y, statPx, "#C9C2E6", "right");
      R.ptext(ctx, `${v.toLocaleString("en-GB")}${st.suffix || ""}`, W / 2 + 8, y, statPx, st.colour || "#FFFFFF", "left", 4);
      y += statPx + 12;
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
    const phone = Q.has("phone") || (!Q.has("compare") && window.innerWidth <= 480);
    document.title = `Retro redesign: ${cfg.title || cfg.name}`;
    const ready = document.fonts ? Promise.all([document.fonts.load(`12px ${R.PIX}`), document.fonts.load("800 24px Archivo"), document.fonts.load("600 13px Archivo")]) : Promise.resolve();
    if (Q.has("end") && cfg.finish) { ready.then(() => phoneMode(finishCfg(cfg, Q.get("end") !== "loss"))); return; }
    ready.then(() => (Q.has("compare") ? compareMode(cfg) : phone ? phoneMode(cfg) : deckMode(cfg)));
  };

  /** A game's own finish (`?end=win|loss`): its hero object plays the moment in the game's own art, then RUN BANKED. */
  function finishCfg(cfg, win) {
    const F = cfg.finish, E = win ? F.win : F.loss, bankAt = F.bankAt || 2500;
    const baseT = cfg.restT != null ? cfg.restT : (cfg.cycle || 8000) * 0.5;
    return {
      ...cfg, cycle: 7200, restT: 5200, controls: F.controls === false ? null : cfg.controls,
      score: () => E.score,
      timeLeft: () => (win ? 0.16 : 0),
      hud: (t, dir, S) => (F.hud ? F.hud(t, win) : cfg.hud ? cfg.hud(baseT, dir, S) : {}),
      draw(ctx, t, W, H, dir, S) {
        F.draw.call(cfg, ctx, t, W, H, win, S);
        R.marquee(ctx, W, H, t - bankAt, { accent: F.accent, kicker: win ? E.kicker : null, stats: E.stats.map(([label, value, suffix]) => ({ label, value, suffix })) });
      },
    };
  }
  // Shared finish effects.
  R.shards = (ctx, x, y, age, cols, n = 18, v = 160, seed = 1, grav = 260) => { if (age < 0 || age > 1400) return; const r = R.rng(seed), k = age / 1000; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, sp = v * (0.4 + r() * 0.8); ctx.globalAlpha = R.clamp(1 - age / 1400, 0, 1); ctx.fillStyle = cols[i % cols.length]; ctx.save(); ctx.translate(x + Math.cos(a) * sp * k, y + Math.sin(a) * sp * k + grav * k * k); ctx.rotate(k * 8 + i); ctx.fillRect(-4, -2, 8 + (i % 3) * 3, 4); ctx.restore(); } ctx.globalAlpha = 1; };
  R.flash = (ctx, W, H, age, col, dur = 400) => { if (age < 0 || age > dur) return; ctx.globalAlpha = 0.6 * (1 - age / dur); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  R.rings = (ctx, x, y, age, col, n = 3, reach = 160) => { for (let i = 0; i < n; i++) { const a = age - i * 160; if (a < 0 || a > 900) continue; const k = a / 900; ctx.globalAlpha = 1 - k; R.glow(ctx, col, 14); ctx.strokeStyle = col; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, 20 + k * reach, 0, 7); ctx.stroke(); R.noGlow(ctx); } ctx.globalAlpha = 1; };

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
    const chips = (list) => (list || []).map((c) => `<span class="chip ${c.tone || ""}">${c.label ? `<s>${c.label}</s>` : ""}${c.html || `<b>${c.value}</b>`}</span>`).join("");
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
      if (window.__ready && !window.__told && window.parent !== window) { window.__told = true; window.parent.postMessage("retro-ready", "*"); }
    };
    requestAnimationFrame(frame);
  }

  // Signed-off pages say which round Joe signed (cfg.signedOff: true = round 3, or "Round 4"); the rest are round 5.
  const roundOf = (cfg) => (cfg.signedOff ? `${cfg.signedOff === true ? "Round 3" : cfg.signedOff}, signed off` : "Round 5");
  const todayOf = (cfg, d) => d.today || cfg.today || `assets/today/${cfg.id}.png`;

  /** Review page: today's frame (from the Dec 2026 screenshot audit) beside the upgrade, both at 390 x 844, then the
   *  upgrade at 375 x 667 and the notes. */
  function deckMode(cfg) {
    const dirs = cfg.dirs || [{ key: "A" }];
    const file = location.pathname.split("/").pop();
    const section = (sec) => `<div class="${sec.kind || ""}"><h3>${sec.h}</h3><ul>${sec.items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
    const deck = document.createElement("main");
    deck.className = "deck";
    deck.innerHTML = `<div class="deck-top"><h1>${cfg.title || cfg.name}</h1><span class="crumb"><a href="index.html">Retro redesign gallery</a>, round 5, mockup only</span></div>
      <p class="lede">${cfg.lede || ""}</p>
      ${dirs
        .map((d) => {
          const notes = typeof cfg.notes === "function" ? cfg.notes(d.key) : cfg.notes || [];
          const head = dirs.length > 1 ? `<h2>${d.name}</h2>${d.lede ? `<p class="lede">${d.lede}</p>` : ""}` : "";
          return `<section class="dir">${head}<div class="dir-row">
            <div class="shot today"><span>Today (main, audit #704) · 390 × 844</span><img alt="Today’s ${cfg.name} on main" width="390" height="844" src="${todayOf(cfg, d)}"></div>
            <div class="shot"><span>${roundOf(cfg)} · 390 × 844</span><iframe title="${cfg.name} upgrade at 390 by 844" width="390" height="844" src="${file}?phone=1&dir=${d.key}"></iframe></div>
            <div class="shot"><span>${roundOf(cfg)} · 375 × 667</span><iframe title="${cfg.name} upgrade at 375 by 667" width="375" height="667" src="${file}?phone=1&dir=${d.key}"></iframe></div>
            <div class="notes">${notes.map(section).join("")}</div></div></section>`;
        })
        .join("")}`;
    document.body.appendChild(deck);
    window.__ready = true;
  }

  /** Compare view (screenshots): today's frame | the upgrade, both 390 x 844, one label row above. 812 x 880. */
  function compareMode(cfg) {
    const dirs = cfg.dirs || [{ key: "A" }];
    const d = dirs.find((x) => x.key === Q.get("dir")) || dirs[0];
    const file = location.pathname.split("/").pop();
    const extra = [...Q.entries()].filter(([k]) => !["compare", "dir"].includes(k)).map(([k, v]) => `&${k}=${v}`).join("");
    const el = document.createElement("main");
    el.className = "compare";
    el.innerHTML = `<div class="cmp"><span>Today</span><img alt="Today’s ${cfg.name} on main" width="390" height="844" src="${todayOf(cfg, d)}"></div>
      <div class="cmp"><span>${roundOf(cfg)}${dirs.length > 1 ? `: ${d.short || d.name}` : ""}</span><iframe title="${cfg.name} upgrade" width="390" height="844" src="${file}?phone=1&dir=${d.key}${extra}"></iframe></div>`;
    document.body.appendChild(el);
    const fr = el.querySelector("iframe");
    // file:// frames can't be read across, so the frame says when it has drawn.
    window.addEventListener("message", (e) => { if (e.data === "retro-ready") window.__ready = true; });
  }
})();
