// title: The Vault (mockup)
// captions: {"start":"Vault 1 of 4: four pins at hidden heights, six picks, nothing carried yet.","play-a":"Two probes in: 1 click, then 2. Pin 1 binds and must go higher, so its height 1 is crossed out.","play-b":"Vault 2 is open. The choice: bank the 50 you carry, or go deeper with it and your 2 spare picks.","win":"The last lock gives: the door swings open on a lit vault, everything banked.","loss":"Out of picks on vault 4: the lock jams, the alarm goes, the 70 carried is lost (6 s left).","reveal":"The true pin heights in place, with every probe you made on them.","easy":"Easy: 3 vaults, 3 pins, heights 1 to 4, 6 picks a vault.","normal":"Normal: 4 vaults, 4 pins, heights 1 to 5, 6 picks a vault.","hard":"Hard: 5 vaults, 5 pins, heights 1 to 6, 7 picks a vault.","expert":"Expert: 5 vaults, 6 pins, heights 1 to 6, 7 picks, a jam costs 10 s.","clip":"Four probes, the deduction lands, every pin clicks and the door swings open."}
// The Attention frame (pink gradient, one big figure, board centred, dock). Round 2: one lock type only, the Tumblers lock.
// A lock is a row of pins at hidden heights. You lift every pin to a height and press Probe. The lock answers with two
// things: how many pins clicked (a count, never which ones), and which pin binds first, with an arrow: it needs to go
// higher or lower. The binding pin's arrow greys out the heights it rules out; the clicks are yours to read. Bank or go
// deeper is offered only between vaults. Loot is cyan gems (gold stays for the one action).
const LV = {
  easy: { vaults: 3, n: 3, H: 4, picks: 6, jam: 6, prizes: [40, 50, 60] },
  normal: { vaults: 4, n: 4, H: 5, picks: 6, jam: 6, prizes: [20, 30, 40, 60] },
  hard: { vaults: 5, n: 5, H: 6, picks: 7, jam: 8, prizes: [15, 20, 30, 35, 50] },
  expert: { vaults: 5, n: 6, H: 6, picks: 7, jam: 10, prizes: [15, 20, 30, 35, 50] },
};
const ORANGE = "#ff9f43", CYAN = "#22e4ff", PINK = "#ff6bd6";
const ctx2d = document.createElement("canvas").getContext("2d");
const tw = (txt, size, wt = 700) => { ctx2d.font = `${wt} ${size}px Archivo, system-ui, sans-serif`; return ctx2d.measureText(txt).width; };
let UID = 0;
document.head.append(h("style", {}, ".vt-two b{font-size:17px;line-height:21px;font-weight:800}.vt-two span{font-size:13px;line-height:16px;font-weight:600;opacity:.85}"));

