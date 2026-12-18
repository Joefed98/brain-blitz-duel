// title: True Colours (mockup)
// captions: {"start": "Five objects round the table, each in its true colour; the first card face down and the rule in one line.", "play-a": "Card 5: a green kite and a white shell. The shell is in its true colour, so the shell is the grab: +9, 0.62 s.", "play-b": "Card 12, eight seconds left: a red shell and a blue key, nothing in its true colour, so the lamp is the grab: its shape and its colour (yellow) are on neither.", "win": "Card 20 grabbed: every object lights in its true colour, streak 20, one slip all round.", "loss": "The third wrong grab on card 15: the shell cracks red (the card showed it blue, a decoy; the red kite was the grab), the table dims, the round ends.", "reveal": "Every card of the round: what was on it, your grab, the right answer and your time.", "clip": "Four Normal cards flip in 8 s: two nothing-matches cards (the reasons light up) and two true-colour cards, each grabbed in under a second.", "easy": "Easy: five objects, two on a card, 3.0 s a card. A yellow shell and a red key: nothing true, so the boot is the grab.", "normal": "Normal: 2.4 s a card. The green key is the grab; grabbing the boot (red on the card) costs 5 and locks you out for 0.6 s.", "hard": "Hard: six objects, three on a card, 2.0 s. Trick card: the green key is upside down, so it does not count; the red kite is the grab.", "expert": "Expert: seven objects, 1.6 s a card. Word card: FISH in pink ink is a pink fish, its true colour, so the fish is the grab."}
// The Speed frame (orange gradient, one big figure, board centred, a slim dock). The board is a round table: the objects sit
// in a ring, each on its own lit coaster in its one true colour; the card flips in the middle. Tap an object to grab it.
//
// The rule. Grab the object that is on the card in its true colour. If none is, grab the object that shares neither its
// shape nor its colour with anything on the card. Trick cards (Hard and Expert): an upside-down object on the card does not
// count at all; a word (Expert) counts as the thing it names, in its ink colour.
//
// The deal (what the server would do from the room seed): every card is drawn with the seeded rng and kept only if exactly
// one object is the right grab; the count is asserted for every card dealt (see games/truecolours.md for the numbers).

// DEAL START
const OBJ = [
  { id: "kite", name: "kite", col: "#ec4351", colName: "red" },
  { id: "boot", name: "boot", col: "#3f7ff2", colName: "blue" },
  { id: "key", name: "key", col: "#2fc36c", colName: "green" },
  { id: "lamp", name: "lamp", col: "#f6cf38", colName: "yellow" },
  { id: "shell", name: "shell", col: "#f3efe6", colName: "white" },
  { id: "umbrella", name: "umbrella", col: "#a066ee", colName: "purple" },
  { id: "fish", name: "fish", col: "#ff74b8", colName: "pink" },
];
const LV = {
  easy: { n: 5, k: 2, win: 3.0, full: 0.9, flip: 0, word: 0, seed: 7101 },
  normal: { n: 5, k: 2, win: 2.4, full: 0.7, flip: 0, word: 0, seed: 7202 },
  hard: { n: 6, k: 3, win: 2.0, full: 0.8, flip: 0.3, word: 0, seed: 7303 },
  expert: { n: 7, k: 3, win: 1.6, full: 0.7, flip: 0.2, word: 0.25, seed: 7404 },
};
const CARDS = 20;
// an item on a card: o = which object's shape, c = which object's colour, flip = upside down (ignored), word = written as a word
function answers(card, n) {
  const eff = card.filter((it) => !it.flip);
  const hit = eff.filter((it) => it.o === it.c).map((it) => it.o);
  if (hit.length) return { kind: "true", set: [...new Set(hit)] };
  const set = [];
  for (let j = 0; j < n; j++) if (!eff.some((it) => it.o === j || it.c === j)) set.push(j);
  return { kind: "none", set };
}
function dealRound(L) {
  const r = rng(L.seed);
  const pickK = (n, k) => { const a = []; while (a.length < k) { const v = Math.floor(r() * n); if (!a.includes(v)) a.push(v); } return a; };
  const cards = [];
  let tries = 0, prev = -1;
  // the kinds are dealt first: exactly half the cards have an object in its true colour, half are odd-one-out cards
  const plan = Array.from({ length: CARDS }, (_, i) => i % 2 === 0);
  for (let i = plan.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [plan[i], plan[j]] = [plan[j], plan[i]]; }
  while (cards.length < CARDS) {
    const wantTrue = plan[cards.length];
    tries++;
    const shapes = pickK(L.n, L.k);
    let cols = pickK(L.n, L.k);
    const card = shapes.map((o, i) => ({ o, c: cols[i], flip: false, word: false }));
    // a true-colour card puts one object in its own colour; the others are never in theirs
    if (wantTrue) { const i = Math.floor(r() * L.k); const j = cols.indexOf(card[i].o); if (j >= 0) { card[j].c = card[i].c; } card[i].c = card[i].o; }
    // trick cards: one item upside down (often in its true colour, the trap), or one item written as a word
    if (L.flip && r() < L.flip) { const i = Math.floor(r() * L.k); card[i].flip = true; if (r() < 0.7) { const j = card.findIndex((x, q) => q !== i && x.c === card[i].o); if (j >= 0) card[j].c = card[i].c; card[i].c = card[i].o; } }
    else if (L.word && r() < L.word) card[Math.floor(r() * L.k)].word = true;
    const okDistinct = new Set(card.map((x) => x.c)).size === L.k;
    const a = answers(card, L.n);
    if (!okDistinct || a.set.length !== 1 || a.kind !== (wantTrue ? "true" : "none") || a.set[0] === prev) continue;
    prev = a.set[0];
    cards.push({ items: card, ans: a.set[0], kind: a.kind, trick: card.some((x) => x.flip) ? "flip" : card.some((x) => x.word) ? "word" : null });
  }
  // the assertion: every card dealt has exactly one right grab
  for (const c of cards) if (answers(c.items, L.n).set.length !== 1) throw new Error("card with more or less than one answer");
  return { cards, tries };
}
// DEAL END
const ROUNDS = {};
const round = (key) => (ROUNDS[key] ||= dealRound(LV[key]));

