// title: Codebreaker (mockup)
// captions: {"start":"A lidded code, an empty ledger, the tray under it.","play-a":"Two tries in: gold dot right place, ring right colour wrong place.","play-b":"Five tries in, the last guess narrows it to two colours.","win":"Cracked on try 5, level with par: the lid lifts, the board lights.","loss":"Out of tries: the code is shown, the board dims red.","easy":"Easy: 3 pegs, 4 colours, no repeats, 7 tries.","normal":"Normal: 4 pegs, 6 colours, repeats, 8 tries.","hard":"Hard: 5 pegs, 7 colours, 9 tries.","expert":"Expert: 6 pegs, 8 colours, 9 tries, a two-row tray."}
// The Logic frame (teal gradient to the foot, one big figure, board centred, dock). The board is a ledger of tries: each row is
// the pegs you guessed and a cluster of dots (gold = right colour in the right place, ring = right colour in the wrong place).
// The code sits under a brass lid at the top. Every peg also carries a shape, so colour is never the only signal.
const LV = {
  easy: { n: 3, k: 4, tries: 7, rep: false, par: 3, seed: 11 },
  normal: { n: 4, k: 6, tries: 8, rep: true, par: 5, seed: 23 },
  hard: { n: 5, k: 7, tries: 9, rep: true, par: 6, seed: 37 },
  expert: { n: 6, k: 8, tries: 9, rep: true, par: 7, seed: 41 },
};
const COL = [
  { base: "#e8425a", hi: "#ff9aa8", lo: "#9c1d35", name: "Red" },
  { base: "#3a7bea", hi: "#9cc0ff", lo: "#1b459f", name: "Blue" },
  { base: "#f5cf3a", hi: "#fff2a6", lo: "#b58b0c", name: "Yellow" },
  { base: "#33c27a", hi: "#9cf5c4", lo: "#16794a", name: "Green" },
  { base: "#9b5de5", hi: "#d4b0ff", lo: "#5e2fb0", name: "Purple" },
  { base: "#f38a2b", hi: "#ffcb94", lo: "#a8520c", name: "Orange" },
  { base: "#2ad4e8", hi: "#a6f4ff", lo: "#0f8798", name: "Cyan" },
  { base: "#ff6bd6", hi: "#ffb8ee", lo: "#a8268a", name: "Pink" },
];
// the shape on each peg: circle, square, triangle, diamond, star, plus, hexagon, cross
const GLYPH = [
  (c, r) => s("circle", { cx: c, cy: c, r: r * 0.34, fill: "none", stroke: "#fff", "stroke-width": r * 0.18 }),
  (c, r) => s("rect", { x: c - r * 0.32, y: c - r * 0.32, width: r * 0.64, height: r * 0.64, fill: "none", stroke: "#fff", "stroke-width": r * 0.18 }),
  (c, r) => s("path", { d: `M${c} ${c - r * 0.4}L${c + r * 0.38} ${c + r * 0.3}L${c - r * 0.38} ${c + r * 0.3}Z`, fill: "none", stroke: "#fff", "stroke-width": r * 0.18, "stroke-linejoin": "round" }),
  (c, r) => s("path", { d: `M${c} ${c - r * 0.42}L${c + r * 0.36} ${c}L${c} ${c + r * 0.42}L${c - r * 0.36} ${c}Z`, fill: "none", stroke: "#fff", "stroke-width": r * 0.18, "stroke-linejoin": "round" }),
  (c, r) => s("path", { d: starPath(c, c, r * 0.42, r * 0.18), fill: "#fff" }),
  (c, r) => s("path", { d: `M${c - r * 0.36} ${c}H${c + r * 0.36}M${c} ${c - r * 0.36}V${c + r * 0.36}`, stroke: "#fff", "stroke-width": r * 0.22, "stroke-linecap": "round" }),
  (c, r) => s("path", { d: hexPath(c, c, r * 0.4), fill: "none", stroke: "#fff", "stroke-width": r * 0.18, "stroke-linejoin": "round" }),
  (c, r) => s("path", { d: `M${c - r * 0.3} ${c - r * 0.3}L${c + r * 0.3} ${c + r * 0.3}M${c + r * 0.3} ${c - r * 0.3}L${c - r * 0.3} ${c + r * 0.3}`, stroke: "#fff", "stroke-width": r * 0.22, "stroke-linecap": "round" }),
];
function starPath(cx, cy, ro, ri) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ri : ro;
    d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
  }
  return d + "Z";
}
function hexPath(cx, cy, r) {
  let d = "";
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2); }
  return d + "Z";
}
let UID = 0;
// one peg: a lit glossy sphere with its shape, drawn into group g at (x, y) with diameter d
function peg(g, x, y, d, ci) {
  const id = "pg" + UID++, r = d / 2, c = COL[ci];
  g.append(
    s("defs", {}, s("radialGradient", { id, cx: "35%", cy: "30%", r: "75%" },
      s("stop", { offset: "0", "stop-color": c.hi }), s("stop", { offset: "0.45", "stop-color": c.base }), s("stop", { offset: "1", "stop-color": c.lo }))),
    s("circle", { cx: x + r, cy: y + r + 1.5, r, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx: x + r, cy: y + r, r, fill: `url(#${id})` }),
    s("circle", { cx: x + r, cy: y + r, r: r - 0.5, fill: "none", stroke: "rgb(255 255 255 / 0.25)", "stroke-width": 1 }),
    s("g", { transform: `translate(${x} ${y})` }, GLYPH[ci](r, r)),
  );
}
// the dots for one try: gold = right place, ring = right colour wrong place, faint = neither
function dots(g, x, y, n, exact, colour, rowH) {
  const cols = Math.ceil(n / 2), step = 12, r = 4.2;
  for (let i = 0; i < n; i++) {
    const cx = x + (i % cols) * step + r + 1, cy = y + rowH / 2 - step / 2 + Math.floor(i / cols) * step;
    const k = i < exact ? "gold" : i < exact + colour ? "ring" : "none";
    if (k === "gold") g.append(s("circle", { cx, cy, r, fill: "#f2d27a", stroke: "#a8843e", "stroke-width": 1 }));
    else if (k === "ring") g.append(s("circle", { cx, cy, r: r - 0.6, fill: "none", stroke: "#eef2ff", "stroke-width": 1.8 }));
    else g.append(s("circle", { cx, cy, r: 2.2, fill: "rgb(255 255 255 / 0.18)" }));
  }
}
// Mastermind scoring: [exact, colour-only]
function score(secret, guess, k) {
  let ex = 0;
  const cs = new Array(k).fill(0), cg = new Array(k).fill(0);
  for (let i = 0; i < secret.length; i++) { if (secret[i] === guess[i]) ex++; else { cs[secret[i]]++; cg[guess[i]]++; } }
  let co = 0;
  for (let c = 0; c < k; c++) co += Math.min(cs[c], cg[c]);
  return [ex, co];
}
// a dealt game: the secret, then guesses chosen by "any code that fits every answer so far" (the way a careful player plays)
function dealGame(L, want, kind) {
  for (let seed = L.seed; ; seed++) {
    const r = rng(seed);
    const rand = () => { const c = []; for (let i = 0; i < L.n; i++) { let v; do v = Math.floor(r() * L.k); while (!L.rep && c.includes(v)); c.push(v); } return c; };
    const secret = rand();
    const rows = [];
    if (kind === "sloppy") {
      while (rows.length < L.tries) {
        const g = rand();
        if (g.join() === secret.join()) continue;
        rows.push({ g, fb: score(secret, g, L.k) });
      }
      return { secret, rows };
    }
    let guess = rand(), solved = false;
    while (rows.length < L.tries) {
      const fb = score(secret, guess, L.k);
      rows.push({ g: guess, fb });
      if (fb[0] === L.n) { solved = true; break; }
      let next = null;
      for (let tries = 0; tries < 40000 && !next; tries++) {
        const c = rand();
        if (rows.every((q) => { const f = score(c, q.g, L.k); return f[0] === q.fb[0] && f[1] === q.fb[1]; })) next = c;
      }
      if (!next) break;
      guess = next;
    }
    if (solved && rows.length >= want.min && rows.length <= want.max) return { secret, rows };
    if (seed > L.seed + 400) return { secret, rows };
  }
}

