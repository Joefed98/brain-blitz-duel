// title: Crowns (mockup)
// Crowns (id queens), the gallery round before its second half. Mockup only: the rules, deal and scoring are the first
// half's (PR 692) and unchanged. The four boards are real deals from queens.server.ts (boards.json): each has exactly
// one solution and a person can finish it without guessing.
//
// ?s=easy|normal|hard|expert   mid-play at each level (some crowns placed, the player's marks round them)
// ?s=hard-zoom|expert-zoom     the close-up: a 6 × 6 window of the 9 × 9 or 10 × 10 board, every square 44 px or more
//                              (9 or 10 columns can't be 44 px wide on a 375 or 390 px phone; the switch beside the
//                              big figure moves between the whole board and the close-up)
// ?s=win|loss                  the finish on the Normal board (&t=<seconds> freezes a frame)
// ?s=grey                      Normal with the colour taken out: the region edges must still read
const STATES = ["easy", "normal", "hard", "expert", "hard-zoom", "expert-zoom", "win", "loss", "grey"];
const st = STATES.includes(STATE) ? STATE : "normal";
const level = st.endsWith("-zoom") ? st.slice(0, -5) : LEVELS.includes(st) ? st : "normal";
const B = BOARDS[level];
const N = B.size;
const K = B.perLine;
const GOAL = N * K;
const SOL = new Set(B.solution);
const win = st === "win", loss = st === "loss", zoom = st.endsWith("-zoom"), grey = st === "grey";

// Ten lit region colours, each clear on its own and told apart from its neighbours by the thick edges, not colour alone.
const FACE = ["#ff9a8a", "#ffcf6b", "#c4e86f", "#71e0b5", "#72c9ff", "#a6acff", "#dba3ff", "#ff9fcd", "#ecd3a4", "#66dada"];
const DEEP = ["#c8544a", "#c98f1f", "#7fa62c", "#2d9e72", "#2c86c2", "#5e66d0", "#9a5bcf", "#c95a8d", "#b29355", "#249a9a"];

const at = (r, c) => r * N + c;
const near = (a, b) => a !== b && Math.abs(Math.floor(a / N) - Math.floor(b / N)) <= 1 && Math.abs((a % N) - (b % N)) <= 1;

// The board as the player has it: crowns (1) and marks (2).
function boardState() {
  const cell = new Array(N * N).fill(0);
  const sol = [...B.solution];
  if (win) { sol.forEach((q) => (cell[q] = 1)); return { cell, wrong: -1 }; }
  if (loss) {
    // At the buzzer: all but one crown right, and one wrong crown touching a right one at a corner (the clash).
    const right = sol.slice(0, GOAL - 2);
    right.forEach((q) => (cell[q] = 1));
    let wrong = -1;
    for (const q of right) {
      for (const d of [N + 1, N - 1, -N + 1, -N - 1]) {
        const w = q + d;
        if (w < 0 || w >= N * N || !near(q, w) || SOL.has(w) || cell[w]) continue;
        wrong = w; break;
      }
      if (wrong >= 0) break;
    }
    cell[wrong] = 1;
    return { cell, wrong };
  }
  const share = { easy: 2, normal: 3, hard: 4, expert: 9 }[level];
  const placed = sol.slice(0, share);
  placed.forEach((q) => (cell[q] = 1));
  // a person's marks: the squares round each crown, and the rest of a finished row
  for (const q of placed) for (let x = 0; x < N * N; x++) if (!cell[x] && near(q, x)) cell[x] = 2;
  if (K === 1) for (const q of placed.slice(0, 1)) { const r = Math.floor(q / N); for (let c = 0; c < N; c++) if (!cell[at(r, c)]) cell[at(r, c)] = 2; }
  return { cell, wrong: -1 };
}
const S = boardState();
const placedCount = S.cell.filter((v) => v === 1).length;

// The crown, in a 100 × 100 box: band, three points with pearls, a gleam.
function crown(x, y, size, { fill = "url(#gold)", ink = "#3a2604", glow = 0, ghost = false } = {}) {
  const g = s("g", { transform: `translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})` });
  if (glow > 0) g.append(s("circle", { cx: 50, cy: 54, r: 70, fill: "url(#halo)", opacity: glow }));
  const body = "M14 76 L8 30 L32 50 L50 18 L68 50 L92 30 L86 76 Z";
  const band = "M14 78 H86 V92 H14 Z";
  if (ghost) {
    g.append(s("path", { d: body + band, fill: "rgb(255 255 255 / 0.12)", stroke: "#ffffff", "stroke-width": 6, "stroke-dasharray": "10 7", "stroke-linejoin": "round", opacity: 0.85 }));
    return g;
  }
  g.append(s("path", { d: body, fill, stroke: ink, "stroke-width": 6, "stroke-linejoin": "round" }));
  g.append(s("path", { d: band, fill, stroke: ink, "stroke-width": 6, "stroke-linejoin": "round" }));
  for (const [cx, cy] of [[8, 28], [50, 15], [92, 28]]) g.append(s("circle", { cx, cy, r: 8, fill: "#fff6dc", stroke: ink, "stroke-width": 5 }));
  g.append(s("path", { d: "M22 70 L19 44 L33 56", fill: "none", stroke: "#fffbe8", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.75 }));
  return g;
}