/* ───────── the objects: each drawn in a 100 × 100 box in one colour, with a dark outline ───────── */
const OL = "rgb(12 10 20 / 0.6)";
function objArt(i, col) {
  const g = s("g", {});
  const st = { fill: col, stroke: OL, "stroke-width": 3.5, "stroke-linejoin": "round", "stroke-linecap": "round" };
  const shade = "rgb(0 0 0 / 0.2)", hi = "rgb(255 255 255 / 0.38)";
  if (i === 0) { // kite with a bowed tail
    g.append(s("path", { d: "M44 4 74 36 44 74 14 36Z", ...st }),
      s("path", { d: "M44 4V74M14 36H74", stroke: OL, "stroke-width": 2.5, fill: "none" }),
      s("path", { d: "M44 4 74 36H44Z", fill: shade }),
      s("path", { d: "M44 74C52 80 50 86 58 88S70 92 76 96", fill: "none", stroke: OL, "stroke-width": 2.5 }),
      s("path", { d: "M52 80l6-3-1 7Z M64 90l6-3-1 7Z", ...st, "stroke-width": 2 }));
  } else if (i === 1) { // boot, side on
    g.append(s("path", { d: "M28 8H60V54L84 63C93 66 95 74 94 84H20C22 62 24 32 28 8Z", ...st }),
      s("path", { d: "M20 84H94V92H20Z", fill: OL }),
      s("path", { d: "M28 8H60V16H27Z", fill: shade }),
      s("path", { d: "M33 24V70", stroke: hi, "stroke-width": 4, fill: "none" }));
  } else if (i === 2) { // key
    g.append(s("path", { d: "M44 44H92V56H86V70H78V56H72V66H64V56H44Z", ...st }),
      s("circle", { cx: 28, cy: 50, r: 20, ...st }),
      s("circle", { cx: 28, cy: 50, r: 7, fill: "rgb(10 12 22)", stroke: OL, "stroke-width": 2 }),
      s("path", { d: "M16 40a14 14 0 0 1 14-8", stroke: hi, "stroke-width": 4, fill: "none" }));
  } else if (i === 3) { // table lamp
    g.append(s("path", { d: "M46 52H54V82H46Z", ...st }),
      s("path", { d: "M26 82H74Q78 82 78 87V92H22V87Q22 82 26 82Z", ...st }),
      s("path", { d: "M32 10H68L84 52H16Z", ...st }),
      s("path", { d: "M68 10 84 52H70L60 10Z", fill: shade }),
      s("path", { d: "M34 18 26 44", stroke: hi, "stroke-width": 4, fill: "none" }));
  } else if (i === 4) { // scallop shell
    g.append(s("path", { d: "M50 90 12 42C24 6 76 6 88 42Z", ...st }),
      s("path", { d: "M38 84H62L58 94H42Z", ...st }),
      s("path", { d: "M50 90 23 24M50 90 37 13M50 90V10M50 90 63 13M50 90 77 24", stroke: OL, "stroke-width": 2.2, fill: "none" }));
  } else if (i === 5) { // umbrella
    g.append(s("path", { d: "M50 50V82Q50 92 40 92Q33 92 32 85", fill: "none", stroke: "#3a3446", "stroke-width": 6 }),
      s("path", { d: "M50 50V82Q50 92 40 92Q33 92 32 85", fill: "none", stroke: OL, "stroke-width": 2 }),
      s("path", { d: "M6 52Q10 12 50 10Q90 12 94 52Q83 44 72 52Q61 44 50 52Q39 44 28 52Q17 44 6 52Z", ...st }),
      s("path", { d: "M50 10Q38 28 28 52M50 10Q62 28 72 52", fill: "none", stroke: OL, "stroke-width": 2 }),
      s("path", { d: "M50 4V10", stroke: OL, "stroke-width": 4 }));
  } else { // fish
    g.append(s("path", { d: "M70 50 94 28V72Z", ...st }),
      s("path", { d: "M8 50C20 24 56 22 74 50C56 78 20 76 8 50Z", ...st }),
      s("path", { d: "M44 30Q52 50 44 70", fill: "none", stroke: OL, "stroke-width": 2.5 }),
      s("circle", { cx: 24, cy: 46, r: 4.5, fill: "rgb(10 12 22)" }),
      s("path", { d: "M30 64Q48 72 64 60", fill: "none", stroke: shade, "stroke-width": 5 }));
  }
  return g;
}
// place object art centred at (cx, cy), size sz, optional rotation
function placeObj(i, col, cx, cy, sz, rot = 0, op = 1) {
  const g = s("g", { transform: `translate(${cx - sz / 2} ${cy - sz / 2}) scale(${sz / 100})${rot ? ` rotate(${rot} 50 50)` : ""}`, opacity: op });
  g.append(objArt(i, col));
  return g;
}

