/* Pattern galleries round 3: Chroma Lines (round 2's board; round 3 drops the pills: the win and loss are in the
   board). Round 2: Chroma Lines. Today's board (dark cells, grey blocked squares, 6×6 / 9×9 / 9×13) and
   today's glossy balls, joined with round 1's rings (the end ball sits in a ring of its colour) and round 1's two new
   squares, the bridge and the one-way. Boards are illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const q4 = (v) => Math.floor(v * 4) / 4;
  const key = (p) => p[0] + "," + p[1];

  // Today's ball colours (red, blue, green, yellow, purple, orange, teal, pink, white, grey, brown, lime, navy, tan).
  const INKS = ["#FF4D5E", "#3F8CFF", "#4FD15A", "#FFD23F", "#B266FF", "#FF8C2B", "#2EE6D6", "#FF6AD5", "#EEF2FA", "#9AA3B5",
    "#B0743A", "#C7F25B", "#2F5BE0", "#E3BE8E"];

  function backbite(cols, rows, seed, steps) {
    const r = rng(seed);
    let path = [];
    for (let y = 0; y < rows; y++) for (let k = 0; k < cols; k++) path.push([y % 2 ? cols - 1 - k : k, y]);
    for (let s = 0; s < steps; s++) {
      if (r() < 0.5) path.reverse();
      const end = path[path.length - 1];
      const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [end[0] + dx, end[1] + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows);
      const nb = nbs[Math.floor(r() * nbs.length)];
      const idx = path.findIndex((p) => key(p) === key(nb));
      if (idx === path.length - 2) continue;
      path = path.slice(0, idx + 1).concat(path.slice(idx + 1).reverse());
    }
    return path;
  }

  /* One cover of the grid by lines, then bridges (two lines' ends joined across a third line's straight square),
     blocked squares (a long line's last square taken out, today's grey blocks) and one-way squares. */
  function chromaTry(cols, rows, seed, pairs, bridges, blocks, oneways) {
    const r = rng(seed + 1);
    const path = backbite(cols, rows, seed, cols * rows * 50);
    const n0 = pairs + bridges, avg = path.length / n0;
    let lines = [], i = 0;
    for (let k = 0; k < n0; k++) {
      const left = n0 - k;
      let len = k === n0 - 1 ? path.length - i : Math.max(3, Math.round(avg + (r() - 0.5) * avg * 0.8));
      if (path.length - i - len < 3 * (left - 1)) len = path.length - i - 3 * (left - 1);
      lines.push(path.slice(i, i + len)); i += len;
    }
    if (lines.some((l) => l.length < 3)) return null;
    const bridgeCells = [];
    for (let bnum = 0; bnum < bridges; bnum++) {
      const owner = new Map();
      lines.forEach((ln, li) => ln.forEach((p, pi) => owner.set(key(p), [li, pi])));
      let done = false;
      for (const [li, ln] of shuffle(lines.map((l, k) => [k, l]), r)) {
        for (let pi = 1; pi < ln.length - 1 && !done; pi++) {
          const [a, x, c] = [ln[pi - 1], ln[pi], ln[pi + 1]];
          if (bridgeCells.some((q) => key(q) === key(x))) continue;
          const straightH = a[1] === c[1], straightV = a[0] === c[0];
          if (!straightH && !straightV) continue;
          const across = straightH ? [[x[0], x[1] - 1], [x[0], x[1] + 1]] : [[x[0] - 1, x[1]], [x[0] + 1, x[1]]];
          const ends = across.map((p) => owner.get(key(p)));
          if (ends.some((e) => !e)) continue;
          const [[pA, iA], [pB, iB]] = ends;
          if (pA === pB || pA === li || pB === li) continue;
          const LA = lines[pA], LB = lines[pB];
          const atEnd = (L, ii) => ii === 0 || ii === L.length - 1;
          if (!atEnd(LA, iA) || !atEnd(LB, iB)) continue;
          const A = iA === 0 ? LA.slice().reverse() : LA.slice();
          const B = iB === 0 ? LB.slice() : LB.slice().reverse();
          lines = lines.filter((_, k) => k !== pA && k !== pB).concat([A.concat([x], B)]);
          bridgeCells.push(x);
          done = true;
        }
        if (done) break;
      }
      if (!done) return null;
    }
    const isBridge = (p) => bridgeCells.some((q) => key(q) === key(p));
    // Blocked squares: the last square of a long line, never next to a bridge.
    const blocked = [];
    for (const ln of shuffle(lines.slice(), r)) {
      if (blocked.length >= blocks) break;
      if (ln.length < 5) continue;
      const end = ln[ln.length - 1], prev = ln[ln.length - 2];
      if (isBridge(prev) || bridgeCells.some((q) => Math.abs(q[0] - end[0]) + Math.abs(q[1] - end[1]) === 1)) continue;
      blocked.push(ln.pop());
    }
    if (blocked.length < blocks) return null;
    const oneway = [];
    for (const [li, ln] of shuffle(lines.map((l, k) => [k, l]), r)) {
      if (oneway.length >= oneways) break;
      if (ln.length < 6) continue;
      const pi = 2 + Math.floor(r() * (ln.length - 4));
      const [a, x, c] = [ln[pi - 1], ln[pi], ln[pi + 1]];
      if (isBridge(x) || isBridge(a) || isBridge(c)) continue;
      if (a[0] !== c[0] && a[1] !== c[1]) continue;
      oneway.push({ cell: x, dir: c[0] > a[0] ? "E" : c[0] < a[0] ? "W" : c[1] > a[1] ? "S" : "N", line: li });
    }
    if (oneway.length < oneways) return null;
    // Longest lines first, so the mid-play pictures show the long ones drawn.
    return { cols, rows, lines, bridges: bridgeCells, blocked, oneway };
  }
  function chromaLevel(cols, rows, seed, pairs, bridges, blocks, oneways) {
    for (let s2 = seed; s2 < seed + 400; s2++) {
      const lv = chromaTry(cols, rows, s2, pairs, bridges, blocks, oneways);
      if (lv) return lv;
    }
    throw new Error("chroma level " + cols + "×" + rows);
  }
  // Today's sizes and counts: Easy 6×6, 5 pairs; Normal 9×9, 12 pairs, 4 blocked; Expert 9×13, 14 pairs, 7 blocked.
  const CL = {
    easy: { ...chromaLevel(6, 6, 5, 5, 0, 0, 0), par: 5, moves: 2, time: 62, prog: 0.4 },
    normal: { ...chromaLevel(9, 9, 11, 12, 1, 4, 2), par: 12, moves: 5, time: 54, prog: 0.4 },
    expert: { ...chromaLevel(9, 13, 23, 14, 2, 7, 2), par: 14, moves: 6, time: 47, prog: 0.4 },
  };

  function defs(api, cell) {
    api.lin("cell", [[0, "#232a3c"], [1, "#12161f"]]);
    api.lin("cellEdge", [[0, "#ffffff", 0.14], [0.3, "#ffffff", 0], [1, "#000000", 0.5]]);
    api.lin("block", [[0, "#8790a2"], [0.45, "#5a6273"], [1, "#2f3440"]]);
    api.def(S("pattern", { id: `${api.id}-hatch`, width: 5, height: 5, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
      S("rect", { width: 2, height: 5, fill: "#000", opacity: 0.22 })));
    api.lin("deck", [[0, "#eef2f8"], [0.5, "#a7b0c3"], [1, "#59637a"]]);
    api.lin("plate", [[0, "#2c3757"], [1, "#151b31"]]);
    api.shadow("deckShadow", cell * 0.05, cell * 0.05, 0.75);
    api.inner("sunk", 1.5, 1.5, 0.8);
    api.glow("lineGlow", cell * 0.12, 1.4);
    api.shadow("ball", cell * 0.05, cell * 0.04, 0.7);
    api.glow("ringGlow", cell * 0.05, 1.2);
    INKS.forEach((ink, k) => api.rad(`ball${k}`, [[0, "#ffffff"], [0.18, mix(ink, "#ffffff", 0.45)], [0.6, ink], [1, mix(ink, "#000000", 0.55)]], 0.5, 0.5, 0.55, 0.36, 0.3));
  }
  function mix(a, b, t) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }

  // Today's balls carry a small mark so colours can be told apart without colour: a few plain shapes.
  function mark(k, cx, cy, s) {
    const d = "#0b0e16", o = 0.55;
    switch (k % 7) {
      case 0: return S("circle", { cx, cy, r: s * 0.32, fill: d, opacity: o });
      case 1: return S("rect", { x: cx - s * 0.28, y: cy - s * 0.28, width: s * 0.56, height: s * 0.56, rx: 1, fill: d, opacity: o });
      case 2: return S("path", { d: `M ${cx} ${cy - s * 0.36} L ${cx + s * 0.34} ${cy + s * 0.26} L ${cx - s * 0.34} ${cy + s * 0.26} Z`, fill: d, opacity: o });
      case 3: return S("path", { d: `M ${cx} ${cy - s * 0.38} L ${cx + s * 0.32} ${cy} L ${cx} ${cy + s * 0.38} L ${cx - s * 0.32} ${cy} Z`, fill: d, opacity: o });
      case 4: return S("path", { d: `M ${cx - s * 0.34} ${cy} H ${cx + s * 0.34} M ${cx} ${cy - s * 0.34} V ${cy + s * 0.34}`, stroke: d, "stroke-width": s * 0.16, opacity: o });
      case 5: return S("path", { d: `M ${cx - s * 0.28} ${cy - s * 0.28} L ${cx + s * 0.28} ${cy + s * 0.28} M ${cx + s * 0.28} ${cy - s * 0.28} L ${cx - s * 0.28} ${cy + s * 0.28}`, stroke: d, "stroke-width": s * 0.15, opacity: o });
      default: return S("rect", { x: cx - s * 0.36, y: cy - s * 0.1, width: s * 0.72, height: s * 0.2, rx: 1, fill: d, opacity: o });
    }
  }

  function bridgeGlyph(api, cell) {
    const g = S("g");
    g.append(S("rect", { x: cell * 0.1, y: cell * 0.1, width: cell * 0.8, height: cell * 0.8, rx: cell * 0.14, fill: api.ref("deck"), filter: api.ref("deckShadow") }));
    g.append(S("rect", { x: cell * 0.36, y: cell * 0.08, width: cell * 0.28, height: cell * 0.1, rx: 2, fill: "#05070d" }));
    g.append(S("rect", { x: cell * 0.36, y: cell * 0.82, width: cell * 0.28, height: cell * 0.1, rx: 2, fill: "#05070d" }));
    for (const yy of [0.2, 0.8]) g.append(S("line", { x1: cell * 0.16, y1: cell * yy, x2: cell * 0.84, y2: cell * yy, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1.6 }));
    return g;
  }
  function onewayGlyph(api, cell, dir, lit) {
    const g = S("g");
    const rot = { E: 0, S: 90, W: 180, N: 270 }[dir];
    if (!lit) g.append(S("rect", { x: cell * 0.08, y: cell * 0.08, width: cell * 0.84, height: cell * 0.84, rx: cell * 0.12, fill: api.ref("plate"), filter: api.ref("sunk") }));
    const arrows = S("g", { transform: `rotate(${rot} ${cell / 2} ${cell / 2})` });
    for (const k of [0, 1]) arrows.append(S("path", { d: `M ${cell * (0.3 + k * 0.2)} ${cell * 0.32} l ${cell * 0.16} ${cell * 0.18} l ${-cell * 0.16} ${cell * 0.18}`, fill: "none",
      stroke: lit ?? "#a9b8db", "stroke-width": Math.max(2, cell * 0.07), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: lit ? 1 : 0.85 }));
    g.append(arrows);
    return g;
  }

  function clBoard(d, cell, rim, state) {
    const W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    defs(api, cell);
    const root = api.root, anims = [];
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 8, fill: "#07090f", opacity: 0.75 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    const blockedKeys = new Set(d.blocked.map(key));
    const gap = Math.max(1.5, cell * 0.04), rr = cell * 0.12;
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      const t = S("g", { transform: at(x * cell, y * cell) });
      if (blockedKeys.has(key([x, y]))) {
        // Today's grey blocked square, raised and lit.
        t.append(S("rect", { x: gap, y: gap, width: cell - 2 * gap, height: cell - 2 * gap, rx: rr, fill: api.ref("block") }));
        t.append(S("rect", { x: gap, y: gap, width: cell - 2 * gap, height: cell - 2 * gap, rx: rr, fill: `url(#${api.id}-hatch)` }));
        t.append(S("rect", { x: gap + 0.5, y: gap + 0.5, width: cell - 2 * gap - 1, height: cell - 2 * gap - 1, rx: rr, fill: "none", stroke: "#fff", "stroke-opacity": 0.3 }));
      } else {
        t.append(S("rect", { x: gap, y: gap, width: cell - 2 * gap, height: cell - 2 * gap, rx: rr, fill: api.ref("cell") }));
        t.append(S("rect", { x: gap + 0.5, y: gap + 0.5, width: cell - 2 * gap - 1, height: cell - 2 * gap - 1, rx: rr, fill: "none", stroke: api.ref("cellEdge") }));
      }
      b.append(t);
    }
    const bridgeKeys = new Set(d.bridges.map(key));
    for (const o of d.oneway) b.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell) }, onewayGlyph(api, cell, o.dir)));
    // How far each line is drawn: complete, half or not started (longest lines drawn first in play).
    const order = d.lines.map((l, k) => k).sort((a, c) => d.lines[c].length - d.lines[a].length);
    const rank = new Map(order.map((li, k) => [li, k]));
    const n = d.lines.length, done = Math.floor(n * d.prog);
    const shown = d.lines.map((ln, li) => {
      const k = rank.get(li);
      if (state === "win") return ln.length;
      if (state === "loss") return k < n - 3 ? ln.length : k === n - 3 ? Math.ceil(ln.length * 0.6) : k === n - 2 ? Math.ceil(ln.length * 0.35) : 1;
      return k < done ? ln.length : k === done ? Math.ceil(ln.length * 0.55) : 1;
    });
    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    // Filled squares glow faintly in their line's colour (lit glass), so "fill every square" reads at a glance.
    const fills = S("g");
    b.append(fills);
    d.lines.forEach((ln, li) => ln.slice(0, shown[li]).forEach((p) => {
      if (bridgeKeys.has(key(p))) return;
      fills.append(S("rect", { x: p[0] * cell + gap, y: p[1] * cell + gap, width: cell - 2 * gap, height: cell - 2 * gap, rx: rr, fill: INKS[li % INKS.length], opacity: 0.16 }));
    }));
    if (state === "loss") {
      // The squares left empty when time ran out dim to a faint red, so the gap reads in the board itself.
      const empty = S("g");
      d.lines.forEach((ln, li) => ln.slice(Math.max(1, shown[li]), ln.length - 1).forEach((p) => {
        if (bridgeKeys.has(key(p))) return;
        empty.append(S("rect", { x: p[0] * cell + gap, y: p[1] * cell + gap, width: cell - 2 * gap, height: cell - 2 * gap, rx: rr, fill: "#FF3B5C" }));
      }));
      fills.append(empty);
      anims.push(() => empty.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.14 }, { opacity: 0.3, offset: 0.24 }, { opacity: 0.3, offset: 0.94 }, { opacity: 0, offset: 1 }], { duration: 4000, iterations: Infinity }));
    }
    const under = S("g"), decks = S("g"), over = S("g"), balls = S("g");
    b.append(under, decks, over, balls);
    // Win: each line lights in turn (longest first), then the whole board holds lit.
    const lightUp = (li, top) => {
      const t0 = 0.06 + 0.5 * (rank.get(li) / n);
      return [{ opacity: 0, offset: 0 }, { opacity: 0, offset: t0 }, { opacity: top, offset: t0 + 0.05 }, { opacity: top, offset: 0.94 }, { opacity: 0, offset: 1 }];
    };
    const drawLine = (ln, li, count, layer) => {
      const pts = ln.slice(0, count);
      if (pts.length < 2) return;
      const dd = pts.map((p, k) => `${k ? "L" : "M"} ${centre(p)[0]} ${centre(p)[1]}`).join(" ");
      const ink = INKS[li % INKS.length];
      const g = S("g");
      if (state === "win") {
        const glow = S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", filter: api.ref("lineGlow") });
        anims.push(() => glow.animate(lightUp(li, 0.85), { duration: 4000, iterations: Infinity }));
        g.append(glow);
      }
      g.append(S("path", { d: dd, stroke: "#000", "stroke-opacity": 0.5, "stroke-width": cell * 0.34, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: at(0, cell * 0.05) }));
      g.append(S("path", { d: dd, stroke: mix(ink, "#000000", 0.3), "stroke-width": cell * 0.3, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.22, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(S("path", { d: dd, stroke: "#fff", "stroke-opacity": 0.5, "stroke-width": cell * 0.06, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: at(-cell * 0.03, -cell * 0.045) }));
      layer.append(g);
    };
    d.lines.forEach((ln, li) => {
      const bi = ln.findIndex((p) => bridgeKeys.has(key(p)));
      // The line that crosses the bridge's deck lengthwise (rails along it) rides over; the other runs under.
      const vertAt = bi > 0 && ln[bi - 1][0] === ln[bi][0];
      drawLine(ln, li, shown[li], vertAt ? under : over);
    });
    for (const p of d.bridges) decks.append(S("g", { transform: at(p[0] * cell, p[1] * cell) }, bridgeGlyph(api, cell)));
    // Balls: today's glossy ball at the start; at the end the same ball in a ring of its colour (round 1's ring).
    d.lines.forEach((ln, li) => {
      const ink = INKS[li % INKS.length], k = li % INKS.length;
      const complete = shown[li] === ln.length;
      for (const [p, isEnd] of [[ln[0], false], [ln[ln.length - 1], true]]) {
        const [cx, cy] = centre(p);
        if (isEnd) {
          balls.append(S("circle", { cx, cy, r: cell * 0.4, fill: "#06080d", opacity: 0.55 }));
          balls.append(S("circle", { cx, cy, r: cell * 0.4, fill: "none", stroke: ink, "stroke-width": cell * 0.07, filter: complete && state !== "win" ? api.ref("ringGlow") : null }));
        }
        if (state === "win") {
          // Both ends flare in the line's colour as it lights.
          const fl = S("circle", { cx, cy, r: cell * 0.46, fill: ink, "fill-opacity": 0.25, stroke: ink, "stroke-width": cell * 0.08, filter: api.ref("ringGlow") });
          anims.push(() => fl.animate(lightUp(li, 1), { duration: 4000, iterations: Infinity }));
          balls.append(fl);
        }
        const rb = cell * (isEnd ? 0.27 : 0.33);
        const g = S("g", { filter: api.ref("ball") });
        g.append(S("circle", { cx, cy, r: rb, fill: api.ref(`ball${k}`) }));
        g.append(S("ellipse", { cx: cx - rb * 0.3, cy: cy - rb * 0.42, rx: rb * 0.42, ry: rb * 0.24, fill: "#fff", opacity: 0.7 }));
        g.append(mark(li, cx, cy + rb * 0.12, rb * 0.95));
        balls.append(g);
        if (state === "loss" && !complete) {
          // Time: the ends of every line not joined pulse red, three beats after the clock runs out.
          const pr = S("circle", { cx, cy, r: cell * 0.48, fill: "#FF5A6E", "fill-opacity": 0.3, stroke: "#FF5A6E", "stroke-width": Math.max(3, cell * 0.1), filter: api.ref("ringGlow"), class: "svgfx" });
          const kf = [{ opacity: 0, transform: "scale(0.8)", offset: 0 }, { opacity: 0, transform: "scale(0.8)", offset: 0.14 }];
          for (const a of [0.2, 0.45, 0.7]) kf.push({ opacity: 1, transform: "scale(1.1)", offset: a }, { opacity: 0.45, transform: "scale(0.94)", offset: a + 0.12 });
          kf.push({ opacity: 1, transform: "scale(1.06)", offset: 0.94 }, { opacity: 0, transform: "scale(0.8)", offset: 1 });
          kf.forEach((k) => (k.easing = "ease-in-out")); // per keyframe (an effect easing would bend the whole 4 s)
          anims.push(() => pr.animate(kf, { duration: 4000, iterations: Infinity }));
          balls.append(pr);
        }
      }
    });
    // A one-way square lights in its line's colour when the line runs through it the right way.
    for (const o of d.oneway) {
      const ln = d.lines[o.line];
      const pi = ln.findIndex((p) => key(p) === key(o.cell));
      if (pi > 0 && shown[o.line] > pi + 1) balls.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell) }, onewayGlyph(api, cell, o.dir, "#ffffff")));
    }
    const el = H("div", "");
    el.style.width = W + rim * 2 + "px"; el.style.height = Hh + rim * 2 + "px"; el.style.position = "relative";
    el.append(root);
    el.dataset.open = shown.filter((s2, li) => s2 < d.lines[li].length).length;
    requestAnimationFrame(() => anims.forEach((f) => f()));
    return el;
  }

  /* Layout: the board exactly today's width (W − 24); the figure and buttons fit the height left. When even a 48 px
     figure row and 44 px buttons leave too little (Expert 9×13 on a 375×667 phone), Undo and Reset move up beside the
     figure, so the board keeps today's width. */
  function fit(W, Hp, cols, rows) {
    const cell = q4((W - 24 - 6) / cols), rim = (W - 24 - cols * cell) / 2;
    for (const o of [{ figH: 64, bh: 52 }, { figH: 64, bh: 44 }, { figH: 48, bh: 44 }]) {
      const dockH = o.bh + 18;
      if (Hp - 60 - o.figH - dockH - 16 - 2 * rim >= rows * cell) return { cell, rim, ...o, dockH, compact: false };
    }
    return { cell, rim, figH: 52, bh: 40, dockH: 18, compact: true };
  }

  GAMES.chroma = {
    name: "Chroma Lines", endLevel: "expert",
    frames: { win: [0.14, 0.32, 0.5, 0.8], loss: [0.06, 0.2, 0.33, 0.7] },
    text: {
      joe: "as round 2. Round 3 for every game: board centred, real in-world win and loss, no pills.",
      pick: `<b>Round 2's board, unchanged:</b> today's sizes (6×6, 9×9, 9×13, grey blocked squares), bevelled dark tiles, today's glossy balls with the end ball in a ring of its colour, bridges and one-way squares from Normal up. <b>Round 3:</b> the board sits centred between the figure and the controls, and the finishes are in the board itself, no pills. <b>Win:</b> the lines light one by one, longest first, each glowing in its colour with both its ends flaring, until the whole board is lit. <b>Loss:</b> when time runs out the squares left empty turn faint red and the ends of every line not joined pulse red. On Expert at 375×667, Undo and Reset sit beside the figure so the 9×13 board keeps today's width. <span class="stamp">new stamp</span> (bridges and one-ways).`,
      stamp: true,
      notes: { easy: "6×6, 5 pairs, no new squares", normal: "9×9, 12 pairs: a bridge, two one-ways, 4 blocked", expert: "9×13, 14 pairs: two bridges, two one-ways, 7 blocked",
        win: "The lines light one by one until every line glows", loss: "Time: empty squares turn faint red, the open lines' ends pulse" },
    },
    build(level, state, size) {
      const d = CL[level];
      const f = fit(size.W, size.H, d.cols, d.rows);
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      return {
        cols: d.cols, rows: d.rows, rim: f.rim, figH: f.figH, dockH: f.dockH, moves, par: d.par, unit: "lines",
        time: state === "win" ? 12 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => clBoard(d, cell, f.rim, state),
        dock: (dock) => {
          if (f.compact) return;
          const row = buttons(dock, ["↶ Undo", "Reset"]);
          row.querySelectorAll(".btn").forEach((b) => (b.style.height = f.bh + "px"));
        },
        after: (phone, board) => {
          if (!f.compact) return;
          // Undo and Reset either side of the figure.
          const fig = phone.querySelector(".fig");
          for (const [txt, side] of [["↶ Undo", "left"], ["Reset", "right"]]) {
            const b2 = H("button", "btn", txt);
            b2.type = "button";
            Object.assign(b2.style, { position: "absolute", top: 60 + (f.figH - f.bh) / 2 + "px", [side]: "12px", height: f.bh + "px", width: "84px", flex: "none", fontSize: "15px" });
            fig.append(b2);
          }
        },
      };
    },
  };
})();
