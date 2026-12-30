/** Night Shift's three ideas on its real screen: the game's own floors, guards, torches, doors, gold and Captain, on floors laid out for each story. Lasers, thrown bag and drawn route are new. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { __priv as L } from "../../../../../../src/lib/arcade/nightshift2Look.renderer";
import { __priv as K } from "../../../../../../src/lib/arcade/nightshift2Cast.renderer";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, type G } from "../_rig/kit";

type C2 = CanvasRenderingContext2D;
type P = [number, number];
const Q = 58, COLS = 12;
const mid = (c: number, r: number): P => [(c + 0.5) * Q, (r + 0.5) * Q];
const id = (c: number, r: number) => r * COLS + c;
interface Man { x: number; y: number; rot: number; walk?: boolean }
interface Him { x: number; y: number; rot: number; foot: number; loot: number; scale?: number; alpha?: number }
interface Shot {
  fi: number; map: string[]; start: P; gold: P; exit: P; doors?: { c: number; r: number; open: (t: number) => number }[];
  men: (t: number) => Man[]; him: (t: number) => Him; cam: (t: number) => number; camX?: (t: number) => number; taken: (t: number) => boolean;
  under?: (c: C2, t: number) => void; over?: (c: C2, t: number) => void; art?: (g: G, t: number, at: (x: number, y: number) => P) => void; van?: (t: number) => any;
}
const floors = new Map<Shot, any>();
const floorOf = (o: Shot) => {
  let f = floors.get(o);
  if (!f) floors.set(o, (f = { grid: o.map.flatMap((r) => [...r].map((x) => (x === "#" ? 1 : x === "c" ? 2 : 0))), start: id(...o.start), battery: id(...o.gold), exit: id(...o.exit), guards: [], oracleBeats: 40, doors: (o.doors ?? []).map((d) => ({ tile: id(d.c, d.r), phase: 0 })), shutters: [], belts: [], tries: 1 }));
  return f;
};
/** The way a man faces as one of the game's four, and the tile he is on. */
const way = (rot: number) => { const q = ((Math.round(rot / (Math.PI / 2)) % 4) + 4) % 4; return [0, 2, 3, 1][q]!; };
const DIR: P[] = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const turn4 = (r: number) => Math.round(r / 0.13) * 0.13;
let now = 0, cam: P = [0, 0];
const scene = (key: string, secs: number, stills: number[], o: Shot): Scene => ({
  id: key, secs, stills, tick: (t) => 900 + Math.round(t * 60), settle: 14,
  edit(s: any, t: number) {
    now = t;
    const f = floorOf(o), h = o.him(t), tile = id(Math.floor(h.x / Q), clamp(Math.floor(h.y / Q), 0, 18));
    f.guards = o.men(t).map((m) => ({ kind: "sentry", route: [id(Math.floor(m.x / Q), Math.floor(m.y / Q))], phase: 0, faces: [way(m.rot)] }));
    const base = s.floors.slice(); base[o.fi] = f;
    Object.assign(s, { floors: base, fi: o.fi, fTick: 480 + Math.round(t * 60), pos: tile, from: tile, target: tile, via: -1, battery: o.taken(t) ? 1 : 0, takenBeat: -1, frozenUntil: 0, lastSeenTick: -1000, lastSeenTile: -1, units: 3, unseenFloors: 1, cleared: [280, 0, 0], ended: 0 });
  },
  hooks: {
    "nightshift2Look.ns2Scene": (orig, [c, s, size, p], t) => {
      const h = o.him(t); cam = [o.camX?.(t) ?? 37, o.cam(t)];
      orig(c, s, size, { ...p, cam: { x: cam[0], y: cam[1] }, clock: t, van: o.van?.(t),
        men: o.men(t).map((m) => { const r = turn4(m.rot); return { x: m.x - 10 * Math.sin(r), y: m.y + 10 * Math.cos(r), rot: r, step: m.walk === false ? 1 : [0, 1, 0, -1][Math.floor((t * 1000) / 134) % 4], torch: true }; }),
        him: { x: h.x, y: h.y, rot: turn4(h.rot), pose: "walk", scale: h.scale, alpha: h.alpha }, under: (g: C2) => o.under?.(g, t), over: (g: C2) => o.over?.(g, t) });
    },
    "nightshift2Look.beam": (orig, [g, tiles, , dx, dy, a, hot]) => {
      const m = o.men(now).find((q) => { const d = DIR[way(q.rot)]!; return d[0] === dx && d[1] === dy && tiles.includes(id(Math.floor(q.x / Q), Math.floor(q.y / Q))); });
      orig(g, tiles, m ? L.lensOf(m.x, m.y, dx, dy) : tiles.length ? mid(tiles[0] % COLS, Math.floor(tiles[0] / COLS)) : [0, 0], dx, dy, a, hot);
    },
    "nightshift2Look.glass": (orig, [g, x, y, open, red], t) => { const d = o.doors?.find((q) => q.c * Q === x && q.r * Q === y); if (!d) return orig(g, x, y, open, red); const k = d.open(t); orig(g, x, y, k, k < 0.5); },
    "nightshift2Captain.ns2Captain": (orig, [rot, pose, , , scale], t) => { const h = o.him(t); return orig(rot, pose, h.loot, h.foot, scale); },
  },
  art: (g, t) => o.art?.(g, t, (x, y) => [x - cam[0], y - cam[1] + 52]),
});

