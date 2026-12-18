// title: The Haul (mockup)
// captions: {"start": "Haul 1 of 5: nine lit bars on the shelves, an empty cart, target 34.", "play-a": "Haul 2: 4 and 12 in the cart, the 8 lifting off its shelf; 16 of 24.", "play-b": "Haul 4, eight seconds left: 9 + 5 in the cart, 10 to go.", "win": "Haul 5 exact at 31 (15 + 16): the vault door swings shut on the cart.", "loss": "9 + 5 + 14 = 28 against 24, the second spill: the cart tips, bars tumble, the alarm goes red.", "reveal": "Reveal: your bars ringed, the fewest-bar haul starred, time per haul above.", "clip": "Scan, lift 21, 10 and 3, the total climbs to exactly 34, the door shuts, the next haul opens.", "easy": "Easy: six bars from 1 to 12, two or three make the target.", "normal": "Normal: nine bars from 3 to 24, three or four make the target.", "hard": "Hard: twelve bars up to 45 with near-twins (24 and 25, 36 and 37) as decoys.", "expert": "Expert: fifteen bars up to 64, and the cart holds only four."}
// The Number frame (green gradient to the foot, one big figure, board centred, dock). The board is a dark steel vault:
// gold bars on lit shelves, a cart on rails at the foot with a gauge beside it, a heavy door hinged at the right. Tap a bar
// to lift it into the cart, tap it in the cart to put it back. Hit the target exactly and the haul banks itself: the door
// swings shut on the cart. Go over and the cart tips: that haul is lost, and a second spill ends the round.
//
// The deal (what the server would do from the room seed): the bars are dealt, then a hidden handful of them is chosen and
// summed to make the target, so every target is reachable by construction. A subset-sum count over the bars on show then
// proves how many exact hauls there are and how few bars the shortest needs; deals with too many ways (too easy) or a
// one-bar answer are dealt again.
const LV = {
  easy: { n: 6, lo: 1, hi: 12, k: [2, 3], maxWays: 3, cols: 3, twins: 0, cap: 0, seed: 101 },
  normal: { n: 9, lo: 3, hi: 24, k: [3, 4], maxWays: 3, cols: 3, twins: 0, cap: 0, seed: 202 },
  hard: { n: 12, lo: 6, hi: 45, k: [3, 4], maxWays: 2, cols: 4, twins: 3, cap: 0, seed: 303 },
  expert: { n: 15, lo: 11, hi: 64, k: [3, 4], maxWays: 2, cols: 5, twins: 2, cap: 4, seed: 404 },
};
const HAULS = 5;

// subset-sum count: ways[c][v] = how many sets of c bars add to v (each bar used at most once)
function countWays(bars, target, cap) {
  const n = bars.length, C = cap || n;
  const W = Array.from({ length: C + 1 }, () => new Array(target + 1).fill(0));
  W[0][0] = 1;
  for (const b of bars) for (let c = C; c >= 1; c--) for (let v = target; v >= b; v--) W[c][v] += W[c - 1][v - b];
  let ways = 0, fewest = 0;
  for (let c = 1; c <= C; c++) { ways += W[c][target]; if (!fewest && W[c][target]) fewest = c; }
  return { ways, fewest };
}
// one shortest exact haul (lowest indices first), by checking every subset
function shortest(bars, target, cap) {
  const n = bars.length;
  let best = null;
  for (let m = 1; m < 1 << n; m++) {
    let sum = 0, c = 0;
    for (let i = 0; i < n; i++) if (m & (1 << i)) { sum += bars[i]; c++; }
    if (sum !== target || (cap && c > cap)) continue;
    if (!best || c < best.length) { best = []; for (let i = 0; i < n; i++) if (m & (1 << i)) best.push(i); }
  }
  return best;
}
const DEALS = {};
function dealHaul(key, h) {
  const id = key + h;
  if (DEALS[id]) return DEALS[id];
  const L = LV[key];
  for (let s = 0; ; s++) {
    const r = rng(L.seed * 100000 + h * 5000 + s);
    const pick = (a, b) => a + Math.floor(r() * (b - a + 1));
    const bars = [];
    // near-twins first (Hard, Expert): a bar and its neighbour, the decoys that punish a glance
    for (let t = 0; t < L.twins; t++) { let v; do v = pick(L.lo, L.hi - 1); while (bars.includes(v) || bars.includes(v + 1)); bars.push(v, v + 1); }
    while (bars.length < L.n) { const v = pick(L.lo, L.hi); if (!bars.includes(v)) bars.push(v); }
    for (let i = bars.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bars[i], bars[j]] = [bars[j], bars[i]]; }
    // the hidden handful: its sum is the target
    const k = pick(L.k[0], L.k[1]);
    const idx = [];
    while (idx.length < k) { const i = Math.floor(r() * L.n); if (!idx.includes(i)) idx.push(i); }
    idx.sort((a, b) => a - b);
    const target = idx.reduce((a, i) => a + bars[i], 0);
    const { ways, fewest } = countWays(bars, target, L.cap);
    if (fewest < 2 || ways > L.maxWays) continue;
    const best = shortest(bars, target, L.cap);
    if (best.length !== fewest) throw new Error("shortest and count disagree");
    return (DEALS[id] = { key, h, bars, target, hidden: idx, ways, fewest, best, tries: s + 1 });
  }
}
// a player's haul for the pictures: an exact set that is not always the shortest (the reveal shows the difference)
function anyExact(D, preferLonger) {
  const n = D.bars.length, cap = LV[D.key].cap;
  let found = null;
  for (let m = 1; m < 1 << n; m++) {
    let sum = 0, c = 0;
    for (let i = 0; i < n; i++) if (m & (1 << i)) { sum += D.bars[i]; c++; }
    if (sum !== D.target || (cap && c > cap)) continue;
    const set = []; for (let i = 0; i < n; i++) if (m & (1 << i)) set.push(i);
    if (!found || (preferLonger ? set.length > found.length : set.length < found.length)) found = set;
  }
  return found;
}
const sumOf = (D, set) => set.reduce((a, i) => a + D.bars[i], 0);
// a partial pick: the first bars of an exact set, so the picture shows a haul that can still be finished
const partial = (D, n) => D.hidden.slice(0, n);
// a bar that pushes the cart over: the smallest one left that is bigger than what is to go
function overBar(D, set) {
  const left = D.target - sumOf(D, set);
  let pick = -1;
  D.bars.forEach((v, i) => { if (!set.includes(i) && v > left && (pick < 0 || v < D.bars[pick])) pick = i; });
  return pick;
}

