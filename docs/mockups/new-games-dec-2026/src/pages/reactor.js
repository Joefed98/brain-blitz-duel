// title: The Reactor (mockup)
// captions: {"start": "Normal: the signed three tubes plus the turbine on the core's left conduit; its Steam key sits in the top rank, above the three signed keys.", "play-a": "Hard, a pressure spike while the grid asks for more: one thumb holds Steam (pressure into the turbine, not wasted through Vent), the other taps Pump 2.", "play-b": "Expert, chasing ×2 with heat running: the backup has tripped, so Coolant and Refill pump at half speed (½) until Start is timed.", "win": "Expert, all six systems in band to the end: the core, the turbine, the reserve and the backup all light gold.", "loss": "Hard: Coolant drained the reserve dry (the key reads Empty), heat hit the top: meltdown.", "reveal": "The reveal (Hard): five traces; the turbine lane follows the grid's moving demand, the reserve lane marks each refill.", "easy": "Easy: 3 systems, exactly as signed in round 3 (tubes, core, three keys).", "normal": "Normal: 4 systems. The turbine must follow the grid's demand (the gold notch); Steam spins it but takes pressure.", "hard": "Hard: 5 systems. Coolant now drains a reserve tank; Refill tops it up but costs power.", "expert": "Expert: 6 systems. The backup generator trips twice: hold Start and let go when the sweep is in the green.", "clip": "Hard: the grid calls, Steam spins the turbine up and drops pressure; Coolant drains the reserve; Refill tops it up and pulls power out of ×2."}
// captions-b: {"start": "Option b, Normal: four tubes in one row (the turbine's band follows the gold demand line), one key under each tube.", "play-a": "Option b, Hard: five tubes and five keys; Steam held under its tube. The tags lose their numbers to fit.", "play-b": "Option b, Expert: the backup as a sixth tube (empty while it is down); six 46 px keys in one rank.", "win": "Option b, Expert win: six gold-lit tubes; the core row is unchanged.", "loss": "Option b, Hard loss: the reserve tube is dry and Coolant reads Empty.", "reveal": "The reveal is the same in every option: five traces (Hard).", "easy": "Option b, Easy: the signed three tubes and keys.", "normal": "Option b, Normal: four tubes, four keys of 76 px in one rank.", "hard": "Option b, Hard: five tubes; the names run edge to edge at 11 px.", "expert": "Option b, Expert: six tubes about 26 px wide and six 46 px keys (the floor is 44); PRESSURE, TURBINE and RESERVE touch at 10 px."}
// captions-c: {"start": "Option c, Normal: the world as signed (three tubes); the turbine lives inside its Steam key in a top rank.", "play-a": "Option c, Hard: holding Steam puts the thumb over the turbine dial it needs to watch.", "play-b": "Option c, Expert: three instrument keys; the backup's red dial is inside Start.", "win": "Option c, Expert win: the instruments dim with the keys at the end.", "loss": "Option c, Hard loss: the dry reserve shows only inside the Refill key.", "reveal": "The reveal is the same in every option: five traces (Hard).", "easy": "Option c, Easy: the signed three tubes and keys.", "normal": "Option c, Normal: one full-width instrument key above the signed three.", "hard": "Option c, Hard: two instrument keys; the band is 168 px, so the tubes are the shortest of the three options.", "expert": "Option c, Expert: three instrument keys, each dial about 44 px across."}
// The Reactor, round 4 (19 Dec 2026): more machines to run, scaling with the level. Easy keeps the three signed systems
// (heat, power, pressure: Rods, Coolant, Vent); Normal adds the turbine (Steam), Hard the coolant reserve (Refill), Expert
// the backup generator (Start). Every new system leans on the others: Steam takes pressure, Coolant drains the reserve,
// Refill costs power, a tripped backup halves the pumps. Three layouts are drawn, picked with ?o=:
//   a (the pick): the new machines hang off the core's conduits, their keys in a top rank above the signed three;
//   b: every system is a tube in one row, one key under each tube;
//   c: the world stays as signed (three tubes) and each new machine lives inside its own key.
const OPT = ["a", "b", "c"].includes(Q.get("o")) ? Q.get("o") : "a";
const RC = {
  easy: { span: 0.36, N: 3, steps: 3, drift: 1, nm: "Easy", one: true, sys: 3, dw: 0.3 },
  normal: { span: 0.28, N: 5, steps: 4, drift: 1, nm: "Normal", sys: 4, dw: 0.22 },
  hard: { span: 0.2, N: 7, steps: 5, drift: 2, nm: "Hard", queue: true, sys: 5, dw: 0.18 },
  expert: { span: 0.14, N: 9, steps: 6, drift: 3, nm: "Expert", hidden: true, sys: 6, dw: 0.14 },
};
// the six systems: 0-2 are the signed gauges, 3-5 the round-4 machines
const GA = [
  { key: "heat", name: "HEAT", col: "#ff8a2b", hi: "#ffd0a0", bandC: 0.46 },
  { key: "power", name: "POWER", col: "#e2c07a", hi: "#fff0c0", bandC: 0.6 },
  { key: "press", name: "PRESSURE", col: "#58c4ff", hi: "#c8ecff", bandC: 0.4 },
  { key: "turb", name: "TURBINE", col: "#a98bff", hi: "#e2d6ff" },
  { key: "tank", name: "RESERVE", col: "#3ee8c0", hi: "#c4fff0" },
  { key: "gen", name: "BACKUP", col: "#ff7ac8", hi: "#ffd6ee" },
];
const LOW = 0.22; // the reserve's low line: below it Coolant is about to run dry
const GEN_WIN = [0.72, 0.86]; // the backup's restart window on its sweep
// keys: fx = what holding it moves ([dir, system, small]); `from` = the level it arrives at
const PADS = [
  { key: "rods", name: "Rods", fx: [["up", 1], ["up", 0, 1]], from: 3 },
  { key: "cool", name: "Coolant", fx: [["down", 0], ["down", 1, 1]], from: 3 },
  { key: "vent", name: "Vent", fx: [["down", 2], ["down", 1, 1]], from: 3 },
  { key: "steam", name: "Steam", fx: [["up", 3], ["down", 2, 1]], from: 4 },
  { key: "refill", name: "Refill", fx: [["up", 4], ["down", 1, 1]], from: 5 },
  { key: "start", name: "Start", fx: [["up", 5]], from: 6 },
];
const padFx = (P, S) => (S.C.one ? P.fx.slice(0, 1) : P.key === "cool" && S.sys >= 5 ? [...P.fx, ["down", 4, 1]] : P.fx);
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
// each system's band: the three gauges round their centre; the turbine round the grid's demand; the reserve above its
// low line; the backup while it runs
function band(S, gi) {
  if (gi < 3) { const c = GA[gi].bandC, sp = S.C.span; return [c - sp / 2, c + sp / 2]; }
  if (gi === 3) return [S.dem - S.C.dw / 2, S.dem + S.C.dw / 2];
  if (gi === 4) return [LOW, 1];
  return S.gen === "run" ? [0.5, 1] : GEN_WIN;
}
function gstat(S, gi) {
  if (gi === 5) return S.gen === "run" ? "in" : "cold";
  const [lo, hi] = band(S, gi), l = S.levels[gi]; return l > hi + 1e-9 ? "hot" : l < lo - 1e-9 ? "cold" : "in";
}

