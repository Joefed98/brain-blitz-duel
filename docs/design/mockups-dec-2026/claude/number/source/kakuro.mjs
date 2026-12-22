import { readFileSync } from "node:fs";
import { Art, TOP, circle, g, line, path, rect, text } from "./kit.mjs";

const DEALS = JSON.parse(readFileSync(new URL("./deals.json", import.meta.url))).kakuro;

/** The three palettes. sq: a square, run: a square of the chosen run, sel: the chosen square. */
export const PALETTES = {
  green: { bg: ["#1E6A57", "#12463F"], frame: "#0B2E27", clue: "#1B5A47", block: "#113F34", across: "#FFF7E0", down: "#A9E8C4", cut: "#0B2E27", sq: "#FFF9EA", run: "#FFEDB5", sel: "#FFCB45", ink: "#12342B", note: "#3E6B5C", key: "#0F3A33", ledge: "#0A2A25", keyInk: "#FFF7E0", tool: "#2A7A66", badge: "#FFCB45", badgeInk: "#12342B", accent: "#FFCB45", chip: "#0F3A33" },
  navy: { bg: ["#3D63A8", "#24427C"], frame: "#0C1738", clue: "#1B2B5E", block: "#121E47", across: "#FFFFFF", down: "#A9C8FF", cut: "#0C1738", sq: "#FFFFFF", run: "#FFF0C2", sel: "#FFC83D", ink: "#13204A", note: "#4A5C92", key: "#14224F", ledge: "#0C1738", keyInk: "#FFFFFF", tool: "#35559B", badge: "#FFC83D", badgeInk: "#13204A", accent: "#FFC83D", chip: "#14224F" },
  charcoal: { bg: ["#4A5158", "#30353B"], frame: "#15181B", clue: "#2A2F34", block: "#1D2125", across: "#FFFDF7", down: "#5EE6D0", cut: "#15181B", sq: "#FFFDF7", run: "#CFF5EC", sel: "#2FD3BA", ink: "#1D2125", note: "#5B676D", key: "#22272B", ledge: "#15181B", keyInk: "#FFFDF7", tool: "#525B63", badge: "#2FD3BA", badgeInk: "#15181B", accent: "#2FD3BA", chip: "#22272B" },
};
const PICK = "navy";

/** The runs of a deal: each clue's squares. */
function runsOf(p) {
  const N = p.size, white = new Set(p.white), runs = [];
  for (const c of p.clues) for (const dir of ["right", "down"]) {
    if (!c[dir]) continue;
    const step = dir === "right" ? 1 : N, cells = [];
    for (let i = c.cell + step; white.has(i) && (dir === "down" || Math.floor(i / N) === Math.floor(c.cell / N)); i += step) cells.push(i);
    runs.push({ clue: c.cell, dir, sum: c[dir], cells });
  }
  return runs;
}

export function layout(w, h, N) {
  const tall = h > 700, key = 60, gap = 8, bottom = tall ? 22 : 12;
  const rows = tall ? 3 : 2, padH = rows * key + (rows - 1) * gap;
  const padY = h - bottom - padH, room = padY - TOP;
  const cw = (w - 12) / N, ch = Math.min(cw * (tall ? 1.2 : 1), (room - 24) / N);
  return { tall, key, gap, rows, padY, padH, cw, ch, x: 6, y: TOP + (room - ch * N) / 2 - (tall ? 0 : 2) };
}

const spark = (x, y, r, c, o = 1) => path(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, c, { opacity: o });

/**
 * One screen. `s`: { fill: {cell: digit}, notes: {cell: [digits]}, sel, clue (a tapped clue's run, its sets below), gold: [run index…],
 * now: the run turning gold, fell: {cell: 0–1} (digits dropping out), inked: only these cells stay inked, quiet: the pad at rest }
 */
