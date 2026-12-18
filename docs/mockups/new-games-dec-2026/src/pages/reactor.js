// title: The Reactor (mockup)
// captions: {"start":"Calm core, three gauges in their bands, three pads at your thumbs.","play-a":"Alarm 2: pressure spikes. Tap Pump 2 next while holding Rods.","play-b":"Heat runs away: the core goes red, Coolant is held, the sequence ticks on.","win":"Stable to the end, every alarm cleared: the core calms and lights gold.","loss":"Heat hit the top: meltdown, white-hot core with a red edge.","easy":"Easy: wide bands, 3 alarms of 3 steps, each pad moves one gauge.","normal":"Normal: 5 alarms of 4 steps, each pad moves two gauges.","hard":"Hard: narrow bands, 7 alarms of 5 steps, two can overlap.","expert":"Expert: narrowest bands, 9 alarms of 6 hidden steps, a fourth Pump pad."}
// The Reactor, drawn for the arcade frame (Joulz group). Top: a reactor core with three tall gauges (heat, power, pressure),
// each with a green band, a needle, and a tick or cross with words, so colour is never the only signal. Middle: the alarm
// sequence strip, tappable steps with a time bar. Foot: hold-pads in two-thumb reach, each showing what it moves.
const RC = {
  easy: { span: 0.36, N: 3, steps: 3, nm: "Easy", pads: 3, one: true },
  normal: { span: 0.28, N: 5, steps: 4, nm: "Normal", pads: 3 },
  hard: { span: 0.2, N: 7, steps: 5, nm: "Hard", pads: 3 },
  expert: { span: 0.15, N: 9, steps: 6, nm: "Expert", pads: 4, hidden: true },
};
const GA = [
  { key: "heat", name: "HEAT", col: "#ff8a2b", hi: "#ffd0a0", bandC: 0.46, hot: "Too hot", cold: "Too cold" },
  { key: "power", name: "POWER", col: "#e2c07a", hi: "#fff0c0", bandC: 0.6, hot: "Too high", cold: "Too low" },
  { key: "press", name: "PRESSURE", col: "#58c4ff", hi: "#c8ecff", bandC: 0.4, hot: "Too high", cold: "Too low" },
];
const PADS = [
  { key: "rods", name: "Rods", gauge: 1, fx: [["up", "Power"], ["up", "Heat"]] },
  { key: "cool", name: "Coolant", gauge: 0, fx: [["down", "Heat"], ["down", "Power", 1]] },
  { key: "vent", name: "Vent", gauge: 2, fx: [["down", "Pressure"], ["down", "Power", 1]] },
  { key: "pump", name: "Pump", gauge: 2, fx: [["up", "Pressure"], ["down", "Heat", 1]] },
];
const STEPS = {
  press: ["Valve B", "Pump 2", "Scram", "Relay 3", "Seal A", "Vent 1"],
  heat: ["Seal A", "Pump 1", "Relay 3", "Scram", "Valve A", "Vent 2"],
  power: ["Relay 1", "Valve C", "Scram", "Pump 3", "Seal B", "Vent 1"],
};
const TITLES = { press: "Pressure spike", heat: "Coolant loss", power: "Grid surge" };
let RU = 0;

const tx = (x, y, txt, o = {}) => s("text", { x, y, "font-size": o.size || 13, "font-weight": o.w || 700, fill: o.fill || "#eef2ff", "text-anchor": o.anchor || "start", "letter-spacing": o.ls || 0, opacity: o.op }, txt);
const lv = (gi, S) => S.levels[gi];
function band(S, gi) { const c = GA[gi].bandC, sp = S.C.span; return [c - sp / 2, c + sp / 2]; }
function gstat(S, gi) { const [lo, hi] = band(S, gi), l = S.levels[gi]; return l > hi ? "hot" : l < lo ? "cold" : "in"; }

