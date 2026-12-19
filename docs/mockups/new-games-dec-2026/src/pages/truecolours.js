// title: True Colours (mockup)
// captions: {"start": "A walnut-and-felt table: the card up top, the five illustrated objects in two rows in the thumb's reach (the dashed arc).", "play-a": "Card 5: the shell is on the card in white, its true colour; grabbed in 0.62 s, the streak reaches 5 for \u00d72.", "play-b": "Card 12, eight seconds left: nothing in its true colour, so the lamp (shares nothing) is the grab; streak \u00d73.", "win": "Card 20 grabbed: the card turns to gold foil, every object lights in its true colour, one slip all round.", "loss": "The third wrong grab: the token cracks red, the streak is lost, the table dims and its rim turns red.", "reveal": "Every card of the round: what was on it, the right grab, your time and the streak multiplier it earned.", "clip": "The first four Normal cards flip in 8 s, a nothing-matches card among them; at the third right grab the streak turns \u00d72 and pays double.", "easy": "Easy: five objects, two on a card, 3.0 s a card; a nothing-matches card.", "normal": "Normal: 2.4 s a card. A wrong grab costs 5, locks you out for 0.6 s and breaks the \u00d73 streak.", "hard": "Hard: six objects, three on a card, 2.0 s. Trick card: an upside-down object does not count.", "expert": "Expert: seven objects, 1.6 s a card. Word card: a word is the thing it names, in its ink colour."}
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


/* ───────── round 3: our own illustrated objects ─────────
   Each object is drawn in a 100 × 100 box in any of the seven colours: an ink outline, a lit body gradient (light top
   left, deep bottom right), a hatched shadow side and a painted highlight, so they read like hand-inked stickers but stay
   one bold colour at a glance. The gradients live once in a hidden defs svg (three per colour), shared by every board. */