/* ───────── drawing ───────── */
const GOLD = { hi: "#fff3c4", mid: "#e9c66f", lo: "#a8843e", ink: "#4a3410" };
function defs(svg) {
  svg.append(s("defs", {},
    s("linearGradient", { id: "hFront", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#f6d98a" }), s("stop", { offset: "0.55", "stop-color": "#e2b85a" }), s("stop", { offset: "1", "stop-color": "#a8792e" })),
    s("linearGradient", { id: "hTop", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fffbe6" }), s("stop", { offset: "1", "stop-color": "#f2d482" })),
    s("radialGradient", { id: "hRoom", cx: "50%", cy: "28%", r: "85%" }, s("stop", { offset: "0", "stop-color": "#263042" }), s("stop", { offset: "0.6", "stop-color": "#141a26" }), s("stop", { offset: "1", "stop-color": "#080b11" })),
    s("radialGradient", { id: "hLamp", cx: "50%", cy: "0%", r: "100%" }, s("stop", { offset: "0", "stop-color": "rgb(255 214 140 / 0.42)" }), s("stop", { offset: "1", "stop-color": "rgb(255 214 140 / 0)" })),
    s("linearGradient", { id: "hSteel", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#7d889c" }), s("stop", { offset: "0.5", "stop-color": "#4a5366" }), s("stop", { offset: "1", "stop-color": "#2a3040" })),
    s("radialGradient", { id: "hDoor", cx: "40%", cy: "35%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#8a95aa" }), s("stop", { offset: "0.55", "stop-color": "#545e73" }), s("stop", { offset: "1", "stop-color": "#2b3242" })),
    s("radialGradient", { id: "hGlow", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: "0", "stop-color": "rgb(255 220 130 / 0.55)" }), s("stop", { offset: "1", "stop-color": "rgb(255 220 130 / 0)" })),
  ));
}
// one gold bar: a lit ingot with its number stamped on the front. mode: shelf | best | yours | both | dim
function ingot(g, x, y, w, hh, val, o = {}) {
  const grp = s("g", o.rot ? { transform: `rotate(${o.rot} ${x + w / 2} ${y + hh / 2})` } : {});
  const t = hh * 0.3;
  if (o.glow) grp.append(s("ellipse", { cx: x + w / 2, cy: y + hh / 2, rx: w * 0.75, ry: hh * 1.1, fill: "url(#hGlow)" }));
  grp.append(
    s("rect", { x: x + 2, y: y + hh - 1, width: w - 4, height: 4, rx: 2, fill: "rgb(0 0 0 / 0.45)" }),
    s("polygon", { points: `${x + w * 0.12},${y} ${x + w * 0.88},${y} ${x + w * 0.96},${y + t} ${x + w * 0.04},${y + t}`, fill: "url(#hTop)", stroke: "#a8792e", "stroke-width": 0.8, "stroke-linejoin": "round" }),
    s("polygon", { points: `${x + w * 0.04},${y + t} ${x + w * 0.96},${y + t} ${x + w},${y + hh} ${x},${y + hh}`, fill: o.red ? "#d9604f" : "url(#hFront)", stroke: o.red ? "#8a2a22" : "#8a6224", "stroke-width": 0.9, "stroke-linejoin": "round" }),
    s("path", { d: `M${x + w * 0.1} ${y + t + 1.6}H${x + w * 0.9}`, stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.1, "stroke-linecap": "round" }),
    s("text", { x: x + w / 2, y: y + t + (hh - t) * 0.5 + Math.max(10, Math.min(20, (hh - t) * 0.72)) * 0.36, "text-anchor": "middle", "font-size": Math.max(10, Math.min(20, (hh - t) * 0.72)), "font-weight": 900, "font-stretch": "110%", fill: o.red ? "#fff" : GOLD.ink }, String(val)),
  );
  if (o.dim) grp.append(s("polygon", { points: `${x + w * 0.12},${y} ${x + w * 0.88},${y} ${x + w},${y + hh} ${x},${y + hh}`, fill: "rgb(8 11 17 / 0.55)" }));
  g.append(grp);
  return grp;
}
// the empty place a lifted bar leaves on its shelf
function slot(g, x, y, w, hh) {
  g.append(s("polygon", { points: `${x + w * 0.12},${y} ${x + w * 0.88},${y} ${x + w},${y + hh} ${x},${y + hh}`, fill: "rgb(255 255 255 / 0.03)", stroke: "rgb(255 220 150 / 0.35)", "stroke-width": 1.2, "stroke-dasharray": "4 3", "stroke-linejoin": "round" }));
}
// a star (shortest haul) and a ring (your haul) for the reveal
function star(cx, cy, r, fill) {
  let d = "";
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); }
  return s("path", { d: d + "Z", fill, stroke: "#4a3410", "stroke-width": 1, "stroke-linejoin": "round" });
}

// geometry shared by the play board and the reveal board
function layout(L, bw, bh, cartH, topH) {
  const pad = 12, doorM = 18;
  const cols = L.cols, rows = Math.ceil(L.n / cols);
  const shelfTop = topH, shelfBot = bh - cartH;
  const slotW = (bw - 2 * pad - doorM) / cols, rowH = (shelfBot - shelfTop) / rows;
  const barW = Math.min(slotW * 0.8, 92), barH = Math.min(rowH * 0.58, barW * 0.56, 46);
  const pos = [];
  for (let i = 0; i < L.n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    pos.push([pad + c * slotW + (slotW - barW) / 2, shelfTop + r * rowH + rowH - 12 - barH]);
  }
  return { pad, doorM, cols, rows, shelfTop, shelfBot, slotW, rowH, barW, barH, pos };
}
function room(svg, bw, bh, G, alarm) {
  svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "url(#hRoom)" }));
  // riveted steel walls
  for (let x = 14; x < bw - 8; x += 26) svg.append(s("circle", { cx: x, cy: 7, r: 1.6, fill: "rgb(255 255 255 / 0.16)" }), s("circle", { cx: x, cy: bh - 7, r: 1.6, fill: "rgb(255 255 255 / 0.12)" }));
  // the lamps over each shelf row
  for (let r = 0; r < G.rows; r++) {
    const y = G.shelfTop + r * G.rowH;
    svg.append(s("rect", { x: G.pad, y: y + 2, width: bw - 2 * G.pad - G.doorM, height: G.rowH - 6, fill: "url(#hLamp)" }));
    svg.append(s("rect", { x: bw / 2 - 18, y: y + 1, width: 36, height: 3, rx: 1.5, fill: alarm === "loss" ? "#ff6b6b" : "#ffe3a3", opacity: 0.85 }));
  }
  // shelves: steel beams
  for (let r = 0; r < G.rows; r++) {
    const y = G.shelfTop + (r + 1) * G.rowH - 12;
    svg.append(s("rect", { x: G.pad - 4, y, width: bw - 2 * G.pad - G.doorM + 8, height: 7, rx: 2, fill: "url(#hSteel)" }),
      s("rect", { x: G.pad - 4, y: y + 7, width: bw - 2 * G.pad - G.doorM + 8, height: 3, fill: "rgb(0 0 0 / 0.4)" }));
  }
}
// the door, hinged at the right of the shelves. p = 0 edge-on (open), 1 shut
function door(svg, bw, G, p, lamp) {
  const hx = bw - G.pad + 4, y0 = G.shelfTop - 6, y1 = G.shelfBot - 2, W = hx - G.pad + 6, H = y1 - y0;
  const pp = Math.max(0.05, p);
  const g = s("g", { transform: `translate(${hx} ${y0}) scale(${pp.toFixed(3)} 1)` });
  g.append(s("rect", { x: -W, y: 0, width: W, height: H, rx: 12, fill: "url(#hDoor)", stroke: "#1a1f2a", "stroke-width": 2 / pp }),
    s("rect", { x: -W + 10, y: 10, width: W - 20, height: H - 20, rx: 9, fill: "none", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 2 / pp }));
  const cx = -W / 2, cy = H / 2, R = Math.min(W, H) * 0.26;
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.append(s("circle", { cx: cx + Math.cos(a) * R * 1.45, cy: cy + Math.sin(a) * R * 1.45, r: 4, fill: "#9aa6bb", stroke: "#2b3242", "stroke-width": 1 })); }
  g.append(s("circle", { cx, cy, r: R, fill: "none", stroke: "#c9d2e2", "stroke-width": 6 }));
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + 0.3; g.append(s("path", { d: `M${cx - Math.cos(a) * R} ${cy - Math.sin(a) * R}L${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R}`, stroke: "#c9d2e2", "stroke-width": 5, "stroke-linecap": "round" })); }
  g.append(s("circle", { cx, cy, r: R * 0.28, fill: "#e2c07a", stroke: "#6b5323", "stroke-width": 2 }));
  // hinges
  for (const yy of [H * 0.18, H * 0.82]) g.append(s("rect", { x: -6, y: yy - 12, width: 10, height: 24, rx: 3, fill: "#3a4252" }));
  svg.append(g);
  if (lamp) svg.append(s("circle", { cx: hx - W * pp / 2, cy: y0 - 1, r: 5, fill: lamp, stroke: "#0b0f17", "stroke-width": 1.5 }), s("circle", { cx: hx - W * pp / 2, cy: y0 - 1, r: 14, fill: lamp, opacity: 0.25 }));
}
// the cart on its rails, the picked bars stacked in it, and the gauge
function cart(svg, bw, bh, G, D, st) {
  const cartH = bh - G.shelfBot;
  const railY = bh - 18;
  svg.append(s("rect", { x: 8, y: railY, width: bw - 16, height: 4, rx: 2, fill: "#5b6478" }), s("rect", { x: 8, y: railY + 4, width: bw - 16, height: 2, fill: "rgb(0 0 0 / 0.4)" }));
  for (let x = 16; x < bw - 12; x += 22) svg.append(s("rect", { x, y: railY + 6, width: 12, height: 5, rx: 1, fill: "#2a2f3a" }));
  const gaugeW = 58;
  const cw = Math.min(bw - 2 * G.pad - gaugeW - 16, 236), ch = Math.min(cartH - 42, 92);
  const cx0 = G.pad + 4 + (st.cartX || 0), cy0 = railY - 12 - ch;
  const tip = st.tip || 0;
  const g = s("g", { transform: tip ? `rotate(${tip} ${cx0 + cw - 30} ${railY - 4})` : "" });
  // the tub's back wall, then the picked bars stacked in rows of up to four, then the front lip over their feet
  g.append(s("path", { d: `M${cx0} ${cy0 + 6}L${cx0 + cw} ${cy0 + 6}L${cx0 + cw - 12} ${cy0 + ch}L${cx0 + 12} ${cy0 + ch}Z`, fill: "rgb(20 24 34 / 0.85)", stroke: "#8b95aa", "stroke-width": 2.5, "stroke-linejoin": "round" }));
  const sw = (cw - 28) / 4, sh = Math.min(sw * 0.56, (ch - 30) / 2);
  const picks = st.picks || [];
  picks.forEach((i, k) => {
    if (st.lift && st.lift.i === i) return;
    if (st.tumble) return;
    const row = Math.floor(k / 4), col = k % 4;
    ingot(g, cx0 + 14 + col * sw + 1, cy0 + ch - 12 - (row + 1) * sh - row * 2, sw - 2, sh, D.bars[i], { red: st.over && k === picks.length - 1, glow: st.finish === "win" || st.exact });
  });
  g.append(s("path", { d: `M${cx0 + 10.5} ${cy0 + ch - 14}L${cx0 + cw - 10.5} ${cy0 + ch - 14}L${cx0 + cw - 12} ${cy0 + ch}L${cx0 + 12} ${cy0 + ch}Z`, fill: "url(#hSteel)", stroke: "#2a3040", "stroke-width": 1.5, "stroke-linejoin": "round" }),
    s("rect", { x: cx0 - 4, y: cy0 + 2, width: cw + 8, height: 7, rx: 3, fill: "#9aa6bb", stroke: "#2a3040", "stroke-width": 1 }));
  for (const wx of [cx0 + 30, cx0 + cw - 30]) g.append(s("circle", { cx: wx, cy: railY - 4, r: 9, fill: "#2a3040", stroke: "#9aa6bb", "stroke-width": 2.5 }), s("circle", { cx: wx, cy: railY - 4, r: 2.5, fill: "#9aa6bb" }));
  svg.append(g);
  return { cx0, cy0, cw, ch, sw, sh, gaugeW, railY };
}
function gauge(svg, bw, G, D, st, gaugeW, railY) {
  const picks = st.picks || [];
  // the gauge: total against target, the target notch, red past it
  const gx = bw - G.pad - gaugeW, gy = G.shelfBot + 10, gh = railY - 10 - gy;
  const total = st.total ?? sumOf(D, picks), T = D.target, top = Math.max(T * 1.25, total);
  const fy = (v) => gy + gh - (gh - 4) * Math.min(1, v / top);
  svg.append(s("rect", { x: gx, y: gy, width: 24, height: gh, rx: 7, fill: "#0b0f17", stroke: "#5b6478", "stroke-width": 1.5 }));
  const col = total > T ? "#ff5a6e" : total === T ? "#3ddc84" : "#e9c66f";
  if (total > 0) svg.append(s("rect", { x: gx + 4, y: fy(total), width: 16, height: gy + gh - 3 - fy(total), rx: 4, fill: col }));
  svg.append(s("path", { d: `M${gx - 4} ${fy(T)}H${gx + 28}`, stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round" }),
    s("text", { x: gx + 31, y: fy(T) + 4.5, "font-size": 13, "font-weight": 900, fill: "#fff" }, String(T)),
    s("text", { x: gx + 31, y: gy + gh - 2, "font-size": 11, "font-weight": 700, fill: "rgb(255 255 255 / 0.6)" }, "0"));
}
// the haul pips at the top: gold = banked exact, red = spilled, the live one ringed
function pips(svg, bw, st) {
  const w = 172, x0 = (bw - w) / 2, y = 8;
  svg.append(s("rect", { x: x0, y, width: w, height: 24, rx: 12, fill: "rgb(4 6 12 / 0.6)", stroke: "rgb(255 255 255 / 0.14)", "stroke-width": 1 }),
    s("text", { x: x0 + 12, y: y + 16.5, "font-size": 12, "font-weight": 800, fill: "#eef2ff", "letter-spacing": 0.4 }, `HAUL ${st.h + 1} OF ${HAULS}`));
  for (let i = 0; i < HAULS; i++) {
    const cx = x0 + 110 + i * 12, cy = y + 12, res = (st.results || [])[i];
    if (res === "ok") svg.append(s("rect", { x: cx - 4.5, y: cy - 3.5, width: 9, height: 7, rx: 1.5, fill: "#e9c66f" }));
    else if (res === "spill") svg.append(s("path", { d: `M${cx - 3.5} ${cy - 3.5}L${cx + 3.5} ${cy + 3.5}M${cx + 3.5} ${cy - 3.5}L${cx - 3.5} ${cy + 3.5}`, stroke: "#ff5a6e", "stroke-width": 2.2, "stroke-linecap": "round" }));
    else svg.append(s("circle", { cx, cy, r: 3.6, fill: "none", stroke: i === st.h ? "#fff" : "rgb(255 255 255 / 0.35)", "stroke-width": 1.5 }));
  }
}

function board(L, D, st, w, hgt) {
  const bw = Math.round(w - 20), bh = Math.round(hgt - 8);
  const svg = svgEl(bw, bh, "");
  svg.style.display = "block";
  defs(svg);
  const cartH = Math.max(118, Math.min(160, bh * 0.32));
  const G = layout(L, bw, bh, cartH, 42);
  room(svg, bw, bh, G, st.finish);
  // the scan light (the clip's first second): a warm sweep over the shelves
  if (st.scan != null) svg.append(s("ellipse", { cx: G.pad + st.scan * (bw - 2 * G.pad), cy: (G.shelfTop + G.shelfBot) / 2, rx: 46, ry: (G.shelfBot - G.shelfTop) / 1.6, fill: "url(#hGlow)" }));
  const picks = st.picks || [];
  const shown = st.nextBars || D.bars;
  shown.forEach((v, i) => {
    const [x, y] = G.pos[i];
    if (!st.nextBars && (picks.includes(i) || (st.lift && st.lift.i === i))) { slot(svg, x, y, G.barW, G.barH); return; }
    if (st.tumble && st.tumble.includes(i)) { slot(svg, x, y, G.barW, G.barH); return; }
    ingot(svg, x, y, G.barW, G.barH, v, { glow: st.hover === i });
  });
  const C = cart(svg, bw, bh, G, D, st);
  // a bar in flight from its shelf to the cart
  if (st.lift) {
    const [sx, sy] = G.pos[st.lift.i], k = picks.indexOf(st.lift.i) >= 0 ? picks.indexOf(st.lift.i) : picks.length;
    const tx = C.cx0 + 14 + (k % 4) * C.sw + 1, ty = C.cy0 + C.ch - 12 - (Math.floor(k / 4) + 1) * C.sh;
    const p = ease(st.lift.p), x = lerp(sx, tx, p), y = lerp(sy, ty, p) - Math.sin(p * Math.PI) * 40;
    const sc = lerp(1, (C.sw - 2) / G.barW, p);
    svg.append(s("path", { d: `M${sx + G.barW / 2} ${sy + G.barH / 2}Q${(sx + tx) / 2 + G.barW / 2} ${Math.min(sy, ty) - 50} ${x + G.barW * sc / 2} ${y + G.barH * sc / 2}`, fill: "none", stroke: "rgb(255 220 140 / 0.45)", "stroke-width": 2, "stroke-dasharray": "3 4" }));
    ingot(svg, x, y, G.barW * sc, G.barH * sc, D.bars[st.lift.i], { glow: true, rot: Math.sin(p * Math.PI) * -8 });
  }
  // the spill: bars tumbling off the tipped cart onto the floor
  if (st.tumble) {
    const spots = [[0.78, -0.95, 38], [1.0, -0.55, -24], [1.02, 0.42, 72], [0.6, -1.2, -8], [0.9, -1.3, 14]];
    picks.forEach((i, k) => {
      const [fx, fy, rot] = spots[k % spots.length];
      ingot(svg, C.cx0 + C.cw * fx, C.cy0 + C.ch * fy, C.sw - 2, C.sh, D.bars[i], { rot, red: k === picks.length - 1 });
    });
    for (let i = 0; i < 5; i++) svg.append(s("path", { d: `M${C.cx0 + C.cw * 0.7 + i * 9} ${C.cy0 - 18 - i * 4}l${-6 + i} ${-12}`, stroke: "rgb(255 120 120 / 0.7)", "stroke-width": 2, "stroke-linecap": "round" }));
  }
  gauge(svg, bw, G, D, st, C.gaugeW, C.railY);
  // the door: a sliver edge-on at the right while you play, swinging shut on an exact haul
  door(svg, bw, G, st.door ?? 0, st.finish === "win" || st.exact ? "#3ddc84" : st.finish === "loss" ? "#ff5a6e" : null);
  if (st.finish === "loss") svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "rgb(255 40 60 / 0.12)" }), s("circle", { cx: 26, cy: 20, r: 7, fill: "#ff3b5c" }), s("circle", { cx: 26, cy: 20, r: 18, fill: "#ff3b5c", opacity: 0.25 }));
  pips(svg, bw, st);
  if (st.juice) svg.append(s("text", { x: C.cx0 + C.cw * 0.7, y: C.cy0 + C.ch * 0.42, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: st.juice.col, stroke: "#06080f", "stroke-width": 4, "paint-order": "stroke", opacity: st.juice.o ?? 1 }, st.juice.text));
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(svg);
  return wrap;
}

