// title: Codebreaker (mockup)
// captions: {"start":"A lidded code, an empty ledger, the colour tray under it.","play-a":"Two tries in: a solid dot is right place, a hollow ring is right colour, wrong place.","play-b":"Five tries in, nine seconds left: the last answer narrows it to two colours.","win":"Cracked on try 5, level with par: the lid lifts and the winning row lights.","loss":"Out of tries: the lid stays locked, the code is shown, the ledger dims.","reveal":"The answer on the one board: the code, and every peg marked right place, wrong place or not in the code.","easy":"Easy: 3 pegs, 4 colours, no repeats, 7 tries.","normal":"Normal: 4 pegs, 6 colours, repeats, 8 tries.","hard":"Hard: 5 pegs, 7 colours, 9 tries.","expert":"Expert: 6 pegs, 8 colours, 9 tries: pegs about 30 px at 375 × 667."}
// The Logic frame (teal gradient, one big figure, board centred, dock). The board is a ledger of tries filling the stage:
// each row is the pegs you guessed and a cluster of marks drawn in ONE colour, told apart by shape alone: a solid dot is the
// right colour in the right place, a hollow ring the right colour in the wrong place, a short dash nothing. A key sits at the
// foot of the ledger. The code sits under a brass lid at the top. Every peg also carries a shape, so colour is never the only
// signal anywhere on the board.
const LV = {
  easy: { n: 3, k: 4, tries: 7, rep: false, par: 3, seed: 11 },
  normal: { n: 4, k: 6, tries: 8, rep: true, par: 5, seed: 23 },
  hard: { n: 5, k: 7, tries: 9, rep: true, par: 6, seed: 37 },
  expert: { n: 6, k: 8, tries: 9, rep: true, par: 7, seed: 41 },
};
const COL = [
  { base: "#e8425a", hi: "#ff9aa8", lo: "#9c1d35" },
  { base: "#3a7bea", hi: "#9cc0ff", lo: "#1b459f" },
  { base: "#f5cf3a", hi: "#fff2a6", lo: "#b58b0c" },
  { base: "#33c27a", hi: "#9cf5c4", lo: "#16794a" },
  { base: "#9b5de5", hi: "#d4b0ff", lo: "#5e2fb0" },
  { base: "#f38a2b", hi: "#ffcb94", lo: "#a8520c" },
  { base: "#2ad4e8", hi: "#a6f4ff", lo: "#0f8798" },
  { base: "#ff6bd6", hi: "#ffb8ee", lo: "#a8268a" },
];
const MARK = "#f2d27a"; // the one colour every mark is drawn in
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
// one peg: a lit glossy sphere with its shape, drawn into group g at (x, y) with diameter d; k scales it (drop-in) and op dims it
function peg(g, x, y, d, ci, k = 1, op = 1) {
  const id = "pg" + UID++, c = COL[ci];
  const gg = s("g", { opacity: op, transform: k === 1 ? null : `translate(${x + d / 2} ${y + d / 2}) scale(${k}) translate(${-(x + d / 2)} ${-(y + d / 2)})` });
  const r = d / 2;
  gg.append(
    s("defs", {}, s("radialGradient", { id, cx: "35%", cy: "30%", r: "75%" },
      s("stop", { offset: "0", "stop-color": c.hi }), s("stop", { offset: "0.45", "stop-color": c.base }), s("stop", { offset: "1", "stop-color": c.lo }))),
    s("circle", { cx: x + r, cy: y + r + 1.5, r, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx: x + r, cy: y + r, r, fill: `url(#${id})` }),
    s("circle", { cx: x + r, cy: y + r, r: r - 0.5, fill: "none", stroke: "rgb(255 255 255 / 0.25)", "stroke-width": 1 }),
    s("g", { transform: `translate(${x} ${y})` }, GLYPH[ci](r, r)),
  );
  g.append(gg);
}
// one mark, all in the one colour: "hit" a solid dot, "near" a hollow ring, "none" a short dash
function mark(g, cx, cy, mr, kind, k = 1) {
  if (k <= 0) return;
  const r = mr * k;
  if (kind === "hit") g.append(s("circle", { cx, cy, r, fill: MARK }), s("circle", { cx: cx - r * 0.3, cy: cy - r * 0.32, r: r * 0.28, fill: "rgb(255 255 255 / 0.55)" }));
  else if (kind === "near") g.append(s("circle", { cx, cy, r: r - mr * 0.24, fill: "none", stroke: MARK, "stroke-width": mr * 0.48 }));
  else g.append(s("path", { d: `M${cx - mr * 0.45} ${cy}H${cx + mr * 0.45}`, stroke: "rgb(255 255 255 / 0.28)", "stroke-width": 2, "stroke-linecap": "round" }));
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
// for the reveal only: which peg of a guess earned which mark (right place first, then wrong place left to right)
function perPeg(secret, guess, k) {
  const out = guess.map((v, i) => (v === secret[i] ? "hit" : null));
  const left = new Array(k).fill(0);
  secret.forEach((v, i) => { if (guess[i] !== v) left[v]++; });
  return out.map((o, i) => { if (o) return o; if (left[guess[i]] > 0) { left[guess[i]]--; return "near"; } return "none"; });
}
// a dealt game: the secret, then guesses chosen by "any code that fits every answer so far" (the way a careful player plays)
const GAMES = {};
function dealGame(L, want, kind) {
  const key = JSON.stringify([L, want, kind]);
  if (GAMES[key]) return GAMES[key];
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
      return (GAMES[key] = { secret, rows });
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
    if ((solved && rows.length >= want.min && rows.length <= want.max) || seed > L.seed + 400) return (GAMES[key] = { secret, rows });
  }
}

