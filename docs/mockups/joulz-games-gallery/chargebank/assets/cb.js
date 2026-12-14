/* Charge & Bank gallery: the shared kit and every scene. Plain script (no modules), so the pages open from file://.
   One clock drives every phone; window.__freeze(t) draws every phone at time t (the screenshot tool uses it), and
   Reduce Motion shows each scene's still. Everything is drawn from a plain state object, as the real renderer draws
   from the sim's state. */
(function () {
  "use strict";
  const CB = (window.CB = {});
  const phones = [];
  let frozen = null;
  const t0 = performance.now();
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const ease = (k) => { k = clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const num = (n) => Math.round(n).toLocaleString("en-GB");
  CB.num = num;
  /* Stable hash noise (no Math.random: every frame and both sizes draw the same world). */
  function hash(a, b, c) {
    let h = Math.imul((a | 0) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35) ^ Math.imul((c | 0) + 17, 0x27d4eb2f);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  }

  const GOLD = "#F2C75C", GOLD_HI = "#FFE29A", GOLD_DK = "#9C7426", RED = "#FF4D5E", RED_HI = "#FF9AA4", CYAN = "#4FE3FF", TXT = "#F5F5F7", DIM = "#9A9AAB";
  const FONT = "Archivo, system-ui, sans-serif";

  /* Canvas text. Every string is recorded with its size so the gallery tool can check it (no text under 10 px, no "…"). */
  window.__canvasText = window.__canvasText || [];
  function text(ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    ctx.font = `${o.weight || 800} ${size}px ${FONT}`;
    if ("letterSpacing" in ctx && o.ls) ctx.letterSpacing = o.ls + "px";
    if ("fontStretch" in ctx && o.wide) ctx.fontStretch = "expanded";
    ctx.textAlign = o.align || "center";
    ctx.textBaseline = o.base || "middle";
    if (o.max) { // shrink to fit, never cut
      let px = size;
      while (px > 10 && ctx.measureText(s).width > o.max) { px -= 1; ctx.font = `${o.weight || 800} ${px}px ${FONT}`; }
      size = px;
    }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur == null ? 14 : o.blur; }
    if (o.stroke) { ctx.lineWidth = o.strokeW || 5; ctx.strokeStyle = o.stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || TXT;
    ctx.fillText(s, x, y);
    ctx.restore();
    window.__canvasText.push({ s, size });
  }
  function rr(ctx, x, y, w, h, r) {
    const k = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + k, y); ctx.arcTo(x + w, y, x + w, y + h, k); ctx.arcTo(x + w, y + h, x, y + h, k);
    ctx.arcTo(x, y + h, x, y, k); ctx.arcTo(x, y, x + w, y, k); ctx.closePath();
  }
  /* A jagged bolt from A to B (n segments, amplitude amp), the same for the same seed. */
  function bolt(ctx, ax, ay, bx, by, n, amp, seed, width, col, glow) {
    const pts = [[ax, ay]];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (let i = 1; i < n; i++) {
      const k = i / n, o = (hash(seed, i, 7) - 0.5) * 2 * amp * Math.sin(Math.PI * k);
      pts.push([ax + dx * k + nx * o, ay + dy * k + ny * o]);
    }
    pts.push([bx, by]);
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.shadowColor = glow || col; ctx.shadowBlur = width * 5;
    ctx.strokeStyle = col; ctx.lineWidth = width;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = Math.max(1, width * 0.4);
    ctx.stroke();
    ctx.restore();
    return pts;
  }
  function pop(ctx, s, x, y, k, o) {
    o = o || {};
    if (k <= 0 || k >= 1) return;
    const a = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1;
    const sc = k < 0.12 ? 0.7 + 0.3 * (k / 0.12) + 0.1 * Math.sin((k / 0.12) * Math.PI) : 1;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y - (o.rise == null ? 14 : o.rise) * k); ctx.scale(sc, sc);
    text(ctx, s, 0, 0, o.size || 20, { max: o.max, color: o.color || GOLD_HI, stroke: "rgba(6,6,10,.9)", strokeW: 5, weight: 900, glow: o.glow || "rgba(242,199,92,.6)", blur: 14, wide: true });
    ctx.restore();
  }

  /* ---------- Layout: the world fills the arena to the screen's foot; the controls end 16 px above the home bar. ---------- */
  function layout(W, H) {
    const inset = H >= 760 ? 34 + 16 : 16;
    const pad = 14, gap = 12;
    const hudH = W >= 390 && H >= 760 ? 62 : 56;
    const railY = hudH + 26; // the lamps' centre
    const meterTop = railY + 34;
    const padH = clamp(Math.round(H * 0.18), 112, 146);
    const padBot = H - inset, padTop = padBot - padH;
    const meterBot = padTop - 14;
    const mw = Math.floor((W - pad * 2 - gap) / 2);
    const chargeM = { x: pad, y: meterTop, w: mw, h: meterBot - meterTop };
    const bankM = { x: pad + mw + gap, y: meterTop, w: W - pad * 2 - gap - mw, h: meterBot - meterTop };
    const cw = Math.round((W - pad * 2 - gap) * 0.58);
    const chargeP = { x: pad, y: padTop, w: cw, h: padH };
    const bankP = { x: pad + cw + gap, y: padTop, w: W - pad * 2 - gap - cw, h: padH };
    const lampX = [W / 2 - 60, W / 2, W / 2 + 60];
    return { W, H, pad, inset, hudH, railY, chargeM, bankM, chargeP, bankP, lampX, big: H >= 760 };
  }
  CB.layout = layout;

  /* ---------- The scene ---------- */
  function background(ctx, g, st, t) {
    const { W, H } = g;
    ctx.fillStyle = "#07070A"; ctx.fillRect(0, 0, W, H);
    // the circuit board the meters sit on: faint gold traces, the same every frame
    ctx.save(); ctx.strokeStyle = "rgba(242,199,92,.06)"; ctx.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const x = Math.round(hash(i, 1, 3) * W), y = Math.round(hash(i, 2, 3) * H), len = 30 + hash(i, 3, 3) * 80, down = hash(i, 4, 3) > 0.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (down ? 0 : len), y + (down ? len : 0)); ctx.lineTo(x + (down ? 14 : len + 14), y + (down ? len + 14 : 14)); ctx.stroke();
      ctx.fillStyle = "rgba(242,199,92,.09)"; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // warm glow behind the charge, by how much is held
    const c = g.chargeM, gl = st.charge || 0;
    if (gl > 0) {
      const rg = ctx.createRadialGradient(c.x + c.w / 2, c.y + c.h * 0.7, 10, c.x + c.w / 2, c.y + c.h * 0.7, c.h * 0.8);
      rg.addColorStop(0, `rgba(242,199,92,${0.16 * gl})`); rg.addColorStop(1, "rgba(242,199,92,0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    // the warning's red: the edges glow as each light comes on, the whole board pulses at the third
    const lit = st.lit || 0, red = st.redEdge != null ? st.redEdge : lit / 3;
    if (red > 0) {
      const pulse = lit >= 3 ? 0.75 + 0.25 * Math.sin(t * 18) : 1;
      const k = red * pulse;
      for (const [x0, x1] of [[0, 46], [W, W - 46]]) {
        const lg = ctx.createLinearGradient(x0, 0, x1, 0);
        lg.addColorStop(0, `rgba(255,77,94,${0.42 * k})`); lg.addColorStop(1, "rgba(255,77,94,0)");
        ctx.fillStyle = lg; ctx.fillRect(Math.min(x0, x1), 0, 46, H);
      }
      const tg = ctx.createLinearGradient(0, 0, 0, 90);
      tg.addColorStop(0, `rgba(255,77,94,${0.3 * k})`); tg.addColorStop(1, "rgba(255,77,94,0)");
      ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 90);
      if (lit >= 3) { ctx.fillStyle = `rgba(255,40,60,${0.07 * pulse})`; ctx.fillRect(0, 0, W, H); }
    }
    const goldEdge = st.goldEdge || 0;
    if (goldEdge > 0) {
      for (const [x0, x1] of [[0, 46], [W, W - 46]]) {
        const lg = ctx.createLinearGradient(x0, 0, x1, 0);
        lg.addColorStop(0, `rgba(242,199,92,${0.4 * goldEdge})`); lg.addColorStop(1, "rgba(242,199,92,0)");
        ctx.fillStyle = lg; ctx.fillRect(Math.min(x0, x1), 0, 46, H);
      }
    }
    // the floor under the pads, down to the screen's foot (the world, not a gap)
    const fy = g.chargeP.y - 6;
    const fg = ctx.createLinearGradient(0, fy, 0, H);
    fg.addColorStop(0, "rgba(28,24,14,0)"); fg.addColorStop(0.3, "rgba(28,24,14,.55)"); fg.addColorStop(1, "rgba(14,12,8,.9)");
    ctx.fillStyle = fg; ctx.fillRect(0, fy, W, H - fy);
    ctx.strokeStyle = "rgba(242,199,92,.10)"; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) { const y = H - i * 9; if (y > g.chargeP.y + g.chargeP.h + 4) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); } }
  }

  /* The slim HUD: BANKED, the one big figure, and one small chip. */
  function hud(ctx, g, st, t) {
    const p = g.pad;
    text(ctx, "BANKED", p, 15, 12, { align: "left", color: DIM, weight: 800, ls: 1.5 });
    const flash = st.bankFlash || 0;
    const size = g.big ? 40 : 36;
    text(ctx, num(st.banked), p - 1, g.big ? 43 : 39, size, { align: "left", color: flash > 0 ? lerpCol(GOLD, "#FFFFFF", flash * 0.6) : GOLD, weight: 900, wide: true, glow: `rgba(242,199,92,${0.35 + 0.5 * flash})`, blur: 12 + 16 * flash });
    if (st.bankPop) pop(ctx, "+" + num(st.bankPop.v), p + 4 + measure(ctx, num(st.banked), size) + 34, g.big ? 41 : 37, st.bankPop.k, { size: 17, rise: 8 });
    // one chip: surges clutched so far
    const label = "CLUTCHED", val = String(st.clutches || 0);
    ctx.save(); ctx.font = `800 12px ${FONT}`; const lw = ctx.measureText(label).width + label.length * 1; ctx.font = `900 17px ${FONT}`; const vw = ctx.measureText(val).width; ctx.restore();
    const cw = lw + vw + 40, ch = 30, cx = g.W - p - cw, cy = 18;
    ctx.save(); rr(ctx, cx, cy, cw, ch, 15); ctx.fillStyle = "rgba(20,18,12,.85)"; ctx.fill(); ctx.strokeStyle = "rgba(242,199,92,.28)"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    diamond(ctx, cx + 13, cy + ch / 2, 5, GOLD_HI);
    text(ctx, label, cx + 24, cy + ch / 2 + 1, 12, { align: "left", color: DIM, ls: 1 });
    text(ctx, val, cx + cw - 12, cy + ch / 2 + 1, 17, { align: "right", color: GOLD_HI, weight: 900 });
  }
  function measure(ctx, s, size) { ctx.save(); ctx.font = `900 ${size}px ${FONT}`; if ("fontStretch" in ctx) ctx.fontStretch = "expanded"; const w = ctx.measureText(s).width; ctx.restore(); return w; }
  function diamond(ctx, x, y, r, col) { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.restore(); }
  function lerpCol(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, k));
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  }

  /* The surge rail: three big lamps on a live cable across the board. */
  function rail(ctx, g, st, t) {
    const y = g.railY, p = g.pad, lit = st.lit || 0;
    // the cable
    ctx.save();
    const cg = ctx.createLinearGradient(0, y - 3, 0, y + 3);
    cg.addColorStop(0, "#5A4720"); cg.addColorStop(0.5, "#2A2214"); cg.addColorStop(1, "#15110A");
    ctx.fillStyle = cg; rr(ctx, p + 52, y - 3, g.W - p * 2 - 52 - 82, 6, 3); ctx.fill();
    ctx.restore();
    text(ctx, "SURGE", p, y, 12, { align: "left", color: lit ? RED : DIM, ls: 1.5 });
    const status = st.status || (lit >= 3 ? "BANK NOW" : lit > 0 ? "WARNING" : "CALM");
    const scol = st.statusCol || (status === "CALM" ? DIM : status === "BANK NOW" ? GOLD_HI : RED);
    text(ctx, status, g.W - p, y, 12, { align: "right", color: scol, ls: 1.5, glow: status === "CALM" ? null : scol, blur: 8 });
    // arcs running along the cable between the lit lamps
    for (let i = 0; i < 3; i++) {
      const on = st.lampCol ? st.lampCol[i] : i < lit ? RED : null;
      if (on && i > 0 && (st.lampCol ? st.lampCol[i - 1] : true)) {
        const f = Math.floor(t * 14);
        bolt(ctx, g.lampX[i - 1] + 18, y, g.lampX[i] - 18, y, 7, 6, f * 3 + i, 1.6, on === RED ? "rgba(255,120,130,.9)" : "rgba(255,226,154,.95)");
      }
    }
    if (lit > 0 && !st.lampCol) {
      // and down the screen's edges at two lights and more
      const f = Math.floor(t * 12);
      if (lit >= 2) {
        bolt(ctx, 4, y + 10, 8, g.chargeM.y + g.chargeM.h * 0.55, 9, 7, f * 5 + 1, 1.4, "rgba(255,90,105,.85)");
        bolt(ctx, g.W - 4, y + 10, g.W - 8, g.chargeM.y + g.chargeM.h * 0.55, 9, 7, f * 5 + 2, 1.4, "rgba(255,90,105,.85)");
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = g.lampX[i];
      const col = st.lampCol ? st.lampCol[i] : i < lit ? RED : null;
      lamp(ctx, x, y, col, t, i, lit >= 3 && !st.lampCol);
    }
  }
  function lamp(ctx, x, y, col, t, i, hot) {
    ctx.save();
    // the housing
    const hg = ctx.createLinearGradient(0, y - 21, 0, y + 21);
    hg.addColorStop(0, "#4A4A55"); hg.addColorStop(0.5, "#1C1C24"); hg.addColorStop(1, "#0C0C12");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1; ctx.stroke();
    if (col) {
      const pulse = hot ? 0.85 + 0.15 * Math.sin(t * 18 + i) : 1;
      ctx.shadowColor = col; ctx.shadowBlur = 30 * pulse;
      const bg = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, 16);
      bg.addColorStop(0, "#FFFFFF"); bg.addColorStop(0.35, col === RED ? RED_HI : GOLD_HI); bg.addColorStop(1, col);
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      // a halo ring
      ctx.strokeStyle = col === RED ? `rgba(255,77,94,${0.5 * pulse})` : "rgba(255,226,154,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 23 + 2 * pulse, 0, Math.PI * 2); ctx.stroke();
    } else {
      const bg = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, 16);
      bg.addColorStop(0, "#3A3A46"); bg.addColorStop(1, "#15151C");
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      // the cold filament
      ctx.strokeStyle = "rgba(255,120,130,.28)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x - 3, y - 3); ctx.lineTo(x, y + 3); ctx.lineTo(x + 3, y - 3); ctx.lineTo(x + 6, y + 3); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.ellipse(x - 5, y - 6, 4, 2.5, -0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* The CHARGE tube: a glass cell of gold energy, the value held and the multiplier climbing beside it. */
  function chargeTube(ctx, g, st, t) {
    const r = g.chargeM, x = r.x, y = r.y, w = r.w, h = r.h;
    ctx.save();
    rr(ctx, x, y, w, h, 18);
    const fg = ctx.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, "#15130C"); fg.addColorStop(0.5, "#0B0A08"); fg.addColorStop(1, "#13110B");
    ctx.fillStyle = fg; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = st.overload ? lerpCol("#6B5523", RED, st.overload) : "#5E4C22"; ctx.stroke();
    // the glass
    const gx = x + 7, gy = y + 30, gw = w - 14, gh = h - 37;
    ctx.save(); rr(ctx, gx, gy, gw, gh, 12); ctx.clip();
    ctx.fillStyle = "#08080C"; ctx.fillRect(gx, gy, gw, gh);
    // graduations
    for (let i = 1; i < 10; i++) { const yy = gy + gh * (1 - i / 10); ctx.fillStyle = i % 5 ? "rgba(242,199,92,.10)" : "rgba(242,199,92,.22)"; ctx.fillRect(gx, Math.round(yy), i % 5 ? 10 : gw, 1); }
    const k = clamp(st.charge || 0, 0, 1);
    const ft = gy + gh * (1 - k);
    if (k > 0) {
      const hot = st.overload || 0, wipe = st.wiped || 0;
      const top = wipe ? lerpCol(GOLD_HI, RED_HI, wipe) : hot ? lerpCol(GOLD_HI, RED_HI, hot) : GOLD_HI;
      const mid = wipe ? lerpCol(GOLD, RED, wipe) : hot ? lerpCol(GOLD, RED, hot) : GOLD;
      const lg = ctx.createLinearGradient(0, ft, 0, gy + gh);
      lg.addColorStop(0, top); lg.addColorStop(0.18, mid); lg.addColorStop(1, wipe || hot ? "#4A0E16" : "#5A4011");
      ctx.fillStyle = lg; ctx.fillRect(gx, ft, gw, gy + gh - ft);
      // the energy inside: slow rising motes and two arcs under the surface
      for (let i = 0; i < 18; i++) {
        const mx = gx + 8 + hash(i, 5, 1) * (gw - 16), sp = 20 + hash(i, 6, 1) * 30;
        const my = gy + gh - (((t * sp + hash(i, 7, 1) * gh) % Math.max(1, gy + gh - ft)));
        ctx.fillStyle = `rgba(255,246,214,${0.25 + 0.35 * hash(i, 8, 1)})`; ctx.fillRect(mx, my, 2, 2);
      }
      const f = Math.floor(t * 16);
      for (let j = 0; j < 2; j++) bolt(ctx, gx + 4, ft + 12 + j * 22, gx + gw - 4, ft + 18 + j * 22, 8, 7, f * 7 + j, 1.3, "rgba(255,248,220,.55)", "rgba(255,226,154,.8)");
      // the bright surface
      ctx.save(); ctx.shadowColor = top; ctx.shadowBlur = 16; ctx.fillStyle = "#FFF6D8"; ctx.fillRect(gx, ft - 1, gw, 3); ctx.restore();
    }
    if (st.cracks) cracks(ctx, gx, gy, gw, gh, st.cracks, 11);
    // a glass sheen
    const sh = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    sh.addColorStop(0, "rgba(255,255,255,.07)"); sh.addColorStop(0.18, "rgba(255,255,255,0)"); sh.addColorStop(0.8, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(255,255,255,.05)");
    ctx.fillStyle = sh; ctx.fillRect(gx, gy, gw, gh);
    ctx.restore();
    // the multiplier ladder up the inner right edge: ×1 to ×6, lit to the multiplier held
    const lx = gx + gw - 10, m = st.mult || 1;
    for (let i = 1; i <= 6; i++) {
      const yy = gy + gh - (gh * (i - 1)) / 5.6 - 8;
      const on = m >= i - 0.001;
      ctx.save();
      if (on) { ctx.shadowColor = "#FFFFFF"; ctx.shadowBlur = 8; }
      rr(ctx, lx - 4, yy - 4, 8, 8, 2);
      ctx.fillStyle = on ? "#FFFFFF" : "rgba(20,14,4,.35)"; ctx.fill();
      ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = on ? "rgba(90,60,10,.9)" : "rgba(255,255,255,.14)"; ctx.stroke();
      ctx.restore();
    }
    text(ctx, "CHARGE", x + w / 2, y + 16, 12, { color: GOLD, ls: 2 });
    // the value held and the multiplier: always readable, on a dark plate when the fill is behind them
    if (st.held != null) {
      const vy = y + h * 0.42;
      const big = g.big ? 32 : 28;
      text(ctx, st.heldText || (st.held > 0 ? "+" + num(st.held) : "0"), x + w / 2, vy, big, { color: st.heldCol || "#FFFFFF", stroke: "rgba(8,6,2,.85)", strokeW: 6, weight: 900, wide: true, max: w - 30 });
      const ms = st.multText || "×" + (st.mult || 1).toFixed(1);
      ctx.save(); ctx.font = `900 19px ${FONT}`; const mw = ctx.measureText(ms).width + 22; ctx.restore();
      const my = vy + big * 0.5 + 18;
      ctx.save(); rr(ctx, x + w / 2 - mw / 2, my - 14, mw, 28, 14);
      const mg = ctx.createLinearGradient(0, my - 14, 0, my + 14); mg.addColorStop(0, GOLD_HI); mg.addColorStop(1, GOLD_DK);
      ctx.fillStyle = (st.mult || 1) > 1 ? mg : "#2A2416"; ctx.fill(); ctx.restore();
      text(ctx, ms, x + w / 2, my + 1, 19, { color: (st.mult || 1) > 1 ? "#120D02" : DIM, weight: 900 });
    }
    ctx.restore();
  }
  function cracks(ctx, x, y, w, h, k, seed) {
    ctx.save(); ctx.strokeStyle = `rgba(255,235,235,${0.75 * Math.min(1, k * 1.5)})`; ctx.lineWidth = 1.2; ctx.lineJoin = "round";
    const roots = [[x + w * 0.3, y + h * 0.55], [x + w * 0.72, y + h * 0.35], [x + w * 0.5, y + h * 0.8]];
    roots.forEach(([cx, cy], ri) => {
      for (let b = 0; b < 5; b++) {
        const a = hash(seed, ri, b) * Math.PI * 2, len = (30 + hash(seed, ri, b + 9) * 60) * k;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        let px = cx, py = cy;
        for (let s = 1; s <= 4; s++) { const aa = a + (hash(seed, ri * 10 + b, s) - 0.5) * 0.9; px += Math.cos(aa) * len / 4; py += Math.sin(aa) * len / 4; ctx.lineTo(px, py); }
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  /* The BANK vault: a steel column of stacked cells, safe energy in the game's cyan. */
  function bankVault(ctx, g, st, t) {
    const r = g.bankM, x = r.x, y = r.y, w = r.w, h = r.h;
    ctx.save();
    rr(ctx, x, y, w, h, 18);
    const fg = ctx.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, "#0E1519"); fg.addColorStop(0.5, "#080C0F"); fg.addColorStop(1, "#0D1418");
    ctx.fillStyle = fg; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = st.sealed ? lerpCol("#2B4450", GOLD, st.sealed) : "#2B4450"; ctx.stroke();
    // rivets
    for (const [rx, ry] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]]) {
      ctx.fillStyle = "#3A5562"; ctx.beginPath(); ctx.arc(rx, ry, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, "BANK", x + w / 2, y + 16, 12, { color: st.sealed ? GOLD : CYAN, ls: 2 });
    // the cells
    const gx = x + 12, gy = y + 46, gw = w - 24, gh = h - 58;
    const cellH = 13, cgap = 4, n = Math.floor((gh + cgap) / (cellH + cgap));
    const lit = Math.round(clamp(st.bankFrac || 0, 0, 1) * n);
    text(ctx, st.target || "TO 10,000", x + w / 2, y + 33, 12, { color: st.sealed ? GOLD_HI : "rgba(79,227,255,.75)", weight: 800, max: w - 20 });
    for (let i = 0; i < n; i++) {
      const cy = gy + gh - (i + 1) * (cellH + cgap) + cgap;
      const on = i < lit;
      const flashGold = st.cellFlash && i >= lit - st.cellFlash.n && on ? st.cellFlash.k : 0;
      const sealedK = st.sealed ? clamp(st.sealed * (n + 4) - (n - i), 0, 1) : 0;
      rr(ctx, gx, cy, gw, cellH, 4);
      if (on || sealedK > 0) {
        const base = sealedK > 0 ? lerpCol(CYAN, GOLD, sealedK) : flashGold ? lerpCol(CYAN, GOLD_HI, flashGold) : CYAN;
        const cg = ctx.createLinearGradient(0, cy, 0, cy + cellH);
        cg.addColorStop(0, "#FFFFFF"); cg.addColorStop(0.25, base); cg.addColorStop(1, sealedK > 0 ? "#6A4C12" : "#0B5868");
        ctx.save(); ctx.shadowColor = base; ctx.shadowBlur = i === lit - 1 ? 14 : 5; ctx.fillStyle = cg; ctx.fill(); ctx.restore();
      } else {
        ctx.fillStyle = "rgba(79,227,255,.06)"; ctx.fill();
        ctx.strokeStyle = "rgba(79,227,255,.10)"; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* The two thumb pads. */
  function pads(ctx, g, st, t) {
    const c = g.chargeP, b = g.bankP;
    const cs = st.chargePad || "live"; // live | tap | dead
    ctx.save();
    const press = cs === "tap" ? 1 : 0;
    ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(1 - press * 0.02, 1 - press * 0.02); ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
    rr(ctx, c.x, c.y, c.w, c.h, 22);
    if (cs === "dead") {
      ctx.fillStyle = "#17161A"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#2E2C33"; ctx.stroke();
      text(ctx, st.deadWord || "SURGE", c.x + c.w / 2, c.y + c.h / 2, 26, { color: st.deadCol || "#6A6672", weight: 900, wide: true, max: c.w - 24 });
    } else {
      const pg = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
      pg.addColorStop(0, press ? "#3A2C0C" : "#221A08"); pg.addColorStop(1, "#0E0B05");
      ctx.fillStyle = pg; ctx.fill();
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 18 + press * 14; ctx.lineWidth = 3; ctx.strokeStyle = press ? GOLD_HI : GOLD; ctx.stroke(); ctx.restore();
      if (press) { // the tap's spark
        const rg = ctx.createRadialGradient(c.x + c.w * 0.5, c.y + c.h * 0.5, 4, c.x + c.w * 0.5, c.y + c.h * 0.5, c.w * 0.6);
        rg.addColorStop(0, "rgba(255,226,154,.35)"); rg.addColorStop(1, "rgba(255,226,154,0)");
        ctx.save(); rr(ctx, c.x, c.y, c.w, c.h, 22); ctx.clip(); ctx.fillStyle = rg; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.restore();
      }
      const cy = c.y + c.h / 2;
      boltIcon(ctx, c.x + c.w / 2, cy - 26, 15, GOLD_HI);
      text(ctx, "CHARGE", c.x + c.w / 2, cy + 6, g.big ? 28 : 26, { color: GOLD, weight: 900, wide: true, glow: "rgba(242,199,92,.5)", blur: 10, max: c.w - 20 });
      text(ctx, "TAP FAST", c.x + c.w / 2, cy + 32, 12, { color: DIM, ls: 1.5 });
    }
    ctx.restore();
    // BANK
    const bs = st.bankPad || "calm"; // calm | warn | now | press | dead | sealed
    ctx.save();
    const bp = bs === "press" ? 1 : 0;
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(1 - bp * 0.03, 1 - bp * 0.03); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    rr(ctx, b.x, b.y, b.w, b.h, 22);
    let top, bot, ink = "#06121A", word = "BANK";
    if (bs === "dead") { top = "#1A1D21"; bot = "#121418"; ink = "#55606A"; }
    else if (bs === "warn") { top = "#FFB0B8"; bot = "#E8344A"; ink = "#1A0206"; }
    else if (bs === "now" || bs === "press") { top = "#FFFFFF"; bot = bs === "press" ? GOLD : "#FFC24D"; ink = "#1A1002"; word = "BANK"; }
    else if (bs === "sealed") { top = GOLD_HI; bot = GOLD_DK; ink = "#120D02"; }
    else { top = "#B8F5FF"; bot = "#1FB8D8"; }
    const bg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); bg.addColorStop(0, top); bg.addColorStop(1, bot);
    ctx.save(); if (bs !== "dead") { ctx.shadowColor = bs === "warn" ? RED : bs === "calm" ? CYAN : GOLD; ctx.shadowBlur = bs === "now" ? 26 + 10 * Math.sin(t * 16) : 16; }
    ctx.fillStyle = bg; ctx.fill(); ctx.restore();
    if (bs === "now") { // the ring that says "now"
      const k = (t * 1.8) % 1;
      ctx.save(); ctx.strokeStyle = `rgba(255,226,154,${0.9 * (1 - k)})`; ctx.lineWidth = 3;
      rr(ctx, b.x - 4 - 8 * k, b.y - 4 - 8 * k, b.w + 8 + 16 * k, b.h + 8 + 16 * k, 26 + 8 * k); ctx.stroke(); ctx.restore();
    }
    const by = b.y + b.h / 2;
    text(ctx, bs === "sealed" ? "SEALED" : word, b.x + b.w / 2, by - 8, g.big ? 28 : 26, { color: ink, weight: 900, wide: true, max: b.w - 18 });
    const sub = bs === "dead" ? (st.bankSub || "") : st.bankSub != null ? st.bankSub : st.held > 0 ? "+" + num(st.held) : "";
    if (sub) text(ctx, sub, b.x + b.w / 2, by + 20, 16, { color: ink, weight: 800, max: b.w - 18 });
    ctx.restore();
  }
  function boltIcon(ctx, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(s * 0.15, -s); ctx.lineTo(-s * 0.6, s * 0.12); ctx.lineTo(-s * 0.05, s * 0.12); ctx.lineTo(-s * 0.2, s); ctx.lineTo(s * 0.6, -s * 0.15); ctx.lineTo(s * 0.05, -s * 0.15); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* The clutch: gold lightning carries the charge from the tube into the vault. */
  function clutchStream(ctx, g, k, t) {
    if (k <= 0 || k >= 1) return;
    const c = g.chargeM, b = g.bankM;
    const ax = c.x + c.w * 0.5, ay = c.y + c.h * 0.42, bx = b.x + b.w * 0.5, by = b.y + b.h * 0.42;
    const a = k < 0.7 ? 1 : (1 - k) / 0.3;
    ctx.save(); ctx.globalAlpha = a;
    const f = Math.floor(t * 18);
    for (let j = 0; j < 3; j++) bolt(ctx, ax, ay + (j - 1) * 14, bx, by + (j - 1) * 18, 10, 18, f * 3 + j, j === 1 ? 3 : 1.8, "rgba(255,226,154,.95)", GOLD);
    for (let i = 0; i < 16; i++) { // charge motes flying across
      const q = (k * 1.6 + i / 16) % 1;
      const x = lerp(ax, bx, q), y = lerp(ay, by, q) - Math.sin(q * Math.PI) * 40 + (hash(i, 3, 3) - 0.5) * 20;
      ctx.fillStyle = "rgba(255,246,214,.9)"; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    ctx.restore();
  }
  /* The surge: one branching bolt from the third lamp into the charge tube, and a white flash. */
  function surgeStrike(ctx, g, k, t) {
    if (k <= 0 || k >= 1) return;
    const c = g.chargeM, sx = g.lampX[2], sy = g.railY + 14, tx = c.x + c.w * 0.55, ty = c.y + c.h * 0.55;
    const a = k < 0.6 ? 1 : (1 - k) / 0.4;
    ctx.save(); ctx.globalAlpha = a;
    const f = Math.floor(t * 20);
    const pts = bolt(ctx, sx, sy, tx, ty, 12, 34, f, 4.5, "rgba(255,120,135,.95)", RED);
    [3, 6, 9].forEach((i, n) => { const [px, py] = pts[i]; bolt(ctx, px, py, px - 40 - n * 12, py + 50 + n * 10, 6, 12, f * 5 + n, 1.6, "rgba(255,140,150,.85)", RED); });
    ctx.restore();
    if (k < 0.18) { ctx.fillStyle = `rgba(255,235,238,${0.32 * (1 - k / 0.18)})`; ctx.fillRect(0, 0, g.W, g.H); }
  }
  function sparks(ctx, x, y, k, n, spread, col, seed, fall) {
    if (k <= 0 || k >= 1) return;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i, 1) * Math.PI * 2, sp = spread * (0.4 + hash(seed, i, 2) * 0.6);
      const px = x + Math.cos(a) * sp * k, py = y + Math.sin(a) * sp * k + (fall || 60) * k * k;
      ctx.fillStyle = col; ctx.globalAlpha = 1 - k; ctx.fillRect(px, py, 2.5, 2.5);
    }
    ctx.restore();
  }

  /* One whole frame from a state. */
  function scene(ctx, g, st, t) {
    ctx.save();
    if (st.shake) ctx.translate(Math.sin(t * 91) * st.shake, Math.cos(t * 77) * st.shake * 0.7);
    background(ctx, g, st, t);
    hud(ctx, g, st, t);
    rail(ctx, g, st, t);
    chargeTube(ctx, g, st, t);
    bankVault(ctx, g, st, t);
    pads(ctx, g, st, t);
    if (st.fx) st.fx(ctx, g, t);
    ctx.restore();
  }
  CB.scene = scene;

  /* ---------- The moments ---------- */
  const LIVE = {
    calm: { label: "Calm · charging", todayKey: "calm", score: 96, time: 0.7,
      st: (t) => ({ banked: 1836, clutches: 1, charge: 0.58, mult: 1.8, held: 1460, lit: 0, target: "TO 2,000", bankFrac: 0.918, chargePad: Math.floor(t * 8) % 2 ? "tap" : "live", bankPad: "calm" }) },
    warning: { label: "Warning · two lights", todayKey: "warning", score: 96, time: 0.6,
      st: (t) => ({ banked: 1836, clutches: 1, charge: 0.93, mult: 2.5, held: 2335, lit: 2, target: "TO 2,000", bankFrac: 0.918, chargePad: Math.floor(t * 8) % 2 ? "tap" : "live", bankPad: "warn" }) },
    clutch: { label: "Clutch bank · third light", todayKey: "clutch", score: 96, time: 0.48,
      st: (t) => {
        const k = (t % 2.4) / 2.4;
        return { banked: Math.round(lerp(1836, 5288, easeOut(seg(k, 0.1, 0.5)))), clutches: 2, charge: lerp(0.96, 0, easeOut(seg(k, 0.02, 0.4))), mult: k < 0.3 ? 3.1 : 1, held: k < 0.3 ? 3452 : 0, heldText: k < 0.3 ? null : "0",
          lit: 3, lampCol: [GOLD, GOLD, GOLD], status: "CLUTCH", statusCol: GOLD_HI, redEdge: 0.4 * (1 - k), goldEdge: 0.6 * (1 - k), target: "TO 10,000", bankFrac: lerp(0.0, 0.53, easeOut(seg(k, 0.1, 0.5))),
          cellFlash: { n: 9, k: 1 - seg(k, 0.4, 0.9) }, bankFlash: 1 - seg(k, 0.15, 0.7),
          chargePad: "dead", deadWord: "SEALING", deadCol: "#8E7A4A", bankPad: k < 0.25 ? "press" : "now", bankSub: "",
          fx: (ctx, g, tt) => { clutchStream(ctx, g, seg(k, 0.02, 0.55), tt); pop(ctx, "CLUTCH +3,452", g.bankM.x + g.bankM.w / 2, g.bankM.y + g.bankM.h * 0.24, seg(k, 0.2, 0.95), { size: 17, max: g.bankM.w - 14 }); } };
      }, still: 0.62 },
    wipe: { label: "Surge · wiped", todayKey: "wipe", score: 96, time: 0.4,
      st: (t) => {
        const k = (t % 2.4) / 2.4;
        return { banked: 5288, clutches: 2, charge: lerp(0.88, 0, easeOut(seg(k, 0.06, 0.55))), wiped: 1, cracks: easeOut(seg(k, 0.04, 0.3)), mult: 1, held: 0, heldText: k < 0.08 ? "+2,610" : "0", heldCol: RED_HI,
          lit: 3, status: "SURGE!", target: "TO 10,000", bankFrac: 0.53, shake: 5 * (1 - seg(k, 0, 0.35)),
          chargePad: "dead", deadWord: "SURGE", deadCol: "#8A4A52", bankPad: "dead", bankSub: "",
          fx: (ctx, g, tt) => {
            surgeStrike(ctx, g, seg(k, 0, 0.45), tt);
            const c = g.chargeM;
            sparks(ctx, c.x + c.w / 2, c.y + c.h * 0.6, seg(k, 0.05, 0.8), 40, 80, RED_HI, 21, 90);
            pop(ctx, "WIPED −2,610", c.x + c.w / 2, c.y + c.h * 0.24, seg(k, 0.08, 0.98), { size: 17, color: RED_HI, glow: "rgba(255,77,94,.7)" });
          } };
      }, still: 0.34 },
  };

  /* ---------- The finishes: about 4 s in the world, then the scene dims and RUN BANKED comes up. ---------- */
  CB.MOMENT = 4.4; CB.PERIOD = 7.6;
  const FIN = {
    win: { label: "Win · vault sealed", todayKey: "buzzer", todayNote: "the buzzer (no finish)", score: 155,
      card: { k: "Charge & Bank · vault sealed", rows: [["Banked", "19,902"], ["Surges clutched", "8 / 10"], ["Biggest deposit", "3,366"], ["Under pressure", "10"]], score: 155 },
      st: (t) => {
        const bankAt = 1.0, buzz = 2.0;
        const banking = seg(t, bankAt, bankAt + 0.8);
        const lamps = [0, 1, 2].map((i) => (t >= buzz + i * 0.28 ? GOLD : t < bankAt ? RED : GOLD));
        const sealed = seg(t, buzz + 0.9, buzz + 2.0);
        return {
          banked: Math.round(lerp(16450, 19902, easeOut(banking))), clutches: t < bankAt ? 7 : 8,
          charge: lerp(0.97, 0, easeOut(seg(t, bankAt, bankAt + 0.45))), mult: t < bankAt ? 3.4 : 1, held: t < bankAt ? 3452 : 0,
          lit: 3, lampCol: t < bankAt ? null : lamps, status: t < buzz ? (t < bankAt ? "BANK NOW" : "CLUTCH") : "TIME", statusCol: t < bankAt ? null : GOLD_HI,
          redEdge: t < bankAt ? 1 : 0.5 * (1 - seg(t, bankAt, bankAt + 0.5)), goldEdge: sealed > 0 ? 0.5 * Math.sin(sealed * Math.PI) + 0.3 * sealed : 0.5 * (1 - seg(t, bankAt, bankAt + 1)),
          target: sealed > 0.05 ? "ALL SAFE" : "TO 25,000", bankFrac: lerp(0.66, 0.8, easeOut(banking)), sealed,
          cellFlash: { n: 6, k: 1 - seg(t, bankAt + 0.4, bankAt + 1.4) }, bankFlash: Math.max(1 - seg(t, bankAt + 0.1, bankAt + 0.9), 0.8 * Math.sin(Math.PI * seg(t, buzz + 1.6, buzz + 2.3))),
          chargePad: t < bankAt ? (Math.floor(t * 8) % 2 ? "tap" : "live") : "dead", deadWord: t < buzz ? "SEALING" : "TIME", deadCol: "#8E7A4A",
          bankPad: t < bankAt - 0.15 ? "now" : t < bankAt + 0.2 ? "press" : t < buzz ? "dead" : "sealed", bankSub: t < bankAt ? "+3,452" : "",
          fx: (ctx, g, tt) => {
            clutchStream(ctx, g, seg(tt, bankAt, bankAt + 0.75), tt);
            if (sealed > 0) vaultSeal(ctx, g, sealed, tt);
            pop(ctx, "CLUTCH +3,452", g.bankM.x + g.bankM.w / 2, g.bankM.y + g.bankM.h * 0.24, seg(tt, bankAt + 0.15, buzz + 0.6), { size: 17, max: g.bankM.w - 14 });
            pop(ctx, "VAULT SEALED", g.chargeM.x + g.chargeM.w / 2, g.chargeM.y + g.chargeM.h * 0.25, seg(tt, buzz + 1.2, buzz + 3.4), { size: 19, max: g.chargeM.w - 14 });
          },
        };
      } },
    loss: { label: "Loss · caught holding", todayKey: "buzzer", todayNote: "the buzzer (no finish)", score: 112,
      card: { k: "Charge & Bank · caught holding", rows: [["Banked", "14,218"], ["Surges clutched", "5 / 9"], ["Biggest deposit", "2,904"], ["Lost at the buzzer", "2,480", "lost"]], score: 112 },
      st: (t) => {
        const buzz = 1.4, drain = seg(t, buzz + 1.0, buzz + 2.4), hot = seg(t, buzz, buzz + 0.9);
        const held = Math.round(lerp(2480, 0, drain));
        return {
          banked: 14218, clutches: 5, charge: lerp(lerp(0.9, 1, seg(t, 0, buzz)), 0, easeOut(drain)), overload: hot, cracks: easeOut(seg(t, buzz, buzz + 1.1)),
          mult: t < buzz ? lerp(5.2, 5.6, seg(t, 0, buzz)) : 5.6, held: t < buzz ? Math.round(lerp(2210, 2480, seg(t, 0, buzz))) : held, heldText: "+" + num(t < buzz ? Math.round(lerp(2210, 2480, seg(t, 0, buzz))) : held),
          heldCol: t < buzz ? null : lerpCol("#FFFFFF", RED_HI, hot), multText: "×" + (t < buzz ? lerp(5.2, 5.6, seg(t, 0, buzz)) : 5.6).toFixed(1),
          lit: 0, lampCol: t < buzz ? null : [0, 1, 2].map((i) => (Math.floor(t * 9 + i * 2) % 3 === 0 && t < buzz + 1.6 ? RED : null)), status: t < buzz ? "CALM" : "TIME", statusCol: t < buzz ? null : RED,
          redEdge: t < buzz ? 0 : 0.9 * hot * (1 - 0.6 * drain), shake: t > buzz && t < buzz + 1.0 ? 2.5 : 0,
          target: "TO 15,000", bankFrac: 0.95,
          chargePad: t < buzz ? (Math.floor(t * 8) % 2 ? "tap" : "live") : "dead", deadWord: "TIME", deadCol: "#8A4A52",
          bankPad: t < buzz ? "calm" : "dead", bankSub: t < buzz ? null : "",
          fx: (ctx, g, tt) => {
            const c = g.chargeM;
            if (tt > buzz && tt < buzz + 1.2) { // the overload: red arcs licking out of the glass
              const f = Math.floor(tt * 16);
              for (let j = 0; j < 4; j++) bolt(ctx, c.x + c.w * (0.2 + 0.2 * j), c.y + c.h * (0.35 + 0.1 * j), c.x + c.w * (0.1 + 0.25 * j) + (j % 2 ? 30 : -30), c.y + c.h * (0.25 + 0.15 * j), 6, 10, f * 4 + j, 1.6, "rgba(255,110,125,.9)", RED);
            }
            for (let s = 0; s < 3; s++) sparks(ctx, c.x + c.w * (0.3 + 0.2 * s), c.y + c.h * (0.55 + 0.1 * s), seg(tt, buzz + 0.9 + s * 0.35, buzz + 2.2 + s * 0.35), 26, 40, RED_HI, 40 + s, 160);
            pop(ctx, "LOST 2,480", c.x + c.w / 2, c.y + c.h * 0.2, seg(tt, buzz + 1.0, buzz + 3.0), { size: 18, color: RED_HI, glow: "rgba(255,77,94,.7)" });
          },
        };
      } },
  };
  function vaultSeal(ctx, g, k, t) {
    const b = g.bankM;
    // a ring of gold lightning round the vault, then three bolts sliding shut across it
    const f = Math.floor(t * 14);
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2) * (k > 0.85 ? 1 - (k - 0.85) / 0.3 : 1);
    const L = b.x - 3, R = b.x + b.w + 3, T = b.y - 3, B = b.y + b.h + 3;
    [[L, T, R, T], [R, T, R, B], [R, B, L, B], [L, B, L, T]].forEach(([x1, y1, x2, y2], i) => bolt(ctx, x1, y1, x2, y2, 10, 5, f * 4 + i, 1.8, "rgba(255,226,154,.95)", GOLD));
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const kk = easeOut(seg(k, 0.2 + i * 0.12, 0.45 + i * 0.12));
      if (kk <= 0) continue;
      const y = b.y + b.h * (0.3 + i * 0.22), w = (b.w + 16) * kk;
      ctx.save();
      const lg = ctx.createLinearGradient(0, y - 7, 0, y + 7); lg.addColorStop(0, GOLD_HI); lg.addColorStop(0.5, GOLD); lg.addColorStop(1, GOLD_DK);
      ctx.fillStyle = lg; ctx.shadowColor = GOLD; ctx.shadowBlur = 12;
      rr(ctx, b.x + b.w + 8 - w, y - 7, w, 14, 7); ctx.fill();
      ctx.restore();
    }
    sparks(ctx, b.x + b.w / 2, b.y + b.h * 0.5, seg(k, 0.5, 1), 40, 90, "#FFE29A", 77, 40);
  }

  /* ---------- The reveal: today's run picture, upgraded. ---------- */
  function revealChart(cv, run, w, h) {
    const dpr = 2;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = 14, R = w - 14, T = 30, B = h - 26;
    const top = Math.max(run.bankFull * 1.06, run.banked * 1.12);
    const X = (tick) => L + (R - L) * (tick / run.runTicks), Y = (v) => B - (B - T) * (v / top);
    // gridlines and the warnings
    ctx.strokeStyle = "rgba(255,255,255,.05)"; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const y = Math.round(lerp(B, T, i / 4)) + 0.5; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
    run.warnings.forEach((wn, i) => {
      const x1 = X(wn.from), x2 = Math.max(x1 + 3, X(wn.to));
      const g = ctx.createLinearGradient(0, T, 0, B);
      g.addColorStop(0, wn.surge ? "rgba(255,77,94,.20)" : "rgba(79,227,255,.13)"); g.addColorStop(1, wn.surge ? "rgba(255,77,94,.05)" : "rgba(79,227,255,.03)");
      ctx.fillStyle = g; ctx.fillRect(x1, T - 18, x2 - x1, B - T + 18);
      // the lamps: a small bulb on top of each warning
      ctx.save(); ctx.fillStyle = wn.surge ? RED : CYAN; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc((x1 + x2) / 2, T - 12, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
    // the full line
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(242,199,92,.45)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(L, Y(run.bankFull) + 0.5); ctx.lineTo(R, Y(run.bankFull) + 0.5); ctx.stroke(); ctx.restore();
    text(ctx, "FULL " + num(run.bankFull), L + 2, Y(run.bankFull) - 9, 12, { align: "left", color: "rgba(242,199,92,.75)", weight: 800 });
    // the value held: a gold glow along the floor
    ctx.save(); ctx.beginPath(); ctx.moveTo(L, B);
    run.held.forEach((v, i) => ctx.lineTo(X(i * run.sample), Y(v)));
    ctx.lineTo(X((run.held.length - 1) * run.sample), B); ctx.closePath();
    const hg = ctx.createLinearGradient(0, T, 0, B); hg.addColorStop(0, "rgba(242,199,92,.55)"); hg.addColorStop(1, "rgba(242,199,92,.08)");
    ctx.fillStyle = hg; ctx.fill(); ctx.restore();
    // the banked line, stepping up at each deposit
    ctx.save(); ctx.lineJoin = "round"; ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.shadowColor = GOLD; ctx.shadowBlur = 12;
    ctx.beginPath(); let v = 0; ctx.moveTo(L, Y(0));
    run.deposits.forEach((d) => { ctx.lineTo(X(d.tick), Y(v)); ctx.lineTo(X(d.tick), Y(d.total)); v = d.total; });
    ctx.lineTo(X(run.endTick), Y(v)); ctx.stroke(); ctx.restore();
    // the wipes: a red bolt down into the floor at its tick
    run.wipes.forEach((wp, i) => {
      const x = X(wp.tick);
      bolt(ctx, x + 6, T - 4, x, B - 4, 7, 6, 90 + i, 2, "rgba(255,110,125,.95)", RED);
      text(ctx, "−" + num(wp.value), x + (x > (L + R) / 2 ? -8 : 8), T + 18, 13, { align: x > (L + R) / 2 ? "right" : "left", color: RED_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
    });
    // the deposits
    const biggest = run.deposits.reduce((a, d) => (d.value > (a ? a.value : 0) ? d : a), null);
    run.deposits.forEach((d) => {
      const x = X(d.tick), y = Y(d.total);
      if (d.clutch) { ctx.save(); ctx.shadowColor = GOLD_HI; ctx.shadowBlur = 8; diamond(ctx, x, y, 7, "#F6D77E"); ctx.restore(); diamond(ctx, x, y, 3, "#2A1E05"); }
      else { ctx.fillStyle = d.pressured ? GOLD : "#8A8A99"; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill(); }
    });
    if (biggest) text(ctx, "+" + num(biggest.value), X(biggest.tick) - 8, Y(biggest.total) - 16, 14, { align: "right", color: GOLD_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
    const lastX = X(run.endTick);
    text(ctx, num(run.banked), Math.min(lastX, R) - 2, Y(run.banked) - 18, 16, { align: "right", color: GOLD_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
    text(ctx, "0 s", L, B + 14, 12, { align: "left", color: DIM, weight: 700 });
    text(ctx, "30 s", (L + R) / 2, B + 14, 12, { color: DIM, weight: 700 });
    text(ctx, "60 s", R, B + 14, 12, { align: "right", color: DIM, weight: 700 });
  }
  const REVEAL = {
    reveal: { label: "Reveal · a strong run", run: "win", todayKey: "reveal" },
    "reveal-wipe": { label: "Reveal · a run with a wipe", run: "loss", todayKey: "reveal-wipe" },
  };

  /* ---------- Phones ---------- */
  const C = 2 * Math.PI * 21;
  const TIMER = ["--jz-timer-1", "--jz-timer-2", "--jz-timer-3", "--jz-timer-4", "--jz-timer-5"];
  function header(o) {
    return `<div class="gf"><div class="gf-l"><div class="gf-name">Charge &amp; Bank</div><div class="gf-sub"><span class="gf-dot"></span>Arcade · ${o.sub || "Round 3 of 6"}</div></div>` +
      (o.ring === false ? "<span></span>" : `<svg class="gf-ring" viewBox="0 0 48 48" role="img" aria-label="Time left"><circle class="trk" cx="24" cy="24" r="21"/><circle class="run" cx="24" cy="24" r="21" stroke-dasharray="${C}"/></svg>`) +
      `<div class="gf-r"><div class="gf-score"><small>${o.scoreLabel || "Score"}</small><b data-score>${o.score}</b></div><div class="gf-menu" aria-label="Menu"><i></i><i></i><i></i></div></div></div>`;
  }
  function ringAt(el, k) {
    const ring = el.querySelector(".gf-ring .run");
    if (!ring) return;
    const secs = k * 63, col = secs <= 10 ? 4 : k > 0.75 ? 0 : k > 0.5 ? 1 : k > 0.25 ? 2 : 3;
    ring.style.strokeDashoffset = String(C * (1 - k)); ring.style.stroke = `var(${TIMER[col]})`;
  }
  function makePhone(mount, kind, key, W, H, label) {
    const wrap = document.createElement("div"); wrap.className = "dev";
    if (label) wrap.innerHTML = `<div class="dev-label"><b class="new">${label}</b>${W} × ${H}</div>`;
    const ph = document.createElement("div"); ph.className = "ph"; ph.id = `${key}-${W}`;
    ph.style.width = W + "px"; ph.style.height = H + "px"; ph.dataset.moment = key;
    wrap.appendChild(ph); mount.appendChild(wrap);
    const AH = H - 60;
    if (kind === "reveal") {
      const R = REVEAL[key], run = window.CB_RUNS[R.run];
      const parts = run.parts.map((q) => `<span>${q.label}</span><b>${q.points} / ${q.max}</b>`).join("");
      const lost = run.wiped + run.lostEnd > 0 ? `<span class="lost">Lost ${num(run.wiped)} to surges${run.lostEnd ? `, ${num(run.lostEnd)} unbanked at the buzzer` : ""}</span>` : "";
      ph.innerHTML = header({ score: run.score, sub: "Practice", ring: false, scoreLabel: "Points" }) +
        `<div class="rv" style="top:60px">` +
        `<div class="rv-top"><div class="rv-big"><small>Banked</small><b>${num(run.banked)}</b></div><div class="rv-score"><small>Points</small><b>${run.score}</b></div></div>` +
        `<div class="rv-stats"><div class="rv-stat"><b>${run.clutches} / ${run.chances}</b><span>Clutched</span></div><div class="rv-stat"><b>${num(run.biggest)}</b><span>Biggest</span></div><div class="rv-stat"><b>${run.pressured}</b><span>Under a light</span></div></div>` +
        `<div class="rv-chart"><canvas></canvas></div>` +
        `<div class="rv-key"><span><i class="d"></i>Clutch</span><span><i class="p"></i>Under a light</span><span><i class="c"></i>In a calm</span><span><i class="w"></i>Surge</span><span><i class="f"></i>Fizzle</span>${run.wipes.length ? '<span><i class="x"></i>Wipe</span>' : ""}</div>` +
        `<div class="rv-parts">${parts}${lost}</div>` +
        `<div class="rv-acts" style="margin-bottom:${H >= 760 ? 50 : 16}px"><span>Back</span><span class="g">Play again</span></div></div>`;
      ph.querySelector(".gf-score").style.visibility = "hidden";
      requestAnimationFrame(() => {
        const box = ph.querySelector(".rv-chart");
        revealChart(box.querySelector("canvas"), run, box.clientWidth, box.clientHeight);
      });
      return null;
    }
    const M = kind === "live" ? LIVE[key] : FIN[key];
    ph.innerHTML = header({ score: M.score, sub: kind === "fin" ? "Round 6 of 6" : "Round 3 of 6" });
    const cv = document.createElement("canvas"); cv.className = "world";
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(AH * dpr); cv.style.width = W + "px"; cv.style.height = AH + "px"; cv.style.top = "60px";
    ph.appendChild(cv);
    const ovl = document.createElement("div"); ovl.className = "ovl"; ovl.style.top = "60px"; ovl.style.height = AH + "px"; ph.appendChild(ovl);
    const p = { el: ph, ctx: cv.getContext("2d"), dpr, W, H: AH, g: layout(W, AH), kind, key, M, ovl };
    if (kind === "fin") {
      const d = M.card;
      const rows = d.rows.map(([a, b, c]) => `<div class="bank-r"><span>${a}</span><b class="${c || ""}" data-n="${b}">${b}</b></div>`).join("");
      ovl.insertAdjacentHTML("beforeend", `<div class="bank"><div class="bank-k">${d.k}</div><div class="bank-t">Run banked</div>${rows}<div class="bank-s"><span>Score</span><b data-sc>${d.score}</b></div></div>`);
      p.bank = ovl.querySelector(".bank"); p.sc = ovl.querySelector("[data-sc]"); p.ns = [...ovl.querySelectorAll("[data-n]")];
    }
    phones.push(p);
    return p;
  }
  function drawPhone(p, t) {
    const ctx = p.ctx;
    ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0); ctx.clearRect(0, 0, p.W, p.H);
    if (p.kind === "live") {
      scene(ctx, p.g, p.M.st(t), t);
      ringAt(p.el, p.M.time);
      return;
    }
    const M = CB.MOMENT, tt = t % CB.PERIOD;
    scene(ctx, p.g, p.M.st(Math.min(tt, M + 0.6)), Math.min(tt, M + 0.6));
    const dim = seg(tt, M, M + 0.4) * 0.66;
    const out = seg(tt, CB.PERIOD - 0.3, CB.PERIOD), inn = 1 - seg(tt, 0, 0.2);
    ctx.fillStyle = `rgba(7,7,10,${Math.min(1, dim + out + inn)})`; ctx.fillRect(0, 0, p.W, p.H);
    const c = easeOut(seg(tt, M + 0.15, M + 0.55));
    p.bank.style.opacity = String(c * (1 - out));
    p.bank.style.transform = `translate(-50%, calc(-50% + ${(1 - c) * 18}px))`;
    p.ns.forEach((el, i) => {
      const k = seg(tt, M + 0.55 + i * 0.25, M + 0.95 + i * 0.25), raw = el.dataset.n;
      const m = raw.match(/^([^0-9]*)([0-9,]+)(.*)$/);
      el.textContent = m ? m[1] + num(parseInt(m[2].replace(/,/g, ""), 10) * k) + m[3] : raw;
    });
    p.sc.textContent = String(Math.round(p.M.card.score * easeOut(seg(tt, M + 0.6 + p.ns.length * 0.25, M + 1.5 + p.ns.length * 0.25))));
    ringAt(p.el, Math.max(0, 0.035 - tt * 0.02));
  }
  function drawAll(t) { for (const p of phones) drawPhone(p, t); }
  CB.now = () => (frozen != null ? frozen : (performance.now() - t0) / 1000);
  window.__freeze = (t) => { frozen = t; window.__canvasText = []; drawAll(t); return true; };
  window.__thaw = () => { frozen = null; };
  CB.start = (still) => {
    if (reduce) frozen = still == null ? 2 : still;
    const loop = () => { drawAll(CB.now()); if (frozen == null) requestAnimationFrame(loop); };
    const go = () => { drawAll(CB.now()); requestAnimationFrame(loop); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };

  /* Where each moment's still (and the screenshot tool's frames) are taken. */
  CB.FRAMES = {
    calm: [["", 0.3]], warning: [["", 0.55]], clutch: [["", 0.62 * 2.4]], wipe: [["", 0.34 * 2.4]],
    win: [["moment", 1.25], ["payoff", 3.9], ["run-banked", 7.1]], loss: [["moment", 1.9], ["payoff", 3.7], ["run-banked", 7.1]],
    reveal: [["", 0]], "reveal-wipe": [["", 0]],
  };
  const KIND = { calm: "live", warning: "live", clutch: "live", wipe: "live", win: "fin", loss: "fin", reveal: "reveal", "reveal-wipe": "reveal" };
  CB.LABELS = Object.assign({}, ...Object.entries(LIVE).map(([k, v]) => ({ [k]: v })), ...Object.entries(FIN).map(([k, v]) => ({ [k]: v })), ...Object.entries(REVEAL).map(([k, v]) => ({ [k]: v })));

  /* A page of sheets: for each moment, today at 390 × 844 | the mockup at 390 × 844 | today at 375 × 667 | the mockup at 375 × 667.
     ?phone=<moment>&w=&h= shows one phone alone (the screenshot tool). */
  CB.page = function (mountId, moments, todayDir) {
    const q = new URLSearchParams(location.search);
    const one = q.get("phone");
    if (one) {
      document.body.classList.add("solo");
      document.body.innerHTML = '<div id="solo"></div>';
      makePhone(document.getElementById("solo"), KIND[one], one, Number(q.get("w")), Number(q.get("h")), null);
      document.querySelector(".dev").style.gap = "0";
      CB.start(0); window.__freeze(Number(q.get("t") || 0));
      return;
    }
    const root = document.getElementById(mountId);
    for (const m of moments) {
      const L = CB.LABELS[m];
      root.insertAdjacentHTML("beforeend", `<h2>${L.label}<small>${L.note || ""}</small></h2>`);
      const s = document.createElement("div"); s.className = "sheet"; root.appendChild(s);
      for (const [w, h] of [[390, 844], [375, 667]]) {
        s.insertAdjacentHTML("beforeend", `<div class="dev"><div class="dev-label"><b>Today</b>${L.todayNote || "today’s stage"} · ${w} × ${h}</div><div class="today" style="width:${w}px;height:${h}px"><img src="${todayDir}/today-${L.todayKey}-${w}x${h}.webp" alt="Charge & Bank today, ${w} × ${h}" width="${w}" height="${h}"></div></div>`);
        makePhone(s, KIND[m], m, w, h, "Mockup");
      }
    }
    CB.start(1.0);
  };
  CB.notes = function (m, note) { CB.LABELS[m].note = note; };
})();