// the reveal's one board: the haul's bars with your picks ringed and the fewest-bar haul starred; time per haul above
function revealBoard(L, D, mine, times, sel, w, hgt) {
  const bw = Math.round(w), bh = Math.round(hgt);
  const svg = svgEl(bw, bh, "art");
  defs(svg);
  const keyH = 62;
  const G = layout(L, bw, bh, keyH, 56);
  room(svg, bw, bh, G, null);
  // the haul strip: one chip per haul with its time
  const cw = (bw - 24 - 4 * 6) / HAULS;
  times.forEach((tm, i) => {
    const x = 12 + i * (cw + 6), on = i === sel;
    svg.append(s("rect", { x, y: 10, width: cw, height: 36, rx: 9, fill: on ? "rgb(61 220 132 / 0.22)" : "rgb(4 6 12 / 0.55)", stroke: on ? "#3ddc84" : "rgb(255 255 255 / 0.14)", "stroke-width": on ? 2 : 1 }),
      s("text", { x: x + cw / 2, y: 24, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "rgb(255 255 255 / 0.75)" }, `Haul ${i + 1}`),
      s("text", { x: x + cw / 2, y: 40, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: tm.best ? "#e9c66f" : "#eef2ff" }, `${tm.s} s`));
    if (tm.best) svg.append(star(x + cw - 8, 18, 5.5, "#e9c66f"));
  });
  D.bars.forEach((v, i) => {
    const [x, y] = G.pos[i], isMine = mine.includes(i), isBest = D.best.includes(i);
    ingot(svg, x, y, G.barW, G.barH, v, { glow: isBest, dim: !isMine && !isBest });
    if (isMine) svg.append(s("rect", { x: x - 4, y: y - 4, width: G.barW + 8, height: G.barH + 8, rx: 8, fill: "none", stroke: "#5ee6ff", "stroke-width": 2.4 }));
    if (isBest) svg.append(star(x + G.barW - 2, y - 2, 8, "#ffe08a"));
  });
  const ky = bh - keyH + 8;
  svg.append(s("rect", { x: 10, y: ky, width: bw - 20, height: keyH - 16, rx: 10, fill: "rgb(4 6 12 / 0.62)", stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 }));
  svg.append(s("rect", { x: 20, y: ky + 7, width: 16, height: 12, rx: 4, fill: "none", stroke: "#5ee6ff", "stroke-width": 2.2 }),
    s("text", { x: 44, y: ky + 18, "font-size": 12.5, "font-weight": 700, fill: "#eef2ff" }, `Yours, ${mine.length} bars: ${mine.map((i) => D.bars[i]).join(" + ")} = ${D.target}`),
    star(28, ky + 32, 7, "#ffe08a"),
    s("text", { x: 44, y: ky + 37, "font-size": 12.5, "font-weight": 700, fill: "#e9c66f" }, `Fewest, ${D.best.length} bars: ${D.best.map((i) => D.bars[i]).join(" + ")} (${D.ways} ways)`));
  return svg;
}

