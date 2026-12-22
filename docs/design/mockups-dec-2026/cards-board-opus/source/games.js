/* The five tables. Each function returns the markup of one screen at W × H from a position in states-<game>.js. */
const q = new URLSearchParams(location.search);
const GAME = q.get("game") ?? "tripeaks", STATE = q.get("state") ?? "mid", W = Number(q.get("w") ?? 375), H = Number(q.get("h") ?? 667);
const TALL = H > 760;
/** The lowest a control may sit: clear of the home bar on the tall phone. */
const FLOOR = TALL ? H - 36 : H - 14;
const FELT_TOP = 58;
const END = STATE === "win" || STATE === "outline" ? "win" : STATE === "loss" ? "loss" : "";
const S = window.STATES[GAME][STATE === "outline" ? "win" : STATE];
const px = (n) => Math.round(n * 100) / 100;

/* ---- The live header ---- */
const MOTIF = {
  tripeaks: ["Summit", '<path d="M1.500 21L8 6L12 13.500L16 6L22.500 21Z"/><path d="M6.500 2H9.500A1 1 0 0 1 10.500 3V7.500A1 1 0 0 1 9.500 8.500H6.500A1 1 0 0 1 5.500 7.500V3A1 1 0 0 1 6.500 2Z"/>'],
  freecell: ["Free Cell", '<path d="M5.900 2H18.100A1.400 1.400 0 0 1 19.500 3.400V5.200A1.400 1.400 0 0 1 18.100 6.600H5.900A1.400 1.400 0 0 1 4.500 5.200V3.400A1.400 1.400 0 0 1 5.900 2Z"/><path d="M5.900 7.400H18.100A1.400 1.400 0 0 1 19.500 8.800V10.600A1.400 1.400 0 0 1 18.100 12H5.900A1.400 1.400 0 0 1 4.500 10.600V8.800A1.400 1.400 0 0 1 5.900 7.400Z"/><path fill-rule="evenodd" d="M6.100 12.800H17.900A1.600 1.600 0 0 1 19.500 14.400V20.400A1.600 1.600 0 0 1 17.900 22H6.100A1.600 1.600 0 0 1 4.500 20.400V14.400A1.600 1.600 0 0 1 6.100 12.800ZM12 14.600L14.600 17.400L12 20.200L9.400 17.400Z"/>'],
  fivehands: ["Five Hands", '<path d="M1.650 11.080L6.850 8.080L12.350 17.600L7.150 20.600Z"/><path d="M5.090 8.800L10.890 7.250L13.730 17.880L7.940 19.430Z"/><path fill-rule="evenodd" d="M9 7.500L15 7.500L15 18.500L9 18.500ZM12 9L13.800 13L12 17L10.200 13Z"/><path d="M13.110 7.250L18.910 8.800L16.060 19.430L10.270 17.880Z"/><path d="M17.150 8.080L22.350 11.080L16.850 20.600L11.650 17.600Z"/>'],
  rummy: ["Rummy Rush", window.HEADER_MOTIFS?.rummy ?? ""],
  mahjong: ["Mahjong Solitaire", window.HEADER_MOTIFS?.mahjong ?? ""],
};
function header() {
  const t = S.t, left = Math.round(t * 100), zero = t <= 0;
  const c = zero ? "#E5484D" : ["#F28C38", "#F2D04B", "#8BD86A", "#2FBF71"][Math.min(3, Math.floor(t * 4))];
  return `<div class="hd"><svg class="ring" viewBox="0 0 46 46" fill="none" stroke="${c}" stroke-width="3"><circle cx="23" cy="23" r="21" opacity=".32"/>${zero ? "" : `<circle cx="23" cy="23" r="21" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - left}" transform="rotate(-90 23 23)" stroke-linecap="round"/>`}</svg>
    ${zero ? '<span class="digits">0</span>' : `<svg class="motif" viewBox="0 0 24 24">${MOTIF[GAME][1]}</svg>`}<span class="name">${MOTIF[GAME][0]}</span><span class="score">${S.score}</span><i class="rule"></i><svg class="menu" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="19" r="1.800"/></svg></div>`;
}
/** Turning face down one by one: the i-th of n is down, turning or still up when the picture is taken. */
const turning = (i, n) => { const at = Math.max(1, Math.round(n * 0.62)); return i < at ? { down: true } : i === at ? { down: true, sx: 0.42 } : {}; };
const svg = (body, cls = "", z = 3) => `<svg class="abs ${cls}" style="left:0;top:0;z-index:${z}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const undoButtons = (mid, note, off) => {
  const h = 46, y = FLOOR - h, gap = 10, c = mid ? 86 : 0, w = (W - 20 - (mid ? c + 2 * gap : gap)) / 2;
  const b = (x, name) => `<div class="btn ${off ? "off" : ""}" style="left:${px(x)}px;top:${y}px;width:${px(w)}px;height:${h}px" data-tap="button">${name}${note ? `<small>${note}</small>` : ""}</div>`;
  return { y, html: b(10, "Undo") + b(W - 10 - w, "Reset") + (mid ? `<div class="ctr" style="left:${(W - c) / 2}px;top:${y + 9}px;width:${c}px">${mid}</div>` : "") };
};

