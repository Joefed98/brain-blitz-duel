// title: Trail (mockup)
// Trail as stepping stones (round 2: round 1's look, the board grown to fill the width; stones not yet on the path are
// dim speckled basalt, not flat grey): one glowing path from 1 to the last square through every stone, king moves
// (diagonals count), never crossing itself; gold-edged stones are the fixed numbers. Easy 5 × 5 (1 to 25, 9 shown), Normal 6 × 6
// (1 to 36, 10 shown), Hard 7 × 7 (1 to 49, 17 shown), Expert 7 × 7 (14 shown). Every path here is a real one, built
// by a seeded search.
const LV = { easy: { n: 5, seed: 3, giv: 9, done: 0.4 }, normal: { n: 6, seed: 7, giv: 10, done: 0.38 }, hard: { n: 7, seed: 12, giv: 17, done: 0.33 }, expert: { n: 7, seed: 19, giv: 14, done: 0.28 } };

function path(n, seed) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const r = rng(seed * 101 + attempt);
    const seen = Array.from({ length: n }, () => new Array(n).fill(false));
    const diag = new Set();
    const p = [];
    const ok = (a, b) => {
      if (b[0] < 0 || b[1] < 0 || b[0] >= n || b[1] >= n || seen[b[1]][b[0]]) return false;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      if (dx && dy) {
        // the other diagonal of this 2 × 2 already crossed?
        const k = [[a[0] + dx, a[1]], [a[0], a[1] + dy]].map((q) => q.join(",")).sort().join("|");
        if (diag.has(k)) return false;
      }
      return true;
    };
    const nbrs = (a) => { const o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const b = [a[0] + dx, a[1] + dy]; if (ok(a, b)) o.push(b); } return o; };
    let steps = 0;
    const go = (a) => {
      if (++steps > 40000) return false;
      seen[a[1]][a[0]] = true; p.push(a);
      if (p.length === n * n) return true;
      const cand = nbrs(a).map((b) => ({ b, k: nbrs(b).length + r() * 0.9 })).sort((x, y) => x.k - y.k);
      for (const { b } of cand) {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const key = dx && dy ? [a, b].map((q) => q.join(",")).sort().join("|") : null;
        if (key) diag.add(key);
        if (go(b)) return true;
        if (key) diag.delete(key);
      }
      seen[a[1]][a[0]] = false; p.pop();
      return false;
    };
    if (go([Math.floor(r() * n), Math.floor(r() * n)])) return p;
  }
  throw new Error("no path");
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const n = L.n, N = n * n;
  const P = path(n, L.seed);
  // fixed numbers: the first and last, the rest spread along the path
  const r = rng(L.seed + 1);
  const giv = new Set([0, N - 1]);
  for (let k = 1; giv.size < L.giv; k++) {
    const at = Math.round((k * (N - 1)) / (L.giv - 1) + (r() - 0.5) * 2);
    if (at > 0 && at < N - 1) giv.add(at);
    if (k > 200) break;
  }
  const win = state === "win", loss = state === "loss";
  const rim = 8;
  const c = cellFor(n, n, w, hgt, { pad: 6, max: 80, min: 36, extraW: 2 * rim, extraH: 2 * rim });
  const bw = n * c + 2 * rim;
  const C = (q) => [rim + (q[0] + 0.5) * c, rim + (q[1] + 0.5) * c];
  // how far the player's path has reached (a loss stops short with a dead end)
  let reach = win ? N : loss ? Math.round(N * 0.74) : Math.max(2, Math.round(N * L.done));
  const lit = win ? Math.floor(span(t, 0.05, 1.4) * N) : reach;
  const stepOf = new Map(P.map((q, i) => [q.join(","), i]));

  const g = svgBoard(bw, bw,
    s("defs", {},
      s("radialGradient", { id: "ground", cx: "50%", cy: "40%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#123a3e" }), s("stop", { offset: "1", "stop-color": "#071b22" })),
      s("linearGradient", { id: "stone", x1: 0, y1: 0, x2: 0.4, y2: 1 }, s("stop", { offset: "0", "stop-color": "#3a4352" }), s("stop", { offset: "0.55", "stop-color": "#2a313d" }), s("stop", { offset: "1", "stop-color": "#1d222b" })),
      s("linearGradient", { id: "stoneLit", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": win ? "#fff4d2" : "#d8fff5" }), s("stop", { offset: "1", "stop-color": win ? "#e8cf90" : "#7fdcc6" })),
      s("linearGradient", { id: "stoneGiv", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fffaf0" }), s("stop", { offset: "1", "stop-color": "#e9e0cb" })),
    ),
    s("rect", { x: 0, y: 0, width: bw, height: bw, rx: 14, fill: "#0d2a2f" }),
    s("rect", { x: 3, y: 3, width: bw - 6, height: bw - 6, rx: 12, fill: "url(#ground)" }),
  );
  const fs = Math.max(14, Math.min(c * 0.4, 22));
  P.forEach((q, i) => {
    const X = rim + q[0] * c, Y = rim + q[1] * c, gp = c * 0.08;
    const isG = giv.has(i), on = i < lit;
    g.append(s("rect", { x: X + gp, y: Y + gp + 2.5, width: c - 2 * gp, height: c - 2 * gp, rx: c * 0.22, fill: "rgb(0 0 0 / 0.5)" }));
    g.append(s("rect", { x: X + gp, y: Y + gp, width: c - 2 * gp, height: c - 2 * gp, rx: c * 0.22, fill: on && !(isG && !win) ? "url(#stoneLit)" : isG ? "url(#stoneGiv)" : "url(#stone)", stroke: isG ? "#d6a640" : on ? (win ? "#f2d690" : "#2ee6c4") : "rgb(255 255 255 / 0.12)", "stroke-width": isG ? 2.6 : 1.2 }));
    if (on || isG) g.append(s("rect", { x: X + gp + 2, y: Y + gp + 1.5, width: c - 2 * gp - 4, height: (c - 2 * gp) * 0.32, rx: c * 0.16, fill: "#fff", opacity: 0.35 }));
    else {
      // dim basalt: a thin worn top edge and a few pale and dark flecks, the same on every draw
      const sr = rng(i * 31 + L.seed), k = c - 2 * gp;
      g.append(s("path", { d: `M${X + gp + k * 0.22} ${Y + gp + 1.4}H${X + gp + k * 0.78}`, stroke: "#8793a6", "stroke-opacity": 0.35, "stroke-width": 1.4, "stroke-linecap": "round" }));
      for (let f = 0; f < 7; f++) g.append(s("circle", { cx: X + gp + k * (0.18 + sr() * 0.64), cy: Y + gp + k * (0.2 + sr() * 0.62), r: Math.max(0.8, c * (0.012 + sr() * 0.02)), fill: f % 3 ? "#0f1218" : "#6b7688", opacity: f % 3 ? 0.55 : 0.4 }));
    }
  });
  // the path: a wide soft sleeve, the glowing line and a bright core through the stones' centres (crisp strokes)
  const line = (pts, col, op = 1, dash) => {
    const d = pts.map((q, i) => (i ? "L" : "M") + C(q).join(" ")).join("");
    return s("g", { opacity: op },
      s("path", { d, fill: "none", stroke: col, "stroke-opacity": 0.25, "stroke-width": c * 0.3, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": dash }),
      s("path", { d, fill: "none", stroke: col, "stroke-width": c * 0.12, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": dash }),
      dash ? null : s("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": Math.max(1.6, c * 0.04), "stroke-linecap": "round", "stroke-linejoin": "round" }),
    );
  };
  if (loss && t > 0.4) g.append(line(P.slice(reach - 1), "#dfe7fb", 0.45 * span(t, 0.4, 0.8), `${c * 0.12} ${c * 0.14}`));
  if (lit > 1) g.append(line(P.slice(0, lit), win ? "#f2c75c" : "#2ee6c4"));
  // numbers: fixed ones always, the player's on stones the path has reached, a loss's answers faintly
  P.forEach((q, i) => {
    const [cx, cy] = C(q);
    const isG = giv.has(i), on = i < lit;
    if (!isG && !on && !(loss && t > 0.4)) return;
    const col = isG ? "#1b1405" : on ? (win ? "#3a2a06" : "#08463c") : "#dfe7fb";
    g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": isG ? 900 : 700, "text-anchor": "middle", fill: col, opacity: !isG && !on ? 0.55 : 1, stroke: on || isG ? "rgb(255 250 235 / 0.9)" : "none", "stroke-width": 3, "paint-order": "stroke" }, i + 1));
  });
  // the path's end: a pulsing double ring (mid-solve), red sparks at the dead end (loss)
  const end = C(P[lit - 1]);
  if (!win && !loss) {
    g.append(s("circle", { cx: end[0], cy: end[1], r: c * 0.44, fill: "none", stroke: "#2ee6c4", "stroke-width": 2.5 }));
    g.append(s("circle", { cx: end[0], cy: end[1], r: c * 0.52, fill: "none", stroke: "#2ee6c4", "stroke-opacity": 0.4, "stroke-width": 2 }));
  }
  if (loss) {
    const k = t < 0.1 ? 0 : 0.6 + 0.4 * Math.abs(Math.sin(t * 9));
    const sp = s("g", { opacity: k });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, r1 = c * 0.46, r2 = c * (i % 2 ? 0.58 : 0.66);
      sp.append(s("line", { x1: end[0] + Math.cos(a) * r1, y1: end[1] + Math.sin(a) * r1, x2: end[0] + Math.cos(a) * r2, y2: end[1] + Math.sin(a) * r2, stroke: "var(--jz-loss)", "stroke-width": 2.4, "stroke-linecap": "round" }));
    }
    sp.append(s("circle", { cx: end[0], cy: end[1], r: c * 0.44, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 2.5 }));
    g.append(sp);
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bw + "px" } }, g);
  // the finish in the board: a win's last stone wears a gold crown ring; a loss names nothing (the dead end sparks)
  if (win && t >= 1.4) {
    const [ex, ey] = C(P[N - 1]);
    g.append(s("circle", { cx: ex, cy: ey, r: c * 0.5, fill: "none", stroke: "#f2c75c", "stroke-width": 3, opacity: span(t, 1.4, 1.7) }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r1 = c * 0.56, r2 = c * 0.68;
      g.append(s("line", { x1: ex + Math.cos(a) * r1, y1: ey + Math.sin(a) * r1, x2: ex + Math.cos(a) * r2, y2: ey + Math.sin(a) * r2, stroke: "#ffe7a6", "stroke-width": 2.4, "stroke-linecap": "round", opacity: span(t, 1.4, 1.7) }));
    }
  }
  if (win && t >= 1.5) wrap.append(h("div", { class: "banner", style: { top: "0px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.5, 1.8) } }, "Trail complete"));
  return { el: wrap, at: reach, N };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const N = LV[level].n ** 2;
  let info = { at: 0, N };
  return {
    name: "Trail",
    level,
    goal: `Join 1 to ${N} through every square`,
    timer: state === "loss" ? 0 : state === "win" ? 0.42 : 0.62,
    board: (w, hh) => { const b = board(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every stone joined", "Clean path, 47 s left", "+190")
      : state === "loss" ? result(false, "Out of time", `${N - Math.round(N * 0.74)} stones short of the end`, "+96")
      : undoReset([h("div", { class: "btn quiet", "data-counter": "" })]),
    after: () => { const el = document.querySelector("[data-counter]"); if (el) el.textContent = `Path ${info.at} / ${info.N}`; },
  };
});