const INK = "#1a0f1c";
function mix(a, b, f) {
  const p = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, "0")).join("");
}
const tone = (c) => ({ lt: mix(c, "#ffffff", 0.5), md: c, dk: mix(c, "#120818", 0.42), dd: mix(c, "#120818", 0.62) });
(function sharedDefs() {
  const d = s("defs", {});
  OBJ.forEach((o, ci) => {
    const T = tone(o.col);
    d.append(
      s("linearGradient", { id: `tcd${ci}`, x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, s("stop", { offset: 0, "stop-color": T.lt }), s("stop", { offset: 0.45, "stop-color": T.md }), s("stop", { offset: 1, "stop-color": T.dk })),
      s("linearGradient", { id: `tcv${ci}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": T.lt }), s("stop", { offset: 0.5, "stop-color": T.md }), s("stop", { offset: 1, "stop-color": T.dk })),
      s("linearGradient", { id: `tch${ci}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": T.lt }), s("stop", { offset: 0.4, "stop-color": T.md }), s("stop", { offset: 1, "stop-color": T.dk })),
      s("radialGradient", { id: `tcg${ci}` }, s("stop", { offset: 0, "stop-color": o.col, "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": o.col, "stop-opacity": 0 })),
    );
  });
  d.append(
    s("radialGradient", { id: "tcFelt", cx: "50%", cy: "30%", r: "80%" }, s("stop", { offset: 0, "stop-color": "#5a2418" }), s("stop", { offset: 0.45, "stop-color": "#3a140e" }), s("stop", { offset: 1, "stop-color": "#170706" })),
    s("linearGradient", { id: "tcWood", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#6b4126" }), s("stop", { offset: 0.5, "stop-color": "#3d2112" }), s("stop", { offset: 1, "stop-color": "#24120a" })),
    s("linearGradient", { id: "tcGold", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff0c2" }), s("stop", { offset: 0.35, "stop-color": "#e2c07a" }), s("stop", { offset: 0.7, "stop-color": "#a8843e" }), s("stop", { offset: 1, "stop-color": "#f3dc9c" })),
    s("linearGradient", { id: "tcFace", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#22193a" }), s("stop", { offset: 1, "stop-color": "#110c1f" })),
    s("linearGradient", { id: "tcBack", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ff9a52" }), s("stop", { offset: 0.5, "stop-color": "#e8682a" }), s("stop", { offset: 1, "stop-color": "#a83a12" })),
    s("linearGradient", { id: "tcSheen", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0.25, "stop-color": "#fff", "stop-opacity": 0 }), s("stop", { offset: 0.42, "stop-color": "#fff", "stop-opacity": 0.14 }), s("stop", { offset: 0.55, "stop-color": "#fff", "stop-opacity": 0 })),
    s("radialGradient", { id: "tcToken", cx: "40%", cy: "32%", r: "70%" }, s("stop", { offset: 0, "stop-color": "#3a2c44" }), s("stop", { offset: 0.7, "stop-color": "#1d1424" }), s("stop", { offset: 1, "stop-color": "#120b17" })),
    s("radialGradient", { id: "tcSpot", cx: "50%", cy: "0%", r: "90%" }, s("stop", { offset: 0, "stop-color": "#ffd9a8", "stop-opacity": 0.22 }), s("stop", { offset: 1, "stop-color": "#ffd9a8", "stop-opacity": 0 })),
    s("radialGradient", { id: "tcVig", cx: "50%", cy: "50%", r: "72%" }, s("stop", { offset: 0.6, "stop-color": "#000", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.55 })),
    s("filter", { id: "tcNoise", x: 0, y: 0, width: "100%", height: "100%" }, s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.9, numOctaves: 2, seed: 3 }), s("feColorMatrix", { values: "0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 0.5 0" })),
    s("filter", { id: "tcBlur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 4 })),
    s("filter", { id: "tcSoft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 1.6 })),
  );
  const holder = s("svg", { width: 0, height: 0, style: "position:absolute;width:0;height:0;overflow:hidden", "aria-hidden": "true" }, d);
  document.body.append(holder);
})();
const ciOf = (col) => Math.max(0, OBJ.findIndex((o) => o.col === col));
function hatch(d, n, x0, y0, dx, dy, len, col) { let p = ""; for (let i = 0; i < n; i++) p += `M${x0 + i * dx} ${y0 + i * dy}l${len} ${-len}`; return s("path", { d: p, stroke: col, "stroke-width": 1.6, "stroke-linecap": "round", fill: "none", opacity: 0.55 }); }
function objArt(i, col) {
  const ci = ciOf(col), T = tone(col), g = s("g", {});
  const line = { stroke: INK, "stroke-width": 3.6, "stroke-linejoin": "round", "stroke-linecap": "round" };
  const D = `url(#tcd${ci})`, V = `url(#tcv${ci})`, H = `url(#tch${ci})`;
  const hi = (d, w = 4) => s("path", { d, stroke: "#fff", "stroke-width": w, "stroke-linecap": "round", fill: "none", opacity: 0.7 });
  if (i === 0) { // kite: four panels lit from the top left, wooden spars, a tail with bows
    g.append(
      s("path", { d: "M50 4 16 38 50 38Z", fill: T.lt }), s("path", { d: "M50 4 84 38 50 38Z", fill: T.md }),
      s("path", { d: "M16 38 50 76 50 38Z", fill: T.md }), s("path", { d: "M84 38 50 76 50 38Z", fill: T.dk }),
      hatch(null, 4, 58, 62, 6, -5, 7, T.dd),
      s("path", { d: "M50 4 84 38 50 76 16 38Z", fill: "none", ...line }),
      s("path", { d: "M50 6V74M18 38H82", stroke: "#f0d7a6", "stroke-width": 2.6, fill: "none" }),
      s("path", { d: "M50 6V74M18 38H82", stroke: INK, "stroke-width": 0.9, fill: "none", opacity: 0.6 }),
      hi("M44 14 28 31"),
      s("path", { d: "M50 76C56 82 48 88 58 90S68 96 78 95", fill: "none", stroke: INK, "stroke-width": 2.2 }),
      s("path", { d: "M54 84l7-4 0 8Z M54 84l-7-4 0 8Z", fill: T.lt, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }),
      s("path", { d: "M70 94l6-5 1 8Z M70 94l-6-4 1 7Z", fill: T.lt, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }));
  } else if (i === 1) { // wellington boot: lit shaft, dark opening, a tread sole, a shine on the toe
    g.append(
      s("path", { d: "M30 9H62Q65 9 65 13V53Q65 58 70 59L84 63Q95 66 95 78V85H23Q21 60 26 14Q27 9 30 9Z", fill: H, ...line }),
      s("ellipse", { cx: 47, cy: 11.5, rx: 15, ry: 3.6, fill: T.dd, stroke: INK, "stroke-width": 2 }),
      s("path", { d: "M58 16V54Q58 62 66 64L82 69Q90 72 91 80H70Z", fill: T.dk, opacity: 0.55 }),
      hatch(null, 4, 72, 82, 5, 0, 6, T.dd),
      s("path", { d: "M21 85H96V91Q96 95 92 95H25Q21 95 21 91Z", fill: "#2a2030", ...line, "stroke-width": 3 }),
      s("path", { d: "M30 90h6M42 90h6M54 90h6M66 90h6M78 90h6", stroke: "#4a3d55", "stroke-width": 2 }),
      s("rect", { x: 33, y: 22, width: 8, height: 5, rx: 2, fill: T.dd, stroke: INK, "stroke-width": 1.5 }),
      hi("M33 32Q31 52 33 74", 4.5), s("ellipse", { cx: 84, cy: 70, rx: 5, ry: 2.4, fill: "#fff", opacity: 0.55, transform: "rotate(-15 84 70)" }));
  } else if (i === 2) { // old key: a bow with a clover hole, a collar, a shaft with a bright band, a toothed bit
    g.append(
      s("path", { d: "M44 44H92V56H90V72H80V64H74V72H66V56H44Z", fill: V, ...line }),
      s("rect", { x: 41, y: 40, width: 8, height: 20, rx: 3, fill: T.md, ...line, "stroke-width": 3 }),
      s("path", { d: "M50 47.5H88", stroke: "#fff", "stroke-width": 2.4, opacity: 0.6, "stroke-linecap": "round" }),
      s("circle", { cx: 25, cy: 50, r: 20, fill: D, ...line }),
      s("path", { d: "M25 42a4 4 0 0 1 4 4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1 4-4 4 4 0 0 1 4-4Z", fill: "#120a18", stroke: INK, "stroke-width": 1.5 }),
      s("circle", { cx: 25, cy: 50, r: 14.5, fill: "none", stroke: T.dk, "stroke-width": 1.6, opacity: 0.8 }),
      hi("M12 42a15 15 0 0 1 12-9", 4), s("circle", { cx: 37, cy: 60, r: 2, fill: "#fff", opacity: 0.5 }));
  } else if (i === 3) { // table lamp: a pleated shade glowing underneath, a turned stem and base
    g.append(
      s("ellipse", { cx: 50, cy: 60, rx: 30, ry: 9, fill: "#fff2c4", opacity: 0.55, filter: "url(#tcSoft)" }),
      s("path", { d: "M46 52H54V80H46Z", fill: H, ...line, "stroke-width": 3 }),
      s("circle", { cx: 50, cy: 66, r: 5, fill: T.md, ...line, "stroke-width": 2.6 }),
      s("path", { d: "M24 81H76Q80 81 80 86V91H20V86Q20 81 24 81Z", fill: V, ...line }),
      s("path", { d: "M32 9H68L85 52H15Z", fill: H, ...line }),
      s("path", { d: "M40 10 34 51M50 10V51M60 10 66 51", stroke: T.dk, "stroke-width": 1.6, opacity: 0.7 }),
      s("path", { d: "M68 10 85 52H72L62 10Z", fill: T.dd, opacity: 0.45 }),
      s("path", { d: "M17 50H83", stroke: "#fff3c8", "stroke-width": 2.5, opacity: 0.8 }),
      hi("M33 17 24 43", 4.5));
  } else if (i === 4) { // scallop shell: ribbed fan, alternate ribs in shade, ears at the hinge
    const ribs = [[12, 44, 22, 22], [22, 22, 36, 12], [36, 12, 50, 9], [50, 9, 64, 12], [64, 12, 78, 22], [78, 22, 88, 44]];
    ribs.forEach(([x1, y1, x2, y2], j) => g.append(s("path", { d: `M50 88L${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 6} ${x2} ${y2}Z`, fill: j % 2 ? T.dk : j < 3 ? T.lt : T.md })));
    g.append(
      s("path", { d: "M50 88 12 44Q14 35 22 22Q28 14 36 12Q43 7 50 9Q57 7 64 12Q72 14 78 22Q86 35 88 44Z", fill: "none", ...line }),
      s("path", { d: "M50 88 22 22M50 88 36 12M50 88V9M50 88 64 12M50 88 78 22", stroke: INK, "stroke-width": 1.8, fill: "none", opacity: 0.75 }),
      s("path", { d: "M36 82H64L60 94H40Z", fill: T.md, ...line, "stroke-width": 3 }),
      hi("M24 34Q30 22 40 17", 4));
  } else if (i === 5) { // umbrella: four lit gores with a scalloped hem, a tip and a hooked handle
    g.append(
      s("path", { d: "M50 50V82Q50 93 40 93Q32 93 31 85", fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }),
      s("path", { d: "M50 50V82Q50 93 40 93Q32 93 31 85", fill: "none", stroke: "#6b4a34", "stroke-width": 4.2, "stroke-linecap": "round" }),
      s("path", { d: "M6 52Q8 14 50 10Q28 28 28 52Q17 44 6 52Z", fill: T.lt }),
      s("path", { d: "M28 52Q28 28 50 10Q50 30 50 52Q39 44 28 52Z", fill: T.md }),
      s("path", { d: "M50 52Q50 30 50 10Q72 28 72 52Q61 44 50 52Z", fill: T.dk }),
      s("path", { d: "M72 52Q72 28 50 10Q92 14 94 52Q83 44 72 52Z", fill: T.md }),
      s("path", { d: "M6 52Q10 12 50 10Q90 12 94 52Q83 44 72 52Q61 44 50 52Q39 44 28 52Q17 44 6 52Z", fill: "none", ...line }),
      s("path", { d: "M50 10Q28 28 28 52M50 10V52M50 10Q72 28 72 52", fill: "none", stroke: INK, "stroke-width": 1.8, opacity: 0.8 }),
      s("path", { d: "M50 3V10", stroke: INK, "stroke-width": 4.5, "stroke-linecap": "round" }),
      hi("M14 40Q18 24 32 17", 4));
  } else { // fish: a lit body with a pale belly, scales, a striped tail, a bright eye
    g.append(
      s("path", { d: "M70 50 94 27Q98 50 94 73Z", fill: T.md, ...line }),
      s("path", { d: "M80 40 92 32M80 60 92 68M82 50H95", stroke: T.dk, "stroke-width": 2, opacity: 0.8 }),
      s("path", { d: "M36 28Q46 12 60 24Z", fill: T.dk, ...line, "stroke-width": 3 }),
      s("path", { d: "M8 50C20 23 56 21 74 50C56 79 20 77 8 50Z", fill: V, ...line }),
      s("path", { d: "M14 56C30 70 54 70 68 56C54 74 22 74 14 56Z", fill: T.lt, opacity: 0.75 }),
      s("path", { d: "M46 36a5 5 0 0 1 0 9M54 36a5 5 0 0 1 0 9M50 45a5 5 0 0 1 0 9M58 45a5 5 0 0 1 0 9M62 37a5 5 0 0 1 0 9", stroke: T.dk, "stroke-width": 1.8, fill: "none" }),
      s("path", { d: "M36 32Q44 50 36 68", fill: "none", stroke: INK, "stroke-width": 2.4 }),
      s("circle", { cx: 23, cy: 46, r: 6, fill: "#fff", stroke: INK, "stroke-width": 2 }),
      s("circle", { cx: 24, cy: 46, r: 3.2, fill: "#0b0710" }), s("circle", { cx: 22.5, cy: 44.5, r: 1.2, fill: "#fff" }),
      s("path", { d: "M10 52q4 2 8 0", stroke: INK, "stroke-width": 1.8, fill: "none" }),
      hi("M20 34Q34 26 50 28", 4));
  }
  return g;
}
// place object art centred at (cx, cy), size sz, optional rotation
function placeObj(i, col, cx, cy, sz, rot = 0, op = 1) {
  const g = s("g", { transform: `translate(${cx - sz / 2} ${cy - sz / 2}) scale(${sz / 100})${rot ? ` rotate(${rot} 50 50)` : ""}`, opacity: op });
  g.append(objArt(i, col));
  return g;
}

/* ───────── the streak multiplier (round 3) ─────────
   ×1 for the first two right in a row, ×2 from the third, ×3 from the sixth. A wrong grab or a card that runs out puts
   it back to ×1. It multiplies the card's accuracy points only, never its reaction points. */
const mult = (streak) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1);
const toNext = (streak) => (streak >= 6 ? 0 : streak >= 3 ? 6 - streak : 3 - streak);

/* ───────── the table: card up top, the objects in two rows in the thumb's reach ───────── */
function layout(n, w, h) {
  const rows = n === 5 ? [2, 3] : n === 6 ? [3, 3] : [3, 4];
  const tag = 20, gap = 8;
  const maxRow = Math.max(...rows);
  const S = Math.min(112, (w - 20) / maxRow - 10, (h * 0.56 - 2 * tag - gap) / 2);
  const yB = h - 8 - tag - S / 2, yT = yB - S - tag - gap;
  const pos = [];
  rows.forEach((cnt, r) => {
    const y = r === 0 ? yT : yB;
    const span = Math.min(w - 20 - S, (S + 14) * (cnt - 1));
    for (let j = 0; j < cnt; j++) pos.push([w / 2 + (cnt === 1 ? 0 : (j / (cnt - 1) - 0.5) * span), y]);
  });
  return { S, pos, yT };
}
// the card sits in the band above the objects (top: under the streak pill or the finish plaque), centred in it
function cardBox(st, w, h, lay) {
  const k = st.k, ratio = k === 2 ? 0.6 : 0.46;
  const nl = [].concat(st.rule || st.note || []).length;
  const top = st.win || st.loss ? 74 : 42, bot = lay.yT - lay.S / 2 - 10, notes = nl ? 8 + nl * 17 : 0;
  const cw = Math.min(k === 2 ? w * 0.64 : w * 0.78, k === 2 ? 248 : 300, (bot - top - notes) / ratio);
  const ch = cw * ratio;
  const y0 = top + Math.max(0, (bot - top - notes - ch) / 2);
  return { cw, ch, cx: w / 2, cy: y0 + ch / 2, x0: w / 2 - cw / 2, y0, bottom: y0 + ch + (nl ? 8 + nl * 17 : 4) };
}
let UID = 0;
// st: { n, k, card (items) | null, back, face (0..1 flip; 0 = back), bar (0..1 of the card's window left), grab: { i, ok, k (0..1 glow) },
//       why (show the nothing-matches reasons), lock, win, loss: { i }, float: { i, text, col, o }, rule, note, streak, broke, thumb }
function table(st, w, h) {
  const svg = svgEl(w, h, "board");
  svg.style.display = "block";
  const lay = layout(st.n, w, h), { S, pos } = lay;
  const box = cardBox(st, w, h, lay);
  // the table: a walnut rim with a gold inlay round a deep felt under a warm spotlight
  svg.append(
    s("rect", { x: 1, y: 1, width: w - 2, height: h - 2, rx: 26, fill: "url(#tcWood)" }),
    s("rect", { x: 1.5, y: 1.5, width: w - 3, height: h - 3, rx: 25.5, fill: "none", stroke: "#8a5a36", "stroke-width": 1, opacity: 0.8 }),
    s("rect", { x: 9, y: 9, width: w - 18, height: h - 18, rx: 19, fill: "url(#tcFelt)" }),
    s("rect", { x: 9, y: 9, width: w - 18, height: h - 18, rx: 19, filter: "url(#tcNoise)", opacity: 0.07 }),
    s("rect", { x: 9, y: 9, width: w - 18, height: h - 18, rx: 19, fill: "url(#tcSpot)" }),
    s("rect", { x: 9, y: 9, width: w - 18, height: h - 18, rx: 19, fill: "url(#tcVig)" }),
    s("rect", { x: 9.5, y: 9.5, width: w - 19, height: h - 19, rx: 18.5, fill: "none", stroke: st.loss ? "#ff5a6e" : "url(#tcGold)", "stroke-width": st.loss ? 2.5 : 1.6, opacity: st.loss ? 0.9 : 0.75 }),
  );
  if (st.win) svg.append(s("rect", { x: 9, y: 9, width: w - 18, height: h - 18, rx: 19, fill: "#ffcf8a", opacity: 0.1 }));
  // the thumb's comfortable reach (start only): an arc from the bottom corner
  if (st.thumb) {
    const R = Math.min(w * 0.92, h * 0.62);
    svg.append(s("path", { d: `M${w - 10} ${h - 10 - R}A${R} ${R} 0 0 0 ${w - 10 - R} ${h - 10}L${w - 10} ${h - 10}Z`, fill: "#ffd9b8", opacity: 0.06 }),
      s("path", { d: `M${w - 10} ${h - 10 - R}A${R} ${R} 0 0 0 ${w - 10 - R} ${h - 10}`, fill: "none", stroke: "#ffd9b8", "stroke-width": 1.5, "stroke-dasharray": "4 5", opacity: 0.55 }));
  }
  // the objects on their tokens
  pos.forEach(([x, y], i) => {
    const o = OBJ[i];
    const isGrab = st.grab && st.grab.i === i;
    const lit = st.win ? 1 : isGrab && st.grab.ok ? st.grab.k : 0;
    const bad = (isGrab && !st.grab.ok) || (st.loss && st.loss.i === i);
    const shake = bad && st.grab && st.grab.shake ? Math.sin(st.grab.shake * 30) * 4 * (1 - st.grab.shake) : 0;
    const g = s("g", { transform: shake ? `translate(${shake} 0)` : null, opacity: st.loss && !bad ? 0.42 : 1 });
    const R = S * 0.5;
    if (lit > 0) g.append(s("circle", { cx: x, cy: y, r: R * 1.55, fill: `url(#tcg${i})`, opacity: lit }));
    g.append(
      s("ellipse", { cx: x + 2, cy: y + R * 0.22, rx: R * 1.02, ry: R * 0.98, fill: "#000", opacity: 0.55, filter: "url(#tcSoft)" }),
      s("circle", { cx: x, cy: y, r: R, fill: "url(#tcGold)" }),
      s("circle", { cx: x, cy: y, r: R - 2.5, fill: "url(#tcToken)" }),
      s("circle", { cx: x, cy: y, r: R - 2.5, fill: "none", stroke: bad ? "#ff5a6e" : lit > 0 ? (isGrab && !st.win ? "#3ddc84" : o.col) : "rgb(255 255 255 / 0.06)", "stroke-width": bad || lit > 0 ? 4 : 1 }),
      s("path", { d: `M${x - R * 0.7} ${y - R * 0.35}A${R * 0.8} ${R * 0.8} 0 0 1 ${x + R * 0.35} ${y - R * 0.72}`, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.12, "stroke-linecap": "round" }),
    );
    g.append(placeObj(i, o.col, x, y + 1, S * 0.84, 0, st.lockDim && !isGrab ? 0.5 : 1));
    if (bad && (st.loss || st.crack)) {
      g.append(s("path", { d: `M${x - S * 0.3} ${y - S * 0.34}l${S * 0.18} ${S * 0.2}l-${S * 0.06} ${S * 0.14}l${S * 0.2} ${S * 0.12}l${S * 0.04} ${S * 0.22}M${x - S * 0.12} ${y - S * 0.14}l-${S * 0.2} ${S * 0.08}M${x + S * 0.06} ${y + S * 0.12}l${S * 0.22} -${S * 0.12}`, fill: "none", stroke: "#ff3b5c", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(s("circle", { cx: x, cy: y, r: R - 2.5, fill: "rgb(255 59 92 / 0.2)" }));
    }
    svg.append(g);
    if (st.why) {
      const eff = st.card.filter((it) => !it.flip);
      const sh = eff.some((it) => it.o === i), co = eff.some((it) => it.c === i);
      const txt = sh && co ? "shape, colour" : sh ? "shape on card" : co ? "colour on card" : "shares nothing";
      const good = !sh && !co;
      const tw = txt.length * 6.4 + 14, ty = y + R + 9;
      const tx = clamp(x, tw / 2 + 12, w - tw / 2 - 12);
      svg.append(s("rect", { x: tx - tw / 2, y: ty - 9, width: tw, height: 18, rx: 9, fill: good ? "#16c35b" : "rgb(8 6 12 / 0.88)", stroke: good ? "none" : "rgb(255 255 255 / 0.22)" }),
        s("text", { x: tx, y: ty + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: good ? "#04140a" : "#c9cfe4" }, txt));
    }
  });
  if (st.card !== undefined || st.back) drawCard(svg, st, box);
  if (st.win) drawWinCard(svg, st, box);
  if (st.streak != null) drawStreak(svg, st, w, box);
  if (st.thumb) {
    // a ghost thumb resting on the bottom-right token: the card above it is never under the hand
    const [x, y] = pos[pos.length - 1];
    svg.append(s("g", { transform: `translate(${x + 6} ${y + 6}) rotate(-28)`, opacity: 0.9 },
      s("path", { d: "M-20 4C-21 -16 -11 -23 0 -23C11 -23 21 -16 20 4L22 70L-22 70Z", fill: "rgb(255 232 220 / 0.18)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.6 }),
      s("path", { d: "M-9 -10C-9 -17 9 -17 9 -10L9 0C9 3 -9 3 -9 0Z", fill: "rgb(255 255 255 / 0.12)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.2 })));
  }
  if (st.float && st.float.o > 0) {
    const [x, y] = pos[st.float.i];
    const fy = y - S * 0.5 - 12 - (1 - st.float.o) * 8;
    const ww = st.float.text.length * 8.6 + 20;
    const fx = clamp(x, ww / 2 + 12, w - ww / 2 - 12);
    svg.append(s("g", { opacity: st.float.o },
      s("rect", { x: fx - ww / 2, y: fy - 13, width: ww, height: 26, rx: 13, fill: "rgb(6 6 12 / 0.9)", stroke: st.float.col, "stroke-width": 1.6 }),
      s("text", { x: fx, y: fy + 5.5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: st.float.col }, st.float.text)));
  }
  return svg;
}
// the streak meter above the card: ×1, ×2 or ×3 in gold, with pips to the next step; red when it has just broken
function drawStreak(svg, st, w, box) {
  const m = mult(st.streak), nx = toNext(st.streak), broke = st.broke;
  const col = broke ? "#ff5a6e" : m === 3 ? "#ffd166" : m === 2 ? "#ffb36b" : "#d7b8a0";
  const pw = 156, x0 = w / 2 - pw / 2, y = 14;
  const g = s("g", {});
  g.append(s("rect", { x: x0, y, width: pw, height: 22, rx: 11, fill: "rgb(10 6 8 / 0.78)", stroke: col, "stroke-width": 1.4 }));
  g.append(s("text", { x: x0 + 12, y: y + 15.5, "font-size": 13, "font-weight": 900, fill: col }, broke ? "Streak lost" : `Streak ${st.streak}`));
  g.append(s("text", { x: x0 + pw - 12, y: y + 16, "text-anchor": "end", "font-size": 16, "font-weight": 900, fill: col, style: "font-stretch:120%" }, "×" + m));
  if (!broke && nx > 0) {
    const need = m === 1 ? 3 : 3, have = need - nx;
    for (let i = 0; i < need; i++) g.append(s("circle", { cx: x0 + pw - 58 + i * 9, cy: y + 11, r: 3.2, fill: i < have ? col : "rgb(255 255 255 / 0.16)" }));
  }
  svg.append(g);
}
function drawCard(svg, st, box) {
  const { cw, ch, cx, cy, x0, y0 } = box, k = st.k;
  const f = st.face ?? 1;
  const sx = Math.abs(Math.cos(Math.PI * f));
  const showFace = f >= 0.5;
  const g = s("g", { transform: `translate(${cx} ${cy}) scale(${Math.max(0.02, sx)} 1) translate(${-cx} ${-cy})` });
  g.append(s("rect", { x: x0 + 3, y: y0 + 7, width: cw, height: ch, rx: 14, fill: "#000", opacity: 0.55, filter: "url(#tcBlur)" }));
  if (!showFace) {
    g.append(s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcBack)" }),
      s("rect", { x: x0 + 0.8, y: y0 + 0.8, width: cw - 1.6, height: ch - 1.6, rx: 13.2, fill: "none", stroke: "url(#tcGold)", "stroke-width": 1.6 }),
      s("rect", { x: x0 + 8, y: y0 + 8, width: cw - 16, height: ch - 16, rx: 9, fill: "none", stroke: "url(#tcGold)", "stroke-width": 1.2, opacity: 0.85 }));
    const pat = s("g", { opacity: 0.22 });
    for (let x = x0 + 18; x < x0 + cw - 10; x += 14) for (let y = y0 + 18; y < y0 + ch - 10; y += 14) pat.append(s("path", { d: `M${x} ${y - 4}l4 4-4 4-4-4Z`, fill: "#fff3e0" }));
    g.append(pat, s("circle", { cx, cy, r: Math.min(26, ch * 0.24), fill: "#a83a12", stroke: "url(#tcGold)", "stroke-width": 2.4 }));
    const m = s("g", { transform: `translate(${cx - 14} ${cy - 14})`, color: "#fff0c2" });
    m.innerHTML = TC_MOTIF;
    g.append(m, s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcSheen)" }));
  } else {
    const lockC = st.lock ? "#ff5a6e" : st.cardOk ? "#3ddc84" : null;
    g.append(s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcFace)" }),
      s("rect", { x: x0 + 0.8, y: y0 + 0.8, width: cw - 1.6, height: ch - 1.6, rx: 13.2, fill: "none", stroke: "url(#tcGold)", "stroke-width": 1.8 }),
      s("rect", { x: x0 + 6, y: y0 + 6, width: cw - 12, height: ch - 12, rx: 10, fill: "none", stroke: lockC || "#e2c07a", "stroke-width": lockC ? 2.6 : 0.8, opacity: lockC ? 1 : 0.45 }));
    for (const [px, py] of [[x0 + 13, y0 + 13], [x0 + cw - 13, y0 + ch - 13]]) g.append(s("path", { d: `M${px} ${py - 4}l4 4-4 4-4-4Z`, fill: "#e2c07a", opacity: 0.8 }));
    const isz = Math.min(ch * 0.7, (cw - 20) / k - 4);
    st.card.forEach((it, j) => {
      const ix = x0 + 10 + ((cw - 20) / k) * (j + 0.5), iy = cy - 2;
      g.append(s("ellipse", { cx: ix, cy: iy + isz * 0.42, rx: isz * 0.36, ry: isz * 0.07, fill: "#000", opacity: 0.45, filter: "url(#tcSoft)" }));
      if (it.word) {
        const t = OBJ[it.o].name.toUpperCase();
        g.append(s("text", { x: ix, y: iy + 7, "text-anchor": "middle", "font-size": Math.min(20, ((cw - 20) / k - 4) / (t.length * 0.74)), "font-weight": 900, fill: OBJ[it.c].col, "letter-spacing": 0.5, stroke: INK, "stroke-width": 0.6 }, t));
      } else g.append(placeObj(it.o, OBJ[it.c].col, ix, iy, isz, it.flip ? 180 : 0));
    });
    if (st.lock) g.append(s("text", { x: cx, y: y0 + ch - 9, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ff8a9a" }, "Locked 0.6 s"));
    else if (st.bar != null) {
      const bw = cw - 36;
      g.append(s("rect", { x: cx - bw / 2, y: y0 + ch - 12, width: bw, height: 4, rx: 2, fill: "rgb(255 255 255 / 0.1)" }),
        s("rect", { x: cx - bw / 2, y: y0 + ch - 12, width: bw * st.bar, height: 4, rx: 2, fill: lockC || "url(#tcGold)" }));
    }
    g.append(s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcSheen)" }));
  }
  svg.append(g);
  const note = st.rule || st.note;
  if (note) [].concat(note).forEach((ln, i) => svg.append(s("text", { x: cx, y: y0 + ch + 20 + i * 17, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: i === 0 ? "#ffe1c8" : "#d7b8a0" }, ln)));
}
// the win: the card turns to gold foil with the streak on it, and every object lights in its true colour
function drawWinCard(svg, st, box) {
  const { cw, ch, cx, cy, x0, y0 } = box;
  svg.append(s("ellipse", { cx, cy, rx: cw * 0.75, ry: ch * 0.8, fill: "#ffcf7a", opacity: 0.22, filter: "url(#tcBlur)" }),
    s("rect", { x: x0 + 3, y: y0 + 7, width: cw, height: ch, rx: 14, fill: "#000", opacity: 0.5, filter: "url(#tcBlur)" }),
    s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcGold)" }),
    s("rect", { x: x0 + 7, y: y0 + 7, width: cw - 14, height: ch - 14, rx: 9, fill: "none", stroke: "#7a5a22", "stroke-width": 1.2, opacity: 0.6 }),
    s("text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": Math.min(46, ch * 0.42), "font-weight": 900, fill: "#3a2408", style: "font-stretch:120%" }, String(st.win.streak)),
    s("text", { x: cx, y: cy + Math.min(28, ch * 0.3), "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#5a3c12", "letter-spacing": 1.2 }, "RIGHT  ·  STREAK ×3"),
    s("rect", { x: x0, y: y0, width: cw, height: ch, rx: 14, fill: "url(#tcSheen)" }));
  const rnd = rng(9);
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, r = cw * 0.55 + rnd() * 30, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.6, z = 2 + rnd() * 3;
    svg.append(s("path", { d: `M${x} ${y - z * 2}L${x + z * 0.5} ${y - z * 0.5}L${x + z * 2} ${y}L${x + z * 0.5} ${y + z * 0.5}L${x} ${y + z * 2}L${x - z * 0.5} ${y + z * 0.5}L${x - z * 2} ${y}L${x - z * 0.5} ${y - z * 0.5}Z`, fill: "#fff0c2", opacity: 0.85 }));
  }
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
.tc-dock { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; border-radius: 14px; background: linear-gradient(180deg, rgb(40 20 12 / 0.75), rgb(10 5 4 / 0.75)); box-shadow: inset 0 1px 0 rgb(255 220 180 / 0.1), 0 6px 18px rgb(0 0 0 / 0.35); border: 1px solid rgb(226 192 122 / 0.25); }
.tc-pips { flex: 1 1 auto; display: grid; grid-template-columns: repeat(${CARDS}, 1fr); gap: 3px; }
.tc-pips i { height: 12px; border-radius: 3px; background: rgb(255 255 255 / 0.12); }
.tc-pips i.ok { background: linear-gradient(180deg, #7af0ad, #22b866); } .tc-pips i.slip { background: linear-gradient(180deg, #ffd18a, #f29a2e); } .tc-pips i.bad { background: linear-gradient(180deg, #ff8a9a, #e5384f); }
.tc-pips i.cur { background: transparent; box-shadow: inset 0 0 0 2px #ffb36b; }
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
const rt = (i) => 0.48 + ((i * 37) % 29) / 100;

function frame(key, o) {
  const L = LV[key];
  const p = {
    name: "True Colours",
    goal: "True colour on the card? Grab it. If not, grab the odd one out.",
    level: key,
    chips: [h("span", { class: "chip" }, "Card ", h("b", {}, L.win.toFixed(1) + " s"))],
    timer: o.timer ?? 0.6, secs: o.secs,
    best: "190",
    fig: o.fig,
    finish: o.finish,
    board: (w, hgt) => table({ n: L.n, k: L.k, ...o.st }, w, hgt),
    dock: () => [dockRow(o.res || [], o.cur ?? -1, o.strikes || 0)],
  };
  if (o.run) p.run = o.run;
  return p;
}
const figOf = (right, card, last, tone) => ({ value: String(right), unit: "right", sub: [["Card", `${card} / ${CARDS}`], ["Last grab", last]], tone });

// the clip: Normal, four cards in a row (a nothing-matches card among them); the streak climbs from ×2 to ×3
function clipState(t) {
  const key = "normal", R = round(key).cards;
  const s0 = find(key, (c, i) => i >= 2 && c.kind === "none" && R[i - 1].kind === "true");
  const first = Math.max(0, s0 - 2);
  const per = 2;
  const ci = Math.min(3, Math.floor(t / per)), lt = t - ci * per;
  const c = R[first + ci];
  const react = [0.62, 0.55, 0.78, 0.58][ci];
  const flipEnd = 0.25, grabAt = flipEnd + react;
  const st = { card: c.items, face: lt < flipEnd ? lt / flipEnd : 1 };
  st.bar = clamp(1 - (lt - flipEnd) / LV[key].win, 0, 1);
  let right = first + ci, lastT = ci ? fmt([0.62, 0.55, 0.78, 0.58][ci - 1]) : "0.66 s";
  let streak = first + ci;
  if (lt >= grabAt) {
    st.grab = { i: c.ans, ok: true, k: span(lt, grabAt, grabAt + 0.2) };
    st.cardOk = true;
    st.bar = clamp(1 - react / LV[key].win, 0, 1);
    streak++;
    const m = mult(streak);
    st.float = { i: c.ans, text: `+${m * 5} ×${m} · ${fmt(react)}`, col: m === 3 ? "#ffd166" : "#3ddc84", o: clamp(1 - (lt - grabAt - 0.9) / 0.3, 0, 1) };
    if (c.kind === "none") st.why = lt < per - 0.15;
    right++; lastT = fmt(react);
  }
  st.streak = streak;
  if (lt > per - 0.2) st.face = 1 - (lt - (per - 0.2)) / 0.4;
  return frame(key, { st, fig: figOf(right, first + ci + 1, lastT), res: resUpTo(right), cur: first + ci, timer: lerp(0.78, 0.7, t / 8) });
}

function revealState() {
  const key = "normal", L = LV[key], R = round(key).cards;
  const slip = 8;
  const wrongPick = (() => { const c = R[slip]; for (let j = 0; j < L.n; j++) if (j !== c.ans && c.items.some((it) => it.o === j)) return j; return (c.ans + 1) % L.n; })();
  return {
    name: "True Colours",
    reveal: {
      score: 190, title: "20 of 20", sub: "1 slip, average 0.71 s", mode: "Practice · Normal",
      left: "Best streak 12 · ×3 on 15 cards", right: `Slip on card ${slip + 1}`,
      board: (w, hgt) => revealGrid(L, R, slip, wrongPick, w, hgt),
    },
  };
}
function revealGrid(L, R, slip, wrongPick, w, hh) {
  const svg = svgEl(w, hh, "art");
  const cols = 4, rows = Math.ceil(R.length / cols), keyH = 30;
  const gw = (w - 12) / cols, gh = (hh - keyH - 8) / rows;
  svg.append(s("rect", { x: 0, y: 0, width: w, height: hh, fill: "url(#tcFelt)" }), s("rect", { width: w, height: hh, filter: "url(#tcNoise)", opacity: 0.06 }), s("rect", { width: w, height: hh, fill: "url(#tcVig)" }));
  let streak = 0;
  R.forEach((c, i) => {
    const x = 6 + (i % cols) * gw, y = 4 + Math.floor(i / cols) * gh;
    const isSlip = i === slip;
    streak = isSlip ? 1 : streak + 1;
    const m = mult(streak);
    const cw = gw - 8, chh = Math.min(gh - 30, cw * 0.72);
    svg.append(s("rect", { x: x + 5, y: y + 6, width: cw, height: chh, rx: 7, fill: "#000", opacity: 0.4, filter: "url(#tcSoft)" }),
      s("rect", { x: x + 4, y: y + 3, width: cw, height: chh, rx: 7, fill: "url(#tcFace)", stroke: isSlip ? "#ffb547" : c.kind === "none" ? "#ffb36b" : "url(#tcGold)", "stroke-width": 1.5, "stroke-dasharray": c.kind === "none" ? "4 3" : null }));
    svg.append(s("text", { x: x + 10, y: y + 15, "font-size": 10, "font-weight": 800, fill: "#a99cbf" }, String(i + 1)));
    if (m > 1) svg.append(s("text", { x: x + cw - 1, y: y + 15, "text-anchor": "end", "font-size": 10, "font-weight": 900, fill: m === 3 ? "#ffd166" : "#ffb36b" }, "×" + m));
    const isz = Math.min(chh - 6, cw / 2 - 8);
    c.items.forEach((it, j) => svg.append(placeObj(it.o, OBJ[it.c].col, x + 4 + cw * (j === 0 ? 0.3 : 0.7), y + 5 + chh / 2, isz, it.flip ? 180 : 0)));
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
  const ky = hh - keyH / 2 - 2;
  svg.append(s("line", { x1: 10, x2: w - 10, y1: hh - keyH - 4, y2: hh - keyH - 4, stroke: "rgb(255 255 255 / 0.12)" }),
    s("rect", { x: 10, y: ky - 7, width: 20, height: 13, rx: 3, fill: "none", stroke: "#e2c07a", "stroke-width": 1.5 }),
    s("text", { x: 36, y: ky + 4, "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "true colour"),
    s("rect", { x: w * 0.36, y: ky - 7, width: 20, height: 13, rx: 3, fill: "none", stroke: "#ffb36b", "stroke-width": 1.5, "stroke-dasharray": "4 3" }),
    s("text", { x: w * 0.36 + 26, y: ky + 4, "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "odd one out"),
    s("text", { x: w - 10, y: ky + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#c9cfe4" }, "×n streak, s to grab"));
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
      return frame(key, { timer: 1, st: { card: null, back: true, face: 0, thumb: true, rule: ["True colour on the card? Grab it.", "None? Grab the one that shares nothing."] }, fig: figOf(0, 1, "none yet"), res: [], cur: 0 });
    }
    if (state === "play-a") {
      const i = find(key, (c) => c.kind === "true", 4), c = R[i];
      return frame(key, { timer: 0.74, st: { card: c.items, bar: 0.74, cardOk: true, streak: i + 1, grab: { i: c.ans, ok: true, k: 1 }, float: { i: c.ans, text: `+${mult(i + 1) * 5} ×${mult(i + 1)} · 0.62 s`, col: "#3ddc84", o: 1 } }, fig: figOf(i + 1, i + 1, "0.62 s"), res: resUpTo(i + 1), cur: i });
    }
    if (state === "play-b") {
      const i = find(key, (c) => c.kind === "none", 11), c = R[i];
      return frame(key, { timer: 0.12, secs: 8, st: { card: c.items, bar: 0.7, cardOk: true, streak: i - 5, grab: { i: c.ans, ok: true, k: 1 }, why: true, float: null, note: "Nothing in its true colour" }, fig: figOf(i, i + 1, "0.58 s"), res: resUpTo(i, [5]), cur: i, strikes: 1 });
    }
    if (state === "win") {
      return frame(key, { timer: 0.18, st: { win: { streak: 20 }, back: false }, finish: "win", fig: figOf(20, 20, "0.55 s", "gold"), res: resUpTo(20, [8]), strikes: 1, run: { win: true, title: "20 of 20 right", sub: "1 slip, average 0.71 s", score: "190", y: 0.075 } });
    }
    if (state === "loss") {
      const i = find(key, (c) => c.kind === "true", 10), c = R[i];
      const wrong = c.items.find((it) => it.o !== c.ans) ? c.items.find((it) => it.o !== c.ans).o : (c.ans + 1) % L.n;
      return frame(key, { timer: 0.07, secs: 5, st: { card: c.items, bar: 0.4, lock: true, loss: { i: wrong }, crack: true, grab: { i: wrong, ok: false }, float: { i: wrong, text: "−5, streak lost", col: "#ff5a6e", o: 1 } }, finish: "loss", fig: figOf(i - 2, i + 1, "−5", "bad"), res: resUpTo(i + 1, [], [3, 7, i]), cur: i, strikes: 3, run: { win: false, title: "Third wrong grab", sub: `the ${OBJ[c.items.find((it) => it.o === wrong).c].colName} ${OBJ[wrong].name} was a decoy`, score: "52", y: 0.075 } });
    }
    if (key === "easy") {
      const i = find(key, (c) => c.kind === "none", 2), c = R[i];
      return frame(key, { timer: 0.86, st: { card: c.items, bar: 0.55, streak: i }, fig: figOf(i, i + 1, "0.74 s"), res: resUpTo(i), cur: i });
    }
    if (key === "normal") {
      const i = find(key, (c) => c.kind === "true", 7), c = R[i];
      const wrong = c.items.find((it) => it.o !== c.ans).o;
      return frame(key, { timer: 0.62, st: { card: c.items, bar: 0.6, lock: true, lockDim: true, streak: 0, broke: true, grab: { i: wrong, ok: false, shake: 0.35 }, crack: false, float: { i: wrong, text: "−5, ×3 lost", col: "#ff5a6e", o: 1 } }, fig: figOf(i, i + 1, "0.66 s"), res: resUpTo(i), cur: i, strikes: 1 });
    }
    if (key === "hard") {
      const i = find(key, (c) => c.trick === "flip" && c.items.some((it) => it.flip && it.o === it.c)), c = R[i];
      return frame(key, { timer: 0.55, st: { card: c.items, bar: 0.5, streak: i - 3, note: ["Upside down? It does not count:", `the ${OBJ[c.ans].name} is the grab.`] }, fig: figOf(i, i + 1, "0.81 s"), res: resUpTo(i, [2]), cur: i, strikes: 1 });
    }
    const i = find(key, (c) => c.trick === "word"), c = R[i];
    return frame(key, { timer: 0.5, st: { card: c.items, bar: 0.45, streak: Math.max(0, i - 2), note: ["A word is the thing it names,", "in the colour of its ink."] }, fig: figOf(i, i + 1, "0.69 s"), res: resUpTo(i, [1]), cur: i, strikes: 1 });
  },
});
