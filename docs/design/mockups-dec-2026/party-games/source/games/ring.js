// Ring Out, on the count: everyone aims in secret, then every shove goes at the same instant.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, linear, path, circle, rr, rand, mix } = K;
const game = { name: "Ring Out", motif: "ring", get colour() { return "#FF6BD6"; } };
const SEG = 16;
/** The floor lies in perspective: (u, v) on a unit disc to the screen, with a little depth scale. */
const view = (cx, cy, rx, ry) => (u, v) => { const k = 1 + v * 0.13; return [cx + u * rx * k, cy + v * ry * (1 + v * 0.05), k]; };
function sky(g, w, h) { g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#12082A"], [0.55, "#2A1248"], [1, "#0C0618"]]); g.fillRect(0, 0, w, h); const r = rand(41); for (let i = 0; i < 90; i++) { g.fillStyle = rgba("#E9D8FF", 0.1 + r() * 0.35); circle(g, r() * w, r() * h * 0.7, 0.8 + r() * 2.2); g.fill(); } radial(g, w / 2, h * 0.62, w * 0.55, [[0, rgba("#FF6BD6", 0.2)], [1, rgba("#FF6BD6", 0)]], [0, 0, w, h]); }
/** The platform: sixteen stone wedges round a hub. `gone` have dropped, `next` are cracking, `kick` are held by the crowd. */
function floor(g, P, { gone = [], next = [], kick = {}, drop = 90 }) {
  const ring = (a0, a1, r0, r1) => { const n = 7, p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / n); p.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return p.map(([u, v]) => { const [x, y] = P(u, v); return [x, y]; }); };
  const A = (i) => (i / SEG) * Math.PI * 2 - Math.PI / 2;
  const inner = 0.66;
  const body = Array.from({ length: 65 }, (_, i) => P(Math.cos((i / 64) * 6.2832) * inner, Math.sin((i / 64) * 6.2832) * inner));
  // thickness
  for (let i = 0; i < SEG; i++) if (!gone.includes(i)) { const a = (A(i) + A(i + 1)) / 2; if (Math.sin(a) > -0.15) { const q = ring(A(i) + 0.012, A(i + 1) - 0.012, inner, 1), top = q.slice(0, 8), low = top.map(([x, y]) => [x, y + drop]).reverse(); g.fillStyle = linear(g, 0, top[4][1], 0, top[4][1] + drop, [[0, kick[i] ? mix(kick[i], "#0A1024", 0.55) : "#1B2647"], [1, "#080C1C"]]); path(g, [...top, ...low], true); g.fill(); } }
  { const low = body.filter(([, y], i) => i > 0 && i < 33); g.fillStyle = linear(g, 0, low[16][1], 0, low[16][1] + drop, [[0, "#1B2647"], [1, "#080C1C"]]); path(g, [...low, ...low.map(([x, y]) => [x, y + drop]).reverse()], true); g.fill(); }
  for (let i = 0; i < SEG; i++) { if (gone.includes(i)) continue; const q = ring(A(i) + 0.012, A(i + 1) - 0.012, inner + 0.012, 1), c = kick[i]; g.fillStyle = c ? mix(c, "#16203E", 0.3) : i % 2 ? "#324478" : "#2A3A66"; path(g, q, true);
    if (c) glow(g, c, 26, () => g.fill()); else g.fill(); g.strokeStyle = rgba("#EEF2FF", 0.12); g.lineWidth = 2; g.stroke();
    if (next.includes(i)) { const r = rand(i * 13 + 5), a = (A(i) + A(i + 1)) / 2; path(g, q, true); g.fillStyle = rgba("#FF8A3D", 0.28); g.fill(); g.strokeStyle = "#FFB27A"; g.lineWidth = 3; for (let k = 0; k < 3; k++) { let u = inner + 0.02, b = a + (r() - 0.5) * 0.26; g.beginPath(); g.moveTo(...P(Math.cos(b) * u, Math.sin(b) * u).slice(0, 2)); while (u < 0.99) { u += 0.07; b += (r() - 0.5) * 0.1; g.lineTo(...P(Math.cos(b) * Math.min(1, u), Math.sin(b) * Math.min(1, u)).slice(0, 2)); } g.stroke(); } } }
  path(g, body, true); g.fillStyle = "#3A4E88"; g.fill();
  for (const [r, c, w] of [[0.64, rgba("#EEF2FF", 0.22), 3], [0.4, rgba("#0A1024", 0.35), 5], [0.16, rgba("#EEF2FF", 0.16), 4]]) { path(g, Array.from({ length: 64 }, (_, i) => P(Math.cos((i / 64) * 6.2832) * r, Math.sin((i / 64) * 6.2832) * r)), true); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
  const [bx, by] = P(0, 0); g.save(); g.translate(bx, by); g.scale(1, 0.55); g.fillStyle = rgba("#EEF2FF", 0.1); g.beginPath(); g.moveTo(14, -60); g.lineTo(-34, 14); g.lineTo(-2, 14); g.lineTo(-14, 62); g.lineTo(38, -16); g.lineTo(6, -16); g.closePath(); g.fill(); g.restore();
}
/** A player: a fat round bumper with a rubber skirt. Size matches the sim's round body. */
function bumper(g, x, y, s, id, { lean = 0, fall } = {}) {
  const c = col(id); g.save(); if (fall) g.globalAlpha = fall; if (!fall) { g.fillStyle = rgba("#050310", 0.45); g.beginPath(); g.ellipse(x + 6 * s, y + 9 * s, 74 * s, 40 * s, 0, 0, 7); g.fill(); }
  g.translate(x, y); g.rotate(lean);
  g.fillStyle = "#0A0F20"; g.beginPath(); g.ellipse(0, 0, 70 * s, 38 * s, 0, 0, 7); g.fill(); g.fillRect(-70 * s, -18 * s, 140 * s, 18 * s); g.fillStyle = "#26345F"; g.beginPath(); g.ellipse(0, -18 * s, 70 * s, 38 * s, 0, 0, 7); g.fill();
  g.fillStyle = linear(g, -56 * s, 0, 56 * s, 0, [[0, mix(c, "#ffffff", 0.25)], [0.45, c], [1, mix(c, "#0A1024", 0.45)]]); g.beginPath(); g.moveTo(-56 * s, -24 * s); g.bezierCurveTo(-60 * s, -112 * s, 60 * s, -112 * s, 56 * s, -24 * s); g.bezierCurveTo(40 * s, 4 * s, -40 * s, 4 * s, -56 * s, -24 * s); g.fill();
  g.fillStyle = rgba("#ffffff", 0.3); g.beginPath(); g.ellipse(-22 * s, -72 * s, 17 * s, 10 * s, -0.5, 0, 7); g.fill(); g.restore();
  return [x + Math.sin(lean) * 46 * s, y - Math.cos(lean) * 46 * s];
}
const face = (x, y, id, size) => mid(x, y, `<span style="font-size:${size}px;font-weight:900;color:${K.ink(id)};line-height:1">${nm(id)[0]}</span>`);
/** A shove's streak along the floor. */
function streak(g, P, a, b, c, w = 22) { const [x1, y1] = P(...a), [x2, y2] = P(...b), l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l * w, ny = (x2 - x1) / l * w; g.fillStyle = linear(g, x1, y1, x2, y2, [[0, rgba(c, 0)], [1, rgba(c, 0.85)]]); path(g, [[x1, y1], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny]], true); g.fill(); }
function burst(g, x, y, s, seed) { const r = rand(seed); g.fillStyle = "#FFF4D2"; g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, d = s * (i % 2 ? 0.42 : 0.8 + r() * 0.35); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75); } g.closePath(); glow(g, "#FFB27A", 24, () => g.fill()); }
/** The whole arena. players: [id, u, v, {lean, fall, lock}] */
export function arena(root, w, h, o, y0 = 0) {
  const g = canvas(root, w, h, 0, y0); sky(g, w, h); const P = view(o.cx ?? w / 2, o.cy ?? h * 0.55, o.rx ?? w * 0.36, o.ry ?? h * 0.36), s = o.s ?? 1; floor(g, P, { drop: 90 * s, ...o });
  (o.streaks ?? []).forEach(([a, b, id]) => streak(g, P, a, b, col(id), 24 * s));
  const ps = [...o.players].sort((a, b) => a[2] - b[2]);
  for (const [id, u, v, e = {}] of ps) { const [x, y, k] = P(u, v), [fx, fy] = bumper(g, x + (e.dx ?? 0), y + (e.dy ?? 0), s * k * (e.k ?? 1), id, e); if (o.letters !== false && !e.fall) add(root, face(fx, y0 + fy - 4 * s, id, Math.max(o.min ?? 30, 46 * s * k))); if (e.name) add(root, `<div class="tag" style="left:${fx}px;top:${y0 + fy + 62 * s * k}px">${e.name}</div>`); }
  (o.bursts ?? []).forEach(([u, v, z], i) => { const [x, y] = P(u, v); burst(g, x, y - 40 * s, z * s, i + 3); });
  return { g, P };
}
const TVA = (r, o, sub, clock) => { const a = arena(r, 1920, 968, { cy: 500, rx: 690, ry: 330, ...o }, 112); add(r, K.tvHead({ game, sub, clock })); return a; };
const locks = (list, out = []) => `<div class="abs" style="left:48px;right:48px;bottom:36px;display:flex;gap:16px;justify-content:center">${list.map(([p, t]) => `<span class="pill" style="font-size:32px;padding:10px 24px 10px 12px">${disc(p, 56)}${nm(p)}<span class="${t === "Locked" ? "" : "t2"}" style="display:flex;align-items:center;gap:10px;margin-left:6px">${t === "Locked" ? K.ICON.lock(32) : t}</span></span>`).join("")}</div>`;
const START = [["sam", -0.52, 0.12], ["priya", 0.1, 0.46], ["ali", 0.52, 0.16], ["kit", 0.3, -0.34], ["jo", -0.36, 0.55], ["maya", -0.2, -0.4]];
const FOUR = [["sam", -0.5, 0.1], ["priya", 0.02, 0.5], ["kit", 0.46, 0.05], ["maya", -0.05, -0.36]];
const TV = {
  s1: (r) => { TVA(r, { players: START.map((p) => [...p, { name: nm(p[0]) }]) }, "Count 1"); add(r, K.shout("Aim. Don’t tell them where.", 150, 84)); },
  s2: (r) => { TVA(r, { players: START, next: [2, 11] }, "Count 1", [2, 5]); add(r, K.shout("Two", 146, 130) + locks([["sam", "Locked"], ["priya", "Locked"], ["ali", "Aiming"], ["kit", "Locked"], ["jo", "Aiming"], ["maya", "Locked"]])); },
  s3: (r) => { TVA(r, { next: [2, 11], streaks: [[[-0.52, 0.12], [-0.1, 0.02], "sam"], [[0.1, 0.46], [0.1, 0.1], "priya"], [[0.52, 0.16], [0.86, 0.32], "ali"], [[0.3, -0.34], [0.42, 0.02], "kit"], [[-0.36, 0.55], [-0.2, 0.22], "jo"], [[-0.2, -0.4], [-0.12, -0.1], "maya"]], players: [["sam", -0.12, 0.02, { lean: 0.25 }], ["priya", 0.12, 0.2, { lean: -0.1 }], ["ali", 0.9, 0.36, { lean: 0.5 }], ["kit", 0.46, 0.04, { lean: 0.15 }], ["jo", -0.3, 0.3, { lean: 0.2 }], ["maya", -0.1, -0.24, { lean: 0.1 }]], bursts: [[-0.02, 0.1, 100]] }, "Count 1"); add(r, K.shout("Go", 140, 150)); },
  s4: (r) => { const a = TVA(r, { cy: 530, gone: [2, 11], next: [3, 10], kick: {}, players: [["sam", -0.35, -0.05], ["priya", 0.2, 0.42], ["kit", 0.4, -0.2], ["jo", -0.48, 0.42], ["maya", 0.02, -0.42]] }, "Count 2", [4, 5]); bumper(a.g, 1620, 860, 0.8, "ali", { lean: 0.9, fall: 0.8 }); add(r, K.shout("Ali overcooked it", 140, 96, "Full power, and nobody there to stop it.")); },
  mid: (r) => { TVA(r, { gone: [2, 3, 10, 11, 6, 13], next: [1, 7, 12], kick: { 4: col("ali"), 9: col("jo") }, players: FOUR }, "Count 4", [2, 5]); add(r, K.shout("Two", 140, 120)); add(r, locks([["sam", "Locked"], ["priya", "Locked"], ["kit", "Aiming"], ["maya", "Locked"], ["ali", "In the crowd"], ["jo", "In the crowd"]].map(([p, t]) => [p, t]))); },
  s6: (r) => { const a = TVA(r, { cy: 530, gone: [2, 3, 10, 11, 6, 13], next: [1, 7, 12], kick: { 4: col("ali"), 9: col("jo") }, streaks: [[[0.1, 0.02], [-0.44, 0.5], "sam"]], players: [["priya", 0.05, 0.42], ["kit", 0.42, 0.0], ["maya", -0.1, -0.34]], bursts: [[-0.55, 0.62, 130]] }, "Count 4"); bumper(a.g, 330, 740, 0.95, "sam", { lean: -0.8, fall: 0.95 }); add(r, face(330 + Math.sin(-0.8) * 44, 852 - Math.cos(0.8) * 44, "sam", 44)); add(r, K.shout("Kicked by the crowd", 140, 100, "Jo’s edge. Jo’s ten points.")); },
  moment: (r) => { const a = TVA(r, { gone: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 14], kick: { 4: col("ali"), 9: col("jo"), 0: col("maya"), 8: col("sam") }, cy: 560, players: [["priya", -0.42, 0.3, { lean: -0.08 }]], streaks: [[[-0.34, 0.26], [0.72, -0.12], "kit"]], bursts: [] }, "Count 6"); const [fx, fy] = bumper(a.g, 1660, 470, 1.35, "kit", { lean: 0.75, fall: 0.999 }); add(r, face(fx, fy + 106, "kit", 60)); add(r, `<div class="abs" style="left:96px;top:160px;width:1300px"><div class="wide" style="font-size:112px;line-height:1.02;text-shadow:0 4px 30px #000">Priya stood still</div><div style="font-size:46px;margin-top:18px;text-shadow:0 2px 14px #000">Kit gave it everything and met nobody.</div></div>`); },
  s8: (r) => { TVA(r, { gone: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 14], cy: 470, rx: 560, ry: 260, players: [["priya", 0, 0.05]] }, "Round over"); add(r, K.shout("Priya, last in the ring", 150, 100) + K.tvScores([["priya", 190], ["kit", 130], ["maya", 105], ["sam", 90], ["jo", 70], ["ali", 55]])); },
  twelve: (r) => { TVA(r, { rx: 800, ry: 372, s: 0.84, gone: [3, 11], next: [0, 6, 13], kick: { 5: col("ali"), 9: col("jo") }, players: [["sam", -0.6, 0.1], ["priya", 0.02, 0.6], ["kit", 0.56, 0.02], ["maya", -0.05, -0.36], ["theo", -0.36, -0.42], ["zara", 0.3, -0.5], ["finn", -0.38, 0.5], ["noor", 0.36, 0.42], ["leo", 0.04, 0.1], ["ivy", -0.3, 0.06]] }, "Count 3, 12 players", [3, 5]); add(r, K.shout("Three", 136, 110) + `<div class="abs" style="left:0;right:0;bottom:30px;text-align:center"><span class="pill" style="font-size:34px;padding:10px 28px">7 locked, 3 aiming, 2 in the crowd</span></div>`); },
};

