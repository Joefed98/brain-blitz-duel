/* Coral Pop round 5: round 4's screen and glass with the first Claude trial's icons in the five reef bubbles (art/icons.py). The chest bubble and the
   chamber of earned specials are round 4's. The scene (water, far reef, sand, corals, launcher and power bars,
   red rope, twisted roots) is round 2's own code; only its floor moves, so it fits both phones. No strip, no panel. */
import { W, H, TAU, SS, frame, canvas, mount, imgs, header, rng, lerp, clamp, smooth, rgba, glow, bloom, noise2, field, done } from "./kit.js";
import { mark } from "./marks.js";
const KIND = { C: "crab", T: "starfish", F: "fish", J: "jellyfish", S: "shell", X: "chest", K: "joker", M: "mine", P: "torpedo" };
const OLD = "../../../bubble-round-2/source/assets/", R4 = "../../../round-4/bubble/source/assets/", ICON = ["crab", "starfish", "fish", "jellyfish", "shell"], SCENE = ["chest", "launcher", "rock", "coral-pink", "coral-orange", "coral-violet", "coral-teal", "tubes", "fan", "roots"];
const I = await imgs({ ...Object.fromEntries(SCENE.map((k) => [k, `${OLD}${k}.webp`])), ...Object.fromEntries(Object.values(KIND).map((k) => [`ball-${k}`, k === "chest" ? `${OLD}b-chest.webp` : `${R4}ball-${k}.webp`])), ...Object.fromEntries(ICON.map((k) => [`icon-${k}`, new URLSearchParams(location.search).get(k) ?? `./assets/icon-${k}.webp`])), "chest-open": `${R4}chest-open.webp`, chamber: `${R4}chamber.webp` });
/** What sits in the glass: the trial's icon, over the soft shade it casts, or a special's own pale mark. */
const inside = Object.fromEntries(ICON.map((k) => { const c = canvas(400, 400, 1), im = I[`icon-${k}`], s = canvas(400, 400, 1); s.drawImage(im, 0, 0, 400, 400); s.globalCompositeOperation = "source-in"; s.fillStyle = "#04102a"; s.fillRect(0, 0, 400, 400); c.save(); c.globalAlpha = 0.34; c.filter = "blur(9px)"; c.drawImage(s.canvas, 5, 13); c.restore(); c.drawImage(im, 0, 0, 400, 400); return [k, c.canvas]; }));
const RIM = { C: "#ff9a92", T: "#fff0a0", F: "#a4ffd0", J: "#aadcff", S: "#e8c4ff", X: "#ffe6b0", K: "#cfc4ff", M: "#dfeaf4", P: "#b4fff4" };
/** Ten across with a small margin each side; the floor of the scene sits `B` higher on the shorter phone. */
const D = 38, R = 18.9, B = H - 792, ROPE = 566 + B, LX = 195, LY = 690 + B, FLOOR = 778;
const g = canvas(), { fbm } = noise2(5); mount(g);
const at = (r, c) => [24 + (c + (r % 2 ? 0.5 : 0)) * D, 104 + r * 32.9];
/** The water: bright at the surface, deep blue below, broken by slow shafts. */
function water({ sun = 1, sy = 0 } = {}) {
  field(g, (x, y) => { const t = clamp(y / H), q = Math.hypot((x - 120) / 260, (y + 60) / 420), s = Math.exp(-q * q * 1.6) * sun; const a = [4, 34, 84], b = [8, 92, 150], c = [70, 200, 232], k = smooth(0, 0.75, t), n = (fbm(x / 130, y / 190, 3) - 0.5) * 0.12; return [0, 1, 2].map((i) => lerp(lerp(b[i], a[i], k), c[i], clamp(s * 0.75 + n * (1 - k)))); }, 2);
  g.save(); g.globalCompositeOperation = "screen"; g.filter = `blur(${7 * SS}px)`; for (const [x, w, d, a] of [[30, 26, 150, 0.30], [92, 14, 190, 0.20], [150, 40, 250, 0.26], [236, 18, 250, 0.16], [300, 34, 320, 0.17], [372, 16, 340, 0.12]]) { const gr = g.createLinearGradient(0, -20, 0, 640); gr.addColorStop(0, rgba("#d8fbff", a * sun)); gr.addColorStop(0.5, rgba("#8fe6ff", a * 0.45 * sun)); gr.addColorStop(1, rgba("#5fd0ff", 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, -20); g.lineTo(x + w, -20); g.lineTo(x + d + w * 2.6, 640); g.lineTo(x + d - w * 1.6, 640); g.fill(); } g.restore(); void sy;
}
const HZ = 604, tint = (k, x, y, w, o) => { const im = I[k], h = (w * im.height) / im.width; const c = canvas(w, h, SS); c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = "source-atop"; c.fillStyle = o.tint; c.globalAlpha = o.k; c.fillRect(0, 0, w, h); g.save(); g.globalAlpha = o.a ?? 1; if (o.blur) g.filter = `blur(${o.blur * SS}px)`; g.translate(x, y); if (o.flip) g.scale(-1, 1); g.drawImage(c.canvas, -w / 2, -h, w, h); g.restore(); };
/** Far reef: soft shapes in the haze, so it never fights the play. */
function far(dy = B, lit = 0) { for (const [k, x, y, w, f] of [["fan", 40, 640, 150, 0], ["coral-teal", 342, 650, 170, 1], ["rock", 96, 672, 230, 0], ["rock", 318, 672, 250, 1], ["coral-violet", 196, 652, 120, 0], ["tubes", 262, 652, 80, 0]]) tint(k, x, y + dy, w, { tint: lit ? "#3cb6d4" : "#0d5f98", k: 0.86 - lit * 0.5, blur: 2.2 - lit * 0.7, a: 0.75 + lit * 0.2, flip: f }); }
/** The sand, rippled and lit from the surface. */
function sand(y0 = 700 + B) {
  const c = canvas(W, H - y0 + 30, SS), hh = H - y0 + 30; field(c, (x, y) => { const e = 12 + (fbm(x / 90, 3, 3) - 0.5) * 26; if (y < e) return [0, 0, 0, 0]; const p = (y + 26) / 60, w = fbm((x - 195) / p / 46 + 7, y / 26, 3), rp = Math.sin((y / p) * 0.9 + w * 9 + (x / p) * 0.045), l = clamp(0.44 + rp * 0.11 + (fbm(x / 5, y / 4, 2) - 0.5) * 0.12 + Math.exp(-(((x - 195) / 170) ** 2)) * 0.18 - (y / hh) * 0.20), a = [18, 58, 92], b = [236, 206, 150]; return [0, 1, 2].map((i) => lerp(a[i], b[i], l)).concat(255 * smooth(e, e + 1.2, y)); }, 1); g.drawImage(c.canvas, 0, y0 - 30 + 30 - 12, W, hh);
}
const shade = (x, y, w, h, a = 0.45) => { g.save(); g.translate(x, y); g.scale(1, h / w); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, `rgba(2,20,44,${a})`); r.addColorStop(1, "rgba(2,20,44,0)"); g.fillStyle = r; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); };
const put = (k, x, y0, w, o = {}) => { const y = y0 + B, im = I[k], h = (w * im.height) / im.width; shade(x, y - 3, w * 0.5, 9, 0.5); g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); if (o.rot) g.rotate(o.rot); if (o.f) g.filter = o.f; g.drawImage(im, -w / 2, -h, w, h); g.restore(); };
/** Near corals framing the launcher, below the danger line. */
function near(l = 1) { const f = `brightness(${0.94 * l}) saturate(1.05)`; put("rock", 40, 752, 170, { f }); put("rock", 356, 752, 170, { f, flip: 1 }); put("fan", 24, 716, 104, { f }); put("coral-violet", 366, 726, 116, { f, flip: 1 }); put("tubes", 78, 738, 62, { f }); put("coral-orange", 332, 760, 96, { f, flip: 1 }); put("coral-pink", 32, 774, 104, { f }); put("coral-teal", 372, 790, 78, { f }); }
const air = (x, y, r, a = 1) => { g.save(); g.globalAlpha = a; const q = g.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.3, x, y, r); q.addColorStop(0, "rgba(180,240,255,0.05)"); q.addColorStop(0.8, "rgba(180,240,255,0.18)"); q.addColorStop(1, "rgba(230,252,255,0.75)"); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.15, -0.6, 0, TAU); g.fill(); g.restore(); };
function bubbles(n, seed, y0 = 60, y1 = 640 + B) { const r = rng(seed); for (let i = 0; i < n; i++) air(r() * W, lerp(y0, y1, r()), 1 + r() * r() * 4.5, 0.6); }
/** The rope: the line the reef must not reach. */
function rope({ y = ROPE, hot = 0, drag = [] } = {}) { g.save(); const Y = (x) => y + Math.sin((x / W) * Math.PI) * 5 + drag.reduce((s, [u, d, w]) => s + d * Math.exp(-(((x - u) / w) ** 2)), 0); for (const [c, w, d] of [["rgba(2,20,40,0.45)", 5, 2], ["#a3543a", 4, 0], ["#ffb08a", 1.5, -0.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -4; x <= W + 4; x += 4) g.lineTo(x, Y(x) + d); g.stroke(); } g.strokeStyle = "rgba(90,24,20,0.8)"; g.lineWidth = 1; for (let x = 0; x < W; x += 6) { g.beginPath(); g.moveTo(x, Y(x) - 1.8); g.lineTo(x + 3, Y(x) + 1.8); g.stroke(); } for (let x = 24; x < W; x += 57) { const q = g.createRadialGradient(x - 2.5, Y(x) - 3, 0.5, x, Y(x), 7.5); q.addColorStop(0, "#ffd9c8"); q.addColorStop(0.4, hot ? "#ff5a3c" : "#ff5244"); q.addColorStop(1, "#8a1420"); if (hot) glow(g, x, Y(x), 26, "#ff4a30", 0.8); g.fillStyle = q; g.beginPath(); g.ellipse(x, Y(x), 7.5, 6.6, 0, 0, TAU); g.fill(); } g.restore(); }
/** One bubble: the solid shiny ball, its icon, then the gloss over both, drawn here so it stays crisp at any size. */
function ball(k, x, y, { r = R, lit = 0, a = 1, rot = 0 } = {}) {
  if (lit) glow(g, x, y, r * (k === "X" ? 2.5 : 1.9), k === "X" ? "#ffcf6a" : "#fff2c0", (k === "X" ? 0.95 : 0.55) * lit);
  g.save(); g.globalAlpha = a; g.translate(x, y); g.drawImage(I[`ball-${KIND[k]}`], -r * 1.06, -r * 1.06, r * 2.12, r * 2.12);
  if (k !== "X") { const im = inside[KIND[k]], q = im ? r * 1.06 : r; g.save(); g.rotate(rot); g.drawImage(im ?? mark(KIND[k]), -q, -q, q * 2, q * 2); g.restore(); }
  g.globalCompositeOperation = "screen";
  const spot = (cx, cy, rx, ry, t, o) => { g.save(); g.translate(cx * r, cy * r); g.rotate(t); g.scale(rx * r, ry * r); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${o})`); q.addColorStop(0.62, `rgba(255,255,255,${o * 0.86})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  // The light leaving the glass low on the far side: a crescent, fine at both ends.
  const low = (rr, w, mid, half, o) => { g.save(); g.rotate(mid); const n = 24, e = [...Array(n + 1)].map((_, i) => (i / n) * 2 - 1); g.beginPath(); for (const t of e) g.lineTo(Math.cos(t * half) * r * rr, Math.sin(t * half) * r * rr); for (const t of e.reverse()) { const q = r * (rr - w * (1 - t * t)); g.lineTo(Math.cos(t * half) * q, Math.sin(t * half) * q); } g.closePath(); g.fillStyle = rgba(RIM[k], o); g.fill(); g.restore(); };
  g.save(); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.clip(); spot(-0.36, -0.70, 0.46, 0.21, -0.5, 0.92); g.restore(); low(0.93, 0.12, 1.45, 1.15, 0.95);
  if (lit) { g.globalCompositeOperation = "source-over"; g.strokeStyle = rgba("#fffbe0", 0.95 * lit); g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, r - 0.4, 0, TAU); g.stroke(); if (k === "X") glow(g, 0, 0, r * 1.05, "#ffdf90", 0.22 * lit); }
  g.restore();
}
/** The chamber on the launcher's left: Joker, Mine and Torpedo, one of each at most. Each keeps its own place; an empty one shows only its faint mark. */
function chamber(own = "", y = LY) {
  shade(LX - 84, y + 8, 46, 78, 0.5); g.drawImage(I.chamber, LX - 135, y - 80, 150, 160);
  [..."KMP"].forEach((k, i) => { const a = ((148.5 + i * 31.5) * Math.PI) / 180, x = LX + Math.cos(a) * 88.5, v = y - Math.sin(a) * 88.5; if (own.includes(k)) ball(k, x, v, { r: 16.6 }); else { g.save(); g.globalAlpha = 0.3; g.drawImage(mark(KIND[k]), x - 14.5, v - 14.5, 29, 29); g.restore(); } });
}
/** The launcher: brass, the speed ring sweeping round it, the loaded bubble in it and the next two on its arm. */
function launcher({ load = "C", next = ["J", "T"], speed = 0.62, y = LY, own = "" } = {}) { chamber(own, y); shade(LX, y + 8, 74, 60, 0.6); g.drawImage(I.launcher, LX - 175 * 0.5 * 1 - 0, y - 80, 260, 160); g.save(); g.lineCap = "round"; const cx = LX, r = 47.8, a0 = -Math.PI * 1.25, a1 = Math.PI * 0.25; const n = 18; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(a0, a1, t), on = t <= speed, c = t < 0.4 ? "#5ff0ff" : t < 0.75 ? "#ffd95a" : "#ff7a4a"; g.strokeStyle = on ? c : "rgba(150,210,235,0.22)"; g.lineWidth = 4.6; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); g.lineTo(cx + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)); g.stroke(); if (on) glow(g, cx + Math.cos(a) * r, y + Math.sin(a) * r, 9, c, 0.5); } g.restore(); if (load) ball(load, LX, y, { r: 26 }); if (next[0]) ball(next[0], LX + 98, y + 20, { r: 18.5 }); if (next[1]) ball(next[1], LX + 145, y + 30.5, { r: 14.5 }); }
function finish(a = 0.14, v = 0.4) { const c = canvas(); c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 9, a }); const q = g.createRadialGradient(W / 2, H * 0.42, 250, W / 2, H * 0.45, 580); q.addColorStop(0, "rgba(0,14,40,0)"); q.addColorStop(1, `rgba(0,14,40,${v})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
const roots = (dy = 0, im = I.roots) => { g.save(); g.shadowColor = "rgba(0,20,50,0.55)"; g.shadowBlur = 7 * SS; g.shadowOffsetY = 5 * SS; g.drawImage(im, 0, -500 + dy, 390, 960); g.restore(); };
/** A reef from rows of ten (nine on the odd rows): each bubble as [row, column, kind]. */
const reef = (rows) => rows.flatMap((s, r) => [...s].map((k, c) => [r, c, k])).filter((q) => q[2] !== ".");
const START = reef(["JSFT..TFSJ", "CFTJ.JTFC", "TXSC..CSXT", "JTFS.SFTJ", ".CCJ..FFSJ", "FXT..SXT", "JSX...JCX.", "TF....TSJ", ".S.....C.."]);
const MID = reef(["JSFT..TFSJ", "CFTJ.JTFC", "TXSC..CSXT", "JTF...FTJ", ".CC....SJ.", "FX....FT.", "JSX....C..", "TF.......", ".S........"]);
const LOST = reef(["JSFTCJTFSJ", "CFTJSJTFC", "TXSCFTCSXT", "JTFSCSFTJ", ".CCJTTFFSJ", "FXTSJSXT.", ".SJCFTJCF.", ".TFSSCSJ.", "..JCTFTS..", "...FJCJ.."]);
const shades = (P) => P.forEach(([, x, y]) => shade(x + 2, y + 5, 22, 22, 0.32));
const placed = (L, dy = 0) => L.map(([r, c, k]) => { const [x, y] = at(r, c); return [k, x, y + dy, r, c]; });
const chestAt = (x, y, w, f = 0, l = 0.35) => { glow(g, x, y + B - w * 0.55, w * 0.95, "#ffb84a", l); put("chest", x, y, w, { flip: f }); };
/** An open chest and the light standing up out of it. */
function gold(x, y0, w, a = 1, flip = 0) {
  const y = y0 + B; g.save(); g.globalCompositeOperation = "screen"; g.translate(x, y - w * 0.8);
  for (const [t, k] of [[-0.5, 0.7], [-0.16, 1], [0.2, 0.9], [0.55, 0.6]]) { g.save(); g.rotate(t); const q = g.createLinearGradient(0, 0, 0, -w * 3); q.addColorStop(0, rgba("#fff0b4", 0.62 * a * k)); q.addColorStop(0.45, rgba("#ffeec0", 0.2 * a * k)); q.addColorStop(1, rgba("#fff2d0", 0)); g.fillStyle = q; g.filter = `blur(${3 * SS}px)`; g.beginPath(); g.moveTo(-w * 0.08, 0); g.lineTo(-w * 0.42, -w * 3); g.lineTo(w * 0.42, -w * 3); g.lineTo(w * 0.08, 0); g.fill(); g.restore(); }
  g.restore(); glow(g, x, y - w * 0.7, w * 1.25, "#ffb03a", 0.42 * a); put("chest-open", x, y0, w, { flip }); glow(g, x, y - w * 0.66, w * 0.55, "#ffe6a0", 0.36 * a);
}
/** A chest on its way down, trailing air. */
function sinking(x, y, w, t) { const im = I.chest, h = (w * im.height) / im.width, r = rng(x * 7 + y); glow(g, x, y, w * 1.25, "#ffc35a", 0.7); for (let i = 0; i < 13; i++) air(x + (r() - 0.5) * w * 0.9, y - w * 0.5 - r() * r() * 96, 1.4 + r() * 4.2, 0.85); g.save(); g.translate(x, y); g.rotate(t); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
/** Sand thrown up off the bed. */
const plume = (x, y, w, h, n, seed = 3, a = 0.5) => { const r = rng(seed); g.save(); g.filter = `blur(${4 * SS}px)`; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, q = 9 + r() * 20; g.fillStyle = rgba(r() < 0.5 ? "#e8cfa0" : "#a9a894", a * (0.35 + 0.65 * r())); g.beginPath(); g.arc(x + u * w, y + B - r() * h * (1 - Math.abs(u) * 0.6), q, 0, TAU); g.fill(); } g.restore(); };
/** A bubble gone: a ring of its own light and a little air. */
function pop(k, x, y, s = 1, seed = 1) { const r = rng(seed); glow(g, x, y, 40 * s, RIM[k], 0.75); g.save(); g.strokeStyle = rgba(RIM[k], 0.9); g.lineWidth = 2; g.beginPath(); g.arc(x, y, 21 * s, 0, TAU); g.stroke(); g.restore(); for (let i = 0; i < 7; i++) { const a = r() * TAU, d = (8 + r() * 24) * s; air(x + Math.cos(a) * d, y + Math.sin(a) * d - 6, 1.6 + r() * 3.6, 0.95); } }
/** The roots broken off short, the break still bright. */
function stubs() { const c = canvas(), r = rng(17); c.drawImage(I.roots, 0, -500, 390, 960); c.globalCompositeOperation = "destination-in"; c.beginPath(); c.moveTo(-5, -20); for (let i = 0; i <= 44; i++) c.lineTo((i / 44) * 400 - 5, 88 + (i % 2 ? 6 : -4) + (r() - 0.5) * 6); c.lineTo(395, -20); c.fill(); c.globalCompositeOperation = "source-atop"; for (const x of [62, 106, 284, 328]) { const q = c.createRadialGradient(x, 90, 0, x, 90, 26); q.addColorStop(0, "rgba(255,236,206,0.95)"); q.addColorStop(0.5, "rgba(255,150,90,0.6)"); q.addColorStop(1, "rgba(255,120,80,0)"); c.fillStyle = q; c.fillRect(x - 26, 60, 52, 50); } g.save(); g.shadowColor = "rgba(0,20,50,0.55)"; g.shadowBlur = 7 * SS; g.drawImage(c.canvas, 0, 0, W, H); g.restore(); }
/** The light coming down as the reef lets go: over everything, warm at the top. */
function flood(a) { g.save(); g.globalCompositeOperation = "screen"; const q = g.createLinearGradient(0, 0, 0, H * 0.72); q.addColorStop(0, `rgba(255,246,214,${a})`); q.addColorStop(0.5, `rgba(190,246,240,${a * 0.42})`); q.addColorStop(1, "rgba(190,246,240,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); g.filter = `blur(${9 * SS}px)`; for (const [x, w, d] of [[40, 22, 110], [128, 34, 170], [214, 26, 190], [300, 38, 230]]) { const s = g.createLinearGradient(0, 0, 0, H * 0.9); s.addColorStop(0, `rgba(255,252,226,${a * 0.75})`); s.addColorStop(1, "rgba(180,244,255,0)"); g.fillStyle = s; g.beginPath(); g.moveTo(x - w, -20); g.lineTo(x + w, -20); g.lineTo(x + d + w * 2.4, H * 0.9); g.lineTo(x + d - w * 1.4, H * 0.9); g.fill(); } g.restore(); }
/** The reef come down on the launcher: bubbles shoulder each other aside, rest on its brass and pile on the bed. */
function crush(L, dy, squash, steps = 260) {
  const P = placed(L, dy).map(([k, x, y, r, c]) => ({ k, x, y, r, c, y0: y })), bed = H - 24, arm = [...[148.5, 180, 211.5].map((d) => [LX + Math.cos((d * Math.PI) / 180) * 88.5, LY - Math.sin((d * Math.PI) / 180) * 88.5, 25]), [LX, LY, 61], [LX + 98, LY + 20, 27], [LX + 145, LY + 30, 24]];
  for (let n = 0; n < steps; n++) {
    for (const p of P) { p.y += (p.y0 + squash * (p.r / 9) - p.y) * 0.03; for (const [x, y, q] of arm) { const dx = p.x - x || 0.1, ey = p.y - y, d = Math.hypot(dx, ey), m = q + R; if (d < m) { p.x += (dx / d) * (m - d) * 0.6; p.y += (ey / d) * (m - d) * 0.6; } } p.x = clamp(p.x, R + 5, W - R - 5); p.y = Math.min(p.y, bed); }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = b.x - a.x, ey = b.y - a.y, d = Math.hypot(dx, ey) || 0.1, m = R * 1.93; if (d < m) { const s = ((m - d) / d) * 0.5; a.x -= dx * s; a.y -= ey * s; b.x += dx * s; b.y += ey * s; } }
  }
  return P.map((p) => [p.k, p.x, p.y, p.r, p.c]);
}
const HD = (o) => header({ id: "bubble", name: "Coral Pop", ...o });
const base = ({ sun = 1, n = 26, l = 1, reefLit = 0 } = {}) => { water({ sun }); far(B, reefLit); bubbles(n, 4); sand(); near(l); };
/** The chests a reef still holds keep their light, whatever happens to the rest. */
const hang = (P, held = 0, j = 0) => { shades(P); const r = rng(9); for (const [k, x, y] of [...P.filter((p) => p[0] !== "X"), ...P.filter((p) => p[0] === "X")]) ball(k, x, y, { rot: (r() - 0.5) * j, lit: k === "X" ? held : 0 }); };
const FR = {
  async start() { await HD({ score: 0, left: 1 }); base(); roots(); hang(placed(START)); rope(); launcher({ load: "J", next: ["C", "T"], speed: -1 }); finish(); },
  async mid() {
    await HD({ score: 74, left: 0.55 }); base(); chestAt(172, FLOOR, 36); chestAt(210, FLOOR, 36, 1);
    roots(); const P = placed(MID); shades(P);
    // The two crabs that hold the lower part, and what drops when the third joins them.
    for (const [k, x, y, r, c] of P) { const hold = r === 4 && c < 4, falls = r > 4 && c < 4; if (falls) glow(g, x, y, 34, "#9ff4ff", 0.32); ball(k, x, y, { lit: hold ? 1 : 0 }); if (falls) { g.save(); g.strokeStyle = "rgba(214,252,255,0.85)"; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R - 0.4, 0, TAU); g.stroke(); g.restore(); } }
    const [ex, ey] = at(4, 3), L = Math.hypot(ex - LX, ey - LY); ball("C", ex, ey, { a: 0.5 });
    for (let d = 74; d < L - 22; d += 15) { const t = d / L; g.fillStyle = `rgba(255,255,255,${0.96 - t * 0.3})`; g.beginPath(); g.arc(lerp(LX, ex, t), lerp(LY, ey, t), 3.3 - t * 1.1, 0, TAU); g.fill(); }
    rope(); launcher({ own: "KP" }); finish();
  },
  // The last roots break: everything they held is on its way down, the chests first.
  async "win-1"() {
    await HD({ score: 200, left: 0.2 }); base({ sun: 1.12 }); chestAt(160, 787, 62, 0, 0.5); chestAt(232, 788, 62, 1, 0.5); stubs(); rope();
    pop("C", 84, 116, 1, 4); pop("C", 118, 128, 1.1, 9); pop("J", 300, 120, 1.05, 14); launcher({ load: null, next: [], speed: -1, own: "KP" });
    const u = (y) => lerp(130, LY - 40, y);
    for (const [k, x, y, a] of [["F", 60, 0.10, -0.4], ["T", 146, 0.13, 0.6], ["S", 262, 0.12, -0.5], ["J", 340, 0.16, 0.4], ["T", 100, 0.27, 0.3], ["J", 214, 0.26, -0.3], ["S", 40, 0.38, 0.7], ["F", 306, 0.36, -0.6]]) { for (let i = 5; i > 0; i--) ball(k, x, u(y) - i * 9, { a: 0.05 + 0.03 * (5 - i) }); ball(k, x, u(y), { rot: a }); }
    for (const [x, y, w, t] of [[160, 0.42, 56, -0.22], [262, 0.52, 56, 0.26], [70, 0.70, 58, 0.18], [330, 0.80, 58, -0.2]]) sinking(x, u(y), w, t);
    flood(0.14); finish();
  },
  // One after another they burst open: four are, the fifth goes now, the sixth is just down.
  async "win-2"() {
    await HD({ score: 200, left: 0.2 }); base({ sun: 1.15, n: 30, l: 1.1, reefLit: 0.5 }); launcher({ load: null, next: [], speed: -1, own: "KP" }); plume(330, 742, 62, 36, 14, 4, 0.42);
    gold(48, 716, 58, 1); chestAt(344, 722, 58, 1, 0.75); gold(106, 756, 66, 1); gold(290, 758, 66, 1.35, 1); gold(160, 788, 72, 1.05); gold(232, 789, 72, 1.05, 1); glow(g, 290, 716 + B, 96, "#fff0b8", 0.55);
    const r = rng(12); for (let i = 0; i < 58; i++) air(195 + (r() - 0.5) * 340, 60 + r() * (LY - 170), 1.5 + r() * r() * 8, 0.85); flood(0.24); finish(0.2, 0.16);
  },
  async "win-3"() {
    await HD({ score: 200, left: 0.2 }); base({ sun: 1.25, n: 30, l: 1.2, reefLit: 1 }); launcher({ load: null, next: [], speed: -1, own: "KP" });
    gold(48, 716, 58, 0.9); gold(344, 718, 58, 0.9, 1); gold(106, 756, 66, 0.9); gold(290, 758, 66, 0.9, 1); gold(160, 788, 72, 1); gold(232, 789, 72, 1, 1);
    const r = rng(31); for (let i = 0; i < 40; i++) air(r() * W, 30 + r() * (LY - 120), 1.5 + r() * r() * 7, 0.8); flood(0.36); finish(0.18, 0.06);
  },
  // The reef comes down through the rope and drags it under.
  async "loss-1"() {
    await HD({ score: 96, left: 0.28 }); base(); chestAt(172, FLOOR, 40, 0, 0.6); chestAt(214, FLOOR, 40, 1, 0.6); const dy = ROPE + 26 - at(9, 4)[1]; roots(dy); hang(placed(LOST, dy), 0.55); rope({ hot: 1, drag: [[195, 44, 62]] });
    const r = rng(3); for (let i = 0; i < 26; i++) air(r() * W, ROPE - 210 + r() * 260, 1.5 + r() * 4.5, 0.85); launcher({ load: "J", next: ["T", "S"], speed: 0.1, own: "KP" }); finish();
  },
  async "loss-2"() {
    await HD({ score: 96, left: 0.28 }); base(); launcher({ load: "J", next: ["T", "S"], speed: -1, own: "KP" }); const dy = LY - 44 - at(9, 4)[1]; roots(dy); hang(crush(LOST, dy, 34), 0.8, 0.9); plume(195, 776, 190, 44, 34, 6, 0.5); chestAt(46, 786, 50, 0, 1); chestAt(344, 788, 50, 1, 1);
    const r = rng(8); for (let i = 0; i < 40; i++) air(r() * W, LY - 330 + r() * 360, 2 + r() * r() * 8, 0.9); finish(0.14, 0.36);
  },
  async "loss-3"() {
    await HD({ score: 96, left: 0.28 }); base({ sun: 1.05 }); launcher({ load: null, next: [], speed: -1, own: "KP" }); const dy = LY - 6 - at(9, 4)[1]; roots(dy); hang(crush(LOST, dy, 62), 1, 1.6); plume(195, 796, 190, 14, 14, 6, 0.32); chestAt(46, 789, 54, 0, 1.2); chestAt(344, 790, 54, 1, 1.2); finish(0.15, 0.2);
  },
  /** The close-up: each bubble as big as the sheet needs it. */
  async close() { await HD({ score: 74, left: 0.55 }); water({ sun: 0.8 }); g.fillStyle = "rgba(6,50,100,0.35)"; g.fillRect(0, 0, W, H); [..."CTFJSXKMP"].forEach((k, i) => { const x = 70 + (i % 3) * 125, y = 80 + Math.floor(i / 3) * 130; shade(x + 4, y + 10, 62, 62, 0.4); ball(k, x, y, { r: 54 }); }); finish(0.08, 0.1); },
};
await FR[frame]();
await done();