function layout(L, w, h) {
  const R = L.tries + 1; // the lid row and the tries
  const padX = 12, idxW = 18, fbW = Math.ceil(L.n / 2) * 12 + 6;
  const dW = Math.floor((w - 24 - 2 * padX - idxW - fbW - 8) / L.n) - 5;
  const rh = Math.min(48, Math.floor((h - 20) / R));
  const d = Math.max(22, Math.min(40, dW, rh - 6));
  const bw = padX * 2 + idxW + L.n * (d + 5) + fbW + 4;
  const bh = R * rh + 12;
  return { padX, idxW, fbW, d, rh, bw, bh, R };
}

function ledger(L, st, w, h) {
  const X = layout(L, w, h);
  const svg = svgEl(X.bw, X.bh, "board");
  svg.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, rx: 14, fill: "rgb(4 6 12 / 0.5)", stroke: "rgb(255 255 255 / 0.14)", "stroke-width": 1 }));
  const finished = st.finish;
  const open = finished || false;
  // lid row
  const y0 = 6;
  svg.append(s("rect", { x: 6, y: y0, width: X.bw - 12, height: X.rh, rx: 10, fill: open ? "rgb(255 255 255 / 0.06)" : "#2a2f45" }));
  const gx = X.padX + X.idxW;
  for (let i = 0; i < L.n; i++) {
    const x = gx + i * (X.d + 5), y = y0 + (X.rh - X.d) / 2;
    if (open) peg(svg, x, y, X.d, st.secret[i]);
    else {
      svg.append(s("circle", { cx: x + X.d / 2, cy: y + X.d / 2, r: X.d / 2, fill: "#171b2e", stroke: "#4a5170", "stroke-width": 1.5 }));
      svg.append(s("text", { x: x + X.d / 2, y: y + X.d / 2 + X.d * 0.18, "text-anchor": "middle", "font-size": X.d * 0.5, "font-weight": 800, fill: "#7d86a8" }, "?"));
    }
  }
  if (!open) {
    // the brass lid
    svg.append(s("rect", { x: 6, y: y0, width: X.bw - 12, height: X.rh, rx: 10, fill: "url(#lid)", opacity: 0.0 }));
    svg.append(s("rect", { x: 6, y: y0 + 3, width: X.bw - 12, height: X.rh - 6, rx: 9, fill: "none", stroke: "#a8843e", "stroke-width": 2 }));
    svg.append(s("rect", { x: X.bw - 6 - 40, y: y0 + X.rh / 2 - 9, width: 28, height: 18, rx: 4, fill: "#a8843e" }),
      s("path", { d: `M${X.bw - 6 - 34} ${y0 + X.rh / 2 - 9}v-4a8 8 0 0 1 16 0v4`, fill: "none", stroke: "#e2c07a", "stroke-width": 2.4 }));
  }
  svg.append(s("line", { x1: 12, x2: X.bw - 12, y1: y0 + X.rh + 3, y2: y0 + X.rh + 3, stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
  // tries
  for (let t = 0; t < L.tries; t++) {
    const y = y0 + (t + 1) * X.rh + 6, cy = y + (X.rh - X.d) / 2;
    const row = st.rows[t];
    const isCur = !st.finish && t === st.rows.length;
    if (isCur) svg.append(s("rect", { x: 6, y: y - 2, width: X.bw - 12, height: X.rh, rx: 10, fill: "color-mix(in srgb, var(--cat) 20%, transparent)", stroke: "var(--cat)", "stroke-width": 2 }));
    svg.append(s("text", { x: X.padX + 2, y: y + X.rh / 2 + 3, "font-size": 13, "font-weight": 800, fill: isCur ? "#eef2ff" : "#8f9bbf" }, String(t + 1)));
    for (let i = 0; i < L.n; i++) {
      const x = gx + i * (X.d + 5);
      if (row) peg(svg, x, cy - 2, X.d, row.g[i]);
      else if (isCur && st.cur[i] != null) peg(svg, x, cy - 2, X.d, st.cur[i]);
      else svg.append(s("circle", { cx: x + X.d / 2, cy: cy - 2 + X.d / 2, r: X.d / 2 - 1, fill: "rgb(255 255 255 / 0.05)", stroke: isCur ? "rgb(255 255 255 / 0.55)" : "rgb(255 255 255 / 0.16)", "stroke-width": 1.5, "stroke-dasharray": isCur ? "4 3" : "" }));
    }
    if (row) dots(svg, gx + L.n * (X.d + 5) + 2, y - 2, L.n, row.fb[0], row.fb[1], X.rh);
  }
  return svg;
}

function tray(L, w) {
  const per = L.k > 7 ? Math.ceil(L.k / 2) : L.k;
  const lines = L.k > 7 ? 2 : 1;
  const wrap = h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } });
  for (let ln = 0; ln < lines; ln++) {
    const row = h("div", { class: "row", style: { justifyContent: "center" } });
    for (let i = ln * per; i < Math.min(L.k, (ln + 1) * per); i++) {
      const svg = svgEl(44, 46, "");
      const cell = h("div", { style: { flex: "1 1 0", height: "46px", borderRadius: "12px", background: "rgb(4 6 12 / 0.45)", boxShadow: "0 4px 0 #03050a, inset 0 1px 0 rgb(255 255 255 / 0.08)", display: "grid", placeItems: "center", maxWidth: "74px" } });
      const sv = svgEl(34, 34, "");
      peg(sv, 1, 0, 32, i);
      cell.append(sv);
      row.append(cell);
    }
    wrap.append(row);
  }
  return wrap;
}

