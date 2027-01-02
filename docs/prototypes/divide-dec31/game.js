/* The Divide, rough prototype: the picture, the thumb and the panels. The rules are sim.js's; nothing here changes them. */
{
  const D = globalThis.Divide, A = globalThis.DivideSound;
  const $ = (id) => document.getElementById(id);
  const board = $("board"), stage = $("stage"), sheet = $("sheet"), panel = $("panel"), ring = $("ring"), scoreEl = $("score");
  const c = board.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2, FONT = "Archivo, system-ui, sans-serif";
  const { N, COLS, W, H, RAIL, CX, CY } = D;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;
  const hash = (a, b = 0) => { let h = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };

  let level = D.LEVELS[store("divide-proto-level")] ? store("divide-proto-level") : "normal";
  let s = D.deal(Math.floor(Math.random() * 2 ** 31), level);
  let mode = "menu"; // menu, ready, play, ending, over
  let prev = null, acc = 0, last = 0, clock = 0, freeze = 0, shake = 0, endAt = 0, queue = [], script = null, manual = false;
  let fills = [], pops = [], bits = [], flash = null, burnt = null, ghosts = [], view = null, viewKey = "";

  /* ================= the picture's size ================= */
  let cw = 18, ch = 18, ox = 0, oy = 0, bw = 0, bh = 0, dpr = 1;
  const X = (x) => ox + x * cw, Y = (y) => oy + y * ch;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    // The board keeps its shape; a tall phone may stretch a cell by a tenth, as the game does.
    const uw = W + 2 * RAIL, uh = H + 2 * RAIL;
    cw = Math.min(w / uw, h / uh); ch = Math.min(h / uh, cw * 1.12);
    bw = uw * cw; bh = uh * ch;
    board.width = Math.round(bw * dpr); board.height = Math.round(bh * dpr);
    board.style.width = bw + "px"; board.style.height = bh + "px";
    board.style.left = (w - bw) / 2 + "px"; board.style.top = Math.max(0, (h - bh) / 2) + "px";
    ox = RAIL * cw; oy = RAIL * ch;
    sprites.clear(); baseKey = "";
  }

  /* ================= kept pictures ================= */
  const sprites = new Map();
  function sprite(key, w, h, paint) {
    let e = sprites.get(key);
    if (!e) {
      e = document.createElement("canvas");
      e.width = Math.max(1, Math.ceil(w * dpr)); e.height = Math.max(1, Math.ceil(h * dpr));
      const g = e.getContext("2d"); g.scale(dpr, dpr); paint(g); sprites.set(key, e);
    }
    return e;
  }
  function glow(x, y, r, rgb, a) {
    if (a <= 0 || r <= 0) return;
    const e = sprite("glow" + rgb, 64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${rgb},1)`); q.addColorStop(0.35, `rgba(${rgb},.42)`); q.addColorStop(0.7, `rgba(${rgb},.1)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const was = c.globalAlpha; c.globalAlpha = was * Math.min(1, a); c.drawImage(e, x - r, y - r, r * 2, r * 2); c.globalAlpha = was;
  }
  const rect = (i) => { const col = i % COLS, r = (i / COLS) | 0; const x0 = col === 0 ? 0 : X(col - 1), x1 = col === COLS - 1 ? bw : X(col), y0 = r === 0 ? 0 : Y(r - 1), y1 = r === D.ROWS - 1 ? bh : Y(r); return [x0, y0, x1 - x0, y1 - y0]; };
  function tiles() {
    return sprite("tiles", bw, bh, (g) => {
      g.fillStyle = "#0B2D3A"; g.fillRect(0, 0, bw, bh);
      for (let i = 0; i < N; i++) {
        const [x, y, w, h] = rect(i), v = hash(i) * 0.1;
        const q = g.createLinearGradient(x, y, x + w * 0.7, y + h); q.addColorStop(0, "#186786"); q.addColorStop(0.5, "#135571"); q.addColorStop(1, "#0F4056");
        g.globalAlpha = 0.9 + v; g.fillStyle = q; g.fillRect(x + 0.4, y + 0.4, w - 1.5, h - 1.5); g.globalAlpha = 1;
        g.fillStyle = "rgba(112,206,240,.5)"; g.fillRect(x + 0.4, y + 0.4, w - 1.5, 1);
        g.fillStyle = "rgba(4,20,28,.36)"; g.fillRect(x + 0.4, y + h - 2.4, w - 1.5, 1.4); g.fillRect(x + w - 2.2, y + 0.4, 1.2, h - 1.5);
      }
    });
  }
  let base = document.createElement("canvas"), baseKey = "";
  /** The board as it stands, kept between claims. `on` says which cells show as land. */
  function paintBase(g, on) {
    g.fillStyle = "#060B13"; g.fillRect(0, 0, bw, bh);
    g.strokeStyle = "rgba(30,72,100,.2)"; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= W; i++) { g.moveTo(X(i), 0); g.lineTo(X(i), bh); }
    for (let j = 0; j <= H; j++) { g.moveTo(0, Y(j)); g.lineTo(bw, Y(j)); }
    g.stroke();
    g.save(); g.beginPath();
    for (let i = 0; i < N; i++) if (on(i) && !D.isRail(i)) g.rect(...rect(i));
    g.clip(); g.drawImage(tiles(), 0, 0, bw, bh); g.restore();
    // Solid blocks: cold steel, raised, with a pale rim; yours take a cyan rim.
    for (const b of s.boxes) {
      const x = X(b.c - 1), y = Y(b.y - 1), w = b.w * cw, h = b.h * ch, mine = on(D.cellOf(b.c, b.y));
      const q = g.createLinearGradient(x, y, x + w * 0.5, y + h); q.addColorStop(0, mine ? "#3B7F9A" : "#56627F"); q.addColorStop(0.5, mine ? "#27607A" : "#38435E"); q.addColorStop(1, mine ? "#1B465B" : "#252E45");
      g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.roundRect(x + 1, y + 3, w, h, 3); g.fill();
      g.fillStyle = q; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 3); g.fill();
      g.strokeStyle = mine ? "rgba(120,240,255,.75)" : "rgba(196,210,240,.75)"; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 4.5, y + 4.5, w - 9, h - 9, 2); g.stroke();
    }
    // The land's bright edge.
    g.beginPath();
    for (let i = 0; i < N; i++) {
      if (D.isRail(i) || !on(i)) continue;
      const [x, y, w, h] = rect(i);
      const open = (m) => !D.isRail(m) && !on(m);
      if (open(i - COLS)) { g.moveTo(x, y); g.lineTo(x + w, y); }
      if (open(i + COLS)) { g.moveTo(x, y + h); g.lineTo(x + w, y + h); }
      if (open(i - 1)) { g.moveTo(x, y); g.lineTo(x, y + h); }
      if (open(i + 1)) { g.moveTo(x + w, y); g.lineTo(x + w, y + h); }
    }
    g.lineCap = "square";
    for (const [w, col] of [[14, "rgba(44,226,244,.05)"], [9, "rgba(44,226,244,.08)"], [5, "rgba(44,226,244,.16)"], [2, "#26FAFF"]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
    // The rail and its light.
    const reach = clamp(bw * 0.11, 26, 48);
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, reach, 0, 0, 0, reach, bh], [bw, 0, bw - reach, 0, bw - reach, 0, reach, bh], [0, 0, 0, reach, 0, 0, bw, reach], [0, bh, 0, bh - reach, 0, bh - reach, bw, reach]]) {
      const q = g.createLinearGradient(x0, y0, x1, y1);
      for (const [k, a] of [[0, 0.6], [0.12, 0.42], [0.3, 0.22], [0.55, 0.1], [0.8, 0.03], [1, 0]]) q.addColorStop(k, `rgba(42,216,240,${a})`);
      g.fillStyle = q; g.fillRect(rx, ry, rw, rh);
    }
    g.beginPath(); g.roundRect(1.5, 1.5, bw - 3, bh - 3, 5);
    for (const [w, col] of [[5.4, "rgba(30,220,250,.26)"], [2.6, "#1ADCFF"], [1.1, "#B9FBFF"]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
  }
  function drawBase(now) {
    // A new claim runs out from where the wire got home; until it reaches a cell, the cell still shows open.
    fills = fills.filter((f) => now - f.at < f.ms);
    if (fills.length) {
      const wait = new Set();
      for (const f of fills) { const k = 1 - (1 - (now - f.at) / f.ms) ** 2; for (let i = 0; i < f.cells.length; i++) if (f.far[i] > k) wait.add(f.cells[i]); }
      paintBase(c, (i) => s.own[i] === 1 && !wait.has(i));
      baseKey = "";
      return;
    }
    const key = `${s.seed}:${s.cuts.length}:${board.width}x${board.height}`;
    if (key !== baseKey) {
      base.width = board.width; base.height = board.height;
      const g = base.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); paintBase(g, (i) => s.own[i] === 1); baseKey = key;
    }
    c.drawImage(base, 0, 0, bw, bh);
  }

  /* ================= the pieces ================= */
  function zig(ax, ay, bx, by, sway, seed, stepPx = 7) {
    const len = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(2, Math.round(len / stepPx)), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let i = 0; i <= n; i++) { const k = i / n, o = i === 0 || i === n ? 0 : (hash(seed, i) - 0.5) * 2 * sway; const x = mix(ax, bx, k) + nx * o, y = mix(ay, by, k) + ny * o; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  }
  const strokes = (list) => { for (const [w, col] of list) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); } };
  function boltMark(g, x, y, r) { g.beginPath(); [[0.12, -0.62], [-0.42, 0.1], [-0.04, 0.1], [-0.14, 0.62], [0.42, -0.14], [0.03, -0.14]].forEach(([a, b], i) => (i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r))); g.closePath(); }
  function beacon(b, now) {
    const x = X(CX[b.cell]), y = Y(CY[b.cell]), r = Math.min(cw, ch) * 0.82, held = b.got > 0;
    glow(x, y, r * (held ? 3 : 3.6), "255,196,96", held ? 0.55 : 0.3 + (still ? 0 : 0.07 * Math.sin(now / 430)));
    const e = sprite("coin" + held, r * 4, r * 4, (g) => {
      const m = r * 2, q = g.createRadialGradient(m, m, 1, m, m, r);
      if (held) { q.addColorStop(0, "#FFD48A"); q.addColorStop(1, "#F9B46E"); } else { q.addColorStop(0, "#A8955A"); q.addColorStop(1, "#7E6636"); }
      g.fillStyle = q; g.beginPath(); g.arc(m, m, r, 0, TAU); g.fill(); g.strokeStyle = held ? "#FFEFA4" : "#F5C672"; g.lineWidth = 2; g.stroke();
      if (!held) { g.strokeStyle = "rgba(222,184,112,.72)"; g.lineWidth = 1; g.beginPath(); g.arc(m, m, r * 1.5, 0, TAU); g.stroke(); }
      boltMark(g, m, m, r * 1.05); g.fillStyle = held ? "#FFF9EC" : "#FFFBAA"; g.fill();
    });
    c.drawImage(e, x - r * 2, y - r * 2, r * 4, r * 4);
  }
  const RED = "255,34,74", VIO = "190,84,255";
  /** Where a spark is about to go: its real path, bounces and all, thin and fading. */
  function pathAhead(p) {
    const q = { ...p }, spd = (s.lv.speed * D.pace(s)) / 60, pts = [[q.x, q.y]];
    const n = p.awake ? 42 : 34;
    for (let i = 1; i <= n; i++) { D.stepSpark(s, q, spd); if (i % 3 === 0) pts.push([q.x, q.y]); }
    const hot = p.k && p.awake;
    c.lineCap = "round";
    for (let i = 1; i < pts.length; i++) {
      const a = (hot ? 0.95 : p.k ? 0.62 : 0.6) * (1 - (i / pts.length) * 0.75);
      c.strokeStyle = p.k ? `rgba(206,120,255,${a})` : `rgba(255,62,88,${a})`; c.lineWidth = hot ? 2.4 : 1.6;
      c.beginPath(); c.moveTo(X(pts[i - 1][0]), Y(pts[i - 1][1])); c.lineTo(X(pts[i][0]), Y(pts[i][1])); c.stroke();
    }
  }
  function spark(p, x, y, beat, n) {
    const r = D.R * Math.min(cw, ch);
    if (!p.k) { // a bouncer: red plasma
      glow(x, y, r * 7, RED, 0.6); glow(x, y, r * 4, "255,60,100", 0.8);
      c.beginPath();
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + n + (hash(beat, i + n * 9) - 0.5) * 0.5, f = r * (2.2 + 1.1 * hash(beat, i + 20 + n)); zig(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * f, y + Math.sin(a) * f, r * 0.5, beat * 31 + i + n * 7, r * 0.8); }
      strokes([[2.6, "rgba(255,34,74,.55)"], [1.2, "#FF9DB2"]]);
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      return;
    }
    // A hunter: a violet dart, its nose the way it is going; it flares when it has smelt a wire.
    const a = Math.atan2(p.vy, p.vx), hot = p.awake;
    glow(x, y, r * (hot ? 8 : 6), VIO, hot ? 0.95 : 0.6);
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(r * 2.3, 0); c.lineTo(-r * 1.7, r * 1.65); c.lineTo(-r * 0.7, 0); c.lineTo(-r * 1.7, -r * 1.65); c.closePath();
    c.fillStyle = hot ? "#D58CFF" : "#8A3FD6"; c.fill(); c.lineJoin = "round"; c.lineWidth = 1.4; c.strokeStyle = hot ? "#FFFFFF" : "#E3BCFF"; c.stroke();
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU); c.fill();
    c.restore();
  }
  let tail = [];
  function patrol(now) {
    const q = s.patrol, g = q.glide / 24;
    const x = X(mix(q.x, q.gx, g)), y = Y(mix(q.y, q.gy, g));
    tail.push([x, y]); if (tail.length > 16) tail.shift();
    if (g > 0) tail = [[x, y]];
    c.lineCap = "round";
    for (let i = 1; i < tail.length; i++) { c.strokeStyle = `rgba(255,90,70,${(i / tail.length) * 0.8})`; c.lineWidth = 2 + (i / tail.length) * 4; c.beginPath(); c.moveTo(...tail[i - 1]); c.lineTo(...tail[i]); c.stroke(); }
    const r = Math.min(cw, ch) * 0.36, beat = Math.floor(now / 70);
    c.globalAlpha = g > 0 ? 0.45 : 1;
    glow(x, y, r * 6, "255,70,50", 0.85); glow(x, y, r * 3, "255,150,120", 0.9);
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + now / 160; zig(x, y, x + Math.cos(a) * r * 2.4, y + Math.sin(a) * r * 2.4, 2, beat * 5 + i, 4); } strokes([[2.4, "rgba(255,80,50,.7)"], [1.1, "#FFE0D6"]]);
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "#FF4A34"; c.lineWidth = 2; c.stroke();
    c.globalAlpha = 1;
  }
  /** The wire as points: where it left, each cell, then you. */
  const wirePts = (px, py) => [[CX[s.anchor], CY[s.anchor]], ...s.trail.slice(0, s.idx[s.cell]).map((i) => [CX[i], CY[i]]), [px, py]];
  function wire(px, py, now) {
    if (!D.out(s)) return;
    const pts = wirePts(px, py), beat = Math.floor(now / 45), from = s.seats.reduce((a, f) => (f.hold <= 0 && f.at > a ? f.at : a), -1);
    const line = (a, b) => { // part of the wire, a to b cells along
      c.beginPath(); let begun = false;
      for (let i = 1; i < pts.length; i++) {
        const lo = i - 1, len = i === pts.length - 1 ? Math.max(0.001, D.head(s) - lo) : 1, hi = lo + len;
        if (hi <= a || lo >= b) continue;
        const k0 = clamp((a - lo) / len, 0, 1), k1 = clamp((b - lo) / len, 0, 1), P = pts[i - 1], Q = pts[i];
        if (!begun) { c.moveTo(X(mix(P[0], Q[0], k0)), Y(mix(P[1], Q[1], k0))); begun = true; }
        c.lineTo(X(mix(P[0], Q[0], k1)), Y(mix(P[1], Q[1], k1)));
      }
    };
    c.lineJoin = "round"; c.lineCap = "butt";
    line(Math.max(0, from), 1e9);
    strokes([[13, "rgba(34,226,245,.12)"], [8, "rgba(34,226,245,.25)"], [4.4, "#34E4FC"], [1.8, "#FFFFFF"]]);
    // The burnt part glows like an ember; a flame stands on the front of every fire, small while it smoulders.
    if (from >= 0) { line(0, from); strokes([[7, "rgba(255,90,30,.22)"], [3, "#A8401C"], [1.2, "#FFB070"]]); }
    for (const f of s.seats) {
      if (f.at < from) continue;
      const i = Math.min(pts.length - 1, Math.floor(f.at) + 1), lo = i - 1, len = i === pts.length - 1 ? Math.max(0.001, D.head(s) - lo) : 1, k = clamp((f.at - lo) / len, 0, 1);
      const fx = X(mix(pts[i - 1][0], pts[i][0], k)), fy = Y(mix(pts[i - 1][1], pts[i][1], k)), z = f.hold > 0 ? 0.35 + 0.65 * (1 - f.hold / s.lv.smoulder) : 1;
      glow(fx, fy, 40 * z, "255,120,30", 0.95); glow(fx, fy, 20 * z, "255,220,130", 1);
      c.beginPath(); for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + hash(beat, j); zig(fx, fy, fx + Math.cos(a) * z * (9 + 9 * hash(beat, j + 9)), fy + Math.sin(a) * z * (9 + 9 * hash(beat, j + 9)) - 3, 3, beat + j, 5); } strokes([[3.4, "#FF7A22"], [1.6, "#FFF0B8"]]);
      if (!still && bits.length < 160) bits.push({ x: fx, y: fy, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, t: now, ms: 350 + Math.random() * 250, col: Math.random() < 0.5 ? "#FFC060" : "#FF6A2B", r: 2 });
    }
  }
  function you(x, y, now) {
    if (s.ended === "lives") return;
    const beat = 0.5 + 0.5 * Math.sin(now / 150), a = s.shield && !still ? 0.55 + 0.45 * Math.sin(now / 45) : 1;
    c.globalAlpha = clamp(a, 0.25, 1);
    glow(x, y, 34 + (s.charge ? 14 : 0), "255,206,92", 0.6 + 0.1 * beat); glow(x, y, 17, "255,240,176", 1);
    c.fillStyle = "#FFFBEA"; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 2.6 : 15, q = (i / 8) * TAU; const f = i ? c.lineTo : c.moveTo; f.call(c, x + Math.cos(q) * r, y + Math.sin(q) * r); } c.closePath(); c.fill();
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x, y, 5.6, 0, TAU); c.fill();
    if (s.charge) { // charged: lightning runs round you
      const b = Math.floor(now / 60); c.beginPath();
      for (let i = 0; i < 3; i++) { const q0 = now / 260 + (i * TAU) / 3; for (let k = 0; k <= 6; k++) { const q = q0 + k * 0.24, r = 17 + 5 * (hash(b, i * 9 + k) - 0.5); if (k) c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); else c.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } }
      c.lineCap = "round"; strokes([[5, "rgba(255,200,90,.35)"], [2.2, "#FFF1C4"]]);
    }
    c.globalAlpha = 1;
  }

  /* ================= what this cut would take ================= */
  /** While you are out: straight on from here, what would closing take? While charged: what would the lightning take? */
  function look() {
    if (mode !== "play" || s.ended) { view = null; return; }
    const here = s.to >= 0 ? s.to : s.cell, key = `${here}:${s.dir}:${s.trail.length}:${s.charge}:${s.tick >> 2}`;
    if (key === viewKey) return;
    viewKey = key; view = null;
    if (D.out(s) && s.dir >= 0) {
      const cells = s.trail.slice(), ahead = [];
      let m = here, ok = D.solid(s, here);
      for (let i = 0; i < 40 && !ok; i++) { m = D.move(m, s.dir); if (m < 0 || s.idx[m]) break; if (D.solid(s, m)) { ok = true; break; } cells.push(m); ahead.push(m); }
      if (ok) view = [{ ...D.judge(s, cells), ahead, end: m, gold: false }];
    } else if (s.charge && !D.out(s)) {
      const list = [];
      for (let d = 0; d < 4; d++) { const m = D.move(here, d); if (m < 0 || s.own[m]) continue; const l = D.line(s, here, d); if (l) list.push({ ...D.judge(s, l.cells, true), ahead: l.cells, end: l.end, from: here, gold: true }); }
      list.sort((a, b) => b.gain - a.gain);
      view = list.length ? list : null;
    }
  }
  function drawLook(now) {
    if (!view) return;
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 110);
    view.forEach((v, n) => {
      if (n === 0) {
        const mark = [];
        v.sizes.forEach((size, k) => {
          const f = v.fate[k]; if (f === "open") return;
          c.beginPath(); let sx = 0, sy = 0;
          for (let i = 0; i < N; i++) if (v.names[i] === k) { c.rect(...rect(i)); sx += CX[i]; sy += CY[i]; }
          c.fillStyle = f === "cage" ? `rgba(255,255,255,${0.14 + 0.16 * pulse})` : v.gold ? "rgba(255,206,110,.2)" : "rgba(60,226,250,.17)"; c.fill();
          mark.push({ x: sx / size, y: sy / size, f, size });
        });
        for (const m of mark) if (m.f === "cage") label("Cage", X(m.x), Y(m.y), 15, "#FFFFFF");
        const big = mark.filter((m) => m.f === "claim").sort((a, b) => b.size - a.size)[0];
        if (big && v.pct >= 0.04) label(`${Math.round(v.pct * 100)}%`, X(big.x), Y(big.y), 15 + 22 * Math.min(1, v.pct / 0.3), v.gold ? "#FFE3A0" : "#C8F8FF");
      }
      if (!v.ahead.length) return;
      c.setLineDash(v.gold ? [7, 6] : [2, 7]); c.lineDashOffset = still ? 0 : -now / 24; c.lineCap = "round";
      c.beginPath(); const f = v.gold ? v.from : v.ahead[0]; c.moveTo(X(CX[f]), Y(CY[f])); c.lineTo(X(CX[v.end]), Y(CY[v.end]));
      if (v.gold) strokes([[5, `rgba(255,200,90,${n ? 0.12 : 0.3})`], [2, n ? "rgba(255,236,180,.45)" : "#FFF1C4"]]); else strokes([[2, "rgba(120,240,255,.6)"]]);
      c.setLineDash([]);
    });
  }
  function label(words, x, y, size, col, a = 1) {
    c.font = `800 ${size}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const half = c.measureText(words).width / 2 + 6; x = clamp(x, half, bw - half); y = clamp(y, size, bh - size);
    const was = c.globalAlpha; c.globalAlpha = was * a; c.strokeStyle = "rgba(3,8,14,.6)"; c.lineWidth = 5; c.strokeText(words, x, y); c.fillStyle = col; c.fillText(words, x, y); c.globalAlpha = was;
  }

  /* ================= what just happened ================= */
  function shards(x, y, n, speed, cols, now) { if (still) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: now, ms: 350 + Math.random() * 450, col: cols[i % cols.length], r: 1.5 + Math.random() * 2 }); } }
  function hear(now) {
    for (const e of s.events) {
      if (e.e === "leave") A.say.leave();
      if (e.e === "fire") { A.say.fire(); shards(X(e.x), Y(e.y), 14, 110, ["#FFC060", "#FF6A2B", "#FFFFFF"], now); }
      if (e.e === "bolt") { A.say.bolt(); flash = { a: e.from, b: e.end, t: now }; shake = 9; }
      if (e.e === "cut") {
        const ex = CX[e.end], ey = CY[e.end]; let most = 0.001;
        const far = e.cells.map((i) => { const d = Math.hypot(CX[i] - ex, CY[i] - ey); if (d > most) most = d; return d; });
        fills.push({ cells: e.cells, far: far.map((d) => d / most), at: now, ms: still ? 1 : 260 + 320 * Math.min(1, e.p / 0.25) });
        A.say.cut(e.p);
        const big = Math.min(1, e.p / 0.25); let sx = 0, sy = 0;
        for (const i of e.cells) { sx += CX[i]; sy += CY[i]; }
        const mx = X(sx / e.cells.length), my = Y(sy / e.cells.length);
        const pts = Math.round(e.pts), pc = Math.round(e.p * 100);
        const did = [`+${pts}`, e.caged && (e.caged > 1 ? `${e.caged} caged` : "caged"), e.saved && "beat the fire"].filter(Boolean).join(", ");
        if (e.caged && e.p < 0.1) pops.push({ words: e.caged > 1 ? `${e.caged} caged!` : "Caged!", x: mx, y: my - 12, size: 26, col: "#FFFFFF", t: now, ms: 1100 });
        else if (e.p >= 0.05) pops.push({ words: `${pc}%`, sub: did, x: mx, y: my, size: 22 + 34 * big, col: "#FFE9B0", t: now, ms: 900 + 700 * big });
        else pops.push({ words: `${Math.max(1, pc)}%`, x: mx, y: my, size: 14, col: "#9FD6E4", t: now, ms: 600 });
        if (e.p >= 0.15) { shake = Math.max(shake, 5 + 6 * big); freeze = Math.max(freeze, still ? 0 : 60 + 60 * big); shards(X(ex), Y(ey), 34, 210, ["#FFFFFF", "#7FF2FF", "#FFE3A0"], now); }
      }
      if (e.e === "cage") { A.say.cage(); freeze = Math.max(freeze, still ? 0 : 130); shake = Math.max(shake, 7); ghosts.push({ x: X(e.x), y: Y(e.y), k: s.sparks[e.i].k, t: now }); shards(X(e.x), Y(e.y), 26, 150, s.sparks[e.i].k ? ["#D58CFF", "#FFFFFF"] : ["#FF6A8C", "#FFFFFF"], now); }
      if (e.e === "charge") A.say.charge();
      if (e.e === "beacon") { A.say.beacon(); shards(X(e.x), Y(e.y), 24, 130, ["#FFE3A0", "#FFC45A", "#FFFFFF"], now); }
      if (e.e === "hit") { A.say.hit(); shake = 13; freeze = Math.max(freeze, still ? 0 : 160); shards(X(e.x), Y(e.y), 44, 220, ["#FF6A8C", "#FFFFFF", "#FF2E58"], now); if (e.wire.length) burnt = { pts: [e.anchor, ...e.wire], t: now }; pops.push({ words: e.why === "fire" ? "Burnt" : "Patrol", x: X(e.x), y: Y(e.y) - 34, size: 24, col: "#FFB3C0", t: now, ms: 1000 }); }
      if (e.e === "end") { mode = "ending"; endAt = now + (still ? 600 : 1500); (e.how === "won" ? A.say.won : A.say.over)(); if (e.how === "won") shards(bw / 2, bh / 2, 90, 330, ["#FFE3A0", "#FFFFFF", "#7FF2FF"], now); }
    }
    s.events.length = 0;
  }

  /* ================= one frame ================= */
  function draw(now, k) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0.3 && !still) { c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; } else shake = 0;
    drawBase(now);
    if (mode === "menu") { s.beacons.forEach((b) => beacon(b, now)); s.sparks.forEach((p, i) => { pathAhead(p); spark(p, X(p.x), Y(p.y), Math.floor(now / 90), i); }); return; }
    const pos = (a, b) => (a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2 ? [mix(a[0], b[0], k), mix(a[1], b[1], k)] : b);
    const [px, py] = pos(prev && prev.you, [s.px, s.py]), beat = Math.floor(now / 85);
    look(); drawLook(now);
    s.beacons.forEach((b) => beacon(b, now));
    s.sparks.forEach((p) => { if (!p.out) pathAhead(p); });
    wire(px, py, now);
    if (burnt && now - burnt.t < 600) { c.globalAlpha = 1 - (now - burnt.t) / 600; c.beginPath(); for (let i = 1; i < burnt.pts.length; i++) zig(X(CX[burnt.pts[i - 1]]), Y(CY[burnt.pts[i - 1]]), X(CX[burnt.pts[i]]), Y(CY[burnt.pts[i]]), 4, beat * 13 + i); strokes([[6, "rgba(255,60,60,.4)"], [2, "#FFC2D4"]]); c.globalAlpha = 1; }
    s.sparks.forEach((p, i) => { if (p.out) return; const [x, y] = pos(prev && prev.sparks[i], [p.x, p.y]); spark(p, X(x), Y(y), beat, i); });
    patrol(now);
    ghosts = ghosts.filter((g) => now - g.t < 700);
    for (const g of ghosts) { const a = 1 - (now - g.t) / 700, r = 14 + 44 * (1 - a); glow(g.x, g.y, 60 * a, g.k ? VIO : RED, a); c.globalAlpha = a; c.strokeStyle = "#FFFFFF"; c.lineWidth = 3 * a; c.strokeRect(g.x - r / 2, g.y - r / 2, r, r); c.globalAlpha = 1; }
    if (flash && now - flash.t < 520) {
      const a = 1 - (now - flash.t) / 520, b = Math.floor((now - flash.t) / 130); c.globalAlpha = a; c.lineCap = "round";
      c.beginPath(); zig(X(CX[flash.a]), Y(CY[flash.a]), X(CX[flash.b]), Y(CY[flash.b]), 9, 77 + b, 13); strokes([[26 * a, "rgba(255,196,84,.25)"], [12 * a, "rgba(255,226,150,.5)"], [5, "#FFF1C4"], [2.4, "#FFFFFF"]]); c.globalAlpha = 1;
    }
    you(X(px), Y(py), now);
    bits = bits.filter((b) => now - b.t < b.ms);
    for (const b of bits) { const t = (now - b.t) / 1000; c.globalAlpha = 1 - (now - b.t) / b.ms; c.fillStyle = b.col; c.fillRect(b.x + b.vx * t - b.r / 2, b.y + b.vy * t + 60 * t * t - b.r / 2, b.r, b.r); }
    c.globalAlpha = 1;
    pops = pops.filter((p) => p.size && now - p.t < p.ms);
    for (const p of pops) { const t = (now - p.t) / p.ms, pop = still ? 1 : Math.min(1, t * 9), a = Math.min(1, (1 - t) * 3), size = p.size * (0.6 + 0.4 * pop); label(p.words, p.x, p.y - t * 14, size, p.col, a); if (p.sub) label(p.sub, p.x, p.y - t * 14 + size * 0.5 + 12, Math.max(14, size * 0.42), "#FFFFFF", a); }
    hud();
    if (mode === "ready") { label("Swipe to go", bw / 2, bh * 0.8, 22, "#FFFFFF"); }
  }
  /** The land claimed as a whole number: never 75 before the board is won. */
  const land = () => { const p = Math.round(D.pct(s) * 100); return s.ended === "won" ? Math.max(75, p) : Math.min(74, p); };
  function hud() {
    for (let i = 0; i < D.LIVES; i++) { const x = 18 + i * 17, y = 20; if (i < s.lives) { glow(x, y, 11, "34,226,245", 1); c.fillStyle = "#D6FCFF"; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); } else { c.strokeStyle = "#D8344E"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.stroke(); } }
    const now = `${land()}%`, goal = `/ ${D.GOAL * 100}%`;
    c.font = `900 18px ${FONT}`; const a = c.measureText(now).width; c.font = `800 14px ${FONT}`; const b = c.measureText(goal).width, x = (bw - a - b - 5) / 2;
    c.textAlign = "left"; c.textBaseline = "middle"; c.strokeStyle = "rgba(3,8,14,.6)"; c.lineWidth = 5; c.lineJoin = "round";
    for (const [f, t, at] of [["900 18px ", now, x], ["800 14px ", goal, x + a + 5]]) { c.font = f + FONT; c.strokeText(t, at, 20); c.fillStyle = "#FFFFFF"; c.fillText(t, at, 20); }
  }
  let ringKey = "";
  function drawRing() {
    const left = (D.TICKS - s.tick) / D.TICKS, secs = Math.ceil((D.TICKS - s.tick) / 60), lastTen = secs <= 10 && mode !== "menu", key = `${Math.round(left * 400)}:${lastTen ? secs : ""}`;
    if (key === ringKey) return;
    if (lastTen && mode === "play" && ringKey && !ringKey.endsWith(":" + secs)) A.say.tick();
    ringKey = key;
    const g = ring.getContext("2d"), q = D.TICKS / 60 - 10, on = q - (secs - 10), col = lastTen ? "#E5484D" : ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38"][clamp(Math.floor((on / q) * 4), 0, 3)];
    g.setTransform(3, 0, 0, 3, 0, 0); g.clearRect(0, 0, 46, 46);
    g.lineWidth = 3.4; g.strokeStyle = "#1E2640"; g.beginPath(); g.arc(23, 23, 20, 0, TAU); g.stroke();
    g.strokeStyle = col; g.lineCap = "round"; g.beginPath(); g.arc(23, 23, 20, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke();
    if (lastTen) { g.font = `900 24px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#E5484D"; g.fillText(secs, 23, 24.5); }
    else { g.strokeStyle = "#FF4B4B"; g.lineWidth = 2.6; g.lineJoin = "round"; g.strokeRect(13, 13, 20, 20); g.fillStyle = "#FF4B4B"; g.fillRect(13, 23, 10, 10); g.beginPath(); g.moveTo(23, 23); g.lineTo(23, 18); g.lineTo(29, 18); g.stroke(); }
    ring.setAttribute("aria-label", `${secs} seconds left`);
  }
  function tick() {
    prev = { you: [s.px, s.py], sparks: s.sparks.map((p) => [p.x, p.y]) };
    let input;
    if (script) { if (script.length && script[0][0] === s.tick) input = script.shift()[1]; }
    else if (queue.length && s.want < 0) input = queue.shift();
    const cuts = s.cuts.length + s.hits.length;
    D.step(s, input);
    if (s.cuts.length + s.hits.length !== cuts) queue = [];
  }
  function frame(now, dt) {
    if (mode === "play" && freeze <= 0) {
      acc = Math.min(acc + dt, 100);
      while (acc >= 1000 / 60 && mode === "play" && freeze <= 0) { acc -= 1000 / 60; tick(); hear(now); }
    } else if (freeze > 0) { freeze -= dt; hear(now); }
    draw(now, clamp(acc / (1000 / 60), 0, 1));
    drawRing();
    const total = D.score(s).total; if (scoreEl.textContent !== String(total)) scoreEl.textContent = total;
    const w = mode === "play" && D.out(s) ? D.head(s) : 0;
    A.hold(w, w && s.fire >= 0 ? clamp(1 - (w - s.fire) / 10, 0.05, 1) : 0, mode === "play" && s.charge);
    if (mode === "ending" && now > endAt) { mode = "over"; result(); }
  }
  function loop(t) { const dt = last ? Math.min(100, t - last) : 16; last = t; if (!manual) { clock += dt; frame(clock, dt); } requestAnimationFrame(loop); }

  /* ================= the thumb ================= */
  let from = null;
  const press = (d) => {
    if (mode === "ready" && d < 4) mode = "play";
    if (mode !== "play") return;
    if (d === 4) { queue = [4]; return; }
    if (queue.length > 1) queue.length = 1;
    queue.push(d);
  };
  stage.addEventListener("pointerdown", (e) => { if (mode !== "play" && mode !== "ready") return; e.preventDefault(); A.wake(); from = { id: e.pointerId, x: e.clientX, y: e.clientY, d: -1, t: performance.now() }; });
  addEventListener("pointermove", (e) => {
    if (!from || e.pointerId !== from.id) return;
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const dx = p.clientX - from.x, dy = p.clientY - from.y, ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 13 || Math.max(ax, ay) < 1.25 * Math.min(ax, ay)) continue;
      const d = ax > ay ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
      // One thumb, never lifted: a new turn counts the moment the thumb changes its mind.
      if (d !== from.d) press(d);
      from.d = d; from.x = p.clientX; from.y = p.clientY;
    }
  });
  const lift = (e) => { if (from && e.pointerId === from.id) { if (from.d < 0 && performance.now() - from.t < 300) press(4); from = null; } };
  addEventListener("pointerup", lift); addEventListener("pointercancel", lift);
  stage.addEventListener("touchmove", (e) => { if (mode === "play" || mode === "ready") e.preventDefault(); }, { passive: false });
  addEventListener("keydown", (e) => {
    const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, " ": 4 }[e.key];
    if (d === undefined || (mode !== "play" && mode !== "ready")) return;
    e.preventDefault(); if (!e.repeat) { A.wake(); press(d); }
  });
  // Leaving the page stops the clock where it is.
  document.addEventListener("visibilitychange", () => { last = 0; if (document.hidden) A.hold(0, 0, false); });

  /* ================= the panels ================= */
  const levels = () => `<div class="levels" role="radiogroup" aria-label="Level">${Object.entries(D.LEVELS).map(([id, l]) => `<button type="button" role="radio" data-level="${id}" aria-checked="${id === level}">${l.name}</button>`).join("")}</div>`;
  const PROTO = `<p class="proto">A rough prototype, not the finished game. Nothing here counts.</p>`;
  function menu() {
    mode = "menu"; sheet.hidden = false; $("stop").style.visibility = "hidden";
    panel.innerHTML = `<h1>How it plays</h1>
      <ul><li><b>Swipe to steer.</b> Run out from your land, cut off a piece of the board, get home. Tap to stop on your own land.</li>
      <li><b>Cut big.</b> Twice the land is worth four times the points.</li>
      <li><b>Fire.</b> A spark on your wire sets it burning. Beat the fire home and you keep the cut.</li>
      <li><b>Cage.</b> Shut a spark in a small pocket and it goes out for good. Your next trip is lightning, straight across.</li>
      <li><b>Watch your edge.</b> The patrol runs round it. Claim ${D.GOAL * 100}% to win.</li></ul>
      ${levels()}<button type="button" class="go" data-go>Play</button>${PROTO}`;
  }
  function result() {
    const r = D.score(s), S = D.SCORE, key = `divide-proto-best-${level}`, best = Number(store(key) || 0), top = r.total > best;
    if (top) store(key, r.total);
    sheet.hidden = false; $("stop").style.visibility = "hidden";
    const part = (n, v, m) => `<div class="part"><span>${n}</span><i><u style="width:${(100 * v) / m}%"></u></i><b>${Math.round(v)} <small>/ ${m}</small></b></div>`;
    const fire = s.hits.filter((h) => h.why === "fire").length, pat = s.hits.length - fire, big = s.cuts.reduce((a, b) => (b.p > a.p ? b : a), { p: 0, pts: 0 });
    const facts = [`${land()}% of the board in ${(s.endTick / 60).toFixed(0)} seconds, ${s.cuts.length} cut${s.cuts.length === 1 ? "" : "s"}.`];
    if (big.p) facts.push(`Biggest cut ${Math.round(big.p * 100)}%, worth ${Math.round(big.pts)}.`);
    if (s.cages) facts.push(`${s.cages} spark${s.cages === 1 ? "" : "s"} caged.`);
    if (s.hits.length) facts.push(`Lives lost: ${[fire && `${fire} to fire`, pat && `${pat} to the patrol`].filter(Boolean).join(", ")}.`);
    panel.innerHTML = `<h1>${{ won: "The board is yours", lives: "Out of lives", time: "Time’s up" }[s.ended]}</h1>
      <div class="total"><strong>${r.total}</strong><span>/ 200</span><em>${top ? "Your best" : `Best ${best}`} on ${D.LEVELS[level].name}</em></div>
      <div class="parts">${part("Cuts", r.cuts, S.cuts)}${part("Beacons", r.beacons, S.beacon * 3)}${part("Cages", r.cages, S.cage * S.cages)}${part("Time left", r.time, S.time)}${part("Lives left", r.lives, S.life * 2)}</div>
      <p class="facts">${facts.join(" ")}</p>${levels()}<button type="button" class="go" data-go>Play again</button>${PROTO}`;
  }
  function start(seed) {
    s = D.deal(seed ?? Math.floor(Math.random() * 2 ** 31), level);
    prev = null; acc = 0; freeze = 0; shake = 0; queue = []; fills = []; pops = []; bits = []; ghosts = []; flash = null; burnt = null; tail = []; view = null; viewKey = ""; baseKey = ""; script = null;
    sheet.hidden = true; $("stop").style.visibility = "visible"; mode = "ready";
  }
  panel.addEventListener("click", (e) => {
    const l = e.target.closest("[data-level]");
    if (l) { level = l.dataset.level; store("divide-proto-level", level); panel.querySelectorAll("[data-level]").forEach((b) => b.setAttribute("aria-checked", String(b === l))); if (mode === "menu") { s = D.deal(Math.floor(Math.random() * 2 ** 31), level); baseKey = ""; } }
    if (e.target.closest("[data-go]")) { A.wake(); start(); }
  });
  $("stop").addEventListener("click", () => { s = D.deal(Math.floor(Math.random() * 2 ** 31), level); baseKey = ""; menu(); });
  const soundIcon = () => { const b = $("sound"); b.setAttribute("aria-pressed", String(A.on)); b.setAttribute("aria-label", A.on ? "Sound on" : "Sound off"); b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${A.on ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`; };
  $("sound").addEventListener("click", () => { A.set(!A.on); soundIcon(); });
  addEventListener("resize", resize); new ResizeObserver(resize).observe(stage);
  // For the picture-taking script only (shots.mjs): deal a known board, replay a run, step by hand.
  globalThis.divideProto = {
    start(seed, lv, inputs) { level = lv; start(seed); script = inputs || null; mode = "play"; manual = true; },
    run(n, input) { for (let i = 0; i < n; i++) { if (input !== undefined && i === 0) queue.push(input); clock += 1000 / 60; frame(clock, 1000 / 60 + 0.001); } return { tick: s.tick, mode, cell: s.cell, dir: s.dir, out: D.out(s), charge: s.charge, lives: s.lives, pct: D.pct(s), fire: s.fire, score: D.score(s).total }; },
    get s() { return s; },
  };
  soundIcon(); resize(); menu(); requestAnimationFrame(loop);
}
