/** What each clip deals and who plays it. A comparison is always the same deal: only the thing being compared is different. */
import type { Film } from "./films"; import type { Kick } from "./ball"; import type { Run, Tell } from "./play"; import { BEGINNER, MASTER, playOut } from "./play"; import { LEVELS } from "./sim"; import { film, run } from "./clips"; import { dealPlay } from "./plays";
const solo = { lamps: [2, 1], score: 58, left: 58 };
/** The touch that is the last pass of a deal. */
const lastPass = (seed: number): number => dealPlay("through", seed).plan.length - 2;
const weight = (n: string, seed: number, power?: number): Film => { const t: (Tell | undefined)[] = []; if (power !== undefined) t[lastPass(seed)] = { alter: (k) => ({ ...k, power }) }; return film(n, [run("through", seed, { tells: t, tail: { "cut out": 1.6, keeper: 1.6 } })], solo); };
const curl = (n: string, seed: number, straight: boolean): Film => {
  const only = (k: Kick) => Math.abs(k.bow) > 0.5, c = run("lane", seed, { tells: [{ only }] });
  return film(n, [straight ? run("lane", seed, { tells: [{ exact: { ...c.strokes[0]!.kick, bow: 0 } }], tail: { "cut out": 2 } }) : c], solo);
};
/** The same play, with one touch too many before the finish. */
const late = (kind: "through" | "cross" | "onetwo", seed: number): Run => { const t: Tell[] = []; t[run(kind, seed).touches - 1] = { early: false, think: 0.8 }; return run(kind, seed, { tells: t, tail: { tackled: 1.8 } }); };
const slow = (n: string, kind: "through" | "cross", seed: number, isLate: boolean): Film => { const r = run(kind, seed); return film(n, [isLate ? late(kind, seed) : r], solo); };
const ways = (n: string, kind: "through" | "cross" | "onetwo", seed: number): Film[] => (["A", "B"] as const).map((way) => film(`${n}-${way.toLowerCase()}`, [run(kind, seed, { way, pxWay: "A" })], solo));

/** A free kick lifted to a man. The shooting camera never holds the usual runners, so one of ours stands in beside the wall, where he can be seen. */
export const worked = (seed: number): Run => {
  const d = dealPlay("freekick", seed), b = d.men.find((m) => m.num === "10")!, s = Math.sign(b.x), wall = d.men.filter((m) => m.wall), wx = wall.reduce((n, m) => n + m.x, 0) / wall.length, wz = wall[0]!.z;
  const men = d.men.map((m) => m.num === "9" && m.team === 0 ? { ...m, x: wx - s * 1.9, z: wz + 0.3, runs: [{ ...m.runs![0]!, to: [[(b.x * 6) / b.z - s * 0.9, 6]] as [number, number][] }] } : m.num === "6" && m.team === 1 ? { ...m, x: wx - s * 2.9, z: wz - 1.2 } : m);
  return playOut({ spec: { ...d, men, plan: [["9"], ["shot"]] }, level: LEVELS.normal!, player: MASTER, seed, tells: [{ lob: true }] }); };

export const all: Record<string, () => Film[]> = {
  through: () => [film("play-through", [run("through", 12)], solo)],
  cross: () => [film("play-cross", [run("cross", 14)], solo)],
  onetwo: () => [film("play-onetwo", [run("onetwo", 9)], solo)],
  freekick: () => [film("play-freekick", [run("freekick", 3)], solo)],
  worked: () => [film("play-freekick-worked", [worked(12)], solo)],
  weight: () => [weight("weight-soft", 11, 0.12), weight("weight-right", 11), weight("weight-hard", 11, 1)],
  curl: () => [curl("curl-straight", 24, true), curl("curl-round", 24, false)],
  first: () => [slow("first-time", "through", 8, false), slow("first-slow", "through", 8, true)],
  camera: () => [...ways("camera-through", "through", 12), ...ways("camera-cross", "cross", 14)],
  breakdown: () => [film("breakdown", [run("through", 8, { player: BEGINNER, seed: 4 }), late("onetwo", 5), run("cross", 15, { player: BEGINNER, seed: 6 }), run("freekick", 3)], { lamps: [], score: 0, left: 75, secs: 19.5 })],
  vary: () => [2, 8, 12, 15].map((s, i) => film(`vary-${i + 1}`, [run("through", s)], solo)),
  controls: () => { const only = (k: Kick) => Math.abs(k.bow) > 0.5, tail = { goal: 1 };
    return [film("controls", [run("lane", 24, { tells: [{ only }], tail }), run("cross", 14, { tail }), run("freekick", 3, { tail })], { ...solo, phone: true })]; },
  master: () => [film("round-master", [run("through", 12), run("freekick", 3), run("onetwo", 8), run("cross", 13), run("through", 9)], { secs: 25 })],
  beginner: () => [film("round-beginner", [run("through", 12, { player: BEGINNER, seed: 8 }), run("freekick", 3, { player: BEGINNER, seed: 4 }), run("onetwo", 8, { player: BEGINNER, seed: 3 }), run("cross", 13, { player: BEGINNER, seed: 1 })], { secs: 25 })],
};
