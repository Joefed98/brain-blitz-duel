/* Shared mockup kit (copied from the signed-off Cards & Board gallery, PR #713, docs/mockups/cards-board-gallery/source/lib.js): the table, cards, tiles, the game frame, the RUN BANKED marquee and the text-fit rule. Mockups only. */
const Q = new URLSearchParams(location.search);
const SIZES = { "375x667": [375, 667], "390x844": [390, 844] };
const SIZE = SIZES[Q.get("size")] ? Q.get("size") : "390x844";
const [W, H] = SIZES[SIZE];
/* Today's Rummy Rush card widths on each phone (the 414 × 772 world fitted to the arena: hand 70, piles 96 world px), and the
   signed-off Cards & Board games' (Free Cell, Summit, Five Hands) for comparison. */
const TODAY = { "375x667": { hand: 56, pile: 77, games: 53 }, "390x844": { hand: 66, pile: 90, games: 55 } }[SIZE];
const ATLAS = {
  cards: { url: "assets/cards.webp", cols: 8, cw: 204, ch: 298, pad: 2, w: 200, h: 294, W: 1632, H: 2086 },
  tiles: { url: "assets/tiles.webp", cols: 6, cw: 190, ch: 244, pad: 2, w: 186, h: 240, W: 1140, H: 1464 },
};
const CARD_AR = 294 / 200;
const SUITS = "SHDC";
/* "7H" → atlas index (spades, hearts, diamonds, clubs; Ace 1 … King 13). */
function cid(s) {
  if (s === "back") return 52;
  const r = s.slice(0, -1), su = s.slice(-1);
  const rank = r === "A" ? 1 : r === "J" ? 11 : r === "Q" ? 12 : r === "K" ? 13 : +r;
  return SUITS.indexOf(su) * 13 + rank - 1;
}
function el(parent, cls, style = {}, text) {
  const e = document.createElement("div");
  if (cls) e.className = cls;
  for (const k in style) e.style[k] = typeof style[k] === "number" ? style[k] + "px" : style[k];
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
/* One real card from the atlas. o: dim, glow, lift, ghost (opacity), z, flip (0–1 width), lit. */
function card(parent, c, x, y, w, o = {}) {
  const i = typeof c === "number" ? c : cid(c);
  const a = ATLAS.cards, s = w / a.w, h = Math.round(w * CARD_AR);
  const col = i % a.cols, row = Math.floor(i / a.cols);
  const fw = o.flip ?? 1;
  const e = el(parent, "cd" + (o.dim ? " dim" : "") + (o.glow ? " glow" : "") + (o.lift ? " lift" : "") + (o.lit ? " lit" : ""), {
    left: x + (w * (1 - fw)) / 2, top: y, width: w * fw, height: h,
    backgroundImage: `url(${a.url})`,
    backgroundSize: `${a.W * s * fw}px ${a.H * s}px`,
    backgroundPosition: `${-(col * a.cw + a.pad) * s * fw}px ${-(row * a.ch + a.pad) * s}px`,
    borderRadius: Math.max(3, w * 0.075) + "px",
  });
  if (o.ghost != null) e.style.opacity = o.ghost;
  if (o.z != null) e.style.zIndex = o.z;
  if (o.rot) e.style.transform = `rotate(${o.rot}deg)`;
  return e;
}
/* An empty card place: a chalk outline on the felt. */
function slot(parent, x, y, w, label, o = {}) {
  const h = Math.round(w * CARD_AR);
  const e = el(parent, "slot" + (o.warn ? " warn" : "") + (o.lit ? " lit" : ""), { left: x, top: y, width: w, height: h, borderRadius: Math.max(3, w * 0.075) + "px" });
  if (label) el(e, "slotlbl", { fontSize: Math.max(10, Math.min(18, w * 0.34)) }, label);
  return e;
}
/* A Mahjong tile (face + its ivory-on-jade body). fw = face width; the image is (56 + 6) × (74 + 6) world units. */
function tile(parent, face, x, y, fw, o = {}) {
  const a = ATLAS.tiles, s = fw / 56, k = s / 3;
  const col = face % a.cols, row = Math.floor(face / a.cols);
  const e = el(parent, "tl" + (o.dim ? " dim" : "") + (o.free ? " free" : "") + (o.sel ? " sel" : ""), {
    left: x, top: y, width: 62 * s, height: 80 * s,
    backgroundImage: `url(${a.url})`,
    backgroundSize: `${a.W * k}px ${a.H * k}px`,
    backgroundPosition: `${-(col * a.cw + a.pad) * k}px ${-(row * a.ch + a.pad) * k}px`,
  });
  e.style.setProperty("--fw", fw + "px");
  e.style.setProperty("--fh", (fw * 74) / 56 + "px");
  e.style.setProperty("--z", o.layer ?? 0);
  if (o.z != null) e.style.zIndex = o.z;
  e.appendChild(document.createElement("i"));
  return e;
}
/* The game frame header (unchanged from today's look). */
function frame(phone, name, glyph, score, time = 0.72) {
  const f = el(phone, "gf");
  const ic = el(f, "gfi", {}, glyph);
  el(f, "gfn", {}, name);
  el(f, "gfs", {}, String(score));
  el(f, "gfm", {}, "⋮");
  const bar = el(f, "gfb");
  el(bar, "gfbf", { width: Math.round(time * 100) + "%" });
  return f;
}
/* The table: wood rail all round, lit green felt inside. r = rail widths {t, r, b, l}. Returns the felt box. */
function table(phone, r, opts = {}) {
  const top = 52;
  const t = el(phone, "tbl", { left: 0, top, width: W, height: H - top });
  const felt = el(t, "felt" + (opts.mat ? " mat" : ""), { left: r.l, top: r.t, width: W - r.l - r.r, height: H - top - r.t - r.b });
  el(felt, "baize");
  el(felt, "lamp");
  return { t, felt, x: r.l, y: top + r.t, w: W - r.l - r.r, h: H - top - r.t - r.b, rail: r };
}
/* Brass plaques on a rail (in-world HUD). */
function plaques(parent, y, items, h = 22) {
  const row = el(parent, "plqrow", { top: y, height: h });
  for (const it of items) {
    const p = el(row, "plq");
    el(p, "plqk", {}, it[0]);
    el(p, "plqv", {}, it[1]);
  }
  return row;
}
/* Leather buttons on the bottom rail. */
function buttons(parent, y, items) {
  const row = el(parent, "btnrow", { top: y });
  for (const it of items) el(row, "btn" + (it.gold ? " gold" : ""), {}, it.label);
  return row;
}
/* A small juice word on the felt. */
function juice(parent, x, y, text, cls = "") {
  return el(parent, "juice " + cls, { left: x, top: y }, text);
}
/* The RUN BANKED marquee (today's every-run finish, in the Cards & Board accent). */
function banked(phone, stats, total, sub) {
  el(phone, "dimall");
  const band = el(phone, "mq");
  const bulbs = el(band, "bulbs top");
  const bulbs2 = el(band, "bulbs bot");
  for (let i = 0; i < Math.floor((W - 16) / 10); i++) {
    el(bulbs, "bulb" + (i % 3 === 0 ? " on" : ""));
    el(bulbs2, "bulb" + (i % 3 === 1 ? " on" : ""));
  }
  el(band, "mqt", {}, "RUN BANKED");
  if (sub) el(band, "mqsub", {}, sub);
  for (const s of stats) {
    const r = el(band, "mqr");
    el(r, "mqk", {}, s[0]);
    el(r, "mqv", {}, s[1]);
  }
  const r = el(band, "mqr tot");
  el(r, "mqk", {}, "Score");
  el(r, "mqv", {}, String(total));
  return band;
}
/* The gallery around the phones. */
function gallery(title, intro, frames, notes) {
  document.title = title + " · Rummy Rush gallery (mockup)";
  const page = el(document.body, "page");
  const top = el(page, "top");
  const a = document.createElement("a");
  a.href = "index.html";
  a.textContent = "← Gallery";
  a.className = "back";
  top.appendChild(a);
  const sz = el(top, "sizes");
  for (const k of Object.keys(SIZES)) {
    const b = document.createElement("a");
    b.href = `?size=${k}`;
    b.textContent = k.replace("x", " × ");
    b.className = "sz" + (k === SIZE ? " on" : "");
    sz.appendChild(b);
  }
  el(page, "h1", {}, title);
  el(page, "intro", {}, intro);
  const strip = el(page, "strip");
  frames.forEach((f, n) => {
    const fig = el(strip, "fig", { width: W });
    fig.dataset.shot = `${String(n + 1).padStart(2, "0")}-${f.id}`;
    const hd = el(fig, "fighd");
    el(hd, "tag" + (f.today ? " today" : ""), {}, f.tag);
    el(fig, "cap", {}, f.cap);
    const phone = el(fig, "phone", { width: W, height: H });
    phone.dataset.phone = "1";
    f.draw(phone);
  });
  if (notes) {
    const n = el(page, "notes");
    n.innerHTML = notes;
  }
  fitAll();
}
/* No text is cut with "…": shrink to 10 px, then allow two lines (data-fit elements, and every plaque, tag and juice word). */
function fitAll() {
  const sel = ".plqv, .plqk, .juice, .mqk, .mqv, .slotlbl, .hand, .gfn, .lbl, [data-fit]";
  for (const e of document.querySelectorAll(sel)) {
    e.style.whiteSpace = "nowrap";
    let fs = parseFloat(getComputedStyle(e).fontSize);
    const box = e.parentElement;
    const over = () => e.scrollWidth > e.clientWidth + 0.5 || (e.dataset.fitParent && e.getBoundingClientRect().right > box.getBoundingClientRect().right + 0.5);
    while (over() && fs > 10) {
      fs -= 0.5;
      e.style.fontSize = fs + "px";
    }
    if (over()) e.style.whiteSpace = "normal";
  }
}