// layout: the ledger fills the stage. R rows (the lid and the tries) plus the key at the foot.
function layout(L, w, h) {
  const R = L.tries + 1, keyH = 26;
  const bw = Math.min(w - 16, 440);
  const rh = Math.min(56, Math.floor((h - 12 - keyH - 10) / R));
  const idxW = 24, padX = 10;
  const mr = Math.max(5.5, Math.min(7.5, rh * 0.17));
  const cols = Math.ceil(L.n / 2), mstep = mr * 2 + 4;
  const fbW = cols * mstep + 8;
  const pegArea = bw - 2 * padX - idxW - fbW - 6;
  const d = Math.floor(Math.min(rh - 4, 46, pegArea / L.n - 4));
  const gap = Math.min(d * 0.55, (pegArea - L.n * d) / L.n);
  const pegsW = L.n * d + (L.n - 1) * gap;
  const gx = padX + idxW + (pegArea - pegsW) / 2;
  const fx = bw - padX - fbW + 4;
  const bh = R * rh + 12 + 6 + keyH;
  return { R, rh, d, gap, gx, fx, mr, mstep, cols, bw, bh, padX, idxW, keyH };
}

// the lid's padlock: shut (gold or red) or open (the shackle lifted and swung)
function padlock(g, x, y, sz, mode) {
  const body = mode === "loss" ? "#d9475b" : "#a8843e", sh = mode === "loss" ? "#ff9aa8" : "#e2c07a";
  const lift = mode === "win" ? sz * 0.35 : 0;
  g.append(
    s("path", { d: `M${x + sz * 0.22} ${y + sz * 0.42 - lift}v${-sz * 0.12}a${sz * 0.28} ${sz * 0.28} 0 0 1 ${sz * 0.56} 0v${mode === "win" ? -sz * 0.05 : sz * 0.12}`, fill: "none", stroke: sh, "stroke-width": sz * 0.12, "stroke-linecap": "round" }),
    s("rect", { x, y: y + sz * 0.38, width: sz, height: sz * 0.62, rx: sz * 0.12, fill: body }),
    s("circle", { cx: x + sz / 2, cy: y + sz * 0.66, r: sz * 0.08, fill: "rgb(0 0 0 / 0.45)" }));
}

