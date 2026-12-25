// title: Codebreaker (mockup)
// captions: {"start":"A brass board in a walnut case: the code under a locked lid, an empty ledger, the glass-peg tray under the thumb (ghost thumb, 48 px keys).","play-a":"Two tries in: a gold bead is right place, a gold ring right colour in the wrong place, an engraved dash nothing.","play-b":"Five tries in, nine seconds left: tray notes (a long-press) strike out the three colours the rows rule out and tick the three they prove are in.","win":"Cracked on try 5, level with par: the padlock springs, the lid swings up and the winning row lights gold.","loss":"Out of tries: the padlock stays shut under a red light, the lid is forced to show the code.","reveal":"The answer on the one board: the code, and every peg marked with a bead (right place) or a ring (wrong place); pegs not in the code turn smoky.","easy":"Easy: 3 pegs, 4 colours, no repeats, 7 tries.","normal":"Normal: 4 pegs, 6 colours, repeats, 8 tries.","hard":"Hard: 5 pegs, 7 colours, 9 tries.","expert":"Expert: 6 pegs, 8 colours, 9 tries: the tray takes two rows so every key stays 44 px or more."}
// Round 3 (premium pass). The board is a Blender render (src/3d/codebreaker.py): a brushed-brass ledger set in a walnut case,
// refractive glass pegs with their shape etched into the glass, gold beads and rings for the marks, engraved dashes, engraved
// row numbers, and a hinged lid with a padlock over the code. The page lays the board out in screen px on the brass (z = 0)
// and writes it to window.__spec3d; the .py renders it with an orthographic camera tilted TILT degrees from straight down,
// so a point on the brass lands on the same px and a peg's top sits z × sin(TILT) higher. The key's words are SVG over the
// render. In the app the 3D engine would draw the same models live with three.js (docs/three-engine.md).
// Marks are told apart by shape alone (bead, ring, dash), all in one gold; every peg carries an etched shape, so colour is
// never the only signal. New this round: tray notes (long-press a colour to strike it out or mark it in), drawn in Play 2
// and the clip. The suggested time-pressure bonus is dropped (see games/codebreaker.md).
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

const GLYPH_NAMES = ["circle", "square", "triangle", "diamond", "star", "plus", "hexagon", "cross"];
const TILT = 15; // degrees from straight down: the render's camera, and the page's rule for a peg's height on screen
// for the reveal only: which peg of a guess earned which mark (right place first, then wrong place left to right)
function perPeg(secret, guess, k) {
  const out = guess.map((v, i) => (v === secret[i] ? "hit" : null));
  const left = new Array(k).fill(0);
  secret.forEach((v, i) => { if (guess[i] !== v) left[v]++; });
  return out.map((o, i) => { if (o) return o; if (left[guess[i]] > 0) { left[guess[i]]--; return "near"; } return "none"; });
}

// layout, in screen px on the brass: the walnut case (F px), the lid's room at the top (the open lid stands up in it), the
// code row, the tries, and the key at the foot
function layout(L, w, h) {
  const R = L.tries + 1, keyH = 26, F = 7;
  const bw = Math.floor(Math.min(w - 16, 440));
  const rh = Math.min(58, Math.floor((h - 2 * F - keyH - 6) / (R + 0.3)));
  const LR = Math.round(rh * 0.3);
  const idxW = 28, padX = F + 6;
  const mr = Math.max(5.5, Math.min(8.5, rh * 0.19));
  const cols = Math.ceil(L.n / 2), mstep = mr * 2 + 5;
  const fbW = cols * mstep + 6;
  const pegArea = bw - 2 * padX - idxW - fbW - 6;
  const d = Math.floor(Math.min(rh - 5, 46, pegArea / L.n - 3));
  const gap = Math.min(d * 0.5, (pegArea - L.n * d) / L.n);
  const pegsW = L.n * d + (L.n - 1) * gap;
  const gx = padX + idxW + (pegArea - pegsW) / 2;
  const fx = bw - padX - fbW + 4;
  const y0 = F + LR;
  const bh = y0 + R * rh + 6 + keyH + F;
  return { R, rh, d, gap, gx, fx, mr, mstep, cols, bw, bh, padX, idxW, keyH, F, LR, y0, pegsW };
}