/* ───────── the table ───────── */
function ringPos(n, w, h) {
  // two arcs round the card: the top row bows down at its ends, the bottom row bows up, like seats round a table
  const top = n === 7 ? 4 : 3, bot = n - top;
  const S = Math.min(top === 4 ? 92 : 116, (w - 24) / top - 12, h * 0.23);
  const D = Math.min(h / 2 - S / 2 - 20, S * 0.5 + 122);
  const row = (cnt, y, dir, from) => Array.from({ length: cnt }, (_, j) => {
    const u = cnt === 1 ? 0 : (j / (cnt - 1)) * 2 - 1;
    const span = cnt === top ? (w - 24 - S) / 2 : ((w - 24 - S) / 2) * (cnt === 2 ? 0.55 : 0.72);
    return [w / 2 + u * span, y + dir * Math.abs(u) * S * 0.12];
  });
  return { S, D, pos: [...row(top, h / 2 - D - 4, 1), ...row(bot, h / 2 + D - 4, -1)] };
}
let UID = 0;
// st: { n, k, card (items) | null, face (0..1 flip; 0 = back), bar (0..1 of the card's window left), grab: { i, ok, k (0..1 glow) },
//       why (show the nothing-matches reasons), lock, win, loss: { crack }, float: { i, text, col, o }, rule, note }
function table(st, w, h) {
  const svg = svgEl(w, h, "board");
  svg.style.display = "block";
  const id = "tc" + UID++;
  const { S, D, pos } = ringPos(st.n, w, h);
  const dim = st.loss ? 0.45 : 1;
  svg.append(s("defs", {},
    s("radialGradient", { id: id + "f", cx: "50%", cy: "48%", r: "60%" }, s("stop", { offset: 0, "stop-color": "#3a2016" }), s("stop", { offset: 0.7, "stop-color": "#22120c" }), s("stop", { offset: 1, "stop-color": "#140a07" })),
    ...OBJ.map((o, i) => s("radialGradient", { id: id + "g" + i, cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: 0, "stop-color": o.col, "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": o.col, "stop-opacity": 0 })))));
  // the felt table
  svg.append(s("rect", { x: 2, y: 2, width: w - 4, height: h - 4, rx: 26, fill: `url(#${id}f)`, stroke: st.loss ? "rgb(255 90 110 / 0.7)" : "rgb(255 160 100 / 0.35)", "stroke-width": 2 }));
  svg.append(s("ellipse", { cx: w / 2, cy: h / 2, rx: w / 2 - 20, ry: D, fill: "none", stroke: "rgb(255 170 110 / 0.12)", "stroke-width": 1.5, "stroke-dasharray": "3 6" }));
  // the objects on their coasters
  pos.forEach(([x, y], i) => {
    const o = OBJ[i];
    const isGrab = st.grab && st.grab.i === i;
    const lit = st.win ? 1 : isGrab && st.grab.ok ? st.grab.k : 0;
    const bad = (isGrab && !st.grab.ok) || (st.loss && st.loss.i === i);
    const shake = bad && st.grab && st.grab.shake ? Math.sin(st.grab.shake * 30) * 4 * (1 - st.grab.shake) : 0;
    const g = s("g", { transform: shake ? `translate(${shake} 0)` : null, opacity: st.loss && !bad ? dim : 1 });
    if (lit > 0) g.append(s("circle", { cx: x, cy: y, r: S * 0.82, fill: `url(#${id}g${i})`, opacity: lit }));
    g.append(s("circle", { cx: x, cy: y + 3, r: S * 0.52, fill: "rgb(0 0 0 / 0.4)" }),
      s("circle", { cx: x, cy: y, r: S * 0.52, fill: "#1d1420", stroke: bad ? "#ff5a6e" : lit > 0 ? (isGrab && !st.win ? "#3ddc84" : o.col) : "rgb(255 255 255 / 0.16)", "stroke-width": bad || lit > 0 ? 3.5 : 1.5 }));
    g.append(placeObj(i, o.col, x, y, S * 0.74, 0, st.lockDim && !isGrab ? 0.55 : 1));
    if (bad && (st.loss || st.crack)) {
      g.append(s("path", { d: `M${x - S * 0.3} ${y - S * 0.34}l${S * 0.18} ${S * 0.2}l-${S * 0.06} ${S * 0.14}l${S * 0.2} ${S * 0.12}l${S * 0.04} ${S * 0.22}M${x - S * 0.12} ${y - S * 0.14}l-${S * 0.2} ${S * 0.08}M${x + S * 0.06} ${y + S * 0.12}l${S * 0.22} -${S * 0.12}`, fill: "none", stroke: "#ff3b5c", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(s("circle", { cx: x, cy: y, r: S * 0.52, fill: "rgb(255 59 92 / 0.18)" }));
    }
    svg.append(g);
    // reasons on a nothing-matches card: what each object shares with the card
    if (st.why) {
      const eff = st.card.filter((it) => !it.flip);
      const sh = eff.some((it) => it.o === i), co = eff.some((it) => it.c === i);
      const txt = sh && co ? "shape, colour" : sh ? "shape on card" : co ? "colour on card" : "shares nothing";
      const good = !sh && !co;
      const tw = txt.length * 6.4 + 14;
      const ty = y + S * 0.52 + 2;
      svg.append(s("rect", { x: x - tw / 2, y: ty - 9, width: tw, height: 18, rx: 9, fill: good ? "#16c35b" : "rgb(8 6 12 / 0.85)", stroke: good ? "none" : "rgb(255 255 255 / 0.25)" }),
        s("text", { x, y: ty + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: good ? "#04140a" : "#c9cfe4" }, txt));
    }
  });
  // the card in the middle
  if (st.card !== undefined || st.back) drawCard(svg, st, w, h, S, D);
  if (st.win) {
    svg.append(s("text", { x: w / 2, y: h / 2 - 22, "text-anchor": "middle", "font-size": 46, "font-weight": 900, fill: "#ffb36b", style: "font-stretch:120%" }, String(st.win.streak)),
      s("text", { x: w / 2, y: h / 2 - 2, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffd9b8", "letter-spacing": 1.2 }, "STREAK"));
  }
  // the float over a grab: "+9 · 0.62 s" or "−5"
  if (st.float && st.float.o > 0) {
    const [x, y] = pos[st.float.i];
    const fy = y + S * 0.52 + 2 - (1 - st.float.o) * 8;
    const ww = st.float.text.length * 9 + 18;
    const fx = clamp(x, ww / 2 + 4, w - ww / 2 - 4);
    svg.append(s("g", { opacity: st.float.o },
      s("rect", { x: fx - ww / 2, y: fy - 12, width: ww, height: 24, rx: 12, fill: "rgb(6 6 12 / 0.85)", stroke: st.float.col, "stroke-width": 1.5 }),
      s("text", { x: fx, y: fy + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: st.float.col }, st.float.text)));
  }
  return svg;
}
function drawCard(svg, st, w, h, S, D) {
  const k = st.k, ratio = k === 2 ? 0.6 : 0.48;
  const nl = [].concat(st.rule || st.note || []).length;
  const room = 2 * (D - S * 0.64 - 18) - nl * 18 - (st.lock ? 18 : 0);
  const cw = Math.min(k === 2 ? w * 0.56 : w * 0.66, k === 2 ? 220 : 260, room / ratio);
  const ch = cw * ratio;
  const cx = w / 2, cy = h / 2 - nl * 9 + (st.lock ? 9 : 0);
  const f = st.face ?? 1;
  const sx = Math.abs(Math.cos(Math.PI * f));
  const showFace = f >= 0.5;
  const g = s("g", { transform: `translate(${cx} ${cy}) scale(${Math.max(0.02, sx)} 1) translate(${-cx} ${-cy})` });
  const x0 = cx - cw / 2, y0 = cy - ch / 2;
  g.append(s("rect", { x: x0, y: y0 + 4, width: cw, height: ch, rx: 14, fill: "rgb(0 0 0 / 0.45)" }));
  if (!showFace) {
    g.append(s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "#e8763a", stroke: "#ffc79e", "stroke-width": 2 }),
      s("rect", { x: x0 + 8, y: y0 + 8, width: cw - 16, height: ch - 16, rx: 9, fill: "none", stroke: "rgb(255 236 220 / 0.6)", "stroke-width": 1.5 }));
    for (let i = 0; i < 4; i++) g.append(s("path", { d: `M${cx - 30 + i * 20} ${cy}l8 -12 8 12 -8 12Z`, fill: i % 2 ? "#fff1e3" : "#7a2f10", opacity: 0.9 }));
  } else {
    const lockC = st.lock ? "#ff5a6e" : st.cardOk ? "#3ddc84" : "#ffb36b";
    g.append(s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "#141024", stroke: lockC, "stroke-width": 2.5 }));
    const isz = Math.min(ch * 0.72, (cw - 16) / k - 6);
    st.card.forEach((it, j) => {
      const ix = x0 + 8 + ((cw - 16) / k) * (j + 0.5), iy = cy;
      if (it.word) {
        const t = OBJ[it.o].name.toUpperCase();
        g.append(s("text", { x: ix, y: iy + 7, "text-anchor": "middle", "font-size": Math.min(18, ((cw - 16) / k - 4) / (t.length * 0.74)), "font-weight": 900, fill: OBJ[it.c].col, "letter-spacing": 0.5 }, t));
      } else g.append(placeObj(it.o, OBJ[it.c].col, ix, iy, isz, it.flip ? 180 : 0));
    });
    // the card's window: how long it stays up
    if (st.bar != null) {
      const bw = cw - 28;
      g.append(s("rect", { x: cx - bw / 2, y: y0 + ch - 9, width: bw, height: 4, rx: 2, fill: "rgb(255 255 255 / 0.12)" }),
        s("rect", { x: cx - bw / 2, y: y0 + ch - 9, width: bw * st.bar, height: 4, rx: 2, fill: lockC }));
    }
  }
  svg.append(g);
  const note = st.rule || st.note;
  if (note) {
    const lines = [].concat(note);
    lines.forEach((ln, i) => svg.append(s("text", { x: cx, y: y0 + ch + 22 + i * 17, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: i === 0 ? "#ffe1c8" : "#d7b8a0" }, ln)));
  }
  if (st.lock) svg.append(s("text", { x: cx, y: y0 - 10, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ff8a9a" }, "Locked 0.6 s"));
}

/* ───────── the dock: the round's cards as pips, and the strikes ───────── */
function dockRow(res, cur, strikes) {
  const row = h("div", { class: "tc-dock" });
  const pips = h("div", { class: "tc-pips" });
  for (let i = 0; i < CARDS; i++) {
    const r = res[i];
    pips.append(h("i", { class: r === "ok" ? "ok" : r === "slip" ? "slip" : r === "bad" ? "bad" : i === cur ? "cur" : "" }));
  }
  const sk = h("div", { class: "tc-strk" }, h("span", {}, "Wrong"));
  for (let i = 0; i < 3; i++) sk.append(h("i", { class: i < strikes ? "on" : "" }, i < strikes ? "✕" : ""));
  row.append(pips, sk);
  return row;
}
document.head.append(h("style", {}, `
.tc-dock { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; border-radius: 14px; background: rgb(6 4 8 / 0.5); }
.tc-pips { flex: 1 1 auto; display: grid; grid-template-columns: repeat(${CARDS}, 1fr); gap: 3px; }
.tc-pips i { height: 12px; border-radius: 3px; background: rgb(255 255 255 / 0.13); }
.tc-pips i.ok { background: #3ddc84; } .tc-pips i.slip { background: #ffb547; } .tc-pips i.bad { background: #ff5a6e; }
.tc-pips i.cur { background: transparent; box-shadow: inset 0 0 0 2px #ff8a3d; }
.tc-strk { flex: none; display: flex; align-items: center; gap: 4px; }
.tc-strk span { font-size: 12px; font-weight: 800; color: var(--jz-text-2); text-transform: uppercase; letter-spacing: 0.5px; margin-right: 2px; }
.tc-strk i { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid rgb(255 255 255 / 0.25); display: grid; place-items: center; font-style: normal; font-size: 11px; font-weight: 900; color: #fff; }
.tc-strk i.on { background: #ff5a6e; border-color: #ff5a6e; }
`));

const TC_MOTIF = '<rect x="4" y="7" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
  '<path d="M10.5 9.5 14 14l-3.5 4.5L7 14Z" fill="currentColor"/><circle cx="19" cy="14" r="2.6" fill="currentColor"/>';

// find a card of the kind wanted in a level's deal
function find(key, pred, from = 0) { const R = round(key).cards; for (let i = from; i < R.length; i++) if (pred(R[i], i)) return i; return from; }
const resUpTo = (n, slips = [], bads = []) => Array.from({ length: n }, (_, i) => (bads.includes(i) ? "bad" : slips.includes(i) ? "slip" : "ok"));
const fmt = (x) => x.toFixed(2) + " s";
// a made-up but plausible reaction time for card i (deterministic)
const rt = (i) => 0.48 + ((i * 37) % 29) / 100;

function frame(key, o) {
  const L = LV[key];
  const p = {
    name: "True Colours",
    goal: "True colour on the card? Grab it. If not, grab the odd one out.",
    level: key,
    chips: [h("span", { class: "chip" }, "Card ", h("b", {}, L.win.toFixed(1) + " s"))],
    timer: o.timer ?? 0.6, secs: o.secs,
    best: "182",
    fig: o.fig,
    finish: o.finish,
    board: (w, hgt) => table({ n: L.n, k: L.k, ...o.st }, w, hgt),
    dock: () => [dockRow(o.res || [], o.cur ?? -1, o.strikes || 0)],
  };
  if (o.run) p.run = o.run;
  return p;
}
const figOf = (right, card, last, tone) => ({ value: String(right), unit: "right", sub: [["Card", `${card} / ${CARDS}`], ["Last grab", last]], tone });

// the clip: Normal, four cards of the deal from the first run that holds a nothing-matches card, each flipped, grabbed and banked
function clipState(t) {
  const key = "normal", R = round(key).cards;
  const s0 = find(key, (c, i) => i >= 2 && c.kind === "none" && R[i - 1].kind === "true");
  const first = Math.max(0, s0 - 2);
  const per = 2;
  const ci = Math.min(3, Math.floor(t / per)), lt = t - ci * per;
  const c = R[first + ci];
  const react = [0.62, 0.55, 0.78, 0.58][ci];
  const flipEnd = 0.25;
  const grabAt = flipEnd + react;
  const st = { card: c.items, face: clamp(lt / flipEnd, 0, 1) * 0.5 + 0.5 };
  if (lt < flipEnd) st.face = 0.5 * 0 + lt / flipEnd; // back to face
  st.bar = clamp(1 - (lt - flipEnd) / LV[key].win, 0, 1);
  let right = first + ci, lastT = ci ? fmt([0.62, 0.55, 0.78, 0.58][ci - 1]) : "—";
  if (lt >= grabAt) {
    st.grab = { i: c.ans, ok: true, k: span(lt, grabAt, grabAt + 0.2) };
    st.cardOk = true;
    st.bar = clamp(1 - react / LV[key].win, 0, 1);
    const pts = 7.5 + 2 * clamp((LV[key].win - react) / (LV[key].win - LV[key].full), 0, 1);
    st.float = { i: c.ans, text: `+${Math.round(pts)} · ${fmt(react)}`, col: "#3ddc84", o: clamp(1 - (lt - grabAt - 0.8) / 0.3, 0, 1) };
    if (c.kind === "none") st.why = lt < per - 0.15;
    right++; lastT = fmt(react);
  }
  if (lt > per - 0.2) st.face = 1 - (lt - (per - 0.2)) / 0.4; // starts turning away
  const res = resUpTo(right);
  return frame(key, { st, fig: figOf(right, first + ci + 1, lastT), res, cur: first + ci, timer: lerp(0.78, 0.7, t / 8) });
}

function revealState() {
  const key = "normal", L = LV[key], R = round(key).cards;
  const slip = 8;
  const wrongPick = (() => { const c = R[slip]; for (let j = 0; j < L.n; j++) if (j !== c.ans && c.items.some((it) => it.o === j)) return j; return (c.ans + 1) % L.n; })();
  return {
    name: "True Colours",
    reveal: {
      score: 180, title: "20 of 20", sub: "1 slip, average 0.71 s", mode: "Practice · Normal",
      left: "Fastest 0.48 s · card 4", right: `Slip on card ${slip + 1}`,
      board: (w, hgt) => revealGrid(L, R, slip, wrongPick, w, hgt),
    },
  };
}
function revealGrid(L, R, slip, wrongPick, w, hh) {
  const svg = svgEl(w, hh, "art");
  const cols = 4, rows = Math.ceil(R.length / cols), keyH = 30;
  const gw = (w - 12) / cols, gh = (hh - keyH - 8) / rows;
  svg.append(s("rect", { x: 0, y: 0, width: w, height: hh, fill: "#1a0f0b" }));
  R.forEach((c, i) => {
    const x = 6 + (i % cols) * gw, y = 4 + Math.floor(i / cols) * gh;
    const isSlip = i === slip;
    const cw = gw - 8, chh = Math.min(gh - 30, cw * 0.72);
    svg.append(s("rect", { x: x + 4, y: y + 3, width: cw, height: chh, rx: 7, fill: "#141024", stroke: isSlip ? "#ffb547" : c.kind === "none" ? "rgb(255 179 107 / 0.7)" : "rgb(255 255 255 / 0.22)", "stroke-width": 1.5, "stroke-dasharray": c.kind === "none" ? "4 3" : null }));
    svg.append(s("text", { x: x + 10, y: y + 15, "font-size": 10, "font-weight": 800, fill: "#8f8aa8" }, String(i + 1)));
    const isz = Math.min(chh - 6, cw / 2 - 10);
    c.items.forEach((it, j) => svg.append(placeObj(it.o, OBJ[it.c].col, x + 4 + cw * (j === 0 ? 0.36 : 0.72), y + 3 + chh / 2, isz, it.flip ? 180 : 0)));
    // under the card: your grab, the time; a slip shows your wrong grab struck through, then the right answer
    const ry = y + 3 + chh + (gh - chh - 3) / 2;
    const isz2 = Math.min(22, gh - chh - 8);
    if (isSlip) {
      svg.append(placeObj(wrongPick, OBJ[wrongPick].col, x + 4 + isz2 / 2, ry, isz2, 0, 0.6),
        s("path", { d: `M${x + 4} ${ry + isz2 / 2 - 2}L${x + 4 + isz2} ${ry - isz2 / 2 + 2}`, stroke: "#ff5a6e", "stroke-width": 2.5, "stroke-linecap": "round" }),
        placeObj(c.ans, OBJ[c.ans].col, x + 8 + isz2 * 1.5, ry, isz2),
        s("text", { x: x + gw - 4, y: ry + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#ffb547" }, "1.31"));
    } else {
      svg.append(placeObj(c.ans, OBJ[c.ans].col, x + 4 + isz2 / 2, ry, isz2),
        s("path", { d: `M${x + 10 + isz2} ${ry}l3 3 6-7`, fill: "none", stroke: "#3ddc84", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }),
        s("text", { x: x + gw - 4, y: ry + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: i === 3 ? "#e2c07a" : "#d8dcef" }, i === 3 ? "0.48" : rt(i).toFixed(2)));
    }
  });
  // key
  const ky = hh - keyH / 2 - 2;
  svg.append(s("line", { x1: 10, x2: w - 10, y1: hh - keyH - 4, y2: hh - keyH - 4, stroke: "rgb(255 255 255 / 0.12)" }),
    s("rect", { x: 10, y: ky - 7, width: 20, height: 13, rx: 3, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.5 }),
    s("text", { x: 36, y: ky + 4, "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "true colour"),
    s("rect", { x: w * 0.36, y: ky - 7, width: 20, height: 13, rx: 3, fill: "none", stroke: "#ffb36b", "stroke-width": 1.5, "stroke-dasharray": "4 3" }),
    s("text", { x: w * 0.36 + 26, y: ky + 4, "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "odd one out"),
    s("text", { x: w - 10, y: ky + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "seconds to grab"));
  return svg;
}

page({
  kind: "puzzle",
  cat: "speed",
  motif: TC_MOTIF,
  render(state, t) {
    if (state === "clip") return clipState(t);
    if (state === "reveal") return revealState();
    const key = isLevel(state) ? state : "normal", L = LV[key], R = round(key).cards;
    if (state === "start") {
      return frame(key, { timer: 1, st: { card: null, back: true, face: 0, rule: ["True colour on the card? Grab it.", "None? Grab the one that shares nothing."] }, fig: figOf(0, 1, "—"), res: [], cur: 0 });
    }
    if (state === "play-a") {
      const i = find(key, (c) => c.kind === "true", 4), c = R[i];
      return frame(key, { timer: 0.74, st: { card: c.items, bar: 0.74, cardOk: true, grab: { i: c.ans, ok: true, k: 1 }, float: { i: c.ans, text: "+9 · 0.62 s", col: "#3ddc84", o: 1 } }, fig: figOf(i + 1, i + 1, "0.62 s"), res: resUpTo(i + 1), cur: i });
    }
    if (state === "play-b") {
      const i = find(key, (c) => c.kind === "none", 11), c = R[i];
      return frame(key, { timer: 0.12, secs: 8, st: { card: c.items, bar: 0.7, cardOk: true, grab: { i: c.ans, ok: true, k: 1 }, why: true, float: null, note: "Nothing in its true colour" }, fig: figOf(i, i + 1, "0.58 s"), res: resUpTo(i, [5]), cur: i, strikes: 1 });
    }
    if (state === "win") {
      return frame(key, { timer: 0.18, st: { win: { streak: 20 }, back: false }, finish: "win", fig: figOf(20, 20, "0.55 s", "gold"), res: resUpTo(20, [8]), strikes: 1, run: { win: true, title: "20 of 20 right", sub: "1 slip, average 0.71 s", score: "180", y: 0.58 } });
    }
    if (state === "loss") {
      const i = find(key, (c) => c.kind === "true", 10), c = R[i];
      const wrong = c.items.find((it) => it.o !== c.ans) ? c.items.find((it) => it.o !== c.ans).o : (c.ans + 1) % L.n;
      return frame(key, { timer: 0.07, secs: 5, st: { card: c.items, bar: 0.4, lock: true, loss: { i: wrong }, crack: true, grab: { i: wrong, ok: false } }, finish: "loss", fig: figOf(i - 2, i + 1, "−5", "bad"), res: resUpTo(i + 1, [], [3, 7, i]), cur: i, strikes: 3, run: { win: false, title: "Third wrong grab", sub: `the ${OBJ[c.items.find((it) => it.o === wrong).c].colName} ${OBJ[wrong].name} was a decoy`, score: "65", y: 0.1 } });
    }
    // levels
    if (key === "easy") {
      const i = find(key, (c) => c.kind === "none", 2), c = R[i];
      return frame(key, { timer: 0.86, st: { card: c.items, bar: 0.55 }, fig: figOf(i, i + 1, "0.74 s"), res: resUpTo(i), cur: i });
    }
    if (key === "normal") {
      const i = find(key, (c) => c.kind === "true", 7), c = R[i];
      const wrong = c.items.find((it) => it.o !== c.ans).o;
      return frame(key, { timer: 0.62, st: { card: c.items, bar: 0.6, lock: true, lockDim: true, grab: { i: wrong, ok: false, shake: 0.35 }, crack: false, float: { i: wrong, text: "−5", col: "#ff5a6e", o: 1 } }, fig: figOf(i, i + 1, "0.66 s"), res: resUpTo(i), cur: i, strikes: 1 });
    }
    if (key === "hard") {
      const i = find(key, (c) => c.trick === "flip" && c.items.some((it) => it.flip && it.o === it.c)), c = R[i];
      return frame(key, { timer: 0.55, st: { card: c.items, bar: 0.5, note: ["Upside down? It does not count:", `the ${OBJ[c.ans].name} is the grab.`] }, fig: figOf(i, i + 1, "0.81 s"), res: resUpTo(i, [2]), cur: i, strikes: 1 });
    }
    const i = find(key, (c) => c.trick === "word"), c = R[i];
    return frame(key, { timer: 0.5, st: { card: c.items, bar: 0.45, note: ["A word is the thing it names,", "in the colour of its ink."] }, fig: figOf(i, i + 1, "0.69 s"), res: resUpTo(i, [1]), cur: i, strikes: 1 });
  },
});