/* ================================ Summit ================================ */
function tripeaks() {
  // Whole-pixel steps: ten cards across, each showing 36 px (375) or 37 px (390), the most the front row can give.
  const s = TALL ? 37 : 36, m = TALL ? 2 : 1, w = W - 2 * m - 9 * s, h = w * 1.4;
  const pitch = TALL ? 70 : 64, y0 = TALL ? 200 : 146;
  const at = (i) => {
    if (i < 3) return [m + (1.5 + 3 * i) * s, y0];
    if (i < 9) { const k = i - 3; return [m + (1 + k + Math.floor(k / 2)) * s, y0 + pitch]; }
    if (i < 18) return [m + (0.5 + i - 9) * s, y0 + 2 * pitch];
    return [m + (i - 18) * s, y0 + 3 * pitch];
  };
  const floor = y0 + 3 * pitch + h;
  // Three mountains pressed into the felt behind the cards: they are what makes the rows read as three peaks.
  const peaks = S.peaks ?? [0, 0, 0];
  let hills = "";
  [0, 2, 1].forEach((k) => {
    const cx = at(k)[0] + w / 2, tip = y0 - (TALL ? 90 : 62), base = floor + 14, lit = peaks[k], dark = END === "loss" && !lit;
    // The outline hugs the cards: at every row the mountain is a little wider than the cards standing on it.
    const U = TALL ? 1.05 : 1, P = (dx, v) => `${px(cx + dx * U)} ${px(tip + v * (base - tip))}`;
    const L = [[0, 0], [-9, 0.055], [-15, 0.07], [-27, 0.16], [-36, 0.19], [-47, 0.33], [-60, 0.37], [-70, 0.52], [-86, 0.58], [-96, 0.74], [-112, 0.82], [-124, 1]];
    const R = [[0, 0], [8, 0.05], [17, 0.09], [25, 0.15], [38, 0.21], [45, 0.31], [61, 0.39], [72, 0.53], [84, 0.57], [99, 0.75], [110, 0.81], [124, 1]];
    const ridge = [[0, 0], [5, 0.09], [-4, 0.2], [7, 0.33], [-2, 0.47], [10, 0.62], [2, 0.8], [8, 1]];
    const line = (p) => p.map(([x, v]) => P(x, v)).join("L"), back = [...ridge].reverse();
    const c = lit ? ["#FFE7A6", "#D9A244", "#A97628", "#6F4A14"] : dark ? ["#0F3A29", "#0A2A1D", "#071F16", "#04150E"] : ["#5DB88A", "#2C8059", "#1B6143", "#0D432D"];
    const rim = lit ? "#FFF4CF" : dark ? "#17473390" : "#8FD9B2";
    hills += `<g ${lit ? 'filter="url(#glow)"' : ""}><path d="M${line(L)}L${back.map(([x, v]) => P(x, v)).join("L")}Z" fill="url(#hl${k})"/><path d="M${line(R)}L${back.map(([x, v]) => P(x, v)).join("L")}Z" fill="url(#hr${k})"/>
      <path d="M${P(-36, 0.19)}L${P(-22, 0.34)}L${P(-34, 0.52)}L${P(-20, 0.7)}L${P(-44, 1)}M${P(-70, 0.52)}L${P(-56, 0.72)}L${P(-74, 1)}M${P(38, 0.21)}L${P(28, 0.38)}L${P(42, 0.56)}L${P(34, 0.76)}L${P(54, 1)}M${P(72, 0.53)}L${P(64, 0.74)}L${P(84, 1)}" fill="none" stroke="${lit ? "#7A5116" : dark ? "#03110B" : "#0C4730"}" stroke-width="1.300" opacity=".55"/>
      <path d="M${line(L.slice(0, 5))}L${P(-26, 0.205)}L${P(-19, 0.17)}L${P(-12, 0.225)}L${P(-4, 0.175)}L${P(5, 0.215)}L${P(13, 0.165)}L${P(22, 0.21)}L${P(29, 0.175)}L${R.slice(0, 5).reverse().map(([x, v]) => P(x, v)).join("L")}Z" fill="${lit ? "#FFFBEC" : dark ? "#1E4F3B" : "#D3F0DF"}" opacity="${lit ? 1 : dark ? 0.8 : 0.62}"/><path d="M${P(0, 0)}L${P(5, 0.09)}L${P(-2, 0.18)}L${P(5, 0.215)}L${P(13, 0.165)}L${P(22, 0.21)}L${P(29, 0.175)}L${R.slice(0, 5).reverse().map(([x, v]) => P(x, v)).join("L")}Z" fill="${lit ? "#E4C582" : dark ? "#123626" : "#5FAE88"}" opacity=".7"/>
      <path d="M${line(L)}" fill="none" stroke="${rim}" stroke-width="${lit ? 2 : 1.1}" stroke-linejoin="round" opacity="${lit ? 1 : 0.75}"/></g>
      <linearGradient id="hl${k}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><linearGradient id="hr${k}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient>`;
  });
  let html = svg(`<defs><filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="9" flood-color="#F6C868" flood-opacity=".75"/></filter><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="hm"><rect width="${W}" height="${floor + 14}" fill="url(#fade)"/></mask></defs><g mask="url(#hm)">${hills}</g>`, "", 2);
  const left = S.tab.map((_, i) => i).filter((i) => !S.gone[i]);
  const flip = [...left].reverse();
  for (const i of left) {
    if (i === S.lift) continue;
    const [x, y] = at(i), f = END === "loss" ? turning(flip.indexOf(i), left.length + (S.reserve >= 0 ? 1 : 0)) : {};
    html += card(S.tab[i], { x: px(x), y: px(y), w, z: 10 + i, shade: !S.free[i], tap: S.free[i] ? "peak card" : "", ...f });
  }
  // The piles: the next card slides out from under the stock, so it is seen without a word.
  const py = TALL ? 676 : 556, xs = [W * 0.16 - w / 2, W * 0.45 - w / 2, W * 0.84 - w / 2], peek = Math.round(h * 0.46);
  if (S.next >= 0) html += card(S.next, { x: px(xs[0]), y: py - peek, w, z: 40 });
  if (S.stock > 0) {
    const n = Math.min(4, Math.ceil(S.stock / 6));
    for (let k = n; k >= 0; k--) html += card(0, { x: px(xs[0]), y: py + k * 2.2, w, z: 45 - k, down: true, cls: "quiet", tap: k ? "" : "stock" });
  } else html += slot({ x: px(xs[0]), y: py, w });
  html += `<div class="ctr" style="left:${px(xs[0] + w / 2 - 31)}px;top:${px(py + h - 15)}px;width:62px;z-index:50">${S.turns}<small>/${S.par}</small></div>`;
  S.under.forEach((c, k) => { html += card(c, { x: px(xs[1] + [-3, 3, -1.5][k]), y: py + [1, 2, -1][k], w, z: 40 + k, rot: [-7, 6, -3][k], cls: "quiet" }); });
  html += card(S.top, { x: px(xs[1]), y: py, w, z: 48, cls: END === "win" ? "lit" : "" });
  html += `<div class="ctr" style="left:${px(xs[1] + w + 9)}px;top:${px(py + h / 2 - 14)}px;z-index:50"><small>Run&nbsp;</small>${S.run}</div>`;
  if (S.reserve >= 0) html += card(S.reserve, { x: px(xs[2]), y: py, w, z: 48, ...(END === "loss" ? turning(0, 9) : {}), tap: "reserve" });
  else html += slot({ x: px(xs[2]), y: py, w, cls: S.lift >= 0 ? "gold" : "", tap: "reserve" });
  if (S.lift >= 0) {
    const [x, y] = at(S.lift);
    html += slot({ x: px(x), y: px(y), w }).replace('class="slot', 'style="z-index:9" class="slot');
    html += card(S.tab[S.lift], { x: px(xs[2] - 16), y: px(py - h - 12), w, z: 60, rot: 7, cls: "lift" });
  }
  return html;
}

