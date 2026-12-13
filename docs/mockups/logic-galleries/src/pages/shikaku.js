// title: Shikaku (mockup)
// Shikaku as cards on a felt table: every rectangle you draw is laid as a playing card, its size the card's index.
// Easy 10 × 7, Normal 10 × 11, Hard 10 × 13, Expert 10 × 15 (instructions.ts). Puzzles are drawn from a seeded
// rectangle split (uniqueness not checked: mockup boards).
const LV = { easy: { rows: 7, seed: 11, maxA: 8 }, normal: { rows: 11, seed: 23, maxA: 10 }, hard: { rows: 13, seed: 37, maxA: 12 }, expert: { rows: 15, seed: 41, maxA: 14 } };
const COLS = 10;
// card trims: touching cards never share one
const TRIM = ["#c8324a", "#2b4fa8", "#1f8a5b", "#7b3fb0", "#c47a14"];

function split(rows, seed, maxA) {
  const r = rng(seed);
  const own = Array.from({ length: rows }, () => new Array(COLS).fill(-1));
  const rects = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    if (own[y][x] !== -1) continue;
    // the widest run of free squares to the right
    let maxW = 0; while (x + maxW < COLS && own[y][x + maxW] === -1) maxW++;
    let best = null;
    for (let tries = 0; tries < 30 && !best; tries++) {
      const w = 1 + Math.floor(r() * Math.min(maxW, 5));
      const hh = 1 + Math.floor(r() * Math.min(rows - y, 5));
      const a = w * hh;
      if (a < 2 || a > maxA || (a < 4 && tries < 26)) continue;
      let ok = true;
      for (let yy = y; yy < y + hh && ok; yy++) for (let xx = x; xx < x + w; xx++) if (own[yy][xx] !== -1) { ok = false; break; }
      if (ok) best = { x, y, w, h: hh };
    }
    if (!best) best = maxW >= 2 ? { x, y, w: 2, h: 1 } : y + 1 < rows && own[y + 1][x] === -1 ? { x, y, w: 1, h: 2 } : { x, y, w: 1, h: 1 };
    const id = rects.length;
    for (let yy = best.y; yy < best.y + best.h; yy++) for (let xx = best.x; xx < best.x + best.w; xx++) own[yy][xx] = id;
    const cx = best.x + Math.floor(r() * best.w), cy = best.y + Math.floor(r() * best.h);
    rects.push({ ...best, a: best.w * best.h, cx, cy });
  }
  // trims: greedy colouring so touching cards differ
  rects.forEach((q, i) => {
    const used = new Set();
    rects.forEach((o, j) => {
      if (j >= i) return;
      const touch = q.x <= o.x + o.w && o.x <= q.x + q.w && q.y <= o.y + o.h && o.y <= q.y + q.h && !((q.x === o.x + o.w || o.x === q.x + q.w) && (q.y === o.y + o.h || o.y === q.y + q.h));
      if (touch) used.add(o.trim);
    });
    q.trim = [0, 1, 2, 3, 4].find((k) => !used.has(k)) ?? i % 5;
  });
  return rects;
}

// the Logic diamond as a card pip
const pip = (x, y, r, fill) => s("polygon", { points: `${x},${y - r} ${x + r * 0.72},${y} ${x},${y + r} ${x - r * 0.72},${y}`, fill });