page({
  kind: "puzzle",
  cat: "logic",
  render(state) {
    const lvKey = isLevel(state) ? state : "normal";
    const L = LV[lvKey];
    let st;
    if (state === "start") st = { rows: [], cur: [] };
    else if (state === "play-a") { const g = dealGame(L, { min: 5, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0], g.rows[2].g[1]] }; }
    else if (state === "play-b") { const g = dealGame(L, { min: 6, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 5), cur: g.rows[5].g.slice(0, L.n - 1) }; }
    else if (state === "win") { const g = dealGame(L, { min: 5, max: 5 }); st = { secret: g.secret, rows: g.rows, cur: [], finish: "win" }; }
    else if (state === "loss") { const g = dealGame(L, { min: 0, max: 0 }, "sloppy"); st = { secret: g.secret, rows: g.rows, cur: [], finish: "loss" }; }
    else { const g = dealGame(L, { min: 4, max: 9 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0]] }; }
    const used = st.rows.length;
    const p = {
      name: "Codebreaker",
      sub: "Logic, practice",
      goal: `Crack the ${L.n}-peg code before the tries run out`,
      level: lvKey,
      timer: state === "start" ? 1 : state === "play-b" ? 0.42 : state === "loss" ? 0.04 : 0.66,
      fig: { value: String(used), unit: "tries", sub: [["Par", String(L.par)]], tone: st.finish === "win" ? "gold" : st.finish === "loss" ? "bad" : "" },
      finish: st.finish,
      board: (w, hgt) => ledger(L, st, w, hgt),
    };
    if (st.finish === "win") p.dock = () => result(true, "Cracked on try " + used, "level with par", "+196");
    else if (st.finish === "loss") p.dock = () => result(false, "Out of tries", "the code is shown above", "+38");
    else p.dock = () => [tray(L), h("div", { class: "row" }, h("div", { class: "btn" }, "Clear"), h("div", { class: "btn gold", style: { flex: "2 1 0" } }, "Check"))];
    return p;
  },
});