const HAUL_MOTIF = '<path d="M7 11h14l3 6H4Z" fill="currentColor"/><path d="M2 19h11l1.5 5h-14Z" fill="currentColor" opacity="0.75"/><path d="M15 19h11l1 5H13.5Z" fill="currentColor" opacity="0.75"/><path d="M10 4h8l2 5H8Z" fill="currentColor" opacity="0.55"/>';
const GOAL = "Pick bars that add up to exactly the target";

page({
  kind: "puzzle",
  cat: "number",
  motif: HAUL_MOTIF,
  render(state, t) {
    const key = isLevel(state) ? state : "normal";
    const L = LV[key];
    let h0 = 0, st, timer = 0.62, secs = null;
    if (state === "start") { h0 = 0; st = { picks: [] }; timer = 1; }
    else if (state === "play-a") { h0 = 1; const D = dealHaul(key, 1); st = { picks: partial(D, 2), lift: { i: D.hidden[2], p: 0.55 }, results: ["ok"] }; timer = 0.78; }
    else if (state === "play-b") { h0 = 3; const D = dealHaul(key, 3); st = { picks: D.hidden.slice(0, -1), hover: D.hidden[D.hidden.length - 1], results: ["ok", "ok", "ok"] }; timer = 0.1; secs = 8; }
    else if (state === "win") { h0 = 4; const D = dealHaul(key, 4); st = { picks: anyExact(D, false), door: 0.86, finish: "win", results: ["ok", "ok", "ok", "ok", "ok"] }; timer = 0.42; }
    else if (state === "loss") { h0 = 3; const D = dealHaul(key, 3); const set = D.hidden.slice(0, -1); const ob = overBar(D, set); st = { picks: [...set, ob], tip: 11, tumble: [...set, ob], over: true, finish: "loss", results: ["ok", "spill", "ok", "spill"] }; timer = 0.08; secs = 6; }
    else if (state === "clip") return clipState(key, t);
    else if (state === "reveal") return revealState();
    else { h0 = 2; const D = dealHaul(key, 2); st = { picks: partial(D, D.hidden.length - 1), hover: null, results: ["ok", "ok"] }; timer = 0.7; }
    const D = dealHaul(key, h0);
    st.h = h0;
    const total = sumOf(D, st.picks), over = total > D.target;
    if (state === "play-b") st.juice = { text: `${D.target - total} to go`, col: "#e9c66f" };
    return frame(key, L, D, st, total, { timer, secs, over, state });
  },
});