function drawBoard(w, hgt) {
  const view = zoom ? { r0: 2, c0: 0, n: 6 } : { r0: 0, c0: 0, n: N };
  // Every level fills the width (12 px side margins, Joe 14 Dec 2026), and the board uses the height between the figure
  // and the controls too (round 3): the squares grow taller, up to 1.5 times their width, so the board stands up to 12 px
  // from the stage's top and bottom, centred, with the Logic gradient round it. Whole pixels; the rim takes the rest.
  const MARGIN = 12;
  const bw = w - 2 * MARGIN;
  const cw = Math.floor((bw - 10) / view.n);
  const rim = (bw - view.n * cw) / 2;
  const ch = Math.floor(Math.min((hgt - 2 * MARGIN - 2 * rim) / view.n, cw * 1.5));
  const c = Math.min(cw, ch); // the size crowns, marks and rings are drawn at
  const bh = view.n * ch + 2 * rim;
  const g = svgBoard(bw, bh,
    s("defs", {},
      s("linearGradient", { id: "tray", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#2a3a66" }), s("stop", { offset: 1, "stop-color": "#121b36" })),
      s("linearGradient", { id: "sheen", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
      s("linearGradient", { id: "gold", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff0b8" }), s("stop", { offset: 0.45, "stop-color": "#f2c75c" }), s("stop", { offset: 1, "stop-color": "#b8841f" })),
      s("linearGradient", { id: "red", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffc2cb" }), s("stop", { offset: 1, "stop-color": "#e0284a" })),
      s("linearGradient", { id: "flashgold", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.5, "stop-color": "#ffe48a" }), s("stop", { offset: 1, "stop-color": "#e0a92e" })),
      s("radialGradient", { id: "burst" }, s("stop", { offset: 0, "stop-color": "#fff8d6", "stop-opacity": 1 }), s("stop", { offset: 0.55, "stop-color": "#ffd66b", "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": "#ffb400", "stop-opacity": 0 })),
      s("radialGradient", { id: "halo" }, s("stop", { offset: 0, "stop-color": "#fff3c2", "stop-opacity": 0.95 }), s("stop", { offset: 1, "stop-color": "#ffd66b", "stop-opacity": 0 })),
    ),
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 12, fill: "url(#tray)" }),
    s("rect", { x: 0.5, y: 0.5, width: bw - 1, height: bh - 1, rx: 12, fill: "none", stroke: "rgb(255 255 255 / 0.14)" }),
  );
  const inView = (r, col) => r >= view.r0 && r < view.r0 + view.n && col >= view.c0 && col < view.c0 + view.n;
  const X = (col) => rim + (col - view.c0) * cw;
  const Y = (r) => rim + (r - view.r0) * ch;
  // The win: rows light in turn, then the payoff once the last row is lit (P): every crown flashes gold together and a band of
  // light sweeps across the board. Nothing is washed over the regions at the end, so the board never ends paler.
  const rowGlow = (r) => (win ? span(t, 0.15 + r * 0.14, 0.4 + r * 0.14) : 0);
  const P = 0.3 + N * 0.14;
  const flash = win ? span(t, P, P + 0.1) * (1 - span(t, P + 0.18, P + 0.6)) : 0;
  const sweep = win ? (t - P - 0.05) / 0.75 : -1;
  // tiles: the region's lit face, a ledge, a light across the top (a win never washes over them)
  for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
    if (!inView(r, col)) continue;
    const reg = B.regions[at(r, col)];
    const x = X(col), y = Y(r);
    const tile = s("g", { "data-cell": at(r, col) });
    tile.append(s("rect", { x, y, width: cw, height: ch, fill: DEEP[reg % 10] }));
    tile.append(s("rect", { x: x + 1.5, y: y + 1.5, width: cw - 3, height: ch - 4.5, rx: 3, fill: FACE[reg % 10] }));
    tile.append(s("rect", { x: x + 2.5, y: y + 2.5, width: cw - 5, height: (ch - 5) * 0.42, rx: 2.5, fill: "url(#sheen)" }));
        g.append(tile);
  }
  // region edges: thick dark walls where two regions meet, so the shapes read without colour
  const wallW = Math.max(3, Math.min(5, c * 0.09));
  const walls = [];
  for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
    if (!inView(r, col)) continue;
    const reg = B.regions[at(r, col)];
    if (col + 1 < N && inView(r, col + 1) && B.regions[at(r, col + 1)] !== reg) walls.push(`M${X(col + 1)} ${Y(r)}V${Y(r) + ch}`);
    if (r + 1 < N && inView(r + 1, col) && B.regions[at(r + 1, col)] !== reg) walls.push(`M${X(col)} ${Y(r + 1)}H${X(col) + cw}`);
  }
  g.append(s("path", { d: walls.join(""), stroke: "#0a1022", "stroke-width": wallW, "stroke-linecap": "square", fill: "none" }));
  g.append(s("rect", { x: rim - 1, y: rim - 1, width: view.n * cw + 2, height: view.n * ch + 2, fill: "none", stroke: "#0a1022", "stroke-width": wallW }));
  // the clash: a red link between the two touching crowns
  if (loss && S.wrong >= 0) {
    const p = (q) => [X(q % N) + cw / 2, Y(Math.floor(q / N)) + ch / 2];
    for (const mate of [...SOL].filter((q) => S.cell[q] === 1 && near(q, S.wrong))) {
      const [x1, y1] = p(S.wrong), [x2, y2] = p(mate);
      g.append(s("line", { x1, y1, x2, y2, stroke: "var(--jz-loss)", "stroke-width": Math.max(4, c * 0.1), "stroke-linecap": "round", opacity: span(t, 0.05, 0.3) }));
    }
  }
  // marks and crowns
  for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
    if (!inView(r, col)) continue;
    const q = at(r, col);
    const cx = X(col) + cw / 2, cy = Y(r) + ch / 2;
    const v = S.cell[q];
    if (v === 2) {
      const m = c * 0.1;
      g.append(s("path", { d: `M${cx - m} ${cy - m}L${cx + m} ${cy + m}M${cx + m} ${cy - m}L${cx - m} ${cy + m}`, stroke: "#1b2340", "stroke-width": Math.max(2, c * 0.05), "stroke-linecap": "round", opacity: 0.45 }));
    } else if (v === 1) {
      const isWrong = q === S.wrong;
      const clashMate = loss && S.wrong >= 0 && near(q, S.wrong);
      if (isWrong || clashMate) g.append(s("circle", { cx, cy, r: c * 0.44, fill: "none", stroke: "var(--jz-loss)", "stroke-width": Math.max(3, c * 0.07), opacity: span(t, 0.05, 0.3) }));
      // the win: as the light reaches a row, its crowns flare (a halo, a gold ring round the square, the crown swelling a little)
      const lit = win ? rowGlow(r) : 0;
      if (lit > 0) g.append(s("rect", { x: X(col) + 2, y: Y(r) + 2, width: cw - 4, height: ch - 4, rx: 4, fill: "none", stroke: "#ffd66b", "stroke-width": Math.max(3, c * 0.08), opacity: lit }));
      // the payoff flash: a gold burst behind every crown at once, rays out, the crown bright white-gold for an instant
      if (flash > 0.01) {
        g.append(s("circle", { cx, cy, r: c * (0.5 + 0.35 * flash), fill: "url(#burst)", opacity: flash }));
        const rays = [];
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4, r1 = c * 0.38, r2 = c * (0.42 + 0.16 * flash);
          rays.push(`M${cx + r1 * Math.cos(a)} ${cy + r1 * Math.sin(a)}L${cx + r2 * Math.cos(a)} ${cy + r2 * Math.sin(a)}`);
        }
        g.append(s("path", { d: rays.join(""), stroke: "#fff3c2", "stroke-width": Math.max(2, c * 0.05), "stroke-linecap": "round", opacity: flash }));
      }
      g.append(crown(cx, cy + c * 0.02, c * (0.7 + 0.08 * lit + 0.1 * flash), { fill: isWrong ? "url(#red)" : flash > 0.5 ? "url(#flashgold)" : "url(#gold)", ink: isWrong ? "#5a0616" : "#3a2604", glow: Math.min(1, lit + flash) }));
    } else if (loss && SOL.has(q) && t > 0.5) {
      // the solution, faintly, where a crown was missing
      const ghost = crown(cx, cy + c * 0.02, c * 0.62, { ghost: true });
      ghost.setAttribute("opacity", span(t, 0.5, 0.9));
      g.append(ghost);
    }
  }
  // the payoff sweep: a diagonal band of gold light crosses the board once (left to right) and is gone; the board keeps a
  // gold rim from the flash on, its finished look
  if (win && sweep > 0 && sweep < 1) {
    const x0 = -bw + sweep * 3 * bw;
    g.querySelector("defs").append(s("linearGradient", { id: "sweep", gradientUnits: "userSpaceOnUse", x1: x0, y1: 0, x2: x0 + bw, y2: bh * 0.5 },
      s("stop", { offset: 0.3, "stop-color": "#ffe9a6", "stop-opacity": 0 }),
      s("stop", { offset: 0.5, "stop-color": "#fff4cf", "stop-opacity": 0.8 }),
      s("stop", { offset: 0.7, "stop-color": "#ffe9a6", "stop-opacity": 0 })));
    g.append(s("rect", { x: rim, y: rim, width: view.n * cw, height: view.n * ch, fill: "url(#sweep)", style: "mix-blend-mode: screen" }));
  }
  if (win) {
    const rimLit = span(t, P, P + 0.3);
    if (rimLit > 0) g.append(s("rect", { x: 2, y: 2, width: bw - 4, height: bh - 4, rx: 11, fill: "none", stroke: "url(#gold)", "stroke-width": 4, opacity: rimLit }));
  }
  // the close-up's edges: the board runs on past the window
  if (zoom) {
    const fade = (x, y, w2, h2, dir) => s("rect", { x, y, width: w2, height: h2, fill: `url(#fade-${dir})` });
    g.querySelector("defs").append(
      s("linearGradient", { id: "fade-b", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#121b36", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#121b36", "stop-opacity": 0.85 })),
      s("linearGradient", { id: "fade-r", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#121b36", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#121b36", "stop-opacity": 0.85 })),
      s("linearGradient", { id: "fade-t", x1: 0, y1: 1, x2: 0, y2: 0 }, s("stop", { offset: 0, "stop-color": "#121b36", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#121b36", "stop-opacity": 0.85 })),
    );
    g.append(fade(rim, rim, view.n * cw, ch * 0.35, "t"), fade(rim, bh - rim - ch * 0.35, view.n * cw, ch * 0.35, "b"), fade(bw - rim - cw * 0.35, rim, cw * 0.35, view.n * ch, "r"));
  }
  const wrap = h("div", { class: "board", "data-cell-px": String(c), "data-cell-h": String(ch), style: { width: bw + "px", height: bh + "px", filter: grey ? "grayscale(1)" : undefined } }, g);
  return wrap;
}

function figure() {
  const n = win ? GOAL : placedCount;
  const cls = "n" + (win ? " done" : loss ? " bad" : "");
  const icon = s("svg", { width: 34, height: 34, viewBox: "0 0 100 100" },
    s("defs", {}, s("linearGradient", { id: "fg", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff0b8" }), s("stop", { offset: 1, "stop-color": "#c8922a" }))),
    s("path", { d: "M14 76 L8 30 L32 50 L50 18 L68 50 L92 30 L86 76 Z M14 80 H86 V92 H14 Z", fill: "url(#fg)", stroke: "#3a2604", "stroke-width": 6, "stroke-linejoin": "round" }));
  const parts = [icon, h("span", { class: cls }, String(n), h("i", {}, ` / ${GOAL}`)), h("span", { class: "lbl" }, "crowns")];
  const out = [h("div", { class: "fig" }, ...parts)];
  // Hard and Expert: whole board | close-up, two 44 px buttons at the row's right (the same row at every level)
  if (level === "hard" || level === "expert") {
    const grid = s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("path", { d: "M3 3h16v16H3zM3 8.3h16M3 13.6h16M8.3 3v16M13.6 3v16", fill: "none", stroke: "currentColor", "stroke-width": 1.8 }));
    const lens = s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("circle", { cx: 9.5, cy: 9.5, r: 6.5, fill: "none", stroke: "currentColor", "stroke-width": 2.2 }), s("path", { d: "M14.5 14.5 20 20M7 9.5h5M9.5 7v5", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(h("div", { class: "zoomsw", role: "group", "aria-label": "Board view" },
      h("div", { class: "zb" + (zoom ? "" : " on"), role: "button", "aria-label": "Whole board" }, grid),
      h("div", { class: "zb" + (zoom ? " on" : ""), role: "button", "aria-label": "Close-up" }, lens)));
  }
  return out;
}

let t = 99;
page((state, tt) => {
  t = tt;
  const goal = K === 2 ? "Two crowns in every row, column and region, never touching" : "One crown in every row, column and region, never touching";
  return {
    name: "Crowns",
    level,
    goal,
    timer: loss ? 0 : win ? 0.42 : 0.62,
    info: figure(),
    board: (w, hh) => drawBoard(w, hh),
    dock: () => win ? [result(true, "Solved", "48 s left, no wrong crowns", "+196")]
      : loss ? [result(false, "Out of time", "Crowns touching", "+66")]
      : [undoReset()],
  };
});
