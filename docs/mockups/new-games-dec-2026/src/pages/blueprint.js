// title: Blueprint (mockup)
// captions: {"start":"Normal: a blank base on the drafting table, three goal shadows, one lamp to spend; the ghost thumb shows a column tap (the whole column is the target).","play-a":"Just checked, with the lamp on Side: Side updates live, Front and Top show your last Check. The column readout floats above the column, clear of the thumb.","play-b":"Two cubes since the last Check: Front and Top go stale and Check glows, but the lit Side card still ticks live.","win":"All three tick on Check: the cubes turn to gold under a warm light. One spare cube, one over par.","loss":"Hard, time out: the cubes go to graphite under a red light; extra squares crossed, missing ones dashed.","reveal":"The answer on the one board: the par stack solid, your spare cube in amber glass.","easy":"Easy: 3 × 3 base, up to 2 high, live shadows, so no lamp.","normal":"Normal: 4 × 4, up to 3 high, shadows on Check only; the lamp still unspent.","hard":"Hard: 4 × 4, up to 4 high, stale after three moves; the lamp went on Front.","expert":"Expert: 5 × 5, up to 5 high, front and side only, no lamp: cubes about 41 px across at 375 × 667."}
// Round 3 (premium pass). The board is a Blender render of real cubes on a drafting-table plinth (src/3d/blueprint.py),
// with the shadow cards, labels and touch marks drawn over it in SVG. The render and the overlay share one camera: a true
// isometric orthographic camera where a cube edge is e px on screen. P(x, y, z) below is that projection; the page writes
// e, ox, oy into window.__spec3d and the .py places its camera from the same numbers, so a column's outline lands on its
// cube. In the app the 3D engine would draw the same models live with three.js (docs/three-engine.md).
// Rules as round 2: only Easy draws your shadows live; from Normal up they show your LAST Check, go stale after a move, and
// a failed Check costs 5. New layer: one lamp per puzzle (Normal and Hard): tap a card to light that view live for the rest
// of the puzzle. Expert has no lamp.
const LV = {
  easy: { n: 3, hm: 2, views: 3, live: true, seed: 5, fill: 0.55, lo: 4, hi: 6 },
  normal: { n: 4, hm: 3, views: 3, live: false, seed: 9, fill: 0.5, lo: 7, hi: 10 },
  hard: { n: 4, hm: 4, views: 3, live: false, seed: 14, fill: 0.5, lo: 9, hi: 12 },
  expert: { n: 5, hm: 5, views: 2, live: false, seed: 21, fill: 0.4, lo: 12, hi: 16 },
};
const VIEWS = ["front", "side", "over"];
const VNAME = { front: "Front", side: "Side", over: "Top" };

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
const ICE = { goal: "#f3f8ff", mine: "#8fd0ff", ok: "#45e08e", bad: "#ff8494", lamp: "#ffd27a" };
// the plinth under the cells, in cube units: the base plate (navy, engraved grid), the walnut block under it and its margin
const PLATE = 0.22, PLINTH = 0.42, MARGIN = 0.34, ISO = Math.sqrt(1.5); // ISO: Blender units → px is ISO × e
// a status badge: tick (match), cross (no match), ring (live, not matched yet), ? (not checked yet); faded when stale
function badge(g, cx, cy, kind, faded) {
  const r = 9, b = s("g", { opacity: faded ? 0.42 : 1 });
  if (kind === "tick") b.append(s("circle", { cx, cy, r, fill: "#16c35b" }), s("path", { d: `M${cx - 4.2} ${cy + 0.2}L${cx - 1.2} ${cy + 3.2}L${cx + 4.4} ${cy - 3.4}`, fill: "none", stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  else if (kind === "cross") b.append(s("circle", { cx, cy, r, fill: "#ff5a6e" }), s("path", { d: `M${cx - 3.4} ${cy - 3.4}L${cx + 3.4} ${cy + 3.4}M${cx + 3.4} ${cy - 3.4}L${cx - 3.4} ${cy + 3.4}`, stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round" }));
  else if (kind === "q") b.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.5)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.6 }), s("text", { x: cx, y: cy + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "?"));
  else b.append(s("circle", { cx, cy, r: r - 0.8, fill: "rgb(4 12 40 / 0.4)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.6, "stroke-dasharray": "3 2.6" }));
  g.append(b);
}
// the lamp: a small bulb. lit (warm, glowing), free (outline: still to spend) or spent (not drawn)
function lampIcon(g, cx, cy, lit) {
  if (lit) g.append(s("circle", { cx, cy: cy - 1, r: 11, fill: "url(#lampGlow)" }));
  g.append(s("path", { d: `M${cx - 4.6} ${cy - 1.5}a4.8 4.8 0 1 1 9.2 0c0 2-1.6 2.8-1.9 4.6h-5.4c-0.3-1.8-1.9-2.6-1.9-4.6Z`, fill: lit ? ICE.lamp : "none", stroke: lit ? "#fff3cf" : "rgb(255 255 255 / 0.75)", "stroke-width": 1.4, "stroke-linejoin": "round" }),
    s("path", { d: `M${cx - 2.4} ${cy + 5.3}h4.8`, stroke: lit ? "#fff3cf" : "rgb(255 255 255 / 0.75)", "stroke-width": 1.6, "stroke-linecap": "round" }));
}
// one silhouette panel in a sz × sz box. kind: goal | live | match | miss | stale | none | fail (fail also takes the goal grid
// and marks extra squares with a cross and missing ones with a dashed outline, so the difference is shape, not colour)
function panel(g, x, y, sz, n, hm, view, grid, kind, goal) {
  const cs = sz / n, over = view === "over", rows = over ? n : hm, ch = over ? cs : sz / hm;
  const stroke = kind === "match" ? "#45e08e" : kind === "fail" || kind === "miss" ? "#ff8494" : kind === "goal" ? "rgb(255 255 255 / 0.6)" : "rgb(255 255 255 / 0.32)";
  const pg = s("g", { opacity: kind === "stale" ? 0.5 : 1 });
  pg.append(s("rect", { x, y, width: sz, height: sz, rx: 6, fill: kind === "none" ? "#0a1f4a" : "#0c2760", stroke, "stroke-width": kind === "match" || kind === "fail" || kind === "miss" ? 2 : 1.2, "stroke-dasharray": kind === "none" || kind === "stale" ? "4 3" : "" }));
  if (kind === "none") { pg.append(s("text", { x: x + sz / 2, y: y + sz / 2 + sz * 0.15, "text-anchor": "middle", "font-size": Math.max(12, Math.round(sz * 0.42)), "font-weight": 800, fill: "rgb(255 255 255 / 0.4)" }, "?")); g.append(pg); return; }
  for (let i = 1; i < n; i++) pg.append(s("path", { d: `M${x + i * cs} ${y + 1}V${y + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 }));
  for (let j = 1; j < rows; j++) pg.append(s("path", { d: `M${x + 1} ${y + j * ch}H${x + sz - 1}`, stroke: "rgb(255 255 255 / 0.08)", "stroke-width": 1 }));
  if (!over) pg.append(s("path", { d: `M${x + 2} ${y + sz - 0.5}H${x + sz - 2}`, stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.4 }));
  const col = kind === "goal" ? ICE.goal : kind === "match" ? ICE.ok : ICE.mine;
  grid.forEach((row, r) => row.forEach((on, c) => {
    const cx = x + c * cs, cy = y + r * ch;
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

// the cubes the render draws for a board state: [x, y, z, look, lift] in cube units (x toward the front, y toward the side)
function cubesFor(st) {
  const out = [], n = st.M.length;
  const lit = st.mode === "win" && (st.glow ?? 1) >= 0.5;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const H = st.M[x][y];
    for (let z = 0; z < H; z++) {
      const top = z === H - 1;
      let look = lit ? "gold" : st.mode === "loss" ? "graphite" : "plain", lift = 0;
      if (st.spare && st.spare[0] === x && st.spare[1] === y && top) look = "amber";
      if (st.drop && st.drop.x === x && st.drop.y === y && top) lift = +((1 - ease(st.drop.k)) * 2.2).toFixed(3);
      out.push([x, y, z, look, lift]);
    }
  }
  return out;
}
const lightOf = (st) => (st.mode === "win" ? "win" : st.mode === "loss" ? "loss" : st.mode === "reveal" ? "reveal" : "play");
const key3d = (st) => JSON.stringify([cubesFor(st), lightOf(st), Math.round((st.glow ?? 1) * 4) / 4, st.lamp ?? null]);

// st: { T, M (the stack now), Mc (the stack at the last Check, or null), mode: live | fresh | stale | none | win | loss | reveal,
//       sel, drop: { x, y, k } (a cube falling in, 0..1), spare: [x, y], moves, glow (0..1), lamp (lit view or null),
//       lampFree (the lamp still to spend), thumb (draw the ghost thumb), file (the render to show) }
function board(L, st, w, hgt) {
  const bw = Math.floor(w - 16), bh = Math.floor(hgt - 8), n = L.n, hm = L.hm, nv = L.views;
  const fin = st.mode === "win" || st.mode === "loss" || st.mode === "reveal";
  const padX = 12, iw = bw - 2 * padX;
  // the cards: small, in one row, frosted panels over the drafting sheet
  const gapV = 8, cardW = (iw - gapV * (nv - 1)) / nv;
  const sz = Math.floor(Math.min((cardW - 16) / 2, 50));
  const cardH = 30 + sz + 8, cardY = 10;
  const lineY = cardY + cardH + 18;
  // the isometric build, as large as the room allows (room above for the column tag)
  const tagRoom = 24, zTop = lineY + 8, zh = bh - 8 - zTop;
  const ext = n + 2 * MARGIN, tall = ext + hm + PLATE + PLINTH;
  const e = Math.min(66, (0.97 * bw) / (1.732 * ext), (zh - tagRoom) / tall);
  const dx = e * 0.866, dy = e * 0.5;
  const ox = bw / 2, oy = zTop + tagRoom + (zh - tagRoom - tall * e) / 2 + (MARGIN + hm) * e;
  const P = (x, y, z) => [ox + (x - y) * dx, oy + (x + y) * dy - z * e];
  const pt = (a) => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");

  const spec = { game: "blueprint", file: st.file, bw, bh, e: +e.toFixed(4), ox: +ox.toFixed(3), oy: +oy.toFixed(3), n, hm, light: lightOf(st), glow: Math.round((st.glow ?? 1) * 4) / 4, lamp: st.lamp ?? null, cubes: cubesFor(st) };
  window.__spec3d = spec;

  const wrap = h("div", { class: "board bp3", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(h("img", { class: "art", src: st.file, alt: "", style: { position: "absolute", inset: "0", width: "100%", height: "100%", borderRadius: "14px", display: "block" } }));
  const svg = svgEl(bw, bh, "");
  Object.assign(svg.style, { position: "absolute", inset: "0", display: "block" });
  wrap.append(svg);
  svg.append(s("defs", {},
    s("radialGradient", { id: "lampGlow" }, s("stop", { offset: "0", "stop-color": "#ffd27a", "stop-opacity": 0.75 }), s("stop", { offset: "1", "stop-color": "#ffd27a", "stop-opacity": 0 })),
    s("linearGradient", { id: "cardG", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "rgb(14 30 74 / 0.86)" }), s("stop", { offset: "1", "stop-color": "rgb(6 14 40 / 0.9)" })),
    s("linearGradient", { id: "cardLit", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "rgb(92 66 18 / 0.92)" }), s("stop", { offset: "1", "stop-color": "rgb(30 22 10 / 0.92)" })),
  ));
  svg.append(s("radialGradient", { id: "vig", cx: "50%", cy: "62%", r: "72%" }, s("stop", { offset: "0.55", "stop-color": "#020616", "stop-opacity": 0 }), s("stop", { offset: "1", "stop-color": "#020616", "stop-opacity": 0.6 })),
    s("rect", { width: bw, height: bh, rx: 14, fill: "url(#vig)" }),
    s("rect", { x: 0.5, y: 0.5, width: bw - 1, height: bh - 1, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.16)", "stroke-width": 1 }));

  const showMine = st.mode === "live" ? st.M : st.mode === "none" ? null : fin ? st.M : st.Mc;
  const m = showMine ? matches(showMine, st.T, L) : null, mLive = matches(st.M, st.T, L);
  const gv = svg.appendChild(s("g", {}));
  for (let i = 0; i < nv; i++) {
    const v = VIEWS[i], cx0 = padX + i * (cardW + gapV), lit = st.lamp === v;
    gv.append(s("rect", { x: cx0, y: cardY, width: cardW, height: cardH, rx: 11, fill: lit ? "url(#cardLit)" : "url(#cardG)", stroke: lit ? "#ffd27a" : "rgb(255 255 255 / 0.2)", "stroke-width": lit ? 1.6 : 1 }),
      s("path", { d: `M${cx0 + 10} ${cardY + 1}H${cx0 + cardW - 10}`, stroke: "rgb(255 255 255 / 0.22)", "stroke-width": 1 }));
    let bk, kind, mine = showMine;
    if (lit && !fin) { mine = st.M; bk = mLive[i] ? "tick" : "ring"; kind = mLive[i] ? "match" : "live"; }
    else if (st.mode === "none") { bk = "q"; kind = "none"; }
    else if (st.mode === "live") { bk = m[i] ? "tick" : "ring"; kind = m[i] ? "match" : "live"; }
    else if (st.mode === "loss") { bk = m[i] ? "tick" : "cross"; kind = m[i] ? "match" : "fail"; }
    else { bk = m[i] ? "tick" : "cross"; kind = st.mode === "stale" ? "stale" : m[i] ? "match" : "miss"; }
    badge(gv, cx0 + 16, cardY + 15, bk, st.mode === "stale" && !lit);
    gv.append(s("text", { x: cx0 + 30, y: cardY + 20, "font-size": 12, "font-weight": 800, fill: lit ? "#fff3cf" : "#fff" }, VNAME[v]));
    if (lit || (st.lampFree && !fin)) lampIcon(gv, cx0 + cardW - 14, cardY + 14, lit);
    const px = cx0 + (cardW - (2 * sz + 6)) / 2, py = cardY + 30;
    panel(gv, px, py, sz, n, hm, v, shadow(st.T, n, hm, v), "goal");
    panel(gv, px + sz + 6, py, sz, n, hm, v, mine ? shadow(mine, n, hm, v) : null, kind, kind === "fail" ? shadow(st.T, n, hm, v) : null);
  }
  // the one line under the cards: whether your shadows are up to date (and which view the lamp keeps live)
  const LN = st.lamp ? VNAME[st.lamp] : "";
  const LINE = {
    live: ["Goal left, yours right: live as you build", "#ffffffd9"],
    none: [st.lamp ? `${LN} lit live · Check shows the others` : st.lampFree ? "Light one card live (once); Check shows the rest" : "Goal left, yours right: Check to see yours", "#ffffffd9"],
    fresh: [st.lamp ? `${LN} lit live · the others as at your last Check` : "Goal left, yours right: as at your last Check", "#ffffffd9"],
    stale: [`${st.moves || 1} ${st.moves === 1 ? "change" : "changes"} since your last Check${st.lamp ? ` · ${LN} still live` : ""}`, "#ffd27a"],
    win: ["All shadows match", "#9cf5c4"],
    loss: ["Crossed: extra squares · dashed: missing", "#ffb3bd"],
    reveal: ["Solid: the par stack · amber glass: your spare cube", "#ffe9a8"],
  }[st.mode];
  gv.append(s("rect", { x: padX + 18, y: lineY - 14, width: iw - 36, height: 20, rx: 10, fill: st.mode === "stale" ? "rgb(60 36 4 / 0.72)" : "rgb(4 12 36 / 0.62)", stroke: st.mode === "stale" ? "rgb(255 210 122 / 0.6)" : "rgb(255 255 255 / 0.12)", "stroke-width": 1 }),
    s("text", { x: bw / 2, y: lineY, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: LINE[1] }, LINE[0]));

  // over the render: the plinth labels, the empty-cell marks, the picked column and its tag, the spare's tag
  const iso = svg.appendChild(s("g", {}));
  const zMid = -PLATE - PLINTH / 2;
  const lab = (p, txt, ang) => s("text", { x: 0, y: 0, transform: `translate(${p[0].toFixed(1)} ${(p[1] + 4).toFixed(1)}) rotate(${ang})`, "text-anchor": "middle", "font-size": Math.max(10, Math.min(13, e * 0.3)), "font-weight": 800, "letter-spacing": 1.2, fill: "#f3d79a", opacity: 0.9 }, txt);
  iso.append(lab(P(n + MARGIN, n / 2, zMid), "FRONT", -30), lab(P(n / 2, n + MARGIN, zMid), "SIDE", 30));
  const sel = fin ? null : st.sel;
  if (!fin) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (!st.M[x][y]) {
    const c = P(x + 0.5, y + 0.5, 0), a = Math.max(3, e * 0.1);
    iso.append(s("path", { d: `M${c[0] - a} ${c[1]}H${c[0] + a}M${c[0]} ${c[1] - a * 0.55}V${c[1] + a * 0.55}`, stroke: "rgb(200 225 255 / 0.5)", "stroke-width": 1.4, "stroke-linecap": "round" }));
  }
  if (sel) {
    const H = st.M[sel[0]][sel[1]], [x, y] = sel;
    const face = (z) => [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)];
    if (H < hm) {
      const left = [P(x, y + 1, H), P(x + 1, y + 1, H), P(x + 1, y + 1, H + 1), P(x, y + 1, H + 1)];
      const right = [P(x + 1, y + 1, H), P(x + 1, y, H), P(x + 1, y, H + 1), P(x + 1, y + 1, H + 1)];
      for (const f of [left, right, face(H + 1)]) iso.append(s("polygon", { points: pt(f), fill: "rgb(34 228 255 / 0.1)", stroke: "#22e4ff", "stroke-width": 1.5, "stroke-dasharray": "4 3", "stroke-linejoin": "round" }));
    }
    iso.append(s("polygon", { points: pt(face(H)), fill: "rgb(34 228 255 / 0.18)", stroke: "#22e4ff", "stroke-width": 2.2, "stroke-linejoin": "round" }));
    // the readout floats above the column, clear of the thumb that tapped it
    const tp = P(x + 0.5, y + 0.5, Math.min(hm, H + 1)), txt = `${"ABCDE"[y]}${x + 1} · ${H} ${H === 1 ? "cube" : "cubes"}`;
    const tw = txt.length * 7 + 18, ty = Math.max(zTop + 2, tp[1] - e * 0.5 - 26), tx = clamp(tp[0], padX + tw / 2, bw - padX - tw / 2);
    iso.append(s("path", { d: `M${tp[0].toFixed(1)} ${(ty + 22).toFixed(1)}V${(tp[1] - e * 0.5 + 2).toFixed(1)}`, stroke: "#22e4ff", "stroke-width": 1.4, opacity: 0.8 }),
      s("rect", { x: tx - tw / 2, y: ty, width: tw, height: 22, rx: 11, fill: "rgb(4 16 40 / 0.88)", stroke: "#22e4ff", "stroke-width": 1.4 }),
      s("text", { x: tx, y: ty + 15.5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#e8fbff" }, txt));
  }
  if (st.spare) {
    const p = P(st.spare[0] + 0.5, st.spare[1] + 0.5, st.M[st.spare[0]][st.spare[1]] + 0.15);
    iso.append(s("rect", { x: p[0] - 28, y: p[1] - 34, width: 56, height: 22, rx: 11, fill: "#3a2a08", stroke: "#ffc861", "stroke-width": 1.3 }),
      s("text", { x: p[0], y: p[1] - 18.5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffe9a8" }, "spare"));
  }
  // the ghost thumb (start only): a 44 px touch ring on a column and the thumb coming up from the lower right
  if (st.thumb) {
    const c = P(n - 1 + 0.5, 1 + 0.5, 0), r = 22;
    const th = s("g", { transform: `translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(58)` });
    th.append(s("rect", { x: -16, y: -19, width: 150, height: 38, rx: 19, fill: "rgb(255 232 214 / 0.26)", stroke: "rgb(255 255 255 / 0.7)", "stroke-width": 1.4 }),
      s("rect", { x: -11, y: -12, width: 26, height: 24, rx: 10, fill: "rgb(255 255 255 / 0.22)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1 }));
    iso.append(th, s("circle", { cx: c[0], cy: c[1], r, fill: "none", stroke: "#fff", "stroke-width": 1.8, "stroke-dasharray": "5 4" }),
      s("rect", { x: c[0] - r - 76, y: c[1] - 11, width: 68, height: 22, rx: 11, fill: "rgb(4 16 40 / 0.85)", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1 }),
      s("text", { x: c[0] - r - 42, y: c[1] + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "44 px+"));
  }
  wrap.dataset.plaqueY = String(Math.round(bh - 36));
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
const MINUS = () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M4 10h12", stroke: "currentColor", "stroke-width": 2.6, "stroke-linecap": "round" }));
// the clip (Normal): three cubes go on, the lamp lights Side, Check, two more cubes (Front and Top stale, Side live), Check:
// all three tick and the stack turns to gold
const CLIP = { adds1: [0.3, 0.9, 1.5], lamp: 1.95, check1: 2.4, adds2: [3.6, 4.3], check2: 5.4, plaque: 6.6 };
function clipState(D, t) {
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
  const st = { T: D.T, M, sel, drop, Mc: null, lamp: t >= CLIP.lamp ? "side" : null, lampFree: t < CLIP.lamp };
  const at1 = copy(M0); CLIP.adds1.forEach((_, i) => at1[order[i][0]][order[i][1]]++);
  st.checks = t >= CLIP.check2 ? 2 : t >= CLIP.check1 ? 1 : 0;
  if (t >= CLIP.check2) { st.mode = "win"; st.glow = Math.round(ease((t - CLIP.check2) / 0.8) * 4) / 4; }
  else if (t >= CLIP.adds2[0]) { st.Mc = at1; st.mode = "stale"; st.moves = t >= CLIP.adds2[1] ? 2 : 1; st.checkGlow = t > CLIP.check2 - 0.6; }
  else if (t >= CLIP.check1) { st.Mc = at1; st.mode = "fresh"; }
  else { st.mode = "none"; st.checkGlow = t > CLIP.check1 - 0.5; }
  st.lampTap = t >= CLIP.lamp - 0.25 && t < CLIP.lamp + 0.3;
  if (t >= CLIP.plaque) st.plaqueOn = true;
  return st;
}
// the clip shows Blender frames; frames that would look the same share one file (the first frame index with that scene)
function clipFile(D, t) {
  const i0 = clamp(Math.round(t * 20), 0, 159), k = key3d(clipState(D, i0 / 20));
  for (let i = 0; i <= i0; i++) if (key3d(clipState(D, i / 20)) === k) return `.cache/3d/blueprint/clip/f${String(i).padStart(4, "0")}.jpg`;
}

page({
  kind: "puzzle",
  cat: "pattern",
  motif: BP_MOTIF,
  render(state, t) {
    const key = isLevel(state) ? state : state === "loss" ? "hard" : "normal";
    const D = deal(key), L = D.L;
    const nv = L.views, none = Array(nv).fill(false);
    const wantOnly = (...ix) => none.map((_, i) => ix.includes(i));
    const lampy = !L.live && L.views === 3;
    let st = { T: D.T, M: zeros(L.n), Mc: null, mode: "none", lampFree: lampy }, timer = 0.9, secs, checks = 0, checkGlow = false;
    if (state === "start") { timer = 1; st.thumb = true; }
    else if (state === "play-a") { st.M = variant(D, wantOnly(0), 3, 8, 3); st.Mc = st.M; st.mode = "fresh"; st.sel = pickCol(st.M, 4); st.lamp = "side"; st.lampFree = false; timer = 0.66; checks = 1; }
    else if (state === "play-b") { const P2 = stalePair(D, wantOnly(0), 6, 11, 5, 2); Object.assign(st, P2, { mode: "stale", sel: pickCol(P2.M, 6), lamp: "side", lampFree: false }); timer = 0.42; checks = 2; checkGlow = true; }
    else if (state === "win" || state === "reveal") { const W = winBuild(D); st.M = W.M; st.mode = state === "win" ? "win" : "reveal"; st.glow = 1; st.lamp = "side"; st.lampFree = false; if (state === "reveal") st.spare = W.spare; timer = 0.5; checks = 3; }
    else if (state === "loss") { st.M = variant(D, wantOnly(0), 5, 10, 7); st.mode = "loss"; st.lamp = "front"; st.lampFree = false; timer = 0.03; secs = 3; checks = 3; }
    else if (key === "easy") { st.M = variant(D, wantOnly(1), 2, 5, 8); st.mode = "live"; st.sel = pickCol(st.M, 9); }
    else if (state === "normal") { st.M = variant(D, none, 2, 5, 10); st.mode = "none"; st.sel = pickCol(st.M, 11); }
    else if (key === "hard") { const P2 = stalePair(D, none, 6, 10, 12, 3); Object.assign(st, P2, { mode: "stale", sel: pickCol(P2.M, 13), lamp: "front", lampFree: false }); checks = 1; checkGlow = true; }
    else if (key === "expert") { st.M = variant(D, wantOnly(0), 8, 13, 14); st.Mc = st.M; st.mode = "fresh"; st.sel = pickCol(st.M, 15); checks = 2; }
    else if (state === "clip") {
      st = clipState(D, t);
      checks = st.checks; checkGlow = !!st.checkGlow;
      timer = 0.7 - t * 0.012;
    }
    const used = cubesOf(st.M), over = used - D.par;
    // the render to show: one still per state and size, or the clip frame for this moment
    const stillFor = (w, hgt) => `assets/3d/blueprint/${state}-${Math.floor(w - 16)}x${Math.floor(hgt - 8)}.webp`;
    const drawBoard = (w, hgt) => { st.file = state === "clip" ? clipFile(D, t) : stillFor(w, hgt); return board(L, st, w, hgt); };
    if (state === "reveal") {
      return {
        name: "Blueprint",
        reveal: {
          score: 190, title: "Matched", sub: "1 cube over par", mode: "Practice · Normal",
          left: `${checks} Checks · 1 missed · lamp on Side`, right: `${used} cubes · par ${D.par}`,
          board: (w, hgt) => drawBoard(w, hgt),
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
      finish: st.mode === "win" && (state !== "clip" || st.glow >= 0.5) ? "win" : st.mode === "loss" ? "loss" : null,
      board: (w, hgt) => drawBoard(w, hgt),
      after: (stage) => {
        const b = stage.querySelector(".board"), pl = stage.querySelector(".finplaque");
        if (b && pl) pl.style.top = (b.offsetTop + parseFloat(b.dataset.plaqueY)) + "px";
        if (st.lampTap) {
          // the clip's lamp tap: a touch ring on the Side card
          const ring = h("div", { style: { position: "absolute", left: (b.offsetLeft + 12 + (b.offsetWidth - 24 - 16) / 3 * 1.5 + 8) + "px", top: (b.offsetTop + 50) + "px", width: "44px", height: "44px", marginLeft: "-22px", marginTop: "-22px", borderRadius: "50%", border: "2px solid #fff", background: "rgb(255 210 122 / 0.25)", boxShadow: "0 0 16px rgb(255 210 122 / 0.8)" } });
          stage.append(ring);
        }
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
      const canRemove = st.sel && st.M[st.sel[0]][st.sel[1]] > 0;
      p.dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.undo(), "Undo"), h("div", { class: "btn" + (canRemove ? "" : " dim") }, MINUS(), "Remove"), h("div", { class: "btn gold" + (used === 0 ? " dim" : ""), style: { flex: "1.3 1 0", ...glow } }, "Check"))];
    }
    return p;
  },
});