/* ───────── the lock's rules (what the mockup draws is computed, never typed in) ───────── */
// feedback: clicks = pins at their true height; bind = the first pin in the hidden binding order that is not set, and
// whether it needs to go up (+1) or down (-1).
function probe(code, order, g) {
  let c = 0;
  for (let i = 0; i < g.length; i++) if (g[i] === code[i]) c++;
  for (const j of order) if (g[j] !== code[j]) return { c, bind: j, dir: g[j] < code[j] ? 1 : -1 };
  return { c, bind: -1, dir: 0 };
}
function allCodes(n, H) { const out = []; const rec = (p) => { if (p.length === n) return out.push(p.slice()); for (let v = 1; v <= H; v++) { p.push(v); rec(p); p.pop(); } }; rec([]); return out; }
// a careful player: always probes a setting that fits everything the lock has said so far
function play(L, seed, maxProbes = 12) {
  const r = rng(seed), codes = allCodes(L.n, L.H);
  const code = codes[Math.floor(r() * codes.length)];
  const order = Array.from({ length: L.n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let cand = codes;
  const probes = [];
  for (let k = 0; k < maxProbes; k++) {
    const g = cand[Math.floor(r() * cand.length)], f = probe(code, order, g);
    probes.push({ g, ...f });
    if (f.c === L.n) break;
    cand = cand.filter((c) => {
      let cc = 0;
      for (let i = 0; i < L.n; i++) if (c[i] === g[i]) cc++;
      return cc === f.c && (f.dir > 0 ? c[f.bind] > g[f.bind] : c[f.bind] < g[f.bind]);
    });
  }
  return { code, order, probes, next: cand };
}
// find a deal the careful player opens on exactly `want` probes (deterministic: the first seed from `from` that does)
function dealOpening(L, want, from) { for (let s0 = from; s0 < from + 400; s0++) { const d = play(L, s0); if (d.probes.length === want && d.probes[want - 1].c === L.n) return d; } return play(L, from); }
// heights the binding arrows have ruled out, per pin
function ruled(L, probes) {
  const out = Array.from({ length: L.n }, () => new Set());
  for (const p of probes) if (p.bind >= 0) for (let v = 1; v <= L.H; v++) if (p.dir > 0 ? v <= p.g[p.bind] : v >= p.g[p.bind]) out[p.bind].add(v);
  return out;
}

/* ───────── small parts ───────── */
function gem(g, cx, cy, sz, o = {}) {
  const k = sz / 2, p = (x, y) => `${(cx + x * k).toFixed(1)},${(cy + y * k).toFixed(1)}`, op = o.op ?? 1;
  g.append(
    s("polygon", { points: [p(-1, -0.05), p(1, -0.05), p(0, 0.95)].join(" "), fill: "#1fb4d4", stroke: "#0b5b76", "stroke-width": 1, "stroke-linejoin": "round", opacity: op }),
    s("polygon", { points: [p(-0.5, -0.6), p(0.5, -0.6), p(1, -0.05), p(-1, -0.05)].join(" "), fill: "#aef3ff", stroke: "#0b5b76", "stroke-width": 1, "stroke-linejoin": "round", opacity: op }),
  );
}
function tick(g, cx, cy, r, fill = "#16c35b") {
  g.append(s("circle", { cx, cy, r, fill }), s("path", { d: `M${cx - r * 0.45} ${cy + r * 0.02}L${cx - r * 0.12} ${cy + r * 0.36}L${cx + r * 0.5} ${cy - r * 0.38}`, fill: "none", stroke: "#fff", "stroke-width": Math.max(1.6, r * 0.27), "stroke-linecap": "round", "stroke-linejoin": "round" }));
}
const tri = (cx, cy, r, up, fill) => s("path", { d: up ? `M${cx} ${cy - r}L${cx + r * 0.95} ${cy + r * 0.7}L${cx - r * 0.95} ${cy + r * 0.7}Z` : `M${cx} ${cy + r}L${cx + r * 0.95} ${cy - r * 0.7}L${cx - r * 0.95} ${cy - r * 0.7}Z`, fill, "stroke-linejoin": "round" });
function beacon(g, x, y, on) {
  g.append(s("circle", { cx: x, cy: y, r: 15, fill: "#ff3b5c", opacity: on ? 0.38 : 0.1 }), s("circle", { cx: x, cy: y, r: 6.5, fill: on ? "#ff5a6e" : "#5a2030", stroke: "#fff", "stroke-width": 1.2 }));
}

// the vault track: one small door per vault (banked = tick, carried = gem, now = pink ring, to come = dashed)
function track(g, x, y, w, st) {
  const N = st.pips.length;
  g.append(s("text", { x, y: y + 15, "font-size": 13, "font-weight": 800, fill: "#fff", "letter-spacing": 0.4 }, st.trackLabel));
  const lw = tw(st.trackLabel, 13, 800) + 14;
  const prize = st.prize != null ? `Prize ${st.prize}` : null, pw = prize ? Math.ceil(tw(prize, 13, 800)) + 40 : 0;
  const sp = Math.min(30, (w - lw - pw - 10) / N);
  st.pips.forEach((k, i) => {
    const cx = x + lw + 10 + i * sp, cy = y + 10;
    if (k === "bank") tick(g, cx, cy, 9, "#1fb4d4");
    else if (k === "carry") { g.append(s("circle", { cx, cy, r: 9, fill: "rgb(4 6 14 / 0.55)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.3 })); gem(g, cx, cy + 0.5, 11); }
    else if (k === "cur") g.append(s("circle", { cx, cy, r: 9, fill: "rgb(255 107 214 / 0.25)", stroke: PINK, "stroke-width": 2.4 }), s("circle", { cx, cy, r: 3, fill: PINK }));
    else if (k === "jam") g.append(s("circle", { cx, cy, r: 9, fill: "#ff3b5c" }), s("path", { d: `M${cx - 3.5} ${cy - 3.5}L${cx + 3.5} ${cy + 3.5}M${cx + 3.5} ${cy - 3.5}L${cx - 3.5} ${cy + 3.5}`, stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" }));
    else g.append(s("circle", { cx, cy, r: 5, fill: "none", stroke: "rgb(255 255 255 / 0.38)", "stroke-width": 1.4, "stroke-dasharray": "2.4 2.4" }));
  });
  if (prize) {
    const px = x + w - pw;
    g.append(s("rect", { x: px, y: y - 3, width: pw, height: 26, rx: 13, fill: "rgb(4 6 14 / 0.6)", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 1 }));
    gem(g, px + 15, y + 9.5, 13);
    g.append(s("text", { x: px + 27, y: y + 14.5, "font-size": 13, "font-weight": 800, fill: "#fff" }, prize));
  }
}

/* ───────── the Tumblers lock (a cutaway: housing, pin chambers, the plug and the pick) ─────────
   o: { L, lift[] (heights, may be fractional while moving), ruled[] (sets), bind, dir, clicks, set (all clicked),
        pickAt (pin the pick is under), turn (0..1 plug turning), jam, truth[] (reveal), tried[] (reveal: per pin the
        heights probed), live (index of the pin being lifted) } */
const GL = 26, GR = 64;
function lock(g, x, y, w, hgt, o) {
  const { L } = o, n = L.n, H = L.H, id = "k" + UID++;
  const czx = x + GL, czw = w - GL - GR, cw = czw / n;
  const yT = y + 22, plugH = 28, yB = y + hgt - plugH - 14;
  const step = (yB - yT - 26) / H, lvY = (v) => yB - 6 - v * step;
  const sw = Math.min(30, cw * 0.56);
  g.append(s("defs", {},
    s("linearGradient", { id: id + "h", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#2c3762" }), s("stop", { offset: "1", "stop-color": "#151c38" })),
    s("linearGradient", { id: id + "k", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: "0", "stop-color": "#8f9abf" }), s("stop", { offset: "0.45", "stop-color": "#eef2ff" }), s("stop", { offset: "1", "stop-color": "#7d88ad" })),
    s("linearGradient", { id: id + "d", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: "0", "stop-color": "#4a5479" }), s("stop", { offset: "0.45", "stop-color": "#8e98bc" }), s("stop", { offset: "1", "stop-color": "#454f74" })),
    s("linearGradient", { id: id + "p", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#6d789c" }), s("stop", { offset: "0.4", "stop-color": "#b9c2e0" }), s("stop", { offset: "1", "stop-color": "#3d4669" })),
    s("filter", { id: id + "g", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 4 })),
    s("pattern", { id: id + "x", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("rect", { width: 6, height: 6, fill: "#04060f" }), s("path", { d: "M0 0V6", stroke: "rgb(255 90 110 / 0.45)", "stroke-width": 1.6 }))));
  // housing
  g.append(s("rect", { x: x + GL - 10, y: yT - 14, width: czw + 20, height: yB - yT + 16, rx: 10, fill: `url(#${id}h)`, stroke: o.jam ? "#ff5a6e" : "rgb(255 255 255 / 0.2)", "stroke-width": o.jam ? 2 : 1 }));
  // the height scale
  for (let v = 1; v <= H; v++) g.append(s("text", { x: x + GL - 15, y: lvY(v) + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#9aa6c8" }, v));
  for (let i = 0; i < n; i++) {
    const cx = czx + cw * (i + 0.5), sx = cx - sw / 2;
    const isBind = o.bind === i, rl = o.ruled ? o.ruled[i] : new Set();
    // the chamber slot and its height window: lit = still possible, hatched = ruled out
    g.append(s("rect", { x: sx - 2, y: yT, width: sw + 4, height: yB - yT, rx: 4, fill: "#090d1e" }));
    // the height rail beside the chamber: a pink dot = still possible, a dim cross = ruled out by a binding arrow
    const rx0 = sx - 6;
    for (let v = 1; v <= H; v++) {
      const yy = lvY(v);
      g.append(s("path", { d: `M${sx - 2} ${yy}h4M${sx + sw + 2} ${yy}h-4`, stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1.2 }));
      if (o.truth) continue;
      if (rl.has(v)) g.append(s("path", { d: `M${rx0 - 2.6} ${yy - 2.6}l5.2 5.2M${rx0 + 2.6} ${yy - 2.6}l-5.2 5.2`, stroke: "rgb(255 120 140 / 0.75)", "stroke-width": 1.4, "stroke-linecap": "round" }));
      else g.append(s("circle", { cx: rx0, cy: yy, r: 3, fill: PINK }));
    }
    // the pin stack: key pin from the plug up to its lift, a gap, the driver pin, the spring
    const lift = o.truth ? o.truth[i] : o.lift[i], ly = lvY(lift);
    const pinW = sw - 6, px = cx - pinW / 2, drvH = Math.max(16, step * 1.1);
    const springTop = yT + 3, drvTop = Math.max(springTop + 8, ly - 3 - drvH);
    let zz = `M${cx} ${springTop}`;
    const coils = 5;
    for (let c = 0; c < coils; c++) zz += `L${cx + (c % 2 ? -1 : 1) * pinW * 0.38} ${springTop + ((c + 0.5) / coils) * (drvTop - springTop)}`;
    zz += `L${cx} ${drvTop}`;
    g.append(s("path", { d: zz, fill: "none", stroke: "#8c96b8", "stroke-width": 1.6, "stroke-linejoin": "round" }));
    g.append(s("rect", { x: px, y: drvTop, width: pinW, height: ly - 3 - drvTop, rx: 3, fill: `url(#${id}d)`, stroke: "#0a0f22", "stroke-width": 1 }));
    const keyCol = o.jam ? "#ff8a9a" : `url(#${id}k)`;
    g.append(s("path", { d: `M${px} ${yB + 14}V${ly + 4}Q${px} ${ly} ${px + 4} ${ly}H${px + pinW - 4}Q${px + pinW} ${ly} ${px + pinW} ${ly + 4}V${yB + 14}Z`, fill: keyCol, stroke: "#0a0f22", "stroke-width": 1 }));
    // the gap line between key and driver pins: cyan when set
    const gapCol = o.set || (o.truth && !o.tried) ? CYAN : o.truth ? CYAN : o.jam ? "#ff5a6e" : "rgb(255 255 255 / 0.85)";
    if (o.set || o.truth) g.append(s("rect", { x: sx - 4, y: ly - 4.5, width: sw + 8, height: 3, rx: 1.5, fill: CYAN, opacity: 0.7, filter: `url(#${id}g)` }));
    g.append(s("rect", { x: sx - 3, y: ly - 3, width: sw + 6, height: 2.4, rx: 1.2, fill: gapCol }));
    // the binding pin: orange outline and an arrow (shape and colour)
    if (isBind) {
      g.append(s("rect", { x: sx - 4, y: yT - 2, width: sw + 8, height: yB - yT + 4, rx: 5, fill: "none", stroke: ORANGE, "stroke-width": 2.4 }),
        s("rect", { x: sx - 4, y: yT - 2, width: sw + 8, height: yB - yT + 4, rx: 5, fill: "none", stroke: ORANGE, "stroke-width": 6, opacity: 0.35, filter: `url(#${id}g)` }));
      const ay = o.dir > 0 ? ly - 3 - drvH * 0.5 : ly + 16;
      g.append(s("circle", { cx, cy: ay, r: 10, fill: ORANGE, stroke: "#0a0f22", "stroke-width": 1.2 }), tri(cx, ay + (o.dir > 0 ? 0.5 : -0.5), 5.5, o.dir > 0, "#1a1206"));
    }
    if (o.live === i) g.append(s("rect", { x: sx - 4, y: yT - 2, width: sw + 8, height: yB - yT + 4, rx: 5, fill: "none", stroke: PINK, "stroke-width": 2, "stroke-dasharray": "5 4" }));
    // the pin's number over its chamber
    g.append(s("text", { x: cx, y: yT - 18 + 12, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: isBind ? ORANGE : "#c9d4ee" }, `Pin ${i + 1}`.length * 6 < cw ? `Pin ${i + 1}` : String(i + 1)));
  }
  // the plug (with its keyway), turning when every pin is set
  const turn = o.turn || 0, py = yB + 2;
  g.append(s("rect", { x: x + GL - 10, y: py, width: czw + 20, height: plugH, rx: plugH / 2, fill: `url(#${id}p)`, stroke: turn > 0 ? CYAN : "#0a0f22", "stroke-width": turn > 0 ? 2.2 : 1.2 }));
  if (turn > 0) g.append(s("rect", { x: x + GL - 10, y: py, width: czw + 20, height: plugH, rx: plugH / 2, fill: CYAN, opacity: 0.25 * turn }));
  const kwY = py + plugH / 2 + turn * 7;
  g.append(s("path", { d: `M${x + GL - 4} ${kwY}H${x + GL + czw + 4}`, stroke: "#0a0f22", "stroke-width": 7, "stroke-linecap": "round", transform: turn ? `rotate(${turn * 5} ${x + GL + czw / 2} ${py + plugH / 2})` : null }));
  // tension wrench at the left and the pick under one pin
  if (!o.truth) {
    const wy = py + plugH + 8;
    g.append(s("path", { d: `M${x + 2} ${wy + 8}H${x + GL + 4}V${kwY + 2}`, fill: "none", stroke: "#c9d4ee", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    if (o.pickAt != null && !o.set) {
      const tx = czx + cw * (o.pickAt + 0.5);
      if (o.jam) g.append(s("path", { d: `M${x + 2} ${kwY}H${tx - cw * 0.6}`, stroke: "#dfe6ff", "stroke-width": 2.6, "stroke-linecap": "round" }), s("path", { d: `M${tx - cw * 0.4} ${kwY + 1}l7 -3`, stroke: "#dfe6ff", "stroke-width": 2.6, "stroke-linecap": "round" }));
      else g.append(s("path", { d: `M${x + 2} ${kwY}H${tx - 5}q5 0 5 -6`, fill: "none", stroke: "#dfe6ff", "stroke-width": 2.6, "stroke-linecap": "round" }));
    }
  }
  // the clicks: a count, never which pins
  const rx = x + w - GR + 8, rw = GR - 8;
  if (!o.truth) {
    g.append(s("rect", { x: rx, y: yT - 14, width: rw, height: Math.min(150, yB - yT + 16), rx: 10, fill: "rgb(4 6 14 / 0.55)", stroke: o.set ? CYAN : "rgb(255 255 255 / 0.16)", "stroke-width": 1 }));
    g.append(s("text", { x: rx + rw / 2, y: yT + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#9aa6c8", "letter-spacing": 0.5 }, "CLICKS"));
    g.append(s("text", { x: rx + rw / 2, y: yT + 38, "text-anchor": "middle", "font-size": 32, "font-weight": 900, "font-stretch": "120%", fill: o.clicks == null ? "rgb(255 255 255 / 0.35)" : o.set ? CYAN : "#fff" }, o.clicks == null ? "-" : String(o.clicks)));
    g.append(s("text", { x: rx + rw / 2, y: yT + 54, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#9aa6c8" }, `of ${n}`));
    const per = 3, dr = 5;
    for (let k = 0; k < n; k++) {
      const col = k % per, row = Math.floor(k / per), dx = rx + rw / 2 + (col - (Math.min(per, n - row * per) - 1) / 2) * 14, dy = yT + 68 + row * 14;
      const lit = o.clicks != null && k < o.clicks;
      g.append(s("circle", { cx: dx, cy: dy, r: dr, fill: lit ? CYAN : "rgb(255 255 255 / 0.08)", stroke: lit ? "#e9fdff" : "rgb(255 255 255 / 0.3)", "stroke-width": 1 }));
    }
  }
  return { czx, cw, GL };
}

/* ───────── the probe log: one row per pick, heights under their own pins ───────── */
function log(g, x, y, w, hgt, o) {
  const { L } = o, n = L.n, czx = x + GL, cw = (w - GL - GR) / n;
  const rows = L.picks + (o.truth ? 1 : 0), rowH = Math.min(32, hgt / rows), sq = Math.min(rowH - 5, cw - 8, 26);
  let ry = y;
  const row = (label, vals, opt = {}) => {
    const cy = ry + rowH / 2;
    if (opt.band) g.append(s("rect", { x: x + 2, y: ry + 1, width: w - 4, height: rowH - 2, rx: 7, fill: opt.band, stroke: opt.bandStroke || "none", "stroke-width": 1.4 }));
    g.append(s("text", { x: x + GL - 9, y: cy + 4, "text-anchor": "end", "font-size": opt.labelSize || 11, "font-weight": 800, fill: opt.labelCol || "#9aa6c8" }, label));
    for (let i = 0; i < n; i++) {
      const cx = czx + cw * (i + 0.5), v = vals ? vals[i] : null;
      const isB = opt.bind === i, ok = opt.ok && opt.ok[i];
      if (v == null) { g.append(s("rect", { x: cx - sq / 2, y: cy - sq / 2, width: sq, height: sq, rx: 6, fill: "none", stroke: "rgb(255 255 255 / 0.16)", "stroke-width": 1.2, "stroke-dasharray": "3 3" })); continue; }
      g.append(s("rect", { x: cx - sq / 2, y: cy - sq / 2, width: sq, height: sq, rx: 6, fill: opt.fill ? opt.fill : ok ? "#16c35b" : "#1d2748", stroke: isB ? ORANGE : opt.live ? PINK : "rgb(255 255 255 / 0.2)", "stroke-width": isB ? 2.2 : 1.2 }));
      g.append(s("text", { x: isB ? cx - 3 : cx, y: cy + 4.6, "text-anchor": "middle", "font-size": Math.min(14, sq * 0.6), "font-weight": 800, fill: opt.textCol || "#fff" }, v));
      if (isB) g.append(tri(cx + sq / 2 - 6, cy, 4, opt.dir > 0, ORANGE));
    }
    if (opt.clicks != null) {
      const rx = x + w - GR + 8, rw = GR - 8;
      for (let k = 0; k < n; k++) {
        const per = n > 4 ? 3 : n, col = k % per, rr = Math.floor(k / per), lines = Math.ceil(n / per);
        const dx = rx + rw / 2 + (col - (per - 1) / 2) * 11, dy = cy + (rr - (lines - 1) / 2) * 9;
        const lit = k < opt.clicks;
        g.append(s("circle", { cx: dx, cy: dy, r: 3.6, fill: lit ? CYAN : "none", stroke: lit ? CYAN : "rgb(255 255 255 / 0.35)", "stroke-width": 1 }));
      }
    } else if (opt.right) g.append(s("text", { x: x + w - GR / 2 + 4, y: cy + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: opt.rightCol || "#9aa6c8" }, opt.right));
    ry += rowH;
  };
  if (o.truth) row("Lock", o.truth, { fill: "#0e4c5c", textCol: "#bff6ff", labelCol: CYAN, right: "answer", rightCol: CYAN });
  o.probes.forEach((p, k) => row(String(k + 1), p.g, { bind: o.truth ? null : p.bind, dir: p.dir, clicks: p.c, ok: o.truth ? p.g.map((v, i) => v === o.truth[i]) : null, band: p.c === n ? "rgb(34 228 255 / 0.12)" : null, bandStroke: p.c === n ? CYAN : null }));
  if (o.current) row(String(o.probes.length + 1), o.current, { live: true, band: "rgb(255 107 214 / 0.1)", bandStroke: "rgb(255 107 214 / 0.6)", labelCol: PINK, right: "setting", rightCol: PINK });
  while (ry + rowH <= y + hgt + 0.5 && ry < y + rows * rowH - 0.5) row(String(Math.round((ry - y) / rowH) + (o.truth ? 0 : 1)), null);
}

/* ───────── the vault door: shut, swinging open, or open on the loot ───────── */
function door(g, cx, cy, R, open, o = {}) {
  const id = "v" + UID++, r = rng(o.seed || 5);
  g.append(s("defs", {},
    s("linearGradient", { id: id + "b", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#c4ccea" }), s("stop", { offset: "0.35", "stop-color": "#6d789c" }), s("stop", { offset: "0.7", "stop-color": "#2f3858" }), s("stop", { offset: "1", "stop-color": "#7e88ab" })),
    s("radialGradient", { id: id + "i", cx: "50%", cy: "70%", r: "80%" }, s("stop", { offset: "0", "stop-color": "#b9f4ff" }), s("stop", { offset: "0.4", "stop-color": "#2b7fa0" }), s("stop", { offset: "1", "stop-color": "#0a1230" })),
    s("radialGradient", { id: id + "f", cx: "40%", cy: "35%", r: "75%" }, s("stop", { offset: "0", "stop-color": "#9aa4c8" }), s("stop", { offset: "0.6", "stop-color": "#4d577c" }), s("stop", { offset: "1", "stop-color": "#262e4e" })),
    s("clipPath", { id: id + "c" }, s("circle", { cx, cy, r: R - 2 }))));
  if (open > 0.2) for (let i = 0; i < 9; i++) {
    const a = -80 + i * 20, pt = (rr, aa) => [cx + rr * Math.sin((aa * Math.PI) / 180), cy - rr * Math.cos((aa * Math.PI) / 180)];
    const pts = [pt(R * 0.7, a - 3.5), pt(R * 1.8, a - 7), pt(R * 1.8, a + 7), pt(R * 0.7, a + 3.5)];
    g.append(s("polygon", { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "#aef3ff", opacity: 0.05 * Math.min(1, (open - 0.2) / 0.6) }));
  }
  g.append(s("ellipse", { cx, cy: cy + R + 10, rx: R * 1.05, ry: 9, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx, cy, r: R + 12, fill: `url(#${id}b)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { cx, cy, r: R + 6, fill: "none", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1 }),
    s("circle", { cx, cy, r: R, fill: `url(#${id}i)`, stroke: "#0a0f22", "stroke-width": 2 }));
  const gg = s("g", { "clip-path": `url(#${id}c)` });
  g.append(gg);
  gg.append(s("rect", { x: cx - R, y: cy + R * 0.32, width: 2 * R, height: 4, fill: "rgb(10 18 48 / 0.6)" }), s("rect", { x: cx - R, y: cy - R * 0.18, width: 2 * R, height: 4, fill: "rgb(10 18 48 / 0.6)" }));
  for (let i = 0; i < (o.gems || 16); i++) {
    const shelf = i % 2, x = cx - R * 0.8 + r() * R * 1.6, y = cy + (shelf ? R * 0.26 : -R * 0.24) - r() * 4;
    gem(gg, x, y, (12 + r() * 9) * Math.max(1, R / 70));
  }
  // the door: hinged at the left, swinging towards you (its face narrows to an edge as it opens)
  const th = (open * 82 * Math.PI) / 180, c = Math.cos(th), hx = cx - R - 8;
  const dcx = hx + (R + 8) * c, thick = 12 * Math.sin(th);
  if (thick > 0.5) g.append(s("ellipse", { cx: dcx - thick, cy, rx: Math.max(1, (R + 8) * c), ry: R + 8, fill: "#262e4e", stroke: "#0a0f22", "stroke-width": 1.2 }));
  const face = s("g", { transform: `translate(${dcx.toFixed(2)} ${cy}) scale(${Math.max(0.02, c).toFixed(3)} 1)` });
  face.append(s("circle", { r: R + 8, fill: `url(#${id}f)`, stroke: "#0a0f22", "stroke-width": 1.5 }),
    s("circle", { r: R - 2, fill: "none", stroke: "rgb(255 255 255 / 0.25)", "stroke-width": 1.4 }),
    s("circle", { r: R * 0.62, fill: "none", stroke: "rgb(0 0 0 / 0.35)", "stroke-width": 3 }));
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; face.append(s("circle", { cx: Math.cos(a) * (R - 6), cy: Math.sin(a) * (R - 6), r: 3.4, fill: "#c4ccea", stroke: "#0a0f22", "stroke-width": 0.8 })); }
  const wr = R * 0.36, rot = open * 120;
  const wheel = s("g", { transform: `rotate(${rot})` });
  for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3; wheel.append(s("path", { d: `M0 0L${Math.cos(a) * wr} ${Math.sin(a) * wr}`, stroke: "#dfe6ff", "stroke-width": 5, "stroke-linecap": "round" }), s("circle", { cx: Math.cos(a) * wr, cy: Math.sin(a) * wr, r: 5.5, fill: "#dfe6ff", stroke: "#0a0f22", "stroke-width": 1 })); }
  wheel.append(s("circle", { r: 9, fill: "#2f3858", stroke: "#dfe6ff", "stroke-width": 2 }));
  face.append(wheel);
  if (o.lamp) face.append(s("circle", { cy: -R * 0.78, r: 5, fill: o.lamp, stroke: "#fff", "stroke-width": 1 }));
  g.append(face);
}

/* ───────── the board ───────── */
function board(st, w, hgt) {
  const bw = Math.round(w - 20), bh = Math.round(hgt - 6), padX = 12, iw = bw - 2 * padX;
  const svg = svgEl(bw, bh, "");
  svg.style.display = "block";
  svg.append(s("defs", {},
    s("linearGradient", { id: "plate", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#222b50" }), s("stop", { offset: "1", "stop-color": "#0e1430" })),
    s("pattern", { id: "brush", width: 6, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 3H6", stroke: "rgb(255 255 255 / 0.035)", "stroke-width": 1 })),
    s("radialGradient", { id: "spot", cx: "50%", cy: "40%", r: "65%" }, s("stop", { offset: "0", "stop-color": st.alarm ? "rgb(255 59 92 / 0.22)" : "rgb(255 107 214 / 0.12)" }), s("stop", { offset: "1", "stop-color": "rgb(255 107 214 / 0)" }))));
  svg.append(s("rect", { width: bw, height: bh, rx: 14, fill: "url(#plate)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#brush)" }), s("rect", { width: bw, height: bh, rx: 14, fill: "url(#spot)" }),
    s("rect", { width: bw, height: bh, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.2)", "stroke-width": 1 }));
  const g = svg.appendChild(s("g", {}));
  track(g, padX + 2, 14, iw - 4, st);
  g.append(s("path", { d: `M${padX} 46H${bw - padX}`, stroke: "rgb(255 255 255 / 0.12)", "stroke-width": 1 }));
  const aTop = 54, aBot = bh - 10, areaH = aBot - aTop;
  if (st.mode === "lock" || st.mode === "reveal") {
    const rowsN = st.log.L.picks + (st.log.truth ? 1 : 0);
    const lockH = Math.round(Math.max(180, Math.min(330, areaH - rowsN * 27)));
    lock(g, padX, aTop, iw, lockH, st.lock);
    log(g, padX, aTop + lockH + 2, iw, areaH - lockH - 2, st.log);
    if (st.alarm) {
      const cy = aTop + lockH * 0.42, cxz = padX + GL + (iw - GL - GR) / 2, sw2 = Math.min(200, (iw - GL - GR) * 0.92);
      g.append(s("g", { transform: `translate(${cxz} ${cy}) rotate(-8)` },
        s("rect", { x: -sw2 / 2, y: -19, width: sw2, height: 38, rx: 6, fill: "rgb(40 4 14 / 0.9)", stroke: "#ff5a6e", "stroke-width": 3 }),
        s("text", { x: 0, y: 8.5, "text-anchor": "middle", "font-size": 24, "font-weight": 900, "letter-spacing": 4, fill: "#ff5a6e" }, "JAMMED")));
    }
  } else if (st.mode === "door") {
    const R = Math.max(60, Math.min(iw * 0.36, areaH * 0.3));
    const cy = aTop + areaH * 0.42;
    door(g, bw / 2 + R * 0.1, cy, R, st.open, { gems: 18, seed: 11, lamp: st.open > 0 ? CYAN : PINK });
    if (st.gain && st.open > 0.6) {
      const a = Math.min(1, (st.open - 0.6) / 0.3);
      g.append(s("text", { x: bw / 2 + R * 0.1, y: cy - R - 26 - a * 8, "text-anchor": "middle", "font-size": 26, "font-weight": 900, "font-stretch": "120%", fill: "#aef3ff", opacity: a }, st.gain));
    }
    if (st.caption) g.append(s("text", { x: bw / 2, y: cy + R + 46, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "#dbe3f7" }, st.caption));
  } else if (st.mode === "choice") {
    const R = Math.max(44, Math.min(70, areaH * 0.15, iw * 0.2));
    const vy = aTop + 10 + R + 8;
    door(g, padX + 18 + R + 12, vy, R, 1, { gems: 10, seed: 7 });
    // what you carry, beside the open vault
    const tx = padX + 18 + 2 * R + 46;
    g.append(s("text", { x: tx, y: vy - 18, "font-size": 12, "font-weight": 800, fill: "#9aa6c8", "letter-spacing": 0.5 }, "YOU CARRY"));
    gem(g, tx + 12, vy + 5, 22);
    g.append(s("text", { x: tx + 30, y: vy + 15, "font-size": 34, "font-weight": 900, "font-stretch": "120%", fill: "#fff" }, st.carry));
    g.append(s("text", { x: tx, y: vy + 38, "font-size": 12, "font-weight": 700, fill: "#c9d4ee" }, `+ ${st.spare} spare picks`));
    // the choice, side by side over the two buttons: Bank (cyan, left), Go deeper (pink, right)
    const y = vy + R + 26, cw2 = (iw - 10) / 2, ch = Math.min(220, aBot - y);
    const col = (x0, colr, title, lines, icon) => {
      g.append(s("rect", { x: x0, y, width: cw2, height: ch, rx: 14, fill: "rgb(4 6 14 / 0.6)", stroke: colr, "stroke-width": 2 }));
      icon(x0 + cw2 / 2, y + 30);
      g.append(s("text", { x: x0 + cw2 / 2, y: y + 72, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#fff" }, title));
      const lh = Math.min(26, (ch - 92) / lines.length);
      lines.forEach(([t, tone], i) => g.append(s("text", { x: x0 + cw2 / 2, y: y + 100 + i * lh, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: tone === "bad" ? "#ffb3be" : tone === "good" ? "#aef3ff" : "#c9d4ee" }, t)));
    };
    col(padX, "#1fb4d4", `Bank ${st.carry}`, st.bankLines, (cx, cy) => { g.append(s("rect", { x: cx - 17, y: cy - 15, width: 34, height: 30, rx: 6, fill: "#0e4c5c", stroke: "#1fb4d4", "stroke-width": 2 })); tick(g, cx, cy, 9, "#1fb4d4"); });
    col(padX + cw2 + 10, PINK, "Go deeper", st.deepLines, (cx, cy) => { g.append(s("circle", { cx, cy, r: 16, fill: "rgb(255 107 214 / 0.2)", stroke: PINK, "stroke-width": 2 }), tri(cx, cy + 2, 7.5, false, PINK)); });
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } });
  wrap.append(svg);
  return wrap;
}

const pipState = (N, banked, carried, cur, last) => Array.from({ length: N }, (_, i) => (i < banked ? "bank" : i < banked + carried ? "carry" : i === cur ? last || "cur" : "todo"));
const duo = (a, b, cls, extra) => h("div", { class: "btn vt-two " + (cls || ""), style: { height: "62px", flexDirection: "column", gap: "0px", ...(extra || {}) } }, h("b", {}, a), h("span", {}, b));
const pickIcon = () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M2 15H13q4 0 4-5", fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round" }));
const VAULT_MOTIF = '<circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14 7.5a3.3 3.3 0 0 0-1.7 6.1L11 20h6l-1.3-6.4A3.3 3.3 0 0 0 14 7.5Z" fill="currentColor"/>';

// one lock scene from a dealt run: `k` probes made, the next being set (if `setting`)
function lockScene(L, d, k, extra = {}) {
  const probes = d.probes.slice(0, k), last = probes[probes.length - 1];
  const setting = extra.setting ? (d.probes[k] ? d.probes[k].g : d.next[0]) : null;
  const lift = setting ? setting.slice() : last ? last.g.slice() : Array(L.n).fill(1);
  if (setting && extra.mid != null) lift[extra.mid] = extra.midLift ?? lift[extra.mid];
  return {
    lock: { L, lift, ruled: ruled(L, probes), bind: setting ? null : last ? last.bind : null, dir: last ? last.dir : 0, clicks: last ? last.c : null, pickAt: extra.pickAt ?? (last && !setting ? last.bind : 0), live: setting ? extra.mid ?? null : null, ...extra.lock },
    log: { L, probes, current: setting ? lift.map((v) => Math.round(v)) : null },
  };
}

page({
  kind: "puzzle",
  cat: "attention",
  motif: VAULT_MOTIF,
  render(state, t) {
    const key = isLevel(state) ? state : "normal", L = LV[key], N = L.vaults;
    const sum = (k) => L.prizes.slice(0, k).reduce((a, b) => a + b, 0);
    const goal = "Lift the pins, probe, read the clicks";
    const probeDock = (dim) => () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.reset(), "Reset"), h("div", { class: "btn gold" + (dim ? " dim" : ""), style: { flex: "1.6 1 0", fontSize: "19px", fontWeight: 800 } }, pickIcon(), "Probe"))];
    const figPicks = (left, carried, banked, tone) => ({ value: String(left), unit: "picks left", sub: [["Carried", String(carried)], ["Banked", String(banked)]], tone: tone || "" });
    const base = { name: "The Vault", goal, level: key, chips: [] };
    let st, out;
    if (state === "start") {
      const d = dealOpening(L, 4, 101);
      st = { trackLabel: `Vault 1 of ${N}`, prize: L.prizes[0], pips: pipState(N, 0, 0, 0), mode: "lock", ...lockScene(L, d, 0, { pickAt: 0 }) };
      out = { timer: 1, fig: figPicks(L.picks, 0, 0), dock: probeDock(false) };
    } else if (state === "play-a") {
      const d = dealOpening(L, 4, 1194);
      st = { trackLabel: `Vault 2 of ${N}`, prize: L.prizes[1], pips: pipState(N, 0, 1, 1), mode: "lock", ...lockScene(L, d, 2) };
      out = { timer: 0.74, fig: figPicks(L.picks - 2, L.prizes[0], 0), dock: probeDock(false) };
    } else if (state === "play-b") {
      st = { trackLabel: `Vault 2 of ${N} open`, prize: null, pips: pipState(N, 0, 2, -1), mode: "choice", carry: sum(2), spare: 2,
        bankLines: [["Safe for good", "good"], ["Takes 5 s", ""], ["2 spare picks lost", ""]],
        deepLines: [[`Vault 3, prize ${L.prizes[2]}`, ""], ["8 picks (6 + 2)", "good"], [`Jam: lose ${sum(2)}`, "bad"]] };
      out = { timer: 0.52, fig: { value: String(sum(2)), unit: "carried", sub: [["Banked", "0"], ["Spare picks", "2"]] },
        dock: () => [h("div", { class: "row" }, duo(`Bank ${sum(2)}`, "safe, takes 5 s", "", { outline: "2px solid #1fb4d4", outlineOffset: "-2px" }), duo("Go deeper", `${sum(2)} at risk`, "", { outline: "2px solid " + PINK, outlineOffset: "-2px" }))] };
    } else if (state === "win") {
      st = { trackLabel: `All ${N} vaults`, prize: null, pips: pipState(N, N, 0, -1), mode: "door", open: 1, caption: "" };
      out = { timer: 0.3, fig: { value: String(sum(N)), unit: "banked", sub: [["Picks used", "19"], ["Par", "18"]], tone: "gold" }, finish: "win",
        run: { win: true, title: "Vault 4 open", sub: "all 150 banked", score: "+184", y: 0.86 }, dock: () => [h("div", { class: "row" }, h("div", { class: "btn" }, "See the answer"))] };
    } else if (state === "loss") {
      let d = play(L, 259, 12);
      for (let s0 = 259; s0 < 900 && d.probes.length <= L.picks; s0++) d = play(L, s0, 12);
      const sc = lockScene(L, { ...d, probes: d.probes.slice(0, L.picks) }, L.picks);
      sc.lock.jam = true; sc.lock.pickAt = sc.lock.bind ?? 1; sc.lock.bind = null;
      st = { trackLabel: `Vault 4 of ${N}`, prize: L.prizes[3], pips: pipState(N, 1, 2, 3, "jam"), mode: "lock", alarm: true, ...sc };
      out = { timer: 0.04, secs: 6, fig: figPicks(0, 0, sum(1), "bad"), finish: "loss",
        run: { win: false, title: "Out of picks", sub: `${sum(3) - sum(1)} carried lost, ${sum(1)} banked`, score: "+31", y: 0.6 }, dock: () => [h("div", { class: "row" }, h("div", { class: "btn" }, "See the answer"))] };
    } else if (state === "reveal") {
      const d = dealOpening(L, 5, 300);
      return {
        name: "The Vault",
        reveal: {
          score: 184, title: "Cracked", sub: "19 picks", mode: "Practice · Normal",
          left: "Picks 19, par 18", right: "Banked 150 of 150",
          board: (w, hgt) => board({ trackLabel: "Vault 4", prize: L.prizes[3], pips: ["bank", "bank", "bank", "cur"], mode: "reveal",
            lock: { L, truth: d.code, lift: d.code }, log: { L, probes: d.probes, truth: d.code } }, w, hgt),
        },
      };
    } else if (state === "clip") {
      // 0-5.6 s: four probes (lift the pins, probe, read the answer); 5.6-6.2 s the plug turns; 6.2-8 s the door opens
      const d = dealOpening(L, 4, 1194), seg = 1.4;
      if (t < 6.2) {
        const k = Math.min(4, Math.floor(t / seg)), u = (t - k * seg) / seg;
        const prev = k > 0 ? d.probes[k - 1].g : Array(L.n).fill(1), nxt = d.probes[Math.min(k, 3)].g;
        const done = t >= 4 * seg;
        const lift = done ? nxt.slice() : prev.map((v, i) => lerp(v, nxt[i], span(u, 0.05 + i * 0.1, 0.25 + i * 0.1)));
        const shown = done ? 4 : u > 0.7 ? k + 1 : k;
        const probes = d.probes.slice(0, shown), last = probes[probes.length - 1];
        const moving = !done && u <= 0.7 ? Math.min(L.n - 1, Math.floor(u / 0.1)) : null;
        const set = done && last && last.c === L.n;
        st = { trackLabel: `Vault 3 of ${N}`, prize: L.prizes[2], pips: pipState(N, 0, 2, 2), mode: "lock",
          lock: { L, lift, ruled: ruled(L, probes), bind: u > 0.7 || done ? (set ? null : last && last.bind) : null, dir: last ? last.dir : 0, clicks: u > 0.7 || done ? last && last.c : k > 0 ? d.probes[k - 1].c : null,
            set, turn: done ? span(t, 4 * seg + 0.2, 6.0) : 0, pickAt: moving ?? (last ? last.bind : 0), live: moving },
          log: { L, probes, current: !done && u <= 0.7 ? lift.map((v) => Math.round(v)) : null } };
        out = { timer: 0.6 - t * 0.01, fig: figPicks(L.picks + 2 - shown, 50, 0), dock: probeDock(false) };
        if (u > 0.62 && u < 0.72 && !done) out.dock = () => [h("div", { class: "row" }, h("div", { class: "btn" }, ICON.reset(), "Reset"), h("div", { class: "btn gold", style: { flex: "1.6 1 0", fontSize: "19px", fontWeight: 800, filter: "brightness(1.15)", transform: "translateY(3px)" } }, pickIcon(), "Probe"))];
      } else {
        const open = span(t, 6.3, 7.6);
        st = { trackLabel: `Vault 3 of ${N}`, prize: L.prizes[2], pips: pipState(N, 0, open > 0.6 ? 3 : 2, 2), mode: "door", open, gain: `+${L.prizes[2]}`, caption: open > 0.9 ? "Bank it, or go deeper?" : "" };
        out = { timer: 0.53, fig: { value: String(open > 0.6 ? 90 : 50), unit: "carried", sub: [["Banked", "0"], ["Spare picks", "4"]] }, dock: probeDock(true) };
        if (open > 0.9) out.dock = () => [h("div", { class: "row" }, duo("Bank 90", "safe, takes 5 s", "", { outline: "2px solid #1fb4d4", outlineOffset: "-2px" }), duo("Go deeper", "90 at risk", "", { outline: "2px solid " + PINK, outlineOffset: "-2px" }))];
      }
    } else {
      // the level pictures: a lock part-way through, with that level's pins, heights and picks
      const made = { easy: 2, normal: 3, hard: 3, expert: 4 }[key];
      const d = play(L, { easy: 11, normal: 21, hard: 31, expert: 41 }[key], made);
      const vault = { easy: 2, normal: 2, hard: 3, expert: 4 }[key];
      st = { trackLabel: `Vault ${vault} of ${N}`, prize: L.prizes[vault - 1], pips: pipState(N, 1, vault - 2, vault - 1), mode: "lock", ...lockScene(L, d, Math.min(made, d.probes.length)) };
      out = { timer: { easy: 0.8, normal: 0.62, hard: 0.5, expert: 0.4 }[key], fig: figPicks(L.picks - made, sum(vault - 1) - L.prizes[0], L.prizes[0]),
        chips: [h("span", { class: "chip" }, `${L.n} pins · 1 to ${L.H}`)], dock: probeDock(false) };
      if (key === "expert") out.chips.push(h("span", { class: "chip bad" }, "Jam 10 s"));
    }
    return { ...base, ...out, goal: out.chips && out.chips.length ? "Probe the pins" : goal, board: (w, hgt) => board(st, w, hgt) };
  },
});