/* ================================ Free Cell ================================ */
function freecell() {
  const five = S.cells.length === 5, w = five ? (TALL ? 42 : 40) : TALL ? 47 : 45, h = w * 1.4, m = 2;
  const colX = (c) => m + (c * (W - 2 * m - w)) / 7;
  const topGap = five ? (W - 2 * m - 9 * w) / 8 : (W - 2 * m - 8 * w) / 7;
  const cellX = (i) => m + i * (w + topGap), homeX = (i) => W - m - w - (3 - i) * (w + topGap);
  const ty = FELT_TOP + 7, cy = ty + h + 11;
  const over = STATE === "win";
  const b = undoButtons(`${S.moves}<small>/${S.par}</small>`, "+1 move", STATE === "start");
  const r = S.run, longest = Math.max(1, ...S.cols.map((c) => c.length), r ? S.cols[r.to].length + r.n - 0.6 : 0);
  const pitch = Math.min(h * 0.9, Math.max(36, (b.y - 12 - cy - h) / (longest - 1)));
  let html = b.html, need = r ? r.need : 0;
  const tone = r ? (r.fits ? "gold" : "red") : "";
  // The cells the move needs: free ones first; when it doesn't fit, the ones that are in the way as well.
  const wants = new Set();
  if (r) { S.cells.forEach((c, i) => { if (c < 0 && need > 0) { wants.add(i); need--; } }); if (!r.fits) S.cells.forEach((c, i) => { if (c >= 0 && need > 0) { wants.add(i); need--; } }); }
  const loose = [];
  S.cells.forEach((c, i) => {
    const x = px(cellX(i));
    html += slot({ x, y: ty, w, cls: wants.has(i) ? tone : "", tap: c < 0 && !END ? "cell" : "" });
    if (c >= 0) loose.push([c, { x, y: ty, w, z: 5, cls: wants.has(i) ? "ring-red" : "", tap: "cell" }]);
  });
  S.home.forEach((all, s) => {
    const n = over ? all - 1 : all; // on a win the top card has just been thrown
    const x = px(homeX(s));
    html += n ? (n > 1 ? card(s * 13 + n - 2, { x, y: ty + 1.5, w, z: 4, cls: "quiet" }) : "") + card(s * 13 + n - 1, { x, y: ty, w, z: over ? 300 : 5, cls: END ? "lit" : "" }) : slot({ x, y: ty, w, mark: suitMark(s) });
  });
  S.cols.forEach((col, c) => {
    const x = px(colX(c)), keep = r && r.from === c ? r.index : col.length;
    if (!keep) html += slot({ x, y: px(cy), w });
    col.slice(0, keep).forEach((v, i) => {
      loose.push([v, { x, y: px(cy + i * pitch), w, z: 10 + i, tap: i === keep - 1 ? "column card" : "" }]);
    });
  });
  loose.forEach(([v, o], i) => (html += card(v, { ...o, ...(END === "loss" ? turning(i, loose.length) : {}) })));
  if (r) {
    const x = px(Math.min(W - w - 5, colX(r.to) + 5)), y0 = cy + S.cols[r.to].length * pitch - 0.42 * h + (pitch > 48 ? 6 : 0);
    S.cols[r.from].slice(r.index).forEach((v, i) => (html += card(v, { x, y: px(y0 + i * pitch), w, z: 60 + i, cls: `lift ${r.fits ? "" : "no"}` })));
  }
  if (over) {
    // The cascade: each foundation throws its cards across the table, a card at a time, bouncing on the rail.
    const floor = b.y - 8 - h;
    let z = 20;
    [[0, -2.6, -1], [1, -4.4, 0], [2, 1.7, 0], [3, -7, 1]].forEach(([s, vx, vy0]) => {
      let x = homeX(s), y = ty, vy = vy0;
      for (let i = 1; i < 260; i++) {
        x += vx * 0.5; vy += 0.29; y += vy * 0.5;
        if (y > floor) { y = floor; vy *= -0.79; }
        if (x < -w || x > W) break;
        if (i % 8 === 0) html += card(s * 13 + 9, { x: px(x), y: px(y), w, z: z++, cls: "quiet" });
      }
    });
  }
  return html;
}

