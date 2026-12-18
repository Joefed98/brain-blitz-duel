// title: Blueprint (mockup)
// captions: {"start":"Normal: a blank base and three small goal shadows; yours stay blank until you press Check.","play-a":"Just checked: front ticks, side and overhead are off. Shadows only update on Check from Normal up.","play-b":"Two cubes moved since the last Check: your shadows go stale and Check glows.","win":"All three tick on Check: the stack lights and casts its shadows. One spare cube, one over par.","loss":"Hard, time out: the shadows are shown, extra squares crossed and missing ones dashed, the stack goes dark.","reveal":"The answer on the one board: the par stack solid, your spare cube ghosted in amber.","easy":"Easy: 3 × 3 base, up to 2 high, the only level with live shadows.","normal":"Normal: 4 × 4, up to 3 high, shadows on Check only (not checked yet).","hard":"Hard: 4 × 4, up to 4 high, on Check only: stale after three moves.","expert":"Expert: 5 × 5, up to 5 high, front and side only, on Check only."}
// The Pattern frame (purple gradient, one big figure, board centred, dock). The board is a blue drafting sheet filling the
// stage: a slim row of small shadow cards at the top (each card: the goal shadow on the left, yours on the right, a tick or a
// cross), a large isometric stack of lit cubes in the middle, and a strip that names the picked column with a minus button.
// Only Easy draws your shadows live. From Normal up your shadows show what they were at your LAST Check: after a move they go
// stale (faded, dashed) until you Check again, and a failed Check costs 5. A tick or a cross is never colour alone.
const LV = {
  easy: { n: 3, hm: 2, views: 3, live: true, seed: 5, fill: 0.55, lo: 4, hi: 6 },
  normal: { n: 4, hm: 3, views: 3, live: false, seed: 9, fill: 0.5, lo: 7, hi: 10 },
  hard: { n: 4, hm: 4, views: 3, live: false, seed: 14, fill: 0.5, lo: 9, hi: 12 },
  expert: { n: 5, hm: 5, views: 2, live: false, seed: 21, fill: 0.4, lo: 12, hi: 16 },
};
const VIEWS = ["front", "side", "over"];
const VNAME = { front: "Front", side: "Side", over: "Overhead" };

const zeros = (n) => Array.from({ length: n }, () => Array(n).fill(0));
const copy = (H) => H.map((r) => r.slice());
const cubesOf = (H) => H.reduce((a, r) => a + r.reduce((b, v) => b + v, 0), 0);
// the grids a stack casts. H[x][y] = cubes in the column. Front: seen from +x, right = +y. Side: seen from +y, right = -x.
// Overhead: row = x (front at the bottom), col = y. Front and side rows run top (highest) to bottom (floor).
function shadow(H, n, hm, view) {
  if (view === "over") return H.map((r) => r.map((v) => v > 0));
  const g = [];
  for (let z = hm - 1; z >= 0; z--) {
    const row = [];
    for (let j = 0; j < n; j++) {
      let on = false;
      for (let k = 0; k < n; k++) if ((view === "front" ? H[k][j] : H[n - 1 - j][k]) > z) on = true;
      row.push(on);
    }
    g.push(row);
  }
  return g;
}
const sig = (H, L) => VIEWS.slice(0, L.views).map((v) => JSON.stringify(shadow(H, L.n, L.hm, v)));
const matches = (H, T, L) => { const a = sig(H, L), b = sig(T, L); return a.map((x, i) => x === b[i]); };
// remove top cubes in random order while all shown shadows stay the same (an irredundant stack)
function minimise(T, L, r) {
  const M = copy(T), want = sig(T, L);
  const ok = () => sig(M, L).every((x, i) => x === want[i]);
  const cells = [];
  for (let x = 0; x < L.n; x++) for (let y = 0; y < L.n; y++) cells.push([x, y]);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    for (const [x, y] of cells) if (M[x][y] > 0) { M[x][y]--; if (ok()) changed = true; else M[x][y]++; }
  }
  return M;
}
function genTarget(L) {
  for (let seed = L.seed; ; seed++) {
    const r = rng(seed), T = zeros(L.n);
    for (let x = 0; x < L.n; x++) for (let y = 0; y < L.n; y++) if (r() < L.fill) T[x][y] = 1 + Math.floor(r() * L.hm);
    T[Math.floor(r() * L.n)][Math.floor(r() * L.n)] = L.hm;
    const c = cubesOf(T);
    if (c >= L.lo && c <= L.hi && sig(T, L).every((g) => (g.match(/true/g) || []).length < (g.match(/false/g) || []).length + 3) ) return T;
  }
}
const DEAL = {};
// one cube that can go on the par stack without changing any shown shadow (the "spare" the win and the reveal show)
function spareCell(best, T, L) {
  for (let x = 0; x < L.n; x++) for (let y = 0; y < L.n; y++) {
    if (best[x][y] >= L.hm) continue;
    const M = copy(best); M[x][y]++;
    if (matches(M, T, L).every(Boolean)) return [x, y];
  }
  return null;
}
function deal(key) {
  if (DEAL[key]) return DEAL[key];
  for (let sd = LV[key].seed; ; sd++) {
    const L = { ...LV[key], seed: sd }, T = genTarget(L);
    let best = null;
    for (let i = 0; i < 60; i++) { const M = minimise(T, L, rng(100 + i)); if (!best || cubesOf(M) < cubesOf(best)) best = M; }
    const spare = spareCell(best, T, L);
    if (spare || sd > LV[key].seed + 400) return (DEAL[key] = { L: LV[key], T, best, par: cubesOf(best), spare });
  }
}
// a stack part-built from the answer: some cubes missing or misplaced, giving exactly the wanted tick pattern
function variant(D, want, lo, hi, seed) {
  const { L, T } = D;
  for (let s = 0; s < 4000; s++) {
    const r = rng(seed * 1000 + s);
    const M = minimise(T, L, r);
    const k = 1 + Math.floor(r() * 6);
    for (let i = 0; i < k; i++) {
      const x = Math.floor(r() * L.n), y = Math.floor(r() * L.n);
      if (r() < 0.62) { if (M[x][y] > 0) M[x][y]--; } else if (M[x][y] < L.hm) M[x][y]++;
    }
    const c = cubesOf(M);
    if (c < lo || c > hi) continue;
    if (matches(M, T, L).every((v, i) => v === want[i])) return M;
  }
  return minimise(T, L, rng(1));
}
function pickCol(M, seed) {
  const r = rng(seed), c = [];
  M.forEach((row, x) => row.forEach((v, y) => { if (v > 0) c.push([x, y]); }));
  return c.length ? c[Math.floor(r() * c.length)] : null;
}