// st: { secret, rows: [{ g, fb, k? (0..1 drop-in), mk? (0..n marks shown) }], cur: [ci], curK: [scale], finish, reveal, lid (0..1 open) }
// returns the 3D scene spec (window.__spec3d) for the render
function scene(L, st, X) {
  const fin = st.finish, open = st.lid ?? (fin || st.reveal ? 1 : 0);
  const sp = { game: "codebreaker", file: st.file, bw: X.bw, bh: X.bh, tilt: TILT, F: X.F, light: fin === "win" ? "win" : fin === "loss" ? "loss" : st.reveal ? "reveal" : "play",
    rows: [], slots: [], pegs: [], marks: [], pits: [], key: [], inlays: [], pads: [], hi: null };
  sp.plate = [X.F, X.y0 - 4, X.bw - X.F, X.bh - X.F];
  // the code row and its lid, the padlock at its left
  const cy = X.y0 + X.rh / 2;
  sp.lid = { x0: X.gx - 7, x1: X.gx + X.pegsW + 7, y0: X.y0 + 3, y1: X.y0 + X.rh - 3, open: +open.toFixed(3) };
  const lockOpen = (fin === "win" || st.reveal) ? clamp((open - 0.2) / 0.6, 0, 1) : 0;
  sp.lock = { x: X.padX + X.idxW / 2, y: cy, sz: Math.min(28, X.rh - 8), open: +lockOpen.toFixed(3), red: fin === "loss" };
  for (let i = 0; i < L.n; i++) {
    const x = X.gx + i * (X.d + X.gap) + X.d / 2;
    sp.slots.push([x, cy, X.d]);
    if (st.secret && open > 0) sp.pegs.push([x, cy, X.d, st.secret[i], 1, 0]);
  }
  const winRow = fin === "win" ? st.rows.length - 1 : -1;
  for (let t = 0; t < L.tries; t++) {
    const y = X.y0 + (t + 1) * X.rh, my = y + X.rh / 2;
    const row = st.rows[t], isCur = !fin && !st.reveal && t === st.rows.length;
    sp.rows.push([X.padX + X.idxW / 2 - 2, my, String(t + 1), isCur || t === winRow ? 1 : 0]);
    if (isCur) sp.hi = { y0: y + 2, y1: y + X.rh - 2, kind: "cur" };
    if (t === winRow) sp.hi = { y0: y + 2, y1: y + X.rh - 2, kind: "win" };
    const truth = st.reveal && row ? perPeg(st.secret, row.g, L.k) : null;
    for (let i = 0; i < L.n; i++) {
      const x = X.gx + i * (X.d + X.gap) + X.d / 2;
      sp.slots.push([x, my, X.d]);
      if (row) {
        sp.pegs.push([x, my, X.d, row.g[i], +(row.k ?? 1).toFixed(3), truth && truth[i] === "none" ? 1 : 0]);
        if (truth && truth[i] !== "none") { sp.pads.push([x + X.d * 0.47, my + X.d * 0.4, Math.max(4.5, X.d * 0.15) * 1.6]); sp.marks.push([x + X.d * 0.47, my + X.d * 0.4, Math.max(4.5, X.d * 0.15), truth[i], 1]); }
      } else if (isCur && st.cur[i] != null) sp.pegs.push([x, my, X.d, st.cur[i], +(st.curK ? st.curK[i] : 1).toFixed(3), 0]);
    }
    sp.inlays.push([X.fx - 6, y + 3, X.fx + X.cols * X.mstep + 1, y + X.rh - 3]);
    const shown = row ? (row.mk ?? L.n) : 0;
    for (let i = 0; i < L.n; i++) {
      const mx = X.fx + (i % X.cols) * X.mstep + X.mr, mmy = my + (Math.floor(i / X.cols) - 0.5) * X.mstep;
      const kind = row ? (i < row.fb[0] ? "hit" : i < row.fb[0] + row.fb[1] ? "near" : "none") : null;
      const k = clamp(shown - i, 0, 1);
      if (kind && k > 0) sp.marks.push([mx, mmy, X.mr, kind, +(kind === "none" ? 1 : 0.4 + 0.6 * ease(k)).toFixed(3)]);
      else sp.pits.push([mx, mmy, X.mr * 0.45]);
    }
  }
  // the key at the foot: the same three marks, engraved on a strip (the words are drawn over the render)
  const ky = X.bh - X.F - X.keyH / 2 - 1, segW = (X.bw - 2 * X.F - 12) / 3;
  ["hit", "near", "none"].forEach((k, i) => sp.key.push([X.F + 6 + i * segW + 14, ky, 6.5, k, 1]));
  sp.keyStrip = [X.F + 4, X.bh - X.F - X.keyH - 2, X.bw - X.F - 4, X.bh - X.F - 2];
  return sp;
}

