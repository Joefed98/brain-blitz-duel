/** One Bolt's three ideas in its own hall: the sim's state set out, drawn by its own renderer. World px, 390 × 735. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, lin, mix, worldMap, type G } from "../_rig/kit";
import { blast, boltPts, haloRing, lit, litGlow, litInk, litRand, neon, sparkle } from "../../../../../../src/lib/arcade/litKit.renderer";

type P = [number, number];
type C = CanvasRenderingContext2D;
const F = 256, map = worldMap();
/** A smooth line through points, walked by its length. */
function line(pts: P[]) {
  const out: P[] = [], at: number[] = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let k = 0; k < 24; k++) { const u = k / 24, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3); out.push([f(0), f(1)]); }
  }
  out.push(pts.at(-1)!);
  for (let i = 1; i < out.length; i++) at.push(at[i - 1]! + Math.hypot(out[i]![0] - out[i - 1]![0], out[i]![1] - out[i - 1]![1]));
  const len = at.at(-1)!;
  return { len, p(d: number): P { d = clamp(d, 0, len); let i = 1; while (i < at.length - 1 && at[i]! < d) i++; const k = clamp((d - at[i - 1]!) / (at[i]! - at[i - 1]! || 1)); return [mix(out[i - 1]![0], out[i]![0], k), mix(out[i - 1]![1], out[i]![1], k)]; } };
}
type Line = ReturnType<typeof line>;
interface Bot { x: number; y: number; dome?: boolean }
const bots = (b: Bot[]) => b.map((q) => ({ x: q.x, y: q.y, amp: 0, ph: 0, w: 290, dome: !!q.dome, steel: -1, turn: 0 }));
const EV = { zap: 2, crack: 3, strike: 8, blow: 11 } as const;
interface Ev { at: number; k: number; x: number; y: number; n?: number }
interface Set { bots: Bot[]; posts?: { x: number; y: number }[]; line: Line; d: (t: number) => number; wired: (t: number) => { i: number; at: number }[]; ev: Ev[]; charge: (t: number) => number; blast?: number; strike?: (t: number) => boolean; head?: (t: number) => P | null; tail?: number; done?: number }
const set = (o: Set) => (s: any, t: number) => {
  const tk = (sec: number) => s.tick - Math.round((t - sec) * 60), w = o.wired(t), [x, y] = o.head?.(t) ?? o.line.p(o.d(t)), tail: number[] = [];
  for (let k = o.tail ?? 80; k >= 0; k--) { const u = t - k / 60; if (u < 0) continue; const p = o.line.p(o.d(u)); tail.push(p[0], p[1]); }
  const all = bots(o.bots);
  Object.assign(s, {
    hall: 1, ht: 200, halls: [s.halls[0], { bots: all, posts: o.posts ?? [] }, ...s.halls.slice(2)], x: Math.round(x * F), y: Math.round(y * F), go: 1, held: o.strike?.(t) ? 0 : 1, wait: 0, ended: 0, tries: 0, blown: 4, first: 1, best: w.length, spare: 4, charge: Math.round(65536 * clamp(o.charge(t))),
    wired: w.map((q) => q.i), wiredAt: w.map(() => 200), blast: o.blast !== undefined && t >= o.blast ? 1 + Math.round((t - o.blast) * 60) : 0,
    ev: o.ev.filter((e) => e.at <= t).map((e) => ({ t: tk(e.at), k: e.k, x: e.x, y: e.y, n: e.n ?? 1 })), tail,
  });
};
/** When a bolt on its line first reaches a robot. */
function reachAt(l: Line, d: (t: number) => number, b: Bot, end: number, after = 0): number { for (let t = after; t < end; t += 1 / 120) { const p = l.p(d(t)); if (Math.hypot(p[0] - b.x, p[1] - b.y) < (b.dome ? 33 : 27)) return t; } throw new Error(`never reached ${b.x},${b.y}`); }
/** The line laid by the finger, still to be run (as boltRev 2 draws it). */
function ahead(c: C, l: Line, from: number, to: number, mirror = false, a = 1) {
  if (to - from < 4) return;
  const p: P[] = []; for (let d = from; d <= to; d += 5) { const q = l.p(d); p.push(mirror ? [390 - q[0], q[1]] : q); }
  const trace = () => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
  c.save(); c.lineCap = c.lineJoin = "round"; c.globalAlpha *= a;
  c.strokeStyle = "rgba(12,13,14,.55)"; c.lineWidth = 9; trace();
  lit(c, () => { c.strokeStyle = litInk("#ffb300", 0.45); c.lineWidth = 8; trace(); });
  c.strokeStyle = "#fff6c4"; c.lineWidth = 3.2; trace(); c.restore();
}
const mirrored = (s: any) => ({ ...s, x: 390 * F - s.x, tail: s.tail.map((v: number, i: number) => (i % 2 ? v : 390 - v)) });
const hide = () => undefined;