/* ───────── drawing ───────── */
const ICE = { goal: "#f3f8ff", mine: "#8fd0ff", ok: "#45e08e", bad: "#ff8494" };
// a status badge: tick (match), cross (no match), ring (live, not matched yet), ? (not checked yet); faded when stale
function badge(g, cx, cy, kind, faded) {
  const r = 9, b = s("g", { opacity: faded ? 0.42 : 1 });
  if (kind === "tick") b.append(s("circle", { cx, cy, r, fill: "#16c35b" }), s("path", { d: `M${cx - 4.2} ${cy + 0.2}L${cx - 1.2} ${cy + 3.2}L${cx + 4.4} ${cy - 3.4}`, fill: "none", stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  else if (kind === "cross") b.append(s("circle", { cx, cy, r, fill: "#ff5a6e" }), s("path", { d: `M${cx - 3.4} ${cy - 3.4}L${cx + 3.4} ${cy + 3.4}M${cx + 3.4} ${cy - 3.4}L${cx - 3.4} ${cy + 3.4}`, stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round" }));
  else if (kind === "q") b.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.5)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.6 }), s("text", { x: cx, y: cy + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "?"));
  else b.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.4)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.6, "stroke-dasharray": "3 2.6" }));
  g.append(b);
}
// one silhouette panel in a sz × sz box. kind: goal | live | match | miss | stale | none | fail (fail also takes the goal grid
// and marks extra squares with a cross and missing ones with a dashed outline, so the difference is shape, not colour)
function panel(g, x, y, sz, n, hm, view, grid, kind, goal) {
  const cs = sz / n, over = view === "over", rows = over ? n : hm, ch = over ? cs : sz / hm, yOff = 0;
  const stroke = kind === "match" ? "#45e08e" : kind === "fail" || kind === "miss" ? "#ff8494" : kind === "goal" ? "rgb(255 255 255 / 0.6)" : "rgb(255 255 255 / 0.32)";
  const pg = s("g", { opacity: kind === "stale" ? 0.5 : 1 });
  pg.append(s("rect", { x, y, width: sz, height: sz, rx: 6, fill: kind === "none" ? "#0a2252" : "#0d2b66", stroke, "stroke-width": kind === "match" || kind === "fail" || kind === "miss" ? 2 : 1.2, "stroke-dasharray": kind === "none" || kind === "stale" ? "4 3" : "" }));
  if (kind === "none") { pg.append(s("text", { x: x + sz / 2, y: y + sz / 2 + sz * 0.15, "text-anchor": "middle", "font-size": Math.max(12, Math.round(sz * 0.42)), "font-weight": 800, fill: "rgb(255 255 255 / 0.4)" }, "?")); g.append(pg); return; }
  for (let i = 1; i < n; i++) pg.append(s("path", { d: `M${x + i * cs} ${y + 1}V${y + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 }));
  for (let j = 1; j < rows; j++) pg.append(s("path", { d: `M${x + 1} ${y + j * ch}H${x + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 }));
  if (!over) pg.append(s("path", { d: `M${x + 2} ${y + sz - 0.5}H${x + sz - 2}`, stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.4 }));
  const col = kind === "goal" ? ICE.goal : kind === "match" ? ICE.ok : ICE.mine;
  const cell = (r, c) => [x + c * cs, y + yOff + r * ch];
  grid.forEach((row, r) => row.forEach((on, c) => {
    const [cx, cy] = cell(r, c);
    const want = goal ? goal[r][c] : on;
    if (kind === "fail") {
      if (on && want) pg.append(s("rect", { x: cx + 0.8, y: cy + 0.8, width: cs - 1.6, height: ch - 1.6, rx: 1.5, fill: "rgb(143 208 255 / 0.55)" }));
      else if (on) pg.append(s("rect", { x: cx + 0.8, y: cy + 0.8, width: cs - 1.6, height: ch - 1.6, rx: 1.5, fill: ICE.bad }), s("path", { d: `M${cx + 2.5} ${cy + 2.5}L${cx + cs - 2.5} ${cy + ch - 2.5}M${cx + cs - 2.5} ${cy + 2.5}L${cx + 2.5} ${cy + ch - 2.5}`, stroke: "#5a0f1c", "stroke-width": 1.6, "stroke-linecap": "round" }));
      else if (want) pg.append(s("rect", { x: cx + 1.2, y: cy + 1.2, width: cs - 2.4, height: ch - 2.4, rx: 1.5, fill: "none", stroke: ICE.bad, "stroke-width": 1.5, "stroke-dasharray": "2.5 2" }));
      return;
    }
    if (!on) return;
    pg.append(s("rect", { x: cx + 0.8, y: cy + 0.8, width: cs - 1.6, height: ch - 1.6, rx: Math.min(3, cs * 0.14), fill: col }),
      s("rect", { x: cx + 1.6, y: cy + 1.2, width: cs - 3.2, height: Math.max(1.5, ch * 0.12), rx: 1, fill: "rgb(255 255 255 / 0.5)" }));
  }));
  g.append(pg);
}

// st: { T, M (the stack now), Mc (the stack at the last Check, or null), mode: live | fresh | stale | none | win | loss | reveal,
//       sel, drop: { x, y, k } (a cube falling in, 0..1), spare: [x, y] (the reveal's spare top cube), moves, glow (0..1) }
function board(L, st, w, hgt) {
  const bw = Math.round(w - 16), bh = Math.round(hgt - 8), n = L.n, hm = L.hm, nv = L.views;
  const svg = svgEl(bw, bh, "");
  svg.style.display = "block";
  const fin = st.mode === "win" || st.mode === "loss" || st.mode === "reveal";
  svg.append(s("defs", {},
    s("radialGradient", { id: "paper", cx: "50%", cy: "45%", r: "85%" },
      s("stop", { offset: "0", "stop-color": "#2f6fcf" }), s("stop", { offset: "0.6", "stop-color": "#1f55ad" }), s("stop", { offset: "1", "stop-color": "#163c85" })),
    s("radialGradient", { id: "lit", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: "0", "stop-color": "#fff6d8", "stop-opacity": 0.55 }), s("stop", { offset: "1", "stop-color": "#b26bff", "stop-opacity": 0 })),
    s("pattern", { id: "gS", width: 16, height: 16, patternUnits: "userSpaceOnUse" }, s("path", { d: "M16 0H0V16", fill: "none", stroke: "rgb(255 255 255 / 0.07)", "stroke-width": 1 })),
    s("pattern", { id: "gL", width: 80, height: 80, patternUnits: "userSpaceOnUse" }, s("path", { d: "M80 0H0V80", fill: "none", stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 })),
    s("linearGradient", { id: "cTop", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#ffffff" }), s("stop", { offset: "1", "stop-color": "#d3ecff" })),
    s("linearGradient", { id: "cLeft", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c6e4fb" }), s("stop", { offset: "1", "stop-color": "#8dbbe8" })),
    s("linearGradient", { id: "cRight", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#7eaee2" }), s("stop", { offset: "1", "stop-color": "#4f7fc4" })),
    s("linearGradient", { id: "wTop", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fffdf3" }), s("stop", { offset: "1", "stop-color": "#ffe9a8" })),
    s("linearGradient", { id: "wLeft", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#f6dc9a" }), s("stop", { offset: "1", "stop-color": "#d9b066" })),
    s("linearGradient", { id: "wRight", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c99a4c" }), s("stop", { offset: "1", "stop-color": "#a07432" })),
  ));
  svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "url(#paper)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#gS)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#gL)" }),
    s("rect", { x: 5.5, y: 5.5, width: bw - 11, height: bh - 11, rx: 10, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1 }));
  if (st.mode === "loss") svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "rgb(6 10 30 / 0.45)" }));

  const padX = 12, iw = bw - 2 * padX, stripH = 44, stripY = bh - 12 - stripH;
  // the shadow cards: small, in one row
  const gapV = 8, cardW = (iw - gapV * (nv - 1)) / nv;
  const sz = Math.floor(Math.min((cardW - 16) / 2, 50));
  const cardH = 30 + sz + 8, cardY = 12;
  const showMine = st.mode === "live" ? st.M : st.mode === "none" ? null : fin ? st.M : st.Mc;
  const m = showMine ? matches(showMine, st.T, L) : null;
  const gv = svg.appendChild(s("g", {}));
  for (let i = 0; i < nv; i++) {
    const v = VIEWS[i], cx0 = padX + i * (cardW + gapV);
    gv.append(s("rect", { x: cx0, y: cardY, width: cardW, height: cardH, rx: 10, fill: "rgb(4 12 40 / 0.38)", stroke: "rgb(255 255 255 / 0.14)", "stroke-width": 1 }));
    let bk, kind;
    if (st.mode === "none") { bk = "q"; kind = "none"; }
    else if (st.mode === "live") { bk = m[i] ? "tick" : "ring"; kind = m[i] ? "match" : "live"; }
    else if (st.mode === "loss") { bk = m[i] ? "tick" : "cross"; kind = m[i] ? "match" : "fail"; }
    else { bk = m[i] ? "tick" : "cross"; kind = st.mode === "stale" ? "stale" : m[i] ? "match" : "miss"; }
    badge(gv, cx0 + 16, cardY + 15, bk, st.mode === "stale");
    gv.append(s("text", { x: cx0 + 30, y: cardY + 20, "font-size": 12, "font-weight": 800, fill: "#fff" }, VNAME[v]));
    const px = cx0 + (cardW - (2 * sz + 6)) / 2, py = cardY + 30;
    panel(gv, px, py, sz, n, hm, v, shadow(st.T, n, hm, v), "goal");
    panel(gv, px + sz + 6, py, sz, n, hm, v, showMine ? shadow(showMine, n, hm, v) : null, kind, kind === "fail" ? shadow(st.T, n, hm, v) : null);
  }
  // the one line under the cards: which side is which, and whether your shadows are up to date
  const lineY = cardY + cardH + 17;
  const LINE = {
    live: ["Goal left, yours right: live as you build", "#ffffffcc"],
    none: ["Goal left, yours right: press Check to see yours", "#ffffffcc"],
    fresh: ["Goal left, yours right: as at your last Check", "#ffffffcc"],
    stale: [`${st.moves || 1} ${st.moves === 1 ? "change" : "changes"} since your last Check`, "#ffd27a"],
    win: ["All shadows match", "#9cf5c4"],
    loss: ["Crossed: extra squares · dashed: missing", "#ffb3bd"],
    reveal: ["Solid: the par stack · amber: your spare cube", "#ffe9a8"],
  }[st.mode];
  if (st.mode === "stale") gv.append(s("rect", { x: padX + 30, y: lineY - 14, width: iw - 60, height: 20, rx: 10, fill: "rgb(255 181 71 / 0.16)", stroke: "rgb(255 210 122 / 0.6)", "stroke-width": 1 }));
  gv.append(s("text", { x: bw / 2, y: lineY, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: LINE[1] }, LINE[0]));

  // the isometric stack, as large as the room allows
  const zTop = lineY + 4, zh = stripY - 4 - zTop;
  const e = Math.min(64, (0.94 * iw) / (1.732 * n), (zh - 26) / (n + hm + 0.22));
  const dx = e * 0.866, dy = e * 0.5;
  const contentH = (n + hm + 0.22) * e + 20;
  const ox = bw / 2, oy = zTop + (zh - contentH) / 2 + hm * e + 4;
  const P = (x, y, z) => [ox + (x - y) * dx, oy + (x + y) * dy - z * e];
  const pt = (a) => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const iso = svg.appendChild(s("g", {}));
  iso.append(s("text", { x: padX + 4, y: zTop + 16, "font-size": 11, "font-weight": 700, fill: "rgb(255 255 255 / 0.7)" }, `Base ${n} × ${n}`),
    s("text", { x: bw - padX - 4, y: zTop + 16, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "rgb(255 255 255 / 0.7)" }, `Up to ${hm} high`));
  if (st.glow) iso.append(s("ellipse", { cx: ox, cy: oy + n * dy - hm * e * 0.3, rx: n * dx * 1.25 * st.glow + 1, ry: (n * dy + hm * e) * 0.8 * st.glow + 1, fill: "url(#lit)" }));
  const t = 0.22 * e, dn = (p) => [p[0], p[1] + t];
  iso.append(
    s("polygon", { points: pt([P(0, n, 0), P(n, n, 0), dn(P(n, n, 0)), dn(P(0, n, 0))]), fill: "#10316f", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1, "stroke-linejoin": "round" }),
    s("polygon", { points: pt([P(n, n, 0), P(n, 0, 0), dn(P(n, 0, 0)), dn(P(n, n, 0))]), fill: "#0b2757", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1, "stroke-linejoin": "round" }),
    s("polygon", { points: pt([P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0)]), fill: "rgb(160 205 255 / 0.2)", stroke: "rgb(255 255 255 / 0.8)", "stroke-width": 1.2, "stroke-linejoin": "round" }),
  );
  for (let i = 1; i < n; i++) iso.append(s("path", { d: `M${P(i, 0, 0).join(" ")}L${P(i, n, 0).join(" ")}M${P(0, i, 0).join(" ")}L${P(n, i, 0).join(" ")}`, stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1 }));
  const lab = (a, b, txt, ang) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + t;
    return s("text", { x: 0, y: 0, transform: `translate(${mx + (ang < 0 ? 9 : -9)} ${my + 13}) rotate(${ang})`, "text-anchor": "middle", "font-size": 11, "font-weight": 800, "letter-spacing": 0.8, fill: "rgb(255 255 255 / 0.85)" }, txt);
  };
  iso.append(lab(P(n, 0, 0), P(n, n, 0), "FRONT", -30), lab(P(0, n, 0), P(n, n, 0), "SIDE", 30));
  const sel = fin ? null : st.sel;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (!st.M[x][y]) {
    const c = P(x + 0.5, y + 0.5, 0), a = Math.max(3, e * 0.12);
    iso.append(s("path", { d: `M${c[0] - a} ${c[1]}H${c[0] + a}M${c[0]} ${c[1] - a * 0.55}V${c[1] + a * 0.55}`, stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.4, "stroke-linecap": "round" }));
  }
  if (sel) iso.append(s("polygon", { points: pt([P(sel[0], sel[1], 0), P(sel[0] + 1, sel[1], 0), P(sel[0] + 1, sel[1] + 1, 0), P(sel[0], sel[1] + 1, 0)]), fill: "rgb(34 228 255 / 0.28)", stroke: "#22e4ff", "stroke-width": 2, "stroke-linejoin": "round" }));
  const won = st.mode === "win" && (st.glow ?? 1) > 0.3;
  const cubeAt = (x, y, z, look, isSel, lift = 0) => {
    const Q = (a, b, c) => { const p = P(a, b, c); return [p[0], p[1] - lift * e]; };
    const top = [Q(x, y, z + 1), Q(x + 1, y, z + 1), Q(x + 1, y + 1, z + 1), Q(x, y + 1, z + 1)];
    const left = [Q(x, y + 1, z), Q(x + 1, y + 1, z), Q(x + 1, y + 1, z + 1), Q(x, y + 1, z + 1)];
    const right = [Q(x + 1, y + 1, z), Q(x + 1, y, z), Q(x + 1, y, z + 1), Q(x + 1, y + 1, z + 1)];
    if (look === "ghost" || look === "spare") {
      const c = look === "spare" ? "#ffc861" : "#22e4ff";
      for (const f of [left, right, top]) iso.append(s("polygon", { points: pt(f), fill: look === "spare" ? "rgb(255 200 97 / 0.22)" : "rgb(34 228 255 / 0.12)", stroke: c, "stroke-width": look === "spare" ? 2 : 1.5, "stroke-dasharray": "4 3", "stroke-linejoin": "round" }));
      return;
    }
    const gold = look === "lit";
    const ed = { stroke: gold ? "#8a5f1e" : "#1b3f85", "stroke-opacity": 0.65, "stroke-width": 1, "stroke-linejoin": "round" };
    const cg = s("g", { opacity: look === "dark" ? 0.55 : 1 });
    cg.append(s("polygon", { points: pt(left), fill: gold ? "url(#wLeft)" : "url(#cLeft)", ...ed }), s("polygon", { points: pt(right), fill: gold ? "url(#wRight)" : "url(#cRight)", ...ed }), s("polygon", { points: pt(top), fill: gold ? "url(#wTop)" : "url(#cTop)", ...ed }),
      s("path", { d: `M${top[3].join(" ")}L${top[2].join(" ")}L${top[1].join(" ")}`, fill: "none", stroke: "#fff", "stroke-opacity": 0.9, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("path", { d: `M${left[1].join(" ")}V${left[2][1].toFixed(1)}`, fill: "none", stroke: "#fff", "stroke-opacity": 0.5, "stroke-width": 1, "stroke-linecap": "round" }));
    if (look === "dark") cg.setAttribute("filter", "saturate(0.3)");
    iso.append(cg);
    if (isSel) iso.append(s("polygon", { points: pt(top), fill: "none", stroke: "#22e4ff", "stroke-width": 2.4, "stroke-linejoin": "round" }));
  };
  for (let d = 0; d <= 2 * n - 2; d++) for (let x = 0; x < n; x++) {
    const y = d - x;
    if (y < 0 || y >= n) continue;
    const H = st.M[x][y], isSel = sel && sel[0] === x && sel[1] === y;
    const spareHere = st.spare && st.spare[0] === x && st.spare[1] === y;
    const dropHere = st.drop && st.drop.x === x && st.drop.y === y;
    for (let z = 0; z < H; z++) {
      const top = z === H - 1;
      if (spareHere && top) { cubeAt(x, y, z, "spare"); continue; }
      if (dropHere && top) { cubeAt(x, y, z, "plain", isSel, (1 - ease(st.drop.k)) * 2.2); continue; }
      cubeAt(x, y, z, won ? "lit" : st.mode === "loss" ? "dark" : "plain", isSel && top);
    }
    if (isSel && H < hm && !fin) cubeAt(x, y, H, "ghost");
  }
  if (st.spare) {
    const p = P(st.spare[0] + 0.5, st.spare[1] + 0.5, st.M[st.spare[0]][st.spare[1]] + 0.15);
    iso.append(s("rect", { x: p[0] - 26, y: p[1] - 30, width: 52, height: 20, rx: 10, fill: "#3a2a08", stroke: "#ffc861", "stroke-width": 1.2 }),
      s("text", { x: p[0], y: p[1] - 16, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffe9a8" }, "spare"));
  }
  // the strip: the picked column and the minus (a 44 px target); empty at a finish (the plaque sits there)
  if (!fin) {
    const sg = svg.appendChild(s("g", {}));
    sg.append(s("rect", { x: padX, y: stripY, width: iw, height: stripH, rx: 12, fill: "rgb(4 12 40 / 0.6)", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
    const has = sel && st.M[sel[0]][sel[1]] > 0;
    const l1 = sel ? `Column ${"ABCDE"[sel[1]]}${sel[0] + 1}: ${st.M[sel[0]][sel[1]]} ${st.M[sel[0]][sel[1]] === 1 ? "cube" : "cubes"}` : "Tap a column to add a cube";
    const l2 = L.live ? "Your shadows update as you build" : "Shadows update on Check · a miss costs 5";
    sg.append(s("text", { x: padX + 12, y: stripY + 19, "font-size": 14, "font-weight": 800, fill: "#fff" }, l1), s("text", { x: padX + 12, y: stripY + 36, "font-size": 12, "font-weight": 600, fill: "rgb(255 255 255 / 0.78)" }, l2));
    const bx = bw - padX - 44;
    sg.append(s("rect", { x: bx, y: stripY, width: 44, height: 44, rx: 12, fill: "#26376b", stroke: has ? "rgb(255 255 255 / 0.7)" : "rgb(255 255 255 / 0.2)", "stroke-width": 1.4, opacity: has ? 1 : 0.5 }),
      s("rect", { x: bx + 13, y: stripY + 20.5, width: 18, height: 3.4, rx: 1.7, fill: "#fff", opacity: has ? 1 : 0.6 }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(svg);
  wrap.dataset.plaqueY = String(stripY + stripH / 2);
  return wrap;
}

// the win build: the par stack plus one spare cube that changes no shadow (so it scores one over par)
function winBuild(D) {
  if (!D.spare) return { M: D.best, spare: null };
  const M = copy(D.best);
  M[D.spare[0]][D.spare[1]]++;
  return { M, spare: D.spare };
}
// a stale pair: the stack now and the stack at the last Check (k top cubes fewer), with the given result at that Check
function stalePair(D, want, lo, hi, seed, k) {
  const { L } = D;
  for (let s2 = 0; s2 < 200; s2++) {
    const M = variant(D, want.map(() => false).map((_, i) => i === 0 ? want[0] : false), lo, hi, seed + s2);
    const r = rng(seed * 7 + s2), Mc = copy(M);
    for (let i = 0; i < k; i++) { const c = pickCol(Mc, Math.floor(r() * 1e6)); if (c) Mc[c[0]][c[1]]--; }
    const a = matches(Mc, D.T, L);
    if (a.every((v, i) => v === want[i]) && cubesOf(Mc) < cubesOf(M)) return { M, Mc, moves: k };
  }
  return { M: variant(D, want, lo, hi, seed), Mc: variant(D, want, lo, hi, seed), moves: k };
}

const BP_MOTIF = '<path d="M14 3 24 8.5 14 14 4 8.5Z" fill="currentColor"/><path d="M4 10.5 13 15.5V25.5L4 20.5Z" fill="currentColor" opacity="0.7"/><path d="M24 10.5 15 15.5V25.5L24 20.5Z" fill="currentColor" opacity="0.45"/>';
const GOAL = {
  easy: "Stack cubes to cast all three shadows",
  normal: "Cast all three shadows",
  hard: "Cast all three shadows",
  expert: "Cast the front and side shadows",
};
// the clip (Normal): three cubes go on, Check (one tick), two more cubes (stale), Check: all three tick and the stack lights
const CLIP = { adds1: [0.3, 0.9, 1.5], check1: 2.4, adds2: [3.6, 4.3], check2: 5.4, plaque: 6.6 };

page({
  kind: "puzzle",
  cat: "pattern",
  motif: BP_MOTIF,
  render(state, t) {
    const key = isLevel(state) ? state : state === "loss" ? "hard" : "normal";
    const D = deal(key), L = D.L;
    const nv = L.views, none = Array(nv).fill(false);
    const wantOnly = (...ix) => none.map((_, i) => ix.includes(i));
    let st = { T: D.T, M: zeros(L.n), Mc: null, mode: "none" }, timer = 0.9, secs, checks = 0, checkGlow = false;
    if (state === "start") { timer = 1; }
    else if (state === "play-a") { st.M = variant(D, wantOnly(0), 3, 8, 3); st.Mc = st.M; st.mode = "fresh"; st.sel = pickCol(st.M, 4); timer = 0.66; checks = 1; }
    else if (state === "play-b") { const P2 = stalePair(D, wantOnly(0), 6, 11, 5, 2); Object.assign(st, P2, { mode: "stale", sel: pickCol(P2.M, 6) }); timer = 0.42; checks = 2; checkGlow = true; }
    else if (state === "win" || state === "reveal") { const W = winBuild(D); st.M = W.M; st.mode = state === "win" ? "win" : "reveal"; st.glow = 1; if (state === "reveal") st.spare = W.spare; timer = 0.5; checks = 3; }
    else if (state === "loss") { st.M = variant(D, wantOnly(0), 5, 10, 7); st.mode = "loss"; timer = 0.03; secs = 3; checks = 3; }
    else if (key === "easy") { st.M = variant(D, wantOnly(1), 2, 5, 8); st.mode = "live"; st.sel = pickCol(st.M, 9); }
    else if (state === "normal") { st.M = variant(D, none, 2, 5, 10); st.mode = "none"; st.sel = pickCol(st.M, 11); }
    else if (key === "hard") { const P2 = stalePair(D, none, 6, 10, 12, 3); Object.assign(st, P2, { mode: "stale", sel: pickCol(P2.M, 13) }); checks = 1; checkGlow = true; }
    else if (key === "expert") { st.M = variant(D, wantOnly(0), 8, 13, 14); st.Mc = st.M; st.mode = "fresh"; st.sel = pickCol(st.M, 15); checks = 2; }
    else if (state === "clip") {
      // build order: the win build minus its last five cubes (top cubes first off), put back one at a time
      const W = winBuild(D), F = W.M, M0 = copy(F), order = [];
      const r = rng(31);
      while (order.length < 5) {
        const c = pickCol(M0, Math.floor(r() * 1e6));
        if (!c) break;
        M0[c[0]][c[1]]--; order.unshift(c);
      }
      const adds = [...CLIP.adds1, ...CLIP.adds2];
      const M = copy(M0);
      let drop = null, sel = order[0];
      adds.forEach((a, i) => { if (t >= a) { M[order[i][0]][order[i][1]]++; sel = order[i]; if (t < a + 0.35) drop = { x: order[i][0], y: order[i][1], k: (t - a) / 0.35 }; } });
      if (t < adds[0]) sel = order[0];
      st.M = M; st.sel = sel; st.drop = drop;
      const at1 = copy(M0); CLIP.adds1.forEach((_, i) => at1[order[i][0]][order[i][1]]++);
      checks = t >= CLIP.check2 ? 2 : t >= CLIP.check1 ? 1 : 0;
      if (t >= CLIP.check2) { st.mode = "win"; st.glow = ease((t - CLIP.check2) / 0.8); }
      else if (t >= CLIP.adds2[0]) { st.Mc = at1; st.mode = "stale"; st.moves = t >= CLIP.adds2[1] ? 2 : 1; checkGlow = t > CLIP.check2 - 0.6; }
      else if (t >= CLIP.check1) { st.Mc = at1; st.mode = "fresh"; }
      else { st.mode = "none"; checkGlow = t > CLIP.check1 - 0.5; }
      timer = 0.7 - t * 0.012;
      if (t >= CLIP.plaque) st.plaqueOn = true;
    }
    const used = cubesOf(st.M), over = used - D.par;
    if (state === "reveal") {
      return {
        name: "Blueprint",
        reveal: {
          score: 190, title: "Matched", sub: "1 cube over par", mode: "Practice · Normal",
          left: `${checks} Checks · 1 missed`, right: `${used} cubes · par ${D.par}`,
          board: (w, hgt) => board(L, st, w, hgt),
        },
      };
    }
    const p = {
      name: "Blueprint",
      goal: GOAL[key],
      chips: L.live ? null : [h("span", { class: "chip" }, "Checks", h("b", {}, String(checks)))],
      level: key,
      timer, secs,
      fig: { value: String(used), unit: "cubes", sub: [["Par", String(D.par)]], tone: st.mode === "win" ? "gold" : st.mode === "loss" ? "bad" : "" },
      finish: st.mode === "win" && (state !== "clip" || st.glow > 0.3) ? "win" : st.mode === "loss" ? "loss" : null,
      board: (w, hgt) => board(L, st, w, hgt),
      after: (stage) => {
        const b = stage.querySelector(".board"), pl = stage.querySelector(".finplaque");
        if (b && pl) pl.style.top = (b.offsetTop + parseFloat(b.dataset.plaqueY)) + "px";
      },
    };
    const finDock = () => h("div", { class: "row" }, h("div", { class: "btn gold" }, "See the answer"));
    if (st.mode === "win") {
      p.dock = finDock;
      if (state !== "clip" || st.plaqueOn) p.run = { win: true, title: "Shadows match", sub: over <= 0 ? `${used} cubes, on par` : `${used} cubes, ${over} over par`, score: over <= 0 ? "+196" : "+190" };
    } else if (st.mode === "loss") {
      p.dock = finDock;
      p.run = { win: false, title: "Time's up", sub: "two of three shadows are off", score: "+58" };
    } else {
      const glow = checkGlow ? { boxShadow: "0 4px 0 var(--jz-gold-ledge), 0 0 18px rgb(226 192 122 / 0.85)", filter: "brightness(1.1)" } : {};
      p.dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.undo(), "Undo"), h("div", { class: "btn" }, ICON.reset(), "Reset"), h("div", { class: "btn gold" + (used === 0 ? " dim" : ""), style: { flex: "1.6 1 0", ...glow } }, "Check"))];
    }
    return p;
  },
});