function card(q, c, ox, oy, { lift = 0, gold = 0, wrong = false, alpha = 1 } = {}) {
  const g = 3;
  const x = ox + q.x * c + g / 2, y = oy + q.y * c + g / 2 - lift, w = q.w * c - g, hh = q.h * c - g;
  const trim = gold > 0.5 ? "#b8892e" : TRIM[q.trim];
  const big = Math.min(c * 0.62, 26);
  const idx = Math.max(11, Math.min(c * 0.36, 15));
  const out = s("g", { opacity: alpha },
    s("rect", { x: x + 1.5, y: y + 3 + lift * 0.6, width: w, height: hh, rx: 6, fill: "rgb(0 0 0 / 0.38)" }),
    s("rect", { x, y, width: w, height: hh, rx: 6, fill: gold > 0.5 ? "url(#cardGold)" : "url(#cardFace)", stroke: "#d9cba8", "stroke-width": 1 }),
    s("rect", { x: x + 3.5, y: y + 3.5, width: w - 7, height: hh - 7, rx: 3.5, fill: "none", stroke: trim, "stroke-width": 1.6, opacity: 0.9 }),
    // the index top-left (cards two squares or more each way): the card's size and a diamond pip
    q.w > 1 && q.h > 1 && s("text", { x: x + 7, y: y + 6 + idx * 0.85, "font-size": idx, "font-weight": 800, fill: trim }, q.a),
    q.w > 1 && q.h > 1 && pip(x + 7 + idx * 0.32, y + 10 + idx * 1.35, idx * 0.3, trim),
    // the size, large, where its number sat
    s("text", { x: ox + (q.cx + 0.5) * c, y: oy + (q.cy + 0.5) * c - lift + big * 0.35, "font-size": big, "font-weight": 800, "text-anchor": "middle", fill: trim }, q.a),
    // a soft light across the face
    s("rect", { x: x + 1, y: y + 1, width: w - 2, height: Math.min(hh * 0.45, 26), rx: 5, fill: "url(#cardSheen)" }),
  );
  if (wrong) out.append(
    s("circle", { cx: x + w - 10, cy: y + 10, r: 8, fill: "var(--jz-loss)" }),
    s("path", { d: `M${x + w - 13} ${y + 7}l6 6m0-6l-6 6`, stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" }),
  );
  return out;
}

// an unplaced number: a poker chip on the felt
function chip(q, c, ox, oy, hint) {
  const cx = ox + (q.cx + 0.5) * c, cy = oy + (q.cy + 0.5) * c, r = c * 0.4;
  const fs = Math.max(12, Math.min(c * 0.44, 18));
  return s("g", {},
    s("circle", { cx, cy: cy + 1.5, r, fill: "rgb(0 0 0 / 0.4)" }),
    s("circle", { cx, cy, r, fill: hint ? "#e9fff8" : "#f4ecd8", stroke: hint ? "var(--category-logic)" : "#8a1f2f", "stroke-width": r * 0.28, "stroke-dasharray": `${r * 0.42} ${r * 0.36}` }),
    s("circle", { cx, cy, r: r * 0.68, fill: "none", stroke: "rgb(0 0 0 / 0.15)", "stroke-width": 1 }),
    s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: "#1b1b24" }, q.a),
  );
}

