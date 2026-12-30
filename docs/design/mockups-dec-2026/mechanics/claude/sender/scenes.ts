/** Return to Sender's three ideas in its own sky: the game's ships, missiles, wells, domes and fire, with every flight set out by hand. World 390 × 780 px. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, type G, mix } from "../_rig/kit";
import { glow, additive } from "@/lib/arcade/joulzArt.renderer";
import { lightRing, tail } from "@/lib/arcade/actionLook.renderer";
import { SENDER_HUES } from "@/lib/arcade/sender.renderer";

type P2 = [number, number];
const U = 256, NOW = 1500, TAU = Math.PI * 2;
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const gap = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
interface Ship { kind: "gun" | "twin" | "heavy" | "flag"; colour: number; at: (t: number) => P2; down?: number; hits?: (t: number) => number; from?: number }
/** A missile: where it is at t (null before it is fired and after it has struck), when it is held and when it is yours. */
interface Shot { colour: number; heavy?: boolean; at: (t: number) => P2 | null; held: (t: number) => boolean; yours: (t: number) => boolean; long?: number }
interface Well { at: (t: number) => P2; open: number; shut: number; hold?: number; off?: (t: number) => boolean }
interface Set { ships: Ship[]; shots: Shot[]; wells: Well[]; moments: { t: number; k: string; x: number; y: number; n?: number; kind?: string; own?: boolean }[]; sunk: number; thumbs: (g: G, t: number) => void; line?: boolean; over?: (c: CanvasRenderingContext2D, t: number) => void; under?: (c: CanvasRenderingContext2D, t: number) => void }
const heading = (q: Shot, t: number) => { const a = q.at(t - 0.006) ?? q.at(t)!, b = q.at(t + 0.006) ?? q.at(t)!; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const scene = (id: string, secs: number, stills: number[], o: Set): Scene => ({
  id, secs, stills, settle: 120, tick: () => 900,
  edit(s, t) {
    const live = o.ships.filter((q) => t < (q.down ?? 99) && t >= (q.from ?? -9)), gone = o.ships.filter((q) => t >= (q.down ?? 99)).length, base = s.ships[0];
    Object.assign(s, {
      tick: NOW - 900 + s.tick, ended: 0, wave: 3, gap: 0, cool: 0, domes: [2, 2, 2], sunk: o.sunk + gone, returned: o.sunk + gone,
      ships: live.map((q, i) => { const p = q.at(t); return { ...base, id: 100 + i, kind: q.kind, plan: { ...base.plan, kind: q.kind, colour: q.colour, x: p[0], y: p[1] }, x: Math.round(p[0] * U), y: Math.round(p[1] * U), fire: 200, own: q.hits?.(t) ?? 0, other: 0, hit: 0 }; }),
      missiles: o.shots.flatMap((q, i) => { const p = q.at(t); if (!p) return []; return [{ id: 200 + i, from: 0, colour: q.colour, heavy: !!q.heavy, x: Math.round(p[0] * U), y: Math.round(p[1] * U), angle: (Math.round((heading(q, t) / TAU) * 65536) + 65536) % 65536, speed: 499, speed0: 499, caught: q.held(t), side: 1, ring: 0, bearing: 0, swept: 0, yours: q.yours(t), shot: i }]; }),
      moments: o.moments.map((m) => ({ ...m, n: m.n ?? 0, t: NOW - Math.round((t - m.t) * 60), x: m.x * U, y: m.y * U })).filter((m) => m.t <= NOW && NOW - m.t < 60),
    });
    const w = o.wells.find((q) => t >= q.open && t < q.shut), p = w?.at(t);
    s.well = w ? { x: p![0] * U, y: p![1] * U, tx: p![0], ty: p![1], t: Math.round((t - w.open) * 60) } : null;
  },
  hooks: {
    "sender.paintWell": (orig, [c, s, ...rest], t) => {
      for (const w of o.wells) { if (t < w.open || t >= w.shut || w.off?.(t)) continue; const p = w.at(t), age = (t - w.open) * 60, hold = (w.hold ?? 2.8) * 60; orig(c, { ...s, well: { x: p[0] * U, y: p[1] * U, tx: 0, ty: 0, t: Math.max(1, age > 9 ? 9 + ((age - 9) * 159) / hold : age) } }, ...rest); }
      o.under?.(c, t);
    },
    "sender.missileTail": (_, [m], t) => { const q = o.shots[m.shot]!, out: P2[] = [], long = q.long ?? (q.held(t) ? 0.24 : q.yours(t) ? 0.16 : 0.34); for (let i = 16; i >= 0; i--) { const p = q.at(t - (long * i) / 16); if (p) out.push(p); } return out; },
    "sender.paintAim": (orig, a, t) => { if (o.line !== false) orig(...a); o.over?.(a[0], t); },
  },
  art(g, t) { o.thumbs(g, t); },
});
/** The circle point whose way round (dir −1: down the left side, up the right) points along u. */
const leaves = (c: P2, r: number, dir: number, to: P2): { a: number; p: P2; u: P2 } => {
  let best = { a: 0, p: c, u: [0, -1] as P2 }, miss = 9;
  for (let i = 0; i < 3600; i++) { const a = (i / 3600) * TAU, p: P2 = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], u: P2 = [-dir * Math.sin(a), dir * Math.cos(a)], d = gap(p, to), off = Math.abs((to[0] - p[0]) * u[1] - (to[1] - p[1]) * u[0]) / d; if ((to[0] - p[0]) * u[0] + (to[1] - p[1]) * u[1] > 0 && off < miss) { miss = off; best = { a, p, u }; } }
  return best;
};
const sway = (x: number, y: number, k: number, w = 7) => (t: number): P2 => [x + w * Math.sin(t * 1.3 + k), y + 3 * Math.sin(t * 1.9 + k * 2)];

