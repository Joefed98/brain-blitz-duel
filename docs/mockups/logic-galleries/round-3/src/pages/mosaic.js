// title: Mosaic (mockup)
// Mosaic (nonogram), round 2 (round 3: grown to the width): today's green glazed tiles and cream wells, the board growing with the level; a filled
// tile stands proud and glossy over a flat sunken well (Joe: tell them apart at a glance), a crossed-out well carries a
// bold brick-red ×, and a line that matches its numbers dims its clue. The
// solution is a small picture per level that fills in full colour on a win.
// Easy 5 × 5, Normal 8 × 8, Hard 9 wide × 11, Expert 9 wide × 14 (instructions.ts and the audit's cell counts).
const PIC = {
  easy: { name: "A heart", rows: ["rr.rr", "rrrrr", "rrrrr", ".rrr.", "..r.."] },
  normal: { name: "A cat", rows: ["o......o", "oo....oo", "oooooooo", "okooooko", "oooppooo", ".oowwoo.", "..oooo..", "...oo..."] },
  hard: { name: "A house", rows: ["....s....", "...sss...", "..sssss..", ".sssssss.", "sssssssss", ".wwwwwww.", ".wbwwwbw.", ".wbwwwbw.", ".wwwdwww.", ".wwwdwww.", "ggggggggg"] },
  expert: { name: "A rocket", rows: ["....r....", "...rrr...", "...rwr...", "..wwwww..", "..wbbbw..", "..wbbbw..", "..wwwww..", "..wwwww..", ".rwwwwwr.", "rrwwwwwrr", "rr.www.rr", "r..y.y..r", "...yoy...", "....o...."] },
};
const PAL = { r: "#e8425a", o: "#f39a2b", p: "#ff9fb0", w: "#f4f1ea", k: "#1b1f2e", s: "#c0503a", b: "#4fb3ff", d: "#8a5a2b", g: "#3cc47c", y: "#ffd24a" };
const LVSEED = { easy: 3, normal: 7, hard: 13, expert: 19 };

