// title: Outpost (mockup)
// captions: {"start": "Dark, lit map: the portal, a glowing road, eight hex sockets and the core crystal; the tower band and Send early below.", "play-a": "Wave 3: a socket is picked and Mortar chosen (splash, cracks armour, misses flyers); its range covers the bend. Rings show each special charging.", "play-b": "Wave 6: the Frost tower's ring was full, a tap fires Freeze and holds the pack in ice; its ring starts again from empty.", "win": "Wave 8 cleared: the core blazes gold, the road lights, every special ready.", "loss": "All four hearts gone with 9 s left (red countdown): orbs at the core, the crystal cracked and dark.", "reveal": "Reveal: score at the top, the final map with where Freeze and Chain landed and the hearts kept.", "easy": "Easy: 6 waves, one short road, 8 sockets, grunts and runners.", "normal": "Normal: 8 waves, one road, 8 sockets, armoured orbs join.", "hard": "Hard: 10 waves, two portals, 10 sockets, flyers cross the map.", "expert": "Expert: 12 waves, two portals and a fork, 10 sockets, shielded orbs.", "clip": "Clip: a wave walks in, a tap on a full Frost ring freezes a pack, then a tap on Bolt chains four orbs at once."}
// Outpost: the Strategy frame, drawn dark and lit like Gemstone and Coral Pop. A deep violet ground with a faint hex grid,
// a glowing road channel from the portal to the outpost's core crystal, hex build sockets, three lit crystal towers (Bolt: a gold
// prism, Frost: cyan shards, Mortar: an ember dome; told apart by shape as well as colour), and enemies as glowing glass orbs
// with health bars. Each tower carries a cooldown ring: when it is full, tap the tower to fire its special (Chain, Freeze,
// Barrage). The tower picker and Send early sit in their own band under the world.

const WAVES = {
  easy: ["g5", "g4 r2", "g6 r3", "r6 g4", "g8 r4", "g10 r5"],
  normal: ["g5", "g4 a2", "r5 a2", "a4 g6", "r6 a3", "g8 a4", "a5 r6", "a6 g8"],
  hard: ["g6", "g4 f3", "a3 f4", "r6 f5", "a5 g6", "f6 r6", "a6 f5", "r8 f6", "a7 g8", "f8 a6"],
  expert: ["g6 r2", "s2 f4", "s4 a3", "f6 r5", "s5 a4", "r8 f6", "s6 a5", "f8 s5", "a7 r8", "s8 f6", "a8 s6", "f10 s8"],
};
const LV = {
  easy: { waves: 6, pads: 8, seed: 5 },
  normal: { waves: 8, pads: 8, seed: 12 },
  hard: { waves: 10, pads: 10, seed: 21 },
  expert: { waves: 12, pads: 10, seed: 34 },
};
const LV_TAG = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const ROADS = {
  easy: [[[.05, .04], [.42, .09], [.8, .07], [.95, .24], [.72, .38], [.34, .36], [.1, .5], [.16, .68], [.46, .75], [.78, .73], [.9, .9]]],
  normal: [[[.05, .04], [.45, .07], [.85, .06], [.95, .2], [.72, .3], [.35, .27], [.1, .36], [.14, .5], [.45, .55], [.82, .5], [.94, .62], [.7, .74], [.3, .72], [.1, .84], [.4, .94], [.86, .93]]],
  hard: [
    [[.05, .04], [.45, .07], [.82, .06], [.94, .2], [.78, .31], [.52, .36]],
    [[.04, .72], [.2, .52], [.34, .4], [.52, .36]],
    [[.52, .36], [.68, .45], [.9, .5], [.84, .64], [.55, .68], [.3, .8], [.46, .92], [.88, .92]],
  ],
  expert: [
    [[.05, .04], [.45, .07], [.82, .06], [.94, .2], [.78, .31], [.52, .36]],
    [[.04, .72], [.2, .52], [.34, .4], [.52, .36]],
    [[.52, .36], [.64, .45]],
    [[.64, .45], [.9, .5], [.88, .62], [.74, .7]],
    [[.64, .45], [.56, .6], [.74, .7]],
    [[.74, .7], [.5, .76], [.3, .84], [.48, .93], [.88, .92]],
  ],
};
const GATES = { easy: [0], normal: [0], hard: [0, 1], expert: [0, 1] };
const TW = {
  bolt: { name: "Bolt", cost: 60, col: "#ffd23f", range: 100, sp: "Chain", cd: 12, role: "fast, one target" },
  frost: { name: "Frost", cost: 75, col: "#5ee6ff", range: 78, sp: "Freeze", cd: 15, role: "slows a pack" },
  mortar: { name: "Mortar", cost: 90, col: "#ff7a3d", range: 88, sp: "Barrage", cd: 18, role: "splash, cracks armour" },
};
const OC = { // enemy orbs: light core, dark rim
  g: ["#b8ffcc", "#3ee27a", "#13603a"], r: ["#ffe6a8", "#ffb43a", "#8a4708"], a: ["#e4ecff", "#8fa6dc", "#2c3a6a"],
  f: ["#ead6ff", "#b07bff", "#4a2196"], s: ["#c8fff0", "#4fe0b8", "#126552"],
};
const EN = { g: "Grunt", r: "Runner", a: "Armoured", f: "Flyer", s: "Shielded" };