// each system's glyph: flame (heat), bolt (power), dial (pressure), rotor (turbine), drop (reserve), ~ in a ring (backup)
function gGlyph(gi, x, y, sz, col) {
  const k = sz / 20, g = s("g", { transform: `translate(${x} ${y}) scale(${k})`, fill: "none", stroke: col, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  if (gi === 0) g.append(s("path", { d: "M0 -9C5 -4 7 0 6 4A6 6 0 0 1 -6 4C-7 0 -4 -3 -2 -5C-2 -2 -1 0 1 0C2 -3 1 -6 0 -9Z", fill: col, stroke: "none" }));
  else if (gi === 1) g.append(s("path", { d: "M2 -9L-6 1.5H-0.5L-2 9L6 -2H1Z", fill: col, stroke: "none" }));
  else if (gi === 2) g.append(s("circle", { r: 7.5, fill: "none", stroke: col, "stroke-width": 2.2 }), s("path", { d: "M0 0L4.5 -4", fill: "none", stroke: col, "stroke-width": 2.4 }), s("circle", { r: 1.8, fill: col, stroke: "none" }));
  else if (gi === 3) { for (let i = 0; i < 3; i++) g.append(s("path", { d: "M0 0C2 -4 6 -7 8.5 -5C9 -3 5 -1 0 0Z", fill: col, stroke: "none", transform: `rotate(${i * 120})` })); g.append(s("circle", { r: 2.2, fill: "#06080f", stroke: col, "stroke-width": 1.6 })); }
  else if (gi === 4) g.append(s("path", { d: "M0 -9C4 -3 6.5 0 6.5 3.5A6.5 6.5 0 0 1 -6.5 3.5C-6.5 0 -4 -3 0 -9Z", fill: col, stroke: "none" }));
  else g.append(s("circle", { r: 8, stroke: col, "stroke-width": 2.2 }), s("path", { d: "M-4.5 0.5C-3 -3.5 -1 -3.5 0 0S3 3.5 4.5 -0.5", stroke: col, "stroke-width": 2.2 }));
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
// the status badge every system wears: green tick in band, red cross out of it (shape as well as colour)
const badge = (cx, cy, r, ok) => s("g", {}, s("circle", { cx, cy, r, fill: ok ? "#16c35b" : "#ff5a6e", stroke: "#05070e", "stroke-width": 1.2 }), ok ? tick(cx, cy, r * 1.15, "#fff", 2) : cross(cx, cy, r * 1.15, "#fff", 2));
const arcPath = (cx, cy, r, a0, a1) => { const p = (a) => `${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`; return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`; };

/* ───────── scenes ───────── */
const al = (gk, n, done, tf, o = {}) => ({ g: gk, steps: STEPS[gk].slice(0, n), done, tf, ...o });
function baseScene(lk, state) {
  const C = RC[lk];
  return { lk, C, state, sys: C.sys, levels: [0.46, 0.6, 0.4, 0.55, 0.7, 1], dem: 0.55, demDrift: null, gen: "run", sweep: 0, drift: [["up", 1], ["down", 1], ["up", 1], ["up", 1], ["down", 1]], alarm: null, held: [], pulse: [], chips: {}, flow: {}, mode: "calm", out: 0, score: 0, secs: 60, fin: null, alarmN: 1, taps: [], t: 1.7 };
}
function buildScene(state, t) {
  if (state === "clip") return clipScene(t);
  const lk = isLevel(state) ? state : { "play-a": "hard", "play-b": "expert", win: "expert", loss: "hard" }[state] || "normal";
  const S = baseScene(lk, state), C = S.C;
  if (state === "start") { S.idle = { title: "Hold a key to move a system", sub: "Keep all four in band · first alarm in 6 s" }; S.dem = 0.55; S.levels[3] = 0.56; }
  else if (state === "play-a") {
    S.levels = [0.47, 0.63, 0.56, 0.58, 0.62, 1]; S.dem = 0.64; S.demDrift = "up";
    S.drift = [["up", 2], ["down", 1], ["down", 2], ["up", 2], ["down", 1]];
    S.alarm = al("press", 5, 1, 0.62); S.held = ["steam"]; S.finger = 1; S.flow = { steam: 1 };
    S.out = 58; S.score = 41; S.secs = 38; S.alarmN = 3;
  } else if (state === "play-b") {
    S.levels = [0.6, 0.64, 0.42, 0.44, 0.3, 0]; S.dem = 0.5; S.gen = "down";
    S.drift = [["up", 2], ["down", 1], ["up", 1], ["down", 2], ["down", 2]];
    S.idle = { title: "Backup down: pumps at half speed", sub: "Hold Start, let go when the sweep is in the green", warn: true };
    S.held = ["cool"]; S.pulse = ["start"]; S.chips = { cool: "½", refill: "½" }; S.flow = { cool: 1 }; S.mode = "hot"; S.od = true;
    S.out = 61; S.score = 128; S.secs = 9; S.alarmN = 6;
  } else if (state === "win") {
    S.levels = [0.45, 0.6, 0.4, 0.5, 0.74, 1]; S.dem = 0.5; S.drift = null; S.alarm = al("press", 6, 6, 1, { cleared: true }); S.mode = "win"; S.fin = "win";
    S.out = 93; S.score = 188; S.secs = 0; S.alarmN = 9;
  } else if (state === "loss") {
    S.levels = [1, 0.88, 0.6, 0.72, 0, 1]; S.dem = 0.55; S.drift = [["up", 3], ["up", 1], ["up", 1], ["up", 1], ["down", 1]]; S.alarm = al("heat", 5, 1, 0, { failed: true }); S.mode = "melt"; S.fin = "loss";
    S.chips = { cool: "Empty" }; S.out = 40; S.score = 62; S.secs = 29; S.alarmN = 4;
  } else {
    const n = C.steps, d = C.drift;
    if (lk === "easy") { S.levels = [0.52, 0.6, 0.45]; S.drift = [["up", d], ["down", d], ["up", d]]; S.alarm = al("heat", n, 0, 0.95); S.pulse = ["cool"]; }
    else if (lk === "normal") { S.levels = [0.44, 0.7, 0.4, 0.68, 0.7, 1]; S.dem = 0.6; S.demDrift = "up"; S.drift = [["up", d], ["up", d], ["down", d], ["up", d]]; S.alarm = al("power", n, 0, 0.95); S.pulse = ["vent"]; }
    else if (lk === "hard") { S.levels = [0.5, 0.62, 0.48, 0.47, 0.41, 1]; S.dem = 0.5; S.demDrift = "down"; S.drift = [["up", d], ["down", d], ["up", d], ["down", d], ["down", d]]; S.alarm = al("press", n, 1, 0.8, { queued: 1 }); S.pulse = ["vent"]; S.alarmN = 4; }
    else { S.levels = [0.5, 0.57, 0.44, 0.52, 0.5, 0]; S.dem = 0.55; S.drift = [["up", d], ["down", d], ["up", d], ["down", d], ["down", d]]; S.alarm = al("press", n, 1, 0.86, { hidden: true }); S.pulse = ["vent"]; S.alarmN = 3; S.gen = "crank"; S.sweep = 0.66; S.held = ["start"]; S.chips = { cool: "½", refill: "½" }; }
    S.secs = 60 - (S.alarmN - 1) * 6;
    if (lk !== "easy") { S.out = { normal: 12, hard: 33, expert: 19 }[lk]; S.score = { normal: 9, hard: 27, expert: 15 }[lk]; }
  }
  if (S.od == null) S.od = S.levels[1] >= GA[1].bandC + C.span / 2 - OD && !S.fin;
  return S;
}
// the 8 s clip (Hard): the grid calls for more; Steam spins the turbine up and brings pressure down with it; Coolant
// catches heat but drains the reserve to its low line; Refill tops it up and pulls power out of the ×2 stripe
function clipScene(t) {
  const S = baseScene("hard", "clip");
  const wob = (i) => 0.005 * Math.sin(t * 4.2 + i * 2.1);
  S.t = t;
  S.dem = lerp(0.5, 0.66, span(t, 0.5, 1.2));
  S.demDrift = t > 0.3 && t < 1.4 ? "up" : null;
  const turb = 0.5 + 0.16 * span(t, 1.5, 3.3) - 0.01 * span(t, 3.4, 8);
  const press = lerp(0.55, 0.42, span(t, 1.5, 3.4)) + 0.02 * span(t, 4, 8);
  const heat = 0.5 + 0.08 * span(t, 0, 3.6) - 0.13 * span(t, 3.7, 5.6) + 0.03 * span(t, 6, 8);
  const tank = 0.44 - 0.25 * span(t, 3.7, 5.6) + 0.36 * span(t, 6, 7.8);
  const power = 0.665 - 0.02 * span(t, 3.7, 5.6) - 0.105 * span(t, 6, 7.4);
  S.levels = [heat + wob(0), power + wob(1), press + wob(2), turb + wob(3), tank, 1];
  S.od = S.levels[1] >= GA[1].bandC + S.C.span / 2 - OD;
  const H = (a, b) => t >= a && t < b;
  if (H(1.5, 3.4)) { S.held.push("steam"); S.flow.steam = 1; }
  if (H(3.7, 5.6)) { S.held.push("cool"); S.flow.cool = 1; }
  if (H(6, 7.8)) { S.held.push("refill"); S.flow.refill = 1; }
  if (H(1.1, 1.5)) S.pulse.push("steam");
  if (H(5.2, 6)) S.pulse.push("refill");
  S.drift = [[t < 3.7 || t > 6 ? "up" : "down", t > 3.7 && t < 5.6 ? 2 : 1], [t > 6 && t < 7.4 ? "down" : "up", t > 6 && t < 7.4 ? 2 : 1], [t > 1.5 && t < 3.4 ? "down" : "up", t > 1.5 && t < 3.4 ? 2 : 1], [t > 1.5 && t < 3.4 ? "up" : "down", t > 1.5 && t < 3.4 ? 2 : 1], [t > 6 && t < 7.8 ? "up" : "down", t > 3.7 && t < 7.8 ? 2 : 1]];
  if (t < 1.5) S.idle = { title: "The grid calls for more", sub: "Turbine below demand · hold Steam", warn: t > 1.1 };
  else if (t < 3.6) S.idle = { title: "Steam to the turbine", sub: "It spins up, and pressure falls with it", calm: true };
  else if (t < 5.2) S.idle = { title: "Coolant catches the heat", sub: "and drains the reserve as it runs", calm: true };
  else if (t < 6) S.idle = { title: "Reserve low", sub: "Refill it before Coolant runs dry", warn: true };
  else S.idle = { title: "Refilling costs power", sub: S.od ? "Power still in ×2" : "Power slides out of ×2", calm: true };
  S.out = Math.round(52 + t * 0.9); S.score = Math.round(41 + t * 2.8); S.secs = Math.ceil(38 - t); S.alarmN = 4;
  return S;
}

/* ───────── layout ───────── */
// The world's rows: the pills, the core row, the gauge row and the alarm strip. In option a the core row also holds the
// round-4 machines (the turbine on the left conduit; the reserve and the backup on the right). In option b the gauge row
// holds one tube per system. In option c the world is the signed one.
function layout(w, hh, S) {
  const top = 48, A = 100;
  const coreH = OPT === "a" && S.sys >= 4 ? clamp(Math.round(hh * 0.22), 96, 140) : clamp(Math.round(hh * 0.2), 92, 132);
  const aTop = hh - 10 - A, gTop = top + coreH + 6, gBot = aTop - 10;
  const L = { w, h: hh, top, coreH, A, aTop, gTop, gBot, cy: top + coreH / 2, R: coreH * (OPT === "a" && S.sys >= 4 ? 0.31 : 0.34), M: {} };
  const cx = w / 2, ring = L.R * 1.55;
  L.pipeL = 10; L.pipeR = w - 10;
  if (OPT === "a" && S.sys >= 4) {
    const r = Math.min(coreH * 0.37, (cx - ring - 22) / 2 - 2);
    L.M.turb = { cx: 12 + r * 1.14 + 4, cy: L.cy - 7, r };
    L.pipeL = L.M.turb.cx + r * 1.1;
    if (S.sys >= 5) { const th = coreH * 0.72; L.M.tank = { cx: cx + ring + 26, y0: L.cy - th / 2 - 7, w: 26, h: th }; }
    if (S.sys >= 6) { const gr = Math.min(coreH * 0.3, (w - 12 - (cx + ring + 44)) / 2 - 6); L.M.gen = { cx: w - 12 - gr * 1.16 - 2, cy: L.cy - 7, r: gr }; L.pipeR = L.M.gen.cx - gr * 1.1; }
  }
  // the gauge columns
  const n = OPT === "b" ? S.sys : 3, gap = OPT === "b" && n > 3 ? 5 : 10;
  const colW = (w - 24 - (n - 1) * gap) / n;
  L.cols = Array.from({ length: n }, (_, i) => ({ gi: i, x0: 12 + i * (colW + gap), colW }));
  return L;
}
const MODE = {
  calm: { glow: "#22e4ff", g1: "#eaffff", g2: "#2ad4e8", g3: "#0a4a68", ring: "#22e4ff", amb: "rgb(34 228 255 / 0.16)" },
  hot: { glow: "#ff4a2b", g1: "#fff0c0", g2: "#ff8a2b", g3: "#8a1a14", ring: "#ff6a2b", amb: "rgb(255 74 43 / 0.26)" },
  melt: { glow: "#ff2d3d", g1: "#ffffff", g2: "#fff1b0", g3: "#d02030", ring: "#ff4d5e", amb: "rgb(255 45 61 / 0.4)" },
  win: { glow: "#f6e2ab", g1: "#fffdf0", g2: "#f6e2ab", g3: "#a8843e", ring: "#e2c07a", amb: "rgb(246 226 171 / 0.28)" },
};

function drawCore(root, L, S, u) {
  const M = MODE[S.mode], cx = L.w / 2, cy = L.cy, R = L.R, T = S.t || 0;
  const g = s("g");
  const melt = S.mode === "melt";
  g.append(
    s("defs", {},
      s("radialGradient", { id: `cg${u}` }, s("stop", { offset: 0, "stop-color": M.glow, "stop-opacity": melt ? 0.8 : 0.55 }), s("stop", { offset: 1, "stop-color": M.glow, "stop-opacity": 0 })),
      s("radialGradient", { id: `ci${u}`, cx: "50%", cy: "55%", r: "60%" }, s("stop", { offset: 0, "stop-color": M.g1 }), s("stop", { offset: 0.35, "stop-color": M.g2 }), s("stop", { offset: 1, "stop-color": M.g3 })),
      s("radialGradient", { id: `well${u}`, cx: "50%", cy: "40%", r: "65%" }, s("stop", { offset: 0, "stop-color": "#0c1630" }), s("stop", { offset: 1, "stop-color": "#02040a" })),
      s("linearGradient", { id: `pipe${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#1a2240" }), s("stop", { offset: 0.3, "stop-color": "#7f8cae" }), s("stop", { offset: 0.55, "stop-color": "#2e3858" }), s("stop", { offset: 1, "stop-color": "#0b1022" })),
      s("linearGradient", { id: `rod${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.5, "stop-color": "#3a4668" }), s("stop", { offset: 1, "stop-color": "#0b1226" })),
      s("clipPath", { id: `cw${u}` }, s("circle", { cx, cy, r: R * 1.05 }))),
    s("ellipse", { cx, cy, rx: L.w * 0.5, ry: R * 2.3, fill: `url(#cg${u})`, opacity: 0.8 }),
  );
  // the conduits: steel pipes with flanges, light pulsing along them. In option a they end at the machines, and a pipe
  // carrying something the player is doing (steam to the turbine, coolant from the reserve, a refill) lights in its colour.
  for (const sg of [-1, 1]) {
    const x0 = cx + sg * R * 1.3, x1 = sg < 0 ? L.pipeL : L.pipeR, lo = Math.min(x0, x1), wd = Math.abs(x1 - x0);
    g.append(s("rect", { x: lo, y: cy - 7, width: wd, height: 14, fill: `url(#pipe${u})` }));
    for (const f of [0.28, 0.72]) { const fx = x0 + (x1 - x0) * f; g.append(s("rect", { x: fx - 3, y: cy - 10, width: 6, height: 20, rx: 1.5, fill: `url(#pipe${u})`, stroke: "#05070e", "stroke-width": 0.8 })); }
    let col = M.ring, dir = -sg, sp = 40;
    if (sg < 0 && S.flow.steam && !S.fin) { col = GA[3].col; dir = -1; sp = 90; }
    if (sg > 0 && S.flow.cool && L.M.tank && !S.fin) { col = GA[4].col; dir = -1; sp = 70; }
    if (sg > 0 && S.flow.refill && L.M.tank && !S.fin) { col = GA[4].col; dir = 1; sp = 70; }
    if (sg > 0 && L.M.tank && S.gen === "down" && !S.fin) sp = 18;
    g.append(s("path", { d: `M${x0} ${cy}H${x1}`, stroke: col, "stroke-width": 2.4, "stroke-dasharray": "4 14", "stroke-dashoffset": (dir * T * sp).toFixed(1), "stroke-linecap": "round", opacity: 0.9 }),
      s("path", { d: `M${x0} ${cy}H${x1}`, stroke: col, "stroke-width": 6, "stroke-dasharray": "4 14", "stroke-dashoffset": (dir * T * sp).toFixed(1), "stroke-linecap": "round", opacity: 0.3, filter: "url(#rcSoft)" }));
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
  for (let k = -2; k <= 2; k++) {
    const rx = cx + k * R * 0.34, top = cy - R * 0.72 + Math.abs(k) * R * 0.14, bot = cy + R * 0.9;
    inner.append(s("rect", { x: rx - R * 0.1, y: top, width: R * 0.2, height: bot - top, rx: R * 0.1, fill: `url(#rod${u})`, stroke: "rgb(0 0 0 / 0.5)", "stroke-width": 0.8 }),
      s("rect", { x: rx - R * 0.035, y: top + R * 0.08, width: R * 0.07, height: bot - top - R * 0.1, rx: R * 0.035, fill: M.g1, opacity: 0.9 }));
  }
  inner.append(s("circle", { cx, cy: cy + R * 0.1, r: R * 0.75, fill: M.glow, opacity: melt ? 0.55 : 0.32, filter: "url(#rcSoft)" }));
  inner.append(s("path", { d: `M${cx - R * 0.78} ${cy - R * 0.2}A${R * 0.82} ${R * 0.82} 0 0 1 ${cx + R * 0.2} ${cy - R * 0.8}`, fill: "none", stroke: "#fff", "stroke-width": R * 0.09, "stroke-linecap": "round", opacity: 0.45 }),
    s("ellipse", { cx: cx + R * 0.45, cy: cy + R * 0.55, rx: R * 0.18, ry: R * 0.08, fill: "#fff", opacity: 0.18, transform: `rotate(-35 ${cx + R * 0.45} ${cy + R * 0.55})` }));
  g.append(inner, s("circle", { cx, cy, r: R * 1.06, fill: "none", stroke: M.ring, "stroke-width": 1.4, opacity: 0.85 }));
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

/* ───────── the round-4 machines (option a draws them in the core row, option c inside their keys) ───────── */
// The turbine: a round dial behind glass with its rotor spinning (faster as it speeds up). Its scale runs round 270°;
// the green arc is the window round the grid's demand, the gold notch outside the rim is the demand itself (a gold
// chevron beside it while demand is moving), the white needle is the turbine's speed.
const TA0 = Math.PI * 0.75, TA1 = Math.PI * 2.25, tAng = (v) => TA0 + clamp(v, 0, 1) * (TA1 - TA0);
function drawTurbine(g, cx, cy, r, S, u, o = {}) {
  const v = S.levels[3], [lo, hi] = band(S, 3), inb = gstat(S, 3) === "in", T = S.t || 0, win = S.fin === "win";
  const out = !inb && !S.fin, held = S.held.includes("steam") && !S.fin;
  g.append(s("circle", { cx, cy, r: r * 1.16, fill: "#05070e" }),
    s("circle", { cx, cy, r: r * 1.09, fill: "none", stroke: win ? "#e2c07a" : out ? "#ff5a6e" : `url(#bz${u})`, "stroke-width": r * 0.13 }),
    s("circle", { cx, cy, r: r * 1.02, fill: `url(#well${u})` }));
  if (held) g.append(s("circle", { cx, cy, r: r * 1.0, fill: GA[3].col, opacity: 0.18, filter: "url(#rcSoft)" }));
  // the rotor, seen through the glass
  const rot = s("g", { transform: `rotate(${((T * (80 + v * 520)) % 360).toFixed(1)} ${cx} ${cy})`, opacity: 0.55 });
  for (let i = 0; i < 7; i++) rot.append(s("path", { d: `M${cx} ${cy}C${cx + r * 0.2} ${cy - r * 0.32} ${cx + r * 0.52} ${cy - r * 0.5} ${cx + r * 0.7} ${cy - r * 0.38}C${cx + r * 0.62} ${cy - r * 0.18} ${cx + r * 0.3} ${cy - r * 0.04} ${cx} ${cy}Z`, fill: win ? "#a8843e" : "#3a2f78", stroke: win ? "#f6e2ab" : GA[3].col, "stroke-width": 0.8, transform: `rotate(${(i * 360) / 7} ${cx} ${cy})` }));
  g.append(rot);
  // the scale, the demand window and the ticks
  g.append(s("path", { d: arcPath(cx, cy, r * 0.86, TA0, TA1), fill: "none", stroke: "rgb(255 255 255 / 0.14)", "stroke-width": r * 0.12 }),
    s("path", { d: arcPath(cx, cy, r * 0.86, tAng(lo), tAng(hi)), fill: "none", stroke: win ? "#f6e2ab" : "#2fbf71", "stroke-width": r * 0.16 }));
  for (let i = 0; i <= 10; i++) { const a = tAng(i / 10), r1 = r * (i % 5 ? 0.74 : 0.68); g.append(s("path", { d: `M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a) * r * 0.78} ${cy + Math.sin(a) * r * 0.78}`, stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.2 })); }
  // the grid's demand: a gold notch on the rim pointing in
  const da = tAng(S.dem), nr = r * 1.2;
  g.append(s("path", { d: `M${cx + Math.cos(da) * r * 0.98} ${cy + Math.sin(da) * r * 0.98}L${cx + Math.cos(da - 0.16) * nr * 1.06} ${cy + Math.sin(da - 0.16) * nr * 1.06}L${cx + Math.cos(da + 0.16) * nr * 1.06} ${cy + Math.sin(da + 0.16) * nr * 1.06}Z`, fill: "#f6e2ab", stroke: "#3a2c0a", "stroke-width": 1 }));
  if (S.demDrift && !S.fin) {
    const sg = S.demDrift === "up" ? 1 : -1, a = da + sg * 0.42, cr = nr * 1.02;
    const px = cx + Math.cos(a) * cr, py = cy + Math.sin(a) * cr, ta = a + sg * Math.PI / 2;
    g.append(s("path", { d: `M${px - Math.cos(ta) * 3 + Math.cos(ta + 2.2) * 4} ${py - Math.sin(ta) * 3 + Math.sin(ta + 2.2) * 4}L${px + Math.cos(ta) * 3} ${py + Math.sin(ta) * 3}L${px - Math.cos(ta) * 3 + Math.cos(ta - 2.2) * 4} ${py - Math.sin(ta) * 3 + Math.sin(ta - 2.2) * 4}`, fill: "none", stroke: "#f6e2ab", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  // the needle
  const na = tAng(v);
  g.append(s("path", { d: `M${cx - Math.cos(na) * r * 0.12} ${cy - Math.sin(na) * r * 0.12}L${cx + Math.cos(na) * r * 0.8} ${cy + Math.sin(na) * r * 0.8}`, stroke: "#fff", "stroke-width": 2.6, "stroke-linecap": "round" }),
    s("circle", { cx, cy, r: r * 0.13, fill: "#dfe6f8", stroke: "#1a2038", "stroke-width": 1 }));
  // glass highlight
  g.append(s("path", { d: arcPath(cx, cy, r * 0.94, Math.PI * 1.08, Math.PI * 1.45), fill: "none", stroke: "#fff", "stroke-width": r * 0.06, "stroke-linecap": "round", opacity: 0.35 }));
  if (o.badge !== false) g.append(badge(cx, cy + r * 0.56, Math.max(7, r * 0.19), inb || win));
  if (o.name !== false) g.append(tx(cx, cy + r * 1.16 + 12, "TURBINE", { size: 10, w: 800, ls: 0.5, anchor: "middle", fill: "#b5c6dd" }));
}
// The coolant reserve: a small glass tank. The red zone under the dashed line is "low"; empty, Coolant does nothing.
function drawTank(g, x0, y0, w, hgt, S, u, o = {}) {
  const v = S.levels[4], inb = gstat(S, 4) === "in", win = S.fin === "win", cx = x0 + w / 2, out = !inb && !S.fin;
  const yOf = (l) => y0 + hgt - clamp(l, 0, 1) * hgt, ly = yOf(v), cid = `tk${u}${o.k || 0}`;
  g.append(s("rect", { x: x0 - 5, y: y0 - 7, width: w + 10, height: hgt + 14, rx: 9, fill: "#070a16", stroke: win ? "#e2c07a" : out ? "#ff5a6e" : `url(#rim${u})`, "stroke-width": out ? 2.2 : 1.8 }),
    s("defs", {}, s("clipPath", { id: cid }, s("rect", { x: x0, y: y0, width: w, height: hgt, rx: 6 }))),
    s("rect", { x: x0, y: y0, width: w, height: hgt, rx: 6, fill: "#0a1020" }));
  const inner = s("g", { "clip-path": `url(#${cid})` });
  inner.append(s("rect", { x: x0, y: yOf(LOW), width: w, height: hgt * LOW, fill: "rgb(255 59 92 / 0.28)" }));
  const lc = win ? "#f6e2ab" : inb ? GA[4].col : "#ff6a7a";
  inner.append(s("rect", { x: x0, y: ly, width: w, height: y0 + hgt - ly, fill: lc, opacity: 0.75 }),
    s("rect", { x: x0, y: ly, width: w, height: y0 + hgt - ly, fill: `url(#cyl${u})` }),
    s("ellipse", { cx, cy: ly, rx: w / 2, ry: 2.5, fill: "#fff", opacity: v > 0.01 ? 0.55 : 0 }),
    s("path", { d: `M${x0} ${yOf(LOW)}H${x0 + w}`, stroke: "#ff5a6e", "stroke-width": 2, "stroke-dasharray": "4 3" }),
    s("rect", { x: x0 + 3, y: y0 + 4, width: 3, height: hgt - 8, rx: 1.5, fill: "#fff", opacity: 0.2 }));
  if (S.drift && S.drift[4] && !S.fin) { const [dir, n] = S.drift[4]; for (let k = 0; k < n; k++) { const yy = dir === "up" ? ly - 8 - k * 7 : ly + 8 + k * 7; if (yy > y0 + 4 && yy < y0 + hgt - 3) inner.append(s("path", { d: dir === "up" ? `M${cx - 5} ${yy + 2.5}L${cx} ${yy - 2.5}L${cx + 5} ${yy + 2.5}` : `M${cx - 5} ${yy - 2.5}L${cx} ${yy + 2.5}L${cx + 5} ${yy - 2.5}`, fill: "none", stroke: dir === "up" ? "#fff" : "#06080f", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.85 })); } }
  g.append(inner, s("rect", { x: x0, y: y0, width: w, height: hgt, rx: 6, fill: "none", stroke: "rgb(200 220 255 / 0.3)", "stroke-width": 1 }));
  if (o.badge !== false) g.append(badge(x0 + w + 4, y0 - 4, 7.5, inb || win));
  if (o.name !== false) g.append(tx(cx, y0 + hgt + 7 + 12, "RESERVE", { size: 10, w: 800, ls: 0.5, anchor: "middle", fill: "#b5c6dd" }));
}
// The backup generator: a round housing with a flywheel. Running, the flywheel spins and its lamp is green; down, it
// is dark with a red "!"; cranking (Start held), a sweep runs round the rim and the green arc is the window to let go in.
function drawGen(g, cx, cy, r, S, u, o = {}) {
  const win = S.fin === "win", mode = S.fin ? "run" : S.gen, T = S.t || 0;
  const ring = win ? "#e2c07a" : mode === "run" ? `url(#bz${u})` : "#ff5a6e";
  g.append(s("circle", { cx, cy, r: r * 1.16, fill: "#05070e" }), s("circle", { cx, cy, r: r * 1.08, fill: "none", stroke: ring, "stroke-width": r * 0.13 }), s("circle", { cx, cy, r: r * 1.0, fill: `url(#well${u})` }));
  const fw = s("g", { transform: `rotate(${mode === "run" ? ((T * 300) % 360).toFixed(1) : mode === "crank" ? (S.sweep * 200).toFixed(1) : 18} ${cx} ${cy})`, opacity: mode === "down" ? 0.35 : 0.75 });
  fw.append(s("circle", { cx, cy, r: r * 0.62, fill: "none", stroke: win ? "#f6e2ab" : GA[5].col, "stroke-width": r * 0.1 }));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; fw.append(s("path", { d: `M${cx} ${cy}L${cx + Math.cos(a) * r * 0.6} ${cy + Math.sin(a) * r * 0.6}`, stroke: win ? "#f6e2ab" : GA[5].col, "stroke-width": r * 0.08, "stroke-linecap": "round" })); }
  g.append(fw, s("circle", { cx, cy, r: r * 0.16, fill: "#dfe6f8" }));
  if (mode === "crank") {
    const a0 = -Math.PI / 2, ang = (f) => a0 + f * Math.PI * 2;
    g.append(s("path", { d: arcPath(cx, cy, r * 0.86, ang(GEN_WIN[0]), ang(GEN_WIN[1])), fill: "none", stroke: "#2fbf71", "stroke-width": r * 0.2 }),
      s("path", { d: arcPath(cx, cy, r * 0.86, ang(0), ang(S.sweep)), fill: "none", stroke: "#fff", "stroke-width": r * 0.08, opacity: 0.55 }));
    const a = ang(S.sweep);
    g.append(s("path", { d: `M${cx} ${cy}L${cx + Math.cos(a) * r * 0.96} ${cy + Math.sin(a) * r * 0.96}`, stroke: "#fff", "stroke-width": 2.6, "stroke-linecap": "round" }));
  }
  if (mode === "down") g.append(s("circle", { cx, cy, r: r * 0.34, fill: "#ff5a6e" }), warnTri(cx, cy, r * 0.42, "#06080f"));
  if (o.badge !== false) g.append(badge(cx + r * 0.78, cy + r * 0.78, Math.max(7, r * 0.24), mode === "run"));
  if (o.name !== false) g.append(tx(cx, cy + r * 1.16 + 12, "BACKUP", { size: 10, w: 800, ls: 0.5, anchor: "middle", fill: "#b5c6dd" }));
}

/* ───────── the tubes ───────── */
// One gauge tube in its column. Systems 0-2 are the signed gauges; option b also draws the machines as tubes: the
// turbine's band follows the grid's demand, the reserve's is everything above the low line, the backup's tube shows
// its speed (or, cranking, the sweep with the window as its band).
function drawGauge(root, L, S, col, u) {
  const gi = col.gi, GAc = GA[gi], x0 = col.x0, colW = col.colW, compact = colW < 90;
  const tw = compact ? clamp(Math.round(colW * 0.5), 22, 40) : clamp(Math.round(colW * 0.4), 40, 52);
  const tcx = compact ? x0 + colW / 2 + 5 : x0 + colW - tw / 2 - 14;
  const gy0 = L.gTop + 30, gy1 = L.gBot - 30, H = gy1 - gy0;
  const yOf = (l) => gy1 - clamp(l, 0, 1) * H;
  const lvl = gi === 5 ? (S.fin ? 1 : S.gen === "run" ? 1 : S.gen === "crank" ? S.sweep : 0) : S.levels[gi];
  const [lo, hi] = band(S, gi), st = gstat(S, gi), inb = st === "in" || S.fin === "win";
  const g = s("g");
  const alarmed = S.alarm && !S.alarm.cleared && !S.fin && GI[S.alarm.g] === gi && (S.alarm.enter ?? 1) > 0.5;
  const rr = compact ? 11 : 16;
  g.append(s("rect", { x: tcx - tw / 2 - 7, y: L.gTop, width: tw + 14, height: gy1 - L.gTop + 10, rx: rr, fill: "#070a16", stroke: alarmed ? "#ff5a6e" : `url(#rim${u})`, "stroke-width": alarmed ? 2.4 : 2 }));
  if (alarmed) g.append(s("rect", { x: tcx - tw / 2 - 11, y: L.gTop - 4, width: tw + 22, height: gy1 - L.gTop + 18, rx: rr + 3, fill: "none", stroke: "rgb(255 90 110 / 0.4)", "stroke-width": 2 }));
  if (alarmed) g.append(s("circle", { cx: tcx, cy: L.gTop + 14, r: 11, fill: "#ff5a6e" }), warnTri(tcx, L.gTop + 14, 13, "#06080f"));
  else g.append(gGlyph(gi, tcx, L.gTop + 14, compact ? 15 : 18, GAc.col));
  const cid = `tb${u}${gi}`, liqTop = inb ? GAc.hi : "#ff8a7a", liqMid = inb ? GAc.col : "#ff4d4d";
  const tr = compact ? 8 : 12;
  g.append(
    s("defs", {}, s("clipPath", { id: cid }, s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: tr })),
      s("linearGradient", { id: `lq${u}${gi}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": liqTop }), s("stop", { offset: 0.2, "stop-color": liqMid }), s("stop", { offset: 1, "stop-color": inb ? GAc.col : "#a8222a", "stop-opacity": 0.6 })),
      s("linearGradient", { id: `tg${u}${gi}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#060914" }), s("stop", { offset: 0.5, "stop-color": "#121a34" }), s("stop", { offset: 1, "stop-color": "#060914" }))),
    s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: tr, fill: `url(#tg${u}${gi})` }),
  );
  const inner = s("g", { "clip-path": `url(#${cid})` });
  if (gi === 0) { const my = yOf(0.9); inner.append(s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: my - gy0, fill: "rgb(255 59 92 / 0.3)" }), s("path", { d: `M${tcx - tw / 2} ${my}H${tcx + tw / 2}`, stroke: "#ff5a6e", "stroke-width": 2 })); }
  if (gi === 4) inner.append(s("rect", { x: tcx - tw / 2, y: yOf(LOW), width: tw, height: H * LOW, fill: "rgb(255 59 92 / 0.28)" }));
  inner.append(s("rect", { x: tcx - tw / 2, y: yOf(hi), width: tw, height: yOf(lo) - yOf(hi), fill: "rgb(47 191 113 / 0.26)" }));
  if (gi === 1) { const oy0 = yOf(hi), oy1 = yOf(hi - OD); inner.append(s("rect", { x: tcx - tw / 2, y: oy0, width: tw, height: oy1 - oy0, fill: `url(#odh${u})` })); }
  const ly = yOf(lvl), mr = Math.min(4.5, tw * 0.1);
  inner.append(s("rect", { x: tcx - tw / 2, y: ly, width: tw, height: gy1 - ly, fill: `url(#lq${u}${gi})` }),
    s("rect", { x: tcx - tw / 2, y: ly, width: tw, height: gy1 - ly, fill: `url(#cyl${u})` }),
    s("ellipse", { cx: tcx, cy: ly, rx: tw / 2, ry: mr, fill: liqTop, opacity: 0.95 }),
    s("ellipse", { cx: tcx, cy: ly - mr * 0.15, rx: tw / 2 - 3, ry: mr * 0.6, fill: "#ffffff", opacity: 0.45 }),
    s("path", { d: `M${tcx - tw / 2} ${ly}Q${tcx} ${ly + mr * 2.2} ${tcx + tw / 2} ${ly}`, fill: "none", stroke: "#fff", "stroke-width": 1.4, opacity: 0.7 }));
  const br = rng(70 + gi), T = S.t || 0;
  for (let k = 0; k < (compact ? 4 : 7); k++) {
    const bx0 = tcx - tw / 2 + (compact ? 5 : 6) + br() * (tw - (compact ? 10 : 12)), sp = 18 + br() * 22, ph = br(), yy = gy1 - (((T * sp) / (gy1 - ly + 1) + ph) % 1) * (gy1 - ly);
    if (yy > ly + 5) inner.append(s("circle", { cx: bx0 + Math.sin(T * 3 + k) * 1.5, cy: yy, r: 1 + br() * 1.6, fill: "none", stroke: "#fff", "stroke-width": 0.9, opacity: 0.55 }));
  }
  for (const l of [lo, hi]) if (l < 0.999) inner.append(s("path", { d: `M${tcx - tw / 2} ${yOf(l)}H${tcx + tw / 2}`, stroke: gi === 4 && l === LOW ? "#ff5a6e" : "#59e08f", "stroke-width": 2, "stroke-dasharray": "5 3" }));
  for (let i = 1; i < 10; i++) inner.append(s("path", { d: `M${tcx + tw / 2 - (i % 5 ? (compact ? 5 : 6) : compact ? 9 : 11)} ${gy1 - (H * i) / 10}H${tcx + tw / 2}`, stroke: "rgb(255 255 255 / 0.3)", "stroke-width": 1.2 }));
  if (gi === 1) inner.append(s("text", { x: tcx, y: yOf(hi) - 6, "text-anchor": "middle", "font-size": compact ? 11 : 13, "font-weight": 900, fill: "#fff6d8", stroke: "#3a2c0a", "stroke-width": 3, "paint-order": "stroke" }, "×2"));
  // the turbine's tube (option b): the grid's demand as a gold line through the band
  if (gi === 3) inner.append(s("path", { d: `M${tcx - tw / 2} ${yOf(S.dem)}H${tcx + tw / 2}`, stroke: "#f6e2ab", "stroke-width": 2.4 }));
  if (compact) inner.append(s("rect", { x: tcx - tw / 2 + 3, y: gy0 + 6, width: 3, height: H - 12, rx: 1.5, fill: "#fff", opacity: 0.2 }));
  else inner.append(s("rect", { x: tcx - tw / 2 + 4, y: gy0 + 6, width: 5, height: H - 12, rx: 2.5, fill: "#fff", opacity: 0.2 }),
    s("rect", { x: tcx + tw / 2 - 8, y: gy0 + 10, width: 1.6, height: H - 20, rx: 0.8, fill: "#fff", opacity: 0.18 }));
  const dr = gi === 5 ? null : S.drift && S.drift[gi];
  if (dr && !S.fin) {
    const [dir, n] = dr, cw = compact ? 5 : 7;
    for (let k = 0; k < n; k++) {
      const yy = dir === "up" ? ly - 10 - k * 8 : ly + 10 + k * 8;
      if (yy < gy0 + 6 || yy > gy1 - 4) continue;
      inner.append(s("path", { d: dir === "up" ? `M${tcx - cw} ${yy + 3}L${tcx} ${yy - 3}L${tcx + cw} ${yy + 3}` : `M${tcx - cw} ${yy - 3}L${tcx} ${yy + 3}L${tcx + cw} ${yy - 3}`, fill: "none", stroke: dir === "up" ? "#ffffff" : "#06080f", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.8 }));
    }
  }
  g.append(inner, s("rect", { x: tcx - tw / 2, y: gy0, width: tw, height: H, rx: tr, fill: "none", stroke: "rgb(200 220 255 / 0.28)", "stroke-width": 1.2 }));
  if (gi === 1 && S.od && !S.fin) g.append(s("rect", { x: tcx - tw / 2 - 3, y: yOf(hi) - 3, width: tw + 6, height: yOf(hi - OD) - yOf(hi) + 6, rx: 5, fill: "none", stroke: "#f6e2ab", "stroke-width": 2, opacity: 0.9 }));
  for (const cy of [gy0 - 3, gy1 + 3]) g.append(s("rect", { x: tcx - tw / 2 - 4, y: cy - 4, width: tw + 8, height: 8, rx: 3, fill: `url(#cap${u})`, stroke: "#03050a", "stroke-width": 0.8 }));
  const bx = tcx + tw / 2 + (compact ? 7 : 12);
  if (hi < 0.999) g.append(s("path", { d: `M${bx - 4} ${yOf(hi)}H${bx}V${yOf(lo)}H${bx - 4}`, fill: "none", stroke: "#59e08f", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  // the needle with a tick or a cross; in a narrow column (option b) the tag keeps its badge and drops the number
  const ny = clamp(yOf(lvl), gy0 + 12, gy1 - 12), nx = tcx - tw / 2 - 7, edge = inb ? "#59e08f" : "#ff5a6e";
  if (compact) g.append(s("path", { d: `M${nx + 4} ${ny}L${nx - 3} ${ny - 5}V${ny + 5}Z`, fill: "#fff" }), badge(nx - 11, ny, 8, inb));
  else g.append(
    s("path", { d: `M${nx + 4} ${ny}L${nx - 6} ${ny - 6}V${ny + 6}Z`, fill: "#fff" }),
    s("rect", { x: nx - 6 - 44, y: ny - 13, width: 44, height: 26, rx: 9, fill: "#0b1226", stroke: edge, "stroke-width": 1.8 }),
    s("circle", { cx: nx - 6 - 44 + 11, cy: ny, r: 7.5, fill: inb ? "#16c35b" : "#ff5a6e" }),
    inb ? tick(nx - 6 - 44 + 11, ny, 9, "#fff", 2.2) : cross(nx - 6 - 44 + 11, ny, 9, "#fff", 2.2),
    tx(nx - 6 - 44 + 31, ny + 4.5, String(Math.round(clamp(lvl, 0, 1) * 100)), { size: 13, w: 800, anchor: "middle" }),
  );
  const nmSize = compact ? clamp(Math.floor((colW + 4) / (GAc.name.length * 0.66)), 10, 11) : GAc.name.length > 6 ? 11 : 12;
  g.append(tx(compact ? x0 + colW / 2 : tcx, gy1 + 22, GAc.name, { size: nmSize, w: 800, ls: compact ? 0 : 0.6, anchor: "middle", fill: "#b5c6dd" }));
  root.append(g);
}

function drawStrip(root, L, S, u) {
  const x = 12, w = L.w - 24, y0 = L.aTop, A = L.A;
  const g = s("g");
  if (S.idle) {
    const warn = S.idle.warn && !S.fin;
    g.append(
      s("rect", { x, y: y0, width: w, height: A, rx: 14, fill: warn ? "rgb(40 12 28 / 0.88)" : "rgb(10 15 32 / 0.8)", stroke: warn ? "#ff7ac8" : S.idle.calm ? "rgb(47 191 113 / 0.5)" : "#26376b", "stroke-width": 1.5, "stroke-dasharray": warn ? null : "5 4" }),
      tx(L.w / 2, y0 + 40, S.idle.title, { size: 17, w: 800, anchor: "middle", fill: warn ? "#ffd6ee" : S.idle.calm ? "#9cf5c4" : "#f6e2ab" }),
      tx(L.w / 2, y0 + 64, S.idle.sub, { size: 13, w: 600, anchor: "middle", fill: "#b5c6dd" }),
    );
    root.append(g); return;
  }
  const a = S.alarm, n = a.steps.length, ok = a.cleared, bad = a.failed;
  const enter = a.enter ?? 1, dy = (1 - enter) * 26;
  const gg = s("g", { transform: `translate(0 ${dy.toFixed(1)})`, opacity: (0.2 + 0.8 * enter).toFixed(2) });
  if (a.queued) gg.append(s("rect", { x: x + 14, y: y0 - 7, width: w - 28, height: 20, rx: 10, fill: "rgb(40 14 24 / 0.9)", stroke: "rgb(255 90 110 / 0.55)", "stroke-width": 1.5 }), s("circle", { cx: x + w - 30, cy: y0 - 1, r: 3, fill: "#ff5a6e" }));
  const ec = ok ? "#2fbf71" : "#ff5a6e";
  gg.append(
    s("rect", { x, y: y0, width: w, height: A, rx: 14, fill: ok ? "rgb(8 26 18 / 0.92)" : "rgb(18 8 14 / 0.9)", stroke: ec, "stroke-width": 2 }),
    s("rect", { x: x - 3, y: y0 - 3, width: w + 6, height: A + 6, rx: 17, fill: "none", stroke: ok ? "rgb(47 191 113 / 0.35)" : "rgb(255 90 110 / 0.4)", "stroke-width": 2 }),
  );
  const gi = GI[a.g];
  if (ok) gg.append(s("circle", { cx: x + 20, cy: y0 + 17, r: 10, fill: "#16c35b" }), tick(x + 20, y0 + 17, 11, "#fff"));
  else gg.append(s("circle", { cx: x + 20, cy: y0 + 17, r: 10, fill: "#ff5a6e" }), warnTri(x + 20, y0 + 17, 12, "#06080f"));
  gg.append(gGlyph(gi, x + 40, y0 + 17, 15, GA[gi].col));
  const title = ok ? "Cleared" : bad ? "Missed" : TITLES[a.g];
  gg.append(tx(x + 54, y0 + 22, title, { size: 15, w: 800, fill: ok ? "#9cf5c4" : "#ffd0d6" }));
  const secs = ok ? `${S.alarmN}/${S.C.N}` : bad ? "0.0 s" : (a.tf * 6.5).toFixed(1) + " s";
  gg.append(tx(x + w - 12, y0 + 22, secs, { size: 15, w: 800, anchor: "end", fill: ok ? "#9cf5c4" : a.tf < 0.35 ? "#ff8a96" : "#f6e2ab" }));
  const by = y0 + 31, bw = w - 24;
  gg.append(s("rect", { x: x + 12, y: by, width: bw, height: 5, rx: 2.5, fill: "#2a1a24" }), s("rect", { x: x + 12, y: by, width: Math.max(0, bw * a.tf), height: 5, rx: 2.5, fill: ok ? "#59e08f" : a.tf > 0.55 ? "#f2d04b" : a.tf > 0.25 ? "#f28c38" : "#e5484d" }));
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
  }
  if (S.finger != null && !ok) {
    const i = S.finger, xx = x + 12 + i * (sw + gap) + sw - 5, yy = sy + 5;
    gg.append(s("circle", { cx: xx, cy: yy, r: 11, fill: "rgb(255 255 255 / 0.2)", stroke: "rgb(255 255 255 / 0.85)", "stroke-width": 2 }));
  }
  g.append(gg);
  root.append(g);
}

/* ───────── the keys ───────── */
// Backlit glass keys in a machined steel bezel (signed in round 3). Unheld, the glass is dark with its colour at the
// edges; held, it lights fully, sinks 3 px and throws light. A chip on the key says when it is weakened: "½" (the
// backup is down, so this pump runs at half speed) or "Empty" (Coolant with a dry reserve).
const PAD_COL = { rods: ["#f6e2ab", "#c9a050", "#3a2c0a"], cool: ["#b8f6ff", "#22c8e8", "#06303a"], vent: ["#dbe6ff", "#8aa4e8", "#1a2450"], steam: ["#e2d6ff", "#a98bff", "#241a4a"], refill: ["#c4fff0", "#3ee8c0", "#06342a"], start: ["#ffd6ee", "#ff7ac8", "#3a0f2a"] };
function padIcon(key, x, y, sc, col) {
  const ig = s("g", { transform: `translate(${x} ${y}) scale(${sc})`, fill: "none", stroke: col, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" });
  if (key === "rods") ig.append(s("path", { d: "M-9 10V-4M0 10V-9M9 10V-4" }), s("path", { d: "M-9 -8V-6M0 -13V-11M9 -8V-6", "stroke-width": 3.5 }));
  else if (key === "cool") ig.append(s("path", { d: "M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5" }), s("path", { d: "M-3 -9L0 -6L3 -9M-3 9L0 6L3 9" }));
  else if (key === "vent") ig.append(s("path", { d: "M-9 8C-5 2 -5 2 -9 -4M0 8C4 2 4 2 0 -4M9 8C13 2 13 2 9 -4", transform: "translate(-1 0)" }), s("path", { d: "M-6 -9L-1 -12L4 -9" }));
  else if (key === "steam") ig.append(s("path", { d: "M-10 6C-7 2 -7 -1 -10 -5M-4 6C-1 2 -1 -1 -4 -5" }), s("circle", { cx: 6, cy: 1, r: 5.5 }), s("path", { d: "M6 1L6 -4.5M6 1L10.8 3.8M6 1L1.2 3.8", "stroke-width": 2 }));
  else if (key === "refill") ig.append(s("path", { d: "M-3 -11C1 -5 4 -2 4 2A7 7 0 0 1 -10 2C-10 -2 -7 -5 -3 -11Z" }), s("path", { d: "M8 8V-6M4 -2L8 -6L12 -2" }));
  else ig.append(s("path", { d: "M-5.5 -7A9 9 0 1 0 5.5 -7" }), s("path", { d: "M0 -11V-1" }));
  return ig;
}
// one key in its bezel; the inside adapts to the key's shape: full (round-3 size), short (a top-rank key), narrow
// (option b's one-per-tube keys) or an instrument key (option c: the machine's own dial at the key's left)
function drawKey(g, x, y, pw, ph, P, S, u, kind) {
  const held = S.held.includes(P.key) && !S.fin, pulse = S.pulse.includes(P.key) && !S.fin, [c1, c2] = PAD_COL[P.key];
  const chip = S.fin && S.chips[P.key] !== "Empty" ? null : S.chips[P.key], dead = chip === "Empty";
  const fy = y + 10 + (held ? 3 : 0), fh = ph - 16 - (held ? 3 : 0);
  if (held) g.append(s("rect", { x: x + 2, y: y + 6, width: pw - 4, height: ph - 8, rx: 18, fill: c2, opacity: 0.55, filter: `url(#pg${u})` }));
  if (pulse) g.append(s("rect", { x: x + 0.5, y: y + 1.5, width: pw - 1, height: ph - 2, rx: 19, fill: "none", stroke: P.key === "start" ? "#ff7ac8" : "#22e4ff", "stroke-width": 3, opacity: 0.95 }));
  g.append(
    s("rect", { x: x + 3, y: y + 5, width: pw - 6, height: ph - 6, rx: 17, fill: `url(#pbz${u})` }),
    s("rect", { x: x + 6, y: y + 8, width: pw - 12, height: ph - 12, rx: 14, fill: "#03050a" }),
    s("rect", { x: x + 7, y: fy, width: pw - 14, height: fh, rx: 13, fill: held ? `url(#on${P.key}${u})` : `url(#off${P.key}${u})`, stroke: held ? "#ffffff" : c2, "stroke-width": held ? 1.6 : 1.2, "stroke-opacity": held ? 0.9 : 0.55, opacity: dead ? 0.45 : 1 }),
    s("rect", { x: x + 11, y: fy + 3, width: pw - 22, height: fh * 0.38, rx: 10, fill: "#fff", opacity: held ? 0.3 : 0.07 }),
    s("circle", { cx: x + pw - 18, cy: fy + 9, r: 3, fill: held ? "#ffffff" : "#1a2038", stroke: held ? c1 : "#3a4568", "stroke-width": 1 }),
  );
  if (held) g.append(s("circle", { cx: x + pw - 18, cy: fy + 9, r: 6, fill: c1, opacity: 0.6, filter: `url(#pg${u})` }));
  const ink = held ? "#06080f" : dead ? "#8f9bbf" : "#eef2ff", icol = held ? "#06080f" : dead ? "#8f9bbf" : c1;
  const fx = padFx(P, S);
  const fxRow = (cx0, ey, each, sc) => { const ex0 = cx0 - (fx.length * each - 8 * sc) / 2; fx.forEach(([dir, gi, small], k) => { const ex = ex0 + k * each, q = (small ? 0.8 : 1) * sc, c = held ? "#06080f" : GA[gi].col; g.append(tri(ex + 7 * sc, ey, dir, 6 * q, 10 * q, held ? "#06080f" : dir === "up" ? "#9cf5c4" : "#ffb98a", small ? 0.8 : 1), gGlyph(gi, ex + 22 * sc, ey, 16 * q, c)); }); };
  const ic = x + pw / 2;
  if (kind === "narrow") {
    g.append(padIcon(P.key, ic, fy + fh * 0.27, 0.72, icol), tx(ic, fy + fh * 0.62, P.name, { size: P.name.length > 6 ? 10 : 11, w: 800, anchor: "middle", fill: ink }));
    const [dir, gi] = fx[0];
    g.append(tri(ic - 7, fy + fh * 0.84, dir, 5, 8, held ? "#06080f" : dir === "up" ? "#9cf5c4" : "#ffb98a"), gGlyph(gi, ic + 7, fy + fh * 0.84, 13, held ? "#06080f" : GA[gi].col));
  } else if (kind === "inst") {
    // option c: the machine itself sits in the key's left, the name and what it moves on the right
    const side = fh - 6, mx = x + 10, my = fy + 3;
    const ig = s("g", { opacity: dead ? 0.5 : 1 });
    if (P.key === "steam") drawTurbine(ig, mx + side / 2, my + side / 2, side * 0.4, S, u, { name: false, badge: false });
    else if (P.key === "refill") drawTank(ig, mx + side / 2 - 10, my + 7, 20, side - 14, S, u, { name: false, badge: false, k: 9 });
    else drawGen(ig, mx + side / 2, my + side / 2, side * 0.38, S, u, { name: false, badge: false });
    g.append(ig);
    const rx0 = mx + side + 4, rw = x + pw - 10 - rx0, rc = rx0 + rw / 2;
    g.append(tx(rc, fy + fh * 0.4, P.name, { size: rw < 50 ? 11 : 14, w: 800, anchor: "middle", fill: ink }));
    const [dir, gi] = fx[0];
    g.append(tri(rc - 8, fy + fh * 0.72, dir, 5, 8, held ? "#06080f" : dir === "up" ? "#9cf5c4" : "#ffb98a"), gGlyph(gi, rc + 7, fy + fh * 0.72, 13, held ? "#06080f" : GA[gi].col));
    const inb = gstat(S, { steam: 3, refill: 4, start: 5 }[P.key]) === "in" || S.fin === "win";
    g.append(badge(rx0 + 2, fy + 8, 6.5, inb));
  } else {
    const short = kind === "short", big = pw > 92;
    const nmS = short ? (big ? 14 : 13) : 16, iy = short ? fy + fh * 0.36 : fy + 6 + (fh - 10) * 0.3, isc = short ? 0.72 : 0.85;
    const nameW = P.name.length * nmS * 0.5375, ix = ic - (nameW + 30 * isc / 0.85) / 2 + 11 * isc / 0.85;
    g.append(padIcon(P.key, ix, iy, isc, icol), tx(ix + 15 * isc / 0.85 + 2, iy + nmS * 0.375, P.name, { size: nmS, w: 800, fill: ink }));
    const each = fx.length > 2 ? 31 : 38;
    fxRow(ic, short ? fy + fh * 0.76 : fy + 6 + (fh - 10) * 0.76, short ? each * 0.82 : each, short ? 0.82 : 1);
  }
  if (chip) {
    const cw = chip.length > 1 ? 44 : 22;
    g.append(s("rect", { x: x + 9, y: y + 1, width: cw, height: 18, rx: 9, fill: dead ? "#ff5a6e" : "#ff7ac8", stroke: "#05070e", "stroke-width": 1.2 }),
      tx(x + 9 + cw / 2, y + 14, chip, { size: chip.length > 1 ? 11 : 13, w: 900, anchor: "middle", fill: "#06080f" }));
  }
}
// the band of keys for each option, with its height (px) at this screen
function padPlan(S, bw, bh) {
  const keys = PADS.filter((P) => P.from <= S.sys);
  const W = bw - 24, gap = 8;
  const row = (list, y, hgt, kind, cols) => list.map((P, i) => {
    const n = cols || list.length, pw = (W - (n - 1) * gap) / n, ci = cols ? PADS.indexOf(P) - 3 : i;
    return { P, x: ci * (pw + gap), y, w: pw, h: hgt, kind };
  });
  const base = keys.slice(0, 3), extra = keys.slice(3);
  if (OPT === "b" || !extra.length) return row(keys, 0, bh - 10, keys.length > 4 ? "narrow" : keys.length > 3 ? "full4" : "full");
  const tall = innerHeight > 760;
  const topH = OPT === "c" ? (tall ? 84 : 72) : tall ? 66 : 58, botH = bh - 10 - topH - 6;
  return [...row(extra, 0, topH, OPT === "c" ? "inst" : "short", OPT === "a" ? 3 : 0), ...row(base, topH + 6, botH, "full")];
}
function bandHeight(S) {
  const base = clamp(Math.round(innerHeight * 0.15), 100, 122);
  if (S.sys < 4 || OPT === "b") return base;
  const tall = innerHeight > 760;
  return (OPT === "c" ? (tall ? 84 : 72) : tall ? 66 : 58) + 6 + (tall ? 98 : 80) + 10;
}
function drawPads(band, bw, bh, S) {
  const u = ++RU, W = bw - 24, Hh = bh - 10;
  const svg = svgEl(W, Hh, "");
  const defs = s("defs", {},
    s("linearGradient", { id: `pbz${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#aab6d6" }), s("stop", { offset: 0.45, "stop-color": "#3a4568" }), s("stop", { offset: 1, "stop-color": "#151b30" })),
    s("filter", { id: `pg${u}`, x: "-30%", y: "-30%", width: "160%", height: "160%" }, s("feGaussianBlur", { stdDeviation: 5 })),
    // what the instrument keys (option c) need from the world's defs
    s("linearGradient", { id: `bz${u}`, x1: 0, y1: 0, x2: 0.3, y2: 1 }, s("stop", { offset: 0, "stop-color": "#c9d4ee" }), s("stop", { offset: 0.35, "stop-color": "#5a6788" }), s("stop", { offset: 0.7, "stop-color": "#252e48" }), s("stop", { offset: 1, "stop-color": "#8a96b8" })),
    s("radialGradient", { id: `well${u}`, cx: "50%", cy: "40%", r: "65%" }, s("stop", { offset: 0, "stop-color": "#0c1630" }), s("stop", { offset: 1, "stop-color": "#02040a" })),
    s("linearGradient", { id: `rim${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#8a98c0" }), s("stop", { offset: 0.5, "stop-color": "#2a3558" }), s("stop", { offset: 1, "stop-color": "#4a5680" })),
    s("linearGradient", { id: `cyl${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0.45 }), s("stop", { offset: 0.32, "stop-color": "#fff", "stop-opacity": 0.18 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.5 })),
    s("filter", { id: "rcSoft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 3 })));
  for (const P of PADS) {
    const [c1, c2, c3] = PAD_COL[P.key];
    defs.append(
      s("radialGradient", { id: `on${P.key}${u}`, cx: "50%", cy: "30%", r: "85%" }, s("stop", { offset: 0, "stop-color": c1 }), s("stop", { offset: 1, "stop-color": c2 })),
      s("radialGradient", { id: `off${P.key}${u}`, cx: "50%", cy: "120%", r: "110%" }, s("stop", { offset: 0, "stop-color": c3 }), s("stop", { offset: 1, "stop-color": "#060914" })));
  }
  svg.append(defs);
  const g = s("g", { opacity: S.fin ? 0.5 : 1 });
  const plan = padPlan(S, bw, bh);
  for (const k of plan) drawKey(g, k.x, k.y, k.w, k.h, k.P, S, u, k.kind === "full4" ? "full" : k.kind);
  svg.append(g);
  band.append(svg);
  band.dataset.keys = JSON.stringify(plan.map((k) => [k.P.key, Math.round(k.w - 6), Math.round(k.h - 6)]));
  if (S.idle && S.state === "start") {
    const bot = plan.filter((k) => ["rods", "vent"].includes(k.P.key));
    const th = (x, y, flip) => {
      const v = svgEl(64, 80, "");
      v.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:none;z-index:3`;
      v.append(s("path", { d: flip ? "M46 80C54 60 56 40 48 24C42 10 20 10 14 24C8 40 10 60 16 80Z" : "M18 80C10 60 8 40 16 24C22 10 44 10 50 24C56 40 54 60 48 80Z", fill: "rgb(255 255 255 / 0.15)", stroke: "rgb(255 255 255 / 0.75)", "stroke-width": 2, "stroke-dasharray": "5 4" }),
        s("circle", { cx: 32, cy: 34, r: 22, fill: "none", stroke: "#22e4ff", "stroke-width": 2, opacity: 0.8 }));
      band.append(v);
    };
    th(12 + bot[0].x + bot[0].w / 2 - 32, bh - 84, false);
    th(12 + bot[1].x + bot[1].w / 2 - 32, bh - 84, true);
  }
}

function drawWorld(w, hh, S) {
  const u = ++RU, L = layout(w, hh, S), M = MODE[S.mode], root = svgEl(w, hh, "art");
  root.append(
    s("defs", {}, s("filter", { id: "rcBlur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 7 })),
      s("filter", { id: "rcTint" }, s("feColorMatrix", { type: "matrix", values: "0.8 0.5 0.1 0 0.04  0.1 0.2 0.05 0 0  0.08 0.1 0.08 0 0.02  0 0 0 1 0" })),
      s("linearGradient", { id: `bgv${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#0b1226" }), s("stop", { offset: 0.55, "stop-color": "#070b17" }), s("stop", { offset: 1, "stop-color": "#04060c" })),
      s("filter", { id: "rcSoft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 3 })),
      s("pattern", { id: `br${u}`, width: 240, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 1.5H90M120 1.5H240M30 4.5H200", stroke: "rgb(190 210 255 / 0.035)", "stroke-width": 1 })),
      s("linearGradient", { id: `rim${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#8a98c0" }), s("stop", { offset: 0.5, "stop-color": "#2a3558" }), s("stop", { offset: 1, "stop-color": "#4a5680" })),
      s("linearGradient", { id: `bz${u}`, x1: 0, y1: 0, x2: 0.3, y2: 1 }, s("stop", { offset: 0, "stop-color": "#c9d4ee" }), s("stop", { offset: 0.35, "stop-color": "#5a6788" }), s("stop", { offset: 0.7, "stop-color": "#252e48" }), s("stop", { offset: 1, "stop-color": "#8a96b8" })),
      s("linearGradient", { id: `cap${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#2a3252" }), s("stop", { offset: 0.35, "stop-color": "#c9d4ee" }), s("stop", { offset: 0.6, "stop-color": "#5a6788" }), s("stop", { offset: 1, "stop-color": "#1a2038" })),
      s("linearGradient", { id: `cyl${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0.45 }), s("stop", { offset: 0.32, "stop-color": "#fff", "stop-opacity": 0.18 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.04 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.5 })),
      s("pattern", { id: `odh${u}`, width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("rect", { width: 7, height: 7, fill: "rgb(226 192 122 / 0.3)" }), s("path", { d: "M0 0V7", stroke: "rgb(246 226 171 / 0.55)", "stroke-width": 2.4 })),
    ),
    s("rect", { width: w, height: hh, fill: `url(#bgv${u})` }),
    s("rect", { width: w, height: hh, fill: `url(#br${u})` }),
    s("ellipse", { cx: w / 2, cy: L.cy, rx: w * 0.6, ry: L.coreH * 0.9, fill: M.amb, filter: "url(#rcBlur)" }),
  );
  const seam = L.top + L.coreH + 1;
  root.append(s("path", { d: `M0 ${seam}H${w}`, stroke: "#02030a", "stroke-width": 2 }), s("path", { d: `M0 ${seam + 1.5}H${w}`, stroke: "rgb(190 210 255 / 0.1)", "stroke-width": 1 }));
  for (const [x, y] of [[8, L.top - 6], [w - 8, L.top - 6], [8, seam - 8], [w - 8, seam - 8], [8, seam + 10], [w - 8, seam + 10], [8, hh - 8], [w - 8, hh - 8]]) {
    if (y < 44) continue;
    root.append(s("circle", { cx: x, cy: y, r: 2.6, fill: "#3a4568", stroke: "#05070e", "stroke-width": 0.8 }), s("circle", { cx: x - 0.7, cy: y - 0.7, r: 0.9, fill: "#c9d4ee", opacity: 0.7 }));
  }
  drawCore(root, L, S, u);
  const mg = s("g", S.fin === "loss" ? { filter: "url(#rcTint)" } : {});
  if (L.M.turb) drawTurbine(mg, L.M.turb.cx, L.M.turb.cy, L.M.turb.r, S, u);
  if (L.M.tank) drawTank(mg, L.M.tank.cx - L.M.tank.w / 2, L.M.tank.y0, L.M.tank.w, L.M.tank.h, S, u);
  if (L.M.gen) drawGen(mg, L.M.gen.cx, L.M.gen.cy, L.M.gen.r, S, u);
  root.append(mg);
  const gg = s("g", S.fin === "loss" ? { filter: "url(#rcTint)" } : {});
  root.append(gg);
  for (const col of L.cols) drawGauge(gg, L, S, col, u);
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

/* ───────── the reveal (Hard): the whole run as five traces ───────── */
const ALARM_T = [6, 14, 22, 30, 38, 46, 54];
const DEM = (x) => 0.5 + (x > 12 ? 0.14 : 0) - (x > 27 ? 0.2 : 0) + (x > 41 ? 0.16 : 0) - 0.02 * Math.sin(x * 0.4);
function traceAt(gi, x) {
  if (gi < 3) {
    const c = GA[gi].bandC;
    let v = c + 0.04 * Math.sin(x * 0.7 + gi * 1.7) + 0.025 * Math.sin(x * 1.9 + gi);
    if (gi === 2) v += 0.2 * Math.exp(-Math.pow((x - 17.5) / 1.6, 2)) - 0.05 * Math.exp(-Math.pow((x - 13.5) / 1.2, 2));
    if (gi === 0) v += 0.26 * Math.exp(-Math.pow((x - 40) / 2.2, 2));
    if (gi === 1) v -= 0.12 * Math.exp(-Math.pow((x - 41) / 2, 2)) + 0.07 * Math.exp(-Math.pow((x - 33) / 1.6, 2));
    if (gi === 1) v += 0.045 * Math.exp(-Math.pow((x - 25) / 3.2, 2)) + 0.045 * Math.exp(-Math.pow((x - 50) / 2.6, 2));
    return v;
  }
  if (gi === 3) { const lagged = (a) => DEM(a); return 0.6 * lagged(x - 1.6) + 0.4 * lagged(x - 0.4) + 0.012 * Math.sin(x * 1.3); }
  // the reserve: drains while Coolant runs, two refills (marked)
  let v = 0.72 - 0.012 * x;
  if (x > 32) v += 0.3 * span(x, 32, 35);
  if (x > 50) v += 0.16 * span(x, 50, 52);
  v -= 0.1 * span(x, 38, 42);
  return v;
}
const REFILLS = [[32, 35], [50, 52]];
function revealBoard(w, hh) {
  const u = ++RU, root = svgEl(w, hh, "art"), C = RC.hard, S0 = { C, dem: 0.5, gen: "run" };
  const padL = 34, padR = 12, top = 34, bot = 24, lanes = 5, gap = 9, laneH = (hh - top - bot - gap * (lanes - 1)) / lanes;
  const xOf = (sec) => padL + (sec / 60) * (w - padL - padR);
  root.append(s("rect", { width: w, height: hh, fill: "#070b17" }), s("rect", { width: w, height: hh, fill: "rgb(226 192 122 / 0.04)" }));
  ALARM_T.forEach((sec) => {
    const x = xOf(sec);
    root.append(s("path", { d: `M${x} ${top - 4}V${hh - bot}`, stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1, "stroke-dasharray": "3 4" }),
      s("circle", { cx: x, cy: 16, r: 9, fill: "#16c35b" }), tick(x, 16, 10, "#fff"));
  });
  const order = [0, 1, 2, 3, 4];
  order.forEach((gi, li) => {
    const y0 = top + li * (laneH + gap), y1 = y0 + laneH, yOf = (v) => y1 - clamp((v - 0.05) / 0.9, 0, 1) * laneH;
    root.append(s("rect", { x: padL, y: y0, width: w - padL - padR, height: laneH, rx: 8, fill: "#0b1226", stroke: "#26376b", "stroke-width": 1 }), gGlyph(gi, padL / 2, (y0 + y1) / 2, 17, GA[gi].col));
    const bandAt = (sec) => (gi === 3 ? [DEM(sec) - C.dw / 2, DEM(sec) + C.dw / 2] : band(S0, gi));
    // the band (the turbine's follows the grid's demand)
    let bp = "", bq = "";
    for (let k = 0; k <= 120; k++) { const sec = k / 2, [lo, hi] = bandAt(sec); bp += (k ? "L" : "M") + xOf(sec).toFixed(1) + " " + yOf(hi).toFixed(1); bq = "L" + xOf(sec).toFixed(1) + " " + yOf(lo).toFixed(1) + bq; }
    root.append(s("path", { d: bp + bq + "Z", fill: "rgb(47 191 113 / 0.2)" }));
    if (gi === 1) { const [, hi] = band(S0, 1); root.append(s("rect", { x: padL, y: yOf(hi), width: w - padL - padR, height: yOf(hi - OD) - yOf(hi), fill: "rgb(226 192 122 / 0.28)" })); }
    if (gi === 3) { let d = ""; for (let k = 0; k <= 120; k++) { const sec = k / 2; d += (k ? "L" : "M") + xOf(sec).toFixed(1) + " " + yOf(DEM(sec)).toFixed(1); } root.append(s("path", { d, fill: "none", stroke: "#f6e2ab", "stroke-width": 1.4, "stroke-dasharray": "4 3" })); }
    if (gi === 4) root.append(s("path", { d: `M${padL} ${yOf(LOW)}H${w - padR}`, stroke: "#ff5a6e", "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
    if (gi === 4) for (const [a, b] of REFILLS) root.append(s("rect", { x: xOf(a), y: y0 + 1, width: xOf(b) - xOf(a), height: laneH - 2, fill: "rgb(62 232 192 / 0.16)" }));
    let d = "";
    for (let k = 0; k <= 180; k++) { const sec = k / 3; d += (k ? "L" : "M") + xOf(sec).toFixed(1) + " " + yOf(traceAt(gi, sec)).toFixed(1); }
    root.append(s("path", { d, fill: "none", stroke: GA[gi].col, "stroke-width": 2.2, "stroke-linejoin": "round" }));
    // time out of band, in red
    let seg = "";
    for (let k = 0; k <= 180; k++) { const sec = k / 3, v = traceAt(gi, sec), [lo, hi] = bandAt(sec), out = v > hi || v < lo; const p = xOf(sec).toFixed(1) + " " + yOf(v).toFixed(1); seg += out ? (seg.endsWith("|") || !seg ? "M" : "L") + p : "|"; }
    root.append(s("path", { d: seg.replace(/\|+/g, " ").trim(), fill: "none", stroke: "#ff5a6e", "stroke-width": 3, "stroke-linejoin": "round" }));
  });
  const mark = (sec, li, label) => {
    const y0 = top + li * (laneH + gap), x = xOf(sec);
    root.append(s("text", { x, y: y0 + 13, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffd0d6", stroke: "#0b1226", "stroke-width": 3, "paint-order": "stroke" }, label));
  };
  mark(17.5, 2, "Spike, 1.4 s out");
  mark(40, 0, "Heat ran, 2.1 s out");
  mark(25, 1, "Overdrive ×2");
  mark(13, 3, "Grid call, caught in 1.8 s");
  mark(33.5, 4, "Refill");
  for (const [sec, lab] of [[0, "0 s"], [30, "30 s"], [60, "60 s"]]) root.append(s("text", { x: clamp(xOf(sec), padL + 12, w - padR - 14), y: hh - 7, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#8f9bbf" }, lab));
  return root;
}

page({
  kind: "arcade",
  grp: "joulz",
  motif: RX_MOTIF,
  render(state, t) {
    if (state === "clip") t = clamp(t > 8 ? 8 : t, 0, 8);
    if (state === "reveal") {
      return { name: "The Reactor", reveal: { score: 181, title: "Held", sub: "No meltdown", mode: "Practice · Hard", left: "In band 84% · ×2 for 9 s", right: "Alarms 7/7", board: (w, hh) => revealBoard(w, hh) } };
    }
    const S = buildScene(state, t), C = S.C;
    return {
      name: "The Reactor",
      score: S.score,
      timer: S.secs / 60,
      secs: S.secs,
      pills: [[C.nm, null, "", "lvl"], ["Alarm", `${S.alarmN}/${C.N}`, S.alarm && !S.alarm.cleared && !S.fin ? "bad" : ""], "sp", ["Output", S.od && !S.fin ? `${S.out}% ×2` : `${S.out}%`, "gold", S.od && !S.fin ? "gold" : ""]],
      band: bandHeight(S),
      world: (w, hh) => drawWorld(w, hh, S),
      controls: (band, bw, bh) => drawPads(band, bw, bh, S),
      overlay(field) {
        const lvl = field.querySelector(".pills .lvl");
        if (lvl) lvl.style.cssText = "color:#eef2ff;font-weight:800;border-color:rgb(226 192 122 / 0.6)";
      },
      run: S.fin === "win"
        ? { win: true, title: "Reactor held", sub: "All six systems stable, no meltdown", score: "188", y: 0.47 }
        : S.fin === "loss"
        ? { win: false, title: "Meltdown", sub: "Reserve ran dry, heat hit the top at 0:31", score: "62", y: 0.47 }
        : null,
      finish: S.fin,
    };
  },
});
