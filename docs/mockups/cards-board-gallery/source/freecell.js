/* Free Cell: bigger cards (the columns overlap by a fifth, every index clear), columns fanned to the controls. */
function fcGeom() {
  const R = { t: 30, l: 4, r: 4, b: 66 };
  const cw = Math.round(TODAY.fc * 1.25), ch = Math.round(cw * CARD_AR);
  return { R, cw, ch };
}
const FC_PLAY = {
  home: [["3S"], ["AH"], ["2D"], []],
  cells: ["10C", "6H", null, null],
  cols: [
    ["9S", "4C", "8H", "7S", "6D", "5S", "4H", "3C"],
    ["7D", "2C", "10S", "9D"],
    ["5C", "9H", "3H"],
    ["8C", "6S", "10D"],
    ["4S", "7H", "2H", "9C", "8D"],
    ["3D", "AC", "5H"],
    ["10H", "7C", "4D"],
    ["6C", "5D", "8S"],
  ],
};
function fcTable(phone, st, o = {}) {
  frame(phone, "Free Cell", "♠", o.score ?? 25, o.time ?? 0.62);
  const g = fcGeom();
  const T = table(phone, g.R);
  plaques(T.t, 4, o.plaques ?? [["Moves", "23"], ["Home", "6/40"], ["Par", "26"]]);
  buttons(T.t, H - 52 - 60, [{ label: "↶ Undo" }, { label: "⟳ Reset" }]);
  const f = T.felt, fw = T.w;
  // Top row: four free cells, four home piles (8 places across the felt).
  const sw = (fw - 8 - 7 * 4) / 8, sh = sw * CARD_AR;
  const sx = (i) => 4 + i * (sw + 4);
  const SUITG = ["♠", "♥", "♦", "♣"];
  const places = [];
  for (let i = 0; i < 4; i++) {
    places.push({ x: sx(i), y: 8 });
    if (st.cells[i]) card(f, st.cells[i], sx(i), 8, sw, { dim: o.dimAll && !(o.keep || []).includes(st.cells[i]) });
    else slot(f, sx(i), 8, sw, "FREE");
  }
  for (let s = 0; s < 4; s++) {
    const pile = st.home[s];
    places.push({ x: sx(4 + s), y: 8 });
    if (pile.length) card(f, pile[pile.length - 1], sx(4 + s), 8, sw, { dim: o.dimAll && !o.homeLit });
    else slot(f, sx(4 + s), 8, sw, SUITG[s]);
  }
  // Columns: card 25 % wider than today, pitch from the felt's width (each card's right fifth under its neighbour).
  const colY = 8 + sh + 12;
  const pitch = (fw - 4 - g.cw) / 7;
  const L = Math.max(...st.cols.map((c) => c.length));
  const avail = T.h - colY - 10;
  const step = Math.min(g.ch * 0.9, (avail - g.ch) / Math.max(1, L - 1));
  const pos = {};
  st.cols.forEach((col, i) => {
    const x = 2 + i * pitch;
    if (!col.length) slot(f, x, colY, g.cw);
    col.forEach((c, k) => {
      const y = colY + k * step;
      pos[c] = { x, y };
      card(f, c, x, y, g.cw, { dim: o.dimAll && !(o.keep || []).includes(c), glow: (o.glow || []).includes(c), lit: (o.lit || []).includes(c), z: 10 + i * 30 + k });
    });
  });
  return { T, f, g, pos, places, sw, sh, colY, step, pitch };
}
/* A card's flight: ghost copies along a path (motion trail), the card itself last. */
function flight(f, c, pts, w, ghosts = true) {
  pts.forEach((p, i) => {
    const last = i === pts.length - 1;
    card(f, c, p[0], p[1], w, { ghost: last ? 1 : ghosts ? 0.12 + (0.5 * i) / pts.length : 1, z: 300 + i, lift: last, rot: p[2] || 0 });
  });
}
function arc(x0, y0, x1, y1, n, lift) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - lift * 4 * t * (1 - t), (1 - t) * 8]);
  }
  return out;
}
const fcFrames = [
  { id: "today-play", tag: "Today", today: true, cap: `Today: blue table, cards ${TODAY.fc} px wide, five to a column, the lower third empty above Undo and Reset.`,
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/freecell-${SIZE}-play.png`; p.appendChild(i); } },
  { id: "new-play", tag: "New · play", cap: `New: lit green felt on a wood rail; cards ${Math.round(TODAY.fc * 1.25)} px wide (+25 %), each column's right fifth tucked under its neighbour so every index shows; columns fan down to the rail.`,
    draw: (p) => {
      const L = fcTable(p, FC_PLAY, { glow: ["5H"] });
      const hp = L.places[6];
      juice(L.f, hp.x - 2, hp.y + L.sh + 3, "+2 HOME");
      const run = L.pos["8H"];
      juice(L.f, run.x + 4, run.y - 15, "RUN ×6", "pill");
    } },
  { id: "win-1-cascade-home", tag: "Win · 1", cap: "Win, beat 1: the last cards cascade home along short arcs, a trail behind each; the home piles take them with a soft knock.",
    draw: (p) => {
      const st = { home: [["10S"], ["8H"], ["9D"], ["7C"]], cells: [null, null, null, null],
        cols: [[], [], ["10D"], [], ["10C", "9C"], [], ["10H"], []] };
      const L = fcTable(p, st, { score: 168, time: 0.41, plaques: [["Moves", "29"], ["Home", "34/40"], ["Par", "26"]] });
      const hH = L.places[5], hC = L.places[7];
      const from9 = { x: 2 + 6 * L.pitch, y: L.colY + L.step };
      flight(L.f, "9H", arc(from9.x, from9.y, hH.x, hH.y, 5, 60).map((q) => [q[0], q[1], q[2]]), L.sw + (L.g.cw - L.sw) * 0.4);
      const from8 = { x: 2 + 4 * L.pitch, y: L.colY + 2 * L.step };
      flight(L.f, "8C", arc(from8.x, from8.y, hC.x, hC.y, 5, 90), L.sw + (L.g.cw - L.sw) * 0.4);
      juice(L.f, L.places[4].x, L.places[4].y + L.sh + 4, "AUTO HOME");
    } },
  { id: "win-2-bounce", tag: "Win · 2", cap: "Win, beat 2: all 40 home, the piles spill and each card bounces off the felt, leaving a trail of copies down the table (the classic cascade, lit by the lamp).",
    draw: (p) => {
      const st = { home: [["10S"], ["10H"], ["10D"], ["10C"]], cells: [null, null, null, null], cols: [[], [], [], [], [], [], [], []] };
      const L = fcTable(p, st, { score: 200, time: 0.38, plaques: [["Moves", "31"], ["Home", "40/40"], ["Par", "26"]], homeLit: true });
      const floor = L.T.h - L.g.ch * 0.8 - 8;
      const paths = [["10S", L.places[4], -2.6], ["10H", L.places[5], 2.2], ["9D", L.places[6], -1.4]];
      paths.forEach(([c, from, vx0], n) => {
        let x = from.x, y = from.y, vx = vx0 * (W / 390) * 2.2, vy = -2;
        const w = L.sw;
        for (let i = 0; i < 26; i++) {
          card(L.f, c, x, y, w, { z: 200 + n * 40 + i });
          for (let k = 0; k < 4; k++) {
            x += vx; vy += 1.1; y += vy;
            if (y > floor) { y = floor; vy = -vy * 0.72; }
          }
          if (x < -w || x > L.T.w) break;
        }
      });
      juice(L.f, L.T.w / 2 - 34, L.places[0].y + L.sh + 6, "ALL HOME");
    } },
  { id: "win-3-run-banked", tag: "Win · banked", cap: "Then RUN BANKED with the proposed parts: Cards 120 + Par moves 50 + Speed 30 = 200.",
    draw: (p) => {
      const st = { home: [["10S"], ["10H"], ["10D"], ["10C"]], cells: [null, null, null, null], cols: [[], [], [], [], [], [], [], []] };
      fcTable(p, st, { score: 183, time: 0.38, plaques: [["Moves", "31"], ["Home", "40/40"], ["Par", "26"]] });
      banked(p, [["Cards", "120 / 120"], ["Par moves", "41 / 50"], ["Speed", "22 / 30"]], 183, "All 40 home · 0:51");
    } },
  { id: "loss-1-stuck", tag: "Loss · 1", cap: "Loss: the clock runs out with no move left. The table dims; only the stuck move stays lit, with its reason in a small line.",
    draw: (p) => {
      const st = JSON.parse(JSON.stringify(FC_PLAY));
      st.cells = ["10C", "6H", "9H", "4D"];
      st.cols[2] = ["5C", "3H"];
      st.cols[6] = ["10H", "7C"];
      const keep = ["9C", "8D", "10D"];
      const L = fcTable(p, st, { score: 33, time: 0, dimAll: true, keep, lit: keep });
      const a = L.pos["9C"], b = L.pos["10D"];
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("class", "fx"); svg.setAttribute("width", L.T.w); svg.setAttribute("height", L.T.h);
      svg.style.zIndex = 400;
      const x0 = a.x + L.g.cw / 2, y0 = a.y + 6, x1 = b.x + L.g.cw / 2, y1 = b.y + L.g.ch * 0.6;
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", `M${x0},${y0} Q${(x0 + x1) / 2},${Math.min(y0, y1) - 70} ${x1},${y1}`);
      path.setAttribute("fill", "none"); path.setAttribute("stroke", "#FFB4BF"); path.setAttribute("stroke-width", "2.5"); path.setAttribute("stroke-dasharray", "6 5");
      svg.appendChild(path);
      const x = document.createElementNS(svgNS, "text");
      x.setAttribute("x", (x0 + x1) / 2 - 7); x.setAttribute("y", Math.min(y0, y1) - 30); x.setAttribute("fill", "#FF8A9B"); x.setAttribute("font-size", "22"); x.setAttribute("font-weight", "900"); x.setAttribute("font-family", "Archivo");
      x.textContent = "✕";
      svg.appendChild(x);
      L.f.appendChild(svg);
      // The toast sits over the cards (above every column), centred, the whole line shown.
      const tg = juice(L.f, L.T.w / 2, L.T.h - 40, "Need a free cell to move 2 cards", "pill red");
      tg.style.transform = "translateX(-50%)"; tg.style.zIndex = 950;
    } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED: only Cards pays on an unfinished table; Par and Speed wait for a finish.",
    draw: (p) => {
      const st = JSON.parse(JSON.stringify(FC_PLAY));
      st.cells = ["10C", "6H", "9H", "4D"];
      fcTable(p, st, { score: 33, time: 0, dimAll: true });
      banked(p, [["Cards", "33 / 120"], ["Par moves", "finish only"], ["Speed", "finish only"]], 33, "Time up · 6 of 40 home");
    } },
];
const fcNotes = `
<h2>Proposed scoring parts (Normal)</h2>
<table><tr><th>Part</th><th>Today (freecellRev 6)</th><th>Proposed</th><th>How it pays</th></tr>
<tr><td>Cards</td><td>105</td><td>120</td><td>straight line on 2 × home + sorted, full with all 40 home</td></tr>
<tr><td>Par moves</td><td>50</td><td>50</td><td>finished only: full at par</td></tr>
<tr><td>Speed</td><td>45</td><td>30</td><td>finished only: full by the level's "full by" time, 0 at the buzzer</td></tr>
<tr><th>Total</th><th>200</th><th>200</th><th></th></tr></table>
<p><span class="stamp">Needs a new stamp at build time</span> (freecellRev 7): the parts change, so older rounds keep freecellRev 6's.</p>
<h2>Size</h2>
<p>Eight columns are width-bound on a ${W} px phone: today's ${TODAY.fc} px cards already use the width. The only way to make them 25 % bigger
(${Math.round(TODAY.fc * 1.25)} px) is to let each column's right fifth sit under its neighbour, which keeps every index (top left) in view.
The top row's free cells and home piles stay at the width the eight places allow. With five cards a column (the deal) the columns reach about
two thirds of the felt; from mid-game the longest column fans down to the rail, as shown.</p>
<p>Display only: the overlap, the table, the cascade, the dim and the stuck-move line need no stamp.</p>`;
gallery("Free Cell", "Today's live screen beside the redesign: a real card table, bigger cards, the columns fanned to the controls, then the in-world win and loss finishes before RUN BANKED.", fcFrames, fcNotes);