/** A walk along a line of points with its corners rounded: where, facing which way, how far. */
function route(pts: P[], round = 20) {
  const out: P[] = [pts[0]!];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1]!, pts[i]!, pts[i + 1]!], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(round, la / 2, lc / 2);
    const p: P = [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la], q: P = [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc];
    for (let k = 0; k <= 8; k++) { const u = k / 8; out.push([mix(mix(p[0], b[0], u), mix(b[0], q[0], u), u), mix(mix(p[1], b[1], u), mix(b[1], q[1], u), u)]); }
  }
  out.push(pts.at(-1)!);
  const d = [0]; for (let i = 1; i < out.length; i++) d.push(d[i - 1]! + Math.hypot(out[i]![0] - out[i - 1]![0], out[i]![1] - out[i - 1]![1]));
  const at = (s: number): P => { s = clamp(s, 0, d.at(-1)!); let i = 1; while (i < d.length - 1 && d[i]! < s) i++; const k = (s - d[i - 1]!) / Math.max(1e-6, d[i]! - d[i - 1]!); return [mix(out[i - 1]![0], out[i]![0], k), mix(out[i - 1]![1], out[i]![1], k)]; };
  const rot = (s: number) => { const a = at(s - 9), b = at(s + 9); return Math.atan2(b[0] - a[0], -(b[1] - a[1])); };
  return { at, rot, len: d.at(-1)! };
}
const stride = (s: number, step = 34) => (Math.floor(s / step) & 1 ? 1 : -1);