function table(state, t, w, hgt) {
  const L = LV[state] || LV.normal;
  const rows = L.rows;
  const rects = split(rows, L.seed, L.maxA);
  const rail = 10;
  const c = cellFor(COLS, rows, w, hgt, { pad: 8, max: 46, min: 26, extraW: 2 * rail, extraH: 2 * rail });
  const bw = COLS * c + 2 * rail, bh = rows * c + 2 * rail;
  const ox = rail, oy = rail;
  const defs = s("defs", {},
    s("radialGradient", { id: "felt", cx: "50%", cy: "40%", r: "75%" }, s("stop", { offset: "0", "stop-color": "#1f7a58" }), s("stop", { offset: "1", "stop-color": "#0c3a2b" })),
    s("linearGradient", { id: "rail", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#7a4a26" }), s("stop", { offset: "1", "stop-color": "#3d2311" })),
    s("linearGradient", { id: "cardFace", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fffaf0" }), s("stop", { offset: "1", "stop-color": "#efe5cd" })),
    s("linearGradient", { id: "cardGold", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff3cf" }), s("stop", { offset: "0.5", "stop-color": "#f4d98e" }), s("stop", { offset: "1", "stop-color": "#e2c07a" })),
    s("linearGradient", { id: "cardSheen", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": 0 })),
    s("pattern", { id: "weave", width: 4, height: 4, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 4L4 0", stroke: "rgb(255 255 255 / 0.035)", "stroke-width": 1 })),
  );
  const g = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 14, fill: "url(#rail)" }),
    s("rect", { x: 1.5, y: 1.5, width: bw - 3, height: bh - 3, rx: 13, fill: "none", stroke: "rgb(255 220 170 / 0.25)" }),
    s("rect", { x: ox, y: oy, width: COLS * c, height: rows * c, rx: 6, fill: "url(#felt)" }),
    s("rect", { x: ox, y: oy, width: COLS * c, height: rows * c, rx: 6, fill: "url(#weave)" }),
  );
  // stitched grid: a dot at every inner crossing
  for (let y = 1; y < rows; y++) for (let x = 1; x < COLS; x++) g.append(s("circle", { cx: ox + x * c, cy: oy + y * c, r: 1.3, fill: "rgb(255 255 255 / 0.22)" }));

  const win = state === "win", loss = state === "loss";
  // how many cards are down in each state (a level frame is mid-solve)
  const placed = win || loss ? rects.length : Math.round(rects.length * ({ easy: 0.5, normal: 0.45, hard: 0.4, expert: 0.35 }[state] ?? 0.45));
  const order = rects.map((q, i) => i).sort((a, b) => rects[a].y - rects[b].y || rects[a].x - rects[b].x);
  const down = new Set(order.slice(0, placed));
  if (loss) for (const k of order.slice(-Math.ceil(rects.length * 0.3))) down.delete(k);
  const wrongOne = loss ? order[Math.floor(order.length * 0.3)] : -1;

  rects.forEach((q, i) => { if (!down.has(i)) g.append(chip(q, c, ox, oy, false)); });

  if (loss) {
    // time's up: the missing cards appear as dashed outlines with their size, then the wrong one is marked
    const k = span(t, 0.2, 0.9);
    rects.forEach((q, i) => {
      if (down.has(i)) return;
      g.append(s("rect", { x: ox + q.x * c + 2, y: oy + q.y * c + 2, width: q.w * c - 4, height: q.h * c - 4, rx: 6, fill: "rgb(255 90 110 / 0.10)", stroke: "var(--jz-loss)", "stroke-width": 2, "stroke-dasharray": "6 4", opacity: k }));
    });
  }
  // dealt cards; on a win they lift one after another in reading order and turn gold, a ripple across the table
  order.forEach((i, n) => {
    if (!down.has(i)) return;
    const q = rects[i];
    if (win) {
      const at = 0.05 + (n / order.length) * 0.9;
      const lift = Math.sin(Math.PI * clamp((t - at) / 0.35, 0, 1)) * 6;
      g.append(card(q, c, ox, oy, { lift, gold: t >= at + 0.12 ? 1 : 0 }));
    } else g.append(card(q, c, ox, oy, { wrong: i === wrongOne && t > 0.6 }));
  });

  // a card being drawn: the drag's outline, green because its size matches the one number inside
  if (!win && !loss) {
    const q = rects[order[placed]];
    if (q) {
      g.append(s("rect", { x: ox + q.x * c + 1.5, y: oy + q.y * c + 1.5, width: q.w * c - 3, height: q.h * c - 3, rx: 6, fill: "rgb(22 195 91 / 0.18)", stroke: "#3ee080", "stroke-width": 2.5 }));
      g.append(s("circle", { cx: ox + (q.x + q.w) * c - 2, cy: oy + (q.y + q.h) * c - 2, r: 9, fill: "rgb(255 255 255 / 0.85)", stroke: "#3ee080", "stroke-width": 2 }));
    }
  }

  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (win && t >= 1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1, 1.3) } }, "Table cleared", h("small", {}, `${rects.length} cards, every square covered`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, `${rects.length - down.size} cards short`)));
  return { el: wrap, total: rects.length, placed: down.size };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let info = { total: 0, placed: 0 };
  const n = split(LV.normal.rows, LV.normal.seed, LV.normal.maxA).length;
  return {
    name: "Shikaku",
    level,
    goal: "Cut the grid into rectangles, one number each",
    timer: state === "loss" ? 0 : state === "win" ? 0.41 : 0.66,
    board: (w, hh) => { const b = table(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every square covered", `${n} cards, 38 s left`, "+186")
      : state === "loss" ? result(false, "Out of time", `${Math.ceil(n * 0.3)} cards short, the gaps outlined`, "+72")
      : undoReset([h("div", { class: "btn quiet", "data-counter": "" })]),
    after: () => { const el = document.querySelector("[data-counter]"); if (el) el.textContent = `Cards ${info.placed} / ${info.total}`; },
  };
});
