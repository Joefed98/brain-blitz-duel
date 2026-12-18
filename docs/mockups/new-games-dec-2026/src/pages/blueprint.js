// title: Blueprint (mockup)
// captions: {"start":"A blank plan: three shadows to match, an empty 4 × 4 base.","play-a":"Front shadow ticks; side and overhead still off.","play-b":"Two of three tick: the overhead needs one more column.","win":"Three ticks: the board lights. Fewest cubes scores most.","loss":"Time out on Hard: shadows revealed, two crossed.","easy":"Easy: 3 × 3 base, up to 2 high, live shadows.","normal":"Normal: 4 × 4 base, up to 3 high, live shadows.","hard":"Hard: up to 4 high, shadows hidden until Check.","expert":"Expert: 5 × 5, 5 high, front and side only."}
// The Pattern frame (purple gradient to the foot, one big figure, board centred, dock). The board is a blue drafting sheet:
// three goal shadows (front, side, overhead) with your own shadow beside each, an isometric stack of lit cubes on an N × N
// base, and a strip that names the picked column with a minus button. A matched view carries a tick, a missed one a cross
// (never colour alone); on Hard and Expert the views stay unlit "?" until Check.
const LV = {
  easy: { n: 3, hm: 2, views: 3, live: true, seed: 5, fill: 0.55, lo: 4, hi: 6 },
  normal: { n: 4, hm: 3, views: 3, live: true, seed: 9, fill: 0.5, lo: 7, hi: 9 },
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
function deal(key) {
  if (DEAL[key]) return DEAL[key];
  const L = LV[key], T = genTarget(L);
  let best = null;
  for (let i = 0; i < 60; i++) { const M = minimise(T, L, rng(100 + i)); if (!best || cubesOf(M) < cubesOf(best)) best = M; }
  return (DEAL[key] = { L, T, best, par: cubesOf(best) });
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
// a status badge: tick (match), cross (no match), ring (not matched yet), ring with ? (hidden until Check)
function badge(g, cx, cy, kind) {
  const r = 9;
  if (kind === "tick") g.append(s("circle", { cx, cy, r, fill: "#16c35b" }), s("path", { d: `M${cx - 4.2} ${cy + 0.2}L${cx - 1.2} ${cy + 3.2}L${cx + 4.4} ${cy - 3.4}`, fill: "none", stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  else if (kind === "cross") g.append(s("circle", { cx, cy, r, fill: "#ff5a6e" }), s("path", { d: `M${cx - 3.4} ${cy - 3.4}L${cx + 3.4} ${cy + 3.4}M${cx + 3.4} ${cy - 3.4}L${cx - 3.4} ${cy + 3.4}`, stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round" }));
  else if (kind === "q") g.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.5)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.6 }), s("text", { x: cx, y: cy + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "?"));
  else g.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.4)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.6, "stroke-dasharray": "3 2.6" }));
}
// one silhouette panel in a sz × sz box. grid: rows of booleans; kind: goal | live | match | unlit | fail
function panel(g, x, y, sz, n, hm, view, grid, kind) {
  const cs = sz / n, over = view === "over", rows = over ? n : hm, yOff = over ? 0 : sz - hm * cs;
  const stroke = kind === "match" ? "#45e08e" : kind === "fail" ? "#ff8494" : kind === "goal" ? "rgb(255 255 255 / 0.55)" : "rgb(255 255 255 / 0.3)";
  g.append(s("rect", { x, y, width: sz, height: sz, rx: 7, fill: kind === "unlit" ? "#0a2252" : "#0d2b66", stroke, "stroke-width": kind === "match" || kind === "fail" ? 2 : 1.2, "stroke-dasharray": kind === "unlit" ? "4 3" : "" }));
  for (let i = 1; i < n; i++) g.append(s("path", { d: `M${x + i * cs} ${y + 1}V${y + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 }));
  for (let j = 0; j <= rows; j++) { const yy = y + yOff + j * cs; if (j > 0 && j < rows) g.append(s("path", { d: `M${x + 1} ${yy}H${x + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 })); }
  if (!over) g.append(s("path", { d: `M${x + 3} ${y + sz - 0.5}H${x + sz - 3}`, stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.4 }));
  if (kind === "unlit") { g.append(s("text", { x: x + sz / 2, y: y + sz / 2 + sz * 0.17, "text-anchor": "middle", "font-size": Math.round(sz * 0.5), "font-weight": 800, fill: "rgb(255 255 255 / 0.4)" }, "?")); return; }
  const col = kind === "goal" ? ICE.goal : kind === "match" ? ICE.ok : kind === "fail" ? ICE.bad : ICE.mine;
  grid.forEach((row, r) => row.forEach((on, c) => {
    if (!on) return;
    const cx = x + c * cs, cy = y + yOff + r * cs;
    g.append(s("rect", { x: cx + 0.8, y: cy + 0.8, width: cs - 1.6, height: cs - 1.6, rx: Math.min(3, cs * 0.14), fill: col }),
      s("rect", { x: cx + 1.6, y: cy + 1.2, width: cs - 3.2, height: Math.max(1.5, cs * 0.12), rx: 1, fill: "rgb(255 255 255 / 0.5)" }));
  }));
}

function board(L, st, w, hgt) {
  const bw = Math.round(w - 26), bh = Math.round(hgt - 8), n = L.n, hm = L.hm, nv = L.views;
  const svg = svgEl(bw, bh, "");
  svg.style.display = "block";
  svg.append(s("defs", {},
    s("radialGradient", { id: "paper", cx: "50%", cy: "38%", r: "85%" },
      s("stop", { offset: "0", "stop-color": "#2f6fcf" }), s("stop", { offset: "0.6", "stop-color": "#1f55ad" }), s("stop", { offset: "1", "stop-color": "#163c85" })),
    s("pattern", { id: "gS", width: 16, height: 16, patternUnits: "userSpaceOnUse" }, s("path", { d: "M16 0H0V16", fill: "none", stroke: "rgb(255 255 255 / 0.07)", "stroke-width": 1 })),
    s("pattern", { id: "gL", width: 80, height: 80, patternUnits: "userSpaceOnUse" }, s("path", { d: "M80 0H0V80", fill: "none", stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 })),
    s("linearGradient", { id: "cTop", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#ffffff" }), s("stop", { offset: "1", "stop-color": "#d3ecff" })),
    s("linearGradient", { id: "cLeft", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c6e4fb" }), s("stop", { offset: "1", "stop-color": "#8dbbe8" })),
    s("linearGradient", { id: "cRight", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#7eaee2" }), s("stop", { offset: "1", "stop-color": "#4f7fc4" })),
  ));
  svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "url(#paper)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#gS)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#gL)" }),
    s("rect", { x: 6.5, y: 6.5, width: bw - 13, height: bh - 13, rx: 9, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1 }),
    s("rect", { width: bw, height: bh, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.22)", "stroke-width": 1 }));

  const padX = 14, stripH = 44, stripY = bh - 12 - stripH;
  const iw = bw - 2 * padX;
  // layout: pick stacked panels (target over yours, big) or side-by-side pairs (small) by whichever leaves the cubes bigger
  const eFor = (viewsBottom) => Math.min(56, 0.93 * iw / (1.732 * n), (stripY - 8 - (viewsBottom + 10) - 18) / (n + hm + 0.22));
  const gut = 16, colWs = (iw - gut) / nv, colWp = iw / nv;
  const szStack = Math.max(40, Math.min(96, Math.floor(colWs - 8), Math.floor((0.36 * bh - 34) / 2)));
  const szSide = Math.min(64, Math.floor(colWp / 2) - 5);
  const bottomStack = 34 + szStack + 6 + szStack, bottomSide = 34 + szSide + 16;
  const stack = szStack >= 66 && eFor(bottomStack) >= 0.8 * eFor(bottomSide);
  const sz = stack ? szStack : szSide, viewsBottom = stack ? bottomStack : bottomSide;
  const sh = { front: shadow(st.M, n, hm, "front"), side: shadow(st.M, n, hm, "side"), over: shadow(st.M, n, hm, "over") };
  const gl = { front: shadow(st.T, n, hm, "front"), side: shadow(st.T, n, hm, "side"), over: shadow(st.T, n, hm, "over") };
  const m = matches(st.M, st.T, L);
  const gv = svg.appendChild(s("g", {}));
  for (let i = 0; i < nv; i++) {
    const v = VIEWS[i];
    const cx = stack ? padX + gut + colWs * (i + 0.5) : padX + colWp * (i + 0.5);
    const xg = stack ? cx - sz / 2 : cx - sz - 2.5, xm = stack ? cx - sz / 2 : cx + 2.5;
    const yg = 34, ym = stack ? 34 + sz + 6 : 34;
    const right = stack ? cx + sz / 2 : cx + 2.5 + sz;
    gv.append(s("text", { x: xg + 20, y: 24, "font-size": 12, "font-weight": 800, fill: "#fff", "letter-spacing": 0.2 }, VNAME[v]));
    let kind, bk;
    if (st.reveal || L.live) { const ok = m[i]; kind = ok ? "match" : st.reveal ? "fail" : "live"; bk = ok ? "tick" : st.reveal ? "cross" : "ring"; }
    else { kind = "unlit"; bk = "q"; }
    if (st.start && kind === "live") bk = "ring";
    badge(gv, xg + 9, 20, bk);
    panel(gv, xg, yg, sz, n, hm, v, gl[v], "goal");
    panel(gv, xm, ym, sz, n, hm, v, sh[v], kind);
    if (!stack) {
      gv.append(s("text", { x: xg + sz / 2, y: 34 + sz + 12, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "rgb(255 255 255 / 0.75)" }, "goal"),
        s("text", { x: xm + sz / 2, y: 34 + sz + 12, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "rgb(255 255 255 / 0.75)" }, "yours"));
    } else if (i === 0) {
      for (const [lab, yy] of [["GOAL", yg + sz / 2], ["YOURS", ym + sz / 2]])
        gv.append(s("text", { x: 0, y: 0, transform: `translate(${padX + 6} ${yy}) rotate(-90)`, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, "letter-spacing": 1.2, fill: "rgb(255 255 255 / 0.7)" }, lab));
    }
  }
  // the isometric stack
  const zTop = viewsBottom + 10, zh = stripY - 8 - zTop;
  const e = Math.max(14, eFor(viewsBottom));
  const dx = e * 0.866, dy = e * 0.5;
  const contentH = (n + hm + 0.22) * e + 18;
  const ox = bw / 2, oy = zTop + (zh - contentH) / 2 + hm * e;
  const P = (x, y, z) => [ox + (x - y) * dx, oy + (x + y) * dy - z * e];
  const pt = (a) => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const iso = svg.appendChild(s("g", {}));
  iso.append(s("text", { x: padX + 4, y: zTop + 12, "font-size": 11, "font-weight": 700, fill: "rgb(255 255 255 / 0.75)" }, `Base ${n} × ${n}`),
    s("text", { x: bw - padX - 4, y: zTop + 12, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "rgb(255 255 255 / 0.75)" }, `Up to ${hm} high`));
  // slab
  const t = 0.22 * e;
  const dn = (p) => [p[0], p[1] + t];
  iso.append(
    s("polygon", { points: pt([P(0, n, 0), P(n, n, 0), dn(P(n, n, 0)), dn(P(0, n, 0))]), fill: "#10316f", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1, "stroke-linejoin": "round" }),
    s("polygon", { points: pt([P(n, n, 0), P(n, 0, 0), dn(P(n, 0, 0)), dn(P(n, n, 0))]), fill: "#0b2757", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1, "stroke-linejoin": "round" }),
    s("polygon", { points: pt([P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0)]), fill: "rgb(160 205 255 / 0.2)", stroke: "rgb(255 255 255 / 0.8)", "stroke-width": 1.2, "stroke-linejoin": "round" }),
  );
  for (let i = 1; i < n; i++) iso.append(s("path", { d: `M${P(i, 0, 0).join(" ")}L${P(i, n, 0).join(" ")}M${P(0, i, 0).join(" ")}L${P(n, i, 0).join(" ")}`, stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1 }));
  // direction names along the front-facing edges (Front is seen from the right face, Side from the left)
  const lab = (a, b, txt, ang) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + t;
    return s("text", { x: 0, y: 0, transform: `translate(${mx + (ang < 0 ? 9 : -9)} ${my + 13}) rotate(${ang})`, "text-anchor": "middle", "font-size": 11, "font-weight": 800, "letter-spacing": 0.8, fill: "rgb(255 255 255 / 0.85)" }, txt);
  };
  iso.append(lab(P(n, 0, 0), P(n, n, 0), "FRONT", -30), lab(P(0, n, 0), P(n, n, 0), "SIDE", 30));
  const sel = st.sel;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (!st.M[x][y]) {
    const c = P(x + 0.5, y + 0.5, 0), a = Math.max(3, e * 0.14);
    iso.append(s("path", { d: `M${c[0] - a} ${c[1]}H${c[0] + a}M${c[0]} ${c[1] - a * 0.55}V${c[1] + a * 0.55}`, stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1.4, "stroke-linecap": "round" }));
  }
  if (sel) iso.append(s("polygon", { points: pt([P(sel[0], sel[1], 0), P(sel[0] + 1, sel[1], 0), P(sel[0] + 1, sel[1] + 1, 0), P(sel[0], sel[1] + 1, 0)]), fill: "rgb(34 228 255 / 0.28)", stroke: "#22e4ff", "stroke-width": 2, "stroke-linejoin": "round" }));
  const cubeAt = (x, y, z, ghost, isSel) => {
    const top = [P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)];
    const left = [P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)];
    const right = [P(x + 1, y + 1, z), P(x + 1, y, z), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1)];
    if (ghost) {
      for (const f of [top, left, right]) iso.append(s("polygon", { points: pt(f), fill: "rgb(34 228 255 / 0.12)", stroke: "#22e4ff", "stroke-width": 1.5, "stroke-dasharray": "4 3", "stroke-linejoin": "round" }));
      return;
    }
    const ed = { stroke: "#1b3f85", "stroke-opacity": 0.65, "stroke-width": 1, "stroke-linejoin": "round" };
    iso.append(s("polygon", { points: pt(left), fill: "url(#cLeft)", ...ed }), s("polygon", { points: pt(right), fill: "url(#cRight)", ...ed }), s("polygon", { points: pt(top), fill: "url(#cTop)", ...ed }),
      s("path", { d: `M${top[3].join(" ")}L${top[2].join(" ")}L${top[1].join(" ")}`, fill: "none", stroke: "#fff", "stroke-opacity": 0.9, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("path", { d: `M${left[1].join(" ")}V${left[2][1].toFixed(1)}`, fill: "none", stroke: "#fff", "stroke-opacity": 0.5, "stroke-width": 1, "stroke-linecap": "round" }));
    if (isSel) iso.append(s("polygon", { points: pt(top), fill: "none", stroke: "#22e4ff", "stroke-width": 2.4, "stroke-linejoin": "round" }));
  };
  for (let d = 0; d <= 2 * n - 2; d++) for (let x = 0; x < n; x++) {
    const y = d - x;
    if (y < 0 || y >= n) continue;
    const H = st.M[x][y], isSel = sel && sel[0] === x && sel[1] === y;
    for (let z = 0; z < H; z++) cubeAt(x, y, z, false, isSel && z === H - 1);
    if (isSel && H < hm && !st.finish) cubeAt(x, y, H, true);
  }
  // the strip: the picked column and the minus (a 44 px target), or the key once the round is over
  const sg = svg.appendChild(s("g", {}));
  sg.append(s("rect", { x: padX, y: stripY, width: iw, height: stripH, rx: 12, fill: "rgb(4 12 40 / 0.6)", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
  if (st.finish) {
    badge(sg, padX + 22, stripY + 22, "tick");
    sg.append(s("text", { x: padX + 38, y: stripY + 27, "font-size": 13, "font-weight": 700, fill: "#fff" }, "shadow matches"));
    badge(sg, padX + iw / 2 + 14, stripY + 22, "cross");
    sg.append(s("text", { x: padX + iw / 2 + 30, y: stripY + 27, "font-size": 13, "font-weight": 700, fill: "#fff" }, "shadow is off"));
  } else {
    const live = L.live;
    const has = sel && st.M[sel[0]][sel[1]] > 0;
    const l1 = sel ? `Column ${"ABCDE"[sel[1]]}${sel[0] + 1}: ${st.M[sel[0]][sel[1]]} ${st.M[sel[0]][sel[1]] === 1 ? "cube" : "cubes"}` : "Tap a column to add a cube";
    const l2 = live ? (sel ? "Tap again to add, minus to remove" : "Your shadows light up as you build") : "No live match: a wrong Check costs 5";
    sg.append(s("text", { x: padX + 12, y: stripY + 19, "font-size": 14, "font-weight": 800, fill: "#fff" }, l1), s("text", { x: padX + 12, y: stripY + 36, "font-size": 12, "font-weight": 600, fill: "rgb(255 255 255 / 0.78)" }, l2));
    const bx = bw - padX - 44;
    sg.append(s("rect", { x: bx, y: stripY, width: 44, height: 44, rx: 12, fill: "#26376b", stroke: has ? "rgb(255 255 255 / 0.7)" : "rgb(255 255 255 / 0.2)", "stroke-width": 1.4, opacity: has ? 1 : 0.5 }),
      s("rect", { x: bx + 13, y: stripY + 20.5, width: 18, height: 3.4, rx: 1.7, fill: "#fff", opacity: has ? 1 : 0.6 }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(svg);
  return wrap;
}

const GOAL = {
  easy: "Stack cubes to cast all three shadows",
  normal: "Stack cubes to cast all three shadows",
  hard: "Cast all three shadows, none lit live",
  expert: "Cast the front and side shadows",
};
page({
  kind: "puzzle",
  cat: "pattern",
  render(state) {
    const key = isLevel(state) ? state : state === "loss" ? "hard" : "normal";
    const D = deal(key), L = D.L;
    const nv = L.views, none = Array(nv).fill(false);
    const wantOnly = (...ix) => none.map((_, i) => ix.includes(i));
    let st = { T: D.T, M: zeros(L.n) }, timer = 0.9;
    if (state === "start") { st.start = true; timer = 1; }
    else if (state === "play-a") { st.M = variant(D, wantOnly(0), 3, 8, 3); st.sel = pickCol(st.M, 4); timer = 0.66; }
    else if (state === "play-b") { st.M = variant(D, wantOnly(0, 1), 5, 11, 5); st.sel = pickCol(st.M, 6); timer = 0.42; }
    else if (state === "win") { st.M = D.best; st.finish = "win"; st.reveal = true; timer = 0.5; }
    else if (state === "loss") { st.M = variant(D, wantOnly(0), 5, 10, 7); st.finish = "loss"; st.reveal = true; timer = 0.03; }
    else if (key === "easy") { st.M = variant(D, wantOnly(1), 2, 5, 8); st.sel = pickCol(st.M, 9); }
    else if (key === "normal") { st.M = variant(D, none, 2, 5, 10); st.sel = pickCol(st.M, 11); }
    else if (key === "hard") { st.M = variant(D, none, 4, 8, 12); st.sel = pickCol(st.M, 13); }
    else { st.M = variant(D, none, 6, 12, 14); st.sel = pickCol(st.M, 15); }
    const used = cubesOf(st.M), over = used - D.par;
    const p = {
      name: "Blueprint",
      sub: "Pattern, practice",
      goal: GOAL[key],
      level: key,
      timer,
      fig: { value: String(used), unit: "cubes", sub: [["Par", String(D.par)]], tone: st.finish === "win" ? "gold" : st.finish === "loss" ? "bad" : "" },
      finish: st.finish,
      board: (w, hgt) => board(L, st, w, hgt),
    };
    if (st.finish === "win") p.dock = () => result(true, "Shadows match", over <= 0 ? `${used} cubes, on par` : `${used} cubes, ${over} over par`, over <= 0 ? "+196" : "+190");
    else if (st.finish === "loss") p.dock = () => result(false, "Time's up", "two of three shadows are off", "+58");
    else p.dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.undo(), "Undo"), h("div", { class: "btn" }, ICON.reset(), "Reset"), h("div", { class: "btn gold" + (state === "start" ? " dim" : ""), style: { flex: "1.6 1 0" } }, "Check"))];
    return p;
  },
});