function frame(key, L, D, st, total, o) {
  const fin = st.finish;
  const tone = fin === "win" ? "gold" : o.over ? "bad" : "";
  const p = {
    name: "The Haul",
    goal: GOAL,
    level: key,
    chips: L.cap ? [h("span", { class: "chip warn" }, "Cart ", h("b", {}, String(L.cap)))] : [],
    timer: o.timer,
    secs: o.secs,
    best: "184",
    fig: {
      value: h("span", {}, String(total), h("span", { style: { fontSize: "32px", color: "var(--jz-text-3)", marginLeft: "6px" } }, "/ " + D.target)),
      unit: "target",
      sub: [o.over ? ["Over by", String(total - D.target)] : total === D.target ? ["Exact", "banked"] : ["To go", String(D.target - total)]],
      tone,
    },
    finish: fin,
    board: (w, hgt) => board(L, D, st, w, hgt),
  };
  if (fin === "win") p.run = { win: true, title: "Five exact hauls", sub: "41.3 s, fewest bars on 3", score: 186 };
  else if (fin === "loss") p.run = { win: false, title: `Over by ${total - D.target}`, sub: "second spill: the round ends", score: 72 };
  if (p.run) p.after = (stage) => { const pl = stage.querySelector(".finplaque"); if (pl) { pl.style.position = "absolute"; pl.style.left = "50%"; pl.style.top = fin === "win" ? "40%" : "30%"; pl.style.transform = "translate(-50%, -50%)"; } };
  p.dock = () => [h("div", { class: "row" },
    h("div", { class: "btn" + (st.picks.length && !fin && !st.exact ? "" : " dim") }, ICON.undo(), "Put back"),
    h("div", { class: "btn" + (st.picks.length && !fin && !st.exact ? "" : " dim") }, ICON.reset(), "Empty cart"))];
  return p;
}