/* ---- A: twin bolt ---- */
const TW: Bot[] = [{ x: 292, y: 540 }, { x: 98, y: 540 }, { x: 330, y: 388 }, { x: 60, y: 388 }, { x: 262, y: 262, dome: true }, { x: 128, y: 262, dome: true }, { x: 316, y: 152 }, { x: 74, y: 152 }, { x: 195, y: 92 }];
const twPosts = [{ x: 195, y: 440 }, { x: 118, y: 446 }];
const twL = line([[195, 672], [214, 622], [292, 540], [348, 462], [330, 388], [306, 330], [262, 262], [240, 214], [262, 172], [316, 152], [318, 112], [262, 84], [195, 92]]);
const dStrike = 380;
const twD = (t: number) => lin(t, [[0.35, 0], [1.7, dStrike], [1.95, dStrike + 120], [3.1, twL.len - 34], [3.25, twL.len]]);
const twHit = [0, 2, 4, 6, 8].map((i) => ({ i, at: i === 8 ? 3.18 : reachAt(twL, twD, TW[i]!, 5) }));
const twWired = twHit.flatMap((q) => (q.i === 8 ? [q] : [q, { i: q.i + 1, at: q.at }]));
const twBlow = 3.5;
const A: Set = {
  bots: TW, posts: twPosts, line: twL, d: twD, wired: (t) => twWired.filter((q) => q.at <= t),
  charge: (t) => lin(t, [[0, 1], [0.35, 1], [0.9, 0.72], [0.95, 1], [1.45, 0.74], [1.5, 0.98], [1.8, 0.7], [1.9, 1], [2.6, 0.7], [2.7, 1], [3.2, 0.8], [3.3, 1]]), blast: twBlow, strike: (t) => t > 1.7 && t < 1.98,
  ev: [...twWired.map((q) => ({ at: q.at, k: TW[q.i]!.dome ? EV.crack : EV.zap, x: TW[q.i]!.x, y: TW[q.i]!.y })), ...twWired.map((q, k) => ({ at: twBlow + (k * 4 + 1) / 60, k: EV.blow, x: TW[q.i]!.x, y: TW[q.i]!.y, n: k + 1 }))],
};
/* ---- B: close the loop ---- */
const LO: Bot[] = [{ x: 170, y: 372 }, { x: 236, y: 330 }, { x: 178, y: 284, dome: true }, { x: 124, y: 318 }, { x: 226, y: 408 }, { x: 74, y: 128 }, { x: 318, y: 112 }, { x: 196, y: 106 }];
const loL = line([[195, 672], [214, 600], [262, 512], [318, 420], [330, 320], [286, 226], [196, 190], [98, 214], [56, 306], [72, 408], [140, 470], [240, 496], [330, 540], [352, 470], [350, 360], [362, 230], [364, 120], [300, 58], [190, 50], [80, 62], [30, 124], [62, 188], [150, 186], [270, 184], [374, 178]]);
/** Where the line meets itself: how far along, and how far along it had been there before. */
const meet = (from: number, back: number) => { for (let d = from; d < loL.len; d += 2) { const p = loL.p(d); for (let e = back; e < d - 300; e += 2) { const q = loL.p(e); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 3) return { d, e, p }; } } throw new Error("no loop"); };
const M1 = meet(700, 0), M2 = meet(M1.d + 700, M1.d + 40);
const LOOPS = [{ m: M1, at: 2.1, in: [0, 1, 2, 3, 4], mid: [188, 340, 170] }, { m: M2, at: 4.5, in: [5, 7, 6], mid: [196, 118, 180] }].map((q) => { const ring: P[] = []; for (let d = q.m.e; d <= q.m.d; d += 9) ring.push(loL.p(d)); return { ...q, ring }; });
const loD = (t: number) => lin(t, [[0.3, 0], [2.1, M1.d], [2.55, M1.d + 70], [4.5, M2.d], [5.4, Math.min(loL.len, M2.d + 40)]]);
const loGone = (i: number) => { const l = LOOPS.find((q) => q.in.includes(i))!; return l.at + 0.42 + l.in.indexOf(i) * 0.05; };
const M1T = LOOPS[0]!.at;
const B: Set = {
  bots: LO, posts: [{ x: 72, y: 560 }, { x: 306, y: 612 }], line: loL, d: loD, wired: () => [], tail: 80,
  charge: (t) => lin(t, [[0, 1], [0.3, 1], [2.08, 0.2], [2.12, 0.2], [2.4, 1], [4.48, 0.3], [4.8, 1]]),
  ev: [...LO.map((q, i) => ({ at: loGone(i), k: EV.blow, x: q.x, y: q.y, n: i + 2 })), { at: M1T + 0.2, k: EV.crack, x: LO[2]!.x, y: LO[2]!.y }],
};
/* ---- C: arc jump ---- */
const AR: Bot[] = [{ x: 118, y: 520 }, { x: 62, y: 458 }, { x: 116, y: 388 }, { x: 206, y: 350 }, { x: 312, y: 398 }, { x: 322, y: 262 }, { x: 188, y: 188 }, { x: 330, y: 84 }, { x: 62, y: 250 }];
const arOrder = [0, 1, 2, 3, 4, 5, 6, 7], arL = line([[195, 672], [200, 628], [176, 580], [118, 520]]);
const arD = (t: number) => lin(t, [[0.3, 0], [0.95, arL.len]]), HOP0 = 1.0;
const hop = (k: number) => HOP0 + [0, 0.42, 0.8, 1.14, 1.46, 1.8, 2.14, 2.55][k]!, FLY = 0.13;
const arBlow = 3.75, arReach = (k: number) => 96 + k * 13;
const arHead = (t: number): P | null => {
  if (t < HOP0) return null;
  let k = 0; while (k < 7 && t >= hop(k + 1)) k++;
  const b = AR[arOrder[k]!]!, n = AR[arOrder[k + 1] ?? 7]!, u = k < 7 ? clamp((t - (hop(k + 1) - FLY)) / FLY) : 0;
  return [mix(b.x, n.x, u), mix(b.y, n.y, u)];
};
const CC: Set = {
  bots: AR.slice(0, 8), posts: [{ x: 214, y: 468 }, { x: 262, y: 142 }], line: arL, d: arD, head: arHead, wired: (t) => arOrder.map((i, k) => ({ i, at: hop(k) })).filter((q) => q.at <= t), blast: arBlow,
  charge: (t) => lin(t, [[0, 1], [0.3, 1], [1, 0.8], [1.4, 1], [3.7, 1]]), tail: 60,
  ev: [...arOrder.map((i, k) => ({ at: hop(k), k: EV.zap, x: AR[i]!.x, y: AR[i]!.y })), ...arOrder.map((i, k) => ({ at: arBlow + (k * 4 + 1) / 60, k: EV.blow, x: AR[i]!.x, y: AR[i]!.y, n: k + 1 }))],
};

