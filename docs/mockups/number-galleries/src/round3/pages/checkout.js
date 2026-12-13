// title: Checkout: round 3
// Round 3 (Joe’s verdict on round 2): the board fills the width with a 10 px margin each side, taking the spare
// height under it, and stays centred between the header and the controls at every level. Everything else is round 2’s.
// Round 2: round 1’s Checkout on today’s gradient. What’s left to score shows once (the figure); the darts thrown
// show once (the darts row); the board’s call (“Game shot”, “Bust”) is never repeated in the figure.
// round-3/checkout.html?s=easy|normal|hard|expert|tap|win|loss  (&t=seconds freezes the finish)
// One tap on the board is one dart: no number, Single/Double/Treble or Throw buttons. The treble and double rings
// are drawn wider than a real board's so a thumb can land in them. The ring you must finish on glows.
document.head.append(h("style", {}, `
.co-darts { display: flex; gap: 8px; justify-content: center; margin-top: 12px; }
.co-dart { min-width: 76px; height: 40px; border-radius: 10px; padding: 0 10px; display: flex; align-items: center; justify-content: center; gap: 6px; background: var(--jz-surface-2); font-size: 17px; font-weight: 800; white-space: nowrap; }
.co-dart small { font-size: 13px; font-weight: 700; color: var(--jz-text-3); }
.co-dart.empty { background: transparent; box-shadow: inset 0 0 0 2px #26355f; color: #4a5a88; }
.co-dart.out { opacity: 0.45; text-decoration: line-through; text-decoration-color: var(--jz-loss); }
.co-dart.fin { background: #3a2c0e; box-shadow: inset 0 0 0 2px var(--jz-gold); color: var(--jz-gold); }
.co-call { position: absolute; left: 50%; transform: translateX(-50%); padding: 4px 18px; border-radius: 14px; background: #04060ce6; box-shadow: 0 6px 20px #000a; font-weight: 900; font-stretch: 125%; white-space: nowrap; letter-spacing: 0.5px; }
`));

const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const LV = {
  easy: { target: 40, finish: "any", darts: 3, thrown: [["S", 20]], frac: 0.8, board: "1 of 3", chip: "Any dart out" },
  normal: { target: 97, finish: "double", darts: 3, thrown: [["T", 19]], frac: 0.86, board: "2 of 3", chip: "Double out" },
  hard: { target: 121, finish: "double", darts: 4, exact: true, x4: true, minus: [7, 16], thrown: [["T", 20], ["Q", 6]], frac: 0.92, board: "4 of 5", chip: "Exactly 4 darts" },
  expert: { target: 107, finish: "treble", darts: 4, exact: true, minus: [3, 11], thrown: [["T", 17]], frac: 0.96, board: "3 of 5", chip: "Treble out" },
  tap: { target: 97, finish: "double", darts: 3, thrown: [["T", 19]], tap: ["D", 20], frac: 0.86, board: "2 of 3", chip: "Double out" },
  win: { target: 97, finish: "double", darts: 3, thrown: [["T", 19], ["D", 20]], frac: 0.86, board: "3 of 3", chip: "Double out" },
  loss: { target: 97, finish: "double", darts: 3, thrown: [["T", 19], ["T", 20]], frac: 0.86, board: "2 of 3", chip: "Double out" },
};
const MULT = { S: 1, D: 2, T: 3, Q: 4 };
const pts = ([m, n], L) => (L.minus && L.minus.includes(n) ? -1 : 1) * MULT[m] * n;
const name = ([m, n], L) => `${m === "S" ? "" : m}${L.minus && L.minus.includes(n) ? "−" : ""}${n}`;

