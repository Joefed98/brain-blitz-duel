// title: Polypotions (mockup)
// Polypotions as glass flasks on a wooden rack: clear glass with a rim and highlights, liquid layers with a meniscus
// and a soft glow, a cork on every finished one-colour flask. 5 layers a flask. Easy 6 flasks of 4 colours, Normal 9 of
// 7, Hard 12 of 10, Expert the Hard rack with only each flask's top colour showing (instructions.ts; Normal's size
// read from the audit frame). Deals are a seeded shuffle (not proved solvable within the pours: mockup boards).
const LV = {
  easy: { colours: 4, flasks: 6, shelves: [6], seed: 5, pours: [4, 16], par: 11 },
  normal: { colours: 7, flasks: 9, shelves: [5, 4], seed: 9, pours: [9, 26], par: 20 },
  hard: { colours: 10, flasks: 12, shelves: [6, 6], seed: 14, pours: [12, 36], par: 30 },
  expert: { colours: 10, flasks: 12, shelves: [6, 6], seed: 21, pours: [10, 34], par: 29, hidden: true },
};
const LAYERS = 5;
// colour, a lighter tint for the meniscus, and a symbol so near colours are told apart
const INK = [
  ["#e8344e", "#ff8a9a", "circle"], ["#2f7cf6", "#8cbcff", "triangle"], ["#f2c230", "#ffe58a", "square"], ["#22c55e", "#86efac", "diamond"],
  ["#a855f7", "#d8b4fe", "plus"], ["#f97316", "#fdba74", "cross"], ["#14d6e0", "#a5f3fc", "ring"], ["#ec4899", "#f9a8d4", "bar"],
  ["#8b5a2b", "#d2a679", "chevron"], ["#e5e7eb", "#ffffff", "star"],
];

function symbol(kind, x, y, r) {
  const st = { fill: "none", stroke: "rgb(255 255 255 / 0.85)", "stroke-width": Math.max(1.4, r * 0.32), "stroke-linecap": "round", "stroke-linejoin": "round" };
  const dark = { ...st, stroke: "rgb(30 30 40 / 0.7)" };
  switch (kind) {
    case "circle": return s("circle", { cx: x, cy: y, r: r * 0.75, fill: "rgb(255 255 255 / 0.85)" });
    case "triangle": return s("polygon", { points: `${x},${y - r} ${x + r},${y + r * 0.8} ${x - r},${y + r * 0.8}`, fill: "rgb(255 255 255 / 0.85)" });
    case "square": return s("rect", { x: x - r * 0.75, y: y - r * 0.75, width: r * 1.5, height: r * 1.5, fill: "rgb(60 40 0 / 0.55)" });
    case "diamond": return s("polygon", { points: `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`, fill: "rgb(255 255 255 / 0.85)" });
    case "plus": return s("path", { d: `M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`, ...st });
    case "cross": return s("path", { d: `M${x - r * 0.8} ${y - r * 0.8}l${1.6 * r} ${1.6 * r}m0 ${-1.6 * r}l${-1.6 * r} ${1.6 * r}`, ...st });
    case "ring": return s("circle", { cx: x, cy: y, r: r * 0.75, ...dark });
    case "bar": return s("path", { d: `M${x - r} ${y - r * 0.35}h${2 * r}M${x - r} ${y + r * 0.35}h${2 * r}`, ...st });
    case "chevron": return s("path", { d: `M${x - r} ${y - r * 0.4}l${r} ${r * 0.8}l${r} ${-r * 0.8}`, ...st });
    default: { // star
      const p = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; p.push(`${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`); }
      return s("polygon", { points: p.join(" "), fill: "rgb(40 40 60 / 0.7)" });
    }
  }
}

// a seeded deal. Mid-play: one colour already gathered and corked, the rest shuffled across their flasks, and a
// couple of pours made into a spare flask. Loss: everything shuffled, a few pours made, nothing finished.
function deal(L, state) {
  const r = rng(L.seed);
  if (state === "win") return Array.from({ length: L.flasks }, (_, i) => (i < L.colours ? new Array(LAYERS).fill(i) : []));
  const first = state === "loss" ? 0 : 1;
  const all = [];
  for (let c = first; c < L.colours; c++) for (let k = 0; k < LAYERS; k++) all.push(c);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const fl = Array.from({ length: L.flasks }, () => []);
  for (let i = first; i < L.colours; i++) fl[i] = all.slice((i - first) * LAYERS, (i - first + 1) * LAYERS);
  if (first) fl[0] = new Array(LAYERS).fill(0);
  // a few pours of a flask's top run into the first spare flask (or onto the same colour)
  const spare = L.colours;
  const pours = state === "loss" ? 4 : 2;
  for (let m = 0, from = first; m < pours && from < L.colours; from++) {
    const f = fl[from], top = f[f.length - 1];
    const dst = fl[spare].length ? (fl[spare][fl[spare].length - 1] === top ? spare : spare + 1) : spare;
    if (!fl[dst] || (fl[dst].length && fl[dst][fl[dst].length - 1] !== top)) continue;
    while (f.length && f[f.length - 1] === top && fl[dst].length < LAYERS) fl[dst].push(f.pop());
    m++;
  }
  return fl;
}

