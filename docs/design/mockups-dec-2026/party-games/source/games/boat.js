// Same Boat: a crew is only as fast as its strokes are together, and every oar is on one side.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, linear, path, circle, rr, rand, mix } = K;
const game = { name: "Same Boat", motif: "boat", get colour() { return css("--category-sports", "") || "#2ED3B7"; } };
const VOLT = { name: "Volt", hull: "#4D8CFF", crew: ["sam", "ali", "kit"] }, SURGE = { name: "Surge", hull: "#FF8A5C", crew: ["priya", "maya", "jo"] };

/** The river from above. Bends are one sine; `cam` slides the course under the camera. */
const bend = (x, o) => o.mid + Math.sin((x + o.cam) / o.k) * o.a;
function river(g, w, h, o) {
  const r = rand(77), step = 24, half = o.half;
  g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#173A22"], [0.5, "#1D4729"], [1, "#12301C"]]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = rgba(r() > 0.5 ? "#2E6B3C" : "#0E2716", 0.35); g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 44, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
  const edge = (off, d) => { const p = []; for (let x = -40; x <= w + 40; x += step) p.push([x, bend(x, o) + d * (half + off + Math.sin((x + o.cam) / 61) * 7 * o.s)]); return p; };
  const band = (off) => path(g, [...edge(off, -1), ...edge(off, 1).reverse()], true);
  band(34 * o.s); g.fillStyle = "#8C7447"; g.fill(); band(20 * o.s); g.fillStyle = "#6B5A38"; g.fill();
  band(0); g.save(); g.clip();
  g.fillStyle = linear(g, 0, o.mid - half - o.a, 0, o.mid + half + o.a, [[0, "#0A4E60"], [0.5, "#0E6E80"], [1, "#0A4A5C"]]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = r() * w, off = (r() * 2 - 1) * half * 0.92, len = (60 + r() * 190) * o.s; g.strokeStyle = rgba(r() > 0.6 ? "#BDF3F5" : "#053543", 0.1 + r() * 0.16); g.lineWidth = (2 + r() * 4) * o.s; g.beginPath(); for (let k = 0; k <= 8; k++) { const px = x + (len * k) / 8, py = bend(px, o) + off; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  g.restore();
  for (const d of [-1, 1]) { g.strokeStyle = rgba("#D9FBFF", 0.35); g.lineWidth = 5 * o.s; path(g, edge(-4, d)); g.stroke(); }
  // Trees and reeds on the banks
  for (let i = 0; i < 46; i++) { const x = r() * w, d = i % 2 ? 1 : -1, y = bend(x, o) + d * (half + (80 + r() * 220) * o.s), s = (34 + r() * 40) * o.s; if (y < -80 || y > h + 80) continue; g.fillStyle = rgba("#050B14", 0.35); circle(g, x + s * 0.2, y + s * 0.28, s); g.fill(); const f = g.createRadialGradient(x - s * 0.3, y - s * 0.35, s * 0.1, x, y, s); f.addColorStop(0, "#5BA85A"); f.addColorStop(1, "#1F5530"); g.fillStyle = f; g.beginPath(); for (let a = 0; a < 8; a++) { const t = (a / 8) * 6.283; g.moveTo(x, y); g.arc(x + Math.cos(t) * s * 0.55, y + Math.sin(t) * s * 0.55, s * 0.5, 0, 7); } g.fill(); }
}
function rock(g, x, y, s, seed = 3) {
  const r = rand(seed * 971), pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, d = s * (0.78 + r() * 0.3); return [x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.86]; });
  g.strokeStyle = rgba("#E8FDFF", 0.55); g.lineWidth = s * 0.16; path(g, pts, true); g.stroke(); g.fillStyle = "#4C5A70"; g.fill();
  path(g, pts.map(([a, b]) => [x + (a - x) * 0.74 - s * 0.08, y + (b - y) * 0.7 - s * 0.12]), true); g.fillStyle = "#7F8DA3"; g.fill(); path(g, pts.map(([a, b]) => [x + (a - x) * 0.4 - s * 0.16, y + (b - y) * 0.36 - s * 0.22]), true); g.fillStyle = "#A9B5C6"; g.fill();
}
function gate(g, x, y, gap, s, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.setLineDash([14 * s, 12 * s]); g.strokeStyle = rgba("#EEF2FF", 0.5); g.lineWidth = 4 * s; path(g, [[0, -gap / 2], [0, gap / 2]]); g.stroke(); g.setLineDash([]);
  for (const d of [-1, 1]) { g.fillStyle = rgba("#050B14", 0.3); circle(g, 5 * s, d * gap / 2 + 7 * s, 22 * s); g.fill(); g.fillStyle = "#EEF2FF"; circle(g, 0, d * gap / 2, 22 * s); g.fill(); g.fillStyle = "#FF7A3D"; circle(g, 0, d * gap / 2, 14 * s); g.fill(); g.fillStyle = "#EEF2FF"; circle(g, 0, d * gap / 2, 5 * s); g.fill(); }
  g.restore();
}
function finish(g, x, y, half, s) { const n = Math.ceil(half * 2 / (26 * s)); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { g.fillStyle = (i + k) % 2 ? "#EEF2FF" : "#0A1024"; g.globalAlpha = 0.9; g.fillRect(x + (k - 1.5) * 26 * s, y - half + i * 26 * s, 26 * s, 26 * s); } g.globalAlpha = 1; }
/** One boat pointing along +x. `st[i]`: that rower's stroke, -1 catch to 1 finish; "rest" lifts the oar; `sp[i]` splashes. */
function boat(g, x, y, ang, team, s, { st = [], sp = [], wake = 1 } = {}) {
  const n = team.crew.length, L = (150 + n * 130) * s, W = 78 * s, seat = (i) => -L / 2 + (130 + i * 126) * s;
  g.save(); g.translate(x, y); g.rotate(ang);
  for (let i = 0; i < 5; i++) { g.strokeStyle = rgba("#D9FBFF", 0.26 * wake * (1 - i / 6)); g.lineWidth = 5 * s; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-L / 2 - i * 60 * s, d * (W * 0.32 + i * 13 * s)); g.lineTo(-L / 2 - (i * 60 + 44) * s, d * (W * 0.42 + i * 17 * s)); g.stroke(); } }
  const hull = (k) => { g.beginPath(); g.moveTo(L / 2 * (k > 0.9 ? 1 : 0.95), 0); g.bezierCurveTo(L * 0.36, -W * 0.56 * k, L * 0.1, -W * 0.62 * k, -L * 0.3, -W * 0.52 * k); g.quadraticCurveTo(-L * 0.47, -W * 0.44 * k, -L * 0.49, 0); g.quadraticCurveTo(-L * 0.47, W * 0.44 * k, -L * 0.3, W * 0.52 * k); g.bezierCurveTo(L * 0.1, W * 0.62 * k, L * 0.36, W * 0.56 * k, L / 2 * (k > 0.9 ? 1 : 0.95), 0); g.closePath(); };
  g.save(); g.translate(8 * s, 14 * s); g.fillStyle = rgba("#021820", 0.45); hull(1.06); g.fill(); g.restore();
  // oars under the rowers
  team.crew.forEach((id, i) => { const both = n % 2 === 1 && i === n - 1, sides = both ? [-1, 1] : [i % 2 ? 1 : -1], t = st[i] ?? 0, rest = t === "rest"; for (const d of sides) { const len = (both ? 84 : 116) * s, a = rest ? 1.05 : -(t || 0) * 0.62, bx = seat(i) + 16 * s, by = d * W * 0.44, tx = bx + Math.sin(a) * len, ty = by + d * Math.cos(a) * len;
    if (!rest) { g.strokeStyle = rgba("#D9FBFF", 0.5); g.lineWidth = 4 * s; for (const k of [1, 1.6]) { g.beginPath(); g.ellipse(tx + 10 * s * k, ty, 22 * s * k, 13 * s * k, 0, 0, 7); g.globalAlpha = 1 / k; g.stroke(); g.globalAlpha = 1; } }
    if (sp[i]) { const r = rand(i * 31 + 5); for (let k = 0; k < 22; k++) { const q = r() * 6.28, dd = r() * 74 * s; g.fillStyle = rgba("#EFFFFF", 0.85 - r() * 0.4); circle(g, tx + Math.cos(q) * dd, ty + Math.sin(q) * dd * 0.8, (4 + r() * 11) * s); g.fill(); } }
    g.strokeStyle = "#E9D9B4"; g.lineWidth = 9 * s; path(g, [[bx - Math.sin(a) * 30 * s, by - d * Math.cos(a) * 30 * s], [tx, ty]]); g.stroke(); g.save(); g.translate(tx, ty); g.rotate(-a * d); g.fillStyle = col(id); rr(g, -13 * s, -30 * s + (d > 0 ? 8 : -8) * s, 26 * s, 60 * s, 10 * s); g.fill(); g.restore(); } });
  g.fillStyle = mix(team.hull, "#0A1024", 0.25); hull(1.04); g.fill(); g.fillStyle = "#EEF2FF"; hull(0.9); g.fill(); g.fillStyle = "#6A4A2C"; hull(0.74); g.fill(); g.save(); hull(0.74); g.clip(); g.fillStyle = "#8B6238"; for (let i = 0; i < n; i++) g.fillRect(seat(i) - 14 * s, -W, 28 * s, W * 2); g.restore();
  const heads = [];
  team.crew.forEach((id, i) => { const t = st[i] === "rest" ? 0 : st[i] ?? 0, px = seat(i) - t * 12 * s; g.fillStyle = mix(col(id), "#0A1024", 0.38); g.beginPath(); g.ellipse(px, 0, 21 * s, 33 * s, 0, 0, 7); g.fill(); const c = Math.cos(ang), q = Math.sin(ang); heads.push([x + (px + 6 * s) * c, y + (px + 6 * s) * q, id]); });
  g.restore();
  return heads;
}
const heads = (root, hs, size, dy) => add(root, hs.map(([x, y, id]) => mid(x, y + dy, disc(id, size, { style: "box-shadow:0 3px 10px #0008;" }))).join(""));
/** The strokes of one crew against the beat: three bars on top of each other is "as one". */
const beat = (crew, off, w, h) => `<span style="position:relative;display:block;flex:1;height:${h}px;border-radius:${h / 5}px;background:${css("--jz-bg")};border:2px solid ${css("--jz-line")}"><i style="position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:${css("--jz-text-3")}"></i>${crew.map((id, i) => off[i] === null ? "" : `<i style="position:absolute;left:${50 + off[i] * 46}%;top:${h * 0.13}px;bottom:${h * 0.13}px;width:${Math.max(6, h * 0.16)}px;margin-left:-${Math.max(3, h * 0.08)}px;border-radius:9px;background:${col(id)}"></i>`).join("")}</span>`;
const crewHud = (team, left, off, word, good, gates, wide = 700) => `<div class="abs panel" style="${left}top:136px;width:${wide}px;height:124px;display:flex;align-items:center;gap:22px;padding:0 24px"><span style="width:150px"><span class="wide" style="display:block;font-size:42px;line-height:48px">${team.name}</span><span class="t2" style="font-size:28px;white-space:nowrap">${gates} ${gates === 1 ? "gate" : "gates"}</span></span>${beat(team.crew, off, 170, 72)}<span class="wide" style="width:190px;font-size:38px;line-height:42px;color:${css(good ? "--jz-win" : good === false ? "--jz-loss" : "--jz-text")}">${word}</span></div>`;
const course = (a, b, c) => `<div class="abs" style="left:300px;right:300px;bottom:30px;height:116px"><i style="position:absolute;left:0;right:0;top:50px;height:16px;border-radius:10px;background:${css("--jz-bg")};border:3px solid ${css("--jz-line")}"></i>${[a, b, ...(c ? [c] : [])].map(([t, v], i) => `<span class="pill" style="position:absolute;left:${v}%;top:${i % 2 ? 68 : 0}px;height:48px;padding:0 18px;font-size:30px;background:${t.hull};border-color:${css("--jz-bg")};color:${css("--jz-bg")};transform:translateX(-50%)">${t.name}</span>`).join("")}</div>`;
/** A TV scene: the river, what is in it, the boats, the words. */
function scene(r, { o = {}, rocks = [], gates = [], boats, fin, sub = "Two crews of three", clock, hud, prog, extra = "", dark, S = 1 }) {
  const w = 1920, h = 968, g = canvas(r, w, h, 0, 112), O = { cam: 0, k: 420, a: 60, mid: 500, half: 322, s: 1, ...o }; river(g, w, h, O);
  if (fin) finish(g, fin, bend(fin, O), O.half, 1); gates.forEach(([x, dy, gap, a]) => gate(g, x, bend(x, O) + dy, gap, 1, a)); rocks.forEach(([x, dy, s], i) => rock(g, x, bend(x, O) + dy, s, i + 2));
  boats.forEach((b) => { const hs = boat(g, b.x, bend(b.x, O) + b.dy, b.a ?? 0, b.t, b.s ?? S, b); heads(r, hs, Math.max(56, 58 * (b.s ?? S)), 112); });
  if (dark) { const v = canvas(r, w, h, 0, 112); v.fillStyle = rgba("#05070F", dark); v.fillRect(0, 0, w, h); }
  add(r, K.tvHead({ game, sub, clock })); if (hud) add(r, hud); if (prog) add(r, course(...prog)); if (extra) add(r, extra);
}
const L = "left:48px;", R = "right:48px;";
const TV = {
  s1: (r) => scene(r, { o: { cam: 0 }, fin: 1010, gates: [[1560, 0, 330]], boats: [{ t: VOLT, x: 640, dy: -158, st: [-1, -1, -1], wake: 0 }, { t: SURGE, x: 640, dy: 158, st: [-1, -1, -1], wake: 0 }], extra: K.shout("Row together or don’t bother", 176, 88) + K.caption("Every oar is on one side. Pull on the same beat.") }),
  s2: (r) => scene(r, { o: { cam: 380 }, clock: [71, 75], gates: [[1640, 0, 330]], boats: [{ t: VOLT, x: 790, dy: -160, a: 0.1, st: [0.9, -0.7, 0.2], sp: [1, 0, 0], wake: 0.4 }, { t: SURGE, x: 640, dy: 165, a: -0.12, st: [-0.6, 0.8, -1], sp: [0, 1, 0], wake: 0.4 }], hud: crewHud(VOLT, L, [-0.8, 0.1, 0.7], "Splash", false, 0) + crewHud(SURGE, R, [0.2, -0.9, 0.85], "Splash", false, 0), prog: [[VOLT, 9], [SURGE, 3]] }),
  s3: (r) => scene(r, { o: { cam: 1300 }, clock: [55, 75], rocks: [[1520, 130, 62]], gates: [[1330, -60, 300, 0.1]], boats: [{ t: VOLT, x: 960, dy: -90, a: -0.1, st: [0.7, 0.7, 0.7] }, { t: SURGE, x: 480, dy: 130, a: 0.05, st: [0.2, 0.5, -0.3], sp: [0, 0, 1], wake: 0.6 }], hud: crewHud(VOLT, L, [-0.03, 0.03, 0], "As one", true, 1) + crewHud(SURGE, R, [-0.1, 0.12, 0.62], "Jo’s late", undefined, 1), prog: [[VOLT, 30], [SURGE, 19]] }),
  mid: (r) => scene(r, { o: { cam: 2320, a: 95 }, clock: [38, 75], rocks: [[1500, -160, 72], [1600, -80, 48], [300, 230, 40]], gates: [[1700, 170, 230, 0.12]], boats: [{ t: VOLT, x: 1010, dy: -160, a: 0.2, st: [0.7, "rest", 0.7] }, { t: SURGE, x: 830, dy: 170, a: 0.1, st: [0.6, 0.6, 0.6] }], hud: crewHud(VOLT, L, [0.05, null, -0.05], "Right rests", undefined, 3) + crewHud(SURGE, R, [0, 0.04, -0.04], "As one", true, 2), prog: [[VOLT, 55], [SURGE, 45]] }),
  s5: (r) => scene(r, { o: { cam: 2860, a: 95 }, clock: [31, 75], rocks: [[1010, 118, 78], [1110, 20, 44]], boats: [{ t: SURGE, x: 700, dy: 110, a: 0.24, st: [0.8, "rest", 0.2], sp: [1, 0, 1], wake: 0.2 }, { t: VOLT, x: 1430, dy: -20, a: -0.08, st: ["rest", 0.3, 0.3] }], hud: crewHud(VOLT, L, [null, 0.04, -0.03], "Left rests", undefined, 4) + crewHud(SURGE, R, [0.3, null, -0.55], "On the rocks", false, 2), prog: [[VOLT, 66], [SURGE, 52]], extra: `<div class="abs wide" style="left:60px;top:372px;font-size:84px;line-height:1;text-shadow:0 4px 34px #000,0 0 8px #000">“Your OTHER left”</div>` }),
  s6: (r) => scene(r, { o: { cam: 4100, a: 36 }, clock: [9, 75], gates: [[1500, 0, 420]], boats: [{ t: VOLT, x: 940, dy: -162, st: [0.9, -0.2, 0.6], sp: [0, 1, 0], wake: 0.8 }, { t: SURGE, x: 900, dy: 162, st: [0.8, 0.8, 0.8], wake: 1.2 }], hud: crewHud(VOLT, L, [0.2, -0.75, 0.1], "Ali’s early", undefined, 6) + crewHud(SURGE, R, [0.02, -0.02, 0], "As one", true, 5), prog: [[VOLT, 91], [SURGE, 88]] }),
  moment: (r) => { const S = 1.5; scene(r, { o: { cam: 4900, a: 10, half: 370, mid: 520 }, fin: 1420, S, boats: [{ t: VOLT, x: 1035, dy: -172, st: [1, 1, 1], wake: 1.4 }, { t: SURGE, x: 1014, dy: 190, st: [0.8, 0.8, 0.8], wake: 1.4 }], sub: "The line" });
    add(r, `<div class="abs" style="right:48px;top:520px;width:380px;text-align:right"><div class="wide" style="font-size:112px;line-height:1;text-shadow:0 4px 30px #000,0 0 8px #000">By a nose</div><div style="font-size:42px;margin-top:20px;text-shadow:0 2px 14px #000">Volt by a tenth<br>of a second</div></div>`); },
  s8: (r) => scene(r, { o: { cam: 4900, a: 10 }, dark: 0.55, sub: "Home", boats: [{ t: VOLT, x: 760, dy: -110, st: [0, 0, 0], wake: 0 }, { t: SURGE, x: 1080, dy: 40, st: [0, 0, 0], wake: 0 }], extra: K.shout("Volt take it", 170, 110, "14 strokes as one, the best run of the race") + K.tvScores([["kit", 182], ["sam", 181], ["ali", 179], ["jo", 173], ["maya", 166], ["priya", 164]]) }),
  twelve: (r) => { const A = { name: "Volt", hull: VOLT.hull, crew: ["sam", "ali", "theo", "zara"] }, B = { name: "Surge", hull: SURGE.hull, crew: ["priya", "maya", "finn", "noor"] }, C = { name: "Flux", hull: "#B26BFF", crew: ["kit", "jo", "leo", "ivy"] };
    scene(r, { o: { cam: 1500, a: 40, half: 350, mid: 552 }, S: 0.84, sub: "12 players, three crews of four", clock: [44, 75], rocks: [[1560, -60, 52]], gates: [[1700, 170, 230]], boats: [{ t: A, x: 760, dy: -212, st: [0.7, 0.7, 0.7, 0.7] }, { t: B, x: 1010, dy: 10, a: 0.04, st: [0.1, 0.1, -0.5, 0.1], sp: [0, 0, 1, 0] }, { t: C, x: 560, dy: 228, st: [0.5, 0.5, 0.5, 0.5] }], hud: crewHud(A, L, [0.03, -0.03, 0, 0.05], "As one", true, 2, 596) + crewHud(B, "left:662px;", [0, 0.05, -0.7, -0.04], "Finn’s early", undefined, 3, 596) + crewHud(C, R, [0.1, -0.08, 0.02, -0.02], "Together", undefined, 1, 596), prog: [[C, 34], [A, 45], [B, 58]] }); },
};

