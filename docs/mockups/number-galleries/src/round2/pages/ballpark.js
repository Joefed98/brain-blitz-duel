// title: Ballpark: round 2
// round-2/ballpark.html?s=easy|normal|hard|expert|win|loss  (&t=seconds freezes the finish)
// Round 2 keeps the tall vertical ruler and widens it. While you place, a placed number shows only where you put it:
// no true spot, gap bar or "% off" until the line is done. When it is, your marks drop onto their true spots and the
// right side, empty while you place (only the drag handle lives there), carries each gap bar and how far off it was.
document.head.append(h("style", {}, `
.bp-tag { position: absolute; transform: translateY(-50%); display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.bp-tag b { font-size: 16px; line-height: 20px; font-weight: 800; color: var(--jz-text); }
.bp-tag.right b { font-size: 14px; }
`));

const LV = {
  easy: { lo: 0, hi: 10, ticks: 10, labelTicks: true, cur: { text: "6.3", v: 6.3 }, line: "Line 1 of 3",
    done: [{ text: "2.4", v: 2.4, you: 2.5 }, { text: "8", v: 8, you: 7.6 }], frac: 0.7 },
  normal: { lo: 0, hi: 1, ticks: 10, cur: { text: "5/12", v: 5 / 12 }, line: "Line 2 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.925 }, { text: "2/11", v: 2 / 11, you: 0.215 }, { text: "0.6", v: 0.6, you: 0.71 }], frac: 0.82 },
  hard: { lo: -100, hi: 100, ticks: 2, cur: { text: "−37.5", v: -37.5 }, line: "Line 2 of 3",
    done: [{ text: "62", v: 62, you: 58 }, { text: "−3/4 of 80", v: -60, you: -52 }, { text: "7 × 11", v: 77, you: 79 }], frac: 0.9 },
  expert: { lo: 0, hi: 10000, ticks: 0, cur: { text: "83 % of 6,000", v: 4980 }, line: "Line 1 of 3",
    done: [{ text: "2¹⁰", v: 1024, you: 1300 }, { text: "√4,000,000", v: 2000, you: 2350 }, { text: "7,500", v: 7500, you: 7420 }], frac: 1 },
};
const FIN = {
  win: { lo: 0, hi: 1, ticks: 10, frac: 0.86, line: "Line 3 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.928 }, { text: "2/11", v: 2 / 11, you: 0.2 }, { text: "5/12", v: 5 / 12, you: 0.41 }, { text: "0.6", v: 0.6, you: 0.626 }, { text: "1/8", v: 0.125, you: 0.112 }] },
  loss: { lo: 0, hi: 1, ticks: 10, frac: 0.86, line: "Line 3 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.81 }, { text: "2/11", v: 2 / 11, you: 0.3 }, { text: "5/12", v: 5 / 12, you: 0.43 }, { text: "0.6", v: 0.6, you: 0.78 }, { text: "1/8", v: 0.125, you: 0.36 }] },
};
const BAND = { bull: "#e2c07a", full: "#3ddc84", part: "#ffb547", none: "#ff5a6e" };
const offPct = (d, L) => (Math.abs(d.you - d.v) / (L.hi - L.lo)) * 100;
const band = (p) => (p <= 1.5 ? "bull" : p <= 3 ? "full" : p < 20 ? "part" : "none");
const pctText = (p) => (p <= 1.5 ? "bullseye" : (p < 10 ? p.toFixed(1) : Math.round(p)) + " % off");

// push labels apart so two close ones never overlap, keeping them inside [lo, hi]
function spread(ys, lo, hi, gap) {
  const o = ys.map((y, i) => ({ i, y: clamp(y, lo, hi) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < o.length; k++) o[k].y = Math.max(o[k].y, o[k - 1].y + gap);
  const over = o.length ? o[o.length - 1].y - hi : 0;
  if (over > 0) { o[o.length - 1].y -= over; for (let k = o.length - 2; k >= 0; k--) o[k].y = Math.min(o[k].y, o[k + 1].y - gap); }
  const out = [];
  for (const x of o) out[x.i] = x.y;
  return out;
}

page((st, t) => {
  const fin = st === "win" || st === "loss";
  const lvl = fin ? "normal" : st;
  const L = fin ? FIN[st] : LV[lvl] || LV.normal;
  const done = L.done;
  const drop = fin ? ease(clamp(t / 1.2, 0, 1)) : 0;
  const nFull = done.filter((d) => offPct(d, L) <= 3).length;
  const nBull = done.filter((d) => offPct(d, L) <= 1.5).length;

  let fig;
  if (fin) fig = st === "win"
    ? { label: "Within 3 % of the line", value: `${nFull} of 5`, tone: "gold", working: [h("span", { class: "ok" }, "✓"), "your marks drop onto their true spots"] }
    : { label: "Within 3 % of the line", value: `${nFull} of 5`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "your marks drop onto their true spots"] };
  else fig = { label: "Place this number", value: L.cur.text, working: ["Drag the gold line, then Place"] };

  return {
    name: "Ballpark",
    level: lvl,
    goal: "Place each number",
    chips: [h("span", { class: "chip" }, L.line)],
    timer: fin ? (st === "win" ? 0.3 : 0) : 0.66,
    fig,
    dock: () => {
      if (st === "win") return result(true, "Line done", `${nBull} bullseyes`, "+188");
      if (st === "loss") return result(false, "Line done", "Three part credit, one past 20 %", "+97");
      return h("div", { class: "row" }, h("div", { class: "chip", style: { height: "52px", borderRadius: "12px", padding: "0 14px", fontSize: "15px" } }, `Placed ${done.length} of 5`), h("div", { class: "btn gold" }, "Place"));
    },
    board: (sw, sh) => {
      const bw = sw - 16;
      const rh = Math.round((sh - 76) * L.frac); // the ruler's height grows with the level
      const top = 36, bot = top + rh;
      const tw = Math.round(clamp(bw * 0.3, 96, 124)); // the track, wider than round 1's 46 px
      const rx = Math.round(bw * 0.36);
      const yOf = (v) => bot - ((v - L.lo) / (L.hi - L.lo)) * rh;
      const H = rh + 72;
      const svg = s("svg", { width: bw, height: H, viewBox: `0 0 ${bw} ${H}` });
      svg.append(s("defs", {},
        s("linearGradient", { id: "glass", x1: 0, x2: 1 }, s("stop", { offset: 0, "stop-color": "#d9e1f2" }), s("stop", { offset: 0.45, "stop-color": "#ffffff" }), s("stop", { offset: 1, "stop-color": "#c2cbe0" })),
      ));
      svg.append(s("rect", { x: rx, y: top - 8, width: tw, height: rh + 16, rx: 16, fill: "url(#glass)" }));
      svg.append(s("rect", { x: rx + 5, y: top - 3, width: tw - 10, height: rh + 6, rx: 11, fill: "none", stroke: "#9aa7c4", "stroke-width": 1 }));
      // ticks from the track's left edge; Easy numbers every tenth inside the track, the ends labelled inside it too
      const n = L.ticks;
      for (let i = 0; i <= n && n > 0; i++) {
        const v = L.lo + ((L.hi - L.lo) * i) / n, y = yOf(v);
        const major = i === 0 || i === n || (n === 10 && i === 5) || n === 2;
        svg.append(s("line", { x1: rx + 8, x2: rx + (major ? 30 : 20), y1: y, y2: y, stroke: "#5b6886", "stroke-width": major ? 2 : 1.3 }));
        if (L.labelTicks && i > 0 && i < n) svg.append(s("text", { x: rx + tw - 12, y: y + 5, "text-anchor": "end", "font-size": 14, "font-weight": 700, fill: "#5b6886" }, fmt(v)));
      }
      // the ends, above and below the track
      svg.append(s("text", { x: rx + tw / 2, y: top - 14, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#eef2ff" }, fmt(L.hi)));
      svg.append(s("text", { x: rx + tw / 2, y: bot + 32, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#eef2ff" }, fmt(L.lo)));

      const wrap = h("div", { class: "board", style: { width: bw + "px", height: H + "px" } }, svg);
      // placed numbers: your mark across the track, the number on the left. At the finish the mark slides to its true
      // spot (a diamond) and the right side carries the gap bar and how far off it was.
      const ys = done.map((d) => (fin ? yOf(d.v) : yOf(d.you)));
      const labY = spread(ys, top + 8, bot - 8, 32);
      const gx = rx + tw + 18;
      done.forEach((d, i) => {
        const yt = yOf(d.v), yu = yOf(d.you);
        const y = yu + (yt - yu) * drop;
        svg.append(s("line", { x1: rx + 3, x2: rx + tw - 3, y1: y, y2: y, stroke: "#1c2a52", "stroke-width": 3 }));
        svg.append(s("path", { d: `M${rx - 4} ${labY[i]} L${rx + 3} ${y}`, stroke: "#c3cde4", "stroke-width": 1.5, fill: "none" }));
        wrap.append(h("div", { class: "bp-tag", style: { right: bw - rx + 8 + "px", top: labY[i] + "px" } }, h("b", {}, d.text)));
        if (fin) {
          const p = offPct(d, L), c = BAND[band(p)];
          svg.append(s("path", { d: `M${rx + tw / 2} ${yt - 7} l7 7 l-7 7 l-7 -7 z`, fill: c, stroke: "#04060c", "stroke-width": 1.5 }));
          // the gap bar on the right: from where you put it to the true spot
          svg.append(s("line", { x1: rx + tw - 3, x2: gx - 4, y1: yu, y2: yu, stroke: c, "stroke-width": 1.5, "stroke-dasharray": "3 3", opacity: 0.9 }));
          svg.append(s("rect", { x: gx - 4, y: Math.min(yu, yt) - 1, width: 8, height: Math.max(3, Math.abs(yu - yt)) + 2, rx: 4, fill: c }));
          wrap.append(h("div", { class: "bp-tag right", style: { left: gx + 12 + "px", top: labY[i] + "px" } }, h("b", { style: { color: c } }, pctText(p))));
        }
      });
      // the gold line you drag, with its handle on the right side
      if (!fin) {
        const y = yOf(L.cur.v) + rh * 0.04;
        svg.append(s("line", { x1: rx - 8, x2: gx + 34, y1: y, y2: y, stroke: "#e2c07a", "stroke-width": 3.5 }));
        svg.append(s("circle", { cx: gx + 58, cy: y, r: 26, fill: "#1c2a52", stroke: "#e2c07a", "stroke-width": 3 }));
        svg.append(s("path", { d: `M${gx + 58} ${y - 15} l-7 7 h14 z M${gx + 58} ${y + 15} l-7 -7 h14 z`, fill: "#e2c07a" }));
      }
      return wrap;
    },
  };
});
