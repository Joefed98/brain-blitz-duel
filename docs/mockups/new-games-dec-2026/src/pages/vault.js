// title: The Vault (mockup)
// captions: {"start":"Vault 1: a dial lock, nothing carried, nothing banked.","play-a":"Dial: the needle sweeps; tap Stop inside the lit notch.","play-b":"Echo: three of five lamps tapped back in the flashed order.","win":"All five vaults banked: the door swings open, the board lights.","loss":"Clock out: the carried loot is lost, the banked stays.","easy":"Easy: 4 vaults, a wide notch, a slow needle, a 6 s alarm.","normal":"Normal: bank 4 s, or open vault 5 with 44 at risk.","hard":"Hard: 6 vaults, all three locks, 8 s alarm. Tumblers shown.","expert":"Expert: 7 vaults; two locks in a row, no Bank offered."}
// The Attention frame (pink gradient to the foot, one big figure = the loot you carry, board centred, dock). The board is a
// steel vault panel: a header (the lock's name, the prize behind it, a pip for each vault), the lock itself (Dial, Echo or
// Tumblers) or the between-vaults moment (the open vault, the next lock and its prize, the risk), and a row of chips with
// the level's numbers. Loot is cyan gems (gold stays for the one action).
const LV = {
  easy: { vaults: 4, notch: 64, notchName: "Wide notch", needle: "Slow needle", alarm: 6, lamps: 4, prizes: [25, 25, 25, 25] },
  normal: { vaults: 5, notch: 38, notchName: "Medium notch", needle: "Steady needle", alarm: 6, lamps: 5, prizes: [12, 18, 20, 24, 26] },
  hard: { vaults: 6, notch: 22, notchName: "Narrow notch", needle: "Fast needle", alarm: 8, lamps: 6, prizes: [10, 14, 16, 18, 20, 22] },
  expert: { vaults: 7, notch: 16, notchName: "Narrow notch", needle: "Fast needle", alarm: 10, lamps: 7, prizes: [8, 10, 12, 14, 16, 18, 22] },
};
const LOCKNAME = { dial: "Dial lock", echo: "Echo lock", tumblers: "Tumblers lock" };
const LOCKSKILL = { dial: "Timing", echo: "Memory", tumblers: "Deduction" };
const rad = (a) => (a * Math.PI) / 180;
const polar = (cx, cy, r, a) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];
const arc = (cx, cy, r, a0, a1) => { const p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1); return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`; };
const ctx2d = document.createElement("canvas").getContext("2d");
const tw = (txt, size, wt = 700) => { ctx2d.font = `${wt} ${size}px Archivo, system-ui, sans-serif`; return ctx2d.measureText(txt).width; };
let UID = 0;

/* ───────── small parts ───────── */
function gem(g, cx, cy, sz, o = {}) {
  const k = sz / 2, p = (x, y) => `${(cx + x * k).toFixed(1)},${(cy + y * k).toFixed(1)}`;
  const dim = o.dim ? 0.55 : 1;
  g.append(
    s("polygon", { points: [p(-1, -0.05), p(1, -0.05), p(0, 0.95)].join(" "), fill: "#1fb4d4", stroke: "#0b5b76", "stroke-width": 1, "stroke-linejoin": "round", opacity: dim }),
    s("polygon", { points: [p(-0.5, -0.6), p(0.5, -0.6), p(1, -0.05), p(-1, -0.05)].join(" "), fill: "#aef3ff", stroke: "#0b5b76", "stroke-width": 1, "stroke-linejoin": "round", opacity: dim }),
    s("path", { d: `M${p(-0.3, -0.6)}L${p(-0.5, -0.05)}L${p(0, 0.95)}L${p(0.5, -0.05)}L${p(0.3, -0.6)}`, fill: "none", stroke: "rgb(255 255 255 / 0.7)", "stroke-width": 0.9, "stroke-linejoin": "round", opacity: dim }),
  );
}
function tick(g, cx, cy, r, fill = "#16c35b") {
  g.append(s("circle", { cx, cy, r, fill }), s("path", { d: `M${cx - r * 0.45} ${cy + r * 0.02}L${cx - r * 0.12} ${cy + r * 0.36}L${cx + r * 0.5} ${cy - r * 0.38}`, fill: "none", stroke: "#fff", "stroke-width": Math.max(1.8, r * 0.27), "stroke-linecap": "round", "stroke-linejoin": "round" }));
}
function cross(g, cx, cy, r, fill = "#ff5a6e") {
  const a = r * 0.38;
  g.append(s("circle", { cx, cy, r, fill }), s("path", { d: `M${cx - a} ${cy - a}L${cx + a} ${cy + a}M${cx + a} ${cy - a}L${cx - a} ${cy + a}`, stroke: "#fff", "stroke-width": Math.max(1.8, r * 0.27), "stroke-linecap": "round" }));
}
function swap(g, cx, cy, r) {
  const a = r * 0.5;
  g.append(s("circle", { cx, cy, r, fill: "#f0a23c" }), s("path", { d: `M${cx - a} ${cy - a * 0.35}H${cx + a}M${cx + a * 0.4} ${cy - a * 0.85}L${cx + a} ${cy - a * 0.35}L${cx + a * 0.4} ${cy + a * 0.15}M${cx + a} ${cy + a * 0.5}H${cx - a}M${cx - a * 0.4} ${cy + a * 0.05}L${cx - a} ${cy + a * 0.5}L${cx - a * 0.4} ${cy + a * 1.0}`, fill: "none", stroke: "#fff", "stroke-width": Math.max(1.5, r * 0.2), "stroke-linecap": "round", "stroke-linejoin": "round" }));
}
// a chip: icon (optional) and text, returns its width
function chipW(txt, hasIcon) { return Math.ceil(tw(txt, 12, 700)) + 22 + (hasIcon ? 18 : 0); }
function chipRow(g, items, y, cx) {
  const gap = 8, ws = items.map((it) => chipW(it.t, !!it.icon));
  let x = cx - (ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1)) / 2;
  items.forEach((it, i) => {
    g.append(s("rect", { x, y, width: ws[i], height: 26, rx: 13, fill: "rgb(4 6 14 / 0.6)", stroke: it.tone === "bad" ? "rgb(255 90 110 / 0.7)" : "rgb(255 255 255 / 0.16)", "stroke-width": 1 }));
    if (it.icon) it.icon(g, x + 15, y + 13);
    g.append(s("text", { x: x + (it.icon ? 28 : 11), y: y + 17.5, "font-size": 12, "font-weight": 700, fill: it.tone === "bad" ? "#ff9aa8" : "#c9d4ee" }, it.t));
    x += ws[i] + gap;
  });
}
const iAlarm = (g, x, y) => { g.append(s("path", { d: `M${x - 6} ${y + 5}V${y - 1}a6 6 0 0 1 12 0V${y + 5}H${x - 8}H${x + 8}`, fill: "none", stroke: "#ff8494", "stroke-width": 1.8, "stroke-linejoin": "round", "stroke-linecap": "round" }), s("path", { d: `M${x - 2} ${y + 8.5}H${x + 2}`, stroke: "#ff8494", "stroke-width": 1.8, "stroke-linecap": "round" })); };
const iClock = (g, x, y) => { g.append(s("circle", { cx: x, cy: y, r: 6.5, fill: "none", stroke: "#c9d4ee", "stroke-width": 1.7 }), s("path", { d: `M${x} ${y - 3.5}V${y}L${x + 3} ${y + 1.8}`, fill: "none", stroke: "#c9d4ee", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" })); };
const iGem = (g, x, y) => gem(g, x, y, 13);
// the vault pips: banked = tick, carried = gem, now = ring, to come = dot
function pips(g, x0, cy, st, iw) {
  const N = st.length, legendW = 128, sp = Math.max(24, Math.min(34, (iw - legendW - 8) / N));
  st.forEach((k, i) => {
    const cx = x0 + 12 + i * sp;
    if (k === "bank") tick(g, cx, cy, 10, "#1fb4d4");
    else if (k === "carry") { g.append(s("circle", { cx, cy, r: 10, fill: "rgb(4 6 14 / 0.55)", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.4 })); gem(g, cx, cy + 0.5, 12); }
    else if (k === "cur") g.append(s("circle", { cx, cy, r: 10, fill: "rgb(255 107 214 / 0.25)", stroke: "#ff6bd6", "stroke-width": 2.6 }), s("circle", { cx, cy, r: 3.2, fill: "#ff6bd6" }));
    else g.append(s("circle", { cx, cy, r: 5.5, fill: "none", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1.5, "stroke-dasharray": "2.4 2.4" }));
  });
  const lx = x0 + iw - legendW + 8;
  tick(g, lx + 6, cy, 6, "#1fb4d4");
  g.append(s("text", { x: lx + 16, y: cy + 4, "font-size": 11, "font-weight": 700, fill: "#c9d4ee" }, "banked"));
  g.append(s("circle", { cx: lx + 70, cy, r: 6, fill: "rgb(4 6 14 / 0.55)", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.2 }));
  gem(g, lx + 70, cy + 0.5, 8);
  g.append(s("text", { x: lx + 80, y: cy + 4, "font-size": 11, "font-weight": 700, fill: "#c9d4ee" }, "carried"));
}

/* ───────── the Dial lock ───────── */
function dial(g, cx, cy, R, o) {
  const id = "d" + UID++;
  const rf = R - 17;
  g.append(
    s("defs", {},
      s("linearGradient", { id: id + "b", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c4ccea" }), s("stop", { offset: "0.35", "stop-color": "#6d789c" }), s("stop", { offset: "0.7", "stop-color": "#2f3858" }), s("stop", { offset: "1", "stop-color": "#7e88ab" })),
      s("radialGradient", { id: id + "f", cx: "50%", cy: "45%", r: "65%" }, s("stop", { offset: "0", "stop-color": "#1b2650" }), s("stop", { offset: "1", "stop-color": "#080c1e" })),
      s("radialGradient", { id: id + "h", cx: "35%", cy: "30%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#e8edff" }), s("stop", { offset: "0.5", "stop-color": "#8d97bb" }), s("stop", { offset: "1", "stop-color": "#394266" })),
      s("filter", { id: id + "g", filterUnits: "userSpaceOnUse", x: cx - R, y: cy - R, width: 2 * R, height: 2 * R }, s("feGaussianBlur", { stdDeviation: 5 }))),
    s("ellipse", { cx, cy: cy + R + 4, rx: R * 0.8, ry: 8, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx, cy, r: R, fill: `url(#${id}b)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: R - 4, fill: "none", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1 }),
    s("circle", { cx, cy, r: rf + 2, fill: "#0a0f22" }),
    s("circle", { cx, cy, r: rf, fill: `url(#${id}f)` }),
  );
  for (let i = 0; i < 12; i++) { const p = polar(cx, cy, R - 9, i * 30 + 15); g.append(s("circle", { cx: p[0], cy: p[1], r: 3.2, fill: `url(#${id}h)`, stroke: "#0a0f22", "stroke-width": 0.8 })); }
  // ticks
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0, a = i * 6, p0 = polar(cx, cy, rf - 3, a), p1 = polar(cx, cy, rf - (major ? 13 : 8), a);
    g.append(s("path", { d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`, stroke: major ? "#dfe6ff" : "rgb(255 255 255 / 0.4)", "stroke-width": major ? 2 : 1, "stroke-linecap": "round" }));
  }
  const rn = rf * 0.68, nw = Math.max(10, rf * 0.15);
  g.append(s("circle", { cx, cy, r: rn, fill: "none", stroke: "rgb(255 255 255 / 0.07)", "stroke-width": nw }));
  const a0 = o.notchA - o.notchW / 2, a1 = o.notchA + o.notchW / 2;
  g.append(s("path", { d: arc(cx, cy, rn, a0, a1), fill: "none", stroke: "#22e4ff", "stroke-width": nw + 12, "stroke-linecap": "round", opacity: 0.55, filter: `url(#${id}g)` }),
    s("path", { d: arc(cx, cy, rn, a0, a1), fill: "none", stroke: "#22e4ff", "stroke-width": nw, "stroke-linecap": "round" }),
    s("path", { d: arc(cx, cy, rn, a0 + 1.5, a1 - 1.5), fill: "none", stroke: "#e9fdff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.8, transform: `translate(0 ${-nw * 0.18})` }));
  // the needle's trail, a fan fading behind it
  const na = o.needleA, tr = rf * 0.88;
  for (let i = 0; i < 9; i++) {
    const b = na - 46 + i * 5, e = na - 46 + (i + 1) * 5, p0 = polar(cx, cy, tr, b), p1 = polar(cx, cy, tr, e);
    g.append(s("path", { d: `M${cx} ${cy}L${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${tr} ${tr} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}Z`, fill: "#ff6bd6", opacity: 0.02 + i * 0.028 }));
  }
  const tip = polar(cx, cy, rf * 0.9, na), tail = polar(cx, cy, rf * 0.2, na + 180);
  g.append(s("path", { d: `M${tail[0] + 1.5} ${tail[1] + 2.5}L${tip[0] + 1.5} ${tip[1] + 2.5}`, stroke: "rgb(0 0 0 / 0.45)", "stroke-width": 5, "stroke-linecap": "round" }),
    s("path", { d: `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`, stroke: "#f4f7ff", "stroke-width": 4.2, "stroke-linecap": "round" }),
    s("circle", { cx: tip[0], cy: tip[1], r: 5.5, fill: "#ff6bd6", stroke: "#fff", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: 17, fill: `url(#${id}h)`, stroke: "#0a0f22", "stroke-width": 1.2 }),
    s("circle", { cx, cy, r: 6, fill: "#1b2650", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1 }),
    s("path", { d: arc(cx, cy, R - 8, 290, 340), fill: "none", stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 2.5, "stroke-linecap": "round" }));
}

/* ───────── the Echo lock ───────── */
const LAMP = [
  { hi: "#ffb0b8", base: "#f04a5c", lo: "#8f1d30" }, { hi: "#a8c8ff", base: "#3a7bea", lo: "#1a449c" }, { hi: "#a6f3c6", base: "#2fc27a", lo: "#157548" },
  { hi: "#dcb8ff", base: "#9b5de5", lo: "#5a2caa" }, { hi: "#ffcc99", base: "#f38a2b", lo: "#a1500c" }, { hi: "#a8f3ff", base: "#2ad4e8", lo: "#0e8497" }, { hi: "#ffbdf0", base: "#ff6bd6", lo: "#a3268a" },
];
function lampGlyph(g, cx, cy, r, k) {
  const sw = Math.max(1.6, r * 0.2), c = { fill: "none", stroke: "#fff", "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round" };
  if (k === 0) g.append(s("circle", { cx, cy, r: r * 0.36, ...c }));
  else if (k === 1) g.append(s("rect", { x: cx - r * 0.34, y: cy - r * 0.34, width: r * 0.68, height: r * 0.68, ...c }));
  else if (k === 2) g.append(s("path", { d: `M${cx} ${cy - r * 0.42}L${cx + r * 0.4} ${cy + r * 0.32}L${cx - r * 0.4} ${cy + r * 0.32}Z`, ...c }));
  else if (k === 3) g.append(s("path", { d: `M${cx} ${cy - r * 0.44}L${cx + r * 0.38} ${cy}L${cx} ${cy + r * 0.44}L${cx - r * 0.38} ${cy}Z`, ...c }));
  else if (k === 4) { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.2 : r * 0.44; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); } g.append(s("path", { d: d + "Z", fill: "#fff" })); }
  else if (k === 5) g.append(s("path", { d: `M${cx - r * 0.38} ${cy}H${cx + r * 0.38}M${cx} ${cy - r * 0.38}V${cy + r * 0.38}`, ...c, "stroke-width": sw * 1.2 }));
  else { let d = ""; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; d += (i ? "L" : "M") + (cx + r * 0.42 * Math.cos(a)).toFixed(1) + " " + (cy + r * 0.42 * Math.sin(a)).toFixed(1); } g.append(s("path", { d: d + "Z", ...c })); }
}
function echo(g, cx, cy, Rp, o) {
  const id = "e" + UID++, n = o.n;
  let d = 60, R = Rp - 38;
  for (let i = 0; i < 3; i++) { d = Math.min(2 * R * Math.sin(Math.PI / n) * 0.84, R * 0.6, 68); R = Rp - d / 2 - 9; }
  const Ri = R - d / 2 - 7;
  g.append(
    s("defs", {},
      s("linearGradient", { id: id + "b", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c4ccea" }), s("stop", { offset: "0.35", "stop-color": "#6d789c" }), s("stop", { offset: "0.7", "stop-color": "#2f3858" }), s("stop", { offset: "1", "stop-color": "#7e88ab" })),
      s("radialGradient", { id: id + "f", cx: "50%", cy: "40%", r: "70%" }, s("stop", { offset: "0", "stop-color": "#1b2650" }), s("stop", { offset: "1", "stop-color": "#080c1e" })),
      s("filter", { id: id + "g", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 7 }))),
    s("ellipse", { cx, cy: cy + Rp + 4, rx: Rp * 0.8, ry: 8, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx, cy, r: Rp, fill: `url(#${id}b)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: Rp - 4, fill: "none", stroke: "rgb(255 255 255 / 0.3)", "stroke-width": 1 }),
    s("circle", { cx, cy, r: Rp - 7, fill: `url(#${id}f)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: Ri, fill: "rgb(255 255 255 / 0.04)", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }),
  );
  // the centre: the order tapped so far
  g.append(s("text", { x: cx, y: cy - Ri * 0.5, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#c9d4ee" }, "Your order"));
  const per = n > 5 ? Math.ceil(n / 2) : n, rows = n > 5 ? 2 : 1, ss = Math.min(28, (Ri * 1.6) / per - 4), sg = ss + 5;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per), inRow = row === rows - 1 ? n - per * (rows - 1) : per;
    const x = cx - ((inRow - 1) * sg) / 2 + (i % per) * sg, y = cy - Ri * 0.12 + row * (ss + 5) + ss / 2 - 6 + (rows === 1 ? 6 : 0);
    const t = o.taps[i];
    if (t != null) { g.append(s("circle", { cx: x, cy: y, r: ss / 2, fill: LAMP[t].base, stroke: LAMP[t].hi, "stroke-width": 1.4 })); lampGlyph(g, x, y, ss / 2, t); }
    else g.append(s("circle", { cx: x, cy: y, r: ss / 2 - 1, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.4, "stroke-dasharray": "3 3" }));
  }
  g.append(s("text", { x: cx, y: cy + Ri * 0.72, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, `${o.taps.length} of ${n}`));
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n, p = polar(cx, cy, R, a), c = LAMP[i], last = o.taps[o.taps.length - 1] === i;
    if (last) g.append(s("circle", { cx: p[0], cy: p[1], r: d / 2 + 8, fill: c.base, opacity: 0.7, filter: `url(#${id}g)` }));
    g.append(s("circle", { cx: p[0], cy: p[1], r: d / 2 + 4.5, fill: "#0a0f22", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1.2 }));
    const gid = id + "l" + i;
    g.append(s("defs", {}, s("radialGradient", { id: gid, cx: "35%", cy: "30%", r: "78%" }, s("stop", { offset: "0", "stop-color": c.hi }), s("stop", { offset: "0.5", "stop-color": c.base }), s("stop", { offset: "1", "stop-color": c.lo }))),
      s("circle", { cx: p[0], cy: p[1], r: d / 2, fill: `url(#${gid})`, opacity: last || o.taps.includes(i) ? 1 : 0.82 }),
      s("ellipse", { cx: p[0] - d * 0.12, cy: p[1] - d * 0.2, rx: d * 0.22, ry: d * 0.12, fill: "rgb(255 255 255 / 0.5)" }));
    lampGlyph(g, p[0], p[1] + d * 0.04, d / 2, i);
    const ti = o.taps.indexOf(i);
    if (ti >= 0) { const bx = p[0] + d * 0.38, by = p[1] - d * 0.38; g.append(s("circle", { cx: bx, cy: by, r: 10, fill: "#fff", stroke: "#0a0f22", "stroke-width": 1.2 }), s("text", { x: bx, y: by + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0a0f22" }, ti + 1)); }
  }
}

/* ───────── the Tumblers lock ───────── */
function score3(code, g) { let e = 0, m = 0; g.forEach((d, i) => { if (code[i] === d) e++; else if (code.includes(d)) m++; }); return [e, m]; }
function genClues(seed) {
  const all = [];
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) if (a !== b && b !== c && a !== c) all.push([a, b, c]);
  const r = rng(seed);
  for (let at = 0; at < 20000; at++) {
    const code = all[Math.floor(r() * all.length)], cl = [];
    for (let i = 0; i < 3; i++) { const g = all[Math.floor(r() * all.length)]; cl.push({ g, fb: score3(code, g) }); }
    if (cl.some((c) => c.fb[0] === 0 && c.fb[1] === 0) && cl.filter((c) => c.fb[0] === 0 && c.fb[1] === 0).length > 1) continue;
    const left = all.filter((c) => cl.every((q) => { const f = score3(c, q.g); return f[0] === q.fb[0] && f[1] === q.fb[1]; }));
    if (left.length === 1) return { code, clues: cl };
  }
  return null;
}
function tumblers(g, x, y, w, areaH, o) {
  const opts = [[66, 112], [58, 100], [50, 84], [44, 66], [38, 50]];
  let cardH = 38, drumH = 50, gapC = 6;
  for (const [c, d] of opts) { gapC = c > 44 ? 9 : 6; if (3 * c + 2 * gapC + 14 + 44 + d + 44 <= areaH) { cardH = c; drumH = d; break; } }
  const total = 3 * cardH + 2 * gapC + 14 + 44 + drumH + 44;
  let yy = y + Math.max(0, (areaH - total) / 2);
  const id = "t" + UID++;
  g.append(s("defs", {},
    s("linearGradient", { id: id + "p", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fbf4e2" }), s("stop", { offset: "1", "stop-color": "#e4d9bd" })),
    s("linearGradient", { id: id + "d", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#0a0f22" }), s("stop", { offset: "0.28", "stop-color": "#3a4670" }), s("stop", { offset: "0.5", "stop-color": "#56638f" }), s("stop", { offset: "0.72", "stop-color": "#3a4670" }), s("stop", { offset: "1", "stop-color": "#0a0f22" }))));
  const tile = Math.min(36, cardH - 12);
  o.clues.forEach((c, i) => {
    const cy0 = yy + i * (cardH + gapC);
    g.append(s("rect", { x: x + 1, y: cy0 + 3, width: w, height: cardH, rx: 10, fill: "rgb(0 0 0 / 0.35)" }), s("rect", { x, y: cy0, width: w, height: cardH, rx: 10, fill: `url(#${id}p)`, stroke: "#b9ac86", "stroke-width": 1 }));
    g.append(s("text", { x: x + 11, y: cy0 + cardH / 2 + 4, "font-size": 12, "font-weight": 800, fill: "#7d7255" }, String(i + 1)));
    c.g.forEach((dg, j) => {
      const tx = x + 26 + j * (tile + 4), ty = cy0 + (cardH - tile) / 2;
      g.append(s("rect", { x: tx, y: ty, width: tile, height: tile, rx: 7, fill: "#1a2342" }), s("rect", { x: tx + 1.5, y: ty + 1.5, width: tile - 3, height: 3, rx: 1.5, fill: "rgb(255 255 255 / 0.2)" }),
        s("text", { x: tx + tile / 2, y: ty + tile / 2 + tile * 0.17, "text-anchor": "middle", "font-size": Math.round(tile * 0.55), "font-weight": 800, fill: "#fff" }, dg));
    });
    const lx = x + 26 + 3 * (tile + 4) + 10, [e, m] = c.fb, lines = [];
    if (e) lines.push(["ok", `${e} in place`]);
    if (m) lines.push(["swap", `${m} wrong place`]);
    if (!e && !m) lines.push(["no", "None of these"]);
    lines.forEach(([k, t], li) => {
      const ly = cy0 + cardH / 2 + (li - (lines.length - 1) / 2) * 17;
      if (k === "ok") tick(g, lx + 7, ly, 7); else if (k === "swap") swap(g, lx + 7, ly, 7); else cross(g, lx + 7, ly, 7);
      g.append(s("text", { x: lx + 20, y: ly + 4.5, "font-size": 13, "font-weight": 700, fill: "#1a2342" }, t));
    });
  });
  const ty0 = yy + 3 * cardH + 2 * gapC + 14, cw = Math.min(92, (w - 16) / 3);
  for (let i = 0; i < 3; i++) {
    const cx = x + w / 2 + (i - 1) * (cw + 8) - cw / 2;
    const chev = (yy2, up) => {
      g.append(s("rect", { x: cx, y: yy2, width: cw, height: 44, rx: 12, fill: "#26376b", stroke: "rgb(255 255 255 / 0.22)", "stroke-width": 1 }),
        s("path", { d: up ? `M${cx + cw / 2 - 9} ${yy2 + 26}L${cx + cw / 2} ${yy2 + 17}L${cx + cw / 2 + 9} ${yy2 + 26}` : `M${cx + cw / 2 - 9} ${yy2 + 18}L${cx + cw / 2} ${yy2 + 27}L${cx + cw / 2 + 9} ${yy2 + 18}`, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    };
    chev(ty0, true);
    const dy = ty0 + 44;
    g.append(s("rect", { x: cx, y: dy, width: cw, height: drumH, fill: `url(#${id}d)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
      s("rect", { x: cx - 1, y: dy + drumH / 2 - Math.min(20, drumH * 0.4), width: cw + 2, height: Math.min(40, drumH * 0.8), fill: "none", stroke: "#ff6bd6", "stroke-width": 1.8, rx: 3 }));
    const v = o.set[i];
    if (drumH >= 66) {
      g.append(s("text", { x: cx + cw / 2, y: dy + drumH * 0.2 + 5, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "rgb(255 255 255 / 0.4)" }, (v + 9) % 10),
        s("text", { x: cx + cw / 2, y: dy + drumH * 0.86, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "rgb(255 255 255 / 0.4)" }, (v + 1) % 10));
    }
    g.append(s("text", { x: cx + cw / 2, y: dy + drumH / 2 + 13, "text-anchor": "middle", "font-size": Math.min(40, drumH * 0.72), "font-weight": 800, fill: "#fff" }, v));
    chev(dy + drumH, false);
  }
}

/* ───────── the open vault ───────── */
function openVault(g, cx, cy, R, o = {}) {
  const id = "v" + UID++, r = rng(o.seed || 5);
  g.append(s("defs", {},
    s("linearGradient", { id: id + "b", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c4ccea" }), s("stop", { offset: "0.35", "stop-color": "#6d789c" }), s("stop", { offset: "0.7", "stop-color": "#2f3858" }), s("stop", { offset: "1", "stop-color": "#7e88ab" })),
    s("radialGradient", { id: id + "i", cx: "50%", cy: "78%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#b9f4ff" }), s("stop", { offset: "0.35", "stop-color": "#2b7fa0" }), s("stop", { offset: "1", "stop-color": "#0a1230" })),
    s("clipPath", { id: id + "c" }, s("circle", { cx, cy, r: R - 2 })),
    s("filter", { id: id + "g", x: "-40%", y: "-40%", width: "180%", height: "180%" }, s("feGaussianBlur", { stdDeviation: 8 }))));
  if (o.rays) for (let i = 0; i < 9; i++) { const a = -80 + i * 20, p0 = polar(cx, cy, R * 0.7, a - 3.5), p1 = polar(cx, cy, R * 1.9, a - 7), p2 = polar(cx, cy, R * 1.9, a + 7), p3 = polar(cx, cy, R * 0.7, a + 3.5); g.append(s("polygon", { points: [p0, p1, p2, p3].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "#aef3ff", opacity: 0.07 })); }
  g.append(s("ellipse", { cx, cy: cy + R + 6, rx: R * 0.95, ry: 8, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx, cy, r: R + 9, fill: `url(#${id}b)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: R + 4, fill: "none", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1 }),
    s("circle", { cx, cy, r: R, fill: `url(#${id}i)`, stroke: "#0a0f22", "stroke-width": 2 }));
  const gg = s("g", { "clip-path": `url(#${id}c)` });
  g.append(gg);
  for (let i = 0; i < (o.gems || 14); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.7, x = cx + Math.cos(a) * d * 0.95, y = cy + R * 0.25 + Math.sin(a) * d * 0.5 + (i % 3) * 2;
    gem(gg, x, y, (14 + r() * 11) * Math.max(1, R / 60));
  }
  // the door, swung open to the left: a thin steel disc seen edge-on with its wheel
  const dx = cx - R - 14;
  g.append(s("ellipse", { cx: dx, cy, rx: R * 0.2, ry: R + 6, fill: `url(#${id}b)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("ellipse", { cx: dx - 2, cy, rx: R * 0.1, ry: R * 0.62, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.4 }),
    s("circle", { cx: dx + R * 0.05, cy, r: 6, fill: "#2f3858", stroke: "#c4ccea", "stroke-width": 1.4 }));
  g.append(s("path", { d: arc(cx, cy, R + 1, 300, 350), fill: "none", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 2.5, "stroke-linecap": "round" }));
}

/* ───────── the board ───────── */
function board(L, st, w, hgt) {
  const bw = Math.round(w - 26), bh = Math.round(hgt - 8), padX = 14, iw = bw - 2 * padX, cxm = bw / 2;
  const svg = svgEl(bw, bh, "");
  svg.style.display = "block";
  svg.append(s("defs", {},
    s("linearGradient", { id: "plate", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#252f55" }), s("stop", { offset: "1", "stop-color": "#10172f" })),
    s("pattern", { id: "brush", width: 6, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 3H6", stroke: "rgb(255 255 255 / 0.035)", "stroke-width": 1 })),
    s("radialGradient", { id: "rivet", cx: "35%", cy: "30%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#e8edff" }), s("stop", { offset: "1", "stop-color": "#4b557c" })),
    s("radialGradient", { id: "spot", cx: "50%", cy: "46%", r: "60%" }, s("stop", { offset: "0", "stop-color": "rgb(255 107 214 / 0.14)" }), s("stop", { offset: "1", "stop-color": "rgb(255 107 214 / 0)" }))));
  svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "url(#plate)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#brush)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#spot)" }),
    s("rect", { x: 6.5, y: 6.5, width: bw - 13, height: bh - 13, rx: 9, fill: "none", stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 }),
    s("rect", { width: bw, height: bh, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.2)", "stroke-width": 1 }));
  for (const [x, y] of [[13, 13], [bw - 13, 13], [13, bh - 13], [bw - 13, bh - 13]]) svg.append(s("circle", { cx: x, cy: y, r: 3.4, fill: "url(#rivet)", stroke: "#0a0f22", "stroke-width": 0.8 }));
  const g = svg.appendChild(s("g", {}));
  // header: lock name, prize, pips
  const title = st.mode === "win" ? "Run complete" : st.mode === "between" ? `Vault ${st.cur + 1} is open` : LOCKNAME[st.lock];
  g.append(s("text", { x: padX + 4, y: 34, "font-size": 17, "font-weight": 800, fill: "#fff" }, title));
  if (st.mode === "lock" || st.mode === "between") {
    const lab = st.mode === "between" ? "Prize here" : "Prize", txt = String(st.prize);
    const cw = Math.ceil(tw(lab, 12) + tw(txt, 15, 800)) + 56;
    g.append(s("rect", { x: bw - padX - 4 - cw, y: 15, width: cw, height: 28, rx: 14, fill: "rgb(4 6 14 / 0.6)", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
    gem(g, bw - padX - 4 - cw + 17, 29, 15);
    g.append(s("text", { x: bw - padX - 4 - cw + 31, y: 33.5, "font-size": 12, "font-weight": 600, fill: "#c9d4ee" }, lab), s("text", { x: bw - padX - 4 - 13, y: 34, "text-anchor": "end", "font-size": 15, "font-weight": 800, fill: "#fff" }, txt));
  }
  pips(g, padX + 4, 61, st.pips, iw - 8);
  g.append(s("path", { d: `M${padX + 4} 79H${bw - padX - 4}`, stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 }));
  const aTop = 86, aBot = bh - 72, areaH = aBot - aTop;
  const hint = (t) => g.append(s("text", { x: cxm, y: bh - 54, "text-anchor": "middle", "font-size": 13, "font-weight": 600, fill: "#dbe3f7" }, t));
  const chipY = bh - 44;
  if (st.mode === "lock") {
    if (st.lock === "dial") {
      const R = Math.min(iw / 2, areaH / 2 - 6);
      dial(g, cxm, aTop + areaH / 2, R, { notchA: st.notchA, notchW: L.notch, needleA: st.needleA });
      hint("Tap Stop when the needle is inside the lit notch");
      chipRow(g, [{ t: L.notchName }, { t: L.needle }, { t: `Alarm ${L.alarm} s`, icon: iAlarm }], chipY, cxm);
    } else if (st.lock === "echo") {
      const Rp = Math.min(iw / 2, areaH / 2 - 6);
      echo(g, cxm, aTop + areaH / 2, Rp, { n: L.lamps, taps: st.taps });
      hint("Tap the lamps in the order they flashed");
      chipRow(g, [{ t: `${L.lamps} lamps` }, { t: "Flashed once" }, { t: `Alarm ${L.alarm} s`, icon: iAlarm }], chipY, cxm);
    } else {
      tumblers(g, padX, aTop, iw, areaH, { clues: st.clues, set: st.set });
      chipRow(g, [{ t: "3 clues" }, { t: "Every clue true" }, { t: `Alarm ${L.alarm} s`, icon: iAlarm }], chipY + 4, cxm);
    }
  } else if (st.mode === "between") {
    const R = Math.max(46, Math.min(88, areaH * 0.21, iw * 0.26));
    const cardH = Math.min(100, Math.max(80, areaH * 0.22)), riskH = 34;
    const total = 2 * R + 20 + cardH + riskH;
    const gap = Math.max(8, Math.min(34, (areaH - total) / 3));
    const vy = aTop + gap * 0.6 + R;
    openVault(g, cxm + R * 0.2, vy, R, { gems: Math.round(R / 5), seed: 7 });
    let y = vy + R + 14 + gap;
    g.append(s("rect", { x: padX, y, width: iw, height: cardH, rx: 14, fill: "rgb(4 6 14 / 0.55)", stroke: "rgb(255 255 255 / 0.2)", "stroke-width": 1 }));
    const nl = st.next, ty = y + cardH / 2;
    g.append(s("text", { x: padX + 14, y: ty - 21, "font-size": 12, "font-weight": 700, fill: "#c9d4ee", "letter-spacing": 0.6 }, "NEXT LOCK"),
      s("text", { x: padX + 14, y: ty + 2, "font-size": 21, "font-weight": 800, fill: "#fff" }, nl.name),
      s("text", { x: padX + 14, y: ty + 21, "font-size": 13, "font-weight": 600, fill: "#c9d4ee" }, nl.sub));
    g.append(s("path", { d: `M${padX + iw - 112} ${y + 12}V${y + cardH - 12}`, stroke: "rgb(255 255 255 / 0.16)", "stroke-width": 1 }));
    gem(g, padX + iw - 88, ty - 6, 24);
    g.append(s("text", { x: padX + iw - 14, y: ty + 2, "text-anchor": "end", "font-size": 28, "font-weight": 800, "font-stretch": "115%", fill: "#fff" }, st.nextPrize),
      s("text", { x: padX + iw - 62, y: ty + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: "#c9d4ee" }, "if you crack it"));
    y += cardH + gap * 0.7;
    g.append(s("rect", { x: padX, y, width: iw, height: riskH, rx: 10, fill: "rgb(255 59 92 / 0.14)", stroke: "rgb(255 90 110 / 0.6)", "stroke-width": 1 }));
    iAlarm(g, padX + 16, y + 13);
    g.append(s("text", { x: padX + 32, y: y + 22, "font-size": 13, "font-weight": 700, fill: "#ffb3be" }, `Fail it: lose all you carry, plus ${L.alarm} s`));
    chipRow(g, st.chips, chipY, cxm);
  } else if (st.mode === "win") {
    const R = Math.min(iw * 0.3, areaH * 0.3);
    openVault(g, cxm + R * 0.18, aTop + 20 + R, R, { gems: 22, seed: 9, rays: true });
    const ty = aTop + 20 + 2 * R + 40;
    g.append(s("text", { x: cxm, y: ty, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#fff" }, "All five vaults open"));
    g.append(s("text", { x: cxm, y: ty + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 600, fill: "#c9d4ee" }, "One bank at the end, no alarms"));
    chipRow(g, [{ t: "5 of 5 opened", icon: (gx, x, y) => tick(gx, x, y, 7, "#1fb4d4") }, { t: "Alarms 0" }, { t: "Banks 1" }], chipY, cxm);
  }
  if (st.stamp) {
    const sx = cxm, sy = aTop + areaH / 2;
    g.append(s("g", { transform: `translate(${sx} ${sy}) rotate(-10)` },
      s("rect", { x: -108, y: -34, width: 216, height: 68, rx: 10, fill: "rgb(40 4 14 / 0.82)", stroke: "#ff5a6e", "stroke-width": 4 }),
      s("text", { x: 0, y: 8, "text-anchor": "middle", "font-size": 36, "font-weight": 900, "letter-spacing": 4, fill: "#ff5a6e" }, "ALARM"),
      s("text", { x: 0, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffb3be" }, `Clock out: ${st.lost} lost`)));
    for (const x of [padX + 14, bw - padX - 14]) g.append(s("circle", { cx: x, cy: 96, r: 16, fill: "#ff3b5c", opacity: 0.4 }), s("circle", { cx: x, cy: 96, r: 7, fill: "#ff5a6e", stroke: "#fff", "stroke-width": 1.4 }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(svg);
  return wrap;
}

const GOAL = { easy: "Crack 4 vaults: bank, or risk the next", normal: "Crack 5 vaults: bank, or risk the next", hard: "Crack 6 vaults: bank, or risk the next", expert: "Crack 7 vaults: bank, or risk the next" };
const pipState = (N, banked, carried, cur) => Array.from({ length: N }, (_, i) => (i < banked ? "bank" : i < banked + carried ? "carry" : i === cur ? "cur" : "todo"));
// a stand-in for the dock button with two lines
const duo = (a, b, cls, extra) => h("div", { class: "btn " + (cls || ""), style: { height: "62px", flexDirection: "column", gap: "0px", ...(extra || {}) } }, h("b", { style: { fontSize: "17px", lineHeight: "21px", fontWeight: 800 } }, a), h("span", { style: { fontSize: "13px", lineHeight: "16px", fontWeight: 600, opacity: 0.85 } }, b));

page({
  kind: "puzzle",
  cat: "attention",
  render(state) {
    const key = isLevel(state) ? state : "normal", L = LV[key], N = L.vaults;
    const CL = genClues(77);
    let st, fig, timer = 0.8, dock, finish, subLabel = "Attention, practice";
    const banked = (k) => L.prizes.slice(0, k).reduce((a, b) => a + b, 0);
    const lockSt = (lock, cur, bank, carry, extra) => ({ mode: "lock", lock, cur, prize: L.prizes[cur], pips: pipState(N, bank, carry, cur), ...extra });
    const figOf = (carried, bk, vault, tone) => ({ value: String(carried), unit: "carried", sub: [["Banked", String(bk)], ["Vault", `${vault} of ${N}`]], tone: tone || "" });
    const stopDock = () => [h("div", { class: "row" }, h("div", { class: "btn gold", style: { height: "62px", fontSize: "20px", fontWeight: 800 } }, "Stop"))];
    if (state === "start") {
      st = lockSt("dial", 0, 0, 0, { notchA: 118, needleA: 300 }); fig = figOf(0, 0, 1); timer = 1; dock = stopDock;
    } else if (state === "play-a") {
      st = lockSt("dial", 2, 1, 1, { notchA: 126, needleA: 92 }); fig = figOf(18, 12, 3); timer = 0.7; dock = stopDock;
    } else if (state === "play-b") {
      st = lockSt("echo", 3, 2, 1, { taps: [2, 0, 4] }); fig = figOf(20, 30, 4); timer = 0.48;
      dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.undo(), "Undo tap"), h("div", { class: "btn gold dim", style: { flex: "1.4 1 0" } }, "Open vault"))];
    } else if (state === "win") {
      st = { mode: "win", pips: pipState(N, N, 0, -1) }; fig = { value: "100", unit: "banked", sub: [["Carried", "0"], ["Vault", `${N} of ${N}`]], tone: "gold" }; timer = 0.34; finish = "win";
      dock = () => result(true, "Every vault banked", "banked once, at the end", "+196");
    } else if (state === "loss") {
      st = lockSt("dial", 3, 2, 1, { notchA: 118, needleA: 214, stamp: true, lost: 20 }); st.mode = "lock"; fig = figOf(0, 30, 4, "bad"); timer = 0.03; finish = "loss";
      dock = () => result(false, "Time's up", "20 carried lost, 30 stays banked", "+78");
    } else if (key === "easy") {
      st = lockSt("dial", 1, 0, 1, { notchA: 104, needleA: 52 }); fig = figOf(25, 0, 2); timer = 0.9; dock = stopDock;
    } else if (key === "normal") {
      st = { mode: "between", cur: 3, prize: 24, pips: pipState(N, 2, 2, 4), next: { name: "Tumblers", sub: "Deduction: 3 clues, 3 drums" }, nextPrize: 26,
        chips: [{ t: "Bank takes 4 s", icon: iClock }, { t: "Next: 3 clues" }, { t: `Alarm ${L.alarm} s`, icon: iAlarm }] };
      fig = figOf(44, 30, 4); timer = 0.55;
      dock = () => [h("div", { class: "row" }, duo("Bank", "takes 4 s"), duo("Next vault", "all of it at risk", "gold", { flex: "1.3 1 0" }))];
    } else if (key === "hard") {
      st = lockSt("tumblers", 4, 2, 2, { clues: CL.clues, set: [3, 8, 0] }); fig = figOf(34, 24, 5); timer = 0.42;
      dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.reset(), "Reset"), h("div", { class: "btn gold", style: { flex: "1.4 1 0" } }, "Open vault"))];
    } else {
      st = { mode: "between", cur: 3, prize: 14, pips: pipState(N, 2, 2, 4), next: { name: "Echo, 7 lamps", sub: "Memory, then another lock" }, nextPrize: 16,
        chips: [{ t: "Bank not offered", tone: "bad" }, { t: "Next: 7 lamps" }, { t: `Alarm ${L.alarm} s`, icon: iAlarm }] };
      fig = figOf(26, 18, 4); timer = 0.3;
      dock = () => [h("div", { class: "row" }, duo("Bank", "not offered here", "dim"), duo("Next vault", "all of it at risk", "gold", { flex: "1.3 1 0" }))];
    }
    return {
      name: "The Vault", sub: subLabel, goal: GOAL[key], level: key, timer, fig, finish,
      board: (w, hgt) => board(L, st, w, hgt), dock,
    };
  },
});
