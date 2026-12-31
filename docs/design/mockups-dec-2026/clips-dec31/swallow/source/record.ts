/** Plays the scenes once and writes down what happened, tick by tick, for the pictures to draw: `bun record.ts OUT_DIR [scene]`. */
import { clone, deal, GAS, HZ, newBody, place, RED, ROCK, step, SUN, zoomOf, type Body, type State } from "./play";
import { BEGINNER, GOOD, MASTER, run, type Hand } from "./players";
const out = process.argv[2]!, only = process.argv[3];
export const SEED = 10;
const n1 = (v: number) => Math.round(v * 10) / 10, n2 = (v: number) => Math.round(v * 100) / 100;
export type Snap = [t: number, x: number, y: number, vx: number, vy: number, r: number, hold: number, safe: number, ax: number, ay: number, tap: number, skim: number, close: number, heat: number, near: number, bodies: number[]];
function book() {
  const snaps: Snap[] = [], ev: State["ev"] = []; let seen = 0;
  return { snaps, ev, see(s: State) {
    const b: number[] = []; for (const q of s.bodies) { if (q.m <= 0) continue; if (q.k !== SUN && (Math.hypot(q.x - s.x, q.y - s.y) - q.r) * s.z > 800) continue; b.push(q.id, q.k, q.hue, n1(q.x), n1(q.y), n2(q.r), q.st, q.shot ? 1 : 0, q.rim); }
    snaps.push([n2(s.t), n2(s.x), n2(s.y), n1(s.vx), n1(s.vy), n2(s.r), n2(s.hold), n2(s.safe), n2(s.ax), n2(s.ay), s.tap ? 1 : 0, s.skim, n2(s.close), n2(s.heat), s.near, b]);
    for (; seen < s.ev.length; seen++) ev.push(s.ev[seen]!);
  } };
}
const save = async (name: string, b: ReturnType<typeof book>, extra: object = {}) => { if (!only || only === name) { await Bun.write(`${out}/${name}.json`, JSON.stringify({ name, snaps: b.snaps, ev: b.ev, ...extra })); const l = b.snaps.at(-1)!; console.log(name, b.snaps.length, "ticks, ends", l[0], "size", l[5], b.ev.map((e) => `${e.k}@${e.t.toFixed(1)}`).join(" ").slice(0, 260)); } };
const want = (...n: string[]) => !only || n.includes(only);
/** Of 24 tries by the master at this deal, the one nearest the master's median of 48.5 s with a moon shot in it: 47.8 s. */
const MASTER_TRY = 21;
/** A run carried on from a moment of another. */
const from = (seed: number, hand: Hand, at: number) => { let s0: State | null = null; run(deal(seed), hand, MASTER_TRY, at + 0.1, (s) => { if (!s0 && s.t >= at) s0 = clone(s); }); return s0!; };

if (want("master", "good", "beginner", "map")) {
  // The beginner's hand whose run comes out nearest the beginner's median (size 52 at 75 s): the deal is the same for all three.
  let hand = SEED, off = 1e9; for (let i = 0; i < 12; i++) { const r = run(deal(SEED), BEGINNER, 40 + i, 75).end.r; if (Math.abs(r - 52) < off) { off = Math.abs(r - 52); hand = 40 + i; } }
  const routes: object[] = [];
  for (const [name, h, s] of [["master", MASTER, MASTER_TRY], ["good", GOOD, SEED], ["beginner", BEGINNER, hand]] as const) { const b = book(); const r = run(deal(SEED), h, s, 90, b.see); await save(name, b, { hand: h.name, done: r.done }); routes.push({ name: h.name, done: r.done, path: b.snaps.filter((_, i) => i % 4 === 0).map((q) => [q[0], q[1], q[2], q[5]]), ev: b.ev }); }
  const s = deal(SEED); place(s); if (!only || only === "map") await Bun.write(`${out}/map.json`, JSON.stringify({ routes, bodies: s.bodies.map((b) => [b.k, b.hue, b.orb, b.a0, b.w, b.of, b.r, b.id]) }));
}
// The skim, brave and timid: the same moment of the master's run, the same world, two hands.
if (want("skim-timid")) { const s0 = from(SEED, MASTER, 20); const id = 260;
  for (const [name, gap] of [["skim-timid", 34]] as const) { const b = book(); run(s0, { ...MASTER, gap, moons: false }, MASTER_TRY, s0.t + 9.5, b.see, { id, side: -1 }); await save(name, b, { target: id }); } }
// The controls: another try at the same deal, whose first swing and first moon shot come one after the other.
if (want("controls")) { const b = book(); run(deal(SEED), MASTER, SEED, 11, b.see); await save("controls", b); }
/** A place of its own, for the slingshot: a giant beside the straight way to the next world. */
if (want("sling", "sling-plain")) {
  const r = 26, z = zoomOf(r), u = 1 / z, Y0 = -1500, still = (id: number, k: number, size: number, x: number, y: number, hue = 0): Body => { const X = x * u, Y = Y0 + y * u; return newBody(id, k, r * size, { hue, orb: Math.hypot(X, Y), a0: Math.atan2(Y, X) }); };
  const make = (): State => ({ t: 0, x: 0, y: Y0 + 700 * u, vx: 0, vy: -270 * u, m: r * r, r, z, hold: 0, safe: 0, falls: 0, done: 0, bodies: [newBody(0, SUN, 170), still(1, RED, 2.9, 128, 230, 1), still(2, ROCK, 0.92, -330, -1150, 2), still(3, GAS, 1.8, 420, -720, 1), still(4, ROCK, 0.6, 190, -1290, 1), still(5, RED, 2.2, -560, -420, 0), still(6, ROCK, 0.5, -250, 420, 3)], ev: [], ax: 0, ay: 0, tap: false, skim: -1, close: 0, heat: 0, near: -1, carry: [], nextId: 50, best: r });
  const { steer } = await import("./players"); const { FEEL } = await import("./play");
  for (const name of ["sling", "sling-plain"]) { const s = make(), b = book(), p = { id: 1, side: Number(process.env.SIDE ?? 1), swept: 0, last: -99, since: 0 }; place(s); let gone = name !== "sling", ate = 0;
    while (s.t < 9 && (!ate || s.t < ate + 0.9)) { const T = s.bodies.find((q) => q.id === 2)!, G = s.bodies.find((q) => q.id === 1)!; let m;
      if (gone) { m = steer(s, { ...p, id: 2 }, 7, null, true, FEEL); if (name !== "sling") { const past = (s.y - G.y) * z > -40, d = (Math.hypot(G.x - s.x, G.y - s.y) - G.r - s.r) * z; if (past) { const a = Math.atan2(s.y - G.y - 900 * u, -(150 + (d < 175 ? 330 : 0)) * u); m = { ax: Math.cos(a), ay: Math.sin(a) }; } } }
      else { m = steer(s, p, 9, T, false, FEEL); if (m.over) gone = true; }
      step(s, m); b.see(s); if (!ate && s.ev.some((e) => e.k === "eat" && e.id === 2)) ate = s.t; }
    await save(name, b, { ate }); }
}
void HZ;