/* A: walk in his shadow. */
const MA = ["############", "#..........#", "#..........#", "#.....cc...#", "#..c.......#", "#..........#", "####.####.##", "####.####..#", "####.####..#", "#..........#", "#.....cc...#", "####.#######", "#..........#", "#.c....cc..#", "#.c........#", "#..........#", "#.....c....#", "#..........#", "############"];
const PACE = 226, gy = (t: number) => mid(4, 15.2)[1] - Math.min(PACE * t, 12.2 * Q);
const TURNED = (12.2 * Q) / PACE + 0.12, guardA = (t: number): Man => ({ x: mid(4, 0)[0], y: gy(t), rot: Math.PI * ease(t, TURNED, TURNED + 0.3), walk: t < TURNED - 0.1 });
const JOIN = 0.62, PEEL = 2.86, BACK = 60;
const joinY = gy(JOIN) + BACK, peelY = gy(PEEL) + BACK;
const inA = route([mid(3, 13.6), [mid(3.6, 0)[0], joinY + 16], [mid(4, 0)[0], joinY]], 22), outA = route([[mid(4, 0)[0], peelY], mid(3.6, 4.95), mid(2, 4.9), mid(2, 3.95), mid(2, 2.2)], 24);
const himA = (t: number): Him => {
  if (t < JOIN) { const s = inA.len * ease(t, 0.2, JOIN); const [x, y] = inA.at(s); return { x, y, rot: t < 0.2 ? 0.6 : mix(inA.rot(s), 0, ease(t, JOIN - 0.14, JOIN)), foot: stride(s), loot: 1 }; }
  if (t < PEEL) return { x: mid(4, 0)[0], y: gy(t) + BACK, rot: 0, foot: stride(gy(t)), loot: 1 };
  const s = lin(t, [[PEEL, 0], [PEEL + 0.62, outA.len * 0.62], [3.98, outA.len * 0.62], [4.5, outA.len]]), [x, y] = outA.at(s), grab = t > 4.42;
  return { x, y, rot: mix(0, outA.rot(s), ease(t, PEEL, PEEL + 0.1)), foot: stride(s), loot: grab ? 2 : 1 };
};
const LAS = [6.14, 6.8, 7.46, 8.12].map((r) => (r + 0.36) * Q);
/** A tripwire of light across a way through: two steel eyes and the line between them. */
function laser(c: C2, x0: number, x1: number, y: number, on: number, t: number) {
  c.save();
  if (on > 0.02) {
    const f = on * (0.92 + 0.08 * Math.sin(t * 40 + y)); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
    const g = c.createLinearGradient(0, y - 15, 0, y + 15); g.addColorStop(0, "rgba(255,40,40,0)"); g.addColorStop(0.5, `rgba(255,48,40,${0.42 * f})`); g.addColorStop(1, "rgba(255,40,40,0)"); c.fillStyle = g; c.fillRect(x0, y - 15, x1 - x0, 30);
    for (const [w, col] of [[5, `rgba(255,56,44,${0.75 * f})`], [1.8, `rgba(255,226,214,${f})`]] as const) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
    c.globalCompositeOperation = "source-over";
  }
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) { c.fillStyle = "#060A18"; c.fillRect(x - (s > 0 ? 9 : 3), y - 7.5, 12, 15); c.fillStyle = "#7086C8"; c.fillRect(x - (s > 0 ? 8 : 2), y - 6.5, 10, 13); c.fillStyle = "#A9BBEE"; c.fillRect(x - (s > 0 ? 8 : 2), y - 6.5, 10, 2); c.beginPath(); c.arc(x + s * 1.5, y, 3.1, 0, 7); c.fillStyle = on > 0.3 ? "#FF6A54" : "#57E08C"; c.fill(); const g = c.createRadialGradient(x, y, 0, x, y, 13); const q = on > 0.3 ? "255,70,50" : "70,230,130"; g.addColorStop(0, `rgba(${q},.5)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26); }
  c.restore();
}
/** The long shadow a torch-bearer throws behind him. */
function shade(c: C2, m: Man, len: number, a: number) {
  c.save(); c.translate(m.x, m.y); c.rotate(m.rot); const g = c.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(1,3,14,${a})`); g.addColorStop(0.55, `rgba(1,3,14,${a * 0.75})`); g.addColorStop(1, "rgba(1,3,14,0)"); c.fillStyle = g;
  c.beginPath(); c.moveTo(-19, 8); c.lineTo(19, 8); c.lineTo(37, len); c.lineTo(-37, len); c.closePath(); c.fill(); c.restore();
}
const lasA = (t: number, y: number) => { const a = (gy(t) - y) / PACE, b = (y - (gy(t) + BACK)) / PACE; return a > 0.24 ? 1 : b > 0.13 ? ease(b, 0.13, 0.19) : 1 - ease(-a, -0.24, -0.16); };
const A: Shot = {
  fi: 1, map: MA, start: [3, 17], gold: [2, 2], exit: [8, 1], taken: (t) => t > 4.42, men: (t) => [guardA(t)], him: himA,
  cam: (t) => clamp(himA(t).y - 470 + 60 * ease(t, 0, 1.2) , -52, 304) * (1 - ease(t, 2.5, 3.6)) + -52 * ease(t, 2.5, 3.6),
  doors: [{ c: 4, r: 11, open: (t) => { const y = mid(4, 11)[1]; return ease((y - gy(t) + 104) / PACE, 0, 0.2) * (1 - ease((y - gy(t) - BACK - 38) / PACE, 0, 0.2)); } }],
  under(c, t) { for (const y of LAS) laser(c, 4 * Q, 5 * Q, y, lasA(t, y), t); shade(c, guardA(t), 128, 0.62 * (1 - ease(t, TURNED, TURNED + 0.15))); },
  over(c, t) { if (t > 4.42) coin(c, ...mid(2, 2), t - 4.42); },
  art(g, t, at) {
    const h = himA(t), m = guardA(t);
    if (t < 0.5) { const p = at(m.x + 8, m.y + 34); g.thumb(p[0], p[1], { down: t > 0.1 && t < 0.34 }); }
    else if (t > PEEL - 0.3 && t < PEEL + 0.7) { const p = (u: number) => { const k = ease(u, PEEL - 0.06, PEEL + 0.26); return at(mix(mid(4, 0)[0] + 16, mid(2, 0)[0] + 6, k), peelY + 72 + 0 * h.x); }; const q = p(t); g.thumb(q[0], q[1], { down: t > PEEL - 0.12 && t < PEEL + 0.36, from: t > PEEL && t < PEEL + 0.36 ? [0.2, 0.15, 0.1, 0.05].map((d) => p(t - d)) : undefined }); }
    else if (t > 3.8 && t < 4.7) { const p = at(...mid(2.2, 2.35)); g.thumb(p[0], p[1], { down: t > 3.92 && t < 4.15 }); }
  },
};
function coin(c: C2, x: number, y: number, a: number) {
  if (a < 0 || a > 0.6) return; const r = rand(3), q = a / 0.6;
  c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, y, 0, x, y, 74); g.addColorStop(0, `rgba(255,206,92,${0.8 * (1 - q)})`); g.addColorStop(1, "rgba(255,190,70,0)"); c.fillStyle = g; c.fillRect(x - 74, y - 74, 148, 148);
  for (let i = 0; i < 14; i++) { const an = r() * 6.3, d = 18 + 52 * q ** 0.6 * (0.5 + r()); c.beginPath(); c.arc(x + Math.cos(an) * d, y + Math.sin(an) * d, 2.4 * (1 - q), 0, 7); c.fillStyle = "#FFE49A"; c.fill(); } c.restore();
}