function ledger(L, st, w, hh) {
  const X = layout(L, w, hh);
  const sp = scene(L, st, X);
  window.__spec3d = sp;
  const wrap = h("div", { class: "board cb3", style: { width: X.bw + "px", height: X.bh + "px" } });
  wrap.append(h("img", { class: "art", src: st.file, alt: "", style: { position: "absolute", inset: "0", width: "100%", height: "100%", borderRadius: "14px", display: "block" } }));
  const svg = svgEl(X.bw, X.bh, "");
  Object.assign(svg.style, { position: "absolute", inset: "0", display: "block" });
  wrap.append(svg);
  svg.append(s("rect", { x: 0.5, y: 0.5, width: X.bw - 1, height: X.bh - 1, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 }));
  // the key's words, over the engraved strip
  const segW = (X.bw - 2 * X.F - 12) / 3;
  ["right place", "wrong place", "not in code"].forEach((txt, i) => svg.append(s("text", { x: X.F + 6 + i * segW + 26, y: sp.key[i][1] + 4.5, "font-size": 12, "font-weight": 700, fill: "#f2d9a0" }, txt)));
  if (st.finish === "win" || st.reveal || st.finish === "loss") {
    const won = st.finish !== "loss", open = sp.lid.open;
    svg.append(s("text", { x: X.bw - X.padX - 2, y: X.y0 + X.rh / 2 + 5, "text-anchor": "end", "font-size": 13, "font-weight": 900, "letter-spacing": 1, fill: won ? "#ffe6a8" : "#ffb0bb", opacity: open, style: "paint-order: stroke", stroke: "rgb(30 16 4 / 0.8)", "stroke-width": 3 }, "CODE"));
  }
  return wrap;
}

