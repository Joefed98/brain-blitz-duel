/* Iron Wall, 3D: River Valley as the built game lays it out (art/valley-state.json is a run of that game), with the gun, its ring and the aiming mark over it. */
import { W, H, TAU, SS, frame, canvas, mount, imgs, img, header, world, rng, lerp, clamp, smooth, rgba, glow, sprite, bloom, noise2, field, crop, done } from "./kit.js";
import { cameraMatrices } from "@/lib/three/projection";
export const EYE = [0, 8.5, 0], PITCH = (15.6 * Math.PI) / 180, CAM = { eye: EYE, target: [0, 8.5 - Math.sin(PITCH) * 100, -Math.cos(PITCH) * 100], up: [0, 1, 0], fovY: 63, near: 0.2, far: 60, centreDown: /front|lanes|reach|solid|^set-|^fld-|^fix-/.test(frame) ? 0.575 : 0.545 };
const M = cameraMatrices(CAM, W, H);
/** A scene point (Blender axes: x right, y away, z up) to screen px; s = px a metre there. */
export const at = (x, y, z) => { const v = M.view, p = M.proj, X = x, Y = z, Z = -y, e = [0, 1, 2, 3].map((r) => v[r] * X + v[4 + r] * Y + v[8 + r] * Z + v[12 + r]), w = -e[2]; return { x: (0.5 + (0.5 * (p[0] * e[0] + p[8] * e[2])) / w) * W, y: (0.5 - (0.5 * (p[5] * e[1] + p[9] * e[2])) / w) * H, s: (p[5] * H * 0.5) / w }; };
const rz = (a, [x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
/** Each picture is a moment of a real run of the built game: mid-play and the start on Expert, a perfect win on Normal, a lost Expert run. */
const ENDS = await (await fetch("./art/valley-ends.json")).json(), KEY = { start: "start", "win-1": "win", "win-2": "win", "win-3": "win1", "loss-1": "loss", "loss-2": "loss1", "loss-3": "loss1" }[frame];
export const PLAY = frame === "start" || frame === "mid", FRONT = /front|lanes|reach|solid|^set-|^fld-|^fix-/.test(frame), SET = /^(set|fld|fix)-/.test(frame) ? frame.slice(4) : null, ST = SET ? { baseMax: 4 } : FRONT ? await (await fetch("./art/front-state.json")).json() : PLAY ? (await (await fetch("./art/valley-play.json")).json())[frame] : KEY ? ENDS[KEY] : await (await fetch("./art/valley-state.json")).json(), U = 0.05;
/** The game's own view: 400 units behind the wall, 470 up, looking level, the horizon 130 px down (bastionValley.ts VALLEY_K, _HORIZON_Y, _WALL_Y). */
export const FIELD = { eye: [0, 470 * U, 400 * U], target: [0, 470 * U, -100], up: [0, 1, 0], fovY: (2 * Math.atan(H / 800) * 180) / Math.PI, near: 1, far: 1500, centreDown: 130 / H };
const s_ = (z) => 400 / (400 + Math.max(0, z));
export const pt = (x, z, h = 0) => ({ x: 195 + x * s_(z), y: 130 + 470 * s_(z) - h * s_(z), s: s_(z) / U });
const DEG = Math.PI / 180, GA = [-17 * DEG, 0, 7 * DEG], GP = [0.02, 1.62, 7.2], GS = 0.9;
export const gunAt = ([x, y, z]) => { x *= GS; y *= GS; z *= GS; const c = Math.cos(GA[0]), s = Math.sin(GA[0]), Y = y * c - z * s, Z = y * s + z * c; return add(GP, rz(GA[2], [x, Y, Z])); };
/** The dial at rest: the gun is ready. */
export function rest(g) { dialArc(g, 0.135, 0, TAU, 8.4, "#05080c", 0.75); dialArc(g, 0.135, 0, TAU, 5.2, "#2a333d", 1); dialArc(g, 0.135, 0, TAU, 1.6, "#8fa3b4", 0.55); }
const dial = (r, a) => at(...gunAt([Math.sin(a) * r, -0.030, Math.cos(a) * r]));
function dialArc(g, r, a0, a1, w, col, a = 1, op = "source-over", cap = "butt", blur = 0) { g.save(); if (blur) g.filter = `blur(${blur * SS}px)`; g.globalCompositeOperation = op; g.strokeStyle = rgba(col, a); g.lineWidth = w; g.lineCap = cap; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i <= 80; i++) { const p = dial(r, lerp(a0, a1, i / 80)); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.stroke(); g.restore(); }
/** The precision reload, on the breech's own dial: the hand sweeps round to the green. */
export function reload(g, t, z0 = 0.6, z1 = 0.76) {
  const g0 = z0 * TAU, g1 = z1 * TAU, r = 0.135; dialArc(g, r, 0, TAU, 8.4, "#05080c", 0.75); dialArc(g, r, 0, TAU, 5.2, "#2a333d", 1);
  dialArc(g, r, g0, g1, 15, "#36ff8e", 0.35, "lighter", "butt", 4); dialArc(g, r, g0, g1, 7.4, "#1fd873", 1); dialArc(g, r - 0.004, g0, g1, 2.2, "#c9ffdf", 0.9);
  dialArc(g, r, 0.01, t * TAU, 13, "#ffb84a", 0.30, "lighter", "butt", 3); dialArc(g, r, 0.01, t * TAU, 5.2, "#ffd58a", 1); const p = dial(r, t * TAU), i = dial(0.112, t * TAU), o = dial(0.157, t * TAU); glow(g, p.x, p.y, 20, "#ffe2a8", 0.9); g.save(); g.lineCap = "round"; g.strokeStyle = "#fffaf0"; g.lineWidth = 4; g.beginPath(); g.moveTo(i.x, i.y); g.lineTo(o.x, o.y); g.stroke(); g.restore();
}
/** Today's aiming mark, finer: a ring, four ticks and the amber point. */
export function cross(g, x, y) {
  g.save(); g.lineCap = "round"; for (const [c, w, a] of [["#0a0f16", 5.4, 0.45], ["#ffffff", 2.2, 1]]) { g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { const q = (i * TAU) / 4; g.beginPath(); g.moveTo(x + Math.cos(q) * 12, y + Math.sin(q) * 12); g.lineTo(x + Math.cos(q) * 25, y + Math.sin(q) * 25); g.stroke(); } } g.fillStyle = "#ffb03a"; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); g.restore();
}
/** A cannon about to fire: light drawn down into the muzzle, the bore white-hot. */
export function charge(g, m, k = 1) {
  const r = rng(12); glow(g, m.x, m.y, 74 * k, "#ff4a12", 0.55, 1.9); glow(g, m.x, m.y, 40 * k, "#ff8a26", 0.9, 1.7); g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  for (let i = 0; i < 13; i++) { const a = r() * TAU, d0 = (20 + r() * 16) * k, d1 = d0 + (8 + r() * 20) * k, gr = g.createLinearGradient(m.x + Math.cos(a) * d1, m.y + Math.sin(a) * d1, m.x + Math.cos(a) * d0, m.y + Math.sin(a) * d0); gr.addColorStop(0, "rgba(255,120,40,0)"); gr.addColorStop(1, "rgba(255,190,110,0.7)"); g.strokeStyle = gr; g.lineWidth = 0.8 + r() * 1.5; g.beginPath(); g.moveTo(m.x + Math.cos(a) * d1, m.y + Math.sin(a) * d1); g.lineTo(m.x + Math.cos(a) * d0, m.y + Math.sin(a) * d0); g.stroke(); }
  g.strokeStyle = "rgba(255,176,84,0.95)"; g.lineWidth = 2.4 * k; g.beginPath(); g.arc(m.x, m.y, 14.5 * k, 0, TAU); g.stroke(); g.restore(); glow(g, m.x, m.y, 19 * k, "#ffe9b8", 1, 1.2); glow(g, m.x, m.y, 9 * k, "#ffffff", 1, 0.8);
}
// Not awaited here: the 3D page imports this file, so waiting on it at the top level would never end.
(async () => { const sc = SET && SET !== "mid" ? (await import("./bastion-set.js")).SCENES[SET] : null; if (sc) Object.assign(ST, sc); else if (SET) Object.assign(ST, await (await fetch("./art/front-state.json")).json()); const left = sc?.left ?? 1 - ST.tick / 3600, secs = Math.ceil(left * 60); await header({ id: "bastion", name: "Iron Wall", score: ST.score ?? 74, left, ...(secs <= 10 ? { secs } : {}) }); if (SET) await (await import("./bastion-reach.js")).reach3(true, sc, true, /^(fld|fix)-/.test(frame)); else if (/reach|solid/.test(frame)) await (await import("./bastion-reach.js")).reach3(frame === "solid"); else if (frame === "lanes") await (await import("./bastion-lanes.js")).lanes3(); else if (FRONT) await (await import("./bastion-front.js")).front3(); else await (await import("./bastion3.js")).scene3(); crop({ start: 128, mid: 128, "win-1": 128, "win-2": 100, "win-3": 40, "loss-1": 140, "loss-2": 110, "loss-3": 110, "set-win-3": 60, "fld-win-3": 60, "fix-win-3": 60 }[frame] ?? (SET ? 124 : 100)); await done(); })().catch((e) => setTimeout(() => { throw e; }));