/* B: throw the bag. */
const MB = ["############", "#..........#", "#..........#", "#.....cc...#", "#..........#", "#..........#", "#....c.....#", "#..........#", "#####c.#####", "######.#####", "#..........#", "#..........#", "#.....cc...#", "#..........#", "#..........#", "#.c........#", "#..........#", "#..........#", "############"].map((r, i) => (i === 8 ? "######.#####" : r));
const THROW = 1.0, LANDS = 1.78, REST = 2.12, PICK = 3.42, FROM = mid(3, 12), TO = mid(3, 6), REST_AT = mid(3, 5.35);
const runB = route([FROM, mid(3.2, 11), mid(6, 10.9), mid(6, 8.9), mid(6, 6.95), mid(3.7, 6.4), REST_AT, mid(2.6, 2.4)], 30);
const pickS = (() => { let b = 0, bd = 1e9; for (let s = 0; s < runB.len; s += 2) { const p = runB.at(s), d = Math.hypot(p[0] - REST_AT[0], p[1] - REST_AT[1]); if (d < bd) { bd = d; b = s; } } return b; })();
const himB = (t: number): Him => {
  const s = t < THROW + 0.12 ? 0 : t < PICK ? pickS * lin(t, [[THROW + 0.12, 0], [THROW + 0.3, 0.04], [PICK - 0.1, 0.97], [PICK, 1]]) : pickS + (runB.len - pickS) * lin(t, [[PICK, 0], [PICK + 0.12, 0.03], [4.6, 0.8]]), [x, y] = runB.at(s);
  const back = 12 * ease(t, 0.35, 0.85) * (1 - ease(t, THROW - 0.07, THROW));
  return { x, y: y + back - 9 * ease(t, THROW - 0.06, THROW) * (1 - ease(t, THROW + 0.05, THROW + 0.25)), rot: t < THROW + 0.12 ? 0 : runB.rot(s) * ease(t, THROW + 0.12, THROW + 0.24), foot: t < THROW + 0.12 ? 1 : stride(s, 44), loot: t < THROW || t >= PICK ? 1 : 0 };
};
const flyB = (t: number) => { const u = clamp((t - THROW) / (LANDS - THROW)), s = clamp((t - LANDS) / (REST - LANDS)), q = 1 - (1 - s) ** 2, h = u < 1 ? 118 * 4 * u * (1 - u) : 20 * 4 * s * (1 - s) * (s < 1 ? 1 : 0); return { x: mix(FROM[0], TO[0], u), g: u < 1 ? mix(FROM[1] - 26, TO[1], u) : mix(TO[1], REST_AT[1], q), h, turn: 7.2 * u + 0.75 * q, u, s }; };
const guardB = (t: number): Man => ({ x: mid(9.9, 0)[0] - 92 * Math.min(t, 3.6), y: mid(0, 13)[1], rot: -Math.PI / 2, walk: t < 3.6 });
const doorB = (t: number) => 1 - ease(t, 1.55, 2.62) * 0.96;
const B: Shot = {
  fi: 1, map: MB, start: [3, 17], gold: [9, 5], exit: [3, 1], taken: () => true, men: (t) => [guardB(t)], him: himB,
  cam: (t) => mix(292, -40, ease(t, 1.2, 3.6)), doors: [{ c: 6, r: 9, open: doorB }],
  over(c, t) {
    const drag = clamp((t - 0.35) / 0.5);
    // Where it will come down: the game's own dots, bent over the wall.
    if (t > 0.35 && t < THROW) { c.save(); for (let i = 1; i < 26; i++) { const u = i / 26; if (u > drag) break; const x = mix(FROM[0], TO[0], u), y = mix(FROM[1] - 26, TO[1], u) - 118 * 4 * u * (1 - u) * 0.55; c.beginPath(); c.arc(x, y, 2.3 + 1.6 * Math.sin(Math.PI * u), 0, 7); c.fillStyle = "rgba(230,242,255,.95)"; c.fill(); } if (drag >= 1) for (const [w, col] of [[5, "rgba(12,20,45,.76)"], [2.2, "rgba(230,242,255,.95)"]] as const) { c.beginPath(); c.ellipse(TO[0], TO[1], 19, 14, 0, 0, 7); c.lineWidth = w; c.strokeStyle = col; c.stroke(); } c.restore(); }
    if (t < THROW || t >= PICK) { if (t >= PICK) coin(c, REST_AT[0], REST_AT[1], t - PICK); return; }
    const b = flyB(t), scale = 1 + b.h / 190, spr = K.ns2Sack(2), size = 92 * scale;
    c.save();
    // Its shadow runs along the ground under it, and climbs the wall's top as it goes over.
    const spread = 1 + b.h / 150; c.fillStyle = `rgba(2,4,16,${0.6 / spread})`; c.beginPath(); c.ellipse(b.x + 9 + b.h * 0.16, b.g + 13 + b.h * 0.08, 23 * spread, 14 * spread, 0, 0, 7); c.fill();
    if (b.u < 1) for (let i = 7; i > 0; i--) { const p = flyB(t - i * 0.019); if (t - i * 0.019 < THROW) continue; c.globalAlpha = 0.085 * (1 - i / 8) + 0.02; c.beginPath(); c.arc(p.x, p.g - p.h * 0.55, 21 * (1 + p.h / 190) * (1 - i * 0.07), 0, 7); c.fillStyle = "#FFCE6A"; c.fill(); }
    c.globalAlpha = 1; c.translate(b.x, b.g - b.h * 0.55); c.rotate(b.turn); if (spr) c.drawImage(spr.body, -size, -size, size * 2, size * 2); c.restore();
    const a = t - LANDS;
    if (a >= 0 && a < 0.6) { c.save(); const r = rand(8); for (let i = 0; i < 16; i++) { const an = (i / 16) * 6.283 + r() * 0.3, d = 20 + 46 * Math.sqrt(a / 0.6) * (0.7 + 0.5 * r()); c.beginPath(); c.arc(TO[0] + Math.cos(an) * d, TO[1] + Math.sin(an) * d * 0.72, 7 * (1 - a / 0.6) + 2, 0, 7); c.fillStyle = `rgba(166,184,232,${0.32 * (1 - a / 0.6)})`; c.fill(); } for (let i = 0; i < 6; i++) { const an = r() * 6.28, d = 70 * (a / 0.6) ** 0.7 * (0.5 + 0.6 * r()); c.save(); c.translate(TO[0] + Math.cos(an) * d, TO[1] - 12 + Math.sin(an) * d * 0.7 - 60 * a * (0.6 - a) * 4); c.rotate(an + a * 14); c.fillStyle = "#06070C"; c.fillRect(-6, -3.6, 12, 7.2); c.fillStyle = "#FFB92B"; c.fillRect(-5, -2.8, 10, 5.6); c.fillStyle = "#FFE48A"; c.fillRect(-5, -2.8, 10, 1.6); c.restore(); } c.restore(); }
  },
  under(c, t) { if (t > THROW + 0.2 && t < PICK) wind(c, runB, pickS * lin(t, [[THROW + 0.12, 0], [THROW + 0.3, 0.04], [PICK - 0.1, 0.97], [PICK, 1]]), t); shade(c, guardB(t), 110, 0.5); },
  art(g, t, at) {
    if (t < 1.35) { const p = (u: number): P => { const k = ease(u, 0.3, 0.85); return at(FROM[0] + 24, mix(FROM[1] + 26, FROM[1] - 92, k)); }, q = p(t); g.thumb(q[0], q[1], { down: t > 0.12 && t < THROW, from: t > 0.34 && t < THROW ? [0.32, 0.24, 0.16, 0.08].map((d) => p(t - d)) : undefined }); }
  },
};
/** A light runner's lines: short, thin, on the floor behind him. */
function wind(c: C2, r: ReturnType<typeof route>, s: number, t: number) {
  c.save(); c.lineCap = "round";
  for (let i = 0; i < 5; i++) { const off = (i - 2) * 9, a0 = Math.max(0, s - 26), a1 = Math.max(0, s - 62 - 22 * Math.abs(Math.sin(i * 2.1 + t * 9))); if (a0 - a1 < 6) continue; c.beginPath(); for (let k = 0; k <= 6; k++) { const q = mix(a0, a1, k / 6), [x, y] = r.at(q), an = r.rot(q); const X = x + Math.cos(an) * off, Y = y + Math.sin(an) * off; if (k) c.lineTo(X, Y); else c.moveTo(X, Y); } c.strokeStyle = `rgba(150,226,255,${0.42 - 0.1 * Math.abs(i - 2)})`; c.lineWidth = 2; c.stroke(); }
  c.restore();
}