function runs(line) {
  const out = []; let n = 0;
  for (const v of line) { if (v) n++; else if (n) { out.push(n); n = 0; } }
  if (n) out.push(n);
  return out.length ? out : [0];
}
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : state === "cross" ? "normal" : "hard";
  const P = PIC[level];
  const sol = P.rows.map((r) => [...r].map((ch) => ch !== "."));
  const rows = sol.length, cols = sol[0].length;
  const rowClues = sol.map(runs);
  const colClues = [...Array(cols)].map((_, x) => runs(sol.map((r) => r[x])));
  const maxRC = Math.max(...rowClues.map((c) => c.length));
  const maxCC = Math.max(...colClues.map((c) => c.length));
  // the player's marks: 1 filled, 2 crossed
  const r = rng(LVSEED[level]);
  const mark = sol.map((row) => row.map(() => 0));
  const win = state === "win", loss = state === "loss";
  const fillShare = win ? 1 : loss ? 0.5 : state === "cross" ? 0.5 : { easy: 0.3, normal: 0.3, hard: 0.3, expert: 0.25 }[level];
  for (let y = 0; y < rows; y++) {
    // whole lines get solved first, as a person does: filled and crossed out
    if (r() < fillShare) { for (let x = 0; x < cols; x++) mark[y][x] = sol[y][x] ? 1 : r() < 0.85 ? 2 : 0; continue; }
    // the rest: the overlap a long run is sure to cover (filled from logic, not guessed), on some lines only
    if (r() < 0.45) continue;
    let x = 0;
    for (const n of rowClues[y]) {
      if (!n) break;
      while (!sol[y][x]) x++;
      const total = rowClues[y].reduce((a, b) => a + b, 0) + rowClues[y].length - 1;
      const slack = cols - total;
      for (let k = slack; k < n; k++) if (sol[y][x + k]) mark[y][x + k] = 1;
      x += n;
    }
  }
  const wrong = [];
  if (loss) {
    // two tiles glazed that should have stayed bare
    let k = 0;
    for (let y = 2; y < rows && k < 2; y += 3) for (let x = 0; x < cols && k < 2; x++) if (!sol[y][x]) { mark[y][x] = 1; wrong.push([x, y]); k++; break; }
  }
  if (win) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) mark[y][x] = sol[y][x] ? 1 : 2;

  // sizes (round 3, Joe: the board sat small): the row-clue gutter only as wide as its clues, the side margins trimmed
  // to the frame's own 5 px, and the clue numbers grown with the tiles (15 → 22 px), so the tiles take every pixel of
  // width a square tile can.
  const fitFs = (fs) => {
    const cw = fs * 0.95, ch = fs * 1.13, leftW = maxRC * cw + 8, topH = maxCC * ch + 8;
    const c = Math.floor(clamp(Math.min((w - 6 - leftW) / cols, (hgt - 12 - topH) / rows), 24, 160));
    return { fs, cw, ch, leftW, topH, c };
  };
  let F = fitFs(15);
  for (let fs = 22; fs > 15; fs--) { const k = fitFs(fs); if (fs <= k.c * 0.34) { F = k; break; } }
  const clueFs = F.fs, cw = F.cw, ch = F.ch, leftW = F.leftW, topH = F.topH, c = F.c;
  const gw = cols * c, gh = rows * c;
  const bw = leftW + gw + 6, bh = topH + gh + 8;
  const ox = leftW, oy = topH;
  const defs = s("defs", {},
    s("linearGradient", { id: "well", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#d9d2c1" }), s("stop", { offset: 1, "stop-color": "#ece6d8" })),
    s("linearGradient", { id: "wellShade", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0.28 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0 })),
    s("linearGradient", { id: "glaze", x1: 0, y1: 0, x2: 0.4, y2: 1 }, s("stop", { offset: 0, "stop-color": "#6fe3c2" }), s("stop", { offset: 0.55, "stop-color": "#2fbf98" }), s("stop", { offset: 1, "stop-color": "#1a9677" })),
    s("linearGradient", { id: "gloss", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
  );
  const svg = svgBoard(bw, bh, defs);
  // the frame the tiles sit in
  svg.append(s("rect", { x: ox - 5, y: oy - 5, width: gw + 10, height: gh + 10, rx: 9, fill: "#a99f8a", stroke: "color-mix(in srgb, var(--category-logic) 50%, #1b2438)", "stroke-width": 1.5 }));
  svg.append(s("rect", { x: ox - 1, y: oy - 1, width: gw + 2, height: gh + 2, rx: 4, fill: "#b8ae98" }));

  const rowMet = sol.map((row, y) => eq(runs(mark[y].map((m) => m === 1)), rowClues[y]));
  const colMet = [...Array(cols)].map((_, x) => eq(runs(mark.map((row) => row[x] === 1)), colClues[x]));
  // clues: row clues right-aligned at the left, column clues stacked on top; a met line dims
  rowClues.forEach((cl, y) => cl.forEach((n, i) => svg.append(s("text", { x: ox - 9 - (cl.length - 1 - i) * cw, y: oy + y * c + c / 2 + clueFs * 0.36, "font-size": clueFs, "font-weight": 800, "text-anchor": "end", fill: rowMet[y] ? "#5d6788" : "#eef2ff" }, n))));
  colClues.forEach((cl, x) => cl.forEach((n, i) => svg.append(s("text", { x: ox + x * c + c / 2, y: oy - 9 - (cl.length - 1 - i) * ch, "font-size": clueFs, "font-weight": 800, "text-anchor": "middle", fill: colMet[x] ? "#5d6788" : "#eef2ff" }, n))));
  // a faint band behind every other clue line helps the eye along a row
  for (let y = 0; y < rows; y += 2) svg.insertBefore(s("rect", { x: 2, y: oy + y * c, width: leftW - 8, height: c, rx: 4, fill: "rgb(255 255 255 / 0.04)" }), svg.firstChild.nextSibling);

  const sweepAt = (x, y) => 0.1 + ((x + y) / (cols + rows)) * 0.9;
  // round 2 (Joe: filled and empty were hard to tell apart): an empty square is a flat, sunken cream well; a filled one
  // is today's green glazed tile standing proud of it, glossy, with a hard shadow. Different in colour, height and shine.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const px = ox + x * c, py = oy + y * c, m = mark[y][x];
    const g = Math.max(1.5, c * 0.04);
    const colourOn = win && t >= sweepAt(x, y) && sol[y][x];
    // the well (always there, under a tile)
    const wellFade = win && !sol[y][x] ? span(t, sweepAt(x, y), sweepAt(x, y) + 0.3) : 0;
    svg.append(s("rect", { x: px + g, y: py + g, width: c - 2 * g, height: c - 2 * g, rx: 3, fill: "url(#well)" }));
    svg.append(s("rect", { x: px + g, y: py + g, width: c - 2 * g, height: Math.max(3, c * 0.12), rx: 3, fill: "url(#wellShade)" }));
    if (wellFade) svg.append(s("rect", { x: px + g, y: py + g, width: c - 2 * g, height: c - 2 * g, rx: 3, fill: "#20283c", opacity: wellFade * 0.85 }));
    if (m === 1) {
      const col = colourOn ? PAL[P.rows[y][x]] : null;
      const i = c * 0.07; // the tile is a little smaller than its well and stands up out of it
      const tx = px + g + i * 0.5, ty = py + g + i * 0.2, ts = c - 2 * g - i;
      svg.append(s("rect", { x: tx + 1, y: ty + 3, width: ts, height: ts, rx: 4, fill: "rgb(0 0 0 / 0.45)" }));
      svg.append(s("rect", { x: tx, y: ty + 2, width: ts, height: ts, rx: 4, fill: col ? "rgb(0 0 0 / 0.35)" : "#0f6b55" }));
      svg.append(s("rect", { x: tx, y: ty, width: ts, height: ts, rx: 4, fill: col || "url(#glaze)" }));
      svg.append(s("rect", { x: tx + 2, y: ty + 1.5, width: ts - 4, height: ts * 0.34, rx: 3, fill: "url(#gloss)" }));
      svg.append(s("circle", { cx: tx + ts * 0.25, cy: ty + ts * 0.22, r: Math.max(1.5, ts * 0.06), fill: "#fff", opacity: 0.7 }));
    } else if (m === 2 && !win) {
      const k = c * 0.24;
      svg.append(s("path", { d: `M${px + c / 2 - k} ${py + c / 2 - k}L${px + c / 2 + k} ${py + c / 2 + k}M${px + c / 2 + k} ${py + c / 2 - k}L${px + c / 2 - k} ${py + c / 2 + k}`, stroke: "#b23a2e", "stroke-width": Math.max(3, c * 0.1), "stroke-linecap": "round" }));
    }
    // loss: the true picture shows faintly where tiles are missing
    if (loss && m !== 1 && sol[y][x]) svg.append(s("rect", { x: px + c * 0.2, y: py + c * 0.2, width: c * 0.6, height: c * 0.6, rx: 3, fill: PAL[P.rows[y][x]], opacity: 0.5 * span(t, 0.1, 0.6) }));
  }
  // the guide lines every five tiles
  for (let x = 5; x < cols; x += 5) svg.append(s("path", { d: `M${ox + x * c} ${oy}v${gh}`, stroke: "#c0503a", "stroke-width": 2 }));
  for (let y = 5; y < rows; y += 5) svg.append(s("path", { d: `M${ox} ${oy + y * c}h${gw}`, stroke: "#c0503a", "stroke-width": 2 }));
  // loss: the wrong tiles ringed red with a cross
  if (loss) for (const [x, y] of wrong) {
    const cx = ox + (x + 0.5) * c, cy = oy + (y + 0.5) * c, rr = c * 0.42;
    svg.append(s("circle", { cx, cy, r: rr, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 3, opacity: span(t, 0.4, 0.8) }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  const bannerTop = oy + gh / 2 + "px";
  if (win && t >= 1.15) wrap.append(h("div", { class: "banner", style: { top: bannerTop, background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.15, 1.4) } }, P.name + "!", h("small", {}, "In full colour")));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: bannerTop, background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "The picture, shown faintly")));
  const met = rowMet.filter(Boolean).length + colMet.filter(Boolean).length;
  return { el: wrap, met, lines: rows + cols, c };
}

