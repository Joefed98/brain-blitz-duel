// title: Island Link (mockup)
// Island Link as sand islands in a lit sea joined by wooden plank bridges. Each island shows the bridges it still needs
// (its count goes down as you build; pips round the rim show the original number). Easy 6 × 6 with 8 islands, Normal
// 7 × 7 with 11, Hard 8 × 8 with 14, Expert 8 × 8 with 20 (instructions.ts). Puzzles are drawn from a seeded spanning
// build (uniqueness not checked: mockup boards).
const LV = { easy: { n: 6, isl: 8, seed: 3 }, normal: { n: 7, isl: 11, seed: 8 }, hard: { n: 8, isl: 14, seed: 5 }, expert: { n: 8, isl: 20, seed: 12 } };

function deal(n, target, seed) {
  let best = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const r = rng(seed * 1000 + attempt);
    const occ = Array.from({ length: n }, () => new Array(n).fill(0));
    const isl = [];
    const at = (x, y) => isl.findIndex((q) => q.x === x && q.y === y);
    const s0 = { x: Math.floor(r() * n), y: Math.floor(r() * n) };
    isl.push(s0); occ[s0.y][s0.x] = 1;
    const br = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let tries = 0; tries < 3000 && isl.length < target; tries++) {
      const a = isl[Math.floor(r() * isl.length)];
      const [dx, dy] = dirs[Math.floor(r() * 4)];
      const len = 2 + Math.floor(r() * (n - 2));
      const bx = a.x + dx * len, by = a.y + dy * len;
      if (bx < 0 || by < 0 || bx >= n || by >= n || occ[by][bx]) continue;
      let clear = true;
      for (let k = 1; k < len; k++) if (occ[a.y + dy * k][a.x + dx * k]) clear = false;
      if (!clear) continue;
      let near = false;
      for (const [ex, ey] of dirs) { const nx = bx + ex, ny = by + ey; if (nx >= 0 && ny >= 0 && nx < n && ny < n && occ[ny][nx] === 1) near = true; }
      if (near) continue;
      for (let k = 1; k < len; k++) occ[a.y + dy * k][a.x + dx * k] = dx ? 2 : 3;
      isl.push({ x: bx, y: by }); occ[by][bx] = 1;
      br.push({ a: isl.indexOf(a), b: isl.length - 1, k: r() < 0.38 ? 2 : 1, tree: true });
    }
    if (isl.length < target) continue;
    // a few extra bridges between islands in clear sight
    for (let i = 0; i < isl.length; i++) for (let j = i + 1; j < isl.length; j++) {
      const p = isl[i], q = isl[j];
      if (p.x !== q.x && p.y !== q.y) continue;
      if (br.some((e) => (e.a === i && e.b === j) || (e.a === j && e.b === i))) continue;
      const dx = Math.sign(q.x - p.x), dy = Math.sign(q.y - p.y), len = Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
      if (len < 2) continue;
      let clear = true;
      for (let k = 1; k < len; k++) if (occ[p.y + dy * k][p.x + dx * k]) clear = false;
      if (!clear || r() > 0.4) continue;
      for (let k = 1; k < len; k++) occ[p.y + dy * k][p.x + dx * k] = dx ? 2 : 3;
      br.push({ a: i, b: j, k: r() < 0.3 ? 2 : 1, tree: false });
    }
    isl.forEach((q, i) => (q.need = br.filter((e) => e.a === i || e.b === i).reduce((t, e) => t + e.k, 0)));
    if (isl.some((q) => q.need > 8)) continue;
    void at;
    best = { isl, br };
    break;
  }
  return best;
}