function screen(w, h, deal, s, palette = PICK) {
  const C = PALETTES[palette], p = DEALS[deal], N = p.size, L = layout(w, h, N), a = new Art(w, h);
  const { cw, ch, x, y } = L, white = new Set(p.white), clues = new Map(p.clues.map((c) => [c.cell, c])), runs = runsOf(p);
  const at = (i) => [x + (i % N) * cw, y + Math.floor(i / N) * ch];
  const goldCells = new Set(), goldClues = new Set();
  for (const r of s.gold ?? []) { runs[r].cells.forEach((c) => goldCells.add(c)); goldClues.add(`${runs[r].clue}${runs[r].dir}`); }
  const run = s.clue !== undefined ? runs[s.clue] : null, inRun = new Set(run?.cells ?? []);
  a.add(rect(0, 0, w, h, 0, a.lin([[0, C.bg[0]], [1, C.bg[1]]])));

  // The grid: flat cells on one dark plate, 1 px apart.
  a.add(rect(x - 3, y - 3, cw * N + 6, ch * N + 6, 12, C.frame));
  const inner = [];
  for (let i = 0; i < N * N; i++) {
    const [cx, cy] = at(i), clue = clues.get(i);
    if (white.has(i)) {
      const fill = i === s.sel ? C.sel : inRun.has(i) ? C.run : C.sq;
      inner.push(rect(cx + 1, cy + 1, cw - 2, ch - 2, 3, fill));
      continue;
    }
    inner.push(rect(cx + 1, cy + 1, cw - 2, ch - 2, 3, clue ? C.clue : C.block));
    if (!clue) continue;
    inner.push(line(cx + 2, cy + 2, cx + cw - 2, cy + ch - 2, C.cut, 1.5));
    const size = Math.min(20, cw * 0.31), dim = (dir) => (s.dimClues?.has(`${i}${dir}`) ? 0.45 : 1);
    const ink = (dir, base) => (goldClues.has(`${i}${dir}`) ? "#FFD04A" : run && run.clue === i && run.dir === dir ? C.accent : base);
    const big = (dir) => (s.now?.some((r) => runs[r].clue === i && runs[r].dir === dir) ? 1.3 : 1);
    if (clue.right) inner.push(text(cx + cw - 7, cy + size * 0.5 + 8, clue.right, size * big("right"), ink("right", C.across), { a: "end", opacity: dim("right") }));
    if (clue.down) inner.push(text(cx + 7, cy + ch - size * 0.5 - 8, clue.down, size * big("down"), ink("down", C.down), { a: "start", opacity: dim("down") }));
  }
  a.add(g(inner));

  const big = Math.min(cw, ch) * 0.56;
  const popping = new Set((s.now ?? []).flatMap((r) => runs[r].cells));
  const goldInk = a.lin([[0, "#F6BE2C"], [0.5, "#DB9A08"], [1, "#B87403"]]);
  for (const [k, d] of Object.entries(s.fill ?? {})) {
    const i = Number(k), [cx, cy] = at(i), mx = cx + cw / 2, my = cy + ch / 2, fall = s.fell?.[i];
    if (fall !== undefined) {
      if (fall < 1) a.add(g(text(mx, my + fall * ch * 0.34, d, big, C.ink, { transform: `rotate(${(i % 2 ? 1 : -1) * fall * 26} ${mx} ${my + fall * ch * 0.34})`, opacity: 0.75 * (1 - fall) + 0.1 }), { "data-ghost": 1 }));
      continue;
    }
    const gold = goldCells.has(i);
    const land = s.land === i;
    if (land) a.add(circle(mx, my, cw * 0.46, "none", { stroke: "#FFC83D", "stroke-width": 3, opacity: 0.9 }), circle(mx, my, cw * 0.6, "none", { stroke: "#FFC83D", "stroke-width": 1.5, opacity: 0.45 }));
    a.add(text(mx, my, d, big * (popping.has(i) ? 1.22 : gold ? 1.06 : 1), gold ? goldInk : C.ink));
    if (popping.has(i)) a.add(spark(mx + cw * 0.3, my - ch * 0.29, 8, "#FFB800"), spark(mx - cw * 0.32, my + ch * 0.27, 5, "#FFB800", 0.9));
  }
  for (const [k, list] of Object.entries(s.notes ?? {})) {
    const [cx, cy] = at(Number(k));
    for (const d of list) a.add(text(cx + cw * (0.22 + 0.28 * ((d - 1) % 3)), cy + ch * (0.23 + 0.27 * Math.floor((d - 1) / 3)), d, 14, C.note, { wt: 700 }));
  }

  // The tapped clue's possible sets, in the gap under the grid.
  if (s.sets) {
    const sh = 34, gridEnd = y + ch * N + 3, sy = gridEnd + (L.padY - gridEnd - sh) / 2, cwid = (w - 12 - 6 * (s.sets.length - 1)) / Math.max(s.sets.length, 3);
    const total = cwid * s.sets.length + 6 * (s.sets.length - 1);
    s.sets.forEach((set, k) => {
      const sx = (w - total) / 2 + k * (cwid + 6), step = Math.min(17, (cwid - 16) / set.length);
      a.add(rect(sx, sy, cwid, sh, 10, C.chip));
      set.forEach((d, j) => a.add(text(sx + cwid / 2 + (j - (set.length - 1) / 2) * step, sy + sh / 2, d, 17, C.keyInk, { wt: 700 })));
    });
  }

  // The pad: three rows of a phone's keys on a tall screen, last week's two rows on a short one.
  const pad = [], used = Object.values(s.fill ?? {});
  const key = (kx, ky, kw, kh, face, content, off) => pad.push(rect(kx, ky + 3, kw, kh, 12, C.ledge, { opacity: off ? 0.5 : 1 }), rect(kx, ky, kw, kh, 12, face, { opacity: off ? 0.5 : 1 }), content);
  const cols = L.tall ? 4 : 6, kw = (w - 12 - L.gap * (cols - 1)) / cols, kx = (c) => 6 + c * (kw + L.gap), ky = (r) => L.padY + r * (L.key + L.gap);
  for (let d = 1; d <= 9; d++) {
    const [r, c] = L.tall ? [Math.floor((d - 1) / 3), (d - 1) % 3] : d <= 5 ? [0, d - 1] : [1, d - 6];
    const sup = p.supply.find((q) => q.digit === d), out = sup?.copies === 0, left = sup ? sup.copies - used.filter((u) => u === d).length : null;
    const spent = !out && left === 0, mx = kx(c) + kw / 2, my = ky(r) + L.key / 2;
    key(kx(c), ky(r), kw, L.key, C.key, "", out || spent);
    pad.push(text(mx, my, d, 28, C.keyInk, { opacity: out || spent ? 0.42 : 1 }));
    if (out) pad.push(line(mx - 15, my + 13, mx + 15, my - 13, C.keyInk, 3, { "stroke-linecap": "round", opacity: 0.75 }));
    if (sup && !out) {
      const bx = kx(c) + kw - 13, by = ky(r) + 13;
      pad.push(circle(bx, by, 11, spent ? "#8A93A6" : C.badge), text(bx, by, left, 14, C.badgeInk, { wt: 900 }));
    }
  }
  const tool = (r, c, span, down, label) => {
    const W = kw * span + L.gap * (span - 1), H = L.key * down + L.gap * (down - 1);
    key(kx(c), ky(r), W, H, C.tool, text(kx(c) + W / 2, ky(r) + H / 2, label, 16, C.keyInk, { wt: 700 }));
  };
  if (L.tall) tool(0, 3, 1, 1, "Notes"), tool(1, 3, 1, 2, "Clear");
  else tool(0, 5, 1, 1, "Notes"), tool(1, 4, 2, 1, "Clear");
  a.add(g(pad, { opacity: s.quiet ? 0.45 : 1 }));
  return a;
}