// the dock's Fill / Cross switch: icons of the two marks themselves
function markBtn(kind, on) {
  const icon = kind === "fill"
    ? s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("rect", { x: 2, y: 4, width: 18, height: 17, rx: 3, fill: "#0f6b55" }), s("rect", { x: 2, y: 2, width: 18, height: 17, rx: 3, fill: "#2fbf98" }), s("rect", { x: 4, y: 3.5, width: 14, height: 5, rx: 2, fill: "#fff", opacity: 0.4 }))
    : s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("rect", { x: 2, y: 2, width: 18, height: 18, rx: 3, fill: "#f4ecd8" }), s("path", { d: "M7 7l8 8M15 7l-8 8", stroke: "#b23a2e", "stroke-width": 3, "stroke-linecap": "round" }));
  return h("div", { class: "btn" + (on ? " on" : "") }, icon, kind === "fill" ? "Fill" : "Cross");
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : state === "cross" ? "normal" : "hard";
  let info = { met: 0, lines: 0 };
  return {
    name: "Mosaic",
    level,
    goal: "Fill tiles so every line matches its numbers",
    timer: state === "loss" ? 0 : state === "win" ? 0.38 : 0.64,
    board: (w, hh) => { const b = board(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every line matches", "31 s left", "+188")
      : state === "loss" ? result(false, "Out of time", "2 wrong tiles, 4 lines short", "+58")
      : [h("div", { class: "row" }, markBtn("fill", state !== "cross"), markBtn("cross", state === "cross"), h("div", { class: "btn sm", style: { flex: "0 0 52px" } }, ICON.undo()), h("div", { class: "btn sm", style: { flex: "0 0 52px" } }, ICON.reset()))],
    info: [h("span", { class: "chip", "data-met": "" }, "Lines")],
    after: () => { const el = document.querySelector("[data-met]"); if (el) el.replaceChildren("Lines matched ", h("b", {}, `${info.met} / ${info.lines}`)); },
  };
});