// Round 2 sea: deep water lit from above, pale shallows round each island with a crisp foam line, crisp wave crests in
// two tones and a few glints; the crests drift slowly (an SVG animation, and with t for frame strips), never blurred.
function sea(w, hgt, c, t, isles) {
  const g = s("g", { "clip-path": "url(#seaClip)" });
  g.append(s("rect", { x: 0, y: 0, width: w, height: hgt, fill: "url(#deep)" }));
  // light from above: broad crisp bands of slightly lighter water, slanting, kept inside the sea
  for (let k = 0; k < 3; k++) {
    const x0 = w * (0.12 + k * 0.32), sl = w * 0.14, bw2 = c * 0.8;
    g.append(s("path", { d: `M${x0} 0L${Math.min(w, x0 + bw2)} 0L${Math.max(0, x0 + bw2 - sl)} ${hgt}L${Math.max(0, x0 - sl)} ${hgt}Z`, fill: "rgb(140 210 255 / 0.06)" }));
  }
  // shallows round each island
  for (const q of isles) {
    g.append(s("circle", { cx: q.cx, cy: q.cy, r: c * 0.72, fill: "url(#shallow)" }));
    g.append(s("circle", { cx: q.cx, cy: q.cy, r: c * 0.5, fill: "none", stroke: "rgb(220 250 255 / 0.55)", "stroke-width": 1.3, "stroke-dasharray": `${c * 0.16} ${c * 0.07}` }));
  }
  const sway = c * 0.18, drift = Math.sin(t * 0.9) * sway;
  const waves = s("g", { transform: `translate(${drift} 0)` });
  const r = rng(77);
  for (let y = c * 0.28; y < hgt; y += c * 0.5) for (let x = (y / c) % 2 ? c * 0.55 : c * 0.85; x < w - c * 0.55; x += c * 0.7) {
    const jx = x + (r() - 0.5) * c * 0.3, jy = y + (r() - 0.5) * c * 0.15, a = c * 0.12;
    const deep = jy / hgt;
    waves.append(s("path", { d: `M${jx - a} ${jy}q${a / 2} ${-a * 0.6} ${a} 0t${a} 0`, fill: "none", stroke: deep < 0.5 ? "rgb(190 235 255 / 0.42)" : "rgb(150 210 255 / 0.3)", "stroke-width": 1.5, "stroke-linecap": "round" }));
    waves.append(s("path", { d: `M${jx - a} ${jy + 2}q${a / 2} ${-a * 0.6} ${a} 0t${a} 0`, fill: "none", stroke: "rgb(0 25 60 / 0.35)", "stroke-width": 1.2, "stroke-linecap": "round" }));
  }
  waves.append(s("animateTransform", { attributeName: "transform", type: "translate", values: `${drift} 0;${sway} 0;${-sway} 0;${drift} 0`, dur: "9s", repeatCount: "indefinite" }));
  g.append(waves);
  // glints where the light catches the swell
  const gl = rng(5);
  for (let k = 0; k < 9; k++) {
    const x = gl() * w, y = gl() * hgt * 0.8, a = c * (0.07 + gl() * 0.05);
    const star = s("path", { d: `M${x} ${y - a}L${x + a * 0.25} ${y}L${x} ${y + a}L${x - a * 0.25} ${y}ZM${x - a} ${y}L${x} ${y + a * 0.25}L${x + a} ${y}L${x} ${y - a * 0.25}Z`, fill: "rgb(235 250 255 / 0.8)" });
    star.append(s("animate", { attributeName: "opacity", values: "0.9;0.15;0.9", dur: `${3 + k * 0.7}s`, repeatCount: "indefinite" }));
    g.append(star);
  }
  return g;
}

function plankBridge(x1, y1, x2, y2, wid, { dashed = false, gold = false } = {}) {
  const horiz = y1 === y2;
  const len = horiz ? x2 - x1 : y2 - y1;
  const g = s("g", {});
  if (dashed) {
    g.append(s("rect", horiz ? { x: x1, y: y1 - wid / 2, width: len, height: wid, rx: 2 } : { x: x1 - wid / 2, y: y1, width: wid, height: len, rx: 2 }, ));
    g.lastChild.setAttribute("fill", "rgb(255 90 110 / 0.12)");
    g.lastChild.setAttribute("stroke", "var(--jz-loss)");
    g.lastChild.setAttribute("stroke-width", 2);
    g.lastChild.setAttribute("stroke-dasharray", "5 4");
    return g;
  }
  // shadow on the water, then the deck, planks across it and a rail each side
  g.append(s("rect", horiz ? { x: x1, y: y1 - wid / 2 + 3, width: len, height: wid, fill: "rgb(0 10 30 / 0.45)" } : { x: x1 + 3 - wid / 2, y: y1, width: wid, height: len, fill: "rgb(0 10 30 / 0.45)" }));
  g.append(s("rect", horiz ? { x: x1, y: y1 - wid / 2, width: len, height: wid, fill: gold ? "url(#deckGold)" : "url(#deckH)" } : { x: x1 - wid / 2, y: y1, width: wid, height: len, fill: gold ? "url(#deckGold)" : "url(#deckV)" }));
  const step = 4.5;
  for (let k = step; k < len - 1; k += step) g.append(s("line", horiz ? { x1: x1 + k, y1: y1 - wid / 2, x2: x1 + k, y2: y1 + wid / 2 } : { x1: x1 - wid / 2, y1: y1 + k, x2: x1 + wid / 2, y2: y1 + k }, ));
  for (const l of g.querySelectorAll("line")) { l.setAttribute("stroke", "rgb(60 30 10 / 0.45)"); l.setAttribute("stroke-width", 1); }
  for (const side of [-1, 1]) g.append(s("line", horiz ? { x1, y1: y1 + (side * wid) / 2, x2, y2: y1 + (side * wid) / 2 } : { x1: x1 + (side * wid) / 2, y1, x2: x1 + (side * wid) / 2, y2 }, ));
  [...g.querySelectorAll("line")].slice(-2).forEach((l) => { l.setAttribute("stroke", gold ? "#8a6420" : "#4a2a12"); l.setAttribute("stroke-width", 1.6); });
  return g;
}