/* ================================ Five Hands ================================ */
function fivehands() {
  const w = TALL ? 63 : 54, h = w * 1.4, gy = TALL ? 10 : 4, top = FELT_TOP + (TALL ? 16 : 7), side = TALL ? 14 : 14, gx = (W - 2 * side - 5 * w) / 4;
  const X = (c) => px(side + c * (w + gx)), Y = (r) => px(top + r * (h + gy));
  const bottom = Y(4) + h, cw = TALL ? 118 : 106, ch = cw * 1.4;
  const picking = STATE === "pick", win = STATE === "win", loss = STATE === "loss", mid = STATE === "mid";
  let html = "", bands = "";
  const toR = Math.floor(S.to / 5), toC = S.to % 5;
  if (mid) bands += `<rect x="5" y="${Y(toR) - 3}" width="${W - 10}" height="${h + 6}" rx="8" fill="url(#bandh)" stroke="#F0CB78" stroke-opacity=".75"/><rect x="${X(toC) - 5}" y="${top - 5}" width="${w + 10}" height="${bottom - top + 10}" rx="8" fill="url(#bandh)" stroke="#F0CB78" stroke-opacity=".75"/>`;
  if (picking) for (let c = 0; c < 5; c++) bands += `<rect x="${X(c) - 6}" y="${top - 6}" width="${w + 12}" height="${bottom - top + 12}" rx="10" fill="#F6CC74" fill-opacity=".40" stroke="#F0CB78" stroke-width="2.500" filter="url(#g5)"/><path d="M${X(c) + w / 2 - 9} ${bottom + 25}l9-10l9 10" fill="none" stroke="#F6D88E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  html += svg(`<defs><linearGradient id="bandh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6CC74" stop-opacity=".34"/><stop offset="1" stop-color="#F6CC74" stop-opacity=".20"/></linearGradient><filter id="g5" x="-40%" y="-10%" width="180%" height="120%"><feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#F6C868" flood-opacity=".7"/></filter></defs>${bands}`);
  const unfinished = S.grid.map((v, i) => i).filter((i) => S.grid[i] >= 0 && !S.rows[Math.floor(i / 5)]);
  S.grid.forEach((v, i) => {
    const r = Math.floor(i / 5), c = i % 5;
    if (win) return;
    if (v < 0) html += slot({ x: X(c), y: Y(r), w, cls: mid && i === S.to ? "gold" : "", tap: "square" });
    else html += card(v, { x: X(c), y: Y(r), w, z: 10, tap: picking ? "column" : "", cls: loss && S.rows[r] ? "lit" : "", ...(loss && !S.rows[r] ? turning(unfinished.indexOf(i), unfinished.length) : {}) });
  });
  if (win) S.rows.forEach(([name, points], r) => (html += `<div class="plate" style="left:6px;top:${Y(r)}px;width:${W - 12}px;height:${h}px"><span>${name}</span><b>+${points}</b></div>`));
  if (loss) S.rows.forEach((row, r) => { if (row) html += `<div class="ribbon" style="left:${X(0) - 6}px;top:${px(Y(r) + h / 2 - 15)}px;width:${W - 2 * (X(0) - 6)}px">${row[0]}</div>`; });
  // Below the grid: the two cards to choose between, the next two behind them, the discards and the poker hands button.
  const bx = 12, peek = TALL ? 38 : 33, small = TALL ? 54 : 48, by = Math.min(FLOOR + 2 - ch, bottom + (TALL ? 74 : 44)), rx = bx + 2 * cw + 10 + 14, rw = W - 10 - rx;
  if (win) {
    // The chosen column's five cards come down and lie in a row on their own gold plate.
    const [name, points] = S.cols[S.column], ph = TALL ? 88 : 68, cy = bottom + (TALL ? 34 : 22), py = cy + h + (TALL ? 18 : 13);
    [0, 1, 2, 3, 4].forEach((r) => (html += card(S.grid[5 * r + S.column], { x: X(r), y: px(cy), w, z: 30, cls: "lit" })));
    html += `<div class="plate gold" style="left:6px;top:${px(py)}px;width:${W - 12}px;height:${ph}px;z-index:41"><span>${name}</span><b>+${points}</b></div>`;
  }
  if (!win) {
    S.next.forEach((v, k) => (html += card(v, { x: px(bx + cw - small + 3 + k * (small + 4)), y: by - peek, w: small, z: 20 + k, cls: "dim", ...(loss ? { down: true } : {}) })));
    S.choice.forEach((v, k) => {
      const x = bx + k * (cw + 10);
      if (mid && S.pickNow === k) html += slot({ x, y: by, w: cw }).replace('class="slot', 'class="slot raised');
      else html += card(v, { x, y: by, w: cw, z: 30, layout: "mid", tap: "choice", ...(loss ? { down: true } : {}) });
    });
    const dw = small, dx = rx + (rw - dw) / 2, dy = by - (TALL ? 6 : 4);
    const pile = S.pile.slice(-4);
    if (!pile.length) html += slot({ x: px(dx), y: dy, w: dw });
    pile.forEach((v, k) => { const last = k === pile.length - 1; html += card(v, { x: px(dx + (last ? 0 : [-4, 4, -2][k])), y: dy + (last ? 0 : [1, 2, 0][k]), w: dw, z: 20 + k, rot: last ? 2 : [-9, 8, -4][k], cls: "quiet dim" }); });
    html += `<div class="btn" style="left:${px(rx)}px;top:${px(by + ch - 48)}px;width:${px(rw)}px;height:46px;font-size:15px;line-height:17px;text-align:center;z-index:30" data-tap="button">Poker<br>hands</div>`;
  }
  if (mid) html += card(S.choice[S.pickNow], { x: X(toC) - 5 + 6, y: Y(toR) - 14, w: w + 10, z: 70, rot: 4, cls: "lift" });
  return html;
}