/* A: figure of eight. One loop round each well, the stream crossing between them. */
const WA: P2 = [105, 522], WB: P2 = [285, 418], FLAG: P2 = [306, 150], RA = (() => { const d = gap(WA, WB), ax = Math.atan2(WA[1] - WB[1], WB[0] - WA[0]), m: P2 = [195, 470], up = Math.atan2(m[1] - FLAG[1], FLAG[0] - m[0]); return Math.sin(up - ax) * (d / 2); })();
const out1 = leaves(WA, RA, -1, FLAG), in2 = (() => { const m: P2 = [195, 470]; return [2 * m[0] - out1.p[0], 2 * m[1] - out1.p[1]] as P2; })();
/** The way round, as points a px or so apart, from the left of the first loop. */
const EIGHT: P2[] = (() => {
  const pts: P2[] = [], arc = (c: P2, a0: number, a1: number) => { const n = Math.ceil(Math.abs(a1 - a0) * RA); for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n); pts.push([c[0] + RA * Math.cos(a), c[1] + RA * Math.sin(a)]); } }, line = (a: P2, b: P2) => { const n = Math.ceil(gap(a, b)); for (let i = 0; i < n; i++) pts.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); };
  const wrap = (v: number, lo: number) => { while (v < lo) v += TAU; while (v >= lo + TAU) v -= TAU; return v; };
  // Out of the first, over the second clockwise, back by the other crossing line: its mirror in the wells' own axis.
  const ax = Math.atan2(WB[1] - WA[1], WB[0] - WA[0]), a1 = out1.a, a1b = 2 * ax - a1, b0 = Math.atan2(in2[1] - WB[1], in2[0] - WB[0]), b1 = 2 * (ax + Math.PI) - b0;
  arc(WA, Math.PI, wrap(a1, Math.PI - TAU)); line([WA[0] + RA * Math.cos(a1), WA[1] + RA * Math.sin(a1)], in2); arc(WB, b0, wrap(b1, b0));
  line([WB[0] + RA * Math.cos(b1), WB[1] + RA * Math.sin(b1)], [WA[0] + RA * Math.cos(a1b), WA[1] + RA * Math.sin(a1b)]); arc(WA, wrap(a1b, Math.PI), Math.PI);
  return pts;
})();
const LAP = EIGHT.length, near = (p: P2) => EIGHT.reduce((b, q, i) => (gap(q, p) < gap(EIGHT[b]!, p) ? i : b), 0), LEAVE = near(out1.p), JOIN = near([WB[0] + RA, WB[1]]);
const GO = 3.12, AT = LAP + LEAVE + 24, T1 = 0.55;
/** How far the front of the stream has come: slow in, quicker every lap. */
const flow = (() => { const v = (t: number) => mix(200, 760, ease(t, T1, GO - 0.2)), tab: number[] = [0]; for (let i = 1; i <= 720; i++) tab.push(tab[i - 1]! + v((i - 0.5) / 120 - 0.5) / 120); const f = (t: number) => { const k = clamp((t + 0.5) * 120, 0, 719.9), i = Math.floor(k); return mix(tab[i]!, tab[i + 1]!, k - i); }, end = f(GO); return (t: number) => f(t) - end + AT; })();
const SPACE = 40, NOSE = 34, FAR = gap(out1.p, FLAG) - NOSE, hitAt = (i: number) => { let t = GO; while (flow(t) - i * SPACE < LAP + LEAVE + FAR) t += 0.004; return t; };
const stream = (i: number): Shot => {
  const lead = i < 4 ? 0 : JOIN, hit = hitAt(i);
  const at = (t: number): P2 | null => {
    if (t >= hit) return null; const q = flow(t) - i * SPACE;
    if (q < lead) { const back = lead - q, p: P2 = i < 4 ? [WA[0] - RA, WA[1] - back] : [WB[0] + RA, WB[1] - back]; return p[1] < (i < 4 ? 150 : 165) ? null : p; }
    if (q > LAP + LEAVE) return add(EIGHT[LEAVE]!, out1.u, q - LAP - LEAVE);
    return EIGHT[Math.floor(((q % LAP) + LAP) % LAP)]!;
  };
  return { colour: i < 4 ? 2 : 0, at, held: (t) => { const q = flow(t) - i * SPACE; return q > lead && q < LAP + LEAVE; }, yours: (t) => flow(t) - i * SPACE > lead + 120, long: 0.26 };
};
const SHOTS = Array.from({ length: 7 }, (_, i) => stream(i)), LAST = hitAt(6), struck = (t: number) => SHOTS.filter((_, i) => t >= hitAt(i)).length;
const A: Set = {
  sunk: 7, line: false, shots: SHOTS,
  ships: [{ kind: "flag", colour: 0, at: (t) => [FLAG[0] + 26 * Math.sin((GO - t) * 0.9) * (1 - ease(t, GO - 0.6, GO)), FLAG[1]], down: LAST, hits: (t) => Math.min(2.8, (struck(t) * 3) / 7) }, { kind: "twin", colour: 2, at: sway(62, 130, 1, 5) }, { kind: "gun", colour: 1, at: sway(178, 96, 2) }],
  wells: [{ at: () => WA, open: 0.12, shut: LAST + 0.02, hold: 4.4 }, { at: () => WB, open: 0.5, shut: GO, hold: 4.4 }],
  moments: [{ t: 0.12, k: "well", x: WA[0], y: WA[1] }, { t: GO, k: "lift", x: WB[0], y: WB[1] }, { t: LAST + 0.02, k: "lift", x: WA[0], y: WA[1] }, ...SHOTS.slice(0, 6).map((_, i) => ({ t: hitAt(i), k: "hit", x: FLAG[0] - 12 + ((i * 17) % 26), y: FLAG[1] + 24 - ((i * 11) % 18) })), { t: LAST, k: "sunk", kind: "flag", own: true, x: FLAG[0], y: FLAG[1], n: 0 }],
  under(c, t) {
    // The way the stream has made for itself: a faint eight, brighter the faster it runs.
    const k = ease(t, 1.1, 2.2) * (1 - ease(t, GO, GO + 0.25)); if (k <= 0) return;
    additive(c, true); c.beginPath(); EIGHT.forEach((p, i) => (i % 6 ? 0 : i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); for (const [w, a] of [[16, 0.12], [6, 0.2], [1.8, 0.6]] as const) { c.strokeStyle = `rgba(255,214,120,${a * k})`; c.lineWidth = w; c.stroke(); } glow(c, 195, 470, 46, [255, 214, 120], 0.7 * k); additive(c, false);
  },
  thumbs(g, t) { const put = (w: P2, down: boolean) => { const p = g.world(w[0], w[1] + 98, 390, 780); g.thumb(p[0], p[1], { down }); }; put(WA, t > 0.12 && t < LAST + 0.02); put(WB, t > 0.5 && t < GO); },
};

/* B: let them go one at a time. */
const WC: P2 = [212, 452], RC = 74, SPIN = (t: number) => 3.6 * t + 0.2 * t * t;
const B4: { colour: number; ship: P2; go: number }[] = [{ colour: 1, ship: [58, 150], go: 1.95 }, { colour: 0, ship: [160, 100], go: 2.42 }, { colour: 4, ship: [258, 168], go: 2.9 }, { colour: 2, ship: [346, 112], go: 3.4 }];
// Each goes a little over a quarter turn after the last, so the ring of four is spread and the lifts have a beat.
{ const e0 = leaves(WC, RC, -1, B4[0]!.ship).a + SPIN(B4[0]!.go); B4.forEach((m, k) => { const a = leaves(WC, RC, -1, m.ship).a, d = Math.atan2(Math.sin(a - e0), Math.cos(a - e0)); let t = B4[0]!.go + (k ? 0.1 : 0); const want = e0 + 1.8 * k, off = (q: number) => { const v = a + SPIN(q) - want; return Math.atan2(Math.sin(v), Math.cos(v)); }; if (k) { t = B4[k - 1]!.go + 0.2; while (Math.abs(off(t)) > 0.02 && t < 6) t += 0.004; m.go = t; } void d; }); }
const four = B4.map((m) => {
  const e = leaves(WC, RC, -1, m.ship), phi = (t: number) => e.a + SPIN(m.go) - SPIN(t), lead = 0.95;
  // Drawn in down the left side: the first moment it is there.
  let inAt = 0.15; for (let t = 0.15; t < 1.6; t += 0.002) { const d = Math.atan2(Math.sin(phi(t) - Math.PI), Math.cos(phi(t) - Math.PI)); if (Math.abs(d) < 0.012) { inAt = t; break; } }
  const end: P2 = [WC[0] - RC, WC[1]], bend: P2 = [WC[0] - RC, WC[1] - 170], far = gap(e.p, m.ship) - 24, hit = m.go + far / 640;
  const at = (t: number): P2 | null => {
    if (t < inAt - lead || t >= hit) return null;
    if (t < inAt) { const k0 = 1 - (inAt - t) / lead, k = k0 * (0.62 + 0.38 * k0), q = 1 - k, s: P2 = [m.ship[0], m.ship[1] + 22]; return [q * q * s[0] + 2 * q * k * bend[0] + k * k * end[0], q * q * s[1] + 2 * q * k * bend[1] + k * k * end[1]]; }
    if (t < m.go) { const a = phi(t); return [WC[0] + RC * Math.cos(a), WC[1] + RC * Math.sin(a)]; }
    return add(e.p, e.u, (t - m.go) * 640);
  };
  return { ...m, hit, inAt, shot: { colour: m.colour, at, held: (t: number) => t >= inAt && t < m.go, yours: (t: number) => t > inAt + 0.3, long: undefined } as Shot };
});
const blink = (t: number) => four.some((m) => t >= m.go && t < m.go + 0.07);
const B: Set = {
  sunk: 4, shots: four.map((m) => m.shot),
  ships: four.map((m, i) => ({ kind: "gun" as const, colour: m.colour, at: (t: number): P2 => { const k = 1 - ease(t, m.go - 0.4, m.hit); return [m.ship[0] + 7 * Math.sin(t * 1.3 + i) * k, m.ship[1] + 3 * Math.sin(t * 2 + i) * k]; }, down: m.hit })),
  wells: [{ at: () => WC, open: 0.05, shut: four[3]!.go, hold: 4.2, off: blink }],
  moments: [...four.map((m) => ({ t: m.go, k: "lift", x: WC[0], y: WC[1] })), ...four.map((m) => ({ t: m.hit, k: "sunk", kind: "gun", own: true, x: m.ship[0], y: m.ship[1], n: m.colour }))],
  thumbs(g, t) { const p = g.world(WC[0], WC[1] + 104, 390, 780); g.thumb(p[0], p[1], { down: t > 0.05 && t < four[3]!.go && !four.some((m) => t >= m.go - 0.01 && t < m.go + 0.13) }); },
};

/* C: catch it late, low over the glass. */
const WD: P2 = [214, 588], RD = 58, ONE: P2 = [238, 206], sent = leaves(WD, RD, -1, ONE), TWO: P2 = add(ONE, sent.u, 104), IN = 1.12, C0 = 0.98;
const TURN = TAU + (((Math.PI - sent.a) % TAU) + TAU) % TAU, whirl = (t: number) => { const k = clamp((t - IN) / 0.82); return TURN * (0.32 * k + 0.68 * k * k); }, CGO = IN + 0.82, FAST = 1150, P1 = CGO + (gap(sent.p, ONE) - 16) / FAST, P2t = CGO + (gap(sent.p, TWO) - 14) / FAST;
const late: Shot = {
  colour: 2, long: undefined, held: (t) => t >= IN && t < CGO, yours: (t) => t > IN + 0.18,
  at(t) { if (t < -0.55 || t >= P2t) return null; if (t < IN) return [WD[0] - RD, WD[1] - (IN - t) * 265]; if (t < CGO) { const a = Math.PI - whirl(t); return [WD[0] + RD * Math.cos(a), WD[1] + RD * Math.sin(a)]; } return add(sent.p, sent.u, (t - CGO) * FAST); },
};
const HOT = (t: number) => ease(t, IN + 0.1, IN + 0.6);
const C: Set = {
  sunk: 5, shots: [late],
  ships: [{ kind: "gun", colour: 2, at: (t) => [ONE[0] - 34 * (1 - ease(t, 0, 1.9)), ONE[1]], down: P1 }, { kind: "heavy", colour: 4, at: (t) => [TWO[0] + 46 * (1 - ease(t, 0, 2)), TWO[1]], down: P2t }, { kind: "gun", colour: 1, at: sway(62, 130, 1) }],
  wells: [{ at: () => WD, open: C0, shut: CGO }],
  moments: [{ t: CGO, k: "lift", x: WD[0], y: WD[1] }, { t: P1, k: "sunk", kind: "gun", own: true, x: ONE[0], y: ONE[1], n: 2 }, { t: P2t, k: "sunk", kind: "heavy", own: true, x: TWO[0], y: TWO[1], n: 4 }],
  over(c, t) {
    const p = late.at(t), h = HOT(t); additive(c, true);
    if (t > 0.4 && t < CGO) glow(c, 195, 690, 74, SENDER_HUES[2]!, 0.55 * ease(t, 0.4, 1.1));
    if (h > 0 && t < P2t + 0.35) {
      // White hot from the low swing, and the air it leaves alight.
      const pts: P2[] = []; const to = Math.min(t, P2t), from = t < CGO ? Math.max(IN, t - 0.2) : Math.max(CGO - 0.1, t - 0.34); for (let i = 0; i <= 24; i++) { const q = late.at(Math.min(P2t - 0.001, mix(from, to, i / 24))); if (q) pts.push(q); }
      if (pts.length > 2) { tail(c, pts, 20 * h, [255, 170, 70], 1.3, false); tail(c, pts, 9 * h, [255, 246, 220], 1.7, false); }
      if (p) { glow(c, p[0], p[1], 48, [255, 236, 190], 0.95 * h); }
    }
    const go = t - CGO; if (go > 0 && go < 0.35) lightRing(c, sent.p[0], sent.p[1], 14 + 90 * go / 0.35, 2.4, [255, 240, 200], 1 - go / 0.35);
    additive(c, false);
  },
  thumbs(g, t) { const p = g.world(WD[0], WD[1] + 74, 390, 780); g.thumb(p[0], p[1], { down: t > C0 && t < CGO }); },
};
export default [
  scene("a", 4.6, [0.75, 1.75, 2.42, 3.3, 3.6, LAST + 0.2], A),
  scene("b", 4.0, [0.75, 1.55, B4[0]!.go + 0.12, B4[1]!.go + 0.2, B4[2]!.go + 0.24, B4[3]!.go + 0.34], B),
  scene("c", 3.0, [0.35, 1.04, 1.62, CGO + 0.17, P1 + 0.06, P2t + 0.2], C),
] satisfies Scene[];
