// title: Ballpark: proposal
// ballpark.html?s=easy|normal|hard|expert|placed|scoring|win|loss  (&t=seconds freezes the finish)
// A tall vertical ruler, low at the bottom. After each place a gap bar joins your mark to the true spot.
// Scoring in words: full credit within 3 % of the line, nothing at 20 %, a bullseye within 1.5 %.
document.head.append(h("style", {}, `
.bp-legend { position: absolute; display: flex; flex-direction: column; gap: 8px; }
.bp-legend div { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; line-height: 18px; font-weight: 600; color: var(--jz-text-2); }
.bp-legend i { width: 14px; height: 14px; border-radius: 4px; flex: none; margin-top: 2px; }
.bp-legend b { color: var(--jz-text); font-weight: 800; }
.bp-legend h4 { font-size: 13px; line-height: 16px; font-weight: 700; color: var(--jz-text-3); }
`));

const LV = {
  easy: { lo: 0, hi: 10, fmtE: (v) => fmt(v), ticks: 10, labelTicks: true, cur: { text: "6.3", v: 6.3 }, line: "Line 1 of 3",
    done: [{ text: "2.4", v: 2.4, you: 2.5 }, { text: "8", v: 8, you: 7.6 }], frac: 0.66 },
  normal: { lo: 0, hi: 1, fmtE: (v) => fmt(v), ticks: 10, cur: { text: "5/12", v: 5 / 12 }, line: "Line 2 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.925 }, { text: "2/11", v: 2 / 11, you: 0.215 }, { text: "0.6", v: 0.6, you: 0.71 }], frac: 0.76 },
  hard: { lo: -100, hi: 100, fmtE: (v) => fmt(v), ticks: 2, cur: { text: "−37.5", v: -37.5 }, line: "Line 2 of 3",
    done: [{ text: "62", v: 62, you: 58 }, { text: "−3/4 of 80", v: -60, you: -52 }, { text: "7 × 11", v: 77, you: 79 }], frac: 0.88 },
  expert: { lo: 0, hi: 10000, fmtE: (v) => fmt(v), ticks: 0, cur: { text: "83 % of 6,000", v: 4980 }, line: "Line 1 of 3",
    done: [{ text: "2¹⁰", v: 1024, you: 1300 }, { text: "√4,000,000", v: 2000, you: 2350 }, { text: "7,500", v: 7500, you: 7420 }], frac: 1 },
};
// the finish: five numbers on the last line, your marks slide onto their true spots
const FIN = {
  win: { lo: 0, hi: 1, fmtE: (v) => fmt(v), ticks: 10, frac: 0.78, line: "Line 3 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.928 }, { text: "2/11", v: 2 / 11, you: 0.2 }, { text: "5/12", v: 5 / 12, you: 0.41 }, { text: "0.6", v: 0.6, you: 0.626 }, { text: "1/8", v: 0.125, you: 0.112 }] },
  loss: { lo: 0, hi: 1, fmtE: (v) => fmt(v), ticks: 10, frac: 0.78, line: "Line 3 of 3",
    done: [{ text: "0.94", v: 0.94, you: 0.81 }, { text: "2/11", v: 2 / 11, you: 0.3 }, { text: "5/12", v: 5 / 12, you: 0.43 }, { text: "0.6", v: 0.6, you: 0.78 }, { text: "1/8", v: 0.125, you: 0.36 }] },
};
const BAND = { bull: "#e2c07a", full: "#3ddc84", part: "#ffb547", none: "#ff5a6e" };
const offPct = (d, L) => (Math.abs(d.you - d.v) / (L.hi - L.lo)) * 100;
const band = (p) => (p <= 1.5 ? "bull" : p <= 3 ? "full" : p < 20 ? "part" : "none");
const credit = (p) => (p <= 3 ? 1 : p >= 20 ? 0 : (20 - p) / 17);
const pctText = (p) => (p < 10 ? p.toFixed(1) : Math.round(p)) + " % off";

page((st, t) => {
  const fin = st === "win" || st === "loss";
  const lvl = fin ? "normal" : st === "placed" || st === "scoring" ? "normal" : st;
  const L = fin ? FIN[st] : LV[lvl] || LV.normal;
  const done = L.done;
  const last = done[done.length - 1];
  const lp = offPct(last, L);
  const drop = fin ? ease(clamp(t / 1.2, 0, 1)) : 0;
  const nFull = done.filter((d) => offPct(d, L) <= 3).length;
  const nBull = done.filter((d) => offPct(d, L) <= 1.5).length;

  let fig;
  if (fin) fig = st === "win"
    ? { label: "Line 3 done", value: `${nFull} of 5`, tone: "gold", working: [h("span", { class: "ok" }, "✓"), `full credit, ${nBull} bullseyes`] }
    : { label: "Line 3 done", value: `${nFull} of 5`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "three past 10 %, one at 20 % or more"] };
  else if (st === "scoring") fig = { label: "How a place scores", value: last.text, working: [`you ${pctText(lp)}:`, h("b", {}, lp <= 1.5 ? "bullseye" : lp <= 3 ? "full credit" : `${Math.round(credit(lp) * 100)} % credit`)] };
  else if (st === "placed") fig = { label: "Just placed", value: last.text, working: [h("b", { style: { color: BAND[band(lp)] } }, pctText(lp)), lp <= 3 ? "full credit" : `${Math.round(credit(lp) * 100)} % credit`] };
  else fig = { label: "Place this number", value: L.cur.text, working: [`Placed ${done.length} of 5, last`, h("b", { style: { color: BAND[band(lp)] } }, pctText(lp))] };

  return {
    name: "Ballpark",
    level: lvl,
    goal: "Place each number",
    chips: [h("span", { class: "chip" }, L.line), h("span", { class: "chip gold" }, `◎ ${fin ? nBull : done.filter((d) => offPct(d, L) <= 1.5).length}`)],
    timer: fin ? (st === "win" ? 0.3 : 0) : 0.66,
    fig,
    dock: () => {
      if (st === "win") return result(true, "All five within 3 %", `${nBull} bullseyes on the last line`, "+188");
      if (st === "loss") return result(false, "One of five in full", "Three part credit, one past 20 %", "+97");
      return h("div", { class: "row" }, h("div", { class: "chip", style: { height: "52px", borderRadius: "12px", padding: "0 14px", fontSize: "15px" } }, `Placed ${done.length} of 5`), h("div", { class: "btn gold" }, "Place"));
    },
    board: (sw, sh) => {
      const bw = sw - 16;
      const rh = Math.round((sh - 30) * L.frac); // the ruler's height grows with the level
      const top = 14, bot = top + rh;
      const rx = Math.round(bw * 0.36), tw = 46; // the ruler's track
      const yOf = (v) => bot - ((v - L.lo) / (L.hi - L.lo)) * rh;
      const svg = s("svg", { width: bw, height: rh + 28, viewBox: `0 0 ${bw} ${rh + 28}` });
      const defs = s("defs", {},
        s("linearGradient", { id: "glass", x1: 0, x2: 1 }, s("stop", { offset: 0, "stop-color": "#dfe6f5" }), s("stop", { offset: 0.5, "stop-color": "#ffffff" }), s("stop", { offset: 1, "stop-color": "#c6cfe2" })),
        s("linearGradient", { id: "fade", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": BAND.part, "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": BAND.part, "stop-opacity": 0.55 })),
        s("linearGradient", { id: "fade2", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": BAND.part, "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": BAND.part, "stop-opacity": 0 })),
      );
      svg.append(defs);
      // the track
      svg.append(s("rect", { x: rx, y: top - 6, width: tw, height: rh + 12, rx: 14, fill: "url(#glass)" }));
      svg.append(s("rect", { x: rx + 4, y: top - 2, width: tw - 8, height: rh + 4, rx: 10, fill: "none", stroke: "#9aa7c4", "stroke-width": 1 }));
      // scoring bands round the last true spot (the scoring page)
      if (st === "scoring") {
        const range = L.hi - L.lo, y = yOf(last.v), px = (p) => (p / 100) * range * (rh / range);
        svg.append(s("rect", { x: rx - 6, y: y - px(20), width: tw + 12, height: px(20) - px(3), fill: "url(#fade)" }));
        svg.append(s("rect", { x: rx - 6, y: y + px(3), width: tw + 12, height: px(20) - px(3), fill: "url(#fade2)" }));
        svg.append(s("rect", { x: rx - 6, y: y - px(3), width: tw + 12, height: px(6), fill: BAND.full, opacity: 0.75 }));
        svg.append(s("rect", { x: rx - 6, y: y - px(1.5), width: tw + 12, height: px(3), fill: BAND.bull }));
        for (const p of [3, 20]) for (const sg of [-1, 1]) svg.append(s("line", { x1: rx - 10, x2: rx + tw + 10, y1: y + sg * px(p), y2: y + sg * px(p), stroke: p === 3 ? BAND.full : BAND.part, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
      }
      // ticks: Easy marks and labels every tenth; the others only mark, and only the ends are labelled
      const n = L.ticks;
      for (let i = 0; i <= n && n > 0; i++) {
        const v = L.lo + ((L.hi - L.lo) * i) / n, y = yOf(v);
        const major = i === 0 || i === n || (n === 10 && i === 5) || n === 2;
        svg.append(s("line", { x1: rx + 6, x2: rx + (major ? 22 : 15), y1: y, y2: y, stroke: "#5b6886", "stroke-width": major ? 2 : 1.2 }));
        if (L.labelTicks && i > 0 && i < n) svg.append(s("text", { x: rx + tw + 10, y: y + 5, "font-size": 14, "font-weight": 700, fill: "#8f9bbf" }, fmt(v)));
      }
      for (const [v, y] of [[L.hi, top], [L.lo, bot]]) svg.append(s("text", { x: rx + tw + 10, y: y + 7, "font-size": 20, "font-weight": 800, fill: "#eef2ff" }, L.fmtE(v)));

      // placed numbers: your mark, the true spot and the gap bar between them, labelled on the left
      const gx = rx - 16;
      // labels sit beside their true spots, pushed apart so two close numbers never overlap
      const labY = new Map();
      const order = done.map((d, i) => ({ i, y: clamp(yOf(d.v), top + 10, bot - 4) })).sort((a, b) => a.y - b.y);
      for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + 36);
      const over = order.length ? order[order.length - 1].y - (bot - 4) : 0;
      if (over > 0) { order[order.length - 1].y -= over; for (let k = order.length - 2; k >= 0; k--) order[k].y = Math.min(order[k].y, order[k + 1].y - 36); }
      for (const o of order) labY.set(o.i, o.y);
      done.forEach((d, i) => {
        const p = offPct(d, L), c = BAND[band(p)];
        const yt = yOf(d.v);
        const yy = yOf(d.you) + (yt - yOf(d.you)) * drop; // at the finish your mark slides onto its true spot
        const y0 = Math.min(yy, yt), y1 = Math.max(yy, yt);
        const isLast = i === done.length - 1 && !fin;
        if (!fin || drop < 1) svg.append(s("rect", { x: gx - 3, y: y0, width: 6, height: Math.max(3, y1 - y0), rx: 3, fill: c, opacity: fin ? 1 - drop * 0.6 : 1 }));
        svg.append(s("line", { x1: rx + 2, x2: rx + tw - 2, y1: yy, y2: yy, stroke: isLast ? "#e2c07a" : "#24304f", "stroke-width": 3 }));
        svg.append(s("path", { d: `M${rx + tw / 2} ${yt - 6} l6 6 l-6 6 l-6 -6 z`, fill: c, stroke: "#04060c", "stroke-width": 1.5 }));
        // the label sits beside the true spot, clear of the others
        const ly = labY.get(i);
        svg.append(s("text", { x: gx - 12, y: ly - 2, "text-anchor": "end", "font-size": 15, "font-weight": 800, fill: "#eef2ff" }, d.text));
        svg.append(s("text", { x: gx - 12, y: ly + 14, "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: c }, p <= 1.5 ? "bullseye" : pctText(p)));
      });

      // the marker you drag, with its handle on the right (not on the finish)
      if (!fin && st !== "scoring" && st !== "placed") {
        const y = yOf(L.cur.v) + rh * 0.035;
        svg.append(s("line", { x1: rx - 6, x2: rx + tw + 50, y1: y, y2: y, stroke: "#e2c07a", "stroke-width": 3 }));
        svg.append(s("circle", { cx: rx + tw + 72, cy: y, r: 22, fill: "#1c2a52", stroke: "#e2c07a", "stroke-width": 3 }));
        svg.append(s("path", { d: `M${rx + tw + 64} ${y - 6} h16 M${rx + tw + 64} ${y} h16 M${rx + tw + 64} ${y + 6} h16`, stroke: "#e2c07a", "stroke-width": 2 }));
      }
      const wrap = h("div", { class: "board", style: { width: bw + "px", height: rh + 28 + "px" } }, svg);
      if (st === "scoring") {
        const lx = rx + tw + 64;
        wrap.append(h("div", { class: "bp-legend", style: { left: lx + "px", width: bw - lx + "px", top: Math.max(0, Math.min(yOf(last.v) - 120, rh - 230)) + "px" } },
          h("h4", {}, "Off by a share of the line"),
          h("div", {}, h("i", { style: { background: BAND.bull } }), h("span", {}, h("b", {}, "1.5 % or less: "), "bullseye, full credit and the bonus")),
          h("div", {}, h("i", { style: { background: BAND.full } }), h("span", {}, h("b", {}, "3 % or less: "), "full credit")),
          h("div", {}, h("i", { style: { background: BAND.part } }), h("span", {}, h("b", {}, "3 to 20 %: "), "credit falls away evenly")),
          h("div", {}, h("i", { style: { background: BAND.none } }), h("span", {}, h("b", {}, "20 % or more: "), "nothing")),
        ));
      }
      return wrap;
    },
  };
});