// the colour tray: glass-peg keys (rendered sprites), one row up to 7 colours, two rows of 4 at 8 (every key 44 px or
// more wide). notes: per colour null | "out" (struck through, dimmed) | "in" (a gold tick: known to be in the code)
function tray(L, pressed, dim, notes, ends) {
  const perRow = L.k > 7 ? 4 : L.k, rows = [];
  for (let r0 = 0; r0 < L.k; r0 += perRow) {
    const row = h("div", { class: "row", style: { justifyContent: "center", gap: "6px", opacity: dim ? 0.35 : 1 } });
    for (let i = r0; i < Math.min(L.k, r0 + perRow); i++) {
      const on = pressed === i, note = notes && notes[i];
      const cell = h("div", { class: "cbkey", style: { flex: "1 1 0", height: "50px", borderRadius: "13px", position: "relative", background: on ? "linear-gradient(180deg, #3a3020, #221a0e)" : "linear-gradient(180deg, #2b2216, #17120a)", boxShadow: on ? "0 0 0 2px #22e4ff, 0 2px 0 #050302" : "0 4px 0 #050302, inset 0 1px 0 rgb(255 226 170 / 0.16)", border: "1px solid rgb(226 192 122 / 0.28)", display: "grid", placeItems: "center", minWidth: "44px", maxWidth: L.k > 7 ? "none" : "78px", transform: on ? "translateY(2px)" : "" } });
      cell.append(h("img", { src: `assets/3d/codebreaker/peg-${i}.webp`, alt: "", style: { width: "40px", height: "40px", display: "block", opacity: note === "out" ? 0.3 : 1 } }));
      if (note === "out") cell.append(s("svg", { width: 44, height: 44, viewBox: "0 0 44 44", style: "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)" }, s("path", { d: "M9 35 35 9", stroke: "#ff8a9a", "stroke-width": 3.2, "stroke-linecap": "round" })));
      if (note === "in") cell.append(s("svg", { width: 18, height: 18, viewBox: "0 0 18 18", style: "position:absolute;right:3px;top:3px" }, s("circle", { cx: 9, cy: 9, r: 8, fill: "#e2c07a", stroke: "#3a2a10", "stroke-width": 1 }), s("path", { d: "M5 9.2 7.8 12 13 6.4", fill: "none", stroke: "#1b1206", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" })));
      row.append(cell);
    }
    if (ends) row.append(ends[r0 / perRow]);
    rows.push(row);
  }
  return rows;
}

const CB_MOTIF = '<circle cx="5" cy="9" r="3.6" fill="currentColor"/><circle cx="14" cy="9" r="3.6" fill="currentColor"/><circle cx="23" cy="9" r="3.6" fill="currentColor"/>' +
  '<circle cx="8" cy="20" r="3.2" fill="currentColor"/><circle cx="20" cy="20" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>';

// the clip: Normal, three tries on the board; a long-press strikes a colour out; try 4 is placed peg by peg and checked,
// then try 5 cracks it, the padlock springs and the lid swings up
const CLIP = { note: 0.25, place4: [0.75, 1.15, 1.55, 1.95], check4: 2.55, marks4: 2.75, place5: [3.65, 4.05, 4.45, 4.85], check5: 5.45, marks5: 5.65, lid: 6.55, plaque: 7.2 };
const q20 = (v) => Math.round(v * 20) / 20; // clip animation values step once a frame (so equal frames share one render)
function clipState(L, t) {
  const g = dealGame(L, { min: 5, max: 5 });
  const C = CLIP, rows = g.rows.slice(0, 3).map((r) => ({ ...r }));
  const pop = (t0) => clamp((t - t0) / 0.2, 0, 1);
  const easeK = (k) => (k <= 0 ? 0 : 0.55 + 0.45 * ease(k) + Math.sin(k * Math.PI) * 0.15);
  let cur = [], curK = [], pressed = null, checkOn = false;
  const stepRow = (ri, place, check, marks) => {
    if (t < check + 0.05) {
      place.forEach((p, i) => { if (t >= p) { cur[i] = g.rows[ri].g[i]; curK[i] = q20(easeK(pop(p))); if (t < p + 0.25) pressed = g.rows[ri].g[i]; } });
      if (t >= check - 0.25) checkOn = true;
      return false;
    }
    rows.push({ ...g.rows[ri], mk: q20(clamp((t - marks) / 0.15, 0, L.n)) });
    cur = []; curK = [];
    return true;
  };
  if (stepRow(3, C.place4, C.check4, C.marks4)) stepRow(4, C.place5, C.check5, C.marks5);
  const done = t >= C.lid;
  const st = { secret: g.secret, rows, cur, curK, finish: done ? "win" : null, lid: done ? q20(ease((t - C.lid) / 0.5)) : 0 };
  if (t >= C.plaque) st.plaque = true;
  // the notes: a colour every row so far has shown out of the code is struck through by a long-press at the start
  const out = trayNotes(g, L, 3);
  st.notes = t >= C.note + 0.4 ? out : {};
  st.press = t >= C.note && t < C.note + 0.5 ? +Object.keys(out).find((k) => out[k] === "out") : null;
  return { st, pressed, checkOn };
}
// tray notes, exactly as the rows prove them: every code that fits all the marks so far is listed; a colour in none of
// them is "out" (struck through), a colour in all of them is "in" (gold tick). A player makes these by long-press.
function trayNotes(g, L, k) {
  const rows = g.rows.slice(0, k), fits = [];
  const c = new Array(L.n).fill(0);
  for (let idx = 0; idx < Math.pow(L.k, L.n); idx++) {
    let v = idx;
    for (let i = 0; i < L.n; i++) { c[i] = v % L.k; v = Math.floor(v / L.k); }
    if (!L.rep && new Set(c).size < L.n) continue;
    if (rows.every((q) => { const f = score(c, q.g, L.k); return f[0] === q.fb[0] && f[1] === q.fb[1]; })) fits.push(c.slice());
  }
  const notes = {};
  for (let col = 0; col < L.k; col++) {
    const n = fits.filter((f) => f.includes(col)).length;
    if (n === 0) notes[col] = "out"; else if (n === fits.length) notes[col] = "in";
  }
  return notes;
}
const key3d = (sp) => JSON.stringify({ ...sp, file: null });
function clipFile(L, t, X) {
  const i0 = clamp(Math.round(t * 20), 0, 159), k = key3d(scene(L, clipState(L, i0 / 20).st, X));
  for (let i = 0; i <= i0; i++) if (key3d(scene(L, clipState(L, i / 20).st, X)) === k) return `.cache/3d/codebreaker/clip/f${String(i).padStart(4, "0")}.jpg`;
}

page({
  kind: "puzzle",
  cat: "logic",
  motif: CB_MOTIF,
  render(state, t) {
    const lvKey = isLevel(state) ? state : "normal";
    const L = LV[lvKey];
    let st, timer = 0.66, secs, pressed = null, checkOn = false, notes = null, press = null;
    if (state === "start") { st = { rows: [], cur: [] }; timer = 1; }
    else if (state === "play-a") { const g = dealGame(L, { min: 5, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0], g.rows[2].g[1]] }; pressed = g.rows[2].g[1]; }
    else if (state === "play-b") {
      const g = dealGame(L, { min: 6, max: 8 }); st = { secret: g.secret, rows: g.rows.slice(0, 5), cur: g.rows[5].g.slice(0, L.n - 1) }; timer = 0.08; secs = 9;
      notes = trayNotes(g, L, 5); // what the first five rows prove
    }
    else if (state === "win" || state === "reveal") { const g = dealGame(L, { min: 5, max: 5 }); st = { secret: g.secret, rows: g.rows, cur: [], finish: state === "win" ? "win" : null, reveal: state === "reveal" }; timer = 0.48; }
    else if (state === "loss") { const g = dealGame(L, { min: 0, max: 0 }, "sloppy"); st = { secret: g.secret, rows: g.rows, cur: [], finish: "loss" }; timer = 0.04; secs = 4; }
    else if (state === "clip") { const c = clipState(L, t); st = c.st; pressed = c.pressed; checkOn = c.checkOn; notes = st.notes; press = st.press; timer = 0.62 - t * 0.012; }
    else { const g = dealGame(L, { min: 4, max: 9 }); st = { secret: g.secret, rows: g.rows.slice(0, 2), cur: [g.rows[2].g[0]] }; }
    const used = st.rows.length;
    const board = (w, hgt) => {
      const X = layout(L, w, hgt);
      st.file = state === "clip" ? clipFile(L, t, X) : `assets/3d/codebreaker/${state}-${X.bw}x${X.bh}.webp`;
      return ledger(L, st, w, hgt);
    };

    if (state === "reveal") {
      return {
        name: "Codebreaker",
        reveal: {
          score: 196, title: "Cracked", sub: `${used} tries, 41 s`, mode: "Practice · Normal",
          left: `${L.n} pegs · ${L.k} colours`, right: `${used} tries · par ${L.par}`,
          board,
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
      board,
      after: (stage, dock) => {
        // the ghost thumb (start) or the clip's long-press: a 44 px ring on a tray key, the thumb from the lower right
        const keys = dock.querySelectorAll(".cbkey");
        const target = state === "start" ? keys[Math.min(keys.length - 1, 4)] : press != null ? keys[press] : null;
        if (!target) return;
        dock.style.position = "relative";
        const dr = dock.getBoundingClientRect(), kr = target.getBoundingClientRect();
        const cx = kr.left + kr.width / 2 - dr.left, cy = kr.top + kr.height / 2 - dr.top;
        const g = s("svg", { width: dr.width, height: dr.height, viewBox: `0 0 ${dr.width} ${dr.height}`, style: "position:absolute;left:0;top:0;pointer-events:none;overflow:hidden" });
        const th = s("g", { transform: `translate(${cx.toFixed(1)} ${(cy + 4).toFixed(1)}) rotate(62)` });
        th.append(s("rect", { x: -14, y: -19, width: 150, height: 38, rx: 19, fill: "rgb(255 232 214 / 0.3)", stroke: "rgb(255 255 255 / 0.75)", "stroke-width": 1.4 }),
          s("rect", { x: -9, y: -12, width: 26, height: 24, rx: 10, fill: "rgb(255 255 255 / 0.24)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1 }));
        g.append(th, s("circle", { cx, cy, r: 22, fill: press != null ? "rgb(255 138 154 / 0.25)" : "none", stroke: "#fff", "stroke-width": 1.8, "stroke-dasharray": press != null ? "" : "5 4" }));
        dock.append(g);
      },
    };
    const finDock = () => [...tray(L, null, true), h("div", { class: "row" }, h("div", { class: "btn gold" }, "See the answer"))];
    if (st.finish === "win") {
      p.dock = finDock;
      if (state !== "clip" || st.plaque) p.run = { win: true, title: "Cracked on try " + used, sub: "level with par", score: "+196", y: 0.8 };
    } else if (st.finish === "loss") {
      p.dock = finDock;
      p.run = { win: false, title: "Out of tries", sub: "the code was under the lid", score: "+38", y: 0.62 };
    } else {
      const clear = (st2) => h("div", { class: "btn", style: st2 }, "Clear");
      const check = (st2) => h("div", { class: "btn gold", style: { ...st2, filter: checkOn ? "brightness(1.15)" : "", transform: checkOn ? "translateY(2px)" : "" } }, "Check");
      // Expert (8 colours): two rows of four keys, Clear and Check at the right end of each, under the thumb
      p.dock = L.k > 7 ? () => tray(L, pressed, false, notes, [clear({ flex: "1.15 1 0", height: "50px" }), check({ flex: "1.15 1 0", height: "50px" })])
        : () => [...tray(L, pressed, false, notes), h("div", { class: "row" }, clear({}), check({ flex: "2 1 0" }))];
    }
    return p;
  },
});