/* ================================ Rummy Rush ================================ */
function rummy() {
  const w = TALL ? 104 : 100, h = w * 1.4, step = w * 0.76, gap = 9;
  const y1 = FELT_TOP + (TALL ? 66 : 30), row2 = FLOOR - (TALL ? 34 : 16) - h, row1 = row2 - h - (TALL ? 56 : 38);
  const x1 = (W - 2 * w - 22) / 2;
  let html = "", lines = "";
  const n = Math.ceil(S.stock / 11);
  for (let k = n; k >= 0; k--) html += card(0, { x: px(x1), y: y1 + k * 2, w, z: 9 - k, down: true, cls: "quiet", tap: k ? "" : "stock" });
  S.under.forEach((c, k) => { if (c >= 0) html += card(c, { x: px(x1 + w + 22 + [-3, 3, -1][k]), y: y1 + [1, 2, 0][k], w, z: 5 + k, rot: [-4, 3.500, -1.800][k], layout: "mid", cls: "quiet" }); });
  html += card(S.discard, { x: px(x1 + w + 22), y: y1, w, z: 9, layout: "mid", tap: "discard" });
  html += `<div class="ctr v" style="left:12px;top:${px(y1 + h / 2 - 28)}px;width:46px"><b>${S.turn}</b><small>/${S.par}</small></div>`;
  // The hand: groups first, never split; a small gap; then the loose cards.
  const groups = [...S.melds].sort((a, b) => b.length - a.length).map((g) => ({ cards: g, meld: true }));
  const rows = [[]];
  const count = (r) => r.reduce((a, g) => a + g.cards.length, 0);
  for (const g of groups) { if (count(rows[rows.length - 1]) + g.cards.length > 4) rows.push([]); rows[rows.length - 1].push(g); }
  for (const c of S.loose) {
    let r = rows.find((q) => count(q) < 4);
    if (!r) rows.push((r = []));
    const last = r[r.length - 1];
    if (last && !last.meld) last.cards.push(c); else r.push({ cards: [c], meld: false });
  }
  let li = 0;
  rows.forEach((r, k) => {
    const y = k ? row2 : row1, width = r.reduce((a, g) => a + w + (g.cards.length - 1) * step, 0) + (r.length - 1) * gap;
    let x = (W - width) / 2;
    r.forEach((g) => {
      g.cards.forEach((c, i) => {
        const f = END === "loss" && !g.meld ? turning(li++, S.loose.length) : {}, isNew = S.drawn === c;
        html += card(c, { x: px(x + i * step), y: px(isNew ? y - 12 : y), w, z: 20 + i + (g.meld ? 0 : 10), layout: "mid", tap: "hand card", cls: g.meld && END ? "lit" : isNew ? "lift" : "", ...f });
      });
      if (g.meld) {
        const a = x + 9, b = x + (g.cards.length - 1) * step + w - 9, ly = y + h + 9;
        lines += `<path d="M${px(a)} ${px(y + h - 1)}V${px(ly)}H${px(b)}V${px(y + h - 1)}" fill="none" stroke="#5A3C0C" stroke-opacity=".5" stroke-width="6" stroke-linejoin="round" transform="translate(0 1.500)"/><path d="M${px(a)} ${px(y + h - 1)}V${px(ly)}H${px(b)}V${px(y + h - 1)}" fill="none" stroke="#F0CB78" stroke-width="3.500" stroke-linejoin="round" filter="url(#gl)"/>${g.cards.map((_, i) => `<circle cx="${px(x + i * step + (i === g.cards.length - 1 ? w / 2 : step / 2))}" cy="${px(ly)}" r="4.500" fill="#FFE7AE" stroke="#B98329" stroke-width="1.200"/>`).join("")}`;
      }
      x += w + (g.cards.length - 1) * step + gap;
    });
  });
  html += svg(`<defs><filter id="gl" x="-10%" y="-60%" width="120%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="${END ? 5 : 2.5}" flood-color="#F6C868" flood-opacity=".85"/></filter></defs>${lines}`, "", 15);
  return html;
}

