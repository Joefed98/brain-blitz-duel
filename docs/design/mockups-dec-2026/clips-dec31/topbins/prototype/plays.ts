/**
 * The deals. Each kind of play is a shape, not a script: the side, the starting spots, the runs and their timing, how deep the back
 * line sits, whether it steps up, and who is marked are all dealt from the seed. The men then answer what the player does.
 */
import type { Spec, Stage } from "./sim";
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const KINDS = ["through", "cross", "onetwo", "freekick", "cutback"] as const;
/** `lane`: a through ball with their holding man standing in the way of the straight pass. `corner`: a free kick out wide, worked. */
export type Kind = (typeof KINDS)[number] | "lane";

export function dealPlay(kind: Kind, seed: number): Spec {
  if (kind === "lane") return lane(seed);
  const q = rng(seed * 7919 + KINDS.indexOf(kind) * 101 + 13), s = q() < 0.5 ? -1 : 1;
  for (let i = 0; i < 3; i++) q();
  const j = (a: number): number => (q() * 2 - 1) * a, P = (x: number, z: number, e = 1.2): [number, number] => [s * x + j(e), z + j(e)];
  const line = 17.2 + j(1.8), step = q() < 0.35 ? 1.6 : q() < 0.5 ? -1.2 : 0;
  const run = (on: Stage["on"], n: number, wait: number, to: [number, number][], top: number, hold = false): Stage => ({ on, n, wait, to, top, hold });
  const ours = (num: string, look: number, at: [number, number], runs: Stage[] = [], top?: number) => ({ team: 0 as const, num, look, x: at[0], z: at[1], runs, ...(top ? { top } : {}) });
  const them = (num: string, look: number, at: [number, number], mark?: string, press = false) => ({ team: 1 as const, num, look, x: at[0], z: at[1], ...(mark ? { mark } : {}), press });
  const keep = { team: 2 as const, num: "1", look: 5, x: 0, z: 2 };
  const base = { line, step, name: `${kind} ${seed}` };
  if (kind === "through") {
    const a = P(3, 28.5), wait = 0.62 + q() * 0.35, deep = q() < 0.7, n = deep ? 2 : 1;
    return { ...base, kind, ball: deep ? "4" : "8", plan: [...(deep ? [["8"]] : []), ["10"], ["9", "7"], ["shot"]], men: [
      ...(deep ? [ours("4", 0, P(3, 44.5))] : []), ours("8", 2, P(-5, 38)), ours("10", 4, a, [run(deep ? "kick" : "start", n - 1, 0.1, [[a[0] - s * 1.2, a[1] + 1.8]], 3.4)]),
      ours("9", 0, P(6, line + 1.6, 0.8), [run("start", 0, 0.2, [[s * (3.6 + j(0.8)), line + 0.8]], 2.6, true), run("kick", n, wait, [[s * (1.4 + j(0.7)), line - 2.2], [s * (-1.2 + j(2)), 8.5]], 7.7)]),
      ours("7", 1, P(13.5, 25), [run("kick", n, 0.35 + q() * 0.4, [[s * 12, line], [s * 9, 9]], 7.1)]), ours("11", 3, P(-14, 27), [run("start", 0, 0.6, [[-s * 11, 18]], 4.6)]),
      them("5", 1, P(2.8, line, 0.5), "9"), them("6", 2, P(-3.4, line, 0.7)), them("2", 0, P(10.6, line + 1), "7"), them("3", 3, P(-10, line + 1.2), "11"), them("14", 1, P(1.2, 24.6), "10", true), keep] };
  }
  if (kind === "cross" || kind === "cutback") {
    const four = q() < 0.65 && kind === "cross", cut = kind === "cutback";
    return { ...base, kind, ball: "6", plan: cut ? [["7"], ["10", "9"], ["shot"]] : four ? [["10"], ["7"], ["11", "9"], ["shot"]] : [["7"], ["11", "9"], ["shot"]], men: [
      ours("6", 2, P(four ? -4 : 2, 36)), ours("10", 4, P(0, 27.5), cut ? [run("kick", 1, 0.5, [[s * (1.5 + j(1.5)), 20], [s * (0.5 + j(1.5)), 13.5]], 6.2)] : [run("kick", four ? 2 : 1, 0.8, [[-s * 2, 16]], 4.6)]),
      ours("7", 1, P(16.5, 28.5), [run(four ? "kick" : "start", four ? 1 : 0, four ? 0.1 : 0.45, [[s * 18, 21], [s * (cut ? 14.5 : 16.5), 7]], 7.8)]),
      ours("9", 0, P(3, line + 1.4, 0.8), [run("start", 0, 0.3, [[s * 1.5, line + 0.8]], 2.4, true), run("kick", four ? 2 : 1, 0.75 + q() * 0.3, [[s * (1 + j(1)), 11], [s * (3 + j(0.6)), 5]], 7.2)]),
      ours("11", 3, P(-9, line + 3), [run("start", 0, 0.4, [[-s * 7.5, line + 0.8]], 2.6, true), run("kick", four ? 2 : 1, 0.7 + q() * 0.35, [[-s * (5.5 + j(1)), 12], [-s * (2.4 + j(0.9)), 6.2]], 7.4)]),
      them("5", 1, P(1.6, line, 0.5), "9"), them("6", 2, P(-3.2, line, 0.7)), them("2", 0, P(cut ? 9 : 8, line + 0.6)), them("3", 3, P(-8.4, line - 0.4), "11"), them("14", 1, P(0.4, 23.4), "10", true), keep] };
  }
  if (kind === "onetwo") {
    const w = q() < 0.5 ? -1 : 1; // which side of him the run goes
    const short = q() < 0.4;
    return { ...base, kind, ball: short ? "10" : "4", plan: [...(short ? [] : [["10"]]), ["9"], ["10", "7"], ["shot"]], men: [
      ours("4", 0, P(4, 39)), ours("10", 4, P(-1, 30.5, 0.7), [run("kick", short ? 1 : 2, 0.02, [[s * (-1 + w * 3.2), 24.5], [s * (-0.6 + w * 2), 11]], 7.8)]),
      ours("9", 1, P(3.2 * -w, line + 2.4, 0.6), [run("start", 0, 0.2, [[s * 3 * -w, line + 2.6]], 2.4), run(short ? "start" : "kick", short ? 0 : 1, short ? 0.35 : 0.5, [[s * 2.6 * -w, line + 5]], 3.6)]),
      ours("7", 2, P(12, 26), [run("start", 0, 0.8, [[s * 11, line + 1.5]], 4, true), run("kick", short ? 2 : 3, 0, [[s * 8, 8]], 7.2)]), ours("11", 3, P(-13, 26), [run("start", 0, 0.7, [[-s * 11, line + 1.5]], 4, true)]),
      them("14", 1, P(-0.8, 25, 0.5), undefined, true), them("5", 2, P(3 * -w, line + 0.4, 0.4), "9"), them("6", 0, P(-4 * -w, line, 0.6)), them("2", 3, P(10.4, line), "7"), them("3", 1, P(-10.6, line), "11"), keep] };
  }
  const x = s * (5 + q() * 4.5), z = 21 + q() * 3.5, d = Math.hypot(x, z), wx = x - (x / d) * 9.15, wz = z - (z / d) * 9.15, off = Math.sign(x) * 0.95;
  const wall = [0, 1, 2, 3].map((i) => ({ team: 1 as const, num: ["4", "5", "8", "9"][i]!, look: i, x: wx + off + (i - 1.5) * 0.56, z: wz, wall: true }));
  return { ...base, kind, ball: "10", free: true, line: 12, step: 0, plan: [["shot"]], men: [
    { ...ours("10", 4, [x - 0.85, z + 1.15]) }, ours("8", 2, [x - s * 4.6, z + 1.4], []), ours("9", 0, [-s * 5.5, 12.4], [run("kick", 1, 0.1, [[-s * 4, 6]], 6.5)]), ours("11", 3, [-s * 9.5, 13], [run("kick", 1, 0.1, [[-s * 7, 7]], 6.5)]),
    ...wall, them("6", 2, [-s * 5, 11.4], "9"), them("3", 0, [-s * 8.6, 11.8], "11"), keep] };
}
function lane(seed: number): Spec {
  const q = rng(seed * 6007 + 3), s = q() < 0.5 ? -1 : 1, j = (a: number): number => (q() * 2 - 1) * a, line = 19 + j(1), n = j(1.2);
  const runTo: [number, number][] = [[s * 1.6 + n, line - 3], [s * 1 + n, 8]];
  return { kind: "through", name: `lane ${seed}`, line, step: 0, ball: "10", plan: [["9"], ["shot"]], men: [
    { team: 0, num: "8", look: 2, x: s * 7 + j(1), z: 36 }, { team: 0, num: "10", look: 4, x: s * 0.4 + n, z: 32.5, runs: [] },
    { team: 0, num: "9", look: 0, x: s * 3.2 + n, z: line + 1.2, runs: [{ on: "start", n: 0, wait: 0.55, to: runTo, top: 7.7 }] },
    { team: 0, num: "7", look: 1, x: -s * 12, z: 26, runs: [{ on: "kick", n: 1, wait: 0.4, to: [[-s * 11, 17]], top: 5 }] },
    { team: 1, num: "14", look: 1, x: s * 0.9 + n, z: 25.4, mark: "9", screen: true }, { team: 1, num: "5", look: 2, x: s * 5.2 + n, z: line, mark: "9" }, { team: 1, num: "6", look: 0, x: -s * 4.6, z: line },
    { team: 1, num: "2", look: 3, x: -s * 11.4, z: line + 0.6, mark: "7" }, { team: 2, num: "1", look: 5, x: 0, z: 2 }] };
}
