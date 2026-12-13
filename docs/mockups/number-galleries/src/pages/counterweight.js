// title: Counterweight: proposal
// counterweight.html?s=easy|normal|hard|expert|win|loss  (&t=seconds freezes the finish)
// The beam hangs on a chain and tilts by the difference in turning force; kettlebells hang on chains from its
// notches. Under it, each side's turning force is a bar growing from its end towards the middle: the heavier side's
// bar reaches the middle, and the bars meet only when the scale balances. Counts sit in the goal line, never over play.
document.head.append(h("style", {}, `
.cw-tray { display: flex; gap: 8px; justify-content: center; align-items: flex-end; height: 64px; }
.cw-tray svg { flex: none; }
`));

// weights: [value, notch (negative = left), fixed iron?]; stacks on one notch hang one under the other
const LV = {
  easy: { k: 3, chain: 26, w: [[2, -2], [1, 3]], tray: [1, 2], hangs: "4 hangs left", scale: "1 of 3" },
  normal: { k: 4, chain: 32, w: [[3, -4], [2, -1], [4, 2], [1, 3]], tray: [3, 2, 5], hangs: "6 hangs left", scale: "2 of 4" },
  hard: { k: 5, chain: 40, w: [[5, -3, 1], [2, -5], [4, 4, 1], [3, 2]], tray: [3, 1, 6], hangs: "6 hangs left", scale: "2 of 4" },
  expert: { k: 5, chain: 46, w: [[6, -5], [2, -2], [3, -2], [5, 4], [4, 3], [1, 5]], tray: [3, 2, 4, 1], hangs: "3 hangs left", scale: "3 of 4", hideNums: true },
  win: { k: 4, chain: 32, w: [[3, -4], [2, -1], [4, 2], [1, 3], [3, 1]], tray: [2, 5], hangs: "5 hangs left", scale: "4 of 4" },
  loss: { k: 4, chain: 32, w: [[3, -4], [2, -1], [4, 2], [1, 3], [1, 1]], tray: [2, 5], hangs: "0 hangs left", scale: "4 of 4", ghost: { from: 1, to: 3, v: 1 } },
};

function bell(x, y, r, v, opts = {}) {
  const g = s("g", {});
  const body = opts.iron ? "#3a3f4c" : opts.ghost ? "none" : "url(#bellG)";
  g.append(s("path", { d: `M${x - r * 0.5} ${y - r * 0.55} C${x - r * 0.55} ${y - r * 1.45}, ${x + r * 0.55} ${y - r * 1.45}, ${x + r * 0.5} ${y - r * 0.55}`, fill: "none", stroke: opts.ghost ? "#22e4ff" : opts.iron ? "#5b6275" : "#2c6b45", "stroke-width": Math.max(3, r * 0.22), "stroke-dasharray": opts.ghost ? "4 3" : null }));
  g.append(s("circle", { cx: x, cy: y + r * 0.15, r, fill: body, stroke: opts.ghost ? "#22e4ff" : opts.iron ? "#20242e" : "#1d5134", "stroke-width": 2, "stroke-dasharray": opts.ghost ? "5 4" : null }));
  if (!opts.ghost) g.append(s("ellipse", { cx: x - r * 0.35, cy: y - r * 0.2, rx: r * 0.28, ry: r * 0.18, fill: "#ffffff", opacity: opts.iron ? 0.12 : 0.35 }));
  g.append(s("text", { x, y: y + r * 0.15 + r * 0.36, "text-anchor": "middle", "font-size": Math.round(r * 1.0), "font-weight": 800, fill: opts.ghost ? "#22e4ff" : opts.iron ? "#e6e9f2" : "#0b2a19" }, v));
  if (opts.iron) {
    // a small padlock: fixed weights can't be moved
    const lx = x + r * 0.82, ly = y - r * 0.55;
    g.append(s("path", { d: `M${lx - 3.5} ${ly} v-3 a3.5 3.5 0 0 1 7 0 v3`, fill: "none", stroke: "#d3dcef", "stroke-width": 1.8 }));
    g.append(s("rect", { x: lx - 5.5, y: ly, width: 11, height: 8, rx: 2, fill: "#d3dcef" }));
  }
  return g;
}