function sector(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  return `M${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
}

page((st, t) => {
  const L = LV[st] || LV.normal;
  const lvl = ["easy", "normal", "hard", "expert"].includes(st) ? st : "normal";
  const win = st === "win", loss = st === "loss";
  const scored = L.thrown.reduce((a, d) => a + pts(d, L), 0);
  const left = L.target - scored;
  const bust = loss && left < 0;
  const phase = loss ? (t < 0.6 ? 0 : t < 1.6 ? 1 : 2) : 0; // bust: the dart lands, BUST, the board starts again
  const winGlow = win ? 0.5 + 0.5 * Math.sin(t * 8) : 0;

  let fig;
  if (win) fig = { label: "Checked out", value: "In 2 darts", tone: "gold", working: [h("span", { class: "ok" }, "✓"), "finished on the glowing double"] };
  else if (loss) fig = phase < 2
    ? { label: "Too many", value: `${Math.abs(left)} past zero`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "the darts drop out"] }
    : { label: "The board starts again", value: "3 darts", tone: "", working: ["Same board, from the start"] };
  else if (st === "tap") fig = { label: "To score", value: "40", working: ["Tap the glowing ring to finish"] };
  else fig = { label: "To score", value: String(left), working: [L.exact ? `in exactly ${L.darts - L.thrown.length} darts, finish on the glowing ring` : L.finish === "any" ? "any dart can finish" : "finish on the glowing ring"] };

  return {
    name: "Checkout",
    level: lvl,
    goal: `Score ${L.target}`,
    chips: [h("span", { class: "chip" }, L.board), h("span", { class: "chip" }, L.chip)],
    timer: win ? 0.5 : loss ? 0.45 : 0.68,
    fig,
    dock: () => {
      if (win) return result(true, "All boards out", "41 s left", "+190");
      if (loss && phase >= 1) return h("div", { class: "row" }, h("div", { class: "btn" }, "Undo dart"), h("div", { class: "btn dim" }, "Next board"));
      return h("div", { class: "row" }, h("div", { class: "btn" }, "Undo dart"), h("div", { class: "btn" }, "Next board"));
    },
    board: (sw, sh) => {
      const dartsH = 52;
      const D = Math.min(sw - 20, sh - dartsH - 12); // the width less 10 px each side, unless the stage is shorter
      const R = D / 2, cx = R, cy = R;
      const Rp = R * 0.83; // the scoring area; the number ring outside it
      const rings = { dbl: [Rp * 0.86, Rp], tre: [Rp * 0.5, Rp * 0.63], x4: [Rp * 0.7, Rp * 0.78], bo: Rp * 0.11, bi: Rp * 0.05 };
      const svg = s("svg", { width: D, height: D, viewBox: `0 0 ${D} ${D}`, style: "overflow: visible" });
      const defs = s("defs", {},
        s("radialGradient", { id: "lit", cx: 0.5, cy: 0.45, r: 0.6 }, s("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.18 }), s("stop", { offset: 1, "stop-color": "#ffffff", "stop-opacity": 0 })),
        s("filter", { id: "glow", x: "-30%", y: "-30%", width: "160%", height: "160%" }, s("feGaussianBlur", { stdDeviation: 5 })),
      );
      svg.append(defs);
      // the cabinet light behind the board
      svg.append(s("circle", { cx, cy, r: R + 6, fill: "#22e4ff", opacity: 0.06 }));
      svg.append(s("circle", { cx, cy, r: R, fill: "#14110c", stroke: "#3b2f1d", "stroke-width": 3 }));
      const seg = (2 * Math.PI) / 20;
      ORDER.forEach((n, i) => {
        const a0 = -Math.PI / 2 + (i - 0.5) * seg, a1 = a0 + seg;
        const dark = i % 2 === 0;
        const minus = L.minus && L.minus.includes(n);
        const face = dark ? "#1b1b1d" : "#efe3c2";
        const ring = dark ? "#d3343f" : "#1f9b50";
        svg.append(s("path", { d: sector(cx, cy, rings.bo, rings.tre[0], a0, a1), fill: face }));
        svg.append(s("path", { d: sector(cx, cy, rings.tre[1], L.x4 ? rings.x4[0] : rings.dbl[0], a0, a1), fill: face }));
        if (L.x4) svg.append(s("path", { d: sector(cx, cy, rings.x4[1], rings.dbl[0], a0, a1), fill: face }));
        svg.append(s("path", { d: sector(cx, cy, rings.tre[0], rings.tre[1], a0, a1), fill: ring }));
        svg.append(s("path", { d: sector(cx, cy, rings.dbl[0], rings.dbl[1], a0, a1), fill: ring }));
        if (L.x4) svg.append(s("path", { d: sector(cx, cy, rings.x4[0], rings.x4[1], a0, a1), fill: dark ? "#b58a2e" : "#e9c46a" }));
        if (minus) svg.append(s("path", { d: sector(cx, cy, rings.bo, rings.dbl[1], a0, a1), fill: "#ff3b5c", opacity: 0.32 }));
        const am = (a0 + a1) / 2, rn = (Rp + R) / 2;
        svg.append(s("text", { x: cx + rn * Math.cos(am), y: cy + rn * Math.sin(am) + R * 0.05, "text-anchor": "middle", "font-size": Math.round(clamp(R * 0.11, 13, 20)), "font-weight": 800, fill: minus ? "#ff8a98" : "#f2f2f2" }, (minus ? "−" : "") + n));
      });
      svg.append(s("circle", { cx, cy, r: rings.bo, fill: "#1f9b50" }));
      svg.append(s("circle", { cx, cy, r: rings.bi, fill: "#d3343f" }));
      // thin wires
      for (const r of [rings.tre[0], rings.tre[1], rings.dbl[0], rings.dbl[1], rings.bo]) svg.append(s("circle", { cx, cy, r, fill: "none", stroke: "#b9b9b9", "stroke-width": 0.8, opacity: 0.7 }));
      svg.append(s("circle", { cx, cy, r: Rp, fill: "url(#lit)" }));
      // the ring to finish on glows (any dart on Easy: the whole board's edge glows softly instead)
      const fin = L.finish === "double" ? rings.dbl : L.finish === "treble" ? rings.tre : null;
      if (fin) {
        const mid = (fin[0] + fin[1]) / 2, w = fin[1] - fin[0];
        svg.append(s("circle", { cx, cy, r: mid, fill: "none", stroke: "#7ff3ff", "stroke-width": w + 10, opacity: 0.2, filter: "url(#glow)" }));
        svg.append(s("circle", { cx, cy, r: fin[1] + 1, fill: "none", stroke: "#22e4ff", "stroke-width": 2 }));
        svg.append(s("circle", { cx, cy, r: fin[0] - 1, fill: "none", stroke: "#22e4ff", "stroke-width": 2 }));
      } else svg.append(s("circle", { cx, cy, r: Rp + 2, fill: "none", stroke: "#22e4ff", "stroke-width": 3, opacity: 0.6, filter: "url(#glow)" }));
      if (L.x4) {
        const am = -Math.PI / 2 - seg * 0.5;
        svg.append(s("text", { x: cx + ((rings.x4[0] + rings.x4[1]) / 2) * Math.cos(am) - 2, y: cy + ((rings.x4[0] + rings.x4[1]) / 2) * Math.sin(am) + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#2a1d06" }, "x4"));
      }
      // where each dart landed (and the tap on the tap page), with its segment outlined
      const spot = ([m, n], k) => {
        const i = ORDER.indexOf(n), a = -Math.PI / 2 + i * seg + (k % 2 ? 0.12 : -0.1) * seg;
        const r = m === "T" ? (rings.tre[0] + rings.tre[1]) / 2 : m === "D" ? (rings.dbl[0] + rings.dbl[1]) / 2 : m === "Q" ? (rings.x4[0] + rings.x4[1]) / 2 : (rings.tre[1] + rings.dbl[0]) / 2;
        return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a0: -Math.PI / 2 + (i - 0.5) * seg, ring: m === "T" ? rings.tre : m === "D" ? rings.dbl : m === "Q" ? rings.x4 : [rings.tre[1], rings.dbl[0]] };
      };
      const dartsShown = loss && phase === 2 ? [] : L.thrown;
      dartsShown.forEach((d, k) => {
        const p = spot(d, k);
        const last = k === dartsShown.length - 1;
        if (last && (win || !loss)) svg.append(s("path", { d: sector(cx, cy, p.ring[0], p.ring[1], p.a0, p.a0 + seg), fill: win ? "#e2c07a" : "none", opacity: win ? 0.35 + 0.5 * winGlow : 1, stroke: win ? "#fff3cf" : "#ffffff", "stroke-width": 2.5 }));
        // the dart: a shadowed flight from the hit point
        svg.append(s("line", { x1: p.x, y1: p.y, x2: p.x + 13, y2: p.y - 17, stroke: "#000", "stroke-width": 4, opacity: 0.35 }));
        svg.append(s("line", { x1: p.x, y1: p.y, x2: p.x + 11, y2: p.y - 19, stroke: loss && last ? "#ff5a6e" : "#d3dcef", "stroke-width": 3, "stroke-linecap": "round" }));
        svg.append(s("path", { d: `M${p.x + 11} ${p.y - 19} l7 -2 l-3 7 z`, fill: loss && last ? "#ff3b5c" : "#22e4ff" }));
        svg.append(s("circle", { cx: p.x, cy: p.y, r: 3, fill: "#fff" }));
      });
      if (L.tap) {
        const p = spot(L.tap, 1);
        svg.append(s("path", { d: sector(cx, cy, p.ring[0], p.ring[1], p.a0, p.a0 + seg), fill: "#22e4ff", opacity: 0.35, stroke: "#ffffff", "stroke-width": 3 }));
        svg.append(s("circle", { cx: p.x, cy: p.y, r: 22, fill: "none", stroke: "#22e4ff", "stroke-width": 2, opacity: 0.8 }));
        svg.append(s("circle", { cx: p.x, cy: p.y, r: 9, fill: "#22e4ff", opacity: 0.6 }));
        // the call-out above the thumb
        svg.append(s("rect", { x: p.x - 54, y: p.y - 70, width: 108, height: 34, rx: 10, fill: "#04060c", stroke: "#22e4ff", "stroke-width": 1.5 }));
        svg.append(s("text", { x: p.x, y: p.y - 47, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#eef2ff" }, "D20 = 40"));
      }
      const wrap = h("div", { class: "board", style: { width: D + "px" } }, svg);
      // the darts row: each dart's hit and points
      const row = h("div", { class: "co-darts" });
      for (let k = 0; k < L.darts; k++) {
        const d = loss && phase === 2 ? null : L.thrown[k];
        if (d) row.append(h("div", { class: "co-dart" + (win && k === L.thrown.length - 1 ? " fin" : "") + (loss && phase === 1 ? " out" : "") }, name(d, L), h("small", {}, String(pts(d, L)).replace("-", "−"))));
        else row.append(h("div", { class: "co-dart empty" }, `Dart ${k + 1}`));
      }
      wrap.append(row);
      if (win) wrap.append(h("div", { class: "co-call", style: { top: R - 26 + "px", fontSize: Math.round(R * 0.2) + "px", color: "#fff3cf", textShadow: "0 0 18px #e2c07a, 0 2px 0 #000", opacity: clamp(t / 0.3, 0, 1) } }, "Game shot"));
      if (loss && phase === 1) wrap.append(h("div", { class: "co-call", style: { top: R - 30 + "px", fontSize: Math.round(R * 0.26) + "px", color: "#ff5a6e", textShadow: "0 0 16px #ff3b5c, 0 2px 0 #000" } }, "Bust"));
      return wrap;
    },
  };
});
