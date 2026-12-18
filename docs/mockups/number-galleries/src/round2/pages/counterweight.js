// title: Counterweight: round 2
// round-2/counterweight.html?s=easy|normal|hard|expert|win|loss  (&t=seconds freezes the finish)
// Round 2 starts from today's game: a beam on a wooden post with a cream number tile on each notch, round weights with
// a bail handle, a wooden tray. The beam is grown across the stage and tilts big and physically: its angle follows the
// difference in turning force (up to 16°), and every weight hangs straight down from its notch on a chain, so the low
// side's weights hang lower. The balance is shown once, in the figure: no readout on the post and no force bars.
document.head.append(h("style", {}, `
.cw-tray { height: 74px; border-radius: 12px; display: flex; gap: 10px; justify-content: center; align-items: center;
  background: linear-gradient(180deg, #d9b783, #b98f58 55%, #94703f); box-shadow: inset 0 2px 0 #f1d6a8, inset 0 -4px 0 #6e4f28, 0 6px 14px #0007; }
.cw-tray svg { flex: none; }
`));

// weights: [value, notch (negative = left), fixed iron?]; stacks on one notch hang one under the other
const LV = {
  easy: { k: 3, w: [[2, -2], [1, 3]], tray: [1, 2], hangs: "4 hangs left", scale: "1 of 3" },
  normal: { k: 4, w: [[3, -4], [2, -1], [4, 2], [1, 3]], tray: [3, 2, 5], hangs: "6 hangs left", scale: "2 of 4" },
  hard: { k: 5, w: [[5, -3, 1], [2, -5], [4, 4, 1], [3, 2]], tray: [3, 1, 6], hangs: "6 hangs left", scale: "2 of 4" },
  expert: { k: 5, w: [[6, -5], [2, -2], [3, -2], [5, 4], [4, 3], [1, 5]], tray: [3, 2, 4, 1], hangs: "3 hangs left", scale: "3 of 4", hideNums: true },
  win: { k: 4, w: [[3, -4], [2, -1], [4, 2], [1, 3], [3, 1]], tray: [2, 5], hangs: "5 hangs left", scale: "4 of 4" },
  loss: { k: 4, w: [[3, -4], [2, -1], [4, 2], [1, 3], [1, 1]], tray: [2, 5], hangs: "0 hangs left", scale: "4 of 4", ghost: { from: 1, to: 3, v: 1 } },
};
const LEVEL_OF = { win: "normal", loss: "normal" };