// a gold car with the Joulz bolt on its roof, pointing along `ang` (radians)
function car(x, y, ang, L) {
  const W = L * 0.56;
  const k = L / 20;
  return s("g", { transform: `translate(${x} ${y}) rotate(${(ang * 180) / Math.PI})` },
    s("path", { d: `M${L / 2} ${-W * 0.3}L${L * 1.05} ${-W * 0.62}L${L * 1.05} ${W * 0.62}L${L / 2} ${W * 0.3}Z`, fill: "rgb(255 244 200 / 0.3)" }),
    s("rect", { x: -L / 2 + 1, y: -W / 2 + 3, width: L, height: W, rx: W * 0.35, fill: "rgb(0 0 0 / 0.5)" }),
    ...[[-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1]].map(([fx, fy]) => s("rect", { x: fx * L - L * 0.1, y: fy * W * 0.5 - (fy < 0 ? W * 0.12 : 0), width: L * 0.2, height: W * 0.12, rx: 1, fill: "#14141c" })),
    s("rect", { x: -L / 2, y: -W / 2, width: L, height: W, rx: W * 0.35, fill: "url(#carGold)", stroke: "#3a2406", "stroke-width": 1.4 }),
    ...[-1, 1].map((sd) => s("circle", { cx: L * 0.46, cy: sd * W * 0.3, r: W * 0.09, fill: "#fffbe6" })),
    s("rect", { x: L * 0.12, y: -W * 0.36, width: L * 0.16, height: W * 0.72, rx: 1.5, fill: "#1d2a44" }),
    s("rect", { x: -L * 0.36, y: -W * 0.32, width: L * 0.12, height: W * 0.64, rx: 1.5, fill: "#1d2a44" }),
    s("path", { d: "M1.6 -5 L-2.2 0.6 L0.2 0.6 L-1.6 5 L2.6 -1.2 L0.2 -1.2 Z", transform: `translate(${-L * 0.08} 0) rotate(90) scale(${k * 1.25})`, fill: "#1a1203", stroke: "#fff6d8", "stroke-width": 0.5 }),
  );
}

function tick(cx, cy, r, col) {
  return s("path", { d: `M${cx - r * 0.45} ${cy}l${r * 0.32} ${r * 0.34}l${r * 0.6} ${-r * 0.7}`, fill: "none", stroke: col, "stroke-width": Math.max(2, r * 0.22), "stroke-linecap": "round", "stroke-linejoin": "round" });
}

