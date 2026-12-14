// title: Hanoi (mockup)
// Hanoi, option A (a new stamp): every ring starts scattered over the plain posts, none on the gold post, and the
// whole tower goes onto the gold post. Four posts at every level: with three posts a start with no ring on gold needs
// 256 to 4,095 moves (9 to 12 rings), so option A moves Hard and Expert from three posts to four. Deals and par were
// found offline by a breadth-first search over every placement (4^rings states); each path below is a shortest one,
// one string per state, the post of ring 1 (smallest) first.
const DEALS = {"easy":{"rings":7,"par":21,"path":["2021011","2321011","2320011","1320011","1300011","0300011","0300021","0200021","0200023","3200023","3210023","3110023","1110023","1110033","1112033","1112333","0112333","0113333","0213333","0233333","0333333","3333333"]},"normal":{"rings":9,"par":33,"path":["002112011","002312011","003312011","003322011","001322011","001222011","301222011","302222011","322222011","222222011","222222311","222222301","222222001","222222003","222222103","222222133","222222333","022222333","032222333","031222333","011222333","111222333","111322333","111302333","111002333","111003333","111203333","111233333","011233333","011333333","021333333","023333333","033333333","333333333"]},"hard":{"rings":10,"par":41,"path":["1100201022","2100201022","2000201022","2000203022","0000203022","0000303022","0000303012","0000203012","0000201012","0000101012","0000101013","0000301013","0000302013","0000202013","0000202033","3000202033","3000102033","3200102033","3210102033","3110102033","1110102033","1113102033","1113122033","1112122033","1112122333","1113122333","1113102333","1110102333","1110103333","1112103333","1112133333","2112133333","2012133333","0012133333","0022133333","0022333333","0012333333","0013333333","2013333333","2033333333","2333333333","3333333333"]},"expert":{"rings":12,"par":60,"path":["102001210102","132001210102","130001210102","100001210102","000001210102","000003210102","000003110102","000001110102","000001110103","000003110103","300003110103","300003210103","310003210103","110003210103","110002210103","112002210103","112302210103","113302210103","113322210103","110322210103","110222210103","112222210103","012222210103","022222210103","222222210103","222222230103","222222231103","222222211103","222222211133","222222231133","222222230133","222222200133","222222200333","222222210333","222222213333","222222233333","022222233333","012222233333","112222233333","113222233333","113022233333","213022233333","210022233333","200022233333","000022233333","000032233333","000031233333","000011233333","000011333333","000021333333","200021333333","200023333333","210023333333","110023333333","110033333333","112033333333","112333333333","012333333333","013333333333","033333333333","333333333333"]}};
const POSTS = 4, GOLD = 3;
// ring colours, smallest to largest (sampled evenly for fewer rings)
const HUES = ["#ff5a6e", "#ff8a3d", "#ffc23d", "#c6e04a", "#4fd67a", "#2ed3b7", "#29b6f6", "#4f7dff", "#8e6bff", "#c15cf0", "#f05ca8", "#e9edf5"];
const ringHue = (d, n) => HUES[Math.round((d * (HUES.length - 1)) / Math.max(1, n - 1))];
const stateOf = (str) => [...str].map(Number);
const stacks = (st) => { const p = Array.from({ length: POSTS }, () => []); for (let d = st.length - 1; d >= 0; d--) p[st[d]].push(d); return p; };

