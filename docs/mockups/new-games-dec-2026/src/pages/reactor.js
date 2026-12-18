// title: The Reactor (mockup)
// captions: {"start": "A lit control room: glass gauges, the core behind its dome, three backlit keys; ghost thumbs show the two-thumb grip.", "play-a": "Alarm 2, pressure spike: one thumb holds Vent, the other taps Pump 2 next.", "play-b": "Chasing overdrive (power in the gold ×2 stripe) has let heat run away: Coolant held, nine seconds left.", "win": "Stable to the end, every alarm cleared: the core calms and lights gold.", "loss": "Heat hits the top: meltdown, a white-hot cracked core and a red board.", "reveal": "The reveal: three gauge traces, time out of band in red, the overdrive stripe and every alarm marked.", "easy": "Easy: wide bands, slow drift, 3 alarms of 3 steps, each pad moves one gauge.", "normal": "Normal: 5 alarms of 4 steps, each pad moves two gauges.", "hard": "Hard: narrow bands, faster drift (two chevrons), 7 alarms of 5 steps queued back to back.", "expert": "Expert: narrowest bands, fastest drift, 9 alarms of 6 steps that hide after the first; still three pads.", "clip": "An alarm lands: Vent brings pressure down, four taps clear it, power drifts into overdrive ×2, then Coolant catches heat."}
// The Reactor, drawn for the arcade frame (Joulz group). The world: the reactor core at the top, three big gauges (heat,
// power, pressure) each with a green band, a needle and a tick or cross, and one alarm sequence at a time at the foot of
// the world. The three hold-pads live in the control band under the field, the same three at every level. Each gauge has
// its own glyph (flame, bolt, dial), and the pads show what they move with those glyphs and arrows, not words.
const RC = {
  easy: { span: 0.36, N: 3, steps: 3, drift: 1, nm: "Easy", one: true },
  normal: { span: 0.28, N: 5, steps: 4, drift: 1, nm: "Normal" },
  hard: { span: 0.2, N: 7, steps: 5, drift: 2, nm: "Hard", queue: true },
  expert: { span: 0.14, N: 9, steps: 6, drift: 3, nm: "Expert", hidden: true },
};
const GA = [
  { key: "heat", name: "HEAT", col: "#ff8a2b", hi: "#ffd0a0", bandC: 0.46 },
  { key: "power", name: "POWER", col: "#e2c07a", hi: "#fff0c0", bandC: 0.6 },
  { key: "press", name: "PRESSURE", col: "#58c4ff", hi: "#c8ecff", bandC: 0.4 },
];
const PADS = [
  { key: "rods", name: "Rods", fx: [["up", 1], ["up", 0, 1]] },
  { key: "cool", name: "Coolant", fx: [["down", 0], ["down", 1, 1]] },
  { key: "vent", name: "Vent", fx: [["down", 2], ["down", 1, 1]] },
];
const STEPS = {
  press: ["Valve B", "Pump 2", "Scram", "Relay 3", "Seal A", "Vent 1"],
  heat: ["Seal A", "Pump 1", "Relay 3", "Scram", "Valve A", "Vent 2"],
  power: ["Relay 1", "Valve C", "Scram", "Pump 3", "Seal B", "Vent 1"],
};
const GI = { heat: 0, power: 1, press: 2 };
const OD = 0.08; // the overdrive stripe: the top 8 points of the power band
const TITLES = { press: "Pressure spike", heat: "Coolant loss", power: "Grid surge" };
const RX_MOTIF = '<circle cx="14" cy="14" r="10.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="14" cy="14" r="4" fill="currentColor"/><path d="M14 3.5V8M14 20V24.5M3.5 14H8M20 14H24.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
let RU = 0;

const tx = (x, y, txt, o = {}) => s("text", { x, y, "font-size": o.size || 13, "font-weight": o.w || 700, fill: o.fill || "#eef2ff", "text-anchor": o.anchor || "start", "letter-spacing": o.ls || 0, opacity: o.op }, txt);
function band(S, gi) { const c = GA[gi].bandC, sp = S.C.span; return [c - sp / 2, c + sp / 2]; }
function gstat(S, gi) { const [lo, hi] = band(S, gi), l = S.levels[gi]; return l > hi ? "hot" : l < lo ? "cold" : "in"; }