/** The finger, `lead` px of line in front of the bolt. */
const finger = (g: G, l: Line, d: number, down: boolean) => { const p = l.p(d); g.thumb(...map.to(p[0], p[1]), { down }); };
const base = { tick: (t: number) => 600 + Math.round(t * 60) };
export default [
  {
    ...base, id: "a", secs: 4.7, stills: [0.62, 1.12, 1.92, 2.62, 3.3, 3.98], edit: set(A),
    hooks: {
      "onebolt.renderer.aimLine": hide, "onebolt.aimLine": hide,
      "onebolt.floor": (o, a) => { map.read(a[0]); o(...a); },
      "onebolt.chain": (o, [c, s, hall, at, w, k], t) => {
        for (const side of [0, 1]) { const keep = s.wired.map((i: number, q: number) => [i, q]).filter(([i]: number[]) => i === 8 || i! % 2 === side && (!s.blast || twBlow + (s.wired.indexOf(i) * 4 + 1) / 60 > t)); if (keep.length > 1) o(c, { ...s, wired: keep.map((q: number[]) => q[0]), wiredAt: keep.map(() => 200), tick: s.tick + side * 40 }, hall, at, w, k, 0); }
      },
      "onebolt.bolt": (o, [c, s, at, dead], t) => {
        const from = twD(t), to = Math.min(twL.len, from + 74 * ease(t, 0.2, 0.5));
        if (t < 1.66 || t > 2.0) { ahead(c, twL, from, to, true, 0.4); ahead(c, twL, from, to); }
        if (t > 3.2) { const k = clamp((t - 3.2) / 0.3); litGlow(c, 195, 92, 120, "#ffb000", 1 - k * 0.4); lit(c, () => haloRing(c, 195, 92, 14 + 90 * k, 3 * (1 - k), "#fff07a", 1 - k)); }
        o(c, mirrored(s), at, dead); o(c, s, at, dead);
      },
    },
    art(g, t) { if (t < 1.66) finger(g, twL, twD(t) + 74 * ease(t, 0.2, 0.5), t > 0.12); else if (t < 2.02) finger(g, twL, twD(1.66) + 74, false); else if (t < 3.05) finger(g, twL, Math.min(twL.len, twD(t) + 74 * ease(t, 1.9, 2.2)), true); },
  },
  {
    ...base, id: "b", secs: 5.7, stills: [0.7, 1.36, 2.0, 2.27, 2.68, 4.72], edit(s, t) { set(B)(s, t); s.halls = [...s.halls]; const h = s.halls[1]; s.halls[1] = { ...h, bots: h.bots.filter((_: any, i: number) => t < loGone(i)) }; if (t > M1T) s.halls[1].bots = s.halls[1].bots.map((b: any) => (b.x === LO[2]!.x && t > M1T + 0.2 ? { ...b, dome: false } : b)); },
    hooks: {
      "onebolt.aimLine": hide, "onebolt.floor": (o, a) => { map.read(a[0]); o(...a); },
      "onebolt.bolt": (o, [c, s, at, dead], t) => {
        const from = loD(t), L = LOOPS[t < 3.6 ? 0 : 1]!, loRing = L.ring, INSIDE = L.in, [mx, my, mr] = L.mid as [number, number, number], age = t - L.at;
        if (age < 0) { // The whole way it has come stays live on the floor, waiting to be crossed.
          const p: P[] = []; for (let d = t < 3.6 ? 0 : M1.d + 20; d < from - 40; d += 9) p.push(loL.p(d));
          if (p.length > 2 && age < 0) lit(c, () => neon(c, p, 1.6, "#ffb300", 0.5, "#fff3c0"));
        } else if (age < 1.1) {
          const k = clamp(1 - (age - 0.35) / 0.75), r = litRand(Math.trunc(s.tick / 3)), f = clamp(1 - age / 0.7);
          c.save(); c.beginPath(); loRing.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.clip(); c.globalCompositeOperation = "lighter";
          const gr = c.createRadialGradient(mx, my, 20, mx, my, mr); gr.addColorStop(0, `rgba(255,190,30,${0.2 * f})`); gr.addColorStop(1, `rgba(255,214,70,${0.62 * f})`); c.fillStyle = gr; c.fillRect(0, 0, 390, 735); c.restore();
          lit(c, () => {
            const j = loRing.filter((_, i) => i % 3 === 0).map(([x, y]): P => [x + (r() - 0.5) * 9, y + (r() - 0.5) * 9]); neon(c, [...j, j[0]!], 3.4 * k + 0.4, "#ffc41a", k); neon(c, [...loRing, loRing[0]!], 1.6, "#ffe94a", k);
            // The ring throws a spark in to every robot shut inside it.
            for (const i of INSIDE) if (t < loGone(i) + 0.05) for (let q = 0; q < 3; q++) { const e = loRing[Math.floor(r() * loRing.length)]!; const b = LO[i]!; const near = loRing.slice().sort((u, v) => Math.hypot(u[0] - b.x, u[1] - b.y) - Math.hypot(v[0] - b.x, v[1] - b.y))[q * 5]!; void e; neon(c, boltPts(r, near[0], near[1], b.x, b.y, 0.2, 4), q ? 0.9 : 1.9, "#ffe94a", clamp(age / 0.08)); }
            haloRing(c, ...L.m.p, 10 + 60 * clamp(age / 0.4), 3 * clamp(1 - age / 0.4), "#ffffff", clamp(1 - age / 0.4)); sparkle(c, r, ...L.m.p, 26, 60, "#fff6b8", 1.6, clamp(1 - age / 0.4));
          });
          for (const i of INSIDE) if (t < loGone(i)) litGlow(c, LO[i]!.x, LO[i]!.y, 46, "#ffa800", 0.8);
        }
        ahead(c, loL, from, Math.min(loL.len, from + 70 * ease(t, 0.2, 0.5)));
        const old = t - (t < M1T ? -9 : t < 4.5 ? M1T : 4.5), cut = old >= 0 && old < 1.4 ? Math.min(s.tail.length, 2 * Math.round(old * 60 + 8)) : s.tail.length; o(c, { ...s, tail: s.tail.slice(s.tail.length - cut) }, at, dead);
      },
    },
    art(g, t) { finger(g, loL, Math.min(loL.len, loD(t) + 70 * ease(t, 0.2, 0.5)), t > 0.12); },
  },
  {
    ...base, id: "c", secs: 4.9, stills: [0.7, 1.36, 2.1, 2.76, 3.5, 4.2], edit: set(CC),
    hooks: {
      "onebolt.aimLine": hide, "onebolt.floor": (o, a) => { map.read(a[0]); o(...a); },
      "onebolt.bolt": (o, [c, s, at, dead], t) => {
        if (t < HOP0) ahead(c, arL, arD(t), Math.min(arL.len, arD(t) + 70 * ease(t, 0.2, 0.5)));
        else {
          let k = 0; while (k < 7 && t >= hop(k + 1)) k++;
          const b = AR[arOrder[k]!]!, R = arReach(k), age = t - hop(k), out = ease(age, 0, 0.16), r = litRand(Math.trunc(s.tick / 3) + k), last = k === 7, reach = last ? 0 : Math.max(R, Math.hypot(AR[arOrder[k + 1]!]!.x - b.x, AR[arOrder[k + 1]!]!.y - b.y) - 14);
          // How far it can throw itself from here: a pool of light on the floor, wider every time.
          c.save(); c.beginPath(); c.rect(6, 34, 378, 680); c.clip();
          if (!last) { const g = c.createRadialGradient(b.x, b.y, reach * out * 0.55, b.x, b.y, reach * out + 0.1); g.addColorStop(0, "rgba(255,200,40,0)"); g.addColorStop(1, "rgba(255,200,40,.2)"); c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, reach * out, 0, 7); c.fill(); c.restore(); lit(c, () => haloRing(c, b.x, b.y, reach * out, 1.4, "#ffe94a", 0.7)); }
          c.restore();
          lit(c, () => { for (let q = Math.max(1, k - 1); q <= k + 1 && q < 8; q++) { const start = hop(q) - FLY, e = t - start; if (e < 0 || e > 0.6) continue; const m = AR[arOrder[q - 1]!]!, n = AR[arOrder[q]!]!, u = clamp(e / FLY), fade = clamp(1 - (e - FLY) / 0.45), tx = mix(m.x, n.x, u), ty = mix(m.y, n.y, u); for (let j = 0; j < 3; j++) neon(c, boltPts(r, m.x, m.y, tx, ty, j ? 0.26 : 0.13, 5), (j ? 1.1 : 4.2) * fade + 0.2, j ? "#ffd45e" : "#ffc41a", fade); } });
        }
        o(c, { ...s, tail: t < HOP0 ? s.tail : [] }, at, dead);
      },
    },
    art(g, t) { if (t > 1.2) return; const p = arL.p(Math.min(arL.len, arD(Math.min(t, 0.95)) + 70 * ease(t, 0.2, 0.5))); g.thumb(...map.to(p[0], p[1]), { down: t > 0.12 && t < 1 }); },
  },
] satisfies Scene[];
void blast;
