/** Grappler prototype: the picture. It reads the state and never writes it. One colour rule: cyan is what the thumb will use next. */
const Draw = (() => {
  const S = GrapplerSim, { clamp } = S, TAU = Math.PI * 2;
  const C = { cyan: "#22E4FF", gold: "#E2C07A", goldLit: "#FBEDC4", ink: "#071312", bark: "#6B4529", barkDark: "#2B190E", barkLit: "#9A6A3F", moss: "#8CC84B", mossLit: "#C6EE7E", leaf: "#1F5B35", leafDark: "#0C2F22", stone: "#55605A", thorn: "#E5484D" };
  const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hash = (n) => { n = Math.imul((n | 0) ^ 0x5bd1e995, 0x2545f491); n ^= n >>> 13; n = Math.imul(n, 0x1b873593); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------------------------------------------------------- the forest behind, painted once */
  let tiles = null;
  function paint(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; }
  /** A clump of leaves as one shape, so a see-through colour stays even. */
  function leafMass(g, x, y, r, n, colour, seed) { g.fillStyle = colour; g.beginPath(); for (let i = 0; i < n; i++) { const a = hash(seed + i * 7) * TAU, d = Math.sqrt(hash(seed + i * 7 + 1)) * r, q = r * (0.2 + 0.25 * hash(seed + i * 7 + 2)), t = hash(seed + i) * 3, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.5; g.moveTo(px + Math.cos(t) * q, py + Math.sin(t) * q); g.ellipse(px, py, q, q * 0.52, t, 0, TAU); } g.fill(); }
  function forest(seed, n, wide, colour) {
    return paint(1000, 1000, (g, w, h) => {
      g.fillStyle = colour; g.strokeStyle = colour;
      // One path for the whole row: trunks, boughs and leaves read as a single flat shadow.
      const put = (x, i) => {
        const t = wide * (0.6 + 0.8 * hash(seed + i + 50)), lean = (hash(seed + i + 90) - 0.5) * 50, y = h * (0.34 + 0.16 * hash(seed + i + 7)), e = hash(seed + i + 3) > 0.5 ? 1 : -1;
        g.beginPath(); g.moveTo(x - t, h); g.quadraticCurveTo(x - t * 0.5 + lean, h * 0.5, x - t * 0.5 + lean, 0); g.lineTo(x + t * 0.5 + lean, 0); g.quadraticCurveTo(x + t * 0.5 + lean, h * 0.5, x + t, h); g.fill(); g.beginPath();
        const b = x + lean * (1 - ((y + 100) / h) ** 2); g.moveTo(b, y + 84); g.quadraticCurveTo(b + e * 70, y + 40, x + lean + e * 118, y - 34); g.lineTo(x + lean + e * 126, y - 30); g.quadraticCurveTo(b + e * 80, y + 66, b, y + 128); g.closePath(); g.fill();
        leafMass(g, x + lean + e * 126, y - 48, 66, 26, colour, seed + i * 31);
      };
      for (let i = 0; i < n; i++) { const x = ((i + 0.15 + 0.7 * hash(seed + i)) / n) * w; for (const o of [-w, 0, w]) put(x + o, i); }
    });
  }
  function make() {
    tiles = {
      far: forest(3, 6, 14, "#2C7D6C"), mid: forest(41, 4, 24, "#17564F"),
      roof: paint(1200, 300, (g, w) => { g.fillStyle = "#0B3324"; g.fillRect(0, 60, w, 60); for (const [c, y, n, r, spread] of [["#4E9440", 46, 26, 60, 18], ["#0B3324", 104, 26, 96, 70], ["#16502E", 82, 22, 70, 60], ["#2F7036", 96, 15, 42, 60], ["#7DB545", 104, 9, 20, 60]]) for (let i = 0; i < n; i++) { const x = (i / n) * w + 40 * hash(i * 3 + y); for (const o of [-w, 0, w]) leafMass(g, x + o, y + spread * hash(i + y * 2), r, 9, c, i * 97 + y); } }),
      bark: paint(96, 320, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, C.barkLit); q.addColorStop(0.3, C.bark); q.addColorStop(1, C.barkDark); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 34; i++) { const x = hash(i * 5) * w, y = hash(i * 5 + 1) * h, l = 40 + 90 * hash(i * 5 + 2); g.strokeStyle = i % 3 ? "rgba(20,10,4,.42)" : "rgba(214,160,104,.22)"; g.lineWidth = 1.5 + 2.5 * hash(i); for (const o of [-h, 0]) { g.beginPath(); g.moveTo(x, y + o); g.bezierCurveTo(x + 7, y + o + l * 0.3, x - 7, y + o + l * 0.7, x + 2, y + o + l); g.stroke(); } } }),
    };
  }
  function backdrop(g, v, cam, t) {
    const Y = (y) => (y - cam.y) * v.k, q = g.createLinearGradient(0, Y(-260), 0, Y(1200));
    for (const [o, c] of [[0, "#FFE7A3"], [0.13, "#D6E38C"], [0.3, "#79BE85"], [0.52, "#3B9180"], [0.74, "#1F6E70"], [1, "#0F4753"]]) q.addColorStop(o, c);
    g.fillStyle = q; g.fillRect(0, 0, v.pw, v.ph);
    const layer = (img, par, scale, top, a) => { g.globalAlpha = a; const w = img.width * scale * v.k, h = img.height * scale * v.k; let x = -((cam.x * par * v.k) % w); if (x > 0) x -= w; for (; x < v.pw; x += w) g.drawImage(img, x, (top - cam.y * (0.55 + par * 0.4)) * v.k, w + 1, h); g.globalAlpha = 1; };
    layer(tiles.far, 0.18, 1.5, -20, 0.5);
    // Sun through the leaves.
    g.save(); g.globalCompositeOperation = "screen";
    for (let i = 0; i < 5; i++) { const span = v.pw + 420, x = ((((i * 311 - cam.x * 0.24 * v.k) % span) + span) % span) - 180, a = 0.1 + 0.05 * Math.sin(t * 0.01 + i * 2); const b = g.createLinearGradient(0, Y(-100), 0, Y(1000)); b.addColorStop(0, `rgba(255,236,160,${a * 2})`); b.addColorStop(1, "rgba(255,236,160,0)"); g.fillStyle = b; g.beginPath(); g.moveTo(x + 150, Y(-120)); g.lineTo(x + 215 + i * 9, Y(-120)); g.lineTo(x + 30 + i * 14, Y(1050)); g.lineTo(x - 70, Y(1050)); g.fill(); }
    g.restore();
    layer(tiles.mid, 0.42, 1.7, -20, 0.62);
  }

  /* ---------------------------------------------------------------- things on the course (world units; the context is already scaled) */
  function outline(g, w = 3) { g.lineWidth = w; g.strokeStyle = C.ink; g.stroke(); }
  function bark(g, x, y, w, h, r = 10) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); for (let yy = y - (((y % 320) + 320) % 320); yy < y + h; yy += 320) g.drawImage(tiles.bark, x, yy, w, 321); g.restore(); g.beginPath(); g.roundRect(x, y, w, h, r); outline(g, 3.5); }
  function moss(g, x0, x1, y, seed, deep) {
    g.beginPath(); g.moveTo(x0 - 6, y + 9); g.quadraticCurveTo(x0 - 8, y - 1, x0 + 5, y); g.lineTo(x1 - 5, y); g.quadraticCurveTo(x1 + 8, y - 1, x1 + 6, y + 9);
    for (let x = x1, i = 0; x > x0; i++) { const w = 15 + 14 * hash(seed + i), d = deep * (0.45 + hash(seed + i * 3)); g.quadraticCurveTo(x - w / 2, y + 10 + d, Math.max(x0 - 6, x - w), y + 8); x -= w; }
    g.closePath(); g.fillStyle = C.moss; g.fill(); outline(g, 2.5); g.fillStyle = C.mossLit; g.fillRect(x0, y + 1.5, x1 - x0, 3.5);
  }
  function platform(g, p) {
    if (p.kind === "floor") {
      const q = g.createLinearGradient(0, p.y, 0, 1330); q.addColorStop(0, "#5B4026"); q.addColorStop(0.35, "#2E2318"); q.addColorStop(1, "#10201D");
      g.beginPath(); g.moveTo(p.x0, p.y + 5); g.lineTo(p.x1, p.y + 5); g.quadraticCurveTo(p.x1 - 4, p.y + 60, p.x1 - 26, p.y + 330); g.lineTo(p.x0 + 26, p.y + 330); g.quadraticCurveTo(p.x0 + 4, p.y + 60, p.x0, p.y + 5); g.closePath(); g.fillStyle = q; g.fill(); outline(g);
      g.fillStyle = "rgba(0,0,0,.25)"; for (let x = p.x0 + 50, i = 0; x < p.x1 - 50; x += 74, i++) { g.beginPath(); g.ellipse(x + 30 * hash(i + p.i * 9), p.y + 42 + 46 * hash(i * 3 + p.i), 15, 9, 0.3, 0, TAU); g.fill(); }
      moss(g, p.x0, p.x1, p.y, p.i * 101, 16); ferns(g, p);
    } else {
      // A great branch: the near end thick, the far end a springboard.
      const len = p.x1 - p.x0;
      g.beginPath(); g.moveTo(p.x0 - 26, p.y + 20); g.quadraticCurveTo(p.x0 - 14, p.y + 1, p.x0 + 6, p.y + 2); g.lineTo(p.x1 - 2, p.y + 2); g.quadraticCurveTo(p.x1 + 8, p.y + 8, p.x1 - 2, p.y + 15); g.quadraticCurveTo(p.x0 + len * 0.5, p.y + 30, p.x0 + 10, p.y + 54); g.quadraticCurveTo(p.x0 - 20, p.y + 62, p.x0 - 26, p.y + 20); g.closePath();
      const q = g.createLinearGradient(0, p.y, 0, p.y + 54); q.addColorStop(0, C.barkLit); q.addColorStop(0.45, C.bark); q.addColorStop(1, C.barkDark); g.fillStyle = q; g.fill(); outline(g, 3.5);
      moss(g, p.x0, p.x1 - 74, p.y, p.i * 77, 12);
      g.fillStyle = C.gold; g.beginPath(); g.roundRect(p.x1 - 70, p.y, 70, 7, 3); g.fill(); outline(g, 2);
    }
  }
  function ferns(g, p) { g.strokeStyle = "#2F7A3B"; g.lineWidth = 3.5; g.lineCap = "round"; for (let x = p.x0 + 34, i = 0; x < p.x1 - 20; i++, x += 90 + 90 * hash(i + p.i * 13)) for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(x, p.y + 2); g.quadraticCurveTo(x + j * 7, p.y - 20, x + j * 15, p.y - 23 + Math.abs(j) * 6); g.stroke(); } }
  function trunk(g, q, hot, t) {
    const w = 74;
    // The tree goes on up and down behind; only the lit part is in his way.
    g.globalAlpha = 0.5; const f = g.createLinearGradient(0, q.y0 - 330, 0, q.y1 + 330); f.addColorStop(0, "rgba(28,42,28,0)"); f.addColorStop(0.3, "#1C2A1C"); f.addColorStop(0.7, "#1C2A1C"); f.addColorStop(1, "rgba(28,42,28,0)"); g.fillStyle = f; g.fillRect(q.x + 10, q.y0 - 330, w - 20, q.y1 - q.y0 + 660); g.globalAlpha = 1;
    bark(g, q.x, q.y0, w, q.y1 - q.y0, 16);
    // The worn face he can kick from.
    g.fillStyle = hot ? C.cyan : C.gold; g.beginPath(); g.roundRect(q.x - 2, q.y0 + 12, 11, q.y1 - q.y0 - 24, 5); g.fill(); outline(g, 2);
    if (hot) { g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 0.3); g.fillRect(q.x - 2, q.y0 + 12, 34, q.y1 - q.y0 - 24); g.globalAlpha = 1; }
    g.fillStyle = "rgba(251,237,196,.75)"; for (let y = q.y0 + 48, i = 0; y < q.y1 - 30; y += 62, i++) { const x = q.x + 32 + (i % 2) * 14; g.save(); g.translate(x, y); g.rotate(-1.15); g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, TAU); g.ellipse(-20, 0, 6, 6, 0, 0, TAU); g.fill(); g.restore(); }
  }
  function solid(g, b) {
    if (b.kind === "log") { g.beginPath(); g.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0 + 4, 20); g.fillStyle = C.bark; g.fill(); outline(g, 3.5); g.beginPath(); g.ellipse((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 19, 17, 0, 0, TAU); g.fillStyle = "#C79A64"; g.fill(); outline(g, 2); g.strokeStyle = "#7A5638"; g.lineWidth = 2; for (const r of [6, 12]) { g.beginPath(); g.arc((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, r, 0, TAU); g.stroke(); } return; }
    const w = b.x1 - b.x0, up = b.kind === "hang";
    bark(g, b.x0, b.y0, w, b.y1 - b.y0, 18); moss(g, b.x0 + 5, b.x1 - 5, b.y0, b.x0 | 0, 20);
    // Thorns on the edges of the gap: this one stings.
    g.fillStyle = C.thorn; const y = up ? b.y1 : b.y0, d = up ? 1 : -1; for (let x = b.x0 + 9; x < b.x1 - 6; x += 15) { g.beginPath(); g.moveTo(x - 6, y - d * 5); g.lineTo(x, y + d * 2); g.lineTo(x + 6, y - d * 5); g.fill(); }
    g.strokeStyle = C.thorn; g.lineWidth = 4; g.beginPath(); g.moveTo(b.x0 + 8, y - d * 5); g.lineTo(b.x1 - 8, y - d * 5); g.stroke();
  }
  function ring(g, q, t, lit, held, turns) {
    const x = held ? held : S.ringX(q, t), y = q.y, wheel = q.kind === S.WHEEL;
    const stem = g.createLinearGradient(0, y - 230, 0, y); stem.addColorStop(0, "rgba(40,84,34,0)"); stem.addColorStop(0.55, "#2C5A28"); stem.addColorStop(1, "#4E8A34");
    if (wheel) {
      const f = g.createLinearGradient(0, y - 300, 0, y + 520); f.addColorStop(0, "rgba(36,28,18,0)"); f.addColorStop(0.3, "#33271A"); f.addColorStop(0.55, "#33271A"); f.addColorStop(1, "rgba(36,28,18,0)"); g.fillStyle = f; g.fillRect(x - 26, y - 300, 52, 820);
    } else if (q.kind === S.SLIDE) { g.strokeStyle = "#8A9B92"; g.lineWidth = 5; g.beginPath(); g.moveTo(q.x - q.amp - 16, y - 16); g.lineTo(q.x + q.amp + 16, y - 16); g.stroke(); g.strokeStyle = stem; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(q.x + e * (q.amp + 14), y - 220); g.lineTo(q.x + e * (q.amp + 14), y - 16); g.stroke(); } }
    else { g.strokeStyle = stem; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 16 * (hash(q.i) - 0.5), y - 230); g.quadraticCurveTo(x + 22 * (hash(q.i + 5) - 0.5), y - 110, x, y - 12); g.stroke(); g.fillStyle = "#5FA03C"; for (let i = 0; i < 4; i++) { const yy = y - 40 - i * 42, e = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(x + e * 11, yy, 12, 5, e * 0.6, 0, TAU); g.fill(); } }
    if (lit) { g.strokeStyle = C.cyan; g.lineWidth = 5; g.globalAlpha = 0.9; g.beginPath(); g.arc(x, y, (wheel ? 42 : 25) + 3 * Math.sin(t * 0.18), 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (wheel) {
      const spin = turns ? t * 0.3 : t * 0.01, hot = turns > 0;
      g.beginPath(); g.arc(x, y, 31, 0, TAU); g.lineWidth = 15; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 9; g.strokeStyle = hot ? ["", C.gold, "#FFD166", "#FF8A3D"][turns] || "#FF5A36" : C.gold; g.stroke();
      for (let i = 0; i < 3; i++) { g.save(); g.translate(x, y); g.rotate(spin + (i * TAU) / 6); g.fillStyle = C.gold; g.fillRect(-28, -3, 56, 6); g.restore(); }
      g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fillStyle = C.goldLit; g.fill(); outline(g, 2.5);
      // How many times round: three studs over the wheel.
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.5; g.beginPath(); g.arc(x + Math.cos(a) * 58, y + Math.sin(a) * 58, 6, 0, TAU); g.fillStyle = turns > i ? "#FF8A3D" : "rgba(251,237,196,.45)"; g.fill(); outline(g, 2); }
    } else { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.lineWidth = 11; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 6; g.strokeStyle = lit ? C.goldLit : C.gold; g.stroke(); }
  }
  function river(g, x0, x1, t, bottom) {
    const y = S.WATER - 18, q = g.createLinearGradient(0, y, 0, y + 170); q.addColorStop(0, "#3FB6C2"); q.addColorStop(0.25, "#1E7F93"); q.addColorStop(1, "#0A3242");
    g.beginPath(); g.moveTo(x0, bottom); for (let x = Math.floor(x0 / 40) * 40; x <= x1 + 40; x += 40) g.lineTo(x, y + 4 * Math.sin(x * 0.03 + t * 0.05)); g.lineTo(x1 + 40, bottom); g.closePath(); g.fillStyle = q; g.fill();
    g.strokeStyle = "rgba(216,246,242,.75)"; g.lineWidth = 3; g.beginPath(); for (let x = Math.floor(x0 / 120) * 120; x < x1; x += 120) { const a = x + ((t * 1.3) % 120), w = 26 + 30 * hash(x); g.moveTo(a, y + 9 + 10 * hash(x + 1)); g.lineTo(a + w, y + 9 + 10 * hash(x + 1)); } g.stroke();
  }
  function finish(g, x) {
    for (const [a, w] of [[x - 20, 40], [x + 170, 40]]) bark(g, a, -400, w, 1600, 4);
    g.fillStyle = C.gold; for (let y = -60; y < 1050; y += 130) { g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 170, y + 20); g.lineTo(x + 20, y + 62); g.fillStyle = y % 260 ? C.gold : C.cyan; g.fill(); outline(g, 3); }
  }
  function bird(g, s, t) {
    if (!s.bird) return; const f = Math.sin(t * 0.24), q = s.birdRest > 0;
    g.save(); g.translate(s.bx, s.by); g.rotate(clamp((s.y - s.by) * 0.002, -0.3, 0.3)); if (q) g.globalAlpha = 0.6;
    g.fillStyle = "#3A2240"; for (const [k, c] of [[-0.75, "#3A2240"], [1, "#6B3E66"]]) { g.beginPath(); g.moveTo(26, -6); g.quadraticCurveTo(-10, -60 * f * k - 34, -74, -104 * f * k); g.quadraticCurveTo(-58, -50 * f * k, -66, -22 * f * k); g.quadraticCurveTo(-34, -18 * f * k, -40, 12); g.closePath(); g.fillStyle = c; g.fill(); outline(g, 3); }
    g.beginPath(); g.ellipse(0, 0, 46, 17, 0, 0, TAU); g.fillStyle = "#7D4A74"; g.fill(); outline(g, 3);
    g.beginPath(); g.moveTo(36, -14); g.lineTo(8, -40); g.lineTo(50, -20); g.lineTo(104, -5); g.lineTo(54, 1); g.lineTo(96, 11); g.lineTo(46, 12); g.closePath(); g.fillStyle = "#E29A4B"; g.fill(); outline(g, 3); g.beginPath(); g.arc(49, -10, 4.5, 0, TAU); g.fillStyle = "#FF5A36"; g.fill(); outline(g, 1.5);
    g.restore();
  }

  /* ---------------------------------------------------------------- the Captain: the app's own figure, posed here */
  const U = 128 / 165; // world units for one of the art's: he stands 128 tall
  // Each pose: upper arm, forearm, upper arm, forearm, thigh, shin, thigh, shin (turned forward from hanging straight), head tilt, squeeze.
  const P = {
    hang: [3.0, 3.14, 3.28, 3.14, 0.35, -0.35, -0.1, -0.6, 0], pull: [2.5, 3.7, 2.7, 3.6, 1.5, -0.5, 1.25, -0.75, 0.1], swingUp: [3.0, 3.14, 3.28, 3.14, 1.15, 0.9, 0.85, 0.55, 0], back: [3.0, 3.14, 3.28, 3.14, -0.25, -0.9, -0.5, -1.1, 0],
    feet: [-1.0, -1.7, 2.0, 2.5, 1.25, 1.05, 0.8, 0.5, 0.1], drop: [-2.1, -2.6, 2.1, 2.6, 0.7, -0.35, 0.15, -0.7, 0], reach: [-0.7, -1.1, 2.45, 2.55, 0.25, -0.5, -0.45, -1.0, 0.15],
    plant: [-0.9, 0.4, 1.0, 1.9, 1.75, -0.15, 1.35, -0.45, 0.2], spring: [-0.5, -0.9, 2.5, 2.7, 0.75, -0.5, -0.5, -0.9, 0.15], down: [0.7, 1.5, -0.5, 0.6, 1.5, -0.6, 0.3, -1.3, 0.3], stand: [-0.35, -0.1, 0.35, 0.1, -0.1, -0.05, 0.1, 0.05, 0], win: [-2.7, -2.9, 2.7, 2.9, -0.3, -0.1, 0.3, 0.1, 0], hurt: [-1.9, -2.3, 1.7, 2.3, 0.9, 0.1, 0.2, -0.6, -0.3],
  };
  const figure = () => ({ pose: P.stand.slice(), rot: 0, cape: 0, lift: 0, run: 0, sink: 0 });
  const rig = CaptainArt.captainRig(); rig.fists = true; rig.toe0 = 1; rig.toe1 = 1; rig.foot = 1;
  const CAPE = (() => { const c = CaptainArt.CAPTAIN_CAPES.ready, mx = (c[0] + c[2]) / 2, my = (c[1] + c[3]) / 2; return c.map((v, i) => v - (i % 2 ? my : mx)); })();
  /** One tick of the figure: which pose, how far he is turned, and how the cape trails. */
  function moveFigure(f, s) {
    let want = P.stand, rot = 0, rate = 0.22;
    const v = S.speed(s);
    if (s.mode === S.ROPE) {
      rot = -s.th; rate = 0.3;
      want = s.turns > 0 ? P.hang : s.pull > 0.3 && s.len > s.base * 0.74 && Math.abs(s.th) < 0.7 ? P.pull : s.om > 0 ? (s.th > 0.05 ? P.swingUp : P.hang) : P.back;
    } else if (s.mode === S.AIR) {
      if (s.bonk > 12) { want = P.hurt; rot = -0.5; } else if (s.down) { want = P.reach; rot = 0.22; }
      else if (s.since < 16 && s.was < 0 && s.vy < -2) { want = P.spring; rot = 0.38; } else if (s.vy < 5) { want = P.feet; rot = -0.5; } else { want = P.drop; rot = -0.12; }
      if (s.flung && s.since < 70) { want = P.reach; rot = Math.atan2(s.vx, -s.vy) * 0.72; }
    } else if (s.mode === S.PLANTED) { want = P.plant; rot = -0.95; rate = 0.5; }
    else if (s.mode === S.RUNNING) {
      f.run += s.vx * 0.0235; const a = f.run * TAU * 0.5, c = Math.cos(a), q = Math.sin(a), k = clamp(s.vx / 6, 0, 1); rate = 0.5; rot = 0.1 + 0.12 * k;
      const leg = (c, q) => [c * 0.95 + 0.2, c * 0.95 + 0.2 - (q > 0 ? 1.45 * q : 0.25)];
      const [a0, a1] = leg(c, q), [b0, b1] = leg(-c, -q); want = k > 0.15 ? [-c * 0.9 - 0.1, -c * 0.9 + 1.2, c * 0.9 - 0.1, c * 0.9 + 1.2, a0, a1, b0, b1, 0.05] : P.stand;
    } else if (s.mode === S.HELD) { want = P.down; rot = 0.25; }
    else if (s.mode === S.DONE) { want = s.finished ? P.win : P.stand; rot = 0; }
    for (let i = 0; i < 9; i++) f.pose[i] += (want[i] - f.pose[i]) * (s.mode === S.RUNNING ? 0.55 : 0.24);
    let d = (rot - f.rot) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; f.rot += d * (s.mode === S.ROPE && s.since > 8 ? 1 : rate);
    const vx = s.mode === S.ROPE ? s.len * s.om * Math.cos(s.th) : s.vx, vy = s.mode === S.ROPE ? -s.len * s.om * Math.sin(s.th) : s.vy;
    f.cape += (clamp(Math.atan2(vx, 5 - vy * 0.9 + 2), -1.9, 1.9) - f.cape) * 0.14; f.lift = clamp(v / 12, 0, 1);
    f.sink += ((s.mode === S.HELD ? 26 : 0) - f.sink) * 0.25;
  }
  const J = (i, x, y) => { rig.j[i * 2] = x; rig.j[i * 2 + 1] = y; };
  function hands(f, s) { // where the rope meets his hands, in the world
    return [s.x + Math.sin(f.rot) * 74, s.y - Math.cos(f.rot) * 74];
  }
  function captain(g, f, s, t) {
    const p = f.pose, a = (ang, l) => [Math.sin(ang) * l, Math.cos(ang) * l], rope = s.mode === S.ROPE;
    const sh = [[66, 73], [93, 73]], hp = [[73, 116], [87, 116]];
    J(0, 80, 64);
    for (let k = 0; k < 2; k++) {
      const u = a(p[k * 2], 27), w = a(p[k * 2 + 1], 25), th = a(p[4 + k * 2], 34), sn = a(p[5 + k * 2], 34);
      J(1 + k, ...sh[k]); let ex = sh[k][0] + u[0], ey = sh[k][1] + u[1], hx = ex + w[0], hy = ey + w[1];
      if (rope) { hx = 78 + k * 5; hy = 107 - 74 / U + 8 + k * 7; ex = (sh[k][0] + hx) / 2 + (k ? 9 : -9); ey = (sh[k][1] + hy) / 2; }
      J(3 + k, ex, ey); J(5 + k, hx, hy); J(7 + k, ...hp[k]); J(9 + k, hp[k][0] + th[0], hp[k][1] + th[1]); J(11 + k, hp[k][0] + th[0] + sn[0], hp[k][1] + th[1] + sn[1]);
    }
    rig.headX = 84; rig.headY = 47; rig.headScale = 1; rig.tilt = 0; rig.lean = 13; rig.capeN = CAPE.length / 2;
    const ang = -f.cape - f.rot * 1, c = Math.cos(-ang), q = Math.sin(-ang);
    for (let i = 0; i < rig.capeN; i++) { const lx = CAPE[i * 2] * 0.85, ly = CAPE[i * 2 + 1] * 0.86, w = (ly / 90) * (3 + 7 * f.lift) * Math.sin(t * 0.33 - ly * 0.045 + i); rig.cape[i * 2] = 79 + (lx + w) * c - ly * q; rig.cape[i * 2 + 1] = 72 + (lx + w) * q + ly * c; }
    g.save(); g.translate(s.x, s.y + f.sink); g.rotate(f.rot); g.scale(U, U); g.translate(-80, -107);
    CaptainArt.drawCaptain(g, rig); g.restore();
  }

  /* ---------------------------------------------------------------- one frame */
  function frame(g, v, s, cam, fx, now) {
    if (!tiles) make();
    const z = GrapplerCamera.size(cam), t = now, view = { k: z.k, pw: v.w, ph: v.h };
    g.setTransform(v.r, 0, 0, v.r, 0, 0); backdrop(g, view, cam, t);
    const x0 = cam.x, x1 = cam.x + z.w, y0 = cam.y, y1 = cam.y + z.h, c = s.c, inView = (a, b) => b > x0 - 130 && a < x1 + 130;
    g.save(); g.scale(z.k, z.k); g.translate(-cam.x, -cam.y);
    // The roof of the forest hangs over the highest rings.
    for (let x = Math.floor(x0 / 1200) * 1200; x < x1; x += 1200) g.drawImage(tiles.roof, x, -240, 1201, 300);
    const lit = s.mode === S.AIR || s.mode === S.RUNNING ? S.target(s, s.x, s.mode === S.RUNNING ? s.y - 60 : s.y) : null;
    if (inView(c.finish - 30, c.finish + 220)) finish(g, c.finish);
    river(g, x0 - 20, x1 + 20, t, y1 + 20);
    for (const q of c.trunks) if (inView(q.x, q.x + 80)) trunk(g, q, s.mode === S.PLANTED ? s.trunk === q.i : s.mode === S.AIR && near(s, q), t);
    for (const b of c.solids) if (b.kind !== "log" && inView(b.x0, b.x1)) { const up = b.kind === "hang", x = (b.x0 + b.x1) / 2; g.strokeStyle = "#1B3A30"; g.lineWidth = 13; g.beginPath(); g.moveTo(x, up ? b.y0 + 9 : b.y1 - 9); g.lineTo(x, up ? -20 : 1190); g.stroke(); }
    for (const p of c.plats) if (inView(p.x0, p.x1)) platform(g, p);
    for (const b of c.solids) if (inView(b.x0, b.x1)) solid(g, b);
    for (const q of c.rings) if (inView(q.x - 80, q.x + 80)) ring(g, q, s.tick, lit === q, s.ring === q.i ? s.ax : 0, s.ring === q.i ? s.turns : 0);
    // Wind in the canopy and behind a fast man.
    g.lineCap = "round"; for (const w of fx.wind) { g.globalAlpha = w.a * (1 - w.t / w.life); g.strokeStyle = w.c; g.lineWidth = w.w; g.beginPath(); g.moveTo(w.x, w.y); g.lineTo(w.x - w.dx, w.y - w.dy); g.stroke(); } g.globalAlpha = 1;
    if (fx.trail.length > 2) for (let i = 1; i < fx.trail.length; i++) { const [ax, ay, h] = fx.trail[i - 1], [bx, by] = fx.trail[i]; g.globalAlpha = (i / fx.trail.length) * 0.55 * h; g.strokeStyle = h > 0.85 ? "#FFB347" : C.goldLit; g.lineWidth = 4 + 15 * (i / fx.trail.length); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } g.globalAlpha = 1;
    // Where he would go if he let go now: a short line, enough to read the angle.
    if (s.mode === S.ROPE && fx.line && (s.om > 0 || s.turns)) { let vx, vy; const sp = s.len * s.om; vx = sp * Math.cos(s.th); vy = -sp * Math.sin(s.th); if (vx > 2) { let x = s.x, y = s.y; for (let i = 1; i <= 26; i++) { vy += S.G; x += vx; y += vy; if (i % 4 === 2) { g.globalAlpha = 0.9 - i * 0.026; g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(x, y, 5.5 - i * 0.1, 0, TAU); g.fill(); } } g.globalAlpha = 1; } }
    if (s.mode === S.ROPE) {
      const [hx, hy] = hands(fx.figure, s), heat = clamp(fx.pump, 0, 1);
      const line = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(hx, hy); g.stroke(); };
      line(9, C.ink); line(5 + heat * 2, heat > 0.05 ? (heat > 0.5 ? "#FFF6D8" : "#FFD98A") : "#B98E4E");
    } else if (s.mode === S.AIR && s.reach) { g.strokeStyle = "rgba(226,192,122,.7)"; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x + 22, s.y - 54); g.quadraticCurveTo(s.x + 56, s.y - 92, s.x + 62 + 8 * Math.sin(t * 0.5), s.y - 60); g.stroke(); }
    bird(g, s, t);
    captain(g, fx.figure, s, t);
    for (const p of fx.bits) { g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * (p.leaf ? 0.45 : 1), p.t * 0.2, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (const w of fx.rings) { g.globalAlpha = 1 - w.t / 20; g.strokeStyle = w.c; g.lineWidth = 7 * (1 - w.t / 20) + 1; g.beginPath(); g.arc(w.x, w.y, 16 + w.t * w.g, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    g.restore();
    words(g, v, z, s, cam, fx); ahead(g, v, z, s, cam);
  }
  function near(s, q) { if (q.i === s.skip || s.vx <= 0) return false; const t = (q.x - 34 - s.x) / s.vx; if (t < -1 || t > 26) return false; const y = s.y + s.vy * t + 0.5 * S.G * t * t; return y > q.y0 - 24 && y < q.y1 + 24; }
  function words(g, v, z, s, cam, fx) {
    g.textAlign = "center"; g.lineJoin = "round";
    for (const w of fx.words) { const a = w.t < 6 ? w.t / 6 : w.t > 34 ? 1 - (w.t - 34) / 14 : 1, x = clamp((w.x - cam.x) * z.k, 70, v.w - 70), y = (w.y - cam.y) * z.k - 62 - w.t * 0.5; g.globalAlpha = clamp(a, 0, 1); g.font = `800 ${w.big ? 24 : 17}px Archivo, system-ui, sans-serif`; g.lineWidth = 5; g.strokeStyle = "rgba(4,16,16,.85)"; g.strokeText(w.text, x, y); g.fillStyle = w.c; g.fillText(w.text, x, y); } g.globalAlpha = 1;
  }
  /** The next ring beyond the edge of the screen, marked at its own height. */
  function ahead(g, v, z, s, cam) {
    const edge = cam.x + z.w - 14; let best = null; for (const q of s.c.rings) if (q.x > edge && q.x < edge + 420 && (!best || q.x < best.x) && (q.tier === (s.y < 470 ? "top" : "mid"))) best = q;
    if (!best) return; const y = clamp((best.y - cam.y) * z.k, 54, v.h - 30), a = clamp(1 - (best.x - edge) / 420, 0.25, 1); g.globalAlpha = a; g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(v.w - 5, y); g.lineTo(v.w - 17, y - 9); g.lineTo(v.w - 17, y + 9); g.closePath(); g.stroke(); g.fill(); g.globalAlpha = 1;
  }
  /** While a run is being shown: what its thumb is doing. */
  function thumb(g, v, h, s) {
    const x = v.w - 46, y = h - 104; g.globalAlpha = 0.9; g.lineCap = "round"; g.strokeStyle = "rgba(6,8,15,.6)"; g.lineWidth = 34; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 46); g.stroke();
    g.beginPath(); g.arc(x, y + 46 * (s.down ? Math.max(0, s.pull) : 0), s.down ? 14 : 11, 0, TAU); if (s.down) { g.fillStyle = C.cyan; g.fill(); } else { g.strokeStyle = "#B5C6DD"; g.lineWidth = 3; g.stroke(); } g.globalAlpha = 1;
  }
  return { thumb, frame, figure, moveFigure, hands, C, calm, hash };
})();