/* ================================ Mahjong Solitaire ================================ */
function mahjong() {
  const b = undoButtons("", "", false), lx = TALL ? 6 : 5.5, ly = TALL ? 10 : 8.5;
  const w = TALL ? 61 : 58.3, room = b.y - 14 - (FELT_TOP + 6), h = Math.min(TALL ? 78 : 66, (room - ly) / 8);
  const ox = (W - 6 * w - lx) / 2, oy = FELT_TOP + 6 + (room - 8 * h - ly) / 2;
  return b.html + svg(mahjongBoard(S, { w, h, lx, ly, ox, oy, state: STATE, end: END }), "tiles", 5).replace('class="abs tiles"', 'class="abs tiles" ');
}

const weave = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .7" numOctaves="3" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 1.400 0 0 0 -.25"/></filter><rect width="180" height="180" fill="#fff"/><rect width="180" height="180" filter="url(#n)"/></svg>')}")`;
const root = document.getElementById("screen");
root.style.cssText = `width:${W}px;height:${H}px;--weave:${weave}`;
root.innerHTML = `${DEFS}<div class="felt"></div>${END ? `<div class="edge ${END}"></div><div class="edge over ${END}"></div>` : ""}<div class="rail top"></div><div class="rail bot"></div>${{ tripeaks, freecell, fivehands, rummy, mahjong }[GAME]()}${header()}`;
document.fonts.load("750 20px Archivo").then(() => document.fonts.ready).then(() => (document.body.dataset.ready = "1"));
