/* Gemstone's six cut gems, drawn in code: alternate light and dark facets, a lit table, a softbox glint. */
(function () {
  const TYPES = [
    { name: "Amethyst", shape: "star", c: ["#3a1470", "#7b3fe0", "#c9a2ff", "#f2e6ff"] },
    { name: "Ruby", shape: "square", c: ["#5c0614", "#d8203c", "#ff7a86", "#ffe1e4"] },
    { name: "Sapphire", shape: "tri", c: ["#0a2466", "#2a6cf0", "#8cc0ff", "#e8f3ff"] },
    { name: "Emerald", shape: "rhombus", c: ["#04401f", "#12b05a", "#7cf0a6", "#e6fff0"] },
    { name: "Citrine", shape: "round", c: ["#6b4000", "#f0a818", "#ffe07a", "#fffbe6"] },
    { name: "Rose", shape: "hex", c: ["#5a0a40", "#e0399f", "#ff9ad6", "#ffe8f6"] },
  ];
  const outline = (shape, r) => {
    const P = [];
    const ring = (n, rot, rr = r) => { for (let i = 0; i < n; i++) { const a = rot + (i / n) * Math.PI * 2; P.push([Math.cos(a) * rr, Math.sin(a) * rr]); } };
    if (shape === "square") ring(8, Math.PI / 8, r * 0.98);           // an octagon-cut square (emerald cut)
    else if (shape === "tri") ring(3, -Math.PI / 2, r * 1.08);
    else if (shape === "rhombus") { P.push([0, -r * 1.05], [r * 0.78, 0], [0, r * 1.05], [-r * 0.78, 0]); }
    else if (shape === "round") ring(16, 0, r * 0.95);
    else if (shape === "hex") ring(6, Math.PI / 6, r * 0.98);
    else if (shape === "star") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.5 : r * 1.06; P.push([Math.cos(a) * rr, Math.sin(a) * rr]); } }
    if (shape === "square") { for (const p of P) { p[0] *= 1.0; p[1] *= 0.92; } }
    return P;
  };
  const mix = (a, b, t) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  };
  const cache = new Map();
  /* draw(type, size) → a canvas of size × size px (device px). Options: grey (0–1), gold (0–1). */
  function gem(type, size, grey = 0, gold = 0) {
    const key = `${type}:${size}:${grey.toFixed(2)}:${gold.toFixed(2)}`;
    if (cache.has(key)) return cache.get(key);
    const T = TYPES[type];
    let col = T.c;
    if (gold > 0) col = col.map((c, i) => mix(c.startsWith("#") ? c : "#888888", ["#5a3a08", "#e6b23c", "#ffe08a", "#fff8de"][i], gold));
    const hex = (c) => (c.startsWith("#") ? c : "#" + c.match(/\d+/g).map((v) => (+v).toString(16).padStart(2, "0")).join(""));
    col = col.map(hex);
    if (grey > 0) col = col.map((c) => { const v = parseInt(c.slice(1), 16), l = Math.round(((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11); return mix(c, "#" + [l, l, l].map((x) => x.toString(16).padStart(2, "0")).join(""), grey); }).map(hex);
    const cv = document.createElement("canvas"); cv.width = cv.height = size;
    const g = cv.getContext("2d"); g.translate(size / 2, size / 2);
    const r = size * 0.44, P = outline(T.shape, r), tab = P.map(([x, y]) => [x * 0.52 - r * 0.04, y * 0.52 - r * 0.06]);
    /* contact shadow */
    g.save(); g.translate(0, r * 0.1); g.fillStyle = "rgba(0,0,0,0.45)"; g.filter = `blur(${size * 0.04}px)`; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.restore();
    /* crown facets, lit from the top left, alternating light and dark */
    const L = -2.3;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ta = tab[i], tb = tab[(i + 1) % P.length];
      const ang = Math.atan2((a[1] + b[1]) / 2, (a[0] + b[0]) / 2);
      let lit = 0.5 + 0.5 * Math.cos(ang - L);
      lit = i % 2 ? lit * 0.78 : Math.min(1, lit * 1.08 + 0.08);
      g.fillStyle = lit > 0.5 ? mix(col[1], col[2], (lit - 0.5) * 2) : mix(col[0], col[1], lit * 2);
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...tb); g.lineTo(...ta); g.closePath(); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.10)"; g.lineWidth = Math.max(0.6, size * 0.008); g.stroke();
    }
    /* the table: a lit window */
    const tg = g.createLinearGradient(-r * 0.4, -r * 0.5, r * 0.3, r * 0.4);
    tg.addColorStop(0, col[3]); tg.addColorStop(0.35, col[2]); tg.addColorStop(1, col[1]);
    g.fillStyle = tg; g.beginPath(); tab.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = Math.max(0.6, size * 0.01); g.stroke();
    /* rim and glints */
    g.strokeStyle = mix(col[0], "#000000", 0.35); g.lineWidth = Math.max(1, size * 0.02);
    g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
    const gx = -r * 0.34, gy = -r * 0.36, gs = r * 0.3;
    const sg = g.createRadialGradient(gx, gy, 0, gx, gy, gs); sg.addColorStop(0, "rgba(255,255,255,0.95)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sg; g.beginPath(); g.arc(gx, gy, gs, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(gx, gy - gs * 0.9); g.lineTo(gx + gs * 0.12, gy); g.lineTo(gx, gy + gs * 0.9); g.lineTo(gx - gs * 0.12, gy); g.fill();
    g.beginPath(); g.moveTo(gx - gs * 0.9, gy); g.lineTo(gx, gy + gs * 0.12); g.lineTo(gx + gs * 0.9, gy); g.lineTo(gx, gy - gs * 0.12); g.fill();
    cache.set(key, cv);
    return cv;
  }
  window.GEMS = { TYPES, gem };
})();