const DEFS = () => s("defs", {},
  s("radialGradient", { id: "bellG", cx: 0.35, cy: 0.3, r: 0.8 }, s("stop", { offset: 0, "stop-color": "#b8f5cf" }), s("stop", { offset: 0.55, "stop-color": "#5fcf8c" }), s("stop", { offset: 1, "stop-color": "#2b8a55" })),
  s("linearGradient", { id: "beamG", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f1d9a0" }), s("stop", { offset: 0.5, "stop-color": "#b98a3f" }), s("stop", { offset: 1, "stop-color": "#7a5622" })),
);

function chain(svg, x1, y1, x2, y2, col = "#9aa6bf") {
  svg.append(s("line", { x1, y1, x2, y2, stroke: "#2a3352", "stroke-width": 5, "stroke-linecap": "round" }));
  svg.append(s("line", { x1, y1, x2, y2, stroke: col, "stroke-width": 3, "stroke-dasharray": "5 3", "stroke-linecap": "round" }));
}

page((st, t) => {
  const L = LV[st] || LV.normal;
  const lvl = st === "win" || st === "loss" ? "normal" : st;
  const win = st === "win", loss = st === "loss";
  const left = L.w.filter((w) => w[1] < 0), right = L.w.filter((w) => w[1] > 0);
  const tL = left.reduce((a, w) => a + w[0] * -w[1], 0), tR = right.reduce((a, w) => a + w[0] * w[1], 0);
  const side = (ws) => ws.map((w) => `${w[0]}×${Math.abs(w[1])}`).join(" + ");
  let fig;
  if (win) fig = { label: "Turning force, left : right", value: `${tL} : ${tR}`, tone: "gold", working: [h("span", { class: "ok" }, "✓"), "balanced: the bars meet"] };
  else if (loss) fig = { label: "No hangs left", value: `${tL} : ${tR}`, tone: "loss", working: [h("span", { class: "no" }, "✕"), `${tL - tR} short on the right. A way: the 1 to notch 3`] };
  else if (L.hideNums) fig = { label: "Turning force", value: tL > tR ? "Left heavier" : tR > tL ? "Right heavier" : "Level", working: ["Expert hides the numbers: read the bars"] };
  else fig = { label: "Turning force, left : right", value: `${tL} : ${tR}`, working: [`${side(left)} = ${tL},`, h("b", {}, `${side(right)} = ${tR}`)] };

  return {
    name: "Counterweight",
    level: lvl,
    goal: "Balance the scale",
    chips: [h("span", { class: "chip" }, L.scale), h("span", { class: "chip" + (loss ? " bad" : "") }, L.hangs)],
    timer: win ? 0.35 : loss ? 0.2 : 0.62,
    fig,
    dock: () => {
      if (win) return result(true, "All four scales balanced", "3 spare hangs, 24 s left", "+189");
      if (loss) return result(false, "Scale 4 ends 2 short", "Three of four balanced", "+121");
      const tray = h("div", { class: "cw-tray" });
      for (const v of L.tray) {
        const sv = s("svg", { width: 56, height: 62, viewBox: "0 0 56 62" });
        sv.append(DEFS(), bell(28, 34, 20, v));
        tray.append(sv);
      }
      return [tray];
    },
    board: (sw, sh) => {
      const bw = Math.min(sw - 16, 420);
      const k = L.k, span = bw * 0.86, sp = span / 2 / k;
      const r = Math.min(28, sp * 0.46);
      // stack depth per notch decides how far down the weights reach
      const depth = {};
      for (const w of L.w) depth[w[1]] = (depth[w[1]] || 0) + 1;
      const maxD = Math.max(1, ...Object.values(depth), loss ? 2 : 1);
      const maxTilt = (9 * Math.PI) / 180;
      const pivotY = 54, cx = bw / 2;
      // the board grows up and down with the level: longer chains take up more of the stage
      const FR = { easy: 0.6, normal: 0.7, hard: 0.82, expert: 0.94 }[lvl];
      const fixed = pivotY + (span / 2) * Math.sin(maxTilt) + r * 2.2 + (maxD - 1) * (r * 2.4 + 10) + 26 + 54;
      L.chain = Math.max(L.chain, Math.min(150, sh * FR - fixed));
      const drop = L.chain + r * 2.2 + (maxD - 1) * (r * 2.4 + 10);
      const barsY = pivotY + span / 2 * Math.sin(maxTilt) + drop + 26;
      const H0 = barsY + 54;
      const svg = s("svg", { width: bw, height: H0, viewBox: `0 0 ${bw} ${H0}` });
      svg.append(DEFS());
      // the beam's tilt: towards the heavier side; level on the win, settling over the first second
      const diff = tR - tL;
      let ang = clamp(diff / Math.max(6, Math.max(tL, tR) * 0.5), -1, 1) * maxTilt;
      if (win) ang = maxTilt * 0.35 * (1 - ease(clamp(t / 1, 0, 1))) * Math.cos(t * 9);
      // the gantry and its chain
      svg.append(s("rect", { x: cx - 46, y: 0, width: 92, height: 12, rx: 4, fill: "#2a3352" }));
      chain(svg, cx, 12, cx, pivotY - 8);
      svg.append(s("circle", { cx, cy: pivotY, r: 9, fill: "#1c2a52", stroke: "#9aa6bf", "stroke-width": 3 }));
      const P = (d) => ({ x: cx + d * sp * Math.cos(ang), y: pivotY + d * sp * Math.sin(ang) });
      // the beam itself, turned about the pivot
      const g = s("g", { transform: `rotate(${(ang * 180) / Math.PI} ${cx} ${pivotY})` });
      g.append(s("rect", { x: cx - span / 2 - 14, y: pivotY - 8, width: span + 28, height: 16, rx: 8, fill: "url(#beamG)", stroke: "#4d3612", "stroke-width": 1.5 }));
      for (let d = -k; d <= k; d++) {
        if (!d) continue;
        const x = cx + d * sp;
        g.append(s("circle", { cx: x, cy: pivotY + 1, r: 3.5, fill: "#3a2a0e" }));
        g.append(s("text", { x, y: pivotY - 13, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#e8d6a8" }, Math.abs(d)));
      }
      svg.append(g);
      // the weights, each on its own chain from its notch
      const seen = {};
      const hang = (v, d, opts = {}) => {
        const i = (seen[d] = (seen[d] || 0) + 1) - 1;
        const p = P(d);
        const y = p.y + L.chain + r + i * (r * 2.4 + 10);
        const y0 = i ? y - (r * 2.4 + 10) + r * 1.15 : p.y + 4; // a stacked weight hangs from the one above
        chain(svg, p.x, y0, p.x, y - r * 1.1, opts.ghost ? "#22e4ff" : undefined);
        svg.append(bell(p.x, y, r, v, opts));
      };
      for (const w of L.w) hang(w[0], w[1], { iron: !!w[2] });
      if (loss && t >= 1) {
        const G = L.ghost;
        const a = P(G.from), b = P(G.to);
        svg.append(s("path", { d: `M${a.x} ${a.y + L.chain + r * 3.2} Q${(a.x + b.x) / 2} ${a.y + L.chain + r * 5} ${b.x - 6} ${b.y + L.chain + r * 3.6}`, fill: "none", stroke: "#22e4ff", "stroke-width": 2.5, "stroke-dasharray": "6 4" }));
        hang(G.v, G.to, { ghost: true });
      }
      // the turning-force bars: each grows from its end; the heavier reaches the middle; they meet when equal
      const bx0 = 14, bx1 = bw - 14, mid = bw / 2, half = mid - bx0;
      const m = Math.max(tL, tR, 1);
      const lw = (tL / m) * half, rw = (tR / m) * half;
      svg.append(s("rect", { x: bx0, y: barsY, width: bx1 - bx0, height: 18, rx: 9, fill: "#0b1124", stroke: "#1e2640" }));
      const meet = tL === tR;
      svg.append(s("rect", { x: bx0, y: barsY, width: lw, height: 18, rx: 9, fill: meet ? "#e2c07a" : "#4d8cff" }));
      svg.append(s("rect", { x: bx1 - rw, y: barsY, width: rw, height: 18, rx: 9, fill: meet ? "#e2c07a" : "#ff8a3d" }));
      svg.append(s("line", { x1: mid, x2: mid, y1: barsY - 6, y2: barsY + 24, stroke: meet ? "#fff3cf" : "#eef2ff", "stroke-width": 2 }));
      if (meet) svg.append(s("circle", { cx: mid, cy: barsY + 9, r: 14, fill: "none", stroke: "#e2c07a", "stroke-width": 2, opacity: 0.8 }));
      svg.append(s("text", { x: bx0, y: barsY + 40, "font-size": 13, "font-weight": 700, fill: "#8f9bbf" }, L.hideNums ? "Left" : `Left ${tL}`));
      svg.append(s("text", { x: bx1, y: barsY + 40, "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: "#8f9bbf" }, L.hideNums ? "Right" : `Right ${tR}`));
      if (!meet && !L.hideNums) svg.append(s("text", { x: mid, y: barsY + 40, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#eef2ff" }, `gap ${Math.abs(tL - tR)}`));
      if (meet) svg.append(s("text", { x: mid, y: barsY + 40, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#e2c07a" }, "balanced"));
      return h("div", { class: "board", style: { width: bw + "px", height: H0 + "px" } }, svg);
    },
  };
});