// each gauge's glyph: flame (heat), bolt (power), dial (pressure)
function gGlyph(gi, x, y, sz, col, fill) {
  const k = sz / 20, g = s("g", { transform: `translate(${x} ${y}) scale(${k})`, fill: fill ? col : "none", stroke: col, "stroke-width": fill ? 0 : 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  if (gi === 0) g.append(s("path", { d: "M0 -9C5 -4 7 0 6 4A6 6 0 0 1 -6 4C-7 0 -4 -3 -2 -5C-2 -2 -1 0 1 0C2 -3 1 -6 0 -9Z", fill: col, stroke: "none" }));
  else if (gi === 1) g.append(s("path", { d: "M2 -9L-6 1.5H-0.5L-2 9L6 -2H1Z", fill: col, stroke: "none" }));
  else g.append(s("circle", { r: 7.5, fill: "none", stroke: col, "stroke-width": 2.2 }), s("path", { d: "M0 0L4.5 -4", fill: "none", stroke: col, "stroke-width": 2.4 }), s("circle", { r: 1.8, fill: col, stroke: "none" }));
  return g;
}
function stepGlyph(kind, cx, cy, col, sz) {
  const k = sz / 20, g = s("g", { transform: `translate(${cx} ${cy}) scale(${k})`, fill: "none", stroke: col, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  if (kind === "Valve") g.append(s("circle", { r: 6 }), s("path", { d: "M-9 0H-6M6 0H9M0 -6V-9M-3 -9H3" }));
  else if (kind === "Pump") g.append(s("circle", { r: 7 }), s("path", { d: "M0 -3.5A3.5 3.5 0 1 1 -3 2M0 -3.5L-3 -5.5M0 -3.5L-2 -0.5" }));
  else if (kind === "Scram") g.append(s("path", { d: "M-6 -8V2M0 -8V6M6 -8V2" }), s("path", { d: "M-4 6L0 10L4 6" }));
  else if (kind === "Relay") g.append(s("path", { d: "M-9 3H-4L-1 -5L3 5L6 -3H9" }));
  else if (kind === "Seal") g.append(s("rect", { x: -6, y: -2, width: 12, height: 9, rx: 2 }), s("path", { d: "M-3.5 -2V-5A3.5 3.5 0 0 1 3.5 -5V-2" }));
  else g.append(s("path", { d: "M-8 6C-4 0 -4 0 0 -6M0 6C4 0 4 0 8 -6M-8 -2L-4 -6" }));
  return g;
}
const tri = (x, y, dir, w, hh, col, op = 1) => s("path", { d: dir === "up" ? `M${x} ${y - hh / 2}L${x + w} ${y + hh / 2}L${x - w} ${y + hh / 2}Z` : `M${x} ${y + hh / 2}L${x + w} ${y - hh / 2}L${x - w} ${y - hh / 2}Z`, fill: col, opacity: op });
const tick = (cx, cy, r, col, sw = 2.4) => s("path", { d: `M${cx - r * 0.5} ${cy}L${cx - r * 0.1} ${cy + r * 0.42}L${cx + r * 0.55} ${cy - r * 0.45}`, fill: "none", stroke: col, "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round" });
const cross = (cx, cy, r, col, sw = 2.4) => s("path", { d: `M${cx - r * 0.42} ${cy - r * 0.42}L${cx + r * 0.42} ${cy + r * 0.42}M${cx + r * 0.42} ${cy - r * 0.42}L${cx - r * 0.42} ${cy + r * 0.42}`, fill: "none", stroke: col, "stroke-width": sw, "stroke-linecap": "round" });
const warnTri = (x, y, sz, col) => s("g", {}, s("path", { d: `M${x} ${y - sz * 0.55}L${x + sz * 0.6} ${y + sz * 0.45}H${x - sz * 0.6}Z`, fill: col, "stroke-linejoin": "round" }), s("path", { d: `M${x} ${y - sz * 0.2}V${y + sz * 0.1}`, stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" }), s("circle", { cx: x, cy: y + sz * 0.27, r: 1.2, fill: "#fff" }));

/* ───────── scenes ───────── */
const al = (gk, n, done, tf, o = {}) => ({ g: gk, steps: STEPS[gk].slice(0, n), done, tf, ...o });
function buildScene(state, t) {
  const lk = isLevel(state) ? state : "normal", C = RC[lk];
  const S = { lk, C, state, levels: [0.46, 0.6, 0.4], drift: [["up", 1], ["down", 1], ["up", 1]], alarm: null, held: [], pulse: [], mode: "calm", out: 0, score: 0, secs: 60, fin: null, alarmN: 1, taps: [] };
  S.t = 1.7;
  if (state === "start") { S.idle = { title: "Hold a pad to move a gauge", sub: `Keep all three in their bands · first alarm in 6 s` }; }
  else if (state === "play-a") {
    S.levels = [0.47, 0.6, 0.63]; S.drift = [["up", 1], ["down", 1], ["down", 1]];
    S.alarm = al("press", 4, 1, 0.62); S.held = ["vent"]; S.finger = 1;
    S.out = 58; S.score = 41; S.secs = 38; S.alarmN = 2;
  } else if (state === "play-b") {
    S.levels = [0.83, 0.7, 0.42]; S.drift = [["up", 2], ["down", 1], ["up", 1]];
    S.alarm = al("heat", 4, 2, 0.28); S.held = ["cool"]; S.mode = "hot"; S.od = true;
    S.out = 61; S.score = 128; S.secs = 9; S.alarmN = 4;
  } else if (state === "win") {
    S.levels = [0.45, 0.6, 0.4]; S.drift = null; S.alarm = al("press", 4, 4, 1, { cleared: true }); S.mode = "win"; S.fin = "win";
    S.out = 93; S.score = 186; S.secs = 0; S.alarmN = 5;
  } else if (state === "loss") {
    S.levels = [1, 0.88, 0.6]; S.drift = [["up", 3], ["up", 1], ["up", 1]]; S.alarm = al("heat", 4, 1, 0, { failed: true }); S.mode = "melt"; S.fin = "loss";
    S.out = 40; S.score = 62; S.secs = 29; S.alarmN = 3;
  } else if (state === "clip") return clipScene(t);
  else {
    const n = C.steps, d = C.drift;
    if (lk === "easy") { S.levels = [0.52, 0.6, 0.45]; S.drift = [["up", d], ["down", d], ["up", d]]; S.alarm = al("heat", n, 0, 0.95); S.pulse = ["cool"]; }
    else if (lk === "normal") { S.levels = [0.44, 0.7, 0.4]; S.drift = [["up", d], ["up", d], ["down", d]]; S.alarm = al("power", n, 0, 0.95); S.pulse = ["vent"]; }
    else if (lk === "hard") { S.levels = [0.5, 0.62, 0.48]; S.drift = [["up", d], ["down", d], ["up", d]]; S.alarm = al("press", n, 1, 0.8, { queued: 1 }); S.pulse = ["vent"]; S.alarmN = 4; }
    else { S.levels = [0.5, 0.57, 0.44]; S.drift = [["up", d], ["down", d], ["up", d]]; S.alarm = al("press", n, 1, 0.86, { hidden: true }); S.pulse = ["vent"]; S.alarmN = 3; }
    S.secs = 60 - (S.alarmN - 1) * 8;
  }
  if (S.od == null) S.od = false;
  return S;
}
// the 8 s clip: an alarm lands, Vent brings pressure down, four taps clear it, then Coolant catches the heat
const TAPS = [3.2, 4.0, 4.8, 5.6];
function clipScene(t) {
  const C = RC.normal;
  const S = { lk: "normal", C, state: "clip", held: [], pulse: [], mode: "calm", fin: null, alarmN: 2, taps: [] };
  const wob = (i) => 0.006 * Math.sin(t * 4.2 + i * 2.1);
  const press = t < 1.4 ? lerp(0.5, 0.66, t / 1.4) : t < 3 ? lerp(0.66, 0.44, ease((t - 1.4) / 1.6)) : 0.44 + 0.01 * Math.sin(t * 2);
  const heat = t < 6.2 ? 0.44 + 0.2 * span(t, 2, 6.2) : lerp(0.64, 0.47, ease((t - 6.2) / 1.3));
  const power = 0.6 - 0.05 * span(t, 1.4, 3) + 0.14 * span(t, 3.2, 6) - 0.07 * span(t, 6.2, 7.6);
  S.levels = [heat + wob(0), power + wob(1), press + wob(2)];
  S.t = t;
  S.od = S.levels[1] >= GA[1].bandC + C.span / 2 - OD;
  S.drift = [[t < 6.2 ? "up" : "down", t < 6.2 ? 1 : 2], [t > 1.4 && t < 3 ? "down" : "up", 1], [t < 1.4 ? "up" : t < 3 ? "down" : "up", t > 1.4 && t < 3 ? 2 : 1]];
  if (t >= 1.4 && t < 3.0) S.held.push("vent");
  if (t >= 6.2 && t < 7.6) S.held.push("cool");
  if (t >= 1.0 && t < 1.4) S.pulse.push("vent");
  if (t >= 5.4 && t < 6.2) S.pulse.push("cool");
  if (t >= 1.0) {
    const done = TAPS.filter((x) => t >= x).length;
    const tf = t >= 5.6 ? 1 - (5.6 - 1) / 6.5 : 1 - (t - 1) / 6.5;
    S.alarm = al("press", 4, done, tf, { enter: span(t, 1, 1.35), cleared: done === 4 });
    S.alarmN = 2;
    S.taps = TAPS.map((x, i) => ({ i, a: t - x })).filter((q) => q.a >= -0.25 && q.a < 0.45);
    if (done < 4) S.finger = done;
  } else S.idle = { title: "All steady", sub: "Next alarm in 1 s", calm: true };
  S.out = Math.round(52 + t * 0.8);
  S.score = Math.round(41 + t * 2.6 + (t >= 5.6 ? 12 : 0));
  S.secs = Math.ceil(38 - t);
  return S;
}

/* ───────── layout ───────── */
function layout(w, hh) {
  const top = 48, coreH = clamp(Math.round(hh * 0.2), 92, 132), A = 100;
  const aTop = hh - 10 - A, gTop = top + coreH + 6, gBot = aTop - 10;
  return { w, h: hh, top, coreH, A, aTop, gTop, gBot, cy: top + coreH / 2 };
}
const MODE = {
  calm: { glow: "#22e4ff", g1: "#eaffff", g2: "#2ad4e8", g3: "#0a4a68", ring: "#22e4ff", amb: "rgb(34 228 255 / 0.16)" },
  hot: { glow: "#ff4a2b", g1: "#fff0c0", g2: "#ff8a2b", g3: "#8a1a14", ring: "#ff6a2b", amb: "rgb(255 74 43 / 0.26)" },
  melt: { glow: "#ff2d3d", g1: "#ffffff", g2: "#fff1b0", g3: "#d02030", ring: "#ff4d5e", amb: "rgb(255 45 61 / 0.4)" },
  win: { glow: "#f6e2ab", g1: "#fffdf0", g2: "#f6e2ab", g3: "#a8843e", ring: "#e2c07a", amb: "rgb(246 226 171 / 0.28)" },
};

function drawCore(root, L, S, u) {
  const M = MODE[S.mode], cx = L.w / 2, cy = L.cy, R = L.coreH * 0.34, T = S.t || 0;
  const g = s("g");
  const melt = S.mode === "melt";
  g.append(
    s("defs", {},
      s("radialGradient", { id: `cg${u}` }, s("stop", { offset: 0, "stop-color": M.glow, "stop-opacity": melt ? 0.8 : 0.55 }), s("stop", { offset: 1, "stop-color": M.glow, "stop-opacity": 0 })),
      s("radialGradient", { id: `ci${u}`, cx: "50%", cy: "55%", r: "60%" }, s("stop", { offset: 0, "stop-color": M.g1 }), s("stop", { offset: 0.35, "stop-color": M.g2 }), s("stop", { offset: 1, "stop-color": M.g3 })),
      s("radialGradient", { id: `well${u}`, cx: "50%", cy: "40%", r: "65%" }, s("stop", { offset: 0, "stop-color": "#0c1630" }), s("stop", { offset: 1, "stop-color": "#02040a" })),
      s("linearGradient", { id: `bz${u}`, x1: 0, y1: 0, x2: 0.3, y2: 1 }, s("stop", { offset: 0, "stop-color": "#c9d4ee" }), s("stop", { offset: 0.35, "stop-color": "#5a6788" }), s("stop", { offset: 0.7, "stop-color": "#252e48" }), s("stop", { offset: 1, "stop-color": "#8a96b8" })),
      s("linearGradient", { id: `pipe${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#1a2240" }), s("stop", { offset: 0.3, "stop-color": "#7f8cae" }), s("stop", { offset: 0.55, "stop-color": "#2e3858" }), s("stop", { offset: 1, "stop-color": "#0b1022" })),
      s("linearGradient", { id: `rod${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.5, "stop-color": "#3a4668" }), s("stop", { offset: 1, "stop-color": "#0b1226" })),
      s("clipPath", { id: `cw${u}` }, s("circle", { cx, cy, r: R * 1.05 }))),
    s("ellipse", { cx, cy, rx: L.w * 0.5, ry: R * 2.3, fill: `url(#cg${u})`, opacity: 0.8 }),
  );
  // the conduits: steel pipes with flanges, light pulsing along them toward the plant
  for (const sg of [-1, 1]) {
    const x0 = cx + sg * R * 1.3, x1 = sg < 0 ? 10 : L.w - 10, lo = Math.min(x0, x1), wd = Math.abs(x1 - x0);
    g.append(s("rect", { x: lo, y: cy - 7, width: wd, height: 14, fill: `url(#pipe${u})` }));
    for (const f of [0.28, 0.72]) { const fx = x0 + (x1 - x0) * f; g.append(s("rect", { x: fx - 3, y: cy - 10, width: 6, height: 20, rx: 1.5, fill: `url(#pipe${u})`, stroke: "#05070e", "stroke-width": 0.8 })); }
    g.append(s("path", { d: `M${x0} ${cy}H${x1}`, stroke: M.ring, "stroke-width": 2.4, "stroke-dasharray": "4 14", "stroke-dashoffset": (-sg * T * 40).toFixed(1), "stroke-linecap": "round", opacity: 0.9 }),
      s("path", { d: `M${x0} ${cy}H${x1}`, stroke: M.ring, "stroke-width": 6, "stroke-dasharray": "4 14", "stroke-dashoffset": (-sg * T * 40).toFixed(1), "stroke-linecap": "round", opacity: 0.3, filter: "url(#rcSoft)" }));
  }
  // the tick ring
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283, r1 = R * 1.42, r2 = R * (i % 4 ? 1.47 : 1.54); g.append(s("path", { d: `M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}`, stroke: M.ring, "stroke-width": 1.4, opacity: i % 4 ? 0.35 : 0.85 })); }
  // the vessel: a thick machined bezel with bolts, a dark well, and the fuel rods glowing through a glass dome
  g.append(s("circle", { cx, cy, r: R * 1.24, fill: "#05070e" }),
    s("circle", { cx, cy, r: R * 1.17, fill: "none", stroke: `url(#bz${u})`, "stroke-width": R * 0.2 }),
    s("circle", { cx, cy, r: R * 1.06, fill: `url(#well${u})`, stroke: "#02040a", "stroke-width": 2 }));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.31, bx = cx + Math.cos(a) * R * 1.17, by = cy + Math.sin(a) * R * 1.17; g.append(s("circle", { cx: bx, cy: by, r: 1.9, fill: "#dfe6f8", stroke: "#1a2038", "stroke-width": 0.8 })); }
  const inner = s("g", { "clip-path": `url(#cw${u})` });
  inner.append(s("circle", { cx, cy, r: R * 0.95, fill: `url(#ci${u})`, opacity: melt ? 1 : 0.75 }));
  // five fuel rods, steel sleeves with a hot core line; they glow from the bottom of the well
  for (let k = -2; k <= 2; k++) {
    const rx = cx + k * R * 0.34, top = cy - R * 0.72 + Math.abs(k) * R * 0.14, bot = cy + R * 0.9;
    inner.append(s("rect", { x: rx - R * 0.1, y: top, width: R * 0.2, height: bot - top, rx: R * 0.1, fill: `url(#rod${u})`, stroke: "rgb(0 0 0 / 0.5)", "stroke-width": 0.8 }),
      s("rect", { x: rx - R * 0.035, y: top + R * 0.08, width: R * 0.07, height: bot - top - R * 0.1, rx: R * 0.035, fill: M.g1, opacity: 0.9 }));
  }
  inner.append(s("circle", { cx, cy: cy + R * 0.1, r: R * 0.75, fill: M.glow, opacity: melt ? 0.55 : 0.32, filter: "url(#rcSoft)" }));
  // the glass dome: a soft rim light and a bright window reflection
  inner.append(s("path", { d: `M${cx - R * 0.78} ${cy - R * 0.2}A${R * 0.82} ${R * 0.82} 0 0 1 ${cx + R * 0.2} ${cy - R * 0.8}`, fill: "none", stroke: "#fff", "stroke-width": R * 0.09, "stroke-linecap": "round", opacity: 0.45 }),
    s("ellipse", { cx: cx + R * 0.45, cy: cy + R * 0.55, rx: R * 0.18, ry: R * 0.08, fill: "#fff", opacity: 0.18, transform: `rotate(-35 ${cx + R * 0.45} ${cy + R * 0.55})` }));
  g.append(inner, s("circle", { cx, cy, r: R * 1.06, fill: "none", stroke: M.ring, "stroke-width": 1.4, opacity: 0.85 }));
  // arcs crawl round the vessel's rim (calm, win); in heat and meltdown they jump off it
  const rnd = rng(S.mode === "calm" ? 11 : 12);
  if (S.mode === "calm" || S.mode === "win") {
    for (let i = 0; i < 3; i++) {
      const a0 = rnd() * 6.283 + T * 1.3; let d = "";
      for (let k = 0; k <= 7; k++) { const a = a0 + k * 0.09, r = R * (1.31 + (rnd() - 0.5) * 0.1); d += (k ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r).toFixed(1); }
      g.append(s("path", { d, fill: "none", stroke: S.mode === "win" ? "#fff6d8" : "#bdf7ff", "stroke-width": 1.5, opacity: 0.85 }));
    }
  } else {
    const n = melt ? 22 : 12;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, r1 = R * (1.28 + rnd() * 0.1), r2 = r1 + R * (0.12 + rnd() * 0.2);
      g.append(s("path", { d: `M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a + 0.08) * (r1 + r2) / 2} ${cy + Math.sin(a + 0.08) * (r1 + r2) / 2}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}`, fill: "none", stroke: melt ? "#fff6e0" : "#ffd0a0", "stroke-width": 1.6, "stroke-linecap": "round" }));
    }
  }
  if (melt) {
    g.append(s("circle", { cx, cy, r: R * 0.95, fill: "#fff", opacity: 0.4, filter: "url(#rcBlur)" }), s("circle", { cx, cy, r: R * 1.24, fill: "none", stroke: "#ff2d3d", "stroke-width": 4 }));
    for (const a of [0.5, 2.1, 3.7, 5.2]) g.append(s("path", { d: `M${cx + Math.cos(a) * R * 0.6} ${cy + Math.sin(a) * R * 0.6}L${cx + Math.cos(a + 0.2) * R * 0.9} ${cy + Math.sin(a + 0.2) * R * 0.9}L${cx + Math.cos(a - 0.1) * R * 1.12} ${cy + Math.sin(a - 0.1) * R * 1.12}`, fill: "none", stroke: "#fff", "stroke-width": 2.2 }));
  }
  if (S.od && !S.fin) g.append(s("circle", { cx, cy, r: R * 1.33, fill: "none", stroke: "#f6e2ab", "stroke-width": 2, opacity: 0.8, "stroke-dasharray": "6 5" }));
  if (S.mode === "win") for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.append(s("path", { d: `M${cx + Math.cos(a) * R * 1.62} ${cy + Math.sin(a) * R * 1.62}L${cx + Math.cos(a) * R * 1.95} ${cy + Math.sin(a) * R * 1.95}`, stroke: "#fff1c4", "stroke-width": 1.8, opacity: 0.7 })); }
  root.append(g);
}

function drawGauge(root, L, S, gi, u) {
  const GAc = GA[gi], colW = (L.w - 24 - 20) / 3, x0 = 12 + gi * (colW + 10);
  const tw = clamp(Math.round(colW * 0.4), 40, 52), tcx = x0 + colW - tw / 2 - 14;
  const gy0 = L.gTop + 30, gy1 = L.gBot - 30, H = gy1 - gy0;
  const yOf = (l) => gy1 - clamp(l, 0, 1) * H;
  const lvl = S.levels[gi], [lo, hi] = band(S, gi), st = gstat(S, gi), inb = st === "in";
  const g = s("g");
  const alarmed = S.alarm && !S.alarm.cleared && !S.fin && GI[S.alarm.g] === gi && (S.alarm.enter ?? 1) > 0.5;
  // the casing: a dark steel housing with a machined rim, the gauge's glyph on its cap
  g.append(s("rect", { x: tcx - tw / 2 - 7, y: L.gTop, width: tw + 14, height: gy1 - L.gTop + 10, rx: 16, fill: "#070a16", stroke: alarmed ? "#ff5a6e" : `url(#rim${u})`, "stroke-width": alarmed ? 2.4 : 2 }));
  if (alarmed) g.append(s("rect", { x: tcx - tw / 2 - 11, y: L.gTop - 4, width: tw + 22, height: gy1 - L.gTop + 18, rx: 19, fill: "none", stroke: "rgb(255 90 110 / 0.4)", "stroke-width": 2 }));
  if (alarmed) g.append(s("circle", { cx: tcx, cy: L.gTop + 14, r: 11, fill: "#ff5a6e" }), warnTri(tcx, L.gTop + 14, 13, "#06080f"));
  else g.append(gGlyph(gi, tcx, L.gTop + 14, 18, GAc.col));
  const cid = `tb${u}${gi}`, liqTop = inb ? GAc.hi : "#ff8a7a", liqMid = inb ? GAc.col : "#ff4d4d";
  g.append(
    s("defs", {}, s("clipPath", { id: cid }, s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: 12 })),
      s("linearGradient", { id: `lq${u}${gi}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": liqTop }), s("stop", { offset: 0.2, "stop-color": liqMid }), s("stop", { offset: 1, "stop-color": inb ? GAc.col : "#a8222a", "stop-opacity": 0.6 })),
      s("linearGradient", { id: `tg${u}${gi}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#060914" }), s("stop", { offset: 0.5, "stop-color": "#121a34" }), s("stop", { offset: 1, "stop-color": "#060914" }))),
    s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: 12, fill: `url(#tg${u}${gi})` }),
  );
  const inner = s("g", { "clip-path": `url(#${cid})` });
  if (gi === 0) { const my = yOf(0.9); inner.append(s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: my - gy0, fill: "rgb(255 59 92 / 0.3)" }), s("path", { d: `M${tcx - tw / 2} ${my}H${tcx + tw / 2}`, stroke: "#ff5a6e", "stroke-width": 2 })); }
  inner.append(s("rect", { x: tcx - tw / 2, y: yOf(hi), width: tw, height: yOf(lo) - yOf(hi), fill: "rgb(47 191 113 / 0.26)" }));
  // the power gauge's overdrive stripe: the top of its band, gold; power held here earns double
  if (gi === 1) {
    const oy0 = yOf(hi), oy1 = yOf(hi - OD);
    inner.append(s("rect", { x: tcx - tw / 2, y: oy0, width: tw, height: oy1 - oy0, fill: `url(#odh${u})` }));
  }
  // the liquid: coloured, shaded as a cylinder, with a curved meniscus, rising bubbles and a glow
  const ly = yOf(lvl), mr = Math.min(4.5, tw * 0.1);
  inner.append(s("rect", { x: tcx - tw / 2, y: ly, width: tw, height: gy1 - ly, fill: `url(#lq${u}${gi})` }),
    s("rect", { x: tcx - tw / 2, y: ly, width: tw, height: gy1 - ly, fill: `url(#cyl${u})` }),
    s("ellipse", { cx: tcx, cy: ly, rx: tw / 2, ry: mr, fill: liqTop, opacity: 0.95 }),
    s("ellipse", { cx: tcx, cy: ly - mr * 0.15, rx: tw / 2 - 3, ry: mr * 0.6, fill: "#ffffff", opacity: 0.45 }),
    s("path", { d: `M${tcx - tw / 2} ${ly}Q${tcx} ${ly + mr * 2.2} ${tcx + tw / 2} ${ly}`, fill: "none", stroke: "#fff", "stroke-width": 1.4, opacity: 0.7 }));
  const br = rng(70 + gi), T = S.t || 0;
  for (let k = 0; k < 7; k++) {
    const bx0 = tcx - tw / 2 + 6 + br() * (tw - 12), sp = 18 + br() * 22, ph = br(), yy = gy1 - (((T * sp) / (gy1 - ly + 1) + ph) % 1) * (gy1 - ly);
    if (yy > ly + 5) inner.append(s("circle", { cx: bx0 + Math.sin(T * 3 + k) * 1.5, cy: yy, r: 1 + br() * 1.6, fill: "none", stroke: "#fff", "stroke-width": 0.9, opacity: 0.55 }));
  }
  for (const l of [lo, hi]) inner.append(s("path", { d: `M${tcx - tw / 2} ${yOf(l)}H${tcx + tw / 2}`, stroke: "#59e08f", "stroke-width": 2, "stroke-dasharray": "5 3" }));
  for (let i = 1; i < 10; i++) inner.append(s("path", { d: `M${tcx + tw / 2 - (i % 5 ? 6 : 11)} ${gy1 - (H * i) / 10}H${tcx + tw / 2}`, stroke: "rgb(255 255 255 / 0.3)", "stroke-width": 1.2 }));
  if (gi === 1) inner.append(s("text", { x: tcx, y: yOf(hi) - 6, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fff6d8", stroke: "#3a2c0a", "stroke-width": 3, "paint-order": "stroke" }, "×2"));
  // the glass: a long highlight down the left, a thin one on the right, a faint edge
  inner.append(s("rect", { x: tcx - tw / 2 + 4, y: gy0 + 6, width: 5, height: H - 12, rx: 2.5, fill: "#fff", opacity: 0.2 }),
    s("rect", { x: tcx + tw / 2 - 8, y: gy0 + 10, width: 1.6, height: H - 20, rx: 0.8, fill: "#fff", opacity: 0.18 }));
  // drift: chevrons by the surface, pointing where the level is creeping; more chevrons, faster drift
  if (S.drift && S.drift[gi] && !S.fin) {
    const [dir, n] = S.drift[gi], ly = yOf(lvl);
    for (let k = 0; k < n; k++) {
      const yy = dir === "up" ? ly - 10 - k * 8 : ly + 10 + k * 8;
      if (yy < gy0 + 6 || yy > gy1 - 4) continue;
      inner.append(s("path", { d: dir === "up" ? `M${tcx - 7} ${yy + 3}L${tcx} ${yy - 3}L${tcx + 7} ${yy + 3}` : `M${tcx - 7} ${yy - 3}L${tcx} ${yy + 3}L${tcx + 7} ${yy - 3}`, fill: "none", stroke: dir === "up" ? "#ffffff" : "#06080f", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.8 }));
    }
  }
  g.append(inner, s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: 12, fill: "none", stroke: "rgb(200 220 255 / 0.28)", "stroke-width": 1.2 }));
  if (gi === 1 && S.od && !S.fin) g.append(s("rect", { x: tcx - tw / 2 - 3, y: yOf(hi) - 3, width: tw + 6, height: yOf(hi - OD) - yOf(hi) + 6, rx: 5, fill: "none", stroke: "#f6e2ab", "stroke-width": 2, opacity: 0.9 }));
  // machined end caps where the glass meets the housing
  for (const cy of [gy0 - 3, gy1 + 3]) g.append(s("rect", { x: tcx - tw / 2 - 4, y: cy - 4, width: tw + 8, height: 8, rx: 3, fill: `url(#cap${u})`, stroke: "#03050a", "stroke-width": 0.8 }));
  // the band bracket on the right
  const bx = tcx + tw / 2 + 12;
  g.append(s("path", { d: `M${bx - 4} ${yOf(hi)}H${bx}V${yOf(lo)}H${bx - 4}`, fill: "none", stroke: "#59e08f", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  // the needle and its value, with a tick or a cross: shape as well as colour
  const ny = clamp(yOf(lvl), gy0 + 12, gy1 - 12), nx = tcx - tw / 2 - 7, edge = inb ? "#59e08f" : "#ff5a6e";
  g.append(
    s("path", { d: `M${nx + 4} ${ny}L${nx - 6} ${ny - 6}V${ny + 6}Z`, fill: "#fff" }),
    s("rect", { x: nx - 6 - 44, y: ny - 13, width: 44, height: 26, rx: 9, fill: "#0b1226", stroke: edge, "stroke-width": 1.8 }),
    s("circle", { cx: nx - 6 - 44 + 11, cy: ny, r: 7.5, fill: inb ? "#16c35b" : "#ff5a6e" }),
    inb ? tick(nx - 6 - 44 + 11, ny, 9, "#fff", 2.2) : cross(nx - 6 - 44 + 11, ny, 9, "#fff", 2.2),
    tx(nx - 6 - 44 + 31, ny + 4.5, String(Math.round(clamp(lvl, 0, 1) * 100)), { size: 13, w: 800, anchor: "middle" }),
  );
  // the name, once, under the tube
  g.append(tx(tcx, gy1 + 22, GAc.name, { size: GAc.name.length > 6 ? 11 : 12, w: 800, ls: 0.6, anchor: "middle", fill: "#b5c6dd" }));
  root.append(g);
}

function drawStrip(root, L, S, u) {
  const x = 12, w = L.w - 24, y0 = L.aTop, A = L.A;
  const g = s("g");
  if (S.idle) {
    g.append(
      s("rect", { x, y: y0, width: w, height: A, rx: 14, fill: "rgb(10 15 32 / 0.8)", stroke: S.idle.calm ? "rgb(47 191 113 / 0.5)" : "#26376b", "stroke-width": 1.5, "stroke-dasharray": "5 4" }),
      tx(L.w / 2, y0 + 40, S.idle.title, { size: 17, w: 800, anchor: "middle", fill: S.idle.calm ? "#9cf5c4" : "#f6e2ab" }),
      tx(L.w / 2, y0 + 64, S.idle.sub, { size: 13, w: 600, anchor: "middle", fill: "#b5c6dd" }),
    );
    root.append(g); return;
  }
  const a = S.alarm, n = a.steps.length, ok = a.cleared, bad = a.failed;
  const enter = a.enter ?? 1, dy = (1 - enter) * 26;
  const gg = s("g", { transform: `translate(0 ${dy.toFixed(1)})`, opacity: (0.2 + 0.8 * enter).toFixed(2) });
  // a queued alarm waits behind this one (Hard): one card edge, no text
  if (a.queued) gg.append(s("rect", { x: x + 14, y: y0 - 7, width: w - 28, height: 20, rx: 10, fill: "rgb(40 14 24 / 0.9)", stroke: "rgb(255 90 110 / 0.55)", "stroke-width": 1.5 }), s("circle", { cx: x + w - 30, cy: y0 - 1, r: 3, fill: "#ff5a6e" }));
  const ec = ok ? "#2fbf71" : "#ff5a6e";
  gg.append(
    s("rect", { x, y: y0, width: w, height: A, rx: 14, fill: ok ? "rgb(8 26 18 / 0.92)" : "rgb(18 8 14 / 0.9)", stroke: ec, "stroke-width": 2 }),
    s("rect", { x: x - 3, y: y0 - 3, width: w + 6, height: A + 6, rx: 17, fill: "none", stroke: ok ? "rgb(47 191 113 / 0.35)" : "rgb(255 90 110 / 0.4)", "stroke-width": 2 }),
  );
  // title row: the alarm's gauge glyph, its name, its seconds
  const gi = GI[a.g];
  if (ok) gg.append(s("circle", { cx: x + 20, cy: y0 + 17, r: 10, fill: "#16c35b" }), tick(x + 20, y0 + 17, 11, "#fff"));
  else gg.append(s("circle", { cx: x + 20, cy: y0 + 17, r: 10, fill: "#ff5a6e" }), warnTri(x + 20, y0 + 17, 12, "#06080f"));
  gg.append(gGlyph(gi, x + 40, y0 + 17, 15, GA[gi].col));
  const title = ok ? (S.state === "clip" ? "Cleared +5" : "Cleared") : bad ? "Missed" : TITLES[a.g];
  gg.append(tx(x + 54, y0 + 22, title, { size: 15, w: 800, fill: ok ? "#9cf5c4" : "#ffd0d6" }));
  const secs = ok ? `${S.alarmN}/${S.C.N}` : bad ? "0.0 s" : (a.tf * 6.5).toFixed(1) + " s";
  gg.append(tx(x + w - 12, y0 + 22, secs, { size: 15, w: 800, anchor: "end", fill: ok ? "#9cf5c4" : a.tf < 0.35 ? "#ff8a96" : "#f6e2ab" }));
  const by = y0 + 31, bw = w - 24;
  gg.append(s("rect", { x: x + 12, y: by, width: bw, height: 5, rx: 2.5, fill: "#2a1a24" }), s("rect", { x: x + 12, y: by, width: Math.max(0, bw * a.tf), height: 5, rx: 2.5, fill: ok ? "#59e08f" : a.tf > 0.55 ? "#f2d04b" : a.tf > 0.25 ? "#f28c38" : "#e5484d" }));
  // the steps
  const gap = 6, sw = (w - 24 - (n - 1) * gap) / n, sy = by + 11, sh = y0 + A - sy - 9;
  const longest = Math.max(...a.steps.map((q) => q.length));
  const fs = clamp(Math.floor(sw / (longest * 0.62)), 10, 13);
  for (let i = 0; i < n; i++) {
    const xx = x + 12 + i * (sw + gap), done = i < a.done, cur = i === a.done && !ok && !bad, hid = a.hidden && i > 0 && !done && !cur;
    const name = a.steps[i], kind = name.split(" ")[0];
    let fill = "#141b36", stroke = "#2f4078", ink = "#b5c6dd";
    if (done) { fill = "#0f2a22"; stroke = "#2fbf71"; ink = "#9cf5c4"; }
    if (cur) { fill = "#e2c07a"; stroke = "#fbedc4"; ink = "#06080f"; }
    if (bad && i === a.done) { fill = "#3a0f18"; stroke = "#ff5a6e"; ink = "#ffd0d6"; }
    gg.append(s("rect", { x: xx, y: sy, width: sw, height: sh, rx: 10, fill, stroke, "stroke-width": 2 }));
    const gy = sy + sh * 0.36;
    if (hid) gg.append(tx(xx + sw / 2, sy + sh / 2 + 8, "?", { size: 22, w: 800, anchor: "middle", fill: ink }));
    else {
      if (done) gg.append(tick(xx + sw / 2, gy, 15, ink));
      else if (bad && i === a.done) gg.append(cross(xx + sw / 2, gy, 15, ink));
      else gg.append(stepGlyph(kind, xx + sw / 2, gy, ink, 18));
      gg.append(tx(xx + sw / 2, sy + sh - 7, name, { size: fs, w: 700, anchor: "middle", fill: ink }));
    }
    // a tap landing on this step (clip)
    for (const q of S.taps || []) if (q.i === i && q.a >= 0) {
      const k = clamp(q.a / 0.45, 0, 1);
      gg.append(s("rect", { x: xx - 3 - k * 6, y: sy - 3 - k * 6, width: sw + 6 + k * 12, height: sh + 6 + k * 12, rx: 13, fill: "none", stroke: "#9cf5c4", "stroke-width": 2.5, opacity: (1 - k).toFixed(2) }));
    }
  }
  // a thumb resting on the step it is about to tap
  if (S.finger != null && !ok) {
    const i = S.finger, xx = x + 12 + i * (sw + gap) + sw - 5, yy = sy + 5;
    const press = (S.taps || []).find((q) => q.i === i && q.a < 0);
    const r = press ? 9 + (press.a + 0.25) * 8 : 11;
    gg.append(s("circle", { cx: xx, cy: yy, r, fill: "rgb(255 255 255 / 0.2)", stroke: "rgb(255 255 255 / 0.85)", "stroke-width": 2 }));
  }
  g.append(gg);
  root.append(g);
}

// the pads: backlit glass keys set in a machined steel bezel. Unheld, the glass is dark with its colour glowing at the
// edges; held, it lights fully, sinks 3 px and throws light; the LED above each key shows it is live.
const PAD_COL = { rods: ["#f6e2ab", "#c9a050", "#3a2c0a"], cool: ["#b8f6ff", "#22c8e8", "#06303a"], vent: ["#dbe6ff", "#8aa4e8", "#1a2450"] };
function drawPads(band, bw, bh, S) {
  const u = ++RU, W = bw - 24, Hh = bh - 10, n = 3, gap = 8, pw = (W - (n - 1) * gap) / n;
  const svg = svgEl(W, Hh, "");
  const defs = s("defs", {},
    s("linearGradient", { id: `bz${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#aab6d6" }), s("stop", { offset: 0.45, "stop-color": "#3a4568" }), s("stop", { offset: 1, "stop-color": "#151b30" })),
    s("filter", { id: `pg${u}`, x: "-30%", y: "-30%", width: "160%", height: "160%" }, s("feGaussianBlur", { stdDeviation: 5 })));
  for (const P of PADS) {
    const [c1, c2, c3] = PAD_COL[P.key];
    defs.append(
      s("radialGradient", { id: `on${P.key}${u}`, cx: "50%", cy: "30%", r: "85%" }, s("stop", { offset: 0, "stop-color": c1 }), s("stop", { offset: 1, "stop-color": c2 })),
      s("radialGradient", { id: `off${P.key}${u}`, cx: "50%", cy: "120%", r: "110%" }, s("stop", { offset: 0, "stop-color": c3 }), s("stop", { offset: 1, "stop-color": "#060914" })));
  }
  svg.append(defs);
  const g = s("g", { opacity: S.fin ? 0.5 : 1 });
  for (let i = 0; i < n; i++) {
    const P = PADS[i], x = i * (pw + gap), held = S.held.includes(P.key), pulse = S.pulse.includes(P.key), [c1, c2] = PAD_COL[P.key];
    const fy = 10 + (held ? 3 : 0), fh = Hh - 16 - (held ? 3 : 0);
    if (held && !S.fin) g.append(s("rect", { x: x + 2, y: 6, width: pw - 4, height: Hh - 8, rx: 18, fill: c2, opacity: 0.55, filter: `url(#pg${u})` }));
    if (pulse && !S.fin) g.append(s("rect", { x: x + 0.5, y: 1.5, width: pw - 1, height: Hh - 2, rx: 19, fill: "none", stroke: "#22e4ff", "stroke-width": 3, opacity: 0.95 }));
    // bezel, recess, then the glass key
    g.append(
      s("rect", { x: x + 3, y: 5, width: pw - 6, height: Hh - 6, rx: 17, fill: `url(#bz${u})` }),
      s("rect", { x: x + 6, y: 8, width: pw - 12, height: Hh - 12, rx: 14, fill: "#03050a" }),
      s("rect", { x: x + 7, y: fy, width: pw - 14, height: fh, rx: 13, fill: held ? `url(#on${P.key}${u})` : `url(#off${P.key}${u})`, stroke: held ? "#ffffff" : c2, "stroke-width": held ? 1.6 : 1.2, "stroke-opacity": held ? 0.9 : 0.55 }),
      s("rect", { x: x + 11, y: fy + 3, width: pw - 22, height: fh * 0.38, rx: 10, fill: "#fff", opacity: held ? 0.3 : 0.07 }),
      // the LED
      s("circle", { cx: x + pw - 18, cy: fy + 9, r: 3, fill: held ? "#ffffff" : "#1a2038", stroke: held ? c1 : "#3a4568", "stroke-width": 1 }),
    );
    if (held) g.append(s("circle", { cx: x + pw - 18, cy: fy + 9, r: 6, fill: c1, opacity: 0.6, filter: `url(#pg${u})` }));
    const ink = held ? "#06080f" : "#eef2ff";
    const ic = x + pw / 2, top = fy + 6, room = fh - 10;
    const col = held ? "#06080f" : c1;
    const iy = top + room * 0.3, nameW = P.name.length * 8.6, ix = ic - (nameW + 30) / 2 + 11;
    const ig = s("g", { transform: `translate(${ix} ${iy}) scale(0.85)`, fill: "none", stroke: col, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" });
    if (P.key === "rods") ig.append(s("path", { d: "M-9 10V-4M0 10V-9M9 10V-4" }), s("path", { d: "M-9 -8V-6M0 -13V-11M9 -8V-6", "stroke-width": 3.5 }));
    else if (P.key === "cool") ig.append(s("path", { d: "M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5" }), s("path", { d: "M-3 -9L0 -6L3 -9M-3 9L0 6L3 9" }));
    else ig.append(s("path", { d: "M-9 8C-5 2 -5 2 -9 -4M0 8C4 2 4 2 0 -4M9 8C13 2 13 2 9 -4", transform: "translate(-1 0)" }), s("path", { d: "M-6 -9L-1 -12L4 -9" }));
    g.append(ig, tx(ix + 17, iy + 6, P.name, { size: 16, w: 800, fill: ink }));
    const fx = S.C.one ? P.fx.slice(0, 1) : P.fx, ey = top + room * 0.76, each = 38, ex0 = ic - (fx.length * each - 8) / 2;
    fx.forEach(([dir, gi, small], k) => {
      const ex = ex0 + k * each, sc = small ? 0.8 : 1, c = held ? "#06080f" : GA[gi].col;
      g.append(tri(ex + 7, ey, dir, 6 * sc, 10 * sc, held ? "#06080f" : dir === "up" ? "#9cf5c4" : "#ffb98a", small ? 0.8 : 1), gGlyph(gi, ex + 22, ey, 16 * sc, c));
    });
  }
  svg.append(g);
  band.append(svg);
  // the start: two ghost thumbs, the left one resting on Rods, the right one free to tap the alarm's steps above
  if (S.idle && S.state === "start") {
    const th = (x, y, flip) => {
      const v = svgEl(64, 80, "");
      v.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:none;z-index:3`;
      v.append(s("path", { d: flip ? "M46 80C54 60 56 40 48 24C42 10 20 10 14 24C8 40 10 60 16 80Z" : "M18 80C10 60 8 40 16 24C22 10 44 10 50 24C56 40 54 60 48 80Z", fill: "rgb(255 255 255 / 0.15)", stroke: "rgb(255 255 255 / 0.75)", "stroke-width": 2, "stroke-dasharray": "5 4" }),
        s("circle", { cx: 32, cy: 34, r: 22, fill: "none", stroke: "#22e4ff", "stroke-width": 2, opacity: 0.8 }));
      band.append(v);
    };
    th(12 + pw / 2 - 32, bh - 84, false);
    th(12 + 2 * (pw + gap) + pw / 2 - 32, bh - 84, true);
  }
}

function drawWorld(w, hh, S) {
  const u = ++RU, L = layout(w, hh), M = MODE[S.mode], root = svgEl(w, hh, "art");
  root.append(
    s("defs", {}, s("filter", { id: "rcBlur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 7 })),
      s("filter", { id: "rcTint" }, s("feColorMatrix", { type: "matrix", values: "0.8 0.5 0.1 0 0.04  0.1 0.2 0.05 0 0  0.08 0.1 0.08 0 0.02  0 0 0 1 0" })),
      s("linearGradient", { id: `bgv${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.55, "stop-color": "#070b17" }), s("stop", { offset: 1, "stop-color": "#04060c" })),
      s("filter", { id: "rcSoft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 3 })),
      s("pattern", { id: `br${u}`, width: 240, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 1.5H90M120 1.5H240M30 4.5H200", stroke: "rgb(190 210 255 / 0.035)", "stroke-width": 1 })),
      s("linearGradient", { id: `rim${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#8a98c0" }), s("stop", { offset: 0.5, "stop-color": "#2a3558" }), s("stop", { offset: 1, "stop-color": "#4a5680" })),
      s("linearGradient", { id: `cap${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#2a3252" }), s("stop", { offset: 0.35, "stop-color": "#c9d4ee" }), s("stop", { offset: 0.6, "stop-color": "#5a6788" }), s("stop", { offset: 1, "stop-color": "#1a2038" })),
      s("linearGradient", { id: `cyl${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0.45 }), s("stop", { offset: 0.32, "stop-color": "#fff", "stop-opacity": 0.18 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.04 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.5 })),
      s("pattern", { id: `odh${u}`, width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("rect", { width: 7, height: 7, fill: "rgb(226 192 122 / 0.3)" }), s("path", { d: "M0 0V7", stroke: "rgb(246 226 171 / 0.55)", "stroke-width": 2.4 })),
    ),
    s("rect", { width: w, height: hh, fill: `url(#bgv${u})` }),
    s("rect", { width: w, height: hh, fill: `url(#br${u})` }),
    s("ellipse", { cx: w / 2, cy: L.cy, rx: w * 0.6, ry: L.coreH * 0.9, fill: M.amb, filter: "url(#rcBlur)" }),
  );
  // the control room panel: two plates with a seam between them and a rivet at each plate corner
  const seam = L.top + L.coreH + 1;
  root.append(s("path", { d: `M0 ${seam}H${w}`, stroke: "#02030a", "stroke-width": 2 }), s("path", { d: `M0 ${seam + 1.5}H${w}`, stroke: "rgb(190 210 255 / 0.1)", "stroke-width": 1 }));
  for (const [x, y] of [[8, L.top - 6], [w - 8, L.top - 6], [8, seam - 8], [w - 8, seam - 8], [8, seam + 10], [w - 8, seam + 10], [8, hh - 8], [w - 8, hh - 8]]) {
    if (y < 44) continue;
    root.append(s("circle", { cx: x, cy: y, r: 2.6, fill: "#3a4568", stroke: "#05070e", "stroke-width": 0.8 }), s("circle", { cx: x - 0.7, cy: y - 0.7, r: 0.9, fill: "#c9d4ee", opacity: 0.7 }));
  }
  drawCore(root, L, S, u);
  const gg = s("g", S.fin === "loss" ? { filter: "url(#rcTint)" } : {});
  root.append(gg);
  for (let i = 0; i < 3; i++) drawGauge(gg, L, S, i, u);
  drawStrip(root, L, S, u);
  if (S.fin === "win") {
    root.append(
      s("defs", {}, s("radialGradient", { id: `wg${u}`, cx: "50%", cy: "30%", r: "80%" }, s("stop", { offset: 0.4, "stop-color": "#ffe9a8", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#ffe9a8", "stop-opacity": 0.2 }))),
      s("rect", { width: w, height: hh, fill: `url(#wg${u})` }),
    );
  }
  if (S.fin === "loss") {
    root.append(
      s("defs", {}, s("radialGradient", { id: `lg${u}`, cx: "50%", cy: "18%", r: "85%" }, s("stop", { offset: 0.25, "stop-color": "#ff1f3d", "stop-opacity": 0.05 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.45 }))),
      s("rect", { width: w, height: hh, fill: `url(#lg${u})` }),
    );
  }
  return root;
}

/* ───────── the reveal: the whole run as three gauge traces ───────── */
const ALARM_T = [9, 18, 31, 42, 53];
function traceAt(gi, x) {
  // x: seconds 0..60. A calm wobble around the band centre, with the run's few excursions
  const c = GA[gi].bandC;
  let v = c + 0.05 * Math.sin(x * 0.7 + gi * 1.7) + 0.03 * Math.sin(x * 1.9 + gi);
  if (gi === 2) v += 0.24 * Math.exp(-Math.pow((x - 17.5) / 1.6, 2));
  if (gi === 0) v += 0.33 * Math.exp(-Math.pow((x - 40) / 2.2, 2));
  if (gi === 1) v -= 0.12 * Math.exp(-Math.pow((x - 41) / 2, 2));
  if (gi === 1) v += 0.055 * Math.exp(-Math.pow((x - 25) / 3.2, 2)) + 0.05 * Math.exp(-Math.pow((x - 50) / 2.6, 2)); // the two overdrive stints
  return v;
}
function revealBoard(w, hh) {
  const u = ++RU, root = svgEl(w, hh, "art"), span_ = RC.normal.span;
  const padL = 34, padR = 12, top = 34, bot = 26, lanes = 3, gap = 12, laneH = (hh - top - bot - gap * (lanes - 1)) / lanes;
  const xOf = (sec) => padL + (sec / 60) * (w - padL - padR);
  root.append(s("rect", { width: w, height: hh, fill: "#070b17" }), s("rect", { width: w, height: hh, fill: "rgb(226 192 122 / 0.04)" }));
  // the alarms along the top: a tick for each cleared on the first try
  ALARM_T.forEach((sec, i) => {
    const x = xOf(sec);
    root.append(s("path", { d: `M${x} ${top - 4}V${hh - bot}`, stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1, "stroke-dasharray": "3 4" }),
      s("circle", { cx: x, cy: 16, r: 10, fill: "#16c35b" }), tick(x, 16, 11, "#fff"));
  });
  for (let gi = 0; gi < 3; gi++) {
    const y0 = top + gi * (laneH + gap), y1 = y0 + laneH, yOf = (v) => y1 - clamp((v - 0.05) / 0.9, 0, 1) * laneH;
    const c = GA[gi].bandC, lo = c - span_ / 2, hi = c + span_ / 2;
    root.append(s("rect", { x: padL, y: y0, width: w - padL - padR, height: laneH, rx: 8, fill: "#0b1226", stroke: "#26376b", "stroke-width": 1 }),
      s("rect", { x: padL, y: yOf(hi), width: w - padL - padR, height: yOf(lo) - yOf(hi), fill: "rgb(47 191 113 / 0.2)" }),
      gGlyph(gi, padL / 2, (y0 + y1) / 2, 18, GA[gi].col));
    if (gi === 1) root.append(s("rect", { x: padL, y: yOf(hi), width: w - padL - padR, height: yOf(hi - OD) - yOf(hi), fill: "rgb(226 192 122 / 0.28)" }));
    let d = "";
    for (let k = 0; k <= 180; k++) { const sec = k / 3; d += (k ? "L" : "M") + xOf(sec).toFixed(1) + " " + yOf(traceAt(gi, sec)).toFixed(1); }
    const cid = `oc${u}${gi}`;
    root.append(s("defs", {}, s("clipPath", { id: cid }, s("rect", { x: 0, y: 0, width: w, height: yOf(hi) }), s("rect", { x: 0, y: yOf(lo), width: w, height: hh }))));
    root.append(s("path", { d, fill: "none", stroke: GA[gi].col, "stroke-width": 2.4, "stroke-linejoin": "round" }),
      s("path", { d, fill: "none", stroke: "#ff5a6e", "stroke-width": 3.2, "stroke-linejoin": "round", "clip-path": `url(#${cid})` }));
  }
  // the two moments worth seeing again
  const mark = (sec, gi, label) => {
    const y0 = top + gi * (laneH + gap), x = xOf(sec);
    root.append(s("text", { x, y: y0 + 15, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffd0d6", stroke: "#0b1226", "stroke-width": 3, "paint-order": "stroke" }, label));
  };
  mark(17.5, 2, "Spike, 1.4 s out");
  mark(40, 0, "Heat ran, 2.1 s out");
  mark(25, 1, "Overdrive ×2");
  for (const [sec, lab] of [[0, "0 s"], [30, "30 s"], [60, "60 s"]]) root.append(s("text", { x: clamp(xOf(sec), padL + 12, w - padR - 14), y: hh - 8, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#8f9bbf" }, lab));
  return root;
}

page({
  kind: "arcade",
  grp: "joulz",
  motif: RX_MOTIF,
  render(state, t) {
    if (state === "clip") t = clamp(t > 8 ? 8 : t, 0, 8);
    if (state === "reveal") {
      return { name: "The Reactor", reveal: { score: 186, title: "Held", sub: "No meltdown", mode: "Practice · Normal", left: "In band 85% · ×2 for 11 s", right: "Alarms 5/5", board: (w, hh) => revealBoard(w, hh) } };
    }
    const S = buildScene(state, t), C = S.C;
    const bandH = clamp(Math.round(innerHeight * 0.15), 100, 122);
    return {
      name: "The Reactor",
      score: S.score,
      timer: S.secs / 60,
      secs: S.secs,
      pills: [[C.nm, null, "", "lvl"], ["Alarm", `${S.alarmN}/${C.N}`, S.alarm && !S.alarm.cleared && !S.fin ? "bad" : ""], "sp", ["Output", S.od && !S.fin ? `${S.out}% ×2` : `${S.out}%`, "gold", S.od && !S.fin ? "gold" : ""]],
      band: bandH,
      world: (w, hh) => drawWorld(w, hh, S),
      controls: (band, bw, bh) => drawPads(band, bw, bh, S),
      overlay(field) {
        const lvl = field.querySelector(".pills .lvl");
        if (lvl) lvl.style.cssText = "color:#eef2ff;font-weight:800;border-color:rgb(226 192 122 / 0.6)";
      },
      run: S.fin === "win"
        ? { win: true, title: "Reactor held", sub: "Stable to the end, no meltdown", score: "186", y: 0.47 }
        : S.fin === "loss"
        ? { win: false, title: "Meltdown", sub: "Heat hit the top at 0:31", score: "62", y: 0.47 }
        : null,
      finish: S.fin,
    };
  },
});