function glyph(kind, cx, cy, col, sz) {
  const k = sz / 20, g = s("g", { transform: `translate(${cx} ${cy}) scale(${k})`, fill: "none", stroke: col, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  if (kind === "Valve") g.append(s("circle", { r: 6 }), s("path", { d: "M-9 0H-6M6 0H9M0 -6V-9M-3 -9H3" }));
  else if (kind === "Pump") g.append(s("circle", { r: 7 }), s("path", { d: "M0 -3.5A3.5 3.5 0 1 1 -3 2M0 -3.5L-3 -5.5M0 -3.5L-2 -0.5" }));
  else if (kind === "Scram") g.append(s("path", { d: "M-6 -8V2M0 -8V6M6 -8V2" }), s("path", { d: "M-4 6L0 10L4 6" }));
  else if (kind === "Relay") g.append(s("path", { d: "M-9 3H-4L-1 -5L3 5L6 -3H9" }));
  else if (kind === "Seal") g.append(s("rect", { x: -6, y: -2, width: 12, height: 9, rx: 2 }), s("path", { d: "M-3.5 -2V-5A3.5 3.5 0 0 1 3.5 -5V-2" }));
  else g.append(s("path", { d: "M-8 6C-4 0 -4 0 0 -6M0 6C4 0 4 0 8 -6M-8 -2L-4 -6" })); // Vent
  return g;
}
function arrow(x, y, dir, small, col) {
  const w = small ? 4 : 6, hgt = small ? 6 : 9, up = dir === "up";
  return s("path", { d: up ? `M${x} ${y - hgt / 2}L${x + w} ${y + hgt / 2}L${x - w} ${y + hgt / 2}Z` : `M${x} ${y + hgt / 2}L${x + w} ${y - hgt / 2}L${x - w} ${y - hgt / 2}Z`, fill: col, opacity: small ? 0.75 : 1 });
}
const tick = (cx, cy, r, col) => s("path", { d: `M${cx - r * 0.5} ${cy}L${cx - r * 0.1} ${cy + r * 0.42}L${cx + r * 0.55} ${cy - r * 0.45}`, fill: "none", stroke: col, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
const cross = (cx, cy, r, col) => s("path", { d: `M${cx - r * 0.42} ${cy - r * 0.42}L${cx + r * 0.42} ${cy + r * 0.42}M${cx + r * 0.42} ${cy - r * 0.42}L${cx - r * 0.42} ${cy + r * 0.42}`, fill: "none", stroke: col, "stroke-width": 2.4, "stroke-linecap": "round" });

/* ───────── scenes ───────── */
function buildScene(state) {
  const lk = isLevel(state) ? state : "normal", C = RC[lk];
  const S = { lk, C, state, levels: [0.44, 0.58, 0.36], alarms: [], held: [], pulse: [], mode: "calm", clock: "1:00", out: "0%", score: 0, prog: 0, idle: false, fin: null, tleft: "1:00", alarmN: 1 };
  const seq = (gk, n) => STEPS[gk].slice(0, n);
  const al = (gk, done, tf, n, hidden) => ({ g: gk, steps: seq(gk, n), done, tf, hidden });
  if (state === "start") { S.idle = true; S.out = "0%"; }
  else if (state === "play-a") {
    S.levels = [0.47, 0.6, 0.74]; S.alarms = [al("press", 1, 0.62, 4)]; S.held = ["rods"]; S.pulse = ["vent"];
    S.out = "58%"; S.score = 41; S.prog = 22 / 60; S.tleft = "0:38"; S.alarmN = 2;
  } else if (state === "play-b") {
    S.levels = [0.83, 0.76, 0.4]; S.alarms = [al("heat", 2, 0.28, 4)]; S.held = ["cool"]; S.pulse = ["cool"]; S.mode = "hot";
    S.out = "41%"; S.score = 74; S.prog = 39 / 60; S.tleft = "0:21"; S.alarmN = 4;
  } else if (state === "win") {
    S.levels = [0.45, 0.6, 0.4]; S.alarms = [al("press", 4, 1, 4)]; S.mode = "win"; S.fin = "win";
    S.out = "93%"; S.score = 186; S.prog = 1; S.tleft = "0:00"; S.alarmN = 5; S.cleared = true;
  } else if (state === "loss") {
    S.levels = [1, 0.88, 0.66]; S.alarms = [al("heat", 1, 0.02, 4)]; S.mode = "melt"; S.fin = "loss";
    S.out = "40%"; S.score = 62; S.prog = 31 / 60; S.tleft = "0:29"; S.alarmN = 3;
  } else {
    S.mode = "calm"; S.alarmN = 1; S.out = "0%";
    const n = C.steps;
    if (lk === "easy") { S.levels = [0.5, 0.6, 0.45]; S.alarms = [al("heat", 0, 0.95, n)]; S.pulse = ["cool"]; }
    else if (lk === "normal") { S.levels = [0.44, 0.7, 0.4]; S.alarms = [al("power", 0, 0.95, n)]; S.pulse = ["rods"]; }
    else if (lk === "hard") { S.levels = [0.42, 0.62, 0.5]; S.alarms = [al("press", 1, 0.8, n), al("heat", 0, 0.95, n)]; S.pulse = ["vent", "cool"]; S.alarmN = 4; }
    else { S.levels = [0.5, 0.56, 0.35]; S.alarms = [al("press", 0, 0.9, n, true)]; S.pulse = ["vent", "pump"]; S.alarmN = 3; }
  }
  return S;
}

/* ───────── drawing ───────── */
function layout(w, hh, S) {
  const two = S.alarms.length === 2;
  const padH = clamp(Math.round(hh * 0.185), 104, 132);
  const A = two ? 140 : 90;
  const coreH = clamp(Math.round(hh * 0.19) - (two ? 22 : 0), 92, 156);
  const top = 46 + coreH, padTop = hh - 14 - padH, aTop = padTop - 8 - A, gBot = aTop - 8;
  return { w, h: hh, padH, A, coreH, gTop: top, gBot, aTop, padTop, two };
}
const MODE = {
  calm: { glow: "#22e4ff", g1: "#eaffff", g2: "#2ad4e8", g3: "#0a4a68", ring: "#22e4ff", amb: "rgb(34 228 255 / 0.18)" },
  hot: { glow: "#ff4a2b", g1: "#fff0c0", g2: "#ff8a2b", g3: "#8a1a14", ring: "#ff6a2b", amb: "rgb(255 74 43 / 0.28)" },
  melt: { glow: "#ff2d3d", g1: "#ffffff", g2: "#fff1b0", g3: "#d02030", ring: "#ff4d5e", amb: "rgb(255 45 61 / 0.4)" },
  win: { glow: "#f6e2ab", g1: "#fffdf0", g2: "#f6e2ab", g3: "#a8843e", ring: "#e2c07a", amb: "rgb(246 226 171 / 0.3)" },
};

function drawCore(root, L, S, u) {
  const M = MODE[S.mode], cx = L.w / 2, cy = 48 + L.coreH / 2, R = L.coreH * 0.41;
  const g = s("g");
  g.append(
    s("defs", {}, s("radialGradient", { id: `cg${u}` }, s("stop", { offset: 0, "stop-color": M.glow, "stop-opacity": S.mode === "melt" ? 0.85 : 0.6 }), s("stop", { offset: 1, "stop-color": M.glow, "stop-opacity": 0 })),
      s("radialGradient", { id: `ci${u}`, cx: "42%", cy: "38%", r: "70%" }, s("stop", { offset: 0, "stop-color": M.g1 }), s("stop", { offset: 0.5, "stop-color": M.g2 }), s("stop", { offset: 1, "stop-color": M.g3 })),
      s("linearGradient", { id: `bl${u}`, x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#3a4a7a" }), s("stop", { offset: 1, "stop-color": "#121a38" }))),
    s("ellipse", { cx, cy, rx: L.w * 0.6, ry: R * 2.6, fill: `url(#cg${u})`, opacity: 0.85 }),
  );
  // conduits to each side, with light running along them
  for (const sg of [-1, 1]) {
    const x0 = cx + sg * R * 1.3, x1 = sg < 0 ? 10 : L.w - 10;
    g.append(
      s("path", { d: `M${x0} ${cy}H${x1}`, stroke: "#1a2650", "stroke-width": 14, "stroke-linecap": "round" }),
      s("path", { d: `M${x0} ${cy - 5}H${x1}M${x0} ${cy + 5}H${x1}`, stroke: "#2b3b6e", "stroke-width": 1.5 }),
      s("path", { d: `M${x0} ${cy}H${x1}`, stroke: M.ring, "stroke-width": 2.4, "stroke-dasharray": "3 9", "stroke-linecap": "round", opacity: 0.95 }),
    );
    for (let k = 1; k <= 2; k++) g.append(s("rect", { x: cx + sg * (R * 1.3 + (Math.abs(x1 - x0) * k) / 3.2) - 6, y: cy - 11, width: 12, height: 22, rx: 3, fill: "#16224a", stroke: "#3a4a7a", "stroke-width": 1.5 }));
  }
  // the vessel: a ring, tick marks, blades
  g.append(s("circle", { cx, cy, r: R * 1.22, fill: "#0b1226", stroke: "#26376b", "stroke-width": 7 }), s("circle", { cx, cy, r: R * 1.22, fill: "none", stroke: M.ring, "stroke-width": 1.6, opacity: 0.8 }));
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283, r1 = R * 1.34, r2 = R * (i % 4 ? 1.39 : 1.45); g.append(s("path", { d: `M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}`, stroke: M.ring, "stroke-width": 1.4, opacity: i % 4 ? 0.4 : 0.85 })); }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283, a2 = a + 0.5;
    g.append(s("path", { d: `M${cx + Math.cos(a) * R * 0.35} ${cy + Math.sin(a) * R * 0.35}Q${cx + Math.cos(a + 0.2) * R * 1.1} ${cy + Math.sin(a + 0.2) * R * 1.1} ${cx + Math.cos(a2) * R * 1.1} ${cy + Math.sin(a2) * R * 1.1}L${cx + Math.cos(a2 - 0.35) * R * 0.5} ${cy + Math.sin(a2 - 0.35) * R * 0.5}Z`, fill: `url(#bl${u})`, stroke: "#4a5c90", "stroke-width": 0.8, opacity: 0.9 }));
  }
  g.append(s("circle", { cx, cy, r: R * 0.7, fill: `url(#ci${u})` }), s("circle", { cx: cx - R * 0.18, cy: cy - R * 0.22, r: R * 0.2, fill: "#fff", opacity: 0.55 }));
  const rnd = rng(S.mode === "calm" ? 11 : 12);
  if (S.mode === "calm" || S.mode === "win") {
    for (let i = 0; i < 4; i++) {
      const a0 = rnd() * 6.283; let d = "";
      for (let k = 0; k <= 7; k++) { const a = a0 + k * 0.1, r = R * (1.02 + (rnd() - 0.5) * 0.22); d += (k ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r).toFixed(1); }
      g.append(s("path", { d, fill: "none", stroke: S.mode === "win" ? "#fff6d8" : "#bdf7ff", "stroke-width": 1.6, opacity: 0.9 }));
    }
  } else {
    const n = S.mode === "melt" ? 26 : 14;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, r1 = R * (1.0 + rnd() * 0.3), r2 = r1 + R * (0.2 + rnd() * 0.3);
      g.append(s("path", { d: `M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a + 0.08) * (r1 + r2) / 2} ${cy + Math.sin(a + 0.08) * (r1 + r2) / 2}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}`, fill: "none", stroke: S.mode === "melt" ? "#fff6e0" : "#ffd0a0", "stroke-width": 1.6, "stroke-linecap": "round" }));
      g.append(s("circle", { cx: cx + Math.cos(a) * r2, cy: cy + Math.sin(a) * r2, r: 1.6, fill: "#ffe0a8" }));
    }
  }
  if (S.mode === "melt") {
    g.append(s("circle", { cx, cy, r: R * 0.95, fill: "#fff", opacity: 0.35, filter: "url(#rcBlur)" }), s("circle", { cx, cy, r: R * 1.62, fill: "none", stroke: "#ff4d5e", "stroke-width": 3, "stroke-dasharray": "6 6", opacity: 0.9 }), s("circle", { cx, cy, r: R * 1.22, fill: "none", stroke: "#ff2d3d", "stroke-width": 4 }));
    // cracks across the vessel
    for (const a of [0.5, 2.1, 3.7, 5.2]) g.append(s("path", { d: `M${cx + Math.cos(a) * R * 0.7} ${cy + Math.sin(a) * R * 0.7}L${cx + Math.cos(a + 0.2) * R * 1} ${cy + Math.sin(a + 0.2) * R * 1}L${cx + Math.cos(a - 0.1) * R * 1.2} ${cy + Math.sin(a - 0.1) * R * 1.2}`, fill: "none", stroke: "#fff", "stroke-width": 2 }));
  }
  if (S.mode === "win") for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.append(s("path", { d: `M${cx + Math.cos(a) * R * 1.65} ${cy + Math.sin(a) * R * 1.65}L${cx + Math.cos(a) * R * 2.25} ${cy + Math.sin(a) * R * 2.25}`, stroke: "#fff1c4", "stroke-width": 1.6, opacity: 0.6 })); }
  root.append(g);
}

function drawGauge(root, L, S, gi, u) {
  const GAc = GA[gi], colW = (L.w - 24 - 20) / 3, x0 = 12 + gi * (colW + 10), top = L.gTop, bot = L.gBot;
  const tcx = x0 + colW * 0.6, tw = 42, gy0 = top + 38, gy1 = bot - 36, H = gy1 - gy0;
  const yOf = (l) => gy1 - clamp(l, 0, 1) * H;
  const lvl = S.levels[gi], [lo, hi] = band(S, gi), st = gstat(S, gi), inb = st === "in";
  const g = s("g");
  const alarmed = S.alarms.some((a) => a.g === GAc.key);
  // header
  g.append(tx(x0 + 4, top + 16, GAc.name, { size: 13, w: 800, ls: 0.6, fill: "#eef2ff" }));
  if (alarmed && !S.fin) {
    const bx = x0 + colW - 12, by = top + 11;
    g.append(s("circle", { cx: bx, cy: by, r: 12, fill: "none", stroke: "#ff5a6e", "stroke-width": 1.4, opacity: 0.6 }), s("path", { d: `M${bx} ${by - 8}L${bx + 8} ${by + 6}H${bx - 8}Z`, fill: "#ff5a6e" }), s("path", { d: `M${bx} ${by - 3}V${by + 1}`, stroke: "#fff", "stroke-width": 1.8, "stroke-linecap": "round" }), s("circle", { cx: bx, cy: by + 3.6, r: 1, fill: "#fff" }));
  }
  // the tube
  const cid = `tb${u}${gi}`;
  g.append(
    s("defs", {}, s("clipPath", { id: cid }, s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: 12 })),
      s("linearGradient", { id: `lq${u}${gi}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": inb ? GAc.hi : "#ff8a7a" }), s("stop", { offset: 0.25, "stop-color": inb ? GAc.col : "#ff4d4d" }), s("stop", { offset: 1, "stop-color": inb ? GAc.col : "#a8222a", "stop-opacity": 0.55 })),
      s("linearGradient", { id: `tg${u}${gi}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.5, "stop-color": "#162040" }), s("stop", { offset: 1, "stop-color": "#0b1226" }))),
    s("rect", { x: tcx - tw / 2 - 5, y: gy0 - 5, width: tw + 10, height: H + 10, rx: 16, fill: "#0a0f20", stroke: "#26376b", "stroke-width": 1.5 }),
    s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: 12, fill: `url(#tg${u}${gi})` }),
  );
  const inner = s("g", { "clip-path": `url(#${cid})` });
  // the green band, then the liquid, then the band's edges over it
  inner.append(s("rect", { x: tcx - tw / 2, y: yOf(hi), width: tw, height: yOf(lo) - yOf(hi), fill: "rgb(47 191 113 / 0.34)" }));
  inner.append(s("rect", { x: tcx - tw / 2, y: yOf(lvl), width: tw, height: gy1 - yOf(lvl), fill: `url(#lq${u}${gi})`, opacity: 0.92 }));
  inner.append(s("rect", { x: tcx - tw / 2, y: yOf(lvl) - 1.5, width: tw, height: 3, fill: "#fff", opacity: 0.85 }));
  for (const l of [lo, hi]) inner.append(s("path", { d: `M${tcx - tw / 2} ${yOf(l)}H${tcx + tw / 2}`, stroke: "#59e08f", "stroke-width": 2, "stroke-dasharray": "5 3" }));
  for (let i = 1; i < 10; i++) inner.append(s("path", { d: `M${tcx + tw / 2 - (i % 5 ? 6 : 11)} ${gy1 - (H * i) / 10}H${tcx + tw / 2}`, stroke: "rgb(255 255 255 / 0.28)", "stroke-width": 1.2 }));
  inner.append(s("rect", { x: tcx - tw / 2 + 4, y: gy0 + 6, width: 4, height: H - 12, rx: 2, fill: "#fff", opacity: 0.1 }));
  if (gi === 0) {
    const my = yOf(0.9);
    inner.append(s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: my - gy0, fill: "rgb(255 59 92 / 0.34)" }), s("path", { d: `M${tcx - tw / 2} ${my}H${tcx + tw / 2}`, stroke: "#ff5a6e", "stroke-width": 2 }));
    inner.append(tx(tcx, gy0 + (my - gy0) / 2 + 4, "MELT", { size: 11, w: 800, anchor: "middle", fill: "#ffd0d6", ls: 0.6 }));
  }
  g.append(inner);
  // the band bracket on the right
  const bx = tcx + tw / 2 + 11;
  g.append(s("path", { d: `M${bx - 4} ${yOf(hi)}H${bx}V${yOf(lo)}H${bx - 4}`, fill: "none", stroke: "#59e08f", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  // the needle and its value
  const ny = yOf(lvl), nx = tcx - tw / 2 - 5, edge = inb ? "#59e08f" : "#ff5a6e";
  g.append(
    s("path", { d: `M${nx + 3} ${ny}L${nx - 9} ${ny - 8}V${ny + 8}Z`, fill: "#fff" }),
    s("rect", { x: nx - 43, y: ny - 12, width: 36, height: 24, rx: 8, fill: "#0b1226", stroke: edge, "stroke-width": 1.8 }),
    tx(nx - 25, ny + 5, String(Math.round(lvl * 100)), { size: 15, w: 800, anchor: "middle" }),
  );
  // status: a tick or a cross, and words
  const sy = bot - 28, sw = colW - 6, sx = x0 + 3;
  const label = inb ? "In band" : st === "hot" ? GAc.hot : GAc.cold;
  g.append(
    s("rect", { x: sx, y: sy, width: sw, height: 28, rx: 14, fill: inb ? "rgb(47 191 113 / 0.16)" : "rgb(255 90 110 / 0.18)", stroke: edge, "stroke-width": 1.5 }),
    s("circle", { cx: sx + 16, cy: sy + 14, r: 9, fill: inb ? "#16c35b" : "#ff5a6e" }),
    inb ? tick(sx + 16, sy + 14, 10, "#fff") : cross(sx + 16, sy + 14, 10, "#fff"),
    tx(sx + 31, sy + 19, label, { size: 14, w: 700, fill: "#eef2ff" }),
  );
  root.append(g);
}

function drawStrip(root, L, S, u) {
  const x = 12, w = L.w - 24, c = S.alarms.length;
  const g = s("g");
  if (S.idle) {
    g.append(
      s("rect", { x, y: L.aTop, width: w, height: L.A, rx: 14, fill: "rgb(10 15 32 / 0.8)", stroke: "#26376b", "stroke-width": 1.5, "stroke-dasharray": "5 4" }),
      tx(L.w / 2, L.aTop + 36, "Hold a pad to move a gauge", { size: 17, w: 800, anchor: "middle", fill: "#f6e2ab" }),
      tx(L.w / 2, L.aTop + 62, `Alarm 1 of ${S.C.N} in 6 s: keep all three in their bands`, { size: 13, w: 600, anchor: "middle", fill: "#b5c6dd" }),
    );
    root.append(g); return;
  }
  const rows = S.alarms.length, rowH = rows === 2 ? (L.A - 4) / 2 : L.A;
  S.alarms.forEach((a, ri) => {
    const y0 = L.aTop + ri * (rowH + 4), n = a.steps.length;
    const fin = S.fin, ok = S.cleared;
    const ec = ok ? "#59e08f" : fin === "loss" ? "#ff5a6e" : "#ff5a6e";
    g.append(
      s("rect", { x, y: y0, width: w, height: rowH, rx: 14, fill: "rgb(18 8 14 / 0.88)", stroke: ok ? "#2fbf71" : ec, "stroke-width": 2 }),
      s("rect", { x: x - 3, y: y0 - 3, width: w + 6, height: rowH + 6, rx: 17, fill: "none", stroke: ok ? "rgb(47 191 113 / 0.35)" : "rgb(255 90 110 / 0.4)", "stroke-width": 2 }),
    );
    let by = y0 + 8;
    if (rows === 1) {
      const title = ok ? `Alarm ${S.alarmN} cleared` : `Alarm ${S.alarmN}: ${TITLES[a.g]}`;
      g.append(tx(x + 12, y0 + 22, title, { size: 15, w: 800, fill: ok ? "#9cf5c4" : "#ffd0d6" }));
      const secs = a.tf <= 0.04 ? "0.0 s" : ok ? "done" : (a.tf * 6.5).toFixed(1) + " s";
      g.append(tx(x + w - 12, y0 + 22, secs, { size: 15, w: 800, anchor: "end", fill: a.tf < 0.35 ? "#ff8a96" : "#f6e2ab" }));
      by = y0 + 30;
    } else {
      by = y0 + 8;
    }
    // the time bar
    const bw = w - 24;
    g.append(s("rect", { x: x + 12, y: by, width: bw, height: 5, rx: 2.5, fill: "#2a1a24" }), s("rect", { x: x + 12, y: by, width: Math.max(0, bw * a.tf), height: 5, rx: 2.5, fill: ok ? "#59e08f" : a.tf > 0.55 ? "#f2d04b" : a.tf > 0.25 ? "#f28c38" : "#e5484d" }));
    by += rows === 2 ? 8 : 9;
    // the steps
    const gap = 6, sw = Math.min(70, (w - 24 - (n - 1) * gap) / n), total = n * sw + (n - 1) * gap, sx0 = x + (w - total) / 2, sh = rows === 2 ? y0 + rowH - by - 5 : Math.min(50, y0 + rowH - by - 7);
    for (let i = 0; i < n; i++) {
      const xx = sx0 + i * (sw + gap), done = i < a.done, cur = i === a.done && !ok && S.fin !== "loss", hid = a.hidden && i > a.done - 0 && !done;
      const name = a.steps[i], kind = name.split(" ")[0];
      let fill = "#141b36", stroke = "#2f4078", ink = "#b5c6dd";
      if (done) { fill = "#0f2a22"; stroke = "#2fbf71"; ink = "#9cf5c4"; }
      if (cur) { fill = "#e2c07a"; stroke = "#fbedc4"; ink = "#06080f"; }
      g.append(s("rect", { x: xx, y: by, width: sw, height: sh, rx: 10, fill, stroke, "stroke-width": 2 }));
      if (cur) g.append(s("rect", { x: xx - 2, y: by - 2, width: sw + 4, height: sh + 4, rx: 12, fill: "none", stroke: "#fbedc4", "stroke-width": 1.5, opacity: 0.6 }));
      const label = hid ? "Step " + (i + 1) : name;
      if (hid) g.append(tx(xx + sw / 2, by + sh * 0.42 + 6, "?", { size: 22, w: 800, anchor: "middle", fill: ink }));
      else if (done) g.append(tick(xx + sw / 2, by + (rows === 2 ? sh * 0.3 : 15), 15, ink));
      else g.append(glyph(kind, xx + sw / 2, by + (rows === 2 ? sh * 0.3 : 15), ink, rows === 2 ? 16 : 20));
      g.append(tx(xx + sw / 2, by + sh - (rows === 2 ? 7 : 8), label, { size: 13, w: 700, anchor: "middle", fill: ink }));
    }
  });
  root.append(g);
}

function drawPads(root, L, S, u) {
  const n = S.C.pads, gap = 8, pw = (L.w - 24 - (n - 1) * gap) / n, g = s("g", { opacity: S.fin ? 0.5 : 1 });
  for (let i = 0; i < n; i++) {
    const P = PADS[i], x = 12 + i * (pw + gap), held = S.held.includes(P.key), pulse = S.pulse.includes(P.key), y = L.padTop + (held ? 3 : 0), hgt = L.padH - (held ? 3 : 0);
    const ink = held ? "#06080f" : "#eef2ff", sub = held ? "#3a2f10" : "#b5c6dd";
    if (pulse && !S.fin) g.append(s("rect", { x: x - 4, y: y - 4, width: pw + 8, height: hgt + 8, rx: 20, fill: "none", stroke: "#22e4ff", "stroke-width": 2.5, opacity: 0.9 }), s("rect", { x: x - 8, y: y - 8, width: pw + 16, height: hgt + 16, rx: 24, fill: "none", stroke: "#22e4ff", "stroke-width": 1.5, opacity: 0.4 }));
    g.append(
      s("rect", { x, y: L.padTop + 5, width: pw, height: L.padH - 5, rx: 16, fill: held ? "#a8843e" : "#03050a" }),
      s("rect", { x, y, width: pw, height: hgt - 5, rx: 16, fill: held ? `url(#hp${u})` : `url(#np${u})`, stroke: held ? "#fbedc4" : "#2f4078", "stroke-width": 2 }),
    );
    // icon
    const ic = x + pw / 2, iy = y + 24, col = held ? "#06080f" : P.key === "rods" ? "#e2c07a" : P.key === "cool" ? "#7ee8ff" : P.key === "vent" ? "#c8d6f0" : "#c9a8ff";
    const ig = s("g", { transform: `translate(${ic} ${iy})`, fill: "none", stroke: col, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
    if (P.key === "rods") ig.append(s("path", { d: "M-9 10V-4M0 10V-9M9 10V-4" }), s("path", { d: "M-9 -8V-6M0 -13V-11M9 -8V-6", "stroke-width": 3.5 }));
    else if (P.key === "cool") ig.append(s("path", { d: "M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5" }), s("path", { d: "M-3 -9L0 -6L3 -9M-3 9L0 6L3 9" }));
    else if (P.key === "vent") ig.append(s("path", { d: "M-9 8C-5 2 -5 2 -9 -4M0 8C4 2 4 2 0 -4M9 8C13 2 13 2 9 -4", transform: "translate(-1 0)" }), s("path", { d: "M-6 -9L-1 -12L4 -9" }));
    else ig.append(s("circle", { r: 9 }), s("path", { d: "M0 -5V5M-4 1L0 5L4 1" }));
    g.append(ig);
    g.append(tx(ic, y + 56, P.name, { size: 16, w: 800, anchor: "middle", fill: ink }));
    const fx = S.C.one ? P.fx.slice(0, 1) : P.fx;
    const rowsY = y + 76;
    fx.forEach((f, k) => {
      const wTxt = f[1].length * 6.6, total = 14 + wTxt, ax = ic - total / 2 + 5;
      g.append(arrow(ax, rowsY + k * 19 - 4, f[0], f[2], held ? "#06080f" : f[0] === "up" ? "#9cf5c4" : "#ffb98a"), tx(ax + 11, rowsY + k * 19, f[1], { size: 13, w: 600, fill: sub }));
    });
  }
  root.append(g);
}

function drawWorld(w, hh, S) {
  const u = ++RU, L = layout(w, hh, S), M = MODE[S.mode], root = svgEl(w, hh, "art");
  root.append(
    s("defs", {}, s("filter", { id: "rcBlur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 7 })),
      s("filter", { id: "rcTint" }, s("feColorMatrix", { type: "matrix", values: "0.8 0.5 0.1 0 0.04  0.1 0.2 0.05 0 0  0.08 0.1 0.08 0 0.02  0 0 0 1 0" })),
      s("linearGradient", { id: `bgv${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.55, "stop-color": "#070b17" }), s("stop", { offset: 1, "stop-color": "#04060c" })),
      s("linearGradient", { id: `np${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#17224a" }), s("stop", { offset: 1, "stop-color": "#0b1226" })),
      s("linearGradient", { id: `hp${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f6e2ab" }), s("stop", { offset: 1, "stop-color": "#d0a95a" })),
      s("pattern", { id: `hx${u}`, width: 28, height: 24.2, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 6L7 2L14 6V14L7 18L0 14ZM14 6L21 2L28 6V14L21 18L14 14", fill: "none", stroke: "rgb(120 150 230 / 0.07)", "stroke-width": 1 })),
    ),
    s("rect", { width: w, height: hh, fill: `url(#bgv${u})` }),
    s("rect", { width: w, height: hh, fill: `url(#hx${u})` }),
    s("ellipse", { cx: w / 2, cy: 48 + L.coreH / 2, rx: w * 0.7, ry: L.coreH * 1.1, fill: M.amb, filter: "url(#rcBlur)" }),
  );
  const body = s("g", S.fin === "loss" ? { filter: "url(#rcTint)" } : {});
  root.append(body);
  drawCore(root, L, S, u);
  const gg = s("g", S.fin === "loss" ? { filter: "url(#rcTint)" } : {});
  root.append(gg);
  for (let i = 0; i < 3; i++) drawGauge(gg, L, S, i, u);
  drawStrip(root, L, S, u);
  drawPads(root, L, S, u);
  if (S.fin === "win") {
    root.append(
      s("defs", {}, s("radialGradient", { id: `wg${u}`, cx: "50%", cy: "30%", r: "80%" }, s("stop", { offset: 0.4, "stop-color": "#ffe9a8", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#ffe9a8", "stop-opacity": 0.22 }))),
      s("rect", { width: w, height: hh, fill: `url(#wg${u})` }),
      s("rect", { x: 2, y: 2, width: w - 4, height: hh - 4, rx: 8, fill: "none", stroke: "#f6e2ab", "stroke-width": 3, opacity: 0.85 }),
    );
  }
  if (S.fin === "loss") {
    root.append(
      s("defs", {}, s("radialGradient", { id: `lg${u}`, cx: "50%", cy: "22%", r: "85%" }, s("stop", { offset: 0.25, "stop-color": "#ff1f3d", "stop-opacity": 0.05 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.5 }))),
      s("rect", { width: w, height: hh, fill: `url(#lg${u})` }),
      s("rect", { x: 2, y: 2, width: w - 4, height: hh - 4, rx: 8, fill: "none", stroke: "#ff5a6e", "stroke-width": 3, opacity: 0.9 }),
    );
  }
  return root;
}

page({
  kind: "arcade",
  grp: "joulz",
  render(state) {
    const S = buildScene(state), C = S.C;
    return {
      name: "The Reactor",
      sub: `Joulz · ${C.nm}`,
      score: S.fin === "win" ? 186 : S.score,
      progress: S.prog,
      pills: [["Alarm", `${S.alarmN}/${C.N}`, S.alarms.length && !S.fin ? "bad" : ""], ["Output", S.out, "gold"], ["Time", S.tleft]],
      world: (w, hh) => drawWorld(w, hh, S),
      run: S.fin === "win"
        ? { win: true, title: "Reactor held", sub: "Stable to the end, no meltdown", score: "186", stats: [["93%", "Output"], ["85%", "Stable"], ["5/5", "Alarms"], ["78%", "Peak heat"]] }
        : S.fin === "loss"
        ? { win: false, title: "Meltdown", sub: "Heat hit the top at 0:31", score: "62", stats: [["40%", "Output"], ["10%", "Stable"], ["2/3", "Alarms"], ["100%", "Peak heat"]] }
        : null,
    };
  },
});