/* ---- phones ---- */
function pull(root, w, h, { online = false, left = 0.5, off = [0.05, null, -0.05], word = "Turning right", sub = "You’re the left side", rest = false, press = false, score = 74, line = "Volt, 3 gates", mark = "In front by a boat", cam = 2320 }) {
  const tall = h > 700, g = canvas(root, w, h); g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#052631"], [1, "#0A4453"]]); g.fillRect(0, 0, w, h); let y = 64;
  if (online) { const H = tall ? 300 : 212, c = canvas(root, w, H, 0, 52), S = 0.42, O = { cam: cam * S, k: 420 * S, a: 95 * S, mid: H * 0.52, half: H * 0.36, s: S }; river(c, w, H, O); rock(c, w * 0.93, bend(w * 0.93, O) - H * 0.19, 22, 2); gate(c, w * 0.95, bend(w * 0.95, O) + H * 0.16, 66, S);
    const a = boat(c, w * 0.55, bend(w * 0.55, O) - H * 0.16, 0.2, VOLT, S * 1.05, { st: [0.7, "rest", 0.7] }), b = boat(c, w * 0.36, bend(w * 0.36, O) + H * 0.17, 0.12, SURGE, S * 1.05, { st: [0.6, 0.6, 0.6] }); heads(root, [...a, ...b], 25, 52); y = 52 + H + 10; }
  const bh = tall ? 58 : 46; add(root, `<div class="abs" style="left:16px;right:16px;top:${y}px;display:flex;align-items:center;gap:12px">${beat(VOLT.crew, off, 88, bh)}<span class="wide" style="width:112px;font-size:18px;line-height:21px">${word}</span></div>`); y += bh + 10;
  if (!online) { // your seat, from above
    const S = tall ? 0.42 : 0.335, H = tall ? 158 : 126, c = canvas(root, w, H, 0, y); heads(root, boat(c, w / 2, H / 2, 0, VOLT, S, { st: [rest ? "rest" : 0.3, off[1] === null && off[0] !== null ? "rest" : 0.3, 0.3], wake: 0 }), 28, y); y += H + 6; add(root, `<div class="abs" style="left:0;right:0;top:${y}px;text-align:center;font-size:17px">${sub}</div>`); y += 32; }
  const H = h - y - (tall ? 26 : 16), c = col("sam"), g2 = canvas(root, w, h);
  g2.fillStyle = css("--jz-bg"); rr(g2, 16, y + 7, w - 32, H, 26); g2.fill(); g2.fillStyle = rest ? css("--jz-surface-2") : linear(g2, 0, y, 0, y + H, [[0, mix(c, "#ffffff", 0.18)], [1, mix(c, "#0A1024", 0.2)]]); rr(g2, 16, y + (press ? 6 : 0), w - 32, H - 7, 26); g2.fill();
  const cy = y + H / 2 - 4, R = Math.min(H * 0.36, 118), t = rest ? css("--jz-text-2") : css("--jz-bg"); g2.save(); rr(g2, 16, y, w - 32, H - 7, 26); g2.clip(); for (let i = 1; i < 5; i++) { g2.strokeStyle = rgba(rest ? "#B5C6DD" : "#0A1024", 0.2 - i * 0.03); g2.lineWidth = 6; circle(g2, w / 2, cy, R * (0.62 + i * 0.32)); g2.stroke(); } g2.restore();
  if (online && !rest) { g2.strokeStyle = css("--jz-white"); g2.lineWidth = 7; g2.beginPath(); g2.arc(w / 2, cy, R, -1.57, -1.57 + 4.6); g2.stroke(); }
  add(root, `<div class="abs" style="left:0;right:0;top:${cy}px;transform:translateY(-50%);text-align:center;color:${t}"><div class="wide" style="font-size:${online && !tall ? 40 : 56}px;line-height:1;font-weight:900">${rest ? "Rest" : "Pull"}</div><div style="font-size:16px;margin-top:8px">${rest ? "Let the right side turn you" : online ? "when the ring closes" : "on the shout"}</div></div>`);
  add(root, K.phHead({ game, left, line, score }));
}
const card = (o) => (r, w, h) => { const g = canvas(r, w, h); g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#052631"], [1, "#0A4453"]]); g.fillRect(0, 0, w, h); add(r, K.phHead({ game, left: o.left ?? 1, line: o.line, score: o.score ?? 0 })); add(r, K.phCard(o)); if (o.eyes) add(r, K.eyes()); };
const ph = (w, h, draw) => ({ kind: "ph", w, h, draw }), T = (id) => ({ kind: "tv", draw: TV[id] }), P = (o) => ph(390, 844, (r, w, h) => pull(r, w, h, o));
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  "phone-tv-375x667": ph(375, 667, (r, w, h) => pull(r, w, h, {})), "phone-tv-390x844": P({}),
  "phone-online-375x667": ph(375, 667, (r, w, h) => pull(r, w, h, { online: true })), "phone-online-390x844": P({ online: true }),
  ...Object.fromEntries(["s1", "s2", "s3", "mid", "s5", "s6", "moment", "s8"].map((s, i) => [`story-${i + 1}-tv`, T(s)])),
  "story-1-ph": P({ off: [null, null, null], word: "Ready", left: 1, score: 0, line: "Volt" }), "story-2-ph": P({ off: [-0.8, 0.1, 0.7], word: "You’re early", left: 0.95, score: 2, line: "Volt" }),
  "story-3-ph": P({ off: [-0.03, 0.03, 0], word: "As one", press: true, left: 0.73, score: 38, line: "Volt, 1 gate" }), "story-4-ph": P({}),
  "story-5-ph": P({ rest: true, off: [null, 0.04, -0.03], word: "Turning left", left: 0.41, score: 96, line: "Volt, 4 gates" }), "story-6-ph": P({ off: [0.2, -0.75, 0.1], word: "Ali’s early", left: 0.12, score: 151, line: "Volt, 6 gates" }),
  "story-7-ph": ph(390, 844, card({ title: "You won it", sub: "A tenth of a second.<br>Go on, be unbearable about it.", score: 178, line: "Volt", eyes: true })), "story-8-ph": ph(390, 844, card({ title: "181", sub: "138 for the crew, 43 for your timing.<br>2nd this round.", score: 181, line: "Round over" })),
};