function tower(level, st, t, opts, w, hgt) {
  const D = DEALS[level];
  const n = D.rings;
  const baseH = 30, pad = 10;
  // ring height from the tallest level, so each level's board is its own height round the same centre
  const rh = Math.floor(clamp((hgt - 2 * pad - baseH) / (12 + 3), 16, 32));
  const bw = Math.min(w - 20, 400);
  const bh = rh * (n + 3) + baseH;
  const slot = bw / POSTS;
  const maxW = slot * 0.94, minW = slot * 0.34;
  const ringW = (d) => minW + ((maxW - minW) * d) / Math.max(1, n - 1);
  const baseY = bh - baseH;
  const postTop = baseY - rh * (n + 0.9);
  const defs = s("defs", {},
    s("linearGradient", { id: "wood", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#a8713f" }), s("stop", { offset: 0.18, "stop-color": "#8a5a30" }), s("stop", { offset: 1, "stop-color": "#4a2c14" })),
    s("linearGradient", { id: "rod", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#5c3a1c" }), s("stop", { offset: 0.45, "stop-color": "#c08a55" }), s("stop", { offset: 1, "stop-color": "#4d2f15" })),
    s("linearGradient", { id: "goldRod", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#8a6420" }), s("stop", { offset: 0.45, "stop-color": "#fff0bf" }), s("stop", { offset: 1, "stop-color": "#9c7428" })),
    s("linearGradient", { id: "goldPlate", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffe6a3" }), s("stop", { offset: 1, "stop-color": "#b48a38" })),
    s("radialGradient", { id: "goldGlow", cx: "50%", cy: "100%", r: "70%" }, s("stop", { offset: 0, "stop-color": "#e2c07a", "stop-opacity": 0.32 }), s("stop", { offset: 1, "stop-color": "#e2c07a", "stop-opacity": 0 })),
    s("linearGradient", { id: "gloss", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.05 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.25 })),
  );
  const g = svgBoard(bw, bh, defs);
  const px = (p) => slot * (p + 0.5);
  // the gold post's light on the table
  g.append(s("rect", { x: slot * GOLD, y: postTop - rh, width: slot, height: baseY - postTop + rh, fill: "url(#goldGlow)" }));
  // the base: a lit wooden plank with a front edge, the gold post on a gold plate
  g.append(
    s("rect", { x: 2, y: baseY + 3, width: bw - 4, height: baseH - 3, rx: 7, fill: "rgb(0 0 0 / 0.45)" }),
    s("rect", { x: 0, y: baseY, width: bw, height: baseH - 4, rx: 7, fill: "url(#wood)" }),
    s("rect", { x: 1, y: baseY + 1, width: bw - 2, height: 2, rx: 1, fill: "rgb(255 220 170 / 0.4)" }),
    s("rect", { x: slot * GOLD + 6, y: baseY - 4, width: slot - 12, height: 10, rx: 5, fill: "url(#goldPlate)", stroke: "#7a5a1c", "stroke-width": 1 }),
  );
  for (let p = 0; p < POSTS; p++) {
    const gold = p === GOLD;
    g.append(s("rect", { x: px(p) - 5, y: postTop, width: 10, height: baseY - postTop + 2, rx: 5, fill: gold ? "url(#goldRod)" : "url(#rod)" }));
    if (gold) g.append(pipStar(px(p), postTop - 12, 7));
  }
  const pegs = stacks(st);
  const ring = (d, x, y, { dim = 0, goldK = 0 } = {}) => {
    const rw = ringW(d), hh = rh - 4;
    const col = goldK > 0 ? "#e2c07a" : ringHue(d, n);
    return s("g", { opacity: 1 - dim * 0.62 },
      s("rect", { x: x - rw / 2 + 1, y: y + 3, width: rw, height: hh, rx: hh / 2, fill: "rgb(0 0 0 / 0.35)" }),
      s("rect", { x: x - rw / 2, y, width: rw, height: hh, rx: hh / 2, fill: col, stroke: goldK > 0 ? "#fff1c4" : "rgb(0 0 0 / 0.25)", "stroke-width": goldK > 0 ? 1.5 : 1 }),
      s("rect", { x: x - rw / 2, y, width: rw, height: hh, rx: hh / 2, fill: "url(#gloss)" }),
      s("rect", { x: x - rw / 2 + hh * 0.5, y: y + 3, width: rw - hh, height: Math.max(2, hh * 0.16), rx: 2, fill: "rgb(255 255 255 / 0.55)" }),
    );
  };
  const lifted = opts.lift; // { d, from, to }
  for (let p = 0; p < POSTS; p++) {
    pegs[p].forEach((d, k) => {
      if (lifted && d === lifted.d) return;
      const y = baseY - (k + 1) * rh + 2;
      const onGold = p === GOLD;
      let goldK = 0, dim = 0;
      if (opts.win) goldK = t >= 0.15 + k * 0.08 ? 1 : 0;
      if (opts.loss && !onGold) dim = span(t, 0.2, 0.7);
      g.append(ring(d, px(p), y, { goldK, dim }));
    });
  }
  if (lifted) {
    const k = pegs[lifted.to].length;
    const ly = postTop - rh * 1.6;
    const ty = baseY - (k + 1) * rh + 2;
    // drop guide: dashed arc from the floating ring to its landing spot, the landing slot outlined
    g.append(s("path", { d: `M${px(lifted.from)} ${ly + rh / 2} Q ${(px(lifted.from) + px(lifted.to)) / 2} ${ly - rh * 0.9} ${px(lifted.to)} ${ly + rh / 2} L ${px(lifted.to)} ${ty - 4}`, fill: "none", stroke: "var(--jz-cyan)", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: 0.9 }));
    const rw = ringW(lifted.d);
    g.append(s("rect", { x: px(lifted.to) - rw / 2, y: ty, width: rw, height: rh - 4, rx: (rh - 4) / 2, fill: "rgb(34 228 255 / 0.12)", stroke: "var(--jz-cyan)", "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
    g.append(ring(lifted.d, px(lifted.from), ly));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (opts.win && t >= 1.2) wrap.append(h("div", { class: "banner", style: { top: `${(postTop / bh) * 100}%`, background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.2, 1.5) } }, "Tower complete", h("small", {}, `${n} rings on gold in ${D.par} moves, par`)));
  if (opts.loss && t >= 0.7) wrap.append(h("div", { class: "banner", style: { top: `${(postTop / bh) * 100 + 4}%`, background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.7, 1) } }, "6 moves from done", h("small", { style: { color: "#ffd0d6" } }, "Time ran out")));
  return wrap;
}
// a small gold star over the gold post: the goal
function pipStar(x, y, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push(`${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`); }
  return s("polygon", { points: pts.join(" "), fill: "#e2c07a", stroke: "#fff1c4", "stroke-width": 1 });
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const D = DEALS[level];
  const n = D.rings;
  let st, opts = {}, moves = 0;
  if (state === "win") { st = new Array(n).fill(GOLD); opts.win = true; moves = D.par; }
  else if (state === "loss") { moves = D.par - 6 + 9; st = stateOf(D.path[D.par - 6]); opts.loss = true; }
  else if (state === "start") { st = stateOf(D.path[0]); }
  else {
    moves = 3;
    st = stateOf(D.path[3]);
    const nx = stateOf(D.path[4]);
    const d = st.findIndex((p, i) => p !== nx[i]);
    opts.lift = { d, from: st[d], to: nx[d] };
  }
  const onGold = (() => { let k = 0; for (let d = n - 1; d >= 0 && st[d] === GOLD; d--) k++; return k; })();
  return {
    name: "Hanoi",
    level,
    goal: "Move every ring onto the gold post",
    timer: state === "loss" ? 0 : state === "win" ? 0.38 : 0.7,
    info: [h("span", { class: "chip" }, "Moves ", h("b", {}, moves)), h("span", { class: "chip gold" }, "Par ", h("b", {}, D.par)), h("span", { class: "chip" }, "Home ", h("b", {}, `${onGold} / ${n}`))],
    board: (w, hh) => tower(level, st, t, opts, w, hh),
    dock: () => state === "win" ? result(true, "Tower complete", `${D.par} moves, par`, "+193")
      : state === "loss" ? result(false, "Out of time", "6 moves from done", "+104")
      : undoReset(),
  };
});