// st: { secret, rows: [{ g, fb, k? (0..1 drop-in), mk? (0..n marks shown) }], cur: [ci], curK: [scale], finish, reveal, lid (0..1 open) }
function ledger(L, st, w, hh) {
  const X = layout(L, w, hh);
  const svg = svgEl(X.bw, X.bh, "board");
  svg.style.display = "block";
  const fin = st.finish;
  svg.append(
    s("defs", {}, s("linearGradient", { id: "brass", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#4a3d22" }), s("stop", { offset: "1", "stop-color": "#2a2213" })),
      s("linearGradient", { id: "led", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "rgb(10 40 48 / 0.85)" }), s("stop", { offset: "1", "stop-color": "rgb(4 14 22 / 0.9)" }))),
    s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, rx: 14, fill: "url(#led)", stroke: "rgb(255 255 255 / 0.14)", "stroke-width": 1 }));
  const y0 = 6, open = st.lid ?? (fin || st.reveal ? 1 : 0);
  // lid row: the code under a brass lid
  svg.append(s("rect", { x: 6, y: y0, width: X.bw - 12, height: X.rh, rx: 10, fill: fin === "win" && open > 0 ? "rgb(226 192 122 / 0.18)" : fin === "loss" ? "rgb(255 90 110 / 0.12)" : "url(#brass)", stroke: fin === "loss" ? "#ff5a6e" : "#a8843e", "stroke-width": 2 }));
  for (let i = 0; i < L.n; i++) {
    const x = X.gx + i * (X.d + X.gap), y = y0 + (X.rh - X.d) / 2;
    if (open > 0 && st.secret) peg(svg, x, y, X.d, st.secret[i], 0.6 + 0.4 * open, open);
    if (open < 1) {
      const gq = s("g", { opacity: 1 - open });
      gq.append(s("circle", { cx: x + X.d / 2, cy: y + X.d / 2, r: X.d / 2, fill: "#171b2e", stroke: "#a8843e", "stroke-width": 1.5 }),
        s("text", { x: x + X.d / 2, y: y + X.d / 2 + X.d * 0.18, "text-anchor": "middle", "font-size": Math.max(12, X.d * 0.5), "font-weight": 800, fill: "#e2c07a" }, "?"));
      svg.append(gq);
    }
  }
  const plSz = Math.min(26, X.rh - 12);
  padlock(svg, X.padX + 2, y0 + (X.rh - plSz) / 2 + (fin === "win" || st.reveal ? 3 : 0), plSz * 0.8, (fin === "win" || st.reveal) && open > 0.5 ? "win" : fin === "loss" ? "loss" : "shut");
  if (fin === "win" || st.reveal) svg.append(s("text", { x: X.bw - X.padX - 2, y: y0 + X.rh / 2 + 5, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "#e2c07a", opacity: open }, "CODE"));
  else if (fin === "loss") svg.append(s("text", { x: X.bw - X.padX - 2, y: y0 + X.rh / 2 + 5, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "#ff8a9a" }, "CODE"));
  svg.append(s("line", { x1: 12, x2: X.bw - 12, y1: y0 + X.rh + 3, y2: y0 + X.rh + 3, stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
  // the tries
  const winRow = fin === "win" ? st.rows.length - 1 : -1;
  for (let t = 0; t < L.tries; t++) {
    const y = y0 + (t + 1) * X.rh + 6, py = y + (X.rh - X.d) / 2 - 1;
    const row = st.rows[t];
    const isCur = !fin && !st.reveal && t === st.rows.length;
    if (isCur) svg.append(s("rect", { x: 6, y: y - 1, width: X.bw - 12, height: X.rh - 2, rx: 10, fill: "color-mix(in srgb, var(--cat) 18%, transparent)", stroke: "var(--cat)", "stroke-width": 2 }));
    if (t === winRow) svg.append(s("rect", { x: 6, y: y - 1, width: X.bw - 12, height: X.rh - 2, rx: 10, fill: "rgb(226 192 122 / 0.16)", stroke: "#e2c07a", "stroke-width": 2.2 }));
    svg.append(s("text", { x: X.padX + 10, y: y + X.rh / 2 + 4, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: isCur || t === winRow ? "#eef2ff" : "#8f9bbf" }, String(t + 1)));
    const truth = st.reveal && row ? perPeg(st.secret, row.g, L.k) : null;
    for (let i = 0; i < L.n; i++) {
      const x = X.gx + i * (X.d + X.gap);
      if (row) {
        peg(svg, x, py, X.d, row.g[i], row.k ?? 1, truth && truth[i] === "none" ? 0.32 : 1);
        if (truth && truth[i] !== "none") {
          // the reveal's per-peg mark, at the peg's lower right, in the same shapes as the row's marks
          const bx = x + X.d * 0.86, by = py + X.d * 0.86, br = Math.max(5, X.d * 0.17);
          svg.append(s("circle", { cx: bx, cy: by, r: br + 2, fill: "#0b1a22" }));
          mark(svg, bx, by, br, truth[i]);
        }
      } else if (isCur && st.cur[i] != null) peg(svg, x, py, X.d, st.cur[i], st.curK ? st.curK[i] : 1);
      else svg.append(s("circle", { cx: x + X.d / 2, cy: py + X.d / 2, r: X.d / 2 - 1, fill: "rgb(255 255 255 / 0.05)", stroke: isCur ? "rgb(255 255 255 / 0.6)" : "rgb(255 255 255 / 0.16)", "stroke-width": 1.5, "stroke-dasharray": isCur ? "4 3" : "" }));
    }
    // the marks: one colour, three shapes
    const shown = row ? (row.mk ?? L.n) : 0;
    for (let i = 0; i < L.n; i++) {
      const cx = X.fx + (i % X.cols) * X.mstep + X.mr, cy = y + X.rh / 2 - 1 + (Math.floor(i / X.cols) - 0.5) * X.mstep;
      if (!row) { svg.append(s("circle", { cx, cy, r: 1.6, fill: "rgb(255 255 255 / 0.14)" })); continue; }
      const kind = i < row.fb[0] ? "hit" : i < row.fb[0] + row.fb[1] ? "near" : "none";
      const k = clamp(shown - i, 0, 1);
      if (k > 0) mark(svg, cx, cy, X.mr, kind, kind === "none" ? 1 : 0.4 + 0.6 * k);
      else svg.append(s("circle", { cx, cy, r: 1.6, fill: "rgb(255 255 255 / 0.14)" }));
    }
  }
  // the key at the foot: the same three shapes with their meaning
  const ky = X.bh - X.keyH / 2 - 4;
  const kg = s("g", {});
  const items = [["hit", "right place"], ["near", "wrong place"], ["none", "not in code"]];
  const segW = (X.bw - 20) / 3;
  items.forEach(([k, txt], i) => {
    const x = 10 + i * segW + 10;
    mark(kg, x, ky, 6, k);
    kg.append(s("text", { x: x + 12, y: ky + 4, "font-size": 12, "font-weight": 700, fill: "#b5c6dd" }, txt));
  });
  svg.append(s("line", { x1: 12, x2: X.bw - 12, y1: X.bh - X.keyH - 6, y2: X.bh - X.keyH - 6, stroke: "rgb(255 255 255 / 0.1)", "stroke-width": 1 }), kg);
  const wrap = h("div", { class: "board", style: { width: X.bw + "px", height: X.bh + "px" } });
  wrap.append(svg);
  return wrap;
}

// the colour tray: one row of every colour (44 px targets), with an optional pressed cell
function tray(L, pressed, dim) {
  const row = h("div", { class: "row", style: { justifyContent: "center", gap: "6px", opacity: dim ? 0.35 : 1 } });
  for (let i = 0; i < L.k; i++) {
    const on = pressed === i;
    const cell = h("div", { style: { flex: "1 1 0", height: "48px", borderRadius: "12px", background: on ? "#26376b" : "rgb(4 6 12 / 0.45)", boxShadow: on ? "0 0 0 2px #22e4ff, 0 2px 0 #03050a" : "0 4px 0 #03050a, inset 0 1px 0 rgb(255 255 255 / 0.08)", display: "grid", placeItems: "center", maxWidth: "74px", minWidth: "0", transform: on ? "translateY(2px)" : "" } });
    const sv = svgEl(34, 34, "");
    peg(sv, 1, 0, 32, i);
    cell.append(sv);
    row.append(cell);
  }
  return row;
}

const CB_MOTIF = '<circle cx="5" cy="9" r="3.6" fill="currentColor"/><circle cx="14" cy="9" r="3.6" fill="currentColor"/><circle cx="23" cy="9" r="3.6" fill="currentColor"/>' +
  '<circle cx="8" cy="20" r="3.2" fill="currentColor"/><circle cx="20" cy="20" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>';

// the clip: Normal, three tries on the board; try 4 is placed peg by peg and checked, then try 5 cracks it
const CLIP = { place4: [0.3, 0.75, 1.2, 1.65], check4: 2.3, marks4: 2.5, place5: [3.5, 3.95, 4.4, 4.85], check5: 5.5, marks5: 5.7, lid: 6.8, plaque: 7.3 };

page({
  kind: "puzzle",
  cat: "logic",
  motif: CB_MOTIF,
  render(state, t) {
    const lvKey = isLevel(state) ? state : "normal";
    const L = LV[lvKey];
    let st, timer = 0.66, secs, pressed = null, checkOn = false;
    if (state === "start") { st = { rows: [], cur: [] }; timer = 1; }
    else if (state === "play-a") { const g = dealGame(L, { min: 5, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0], g.rows[2].g[1]] }; pressed = g.rows[2].g[1]; }
    else if (state === "play-b") { const g = dealGame(L, { min: 6, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 5), cur: g.rows[5].g.slice(0, L.n - 1) }; timer = 0.08; secs = 9; }
    else if (state === "win" || state === "reveal") { const g = dealGame(L, { min: 5, max: 5 }); st = { secret: g.secret, rows: g.rows, cur: [], finish: state === "win" ? "win" : null, reveal: state === "reveal" }; timer = 0.48; }
    else if (state === "loss") { const g = dealGame(L, { min: 0, max: 0 }, "sloppy"); st = { secret: g.secret, rows: g.rows, cur: [], finish: "loss" }; timer = 0.04; secs = 4; }
    else if (state === "clip") {
      const g = dealGame(L, { min: 5, max: 5 });
      const C = CLIP, rows = g.rows.slice(0, 3).map((r) => ({ ...r }));
      const pop = (t0) => clamp((t - t0) / 0.22, 0, 1);
      const easeK = (k) => (k <= 0 ? 0 : 0.55 + 0.45 * ease(k) + Math.sin(k * Math.PI) * 0.15);
      let cur = [], curK = [];
      const stepRow = (ri, place, check, marks) => {
        if (t < check + 0.05) {
          place.forEach((p, i) => { if (t >= p) { cur[i] = g.rows[ri].g[i]; curK[i] = easeK(pop(p)); if (t < p + 0.25) pressed = g.rows[ri].g[i]; } });
          if (t >= check - 0.25) checkOn = true;
          return false;
        }
        rows.push({ ...g.rows[ri], mk: clamp((t - marks) / 0.16, 0, L.n) });
        cur = []; curK = [];
        return true;
      };
      if (stepRow(3, C.place4, C.check4, C.marks4)) stepRow(4, C.place5, C.check5, C.marks5);
      const done = t >= C.lid;
      st = { secret: g.secret, rows, cur, curK, finish: done ? "win" : null, lid: done ? ease((t - C.lid) / 0.5) : 0 };
      timer = 0.62 - t * 0.012;
      if (t >= C.plaque) st.plaque = true;
    }
    else { const g = dealGame(L, { min: 4, max: 9 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0]] }; }
    const used = st.rows.length;

    if (state === "reveal") {
      return {
        name: "Codebreaker",
        reveal: {
          score: 196, title: "Cracked", sub: `${used} tries, 41 s`, mode: "Practice · Normal",
          left: `${L.n} pegs · ${L.k} colours`, right: `${used} tries · par ${L.par}`,
          board: (w, hgt) => ledger(L, st, w, hgt),
        },
      };
    }
    const p = {
      name: "Codebreaker",
      goal: `Crack the ${L.n}-peg code before the tries run out`,
      level: lvKey,
      timer, secs,
      fig: { value: String(used), unit: "tries", sub: [["Par", String(L.par)]], tone: st.finish === "win" ? "gold" : st.finish === "loss" ? "bad" : "" },
      finish: st.finish,
      board: (w, hgt) => ledger(L, st, w, hgt),
    };
    const finDock = () => [tray(L, null, true), h("div", { class: "row" }, h("div", { class: "btn gold" }, "See the answer"))];
    if (st.finish === "win") {
      p.dock = finDock;
      if (state !== "clip" || st.plaque) p.run = { win: true, title: "Cracked on try " + used, sub: "level with par", score: "+196", y: 0.8 };
    } else if (st.finish === "loss") {
      p.dock = finDock;
      p.run = { win: false, title: "Out of tries", sub: "the code was under the lid", score: "+38", y: 0.62 };
    } else p.dock = () => [tray(L, pressed), h("div", { class: "row" }, h("div", { class: "btn" }, "Clear"), h("div", { class: "btn gold", style: { flex: "2 1 0", filter: checkOn ? "brightness(1.15)" : "", transform: checkOn ? "translateY(2px)" : "" } }, "Check"))];
    return p;
  },
});