const sol = (deal) => { const p = DEALS[deal]; return Object.fromEntries(p.white.map((c) => [c, p.solution[c]])); };
const only = (deal, cells) => { const all = sol(deal); return Object.fromEntries(cells.map((c) => [c, all[c]])); };
const NORMAL = "normal-42";
const MID = [8, 9, 10, 14, 15, 19, 20, 23, 25, 26, 32];
const mid = { fill: only(NORMAL, MID), notes: { 16: [7, 8], 31: [1, 3], 29: [6, 8] }, sel: 21, clue: runsOf(DEALS[NORMAL]).findIndex((r) => r.cells.includes(21) && r.dir === "right"), sets: [[1, 5, 7, 8, 9], [3, 4, 6, 8, 9], [3, 5, 6, 7, 9], [4, 5, 6, 7, 8]] };
const F = (deal, s, left, total = 120, palette) => (w, h) => ({ art: screen(w, h, deal, s, palette), time: { left, total } });

const R = runsOf(DEALS[NORMAL]).map((r, i) => ({ ...r, i })), full = sol(NORMAL);
/** Time ran out: two squares empty and a wrong pair; the runs that are right keep their ink. */
const lossFill = { ...only(NORMAL, [8, 9, 10, 14, 15, 16, 19, 20, 21, 23, 25, 26]), 28: 8, 32: 3 };
const right = R.filter((r) => r.cells.every((c) => lossFill[c] === full[c])), keep = new Set(right.flatMap((r) => r.cells));
const dimClues = new Set(R.filter((r) => !right.includes(r)).map((r) => `${r.clue}${r.dir}`));
const drop = (t) => Object.fromEntries(Object.keys(lossFill).map(Number).filter((c) => !keep.has(c)).map((c, k) => [c, Math.min(1, Math.max(0.08, t - k * 0.12))]));

export const FRAMES = {
  start: F(NORMAL, { sel: 8 }, 120),
  mid: F(NORMAL, mid, 71),
  "win-1": F(NORMAL, { fill: full, land: 31, gold: [0], now: [0], quiet: 1 }, 48),
  "win-2": F(NORMAL, { fill: full, gold: [0, 1, 2, 3, 4], now: [4], quiet: 1 }, 48),
  "win-3": F(NORMAL, { fill: full, gold: R.map((r) => r.i), now: R.map((r) => r.i), quiet: 1 }, 48),
  "loss-1": F(NORMAL, { fill: lossFill, quiet: 1 }, 0),
  "loss-2": F(NORMAL, { fill: lossFill, fell: drop(0.62), dimClues, quiet: 1 }, 0),
  "loss-3": F(NORMAL, { fill: lossFill, fell: drop(9), dimClues, quiet: 1 }, 0),
  easy: F("easy-42", { fill: only("easy-42", [7, 8, 12, 21]), sel: 16 }, 84),
  expert: F("expert-42", { fill: only("expert-42", [8, 9, 10, 11, 15, 16, 17, 18, 26, 27, 29, 30, 36, 37]), sel: 38, notes: { 33: [1, 3], 34: [6, 8] } }, 66),
  "palette-green": F(NORMAL, mid, 71, 120, "green"),
  "palette-navy": F(NORMAL, mid, 71, 120, "navy"),
  "palette-charcoal": F(NORMAL, mid, 71, 120, "charcoal"),
};