// today's weight: a round body with a bail handle on top (green; iron for a fixed weight; cyan dashes for a ghost)
function bell(x, y, r, v, opts = {}) {
  const g = s("g", {});
  const body = opts.iron ? "#3a3f4c" : opts.ghost ? "none" : "url(#bellG)";
  g.append(s("path", { d: `M${x - r * 0.5} ${y - r * 0.55} C${x - r * 0.55} ${y - r * 1.45}, ${x + r * 0.55} ${y - r * 1.45}, ${x + r * 0.5} ${y - r * 0.55}`, fill: "none", stroke: opts.ghost ? "#22e4ff" : opts.iron ? "#5b6275" : "#b9c3d6", "stroke-width": Math.max(3, r * 0.2), "stroke-dasharray": opts.ghost ? "4 3" : null }));
  g.append(s("circle", { cx: x, cy: y + r * 0.15, r, fill: body, stroke: opts.ghost ? "#22e4ff" : opts.iron ? "#20242e" : "#1d5134", "stroke-width": 2, "stroke-dasharray": opts.ghost ? "5 4" : null }));
  if (!opts.ghost) g.append(s("ellipse", { cx: x - r * 0.35, cy: y - r * 0.2, rx: r * 0.28, ry: r * 0.18, fill: "#ffffff", opacity: opts.iron ? 0.12 : 0.35 }));
  g.append(s("text", { x, y: y + r * 0.15 + r * 0.36, "text-anchor": "middle", "font-size": Math.round(r * 1.0), "font-weight": 800, fill: opts.ghost ? "#22e4ff" : opts.iron ? "#e6e9f2" : "#0b2a19" }, v));
  if (opts.iron) {
    const lx = x + r * 0.82, ly = y - r * 0.55;
    g.append(s("path", { d: `M${lx - 3.5} ${ly} v-3 a3.5 3.5 0 0 1 7 0 v3`, fill: "none", stroke: "#d3dcef", "stroke-width": 1.8 }));
    g.append(s("rect", { x: lx - 5.5, y: ly, width: 11, height: 8, rx: 2, fill: "#d3dcef" }));
  }
  return g;
}
const DEFS = () => s("defs", {},
  s("radialGradient", { id: "bellG", cx: 0.35, cy: 0.3, r: 0.8 }, s("stop", { offset: 0, "stop-color": "#b8f5cf" }), s("stop", { offset: 0.55, "stop-color": "#5fcf8c" }), s("stop", { offset: 1, "stop-color": "#2b8a55" })),
  s("linearGradient", { id: "beamG", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f4dcae" }), s("stop", { offset: 0.5, "stop-color": "#cfa56a" }), s("stop", { offset: 1, "stop-color": "#8c6434" })),
  s("linearGradient", { id: "beamGold", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff1c9" }), s("stop", { offset: 0.5, "stop-color": "#e2c07a" }), s("stop", { offset: 1, "stop-color": "#a8843e" })),
  s("linearGradient", { id: "postG", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#8c6434" }), s("stop", { offset: 0.45, "stop-color": "#e8cc98" }), s("stop", { offset: 1, "stop-color": "#8c6434" })),
);
function chain(svg, x1, y1, x2, y2, col = "#c5cede") {
  svg.append(s("line", { x1, y1, x2, y2, stroke: "#1b2340", "stroke-width": 5, "stroke-linecap": "round" }));
  svg.append(s("line", { x1, y1, x2, y2, stroke: col, "stroke-width": 3, "stroke-dasharray": "5 3", "stroke-linecap": "round" }));
}

page((st, t) => {
  const L = LV[st] || LV.normal;
  const lvl = LEVEL_OF[st] || st;
  const win = st === "win", loss = st === "loss";
  const left = L.w.filter((w) => w[1] < 0), right = L.w.filter((w) => w[1] > 0);
  const tL = left.reduce((a, w) => a + w[0] * -w[1], 0), tR = right.reduce((a, w) => a + w[0] * w[1], 0);
  const gap = Math.abs(tL - tR);
  const lighter = tL < tR ? "left" : "right";
  let fig;
  if (win) fig = { label: "Turning force, left : right", value: `${tL} : ${tR}`, tone: "gold", working: [h("span", { class: "ok" }, "✓"), "balanced: the beam settles level"] };
  else if (loss) fig = { label: "Turning force, left : right", value: `${tL} : ${tR}`, tone: "loss", working: [h("span", { class: "no" }, "✕"), t >= 1 ? "a way that worked: move the cyan weight" : `the ${lighter} side ends short`] };
  else if (L.hideNums) fig = { label: "Turning force", value: tL > tR ? "Left heavier" : tR > tL ? "Right heavier" : "Level", working: ["Expert hides the numbers: read the tilt"] };
  else fig = { label: "Turning force, left : right", value: `${tL} : ${tR}`, working: [`the ${lighter} side is short: add weight or move one out`] };

  return {
    name: "Counterweight",
    level: lvl,
    goal: "Balance the scale",
    chips: [h("span", { class: "chip" }, L.scale), h("span", { class: "chip" + (loss ? " bad" : "") }, L.hangs)],
    timer: win ? 0.35 : loss ? 0.2 : 0.62,
    fig,
    dock: () => {
      if (win) return result(true, "All four scales balanced", "Spare hangs kept, 24 s left", "+189");
      if (loss) return result(false, "Time’s up on scale 4", "Three of four balanced", "+121");
      const tray = h("div", { class: "cw-tray" });
      for (const v of L.tray) {
        const sv = s("svg", { width: 58, height: 66, viewBox: "0 0 58 66" });
        sv.append(DEFS(), bell(29, 38, 22, v));
        tray.append(sv);
      }
      return [tray];
    },
    board: (sw, sh) => {
      const bw = Math.min(sw - 12, 430);
      const k = L.k, span = bw * 0.9, sp = span / 2 / k;
      const r = Math.min(34, sp * 0.5);
      const maxTilt = (16 * Math.PI) / 180;
      const depth = {};
      for (const w of L.w) depth[w[1]] = (depth[w[1]] || 0) + 1;
      const maxD = Math.max(1, ...Object.values(depth));
      const stackStep = r * 2.4 + 10;
      // the board grows up and down with the level: its height is a share of the stage, the chains take what's left
      const FR = { easy: 0.68, normal: 0.78, hard: 0.88, expert: 0.97 }[lvl];
      const H0 = Math.round(sh * FR);
      const pivotY = 40 + (span / 2) * Math.sin(maxTilt);
      const lowest = pivotY + (span / 2) * Math.sin(maxTilt); // the low end of the beam at full tilt
      const chainLen = clamp(H0 - 30 - lowest - r * 2.2 - (maxD - 1) * stackStep, 40, 240);
      const cx = bw / 2;
      const svg = s("svg", { width: bw, height: H0, viewBox: `0 0 ${bw} ${H0}` });
      svg.append(DEFS());
      // the beam's tilt: towards the heavier side, by how much heavier; on the win it swings and settles level
      let ang = clamp((tR - tL) / Math.max(3, Math.max(tL, tR) * 0.25), -1, 1) * maxTilt;
      if (win) ang = maxTilt * 0.5 * (1 - ease(clamp(t / 1.2, 0, 1))) * Math.cos(t * 8);
      // the post and its foot (today's wooden stand), behind everything
      svg.append(s("rect", { x: cx - 9, y: pivotY, width: 18, height: H0 - pivotY - 16, rx: 4, fill: "url(#postG)", stroke: "#5c3f1c", "stroke-width": 1 }));
      svg.append(s("rect", { x: cx - 62, y: H0 - 20, width: 124, height: 16, rx: 6, fill: "url(#postG)", stroke: "#5c3f1c", "stroke-width": 1 }));
      const P = (d) => ({ x: cx + d * sp * Math.cos(ang), y: pivotY + d * sp * Math.sin(ang) });
      // the weights, each straight down from its notch on a chain (drawn before the beam so the beam covers the hooks)
      const seen = {};
      const hang = (v, d, opts = {}) => {
        const i = (seen[d] = (seen[d] || 0) + 1) - 1;
        const p = P(d);
        const y = p.y + chainLen + r + i * stackStep;
        const y0 = i ? y - stackStep + r * 1.15 : p.y + 6;
        chain(svg, p.x, y0, p.x, y - r * 1.1, opts.ghost ? "#22e4ff" : undefined);
        svg.append(bell(p.x, y, r, v, opts));
        return { x: p.x, y };
      };
      const placed = L.w.map((w) => hang(w[0], w[1], { iron: !!w[2] }));
      if (loss && t >= 1) {
        const G = L.ghost;
        const from = placed[L.w.findIndex((w) => w[1] === G.from && w[0] === G.v)];
        const to = P(G.to);
        svg.append(s("circle", { cx: from.x, cy: from.y + r * 0.15, r: r + 5, fill: "none", stroke: "#22e4ff", "stroke-width": 2.5, "stroke-dasharray": "5 4" }));
        svg.append(s("path", { d: `M${from.x + r} ${from.y} Q${(from.x + to.x) / 2} ${from.y + r * 2.4} ${to.x - r - 6} ${to.y + chainLen + r}`, fill: "none", stroke: "#22e4ff", "stroke-width": 2.5, "stroke-dasharray": "6 4" }));
        hang(G.v, G.to, { ghost: true });
      }
      // the beam, turned about the pivot, with a cream number tile on every notch
      const g = s("g", { transform: `rotate(${(ang * 180) / Math.PI} ${cx} ${pivotY})` });
      g.append(s("rect", { x: cx - span / 2 - 18, y: pivotY - 9, width: span + 36, height: 18, rx: 9, fill: win ? "url(#beamGold)" : "url(#beamG)", stroke: "#4d3612", "stroke-width": 1.5 }));
      if (win) g.append(s("rect", { x: cx - span / 2 - 22, y: pivotY - 13, width: span + 44, height: 26, rx: 13, fill: "none", stroke: "#e2c07a", "stroke-width": 2, opacity: 0.7 }));
      const tile = clamp(sp * 0.62, 20, 30);
      for (let d = -k; d <= k; d++) {
        if (!d) continue;
        const x = cx + d * sp;
        g.append(s("rect", { x: x - tile / 2, y: pivotY - 11 - tile, width: tile, height: tile, rx: 4, fill: "#f3ead6", stroke: "#8a7550", "stroke-width": 1.2 }));
        g.append(s("text", { x, y: pivotY - 11 - tile / 2 + tile * 0.24, "text-anchor": "middle", "font-size": Math.round(tile * 0.62), "font-weight": 800, fill: "#2b2316" }, Math.abs(d)));
        g.append(s("circle", { cx: x, cy: pivotY + 2, r: 3.5, fill: "#3a2a0e" }));
      }
      svg.append(g);
      svg.append(s("circle", { cx, cy: pivotY, r: 10, fill: "#2a1d0a", stroke: "#f1d9a0", "stroke-width": 3 }));
      return h("div", { class: "board", style: { width: bw + "px", height: H0 + "px" } }, svg);
    },
  };
});