// the clip: scan the shelves, lift three bars, hit exactly 41, the door shuts, the cart rolls off, the next haul opens
function clipState(key, t) {
  const L = LV[key], D = dealHaul(key, 0), D2 = dealHaul(key, 1);
  const set = D.hidden;
  const at = [1.3, 2.5, 3.7].slice(0, set.length);
  const st = { h: 0, picks: [], results: [] };
  if (t < 1.1) { st.scan = Math.min(1, t / 1.0); }
  at.forEach((a, k) => {
    if (t >= a + 0.55) st.picks.push(set[k]);
    else if (t >= a) { st.lift = { i: set[k], p: (t - a) / 0.55 }; st.picks.push(set[k]); }
    else if (t >= a - 0.35 && !st.lift) st.hover = set[k];
  });
  const landed = st.picks.filter((i) => !(st.lift && st.lift.i === i));
  const total = sumOf(D, landed);
  const done = at[at.length - 1] + 0.55;
  if (t >= done) {
    st.exact = true;
    st.juice = { text: "Exact!", col: "#3ddc84", o: clamp(1 - (t - done - 0.9) / 0.4, 0, 1) };
    st.door = span(t, done + 0.35, done + 1.4);
  }
  let Dshow = D, totalShow = total, h0 = 0;
  if (t >= 5.9) {
    // the cart rolls off with the haul, then the door opens on the next haul's bars
    st.results = ["ok"];
    st.cartX = -lerp(0, 320, span(t, 5.9, 6.5));
    if (t >= 6.5) { Dshow = D2; h0 = 1; st.picks = []; st.cartX = -lerp(320, 0, span(t, 6.5, 7.0)); st.door = 1 - span(t, 6.9, 7.8); st.exact = false; st.juice = null; totalShow = 0; }
  }
  st.h = h0;
  st.total = totalShow;
  const timer = lerp(1, 0.9, t / 8);
  return frame(key, L, Dshow, st, totalShow, { timer, secs: null, over: false, state: "clip" });
}

function revealState() {
  const key = "normal", L = LV[key];
  const D = dealHaul(key, 2);
  const mine = anyExact(D, true);
  const times = [{ s: "6.2", best: true }, { s: "9.8", best: true }, { s: "11.4", best: mine.length === D.best.length }, { s: "7.1", best: true }, { s: "6.8", best: false }];
  return {
    name: "The Haul",
    reveal: {
      score: 186,
      title: "5 exact",
      sub: "in 41.3 s",
      mode: "Practice · Normal",
      left: `Haul 3: target ${D.target}`,
      right: "Fewest bars on 3 of 5",
      board: (w, hgt) => revealBoard(L, D, mine, times, 2, w, hgt),
    },
  };
}