function islandEl(q, c, cx, cy, left, { red = 0, gold = false } = {}) {
  const R = c * 0.4;
  const g = s("g", {});
  g.append(s("ellipse", { cx, cy: cy + 3, rx: R * 1.06, ry: R * 1.0, fill: "rgb(0 20 50 / 0.5)" }));
  g.append(s("circle", { cx, cy, r: R * 1.04, fill: "rgb(190 240 255 / 0.35)" }));
  g.append(s("circle", { cx, cy, r: R, fill: gold || left === 0 ? "url(#sandGold)" : "url(#sand)", stroke: gold || left === 0 ? "#a8843e" : "#b8955a", "stroke-width": 1.2 }));
  // pips round the rim: the island's full number, a filled pip for each bridge built
  const built = q.need - left;
  for (let k = 0; k < q.need; k++) {
    const a = -Math.PI / 2 + (k / q.need) * Math.PI * 2;
    g.append(s("circle", { cx: cx + Math.cos(a) * R * 0.8, cy: cy + Math.sin(a) * R * 0.8, r: Math.max(2.2, R * 0.11), fill: k < built ? "#4a2a0e" : "#f6e6bf", stroke: "#6e4518", "stroke-width": 1.1 }));
  }
  if (left === 0) g.append(tick(cx, cy, R * 0.9, "#3a2706"));
  else g.append(s("text", { x: cx, y: cy + R * 0.36, "font-size": Math.max(13, R * 0.88), "font-weight": 800, "text-anchor": "middle", fill: red ? "var(--jz-loss)" : "#2a1a08" }, left));
  if (red) g.append(s("circle", { cx, cy, r: R * 1.18, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 2.5, opacity: red }));
  return g;
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const { isl, br } = deal(L.n, L.isl, L.seed);
  const n = L.n, rim = 8;
  const c = cellFor(n, n, w, hgt, { pad: 6, min: 30, extraW: 2 * rim, extraH: 2 * rim });
  const bw = n * c + 2 * rim;
  const X = (q) => rim + (q.x + 0.5) * c, Y = (q) => rim + (q.y + 0.5) * c;
  const win = state === "win", loss = state === "loss";

  // what is built in each state
  const r = rng(L.seed + 99);
  const built = br.map((e) => {
    if (win) return e.k;
    if (loss) return r() < 0.8 ? e.k : r() < 0.5 && e.k === 2 ? 1 : 0;
    return 0;
  });
  // mid-solve: about 45 % of the bridges down, in a fixed order, one double half built
  if (!win && !loss) {
    const order = br.map((e, j) => j).sort((a, b) => ((a * 7919) % 13) - ((b * 7919) % 13));
    order.slice(0, Math.ceil(br.length * 0.45)).forEach((j, n2) => (built[j] = br[j].k === 2 && n2 % 2 ? 1 : br[j].k));
  }
  if (loss && built.every((b, i) => b === br[i].k)) built[1] = 0;
  const left = isl.map((q, i) => q.need - br.reduce((t2, e, j) => t2 + (e.a === i || e.b === i ? built[j] : 0), 0));

  const defs = s("defs", {},
    s("radialGradient", { id: "deep", cx: "45%", cy: "20%", r: "95%" }, s("stop", { offset: "0", "stop-color": "#1f86c6" }), s("stop", { offset: "0.55", "stop-color": "#11589a" }), s("stop", { offset: "1", "stop-color": "#082c5a" })),
    s("radialGradient", { id: "shallow" }, s("stop", { offset: "0.45", "stop-color": "#5fd6dc", "stop-opacity": 0.6 }), s("stop", { offset: "1", "stop-color": "#3ab0d0", "stop-opacity": 0 })),
    s("clipPath", { id: "seaClip" }, s("rect", { x: 0, y: 0, width: n * c, height: n * c, rx: 9 })),
    s("radialGradient", { id: "sand", cx: "40%", cy: "35%", r: "70%" }, s("stop", { offset: "0", "stop-color": "#fbecc4" }), s("stop", { offset: "1", "stop-color": "#d9b77a" })),
    s("radialGradient", { id: "sandGold", cx: "40%", cy: "35%", r: "70%" }, s("stop", { offset: "0", "stop-color": "#fff1c2" }), s("stop", { offset: "1", "stop-color": "#e2b850" })),
    s("linearGradient", { id: "deckH", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#d29a5c" }), s("stop", { offset: "1", "stop-color": "#93592b" })),
    s("linearGradient", { id: "deckV", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: "0", "stop-color": "#d29a5c" }), s("stop", { offset: "1", "stop-color": "#93592b" })),
    s("linearGradient", { id: "deckGold", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#f3d48c" }), s("stop", { offset: "1", "stop-color": "#c59a45" })),
    s("linearGradient", { id: "carGold", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff0b8" }), s("stop", { offset: "0.45", "stop-color": "#f2c75c" }), s("stop", { offset: "1", "stop-color": "#b8862a" })),
  );
  const g = svgBoard(bw, bw, defs,
    s("rect", { x: 0, y: 0, width: bw, height: bw, rx: 14, fill: "#0a2a50" }),
    s("rect", { x: rim / 2, y: rim / 2, width: bw - rim, height: bw - rim, rx: 11, fill: "#0b3a6e" }),
  );
  g.append(s("g", { transform: `translate(${rim} ${rim})` }, sea(n * c, n * c, c, t, isl.map((q) => ({ cx: (q.x + 0.5) * c, cy: (q.y + 0.5) * c })))));

  // bridges: built ones as planks, single or double; a loss shows the missing ones dashed
  br.forEach((e, j) => {
    const a = isl[e.a], b = isl[e.b];
    const [p, q] = a.x + a.y <= b.x + b.y ? [a, b] : [b, a];
    const horiz = p.y === q.y, R = c * 0.4;
    const x1 = X(p) + (horiz ? R : 0), y1 = Y(p) + (horiz ? 0 : R), x2 = X(q) - (horiz ? R : 0), y2 = Y(q) - (horiz ? 0 : R);
    const lanes = built[j] === 2 ? [-1, 1] : built[j] === 1 ? [0] : [];
    const wid = built[j] === 2 ? c * 0.2 : c * 0.3;
    for (const ln of lanes) {
      const o = ln * c * 0.14;
      g.append(plankBridge(x1 + (horiz ? 0 : o), y1 + (horiz ? o : 0), x2 + (horiz ? 0 : o), y2 + (horiz ? o : 0), wid, { gold: win && t > 0.1 }));
    }
    if (loss && built[j] < e.k && t > 0.3) g.append(s("g", { opacity: span(t, 0.3, 0.7) }, plankBridge(x1, y1, x2, y2, c * 0.3, { dashed: true })));
  });

  isl.forEach((q, i) => g.append(islandEl(q, c, X(q), Y(q), left[i], { red: loss && left[i] > 0 ? span(t, 0.1, 0.5) : 0, gold: win })));

  // the win: gold cars drive the bridges island to island (a walk round the bridge tree), three cars spaced out
  if (win) {
    const adj = isl.map(() => []);
    br.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
    const tour = [];
    const seen = new Set();
    const walk = (i) => { seen.add(i); tour.push(i); for (const j of adj[i]) if (!seen.has(j)) { walk(j); tour.push(i); } };
    walk(0);
    const T = tour.length - 1;
    // at the final frame each car sits mid-way across one of the longest bridges; earlier frames drive them there
    const legLen = (i) => Math.abs(isl[tour[i]].x - isl[tour[i + 1]].x) + Math.abs(isl[tour[i]].y - isl[tour[i + 1]].y);
    const picks = [];
    for (const i of [...Array(T).keys()].sort((a, b) => legLen(b) - legLen(a))) {
      const key = [tour[i], tour[i + 1]].sort().join("-");
      if (picks.some((p) => p.key === key)) continue;
      picks.push({ i, key });
      if (picks.length === 3) break;
    }
    const tt = Math.min(t, 2.4);
    for (const { i } of picks) {
      const pos = (((i + 0.5 + (tt - 2.4) * 1.1) % T) + T) % T;
      const i0 = Math.floor(pos), f = pos - i0;
      const a = isl[tour[i0]], b = isl[tour[i0 + 1]];
      const ang = Math.atan2(Y(b) - Y(a), X(b) - X(a));
      const x = lerp(X(a), X(b), f), y = lerp(Y(a), Y(b), f);
      g.append(car(x, y, ang, c * 1.06));
    }
  }

  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bw + "px" } }, g);
  if (win && t >= 1.6) wrap.append(h("div", { class: "banner", style: { top: "-34px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.6, 1.9) } }, "Roads open", h("small", {}, "the gold cars are crossing")));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "-34px", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, `${left.filter((v) => v > 0).length} islands still short`)));
  return { el: wrap, done: left.filter((v) => v === 0).length, total: isl.length };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let info = { done: 0, total: 0 };
  return {
    name: "Island Link",
    level,
    goal: "Bridge every island to its number",
    timer: state === "loss" ? 0 : state === "win" ? 0.38 : 0.64,
    board: (w, hh) => { const b = board(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every island linked", "11 islands, 41 s left", "+184")
      : state === "loss" ? result(false, "Out of time", "Short islands ringed red", "+64")
      : undoReset([h("div", { class: "btn quiet", "data-counter": "" })]),
    after: () => { const el = document.querySelector("[data-counter]"); if (el) el.textContent = `Done ${info.done} / ${info.total}`; },
  };
});