const sorted = (f) => f.length === LAYERS && f.every((c) => c === f[0]);

function flask(f, i, x, y, fw, lh, opts) {
  const { hidden, lifted, t, state, order } = opts;
  const neck = fw * 0.42, bodyH = LAYERS * lh + fw * 0.18;
  const lift = lifted ? Math.min(14, lh * 0.7) : 0;
  const yy = y - lift;
  const r = fw / 2;
  const inner = (pad) => `M${x + pad} ${yy + neck * 0.55} L${x + pad} ${yy + neck + bodyH - r} A${r - pad} ${r - pad} 0 0 0 ${x + fw - pad} ${yy + neck + bodyH - r} L${x + fw - pad} ${yy + neck * 0.55} Z`;
  const id = `fl${i}`;
  const g = s("g", {});
  const done = sorted(f);
  // corks: on a finished flask; on the win they drop in one by one
  const corkAt = state === "win" ? 0.1 + order * 0.08 : -1;
  const corked = done && (state !== "win" || t >= corkAt);
  const glowOn = state === "win" ? clamp((t - corkAt - 0.1) / 0.3, 0, 1) : done ? 0.6 : 0;
  // shelf shadow and a glow under a lit flask
  g.append(s("ellipse", { cx: x + r, cy: y + neck + bodyH + 2, rx: r * 0.95, ry: 3.5, fill: "rgb(0 0 0 / 0.45)" }));
  if (glowOn > 0 && f.length) g.append(s("ellipse", { cx: x + r, cy: yy + neck + bodyH * 0.6, rx: r * 1.25, ry: bodyH * 0.6, fill: INK[f[0]][0], opacity: 0.22 * glowOn, filter: "url(#soft)" }));
  // glass back
  g.append(s("path", { d: inner(0), fill: "rgb(190 230 255 / 0.07)" }));
  g.append(s("clipPath", { id }, s("path", { d: inner(2) })));
  const liq = s("g", { "clip-path": `url(#${id})` });
  const bottom = yy + neck + bodyH;
  f.forEach((c, k) => {
    const ly = bottom - (k + 1) * lh;
    const top = k === f.length - 1;
    const show = !hidden || top;
    const col = show ? INK[c][0] : "#5b6274";
    liq.append(s("rect", { x, y: ly, width: fw, height: lh + 0.6, fill: col }));
    liq.append(s("rect", { x, y: ly, width: fw * 0.42, height: lh + 0.6, fill: "rgb(255 255 255 / 0.13)" }));
    if (k > 0 && f[k - 1] !== c) liq.append(s("rect", { x, y: ly + lh - 0.6, width: fw, height: 1.2, fill: "rgb(0 0 0 / 0.25)" }));
    if (show) liq.append(symbol(INK[c][2], x + fw / 2, ly + lh / 2, Math.min(lh * 0.24, 6.5)));
    else liq.append(s("text", { x: x + fw / 2, y: ly + lh / 2 + Math.max(10, lh * 0.5) * 0.36, "font-size": Math.max(10, Math.min(lh * 0.52, 14)), "font-weight": 800, "text-anchor": "middle", fill: "rgb(255 255 255 / 0.7)" }, "?"));
    if (top) liq.append(s("ellipse", { cx: x + fw / 2, cy: ly, rx: fw / 2 - 2, ry: Math.min(3.2, lh * 0.18), fill: show ? INK[c][1] : "#8d93a3", opacity: 0.9 }));
  });
  g.append(liq);
  // glass front: outline, a rim, highlights
  g.append(s("path", { d: inner(0), fill: "none", stroke: "rgb(220 240 255 / 0.55)", "stroke-width": 1.6 }));
  g.append(s("rect", { x: x - 3, y: yy + neck * 0.38, width: fw + 6, height: Math.max(5, neck * 0.24), rx: 3, fill: "rgb(220 240 255 / 0.28)", stroke: "rgb(230 245 255 / 0.7)", "stroke-width": 1.2 }));
  g.append(s("rect", { x: x + fw * 0.16, y: yy + neck * 0.85, width: Math.max(2.5, fw * 0.09), height: bodyH * 0.72, rx: 2, fill: "rgb(255 255 255 / 0.38)" }));
  g.append(s("rect", { x: x + fw * 0.74, y: yy + neck + bodyH * 0.12, width: Math.max(1.5, fw * 0.05), height: bodyH * 0.35, rx: 1, fill: "rgb(255 255 255 / 0.2)" }));
  if (corked) {
    const drop = state === "win" ? (1 - span(t, corkAt, corkAt + 0.18)) * 18 : 0;
    const cy = yy + neck * 0.05 - drop;
    g.append(s("rect", { x: x + fw * 0.16, y: cy, width: fw * 0.68, height: neck * 0.62, rx: 3, fill: "url(#cork)", stroke: "#6b4422", "stroke-width": 1 }));
    g.append(s("path", { d: `M${x + fw * 0.26} ${cy + neck * 0.22}h${fw * 0.12}M${x + fw * 0.55} ${cy + neck * 0.38}h${fw * 0.1}`, stroke: "rgb(80 50 20 / 0.5)", "stroke-width": 1.2 }));
  }
  if (lifted) g.append(s("path", { d: inner(-3), fill: "none", stroke: "var(--jz-cyan)", "stroke-width": 2, opacity: 0.85 }));
  // loss: an unsorted flask clouds over and carries a red mark
  if (state === "loss" && new Set(f).size > 1) {
    const k = span(t, 0.15 + order * 0.05, 0.5 + order * 0.05);
    g.append(s("path", { d: inner(0), fill: "rgb(40 44 56 / 0.62)", opacity: k }));
    const bx = x + fw / 2, by = yy + neck + bodyH * 0.45, br = Math.min(10, fw * 0.24);
    g.append(s("g", { opacity: k }, s("circle", { cx: bx, cy: by, r: br, fill: "var(--jz-loss)", stroke: "#fff", "stroke-width": 1.5 }),
      s("path", { d: `M${bx - br * 0.4} ${by - br * 0.4}l${br * 0.8} ${br * 0.8}m0 ${-br * 0.8}l${-br * 0.8} ${br * 0.8}`, stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" })));
  }
  return g;
}

function rack(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const fl = deal(L, state);
  const S = L.shelves.length, m = Math.max(...L.shelves);
  const plank = 12, gapS = 26, top = 18;
  const slot = (w - 20) / m;
  // flask width from the slot, then the layer height from what's left of the height
  let fw = Math.min(slot * 0.64, 56);
  const per = (hgt - 16 - S * (plank + top) - (S - 1) * gapS) / S;
  let lh = Math.min(fw * 0.9, (per - fw * 0.42 - fw * 0.18) / LAYERS);
  if (lh < fw * 0.6) fw = lh / 0.6;
  const FH = fw * 0.42 + LAYERS * lh + fw * 0.18;
  const bw = Math.min(w - 8, m * slot + 8);
  const bh = S * (top + FH + plank) + (S - 1) * gapS + 4;
  const defs = s("defs", {},
    s("linearGradient", { id: "wood", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#a06a3a" }), s("stop", { offset: 1, "stop-color": "#4f2f14" })),
    s("linearGradient", { id: "cork", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e0b27a" }), s("stop", { offset: 1, "stop-color": "#a8743f" })),
    s("filter", { id: "soft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 7 })),
  );
  const g = svgBoard(bw, bh, defs);
  let i = 0, y = 0;
  const lifted = state === "win" || state === "loss" ? -1 : fl.findIndex((f) => f.length && !sorted(f));
  L.shelves.forEach((n) => {
    const sy = y + top;
    const shelfW = n * slot;
    const sx = (bw - shelfW) / 2;
    for (let k = 0; k < n; k++, i++) {
      const x = sx + k * slot + (slot - fw) / 2;
      g.append(flask(fl[i], i, x, sy, fw, lh, { hidden: L.hidden, lifted: i === lifted, t, state, order: i }));
    }
    const py = sy + FH + 2;
    g.append(s("rect", { x: sx - 4, y: py, width: shelfW + 8, height: plank, rx: 3, fill: "url(#wood)" }));
    g.append(s("rect", { x: sx - 4, y: py, width: shelfW + 8, height: 2, rx: 1, fill: "rgb(255 220 170 / 0.35)" }));
    y = py + plank + gapS;
  });
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (state === "win" && t >= 1.2) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.2, 1.5) } }, "All sorted", h("small", {}, `${L.colours} flasks corked`)));
  if (state === "loss" && t >= 1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 1, 1.3) } }, "Out of pours", h("small", { style: { color: "#ffd0d6" } }, `${fl.filter((f) => new Set(f).size > 1).length} flasks unsorted`)));
  return wrap;
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const used = state === "loss" ? L.pours[1] : state === "win" ? L.par + 2 : L.pours[0];
  return {
    name: "Polypotions",
    level,
    goal: L.hidden ? "Sort each flask to one colour; only tops show" : "Sort each flask to one colour",
    timer: state === "loss" ? 0.3 : state === "win" ? 0.44 : 0.7,
    info: [
      h("span", { class: "chip" + (state === "loss" ? " bad" : "") }, "Pours ", h("b", {}, `${used} / ${L.pours[1]}`)),
      h("span", { class: "chip gold" }, "Par ", h("b", {}, L.par)),
    ],
    board: (w, hh) => rack(state, t, w, hh),
    dock: () => state === "win" ? result(true, "Every flask one colour", `${used} pours, par ${L.par}`, "+188")
      : state === "loss" ? result(false, "Out of pours", `${deal(L, "loss").filter((f) => new Set(f).size > 1).length} flasks left unsorted`, "+64")
      : undoReset(),
  };
});