/* ---- phones ---- */
const bg = (g, w, h) => { g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#12082A"], [1, "#2A1248"]]); g.fillRect(0, 0, w, h); };
/** The aim screen: your view of the ring from above. Pull back like a slingshot; the arrow is where you'll go. */
function aim(root, w, h, { players = FOUR, gone = [2, 3, 10, 11, 6, 13], next = [1, 7, 12], kick, online = false, to = [0.62, -0.18], power = 0.72, locked = true, left = 0.4, line = "Count 4", score = 55, foot = "Hold to brace, or drag to aim" }) {
  const tall = h > 700, g = canvas(root, w, h); bg(g, w, h); kick ??= { 4: col("ali"), 9: col("jo") };
  const R = online ? w / 2 - 14 : w / 2 - 22, cy = online ? (tall ? 330 : 268) : tall ? 370 : 292, cx = w / 2, P = (u, v) => [cx + u * R, cy + v * R, 1];
  floor(g, P, { gone, next, kick, drop: 12 });
  const me = players.find((p) => p[0] === "sam"), size = 42; const [mx, my] = P(me[1], me[2]);
  const len = Math.hypot(to[0], to[1]) || 1, L = power * R * 0.95, ux = to[0] / len, uy = to[1] / len; if (power) { g.setLineDash([3, 11]); g.strokeStyle = css("--jz-gold"); g.lineWidth = 5; path(g, [[mx + ux * 32, my + uy * 32], [mx + ux * L, my + uy * L]]); g.stroke(); g.setLineDash([]); g.fillStyle = css("--jz-gold"); const ax = mx + ux * (L + 16), ay = my + uy * (L + 16); path(g, [[ax, ay], [ax - ux * 20 - uy * 12, ay - uy * 20 + ux * 12], [ax - ux * 20 + uy * 12, ay - uy * 20 - ux * 12]], true); g.fill(); }
  add(root, players.map(([id, u, v]) => mid(...P(u, v).slice(0, 2), disc(id, size, { you: id === "sam", style: "box-shadow:" + (id === "sam" ? `0 0 0 3px ${css("--jz-bg")},0 0 0 6px ${css("--jz-gold")}` : "0 3px 8px #0009") + ";" }))).join(""));
  const top = 66; add(root, `<div class="abs" style="left:16px;right:16px;top:${top}px;text-align:center"><div class="wide" style="font-size:${tall ? 26 : 22}px;line-height:1.2">${locked ? "Locked. Straight face." : "Where are you going?"}</div></div>`);
  if (online) add(root, `<div class="abs" style="left:12px;right:12px;top:${cy + R + (tall ? 26 : 12)}px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${[["priya", "Locked"], ["kit", "Aiming"], ["maya", "Locked"]].map(([p, t]) => `<span class="chip" style="height:36px;padding:0 12px 0 5px">${disc(p, 26)}${t === "Locked" ? K.ICON.lock(15) : ""} ${t}</span>`).join("")}</div>`);
  const b = tall ? 26 : 16, H = 74; add(root, `<div class="abs panel" style="left:16px;right:16px;bottom:${b + (tall ? 72 : 66)}px;height:${H}px;padding:11px 16px"><div style="display:flex;justify-content:space-between;font-size:15px"><span>Shove</span><span class="t2">${power ? "Harder goes further" : "Braced: you barely move"}</span></div><div style="height:14px;border-radius:7px;background:${css("--jz-surface-2")};margin-top:12px;overflow:hidden"><i style="display:block;height:100%;width:${power * 100}%;background:${col("sam")};border-radius:7px"></i></div></div><div class="abs" style="left:16px;right:16px;bottom:${b}px"><div class="btn ${locked ? "" : "gold"}">${locked ? "Change it" : "Lock it in"}</div></div>`);
  add(root, K.phHead({ game, left, line, score }));
}
/** Out: pick the edge that kicks. */
function crowd(root, w, h, { me = "jo" } = {}) {
  const tall = h > 700, g = canvas(root, w, h); bg(g, w, h); const R = w / 2 - 22, cy = tall ? 400 : 330, cx = w / 2, P = (u, v) => [cx + u * R, cy + v * R, 1];
  floor(g, P, { gone: [2, 3, 10, 11, 6, 13], next: [1, 7, 12], kick: { 9: col(me), 4: col("ali") }, drop: 12 });
  add(root, FOUR.map(([id, u, v]) => mid(...P(u, v).slice(0, 2), disc(id, 42, { style: "box-shadow:0 3px 8px #0009;" }))).join(""));
  const a = (9.5 / 16) * 6.2832 - 1.5708; add(root, mid(...P(Math.cos(a) * 0.84, Math.sin(a) * 0.84).slice(0, 2), disc(me, 34, { you: true })));
  add(root, `<div class="abs" style="left:16px;right:16px;top:70px;text-align:center"><div class="wide" style="font-size:${tall ? 26 : 22}px;line-height:1.2">You’re the edge now</div><div class="t2" style="font-size:16px;margin-top:4px">Anyone who touches your stone flies</div></div><div class="abs" style="left:16px;right:16px;bottom:${tall ? 26 : 16}px"><div class="btn gold">Hold this edge</div></div>`);
  add(root, K.phHead({ game, left: 0.4, line: "In the crowd", score: 40 }));
}
const card = (o) => (r, w, h) => { bg(canvas(r, w, h), w, h); add(r, K.phHead({ game, left: o.left ?? 1, line: o.line, score: o.score ?? 0 })); add(r, K.phCard(o)); if (o.eyes) add(r, K.eyes()); };
const ph = (w, h, draw) => ({ kind: "ph", w, h, draw }), T = (id) => ({ kind: "tv", draw: TV[id] }), A = (o) => ph(390, 844, (r, w, h) => aim(r, w, h, o));
const FIRST = { players: START, gone: [], next: [], kick: {}, line: "Count 1", score: 0 };
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  "phone-tv-375x667": ph(375, 667, (r, w, h) => aim(r, w, h, {})), "phone-tv-390x844": A({}),
  "phone-online-375x667": ph(375, 667, (r, w, h) => aim(r, w, h, { online: true })), "phone-online-390x844": A({ online: true }),
  "phone-crowd-375x667": ph(375, 667, (r, w, h) => crowd(r, w, h)), "phone-crowd-390x844": ph(390, 844, (r, w, h) => crowd(r, w, h)),
  ...Object.fromEntries(["s1", "s2", "s3", "s4", "mid", "s6", "moment", "s8"].map((s, i) => [`story-${i + 1}-tv`, T(s)])),
  "story-1-ph": A({ ...FIRST, locked: false, power: 0, left: 1 }), "story-2-ph": A({ ...FIRST, next: [2, 11], to: [0.5, -0.12], power: 0.55 }),
  "story-3-ph": ph(390, 844, card({ title: "Go", sub: "Look up.", line: "Count 1", eyes: true })),
  "story-4-ph": A({ players: [["sam", -0.35, -0.05], ["priya", 0.2, 0.42], ["kit", 0.4, -0.2], ["jo", -0.48, 0.42], ["maya", 0.02, -0.42]], gone: [2, 11], next: [3, 10], kick: { }, locked: false, to: [0.5, 0.3], power: 0.4, line: "Count 2", score: 25, left: 0.8 }), "story-5-ph": A({}),
  "story-6-ph": ph(390, 844, card({ title: "You’re out", sub: "Kit shoved you on to Jo’s edge.<br>Pick a stone and get someone back.", line: "In the crowd", score: 70 })),
  "story-7-ph": ph(390, 844, card({ title: "Look at Kit go", sub: "You had an edge. Kit missed that too.", line: "In the crowd", score: 90, eyes: true })),
  "story-8-ph": ph(390, 844, card({ title: "90", sub: "Four counts, one shove, two crowd kicks.<br>4th this round.", line: "Round over", score: 90 })),
};