/* C: draw the getaway. */
const MC = ["############", "#..........#", "#..........#", "#c.......cc#", "#c.........#", "#..........#", "#......c...#", "#..........#", "#..........#", "###...######", "#..........#", "#......c...#", "#.....cc...#", "#.c........#", "#.c........#", "#..........#", "#..........#", "#..........#", "############"];
const EX = 5, wayC = route([mid(3.4, 14.1), mid(3.25, 13), mid(3.4, 11.9), mid(3.4, 10.2), mid(3.9, 8.7), mid(3.0, 7.0), mid(4.4, 4.9), mid(3.6, 3.2), mid(EX, 1.5), [mid(EX, 0)[0], -0.62 * Q]], 40);
const near = (y: number) => { let b = 0; while (b < wayC.len && wayC.at(b)[1] > y) b += 2; return b; };
const SLOW = near(mid(0, 8.9)[1]), D1 = 0.95, D2 = 1.38, GO = 0.7, RUN = 2.55, IN = 3.62;
const drawn = (t: number) => (t < 0.12 ? 0 : t < D1 ? SLOW * lin(t, [[0.12, 0], [D1, 1]]) : SLOW + (wayC.len - 24 - SLOW) * ease(t, D1, D2));
const goC = (t: number) => (t < GO ? 0 : t < RUN ? SLOW * lin(t, [[GO, 0], [RUN, 1]]) : SLOW + (wayC.len - SLOW) * clamp((t - RUN) / (IN - RUN)) ** 1.12);
const himC = (t: number): Him => { const s = goC(t), [x, y] = wayC.at(s); return { x, y, rot: t < GO ? 0 : wayC.rot(s), foot: stride(s, s < SLOW ? 26 : 48), loot: 3, scale: 1, alpha: 1 - ease(t, IN - 0.05, IN + 0.05) }; };
const g1 = (t: number): Man => ({ x: mid(4.5, 0)[0], y: mid(0, 11.3)[1], rot: Math.PI / 2 - (Math.PI / 2) * ease(t, 2.9, 3.25), walk: false });
const g2 = (t: number): Man => ({ x: mid(7.6, 0)[0] - 30 * ease(t, 3.1, 3.7), y: mid(0, 7.3)[1], rot: Math.PI - (-Math.PI / 2) * ease(t, 2.95, 3.25), walk: t > 3.1 && t < 3.7 });
const C: Shot = {
  fi: 2, map: MC, start: [3, 17], gold: [8, 15], exit: [EX, 1], taken: () => true, men: (t) => [g1(t), g2(t)], him: himC, camX: () => 37,
  cam: (t) => lin(t, [[0, 304], [D1 - 0.1, 258], [D2, -70], [D2 + 0.12, -70], [2.0, 120], [RUN, 60], [IN - 0.1, -500], [9, -500]]),
  van: (t) => ({ y: -0.75 * Q - 300 * clamp((t - IN - 0.3) / 0.8) ** 2, open: 1 - ease(t, IN + 0.02, IN + 0.22), live: 1, bars: 3 }),
  under(c, t) {
    const from = goC(t), to = drawn(t); c.save(); c.lineCap = "round";
    // The route as it was drawn: close dots where the finger crept, long bright strokes where it flew.
    const lineAt = (a: number, b: number) => { c.beginPath(); for (let k = 0; k <= 8; k++) { const [x, y] = wayC.at(mix(a, b, k / 8)); if (k) c.lineTo(x, y); else c.moveTo(x, y); } };
    for (let s = 14; s < Math.min(to, SLOW); s += 11) if (s > from + 24) { const [x, y] = wayC.at(s); c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fillStyle = "rgba(6,12,34,.7)"; c.fill(); c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fillStyle = "#BFF3FF"; c.fill(); }
    for (let s = SLOW + 8; s < to; s += 40) { const a = Math.max(s, from + 26), b = Math.min(s + 28, to); if (b - a < 4) continue; lineAt(a, b); c.lineWidth = 10; c.strokeStyle = "rgba(6,12,34,.62)"; c.stroke(); lineAt(a, b); c.lineWidth = 6.4; c.strokeStyle = "#FFB43A"; c.stroke(); lineAt(a, b); c.lineWidth = 2.4; c.strokeStyle = "#FFF0C0"; c.stroke(); }
    // The noise of running feet, spreading on the floor.
    for (let s = SLOW + 6; s < wayC.len - 60; s += 62) { const at = RUN + (IN - RUN) * ((s - SLOW) / (wayC.len - SLOW)) ** (1 / 1.12), a = (t - at) / 0.75; if (a <= 0 || a >= 1) continue; const [x, y] = wayC.at(s); for (const k of [0, 0.22]) { const q = a - k; if (q <= 0) continue; c.beginPath(); c.arc(x, y, 14 + 92 * q ** 0.75, 0, 7); c.strokeStyle = `rgba(255,214,130,${0.62 * (1 - q) ** 1.6})`; c.lineWidth = 3.6 * (1 - q) + 0.6; c.stroke(); } }
    if (t > RUN + 0.05 && t < IN) wind(c, wayC, from, t);
    c.restore(); shade(c, g1(t), 90, 0.4); shade(c, g2(t), 90, 0.4);
  },
  art(g, t, at) { if (t > D2 + 0.3) return; const p = (u: number) => { const [x, y] = wayC.at(drawn(Math.max(0, u))); return at(x, y); }, q = p(t); g.thumb(q[0], q[1], { down: t > 0.08 && t < D2 + 0.04, from: t > 0.3 && t < D2 ? [0.16, 0.12, 0.08, 0.04].map((d) => p(t - d)) : undefined }); },
};
export default [scene("a", 5, [0.28, 1.2, 2.0, 3.06, 3.72, 4.5], A), scene("b", 4.4, [0.92, 1.38, 1.86, 2.34, 2.9, 3.5], B), scene("c", 4.5, [0.8, 1.17, 1.95, 2.75, 3.3, 3.76], C)] satisfies Scene[];