/* ───────── small drawing parts ───────── */
function heartPath(cx, cy, k) {
  return `M${cx} ${cy + 4.6 * k}L${cx - 4.3 * k} ${cy + 0.4 * k}A2.7 2.7 0 0 1 ${cx} ${cy - 2.6 * k}A2.7 2.7 0 0 1 ${cx + 4.3 * k} ${cy + 0.4 * k}Z`;
}
function hexPts(cx, cy, rx, ry) {
  let d = "";
  for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i; d += (i ? "L" : "M") + (cx + rx * Math.cos(a)).toFixed(1) + " " + (cy + ry * Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function starPath(cx, cy, ro, ri) {
  let d = "";
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr = i % 2 ? ri : ro; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function orbDefs() {
  const d = [];
  for (const [k, [c0, c1, c2]] of Object.entries(OC)) d.push(s("radialGradient", { id: "og-" + k, cx: "38%", cy: "32%", r: "70%" }, s("stop", { offset: 0, "stop-color": c0 }), s("stop", { offset: 0.45, "stop-color": c1 }), s("stop", { offset: 1, "stop-color": c2 })));
  d.push(
    s("linearGradient", { id: "tg-bolt", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff6c4" }), s("stop", { offset: 0.5, "stop-color": "#ffd23f" }), s("stop", { offset: 1, "stop-color": "#9a6a00" })),
    s("linearGradient", { id: "tg-frost", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e8fdff" }), s("stop", { offset: 0.5, "stop-color": "#5ee6ff" }), s("stop", { offset: 1, "stop-color": "#11699a" })),
    s("radialGradient", { id: "tg-ember", cx: "40%", cy: "35%", r: "65%" }, s("stop", { offset: 0, "stop-color": "#fff0d0" }), s("stop", { offset: 0.4, "stop-color": "#ffa050" }), s("stop", { offset: 1, "stop-color": "#c0300c" })),
    s("linearGradient", { id: "tg-core", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fffbe6" }), s("stop", { offset: 0.45, "stop-color": "#e2c07a" }), s("stop", { offset: 1, "stop-color": "#6a52e8" })),
    s("linearGradient", { id: "tg-dead", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#5a5470" }), s("stop", { offset: 1, "stop-color": "#1c1830" })),
  );
  return d;
}
// an enemy: a glowing glass orb with eyes; o = { frozen, pop (0..1), bar }
function enemy(type, x, y, hp, k = 1, o = {}) {
  const e = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  const [c0, c1] = OC[type], r = type === "r" ? 7.5 : type === "a" ? 10 : 9, cy = type === "f" ? -20 : -r - 1;
  if (o.pop != null) {
    const f = o.pop;
    e.append(s("circle", { cx: 0, cy, r: r + f * 16, fill: "none", stroke: c0, "stroke-width": 2.5 * (1 - f), opacity: 1 - f }));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; e.append(s("circle", { cx: Math.cos(a) * (4 + f * 18), cy: cy + Math.sin(a) * (4 + f * 18), r: 2.2 * (1 - f) + 0.4, fill: i % 2 ? c0 : c1, opacity: 1 - f * 0.8 })); }
    return e;
  }
  e.append(s("ellipse", { cx: 0, cy: 1, rx: r + 1, ry: 3, fill: "rgb(0 0 0 / 0.45)" }));
  e.append(s("circle", { cx: 0, cy, r: r + 5, fill: c1, opacity: 0.32, filter: "url(#gl3)" }));
  if (type === "f") e.append(s("path", { d: `M-4 ${cy - 2}L-17 ${cy - 9}L-13 ${cy + 3}Z M4 ${cy - 2}L17 ${cy - 9}L13 ${cy + 3}Z`, fill: c1, opacity: 0.55, stroke: c0, "stroke-width": 1, "stroke-linejoin": "round" }));
  if (type === "r") e.append(s("path", { d: `M-11 ${cy - 3}h-8M-10 ${cy + 1}h-7M-11 ${cy + 5}h-5`, stroke: c1, "stroke-width": 1.6, opacity: 0.7, "stroke-linecap": "round" }));
  e.append(s("circle", { cx: 0, cy, r, fill: `url(#og-${type})`, stroke: c0, "stroke-width": 1.1 }));
  if (type === "a") e.append(s("path", { d: `M${-r} ${cy}A${r} ${r} 0 0 1 ${r} ${cy}`, fill: "none", stroke: "#1a2246", "stroke-width": 3.4 }), s("circle", { cx: -5, cy: cy - 1, r: 1.1, fill: "#e4ecff" }), s("circle", { cx: 5, cy: cy - 1, r: 1.1, fill: "#e4ecff" }));
  e.append(s("ellipse", { cx: -3.2, cy: cy - r * 0.45, rx: r * 0.34, ry: r * 0.22, fill: "#ffffff", opacity: 0.75 }));
  const ey = cy + (type === "a" ? 3 : 1);
  e.append(s("circle", { cx: -2.6, cy: ey, r: 1.9, fill: "#0b0a1e" }), s("circle", { cx: 2.6, cy: ey, r: 1.9, fill: "#0b0a1e" }), s("circle", { cx: -2.1, cy: ey - 0.6, r: 0.6, fill: "#fff" }), s("circle", { cx: 3.1, cy: ey - 0.6, r: 0.6, fill: "#fff" }));
  if (type === "s") e.append(s("path", { d: hexPts(0, cy, r + 6, r + 6), fill: "rgb(94 230 255 / 0.14)", stroke: "#8ff4ff", "stroke-width": 1.6 }));
  if (o.frozen) e.append(s("path", { d: hexPts(0, cy, r + 4.5, r + 4), fill: "rgb(190 245 255 / 0.5)", stroke: "#e8fdff", "stroke-width": 1.6 }), s("path", { d: `M${-r} ${cy - 3}L${r - 2} ${cy + 4}M-2 ${cy - r}L3 ${cy + r - 2}`, stroke: "#ffffff", "stroke-width": 1, opacity: 0.8 }));
  if (o.bar !== false) {
    const by = cy - r - 8, col = hp > 0.6 ? "#46dd75" : hp > 0.3 ? "#ffb547" : "#ff5a6e";
    e.append(s("rect", { x: -11, y: by, width: 22, height: 4.5, rx: 2.2, fill: "#06051a", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 0.8 }), s("rect", { x: -10, y: by + 1, width: Math.max(1.5, 20 * hp), height: 2.5, rx: 1.2, fill: col }));
  }
  return e;
}
// a tower: a lit crystal on a dark plinth; shapes differ as well as colours (prism, shards, dome)
function towerBody(type, dim) {
  const g = s("g", dim ? { style: "filter:grayscale(0.85) brightness(0.5)" } : {}), col = TW[type].col;
  g.append(s("circle", { cx: 0, cy: -24, r: 18, fill: col, opacity: 0.3, filter: "url(#gl8)" }));
  g.append(s("path", { d: "M-10 0 L-8 -7 H8 L10 0Z", fill: "#241f52", stroke: "#4c43a0", "stroke-width": 1.2, "stroke-linejoin": "round" }));
  if (type === "bolt") {
    g.append(s("path", { d: "M0 -46 L8 -24 L0 -6 L-8 -24Z", fill: "url(#tg-bolt)", stroke: "#fff6c4", "stroke-width": 1, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -46 L8 -24 L0 -6Z", fill: "#7a5200", opacity: 0.35 }),
      s("path", { d: "M2 -36 L-2.5 -26 L1.5 -26 L-1.5 -16", stroke: "#fffbe0", "stroke-width": 1.6, fill: "none", "stroke-linecap": "round" }));
  } else if (type === "frost") {
    g.append(s("path", { d: "M-9 -6 L-14 -24 L-6 -14Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 0.9, "stroke-linejoin": "round" }),
      s("path", { d: "M9 -6 L15 -27 L6 -15Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 0.9, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -42 L6 -22 L0 -6 L-6 -22Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 1, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -42 L6 -22 L0 -6Z", fill: "#0b4a70", opacity: 0.35 }));
  } else {
    g.append(s("path", { d: "M-13 -6 Q-13 -20 0 -20 Q13 -20 13 -6Z", fill: "#3a1a2a", stroke: "#ff9a62", "stroke-width": 1.3 }),
      s("path", { d: "M-8 -9h3M5 -9h3", stroke: "#ffb070", "stroke-width": 2, "stroke-linecap": "round" }),
      s("circle", { cx: 0, cy: -25, r: 7.5, fill: "url(#tg-ember)", stroke: "#ffd0a0", "stroke-width": 1 }),
      s("circle", { cx: -2.4, cy: -27.5, r: 2, fill: "#fff", opacity: 0.8 }));
  }
  return g;
}
// a build socket: a flattened hex with a lit rim
function pad(x, y, mode) {
  const g = s("g", {});
  if (mode === "sel") g.append(s("ellipse", { cx: x, cy: y, rx: 30, ry: 18, fill: "#5ee6ff", opacity: 0.35, filter: "url(#gl8)" }));
  g.append(s("path", { d: hexPts(x, y + 3, 22, 13), fill: "#06051a", opacity: 0.8 }),
    s("path", { d: hexPts(x, y, 22, 13), fill: "#1a1642", stroke: mode === "sel" ? "#bff6ff" : "#8e80ff", "stroke-width": mode === "sel" ? 2.2 : 1.5 }),
    s("path", { d: hexPts(x, y, 14, 8), fill: "#0f0c2c", stroke: "rgb(142 128 255 / 0.4)", "stroke-width": 1 }));
  if (mode !== "built") g.append(s("path", { d: `M${x - 5} ${y}h10M${x} ${y - 4}v8`, stroke: mode === "sel" ? "#ffffff" : "#b9b0ff", "stroke-width": 2.4, "stroke-linecap": "round" }));
  return g;
}
// the special's cooldown ring round a tower's socket: an arc that fills; full = a glowing ready ring
function cdRing(x, y, type, cd) {
  const col = TW[type].col, rx = 27, ry = 16, cy = y + 1;
  const d = `M${x} ${cy - ry}A${rx} ${ry} 0 1 1 ${x} ${cy + ry}A${rx} ${ry} 0 1 1 ${x} ${cy - ry}`;
  const g = s("g", {});
  if (cd >= 1) g.append(s("ellipse", { cx: x, cy, rx: rx + 2, ry: ry + 2, fill: "none", stroke: col, "stroke-width": 6, opacity: 0.55, filter: "url(#gl3)" }));
  g.append(s("path", { d, fill: "none", stroke: "rgb(255 255 255 / 0.16)", "stroke-width": 3 }));
  if (cd > 0.005) g.append(s("path", { d, fill: "none", stroke: col, "stroke-width": cd >= 1 ? 3.6 : 3, pathLength: 100, "stroke-dasharray": `${(Math.min(1, cd) * 100).toFixed(1)} 100`, "stroke-linecap": "round", opacity: cd >= 1 ? 1 : 0.85 }));
  return g;
}
// the outpost: a hex dais and a tall core crystal
function core(x, y, k, mode) {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  const dead = mode === "loss";
  if (!dead) g.append(s("ellipse", { cx: 0, cy: -34, rx: 34, ry: 44, fill: mode === "win" ? "#ffd23f" : "#a99bff", opacity: mode === "win" ? 0.5 : 0.3, filter: "url(#gl8)" }));
  g.append(s("path", { d: hexPts(0, 4, 38, 18), fill: "#06051a", opacity: 0.8 }),
    s("path", { d: hexPts(0, 0, 38, 18), fill: "#1e1a4a", stroke: dead ? "#ff5a6e" : "#e2c07a", "stroke-width": 2 }),
    s("path", { d: hexPts(0, 0, 26, 12), fill: "#120f30", stroke: "rgb(226 192 122 / 0.45)", "stroke-width": 1.2 }),
    s("path", { d: "M0 -74 L15 -36 L0 -4 L-15 -36Z", fill: dead ? "url(#tg-dead)" : "url(#tg-core)", stroke: dead ? "#ff5a6e" : "#fffbe6", "stroke-width": 1.4, "stroke-linejoin": "round" }),
    s("path", { d: "M0 -74 L15 -36 L0 -4Z", fill: "#2a1e7a", opacity: dead ? 0.2 : 0.3 }),
    s("path", { d: "M-22 -18 L-28 -40 L-16 -28Z M22 -18 L28 -42 L16 -28Z", fill: dead ? "url(#tg-dead)" : "url(#tg-core)", stroke: dead ? "#8a3a50" : "#fff3c0", "stroke-width": 1 }));
  if (dead) g.append(s("path", { d: "M-2 -70 L4 -52 L-4 -40 L3 -24 L-1 -10", fill: "none", stroke: "#ff5a6e", "stroke-width": 2, "stroke-linejoin": "round" }));
  return g;
}
function portal(x, y, k) {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  g.append(s("ellipse", { cx: 0, cy: -14, rx: 20, ry: 26, fill: "#ff5ab0", opacity: 0.4, filter: "url(#gl8)" }),
    s("ellipse", { cx: 0, cy: -14, rx: 13, ry: 19, fill: "#1a0620", stroke: "#ff5ab0", "stroke-width": 3 }),
    s("path", { d: "M-6 -24 A9 9 0 0 1 7 -10 M5 -4 A9 9 0 0 1 -7 -18", fill: "none", stroke: "#ff9ad0", "stroke-width": 1.6, opacity: 0.8 }),
    s("path", { d: hexPts(0, 4, 18, 7), fill: "#1a1642", stroke: "#ff5ab0", "stroke-width": 1.4 }));
  return g;
}
function rockCluster(x, y, k, seed) {
  const r = rng(seed), g = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  g.append(s("ellipse", { cx: 0, cy: 2, rx: 16, ry: 5, fill: "rgb(0 0 0 / 0.4)" }));
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const ox = (i - (n - 1) / 2) * 9, hh = 10 + r() * 12, ww = 6 + r() * 4;
    g.append(s("path", { d: `M${ox - ww} 1 L${ox - ww * 0.6} ${-hh * 0.7} L${ox} ${-hh} L${ox + ww * 0.7} ${-hh * 0.6} L${ox + ww} 1Z`, fill: "#1f1a48", stroke: "#3b3290", "stroke-width": 1 }),
      s("path", { d: `M${ox - ww * 0.6} ${-hh * 0.7} L${ox} ${-hh} L${ox + ww * 0.7} ${-hh * 0.6}`, fill: "none", stroke: "#8e80ff", "stroke-width": 1.2, opacity: 0.55 }));
  }
  if (r() < 0.55) { const c = r() < 0.5 ? "#5ee6ff" : "#c08bff"; g.append(s("path", { d: "M10 0 L13 -12 L16 0Z", fill: c, opacity: 0.85 }), s("circle", { cx: 13, cy: -5, r: 7, fill: c, opacity: 0.3, filter: "url(#gl3)" })); }
  return g;
}
function icon(type, size) {
  const sv = s("svg", { width: size, height: size, viewBox: "0 0 30 30" });
  const [c0, c1, c2] = OC[type];
  sv.append(s("circle", { cx: 15, cy: 15, r: 10, fill: c1, stroke: c0, "stroke-width": 1.4 }), s("circle", { cx: 15, cy: 15, r: 10, fill: "none", stroke: c2, "stroke-width": 0, opacity: 0 }),
    s("ellipse", { cx: 11.5, cy: 10.5, rx: 3.4, ry: 2.2, fill: "#fff", opacity: 0.7 }),
    s("circle", { cx: 12.4, cy: 16, r: 1.9, fill: "#0b0a1e" }), s("circle", { cx: 17.6, cy: 16, r: 1.9, fill: "#0b0a1e" }));
  if (type === "a") sv.append(s("path", { d: "M5 15A10 10 0 0 1 25 15", fill: "none", stroke: "#1a2246", "stroke-width": 3 }));
  if (type === "f") sv.append(s("path", { d: "M5 12 L0 8 L2 15Z M25 12 L30 8 L28 15Z", fill: c1 }));
  if (type === "s") sv.append(s("path", { d: hexPts(15, 15, 14, 14), fill: "none", stroke: "#8ff4ff", "stroke-width": 1.5 }));
  return sv;
}
function towerIcon(type, size) {
  const sv = s("svg", { width: size, height: size * 1.2, viewBox: "0 0 40 48" });
  sv.append(s("defs", {}, ...orbDefs(), s("filter", { id: "gl8", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 5 }))),
    s("path", { d: hexPts(20, 42, 17, 5.5), fill: "#1a1642", stroke: "#8e80ff", "stroke-width": 1.2 }), s("g", { transform: "translate(20 42) scale(0.85)" }, towerBody(type)));
  return sv;
}

function sampleRoad(P) {
  const out = [], n = P.length;
  const at = (i) => P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), steps = Math.max(2, Math.round(len / 5));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  out.push({ x: P[n - 1][0], y: P[n - 1][1] });
  return out;
}

/* ───────── the map ───────── */
function buildMap(w, h, level, bare) {
  const y0 = bare ? 58 : 96, y1 = h - 30;
  const rw = Math.round((24 * w) / 390);
  const X = (u) => 30 + u * (w - 60), Y = (v) => y0 + 24 + v * (y1 - y0 - 44);
  const roads = ROADS[level].map((pts) => sampleRoad(pts.map(([u, v]) => [X(u), Y(v)])));
  const all = roads.flat();
  const last = roads[roads.length - 1], kp = last[last.length - 1];
  const kx = kp.x, ky = kp.y + 2;
  const gates = GATES[level].map((i) => roads[i][0]);
  const dRoad = (x, y) => { let m = 1e9; for (const p of all) { const d = Math.hypot(p.x - x, p.y - y); if (d < m) m = d; } return m; };
  const inKeep = (x, y) => ((x - kx) / 58) ** 2 + ((y - (ky - 50)) / 92) ** 2 < 1;
  const L = LV[level], r = rng(L.seed * 7 + Math.round(w));
  const padR = 18, off = rw / 2 + padR + 4, cands = [];
  for (let i = 4; i < all.length - 4; i += 3) {
    const a = all[i - 2], b = all[i + 2], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    for (const sg of [-1, 1]) {
      const x = all[i].x + (-dy / d) * off * sg, y = all[i].y + (dx / d) * off * sg;
      if (x < 26 || x > w - 26 || y < y0 + 30 || y > y1 - 6) continue;
      if (dRoad(x, y) < rw / 2 + padR - 1 || inKeep(x, y) || gates.some((g) => Math.hypot(g.x - x, g.y - y) < 44)) continue;
      let sc = 0; for (let j = 0; j < all.length; j += 2) if (Math.hypot(all[j].x - x, all[j].y - y) < 76) sc++;
      cands.push({ x, y, sc: sc + r() * 5 });
    }
  }
  cands.sort((p, q) => q.sc - p.sc);
  const pads = [];
  for (const sep of [50, 44, 38]) {
    for (const c of cands) if (pads.length < L.pads && pads.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= sep) && !pads.includes(c)) pads.push(c);
    if (pads.length >= L.pads) break;
  }
  return { w, h, y0, y1, rw, roads, all, kx, ky, gates, pads, dRoad, inKeep, r, kScale: Math.max(0.92, w / 390) };
}
function posAt(R, f) {
  const u = clamp(f, 0, 1) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(u)), k = u - i;
  return { x: lerp(R[i].x, R[i + 1].x, k), y: lerp(R[i].y, R[i + 1].y, k) };
}
function nearOn(M, padI, shift) {
  let best = null;
  M.roads.forEach((R, ri) => R.forEach((p, i) => { const d = Math.hypot(p.x - M.pads[padI].x, p.y - M.pads[padI].y); if (!best || d < best.d) best = { d, ri, i }; }));
  const R = M.roads[best.ri], i = Math.max(0, Math.min(R.length - 1, best.i + shift));
  return { x: R[i].x, y: R[i].y };
}

/* ───────── the clip's little sim: wave 6 of Normal, deterministic in t ─────────
   Twelve orbs walk the road; towers chip at whatever is in range (frost slows). At 2.6 s the player taps the Frost tower
   with the most enemies in reach: Freeze holds that pack for 2.2 s. At 5.4 s they tap the readiest Bolt: Chain strikes the
   four nearest orbs at once. Play 2 is t = 3.1 of this run. */
const CLIP_TW = [["bolt", 0, 0.55], ["frost", 1, 1], ["bolt", 2, 0.3], ["mortar", 3, 0.8], ["mortar", 4, 0.45], ["frost", 5, 0.7], ["bolt", 6, 1]];
const CLIP_EN = "gagrgargagrgagrg";
const SPD = { g: 0.03, r: 0.042, a: 0.024 }, HPX = { g: 1, r: 0.8, a: 1.7 };
const TF = 2.6, TC = 5.4, FREEZE = 2.2;
function simulate(M, t) {
  const R = M.roads[0], towers = CLIP_TW.map(([k, p, c0]) => ({ t: k, p, c0, x: M.pads[p].x, y: M.pads[p].y, rng: TW[k].range * M.kScale }));
  const en = [...CLIP_EN].map((ty, i) => ({ ty, t0: -26 + Math.floor(i / 4) * 7.5 + (i % 4) * 0.7, f: 0, hp: HPX[ty], max: HPX[ty], dead: null, frozen: false }));
  const dt = 0.05;
  let frostI = -1, boltI = -1, chainT = [];
  const inR = (tw, e) => { const p = posAt(R, e.f); return Math.hypot(p.x - tw.x, p.y - 4 - tw.y) < tw.rng; };
  for (let tt = -26; tt <= t + 1e-6; tt += dt) {
    if (frostI < 0 && tt >= TF - 1e-6) {
      let best = -1, bi = 1;
      towers.forEach((tw, i) => { if (tw.t !== "frost") return; const n = en.filter((e) => !e.dead && tt >= e.t0 && inR({ ...tw, rng: tw.rng * 1.25 }, e)).length; if (n > best) { best = n; bi = i; } });
      frostI = bi;
      en.forEach((e) => { if (!e.dead && tt >= e.t0 && inR({ ...towers[bi], rng: towers[bi].rng * 1.25 }, e)) e.frozen = true; });
    }
    if (boltI < 0 && tt >= TC - 1e-6) {
      let best = -1, bi = 0;
      towers.forEach((tw, i) => { if (tw.t !== "bolt") return; const n = en.filter((e) => !e.dead && tt >= e.t0 && inR({ ...tw, rng: tw.rng * 1.3 }, e)).length; if (n > best) { best = n; bi = i; } });
      boltI = bi;
      const tw = towers[bi];
      chainT = en.filter((e) => !e.dead && tt >= e.t0 && inR({ ...tw, rng: tw.rng * 1.3 }, e)).sort((a, b) => { const pa = posAt(R, a.f), pb = posAt(R, b.f); return Math.hypot(pa.x - tw.x, pa.y - tw.y) - Math.hypot(pb.x - tw.x, pb.y - tw.y); }).slice(0, 4);
      chainT.forEach((e) => { e.hp = 0; e.dead = tt + 0.1; e.chain = true; });
    }
    for (const e of en) {
      if (tt < e.t0 || e.dead != null || e.f >= 1) continue;
      const held = e.frozen && tt >= TF && tt < TF + FREEZE;
      let slow = 1;
      for (const tw of towers) {
        if (!inR(tw, e)) continue;
        const rate = tw.t === "bolt" ? (e.ty === "a" ? 0.016 : 0.034) : tw.t === "frost" ? 0.012 : (e.ty === "a" ? 0.04 : 0.024);
        e.hp -= rate * dt * (held ? 1.4 : 1);
        if (tw.t === "frost") slow = 0.6;
      }
      if (!held) e.f += SPD[e.ty] * slow * dt;
      if (e.hp <= 0) e.dead = tt;
    }
  }
  return { towers, en, frostI, boltI, chainT, R };
}
function clipState(M, t) {
  const S = simulate(M, t);
  const enemies = [], juice = [], shots = [];
  let kills = 0;
  for (const e of S.en) {
    if (t < e.t0 || e.f >= 1) continue;
    const pt = posAt(S.R, e.f);
    if (e.dead != null) {
      kills++;
      const age = t - e.dead;
      if (age < 0.35) enemies.push({ pt, t: e.ty, hp: 0, pop: age / 0.35 });
      if (age < 0.7) juice.push({ x: pt.x + 8, y: pt.y - 26 - age * 22, word: "+5", col: "#e2c07a" });
      continue;
    }
    enemies.push({ pt, t: e.ty, hp: Math.max(0.05, e.hp / e.max), frozen: e.frozen && t >= TF + 0.25 && t < TF + FREEZE, slow: false });
  }
  // ordinary fire: bolt zaps, frost shards, mortar shells, on a fixed beat per tower
  const alive = enemies.filter((e) => e.pop == null);
  S.towers.forEach((tw, i) => {
    const per = tw.t === "bolt" ? 0.6 : tw.t === "frost" ? 1.0 : 1.6, ph = ((t + i * 0.23) % per) / per;
    const tgt = alive.filter((e) => Math.hypot(e.pt.x - tw.x, e.pt.y - 4 - tw.y) < tw.rng).sort((a, b) => Math.hypot(a.pt.x - tw.x, a.pt.y - tw.y) - Math.hypot(b.pt.x - tw.x, b.pt.y - tw.y))[0];
    if (!tgt) return;
    if (tw.t === "bolt" && ph < 0.22) shots.push({ k: "bolt", from: tw, to: tgt.pt, a: ph / 0.22 });
    if (tw.t === "frost" && ph < 0.35) shots.push({ k: "frost", from: tw, to: tgt.pt, a: ph / 0.35 });
    if (tw.t === "mortar" && ph < 0.4) shots.push({ k: "mortar", from: tw, to: tgt.pt, a: ph / 0.4 });
  });
  const towers = S.towers.map((tw, i) => {
    let cd = Math.min(1, tw.c0 + t / TW[tw.t].cd);
    if (i === S.frostI && t >= TF) cd = (t - TF) / TW.frost.cd;
    if (i === S.boltI && t >= TC) cd = (t - TC) / TW.bolt.cd;
    if (i === S.boltI && t < TC) cd = 1;
    if (S.frostI < 0 && tw.t === "frost" && i === 1) cd = 1;
    return { p: tw.p, t: tw.t, cd };
  });
  const fx = {};
  const fT = S.towers[S.frostI >= 0 ? S.frostI : 1], bT = S.towers[S.boltI >= 0 ? S.boltI : 6];
  if (t >= TF - 0.35 && t < TF + 0.45) fx.tap = { x: fT.x, y: fT.y - 20, f: (t - TF + 0.35) / 0.8 };
  if (t >= TC - 0.35 && t < TC + 0.45) fx.tap = { x: bT.x, y: bT.y - 20, f: (t - TC + 0.35) / 0.8 };
  if (t >= TF && t < TF + 0.7) fx.nova = { x: fT.x, y: fT.y, r: fT.rng * 1.25, f: (t - TF) / 0.7 };
  if (t >= TF && t < TF + 1.2) fx.word = { x: fT.x, y: fT.y - 58, word: "FREEZE", col: "#bff6ff", f: (t - TF) / 1.2 };
  if (t >= TC && t < TC + 0.45 && S.chainT.length) {
    fx.chain = { from: bT, pts: S.chainT.map((e) => posAt(S.R, e.f)), f: (t - TC) / 0.45 };
  }
  if (t >= TC && t < TC + 1.2) fx.word = { x: bT.x, y: bT.y - 58, word: `CHAIN ×${S.chainT.length}`, col: "#fff0a0", f: (t - TC) / 1.2 };
  return { enemies, juice, shots, towers, fx, kills };
}

/* ───────── drawing the world ───────── */
function worldSvg(w, h, sc) {
  const M = sc.M || buildMap(w, h, sc.lvKey, sc.bare);
  const svg = svgEl(w, h, "art");
  const t = sc.t || 0;
  svg.append(s("defs", {},
    s("filter", { id: "gl8", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 7 })),
    s("filter", { id: "gl3", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 2.5 })),
    s("filter", { id: "gl14", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 14 })),
    s("linearGradient", { id: "ground", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#17133c" }), s("stop", { offset: 1, "stop-color": "#0b0920" })),
    s("pattern", { id: "hexg", width: 36, height: 20.8, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 10.4 L6 0 H18 L24 10.4 L18 20.8 H6Z M24 10.4 H36", fill: "none", stroke: "rgb(142 128 255 / 0.09)", "stroke-width": 1 })),
    s("radialGradient", { id: "vig", cx: "50%", cy: "50%", r: "72%" }, s("stop", { offset: 0.55, "stop-color": "#05041a", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#05041a", "stop-opacity": 0.7 })),
    ...orbDefs(),
  ));
  svg.append(s("rect", { width: w, height: h, fill: "url(#ground)" }), s("rect", { width: w, height: h, fill: "url(#hexg)" }));
  const r = rng(LV[sc.lvKey].seed * 13 + Math.round(w));
  for (let i = 0; i < 7; i++) svg.append(s("ellipse", { cx: r() * w, cy: r() * h, rx: 50 + r() * 70, ry: 30 + r() * 50, fill: r() < 0.5 ? "#3a2fa0" : "#14607a", opacity: 0.16, filter: "url(#gl14)" }));
  // the road: a sunken channel with lit rims and a flow of light toward the outpost
  const pathD = (R) => R.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join("");
  const rd = M.roads.map(pathD);
  const layer = (wd, col, extra) => rd.forEach((d) => svg.append(s("path", Object.assign({ d, fill: "none", stroke: col, "stroke-width": wd, "stroke-linecap": "round", "stroke-linejoin": "round" }, extra || {}))));
  layer(M.rw + 16, "#8e80ff", { opacity: 0.22, filter: "url(#gl8)" });
  layer(M.rw + 4, "#a99bff", { opacity: 0.75 });
  layer(M.rw, "#0c0a24");
  layer(M.rw - 6, "#151236");
  layer(2.2, "#b9b0ff", { "stroke-dasharray": "3 13", "stroke-dashoffset": (-t * 26).toFixed(1), opacity: 0.55 });
  // decor: dark rock clusters with lit edges and a few crystals
  for (let i = 0; i < 60; i++) {
    const x = 14 + r() * (w - 28), y = M.y0 + 8 + r() * (h - M.y0 - 14);
    if (M.dRoad(x, y) < M.rw / 2 + 18 || M.pads.some((p) => Math.hypot(p.x - x, p.y - y) < 36) || M.inKeep(x, y) || M.gates.some((g) => Math.hypot(g.x - x, g.y - y) < 40)) continue;
    if (r() < 0.45) continue;
    svg.append(rockCluster(x, y, 0.75 + r() * 0.4, i + 5));
  }
  // range ring of the selected socket
  if (sc.sel) {
    const P = M.pads[sc.sel.p], rr = TW[sc.sel.t].range * M.kScale, col = TW[sc.sel.t].col;
    svg.append(s("circle", { cx: P.x, cy: P.y, r: rr, fill: col, opacity: 0.12 }), s("circle", { cx: P.x, cy: P.y, r: rr, fill: "none", stroke: col, "stroke-width": 2, "stroke-dasharray": "7 6", opacity: 0.9 }));
  }
  // frost nova (under the standing things)
  if (sc.fx && sc.fx.nova) {
    const n = sc.fx.nova, rr = n.r * (0.3 + 0.7 * ease(n.f));
    svg.append(s("circle", { cx: n.x, cy: n.y, r: rr, fill: "#5ee6ff", opacity: 0.22 * (1 - n.f * 0.6) }), s("circle", { cx: n.x, cy: n.y, r: rr, fill: "none", stroke: "#dffbff", "stroke-width": 3 * (1 - n.f) + 1, opacity: 1 - n.f * 0.7 }));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; svg.append(s("path", { d: starPath(n.x + Math.cos(a) * rr * 0.9, n.y + Math.sin(a) * rr * 0.9, 4, 1.4), fill: "#e8fdff", opacity: 1 - n.f })); }
  }
  // standing things, sorted down the screen
  const items = [];
  const dim = sc.fin === "loss";
  M.pads.forEach((p, i) => {
    const tw = sc.towers.find((q) => q.p === i), isSel = sc.sel && sc.sel.p === i;
    items.push({ y: p.y, draw: () => {
      const g = s("g", {});
      g.append(pad(p.x, p.y, tw ? "built" : isSel ? "sel" : "empty"));
      if (tw) {
        if (!dim && tw.cd != null) g.append(cdRing(p.x, p.y, tw.t, tw.cd));
        g.append(s("g", { transform: `translate(${p.x} ${p.y + 1})` }, towerBody(tw.t, dim)));
      }
      return g;
    } });
  });
  sc.enemies.forEach((e) => {
    const pt = e.pt;
    items.push({ y: pt.y + 1, draw: () => enemy(e.t, pt.x, pt.y, e.hp, 1.05 * M.kScale, { frozen: e.frozen, pop: e.pop }) });
  });
  items.sort((a, b) => a.y - b.y);
  M.gates.forEach((g) => svg.append(portal(g.x, g.y + 6, M.kScale)));
  items.forEach((it) => svg.append(it.draw()));
  const kk = 0.9 * M.kScale;
  svg.append(core(M.kx, M.ky, kk, sc.fin));
  const hs = s("g", {});
  for (let i = 0; i < 4; i++) hs.append(s("path", { d: heartPath(M.kx - 33 + i * 22, M.ky - 88 * kk, 1.5), fill: i < sc.hearts ? "#ff5a6e" : "rgb(255 255 255 / 0.2)", stroke: "#2a1018", "stroke-width": 1.2 }));
  svg.append(hs);
  // shots
  for (const sh of sc.shots) {
    const fx0 = sh.from.x, fy0 = sh.from.y - 30, ex = sh.to.x, ey = sh.to.y - 10;
    if (sh.k === "bolt") {
      const pts = [[fx0, fy0]], n = 5;
      for (let i = 1; i < n; i++) { const q = i / n; pts.push([fx0 + (ex - fx0) * q + (i % 2 ? 5 : -5), fy0 + (ey - fy0) * q + (i % 2 ? -3 : 4)]); }
      pts.push([ex, ey]);
      const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
      svg.append(s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": 7, opacity: 0.5, filter: "url(#gl3)" }), s("path", { d, fill: "none", stroke: "#fffbe0", "stroke-width": 2.2, "stroke-linejoin": "round" }));
    } else if (sh.k === "frost") {
      const q = sh.a, sx = lerp(fx0, ex, q), sy = lerp(fy0, ey, q), a = (Math.atan2(ey - fy0, ex - fx0) * 180) / Math.PI;
      svg.append(s("path", { d: `M${fx0} ${fy0}L${sx} ${sy}`, stroke: "#5ee6ff", "stroke-width": 2, opacity: 0.45, "stroke-dasharray": "2 5" }),
        s("g", { transform: `translate(${sx} ${sy}) rotate(${a})` }, s("circle", { r: 7, fill: "#5ee6ff", opacity: 0.4, filter: "url(#gl3)" }), s("path", { d: "M-8 0 L0 -4 L9 0 L0 4Z", fill: "#e8fdff", stroke: "#5ee6ff", "stroke-width": 1.2 })));
    } else {
      const q = sh.a, sx = lerp(fx0, ex, q), sy = lerp(fy0, ey + 9, q) - 46 * Math.sin(Math.PI * q);
      const cxp = (fx0 + ex) / 2, cyp = Math.min(fy0, ey) - 70;
      svg.append(s("path", { d: `M${fx0} ${fy0}Q${cxp} ${cyp} ${ex} ${sh.to.y}`, fill: "none", stroke: "#ff9a62", "stroke-width": 1.6, "stroke-dasharray": "3 6", opacity: 0.7 }),
        s("ellipse", { cx: ex, cy: sh.to.y, rx: 24, ry: 11, fill: "rgb(255 122 61 / 0.18)", stroke: "#ff9a62", "stroke-width": 1.6, "stroke-dasharray": "5 4" }),
        s("circle", { cx: sx, cy: sy, r: 9, fill: "#ff7a3d", opacity: 0.45, filter: "url(#gl3)" }), s("circle", { cx: sx, cy: sy, r: 4.5, fill: "url(#tg-ember)" }));
    }
  }
  // the special that was fired: chain lightning
  if (sc.fx && sc.fx.chain) {
    const c = sc.fx.chain, pts = [[c.from.x, c.from.y - 32], ...c.pts.map((p) => [p.x, p.y - 10])];
    let d = "M" + pts[0][0] + " " + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      for (let k = 1; k <= 4; k++) { const q = k / 4; d += `L${(lerp(x0, x1, q) + (k < 4 ? (k % 2 ? 6 : -6) : 0)).toFixed(1)} ${(lerp(y0, y1, q) + (k < 4 ? (k % 2 ? -4 : 5) : 0)).toFixed(1)}`; }
    }
    const op = 1 - c.f * 0.7;
    svg.append(s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": 12, opacity: 0.5 * op, filter: "url(#gl3)" }), s("path", { d, fill: "none", stroke: "#fffbe0", "stroke-width": 3, opacity: op, "stroke-linejoin": "round" }));
    for (const [x, y] of pts.slice(1)) svg.append(s("path", { d: starPath(x, y, 11, 3.5), fill: "#fff6c4", opacity: op }));
  }
  // the tap: a fingertip ring on the tower
  if (sc.fx && sc.fx.tap) {
    const tp = sc.fx.tap, f = tp.f;
    svg.append(s("circle", { cx: tp.x, cy: tp.y, r: 13 + f * 22, fill: "none", stroke: "#ffffff", "stroke-width": 3 * (1 - f) + 0.5, opacity: 1 - f }),
      s("circle", { cx: tp.x, cy: tp.y, r: 13, fill: "rgb(255 255 255 / 0.35)", stroke: "#fff", "stroke-width": 2, opacity: f < 0.6 ? 0.95 : (1 - f) * 2.4 }));
  }
  // finishes
  if (sc.fin === "win") {
    const rb = rng(88);
    svg.append(s("path", { d: `M${M.kx - 16} ${M.ky - 60 * kk}L${M.kx - 40} 0H${M.kx + 40}L${M.kx + 16} ${M.ky - 60 * kk}Z`, fill: "#ffd23f", opacity: 0.18, filter: "url(#gl8)" }),
      s("circle", { cx: M.kx, cy: M.ky - 40, r: 76, fill: "#ffd23f", opacity: 0.18, filter: "url(#gl14)" }));
    for (let i = 0; i < 34; i++) { const a = rb() * Math.PI * 2, d = 30 + rb() * 90; svg.append(s("path", { d: starPath(M.kx + Math.cos(a) * d, M.ky - 40 + Math.sin(a) * d * 0.8, 3 + rb() * 4, 1.3), fill: ["#ffd23f", "#fff3a0", "#a99bff", "#ffffff", "#5ee6ff"][Math.floor(rb() * 5)], opacity: 0.9 })); }
    M.roads.forEach((R) => svg.append(s("path", { d: pathD(R), fill: "none", stroke: "#e2c07a", "stroke-width": 2, opacity: 0.6 })));
  }
  svg.append(s("rect", { width: w, height: h, fill: "url(#vig)" }));
  if (sc.fin === "loss") {
    svg.append(s("rect", { width: w, height: h, fill: "rgb(40 4 16 / 0.12)" }), s("circle", { cx: M.kx, cy: M.ky - 30, r: 80, fill: "#ff3b5c", opacity: 0.35, filter: "url(#gl14)" }));
    const sm = rng(5); for (let i = 0; i < 6; i++) svg.append(s("circle", { cx: M.kx - 14 + sm() * 30, cy: M.ky - 76 - i * 11, r: 5 + i * 2, fill: "#2a2238", opacity: 0.55 - i * 0.06 }));
  }
  svg.__M = M;
  return svg;
}

/* ───────── scenes ───────── */
function wavesText(level, from, n) {
  return WAVES[level].slice(from, from + n).map((t, i) => ({ n: from + i + 1, mix: t.split(" ").map((q) => [q[0], +q.slice(1)]) }));
}
const ALL7 = [["bolt", 1], ["frost", 1], ["bolt", 1], ["mortar", 1], ["mortar", 1], ["frost", 1], ["bolt", 1]];
function scene(state, t) {
  const lvKey = isLevel(state) ? state : "normal";
  const L = LV[lvKey];
  const sc = { lvKey, L, state, fin: state === "win" || state === "reveal" ? "win" : state === "loss" ? "loss" : "", bare: state === "win" || state === "loss" || state === "reveal", wave: 0, coins: 150, hearts: 4, towers: [], sel: null, pick: null, enemies: [], shots: [], strip: [], score: 0, timer: 0.98, fx: {}, juice: [], t: 0 };
  const T = (list) => list.map(([k, cd], p) => ({ p, t: k, cd }));
  if (state === "start") {
    sc.strip = wavesText("normal", 0, 3); sc.hint = "Tap a socket, then pick a tower";
  } else if (state === "play-a") {
    sc.wave = 3; sc.coins = 140; sc.score = 41; sc.timer = 0.7;
    sc.towers = [{ p: 0, t: "bolt", cd: 0.6 }, { p: 1, t: "frost", cd: 1 }, { p: 2, t: "bolt", cd: 0.3 }, { p: 4, t: "mortar", cd: 0.8 }];
    sc.sel = { p: 3, t: "mortar" }; sc.pick = "mortar";
    sc.strip = wavesText("normal", 3, 3);
    sc.later = [["bolt", 0, 3, "a", 0.7], ["frost", 1, 0, "r", 0.5], ["mortar", 3, 6, "a", 0.9]];
    sc.extra = [[0.05, "r", 1], [0.12, "g", 0.9], [0.62, "a", 1], [0.7, "r", 1], [0.8, "g", 1]];
  } else if (state === "play-b" || state === "clip") {
    sc.clipT = state === "play-b" ? 3.1 : t; sc.t = sc.clipT;
    sc.wave = 6; sc.hearts = 3; sc.timer = 0.34 - sc.clipT * 0.004;
    sc.strip = wavesText("normal", 6, 2); sc.early = true;
  } else if (state === "win" || state === "reveal") {
    sc.wave = 8; sc.coins = 40; sc.hearts = 3; sc.score = 169; sc.timer = 0.06;
    sc.towers = T([...ALL7, ["mortar", 1]]);
  } else if (state === "loss") {
    sc.wave = 6; sc.coins = 12; sc.hearts = 0; sc.score = 69; sc.timer = 0.24; sc.secs = 9;
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }, { p: 2, t: "bolt" }, { p: 3, t: "mortar" }, { p: 4, t: "bolt" }];
    sc.extra = [[0.99, "g", 0.5], [0.97, "r", 0.3], [0.95, "a", 0.4], [0.91, "r", 0.6], [0.87, "a", 0.8], [0.83, "g", 1], [0.78, "a", 1], [0.71, "r", 1], [0.63, "a", 1]];
  } else {
    sc.wave = 2; sc.coins = 130; sc.score = 14; sc.timer = 0.9;
    sc.strip = wavesText(lvKey, 2, 3);
    sc.towers = [{ p: 0, t: "bolt", cd: 0.7 }, { p: 1, t: "frost", cd: 0.4 }];
    sc.mix = WAVES[lvKey][1].split(" ").map((q) => [q[0], +q.slice(1)]);
  }
  return sc;
}
function placeEnemies(sc, M) {
  const tail = M.roads.length - 1;
  if (sc.clipT != null) {
    const C = clipState(M, sc.clipT);
    Object.assign(sc, { enemies: C.enemies, juice: C.juice, shots: C.shots, towers: C.towers, fx: C.fx });
    sc.coins = 85 + C.kills * 5; sc.score = 96 + C.kills * 4;
    return;
  }
  const out = [];
  if (sc.state === "play-a") {
    sc.later.forEach(([k, ti, shift, t, hp]) => out.push({ pt: nearOn(M, sc.towers[ti].p, shift), t, hp }));
    sc.extra.forEach(([f, t, hp]) => out.push({ pt: posAt(M.roads[0], f), t, hp }));
    sc.shots = sc.later.map(([k, ti], i) => ({ k, from: M.pads[sc.towers[ti].p], to: out[i].pt, a: 0.6 }));
  } else if (sc.state === "loss") {
    sc.extra.forEach(([f, t, hp]) => out.push({ pt: posAt(M.roads[tail], f), t, hp }));
  } else if (sc.mix) {
    let i = 0;
    const lanes = sc.lvKey === "expert" || sc.lvKey === "hard" ? [0, 1] : [0];
    for (const [t, n] of sc.mix) for (let q = 0; q < Math.min(n, 3); q++, i++) {
      const lane = lanes[i % lanes.length];
      out.push({ pt: posAt(M.roads[lane], 0.05 + Math.floor(i / lanes.length) * 0.07 + (t === "f" ? 0.06 : 0)), t, hp: 1 });
    }
  }
  sc.enemies = out;
}
// the reveal's marks: where the specials landed and what the core kept
function revealMarks(svg, M) {
  const tag = (x, y, txt, col) => {
    const wd = txt.length * 6.6 + 16, xx = clamp(x - wd / 2, 6, M.w - wd - 6);
    svg.append(s("rect", { x: xx, y: y - 13, width: wd, height: 20, rx: 10, fill: "rgb(6 5 20 / 0.9)", stroke: col, "stroke-width": 1.5 }),
      s("text", { x: xx + wd / 2, y: y + 1.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col }, txt));
  };
  const f = M.pads[1], b = M.pads[6];
  svg.append(s("circle", { cx: f.x, cy: f.y, r: TW.frost.range * M.kScale * 1.25, fill: "none", stroke: "#5ee6ff", "stroke-width": 1.6, "stroke-dasharray": "5 5", opacity: 0.8 }));
  tag(f.x, f.y + 34, "Freeze ×3: held 6", "#5ee6ff");
  tag(b.x, b.y - 58, "Chain ×2: 7 hit", "#ffd23f");
  tag(M.kx, M.ky - 112 * M.kScale, "3 of 4 hearts", "#ff8a9a");
}

/* ───────── the band, the wave strip and page fittings ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .pills .pill{padding:0 9px;gap:5px}
  .pill.lvl{color:var(--jz-text);font-weight:800;background:color-mix(in srgb,var(--grp) 34%,rgb(4 6 12 / .7))}
  .pips{display:inline-flex;gap:2px;align-items:center}
  .wstrip{position:absolute;z-index:4;left:10px;right:10px;top:46px;height:38px;display:flex;gap:6px}
  .wchip{flex:1 1 0;min-width:0;height:38px;border-radius:12px;background:rgb(6 5 20 / .78);border:1px solid rgb(142 128 255 / .3);display:flex;align-items:center;gap:3px;padding:0 6px}
  .wchip.next{border-color:#a99bff;box-shadow:0 0 10px rgb(142 128 255 / .45)}
  .wchip .wn{font-size:13px;font-weight:800;color:var(--jz-text-2);margin-right:2px}
  .wchip .ei{display:flex;align-items:center}
  .wchip .ei b{font-size:14px;font-weight:800;color:var(--jz-text);margin-left:-1px;margin-right:3px}
  .wchip.last{flex:0 0 auto;padding:0 10px;font-size:13px;font-weight:700;color:var(--jz-gold);border-color:rgb(226 192 122 / .6)}
  .op-band{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:8px}
  .op-row{display:flex;gap:8px}
  .tb{flex:1 1 0;min-width:0;border-radius:12px;background:rgb(10 8 32 / .82);border:1px solid rgb(142 128 255 / .35);box-shadow:0 3px 0 var(--jz-ledge-2);display:flex;align-items:center;gap:4px;padding:0 6px 0 2px}
  .tb.sel{border:2px solid var(--jz-cyan);background:rgb(24 40 96 / .9);box-shadow:0 0 14px rgb(34 228 255 / .4),0 3px 0 var(--jz-ledge-2)}
  .tb.dim{opacity:.5}
  .tb svg{flex:none}
  .tb .tt{display:flex;flex-direction:column;min-width:0;gap:1px}
  .tb .tn{font-size:14px;line-height:16px;font-weight:800;color:var(--jz-text);white-space:nowrap}
  .tb .tc{display:flex;align-items:center;gap:3px;font-size:13px;line-height:15px;font-weight:800;color:var(--jz-gold)}
  .tb.dim .tc{color:var(--jz-loss)}
  .tb .ts{font-size:13px;line-height:15px;font-weight:700;white-space:nowrap}
  .send{flex:1 1 auto;height:44px;gap:10px;font-size:16px;font-weight:800}
  .send small{font-size:13px;font-weight:700;opacity:.8}
  .send.off{opacity:.45}
  .op-call{position:absolute;z-index:5;transform:translate(-50%,-100%);padding:6px 10px;border-radius:12px;background:rgb(6 5 20 / .92);border:1.5px solid #ff9a62;box-shadow:0 0 14px rgb(255 122 61 / .4);display:flex;flex-direction:column;white-space:nowrap}
  .op-call b{font-size:14px;line-height:17px;font-weight:800;color:#ffb38a}
  .op-call span{font-size:13px;line-height:16px;font-weight:600;color:var(--jz-text-2)}
  .op-word{position:absolute;z-index:5;transform:translate(-50%,-50%);font-size:20px;font-weight:900;letter-spacing:.6px;font-stretch:115%;white-space:nowrap;text-shadow:0 0 12px currentColor,0 2px 3px #000}
  `;
  document.head.append(css);
})();
function coinSvg(sz) {
  return s("svg", { width: sz, height: sz, viewBox: "0 0 12 12" }, s("circle", { cx: 6, cy: 6, r: 5.4, fill: "#e2c07a", stroke: "#a8843e", "stroke-width": 1 }), s("circle", { cx: 6, cy: 6, r: 3, fill: "none", stroke: "#fbedc4", "stroke-width": 1 }));
}
function heartSvg(on) {
  return s("svg", { width: 15, height: 14, viewBox: "0 0 10 9" }, s("path", { d: "M5 9 L1.1 5.1 A2.45 2.45 0 0 1 5 1.9 A2.45 2.45 0 0 1 8.9 5.1Z", fill: on ? "#ff5a6e" : "rgb(255 255 255 / 0.2)" }));
}

page({
  kind: "arcade",
  grp: "strategy",
  motif: '<path d="M14 3 20 12 14 25 8 12Z" fill="currentColor"/><path d="M3 25h22" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M5 13 7 8M23 13l-2-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  render(state, t) {
    const sc = scene(state, t);
    const L = sc.L, fin = state === "win" || state === "loss";
    if (state === "reveal") {
      return {
        name: "Outpost",
        reveal: {
          score: 169, title: "Outpost held", sub: "8 of 8 waves", mode: "Practice · Normal",
          left: "8 towers, 5 specials fired", right: "1 heart lost",
          board: (w, hgt) => { const M = buildMap(w, hgt, sc.lvKey, true); sc.M = M; placeEnemies(sc, M); const sv = worldSvg(w, hgt, sc); revealMarks(sv, M); return sv; },
        },
        after: () => setTimeout(() => {
          for (const el of document.querySelectorAll(".rv-strip [data-fit]")) {
            let fs = parseFloat(getComputedStyle(el).fontSize);
            while (el.scrollWidth > el.clientWidth + 0.5 && fs > 10) { fs -= 0.5; el.style.fontSize = fs + "px"; }
          }
        }, 30),
      };
    }
    const band = fin ? 0 : innerHeight < 760 ? 128 : 144;
    const p = {
      name: "Outpost",
      score: sc.score,
      timer: sc.timer,
      secs: sc.secs,
      band,
      finish: fin ? state : null,
      pills: [["Wave", `${sc.wave}/${L.waves}`, sc.fin === "win" ? "good" : "acc"], ["", null], ["", null], "sp", [LV_TAG[sc.lvKey], null, "", "lvl"]],
      world: (w, hgt) => {
        const M = buildMap(w, hgt, sc.lvKey, sc.bare);
        sc.M = M;
        placeEnemies(sc, M);
        return worldSvg(w, hgt, sc);
      },
      controls(bandEl) {
        bandEl.classList.add("op-band");
        const row = h("div", { class: "op-row", style: { height: band - 62 + "px" } });
        for (const k of ["bolt", "frost", "mortar"]) {
          const T = TW[k];
          row.append(h("div", { class: "tb" + (sc.pick === k ? " sel" : "") + (sc.coins < T.cost ? " dim" : "") }, towerIcon(k, 34),
            h("div", { class: "tt" }, h("span", { class: "tn" }, T.name), h("span", { class: "tc" }, coinSvg(12), String(T.cost)), h("span", { class: "ts", style: { color: T.col } }, T.sp))));
        }
        const off = state === "start";
        bandEl.append(row, h("div", { class: "op-row" }, h("div", { class: "btn gold send" + (off ? " off" : "") }, "Send early", h("small", {}, off ? "no wave yet" : `+20 coins, wave ${sc.wave + 1} now`))));
      },
      overlay(field, w, hgt) {
        const pills = field.querySelector(".pills");
        pills.children[1].append(coinSvg(15), h("b", { class: "gold" }, String(sc.coins)));
        pills.children[2].append(h("span", { class: "pips" }, [0, 1, 2, 3].map((i) => heartSvg(i < sc.hearts))));
        const M = sc.M;
        // the clip's score and coins come from its sim, which needs the field's size: put them in the header now
        const hb = document.querySelector(".hz-r b"); if (hb) hb.textContent = String(sc.score);
        for (const j of sc.juice || []) field.append(h("div", { class: "juice", style: { left: j.x + "px", top: j.y + "px", color: j.col, fontSize: "14px" } }, j.word));
        const fw = sc.fx && sc.fx.word;
        if (fw) field.append(h("div", { class: "op-word", style: { left: clamp(fw.x, 70, w - 70) + "px", top: fw.y - fw.f * 14 + "px", color: fw.col, opacity: String(Math.min(1, (1 - fw.f) * 3)) } }, fw.word));
        if (fin) return;
        const strip = h("div", { class: "wstrip" });
        sc.strip.forEach((wv, i) => strip.append(h("div", { class: "wchip" + (i === 0 ? " next" : "") }, h("span", { class: "wn" }, "W" + wv.n), ...wv.mix.map(([ty, n]) => h("span", { class: "ei" }, icon(ty, 22), h("b", {}, String(n)))))));
        if (sc.strip.length < 3) strip.append(h("div", { class: "wchip last" }, "Final wave"));
        field.append(strip);
        if (sc.hint) field.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: 0, right: 0, bottom: "10px", zIndex: 4 } }, sc.hint));
        if (state === "play-a") {
          const P = M.pads[3];
          field.append(h("div", { class: "op-call", style: { left: clamp(P.x, 100, w - 100) + "px", top: P.y - 50 + "px" } }, h("b", {}, "Mortar: splash"), h("span", {}, "cracks armour, misses flyers")));
        }
      },
    };
    if (state === "win") p.run = { win: true, title: "Outpost held", sub: "8 of 8 waves, one heart lost", score: "169", y: 0.12 };
    if (state === "loss") p.run = { win: false, title: "Outpost fell", sub: "wave 6 of 8, all hearts lost", score: "69", y: 0.12 };
    return p;
  },
});
