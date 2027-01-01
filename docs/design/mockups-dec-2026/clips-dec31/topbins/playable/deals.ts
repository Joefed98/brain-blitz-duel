/**
 * The deals. A kind of play is a starting picture, not a script: who has the ball, where the men stand, what each of ours likes to do,
 * how deep they defend. Everything after that is the men answering the player and each other. Easy has fewer of them and starts closer.
 */
import type { Job, Spec, SpecMan } from "./rules";
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const KINDS = ["through", "onetwo", "cross", "freekick"] as const;
export type Kind = (typeof KINDS)[number];

export function dealPlay(kind: Kind, seed: number, level: string): Spec {
  const q = rng(seed * 7919 + KINDS.indexOf(kind) * 101 + { easy: 1, normal: 2, hard: 3 }[level]! * 1009), s = q() < 0.5 ? -1 : 1; for (let i = 0; i < 3; i++) q();
  const j = (a: number): number => (q() * 2 - 1) * a, easy = level === "easy", hard = level === "hard";
  const us = (num: string, look: number, x: number, z: number, job: Job, wait = 0.3 + q() * 0.5, e = 1.2): SpecMan => ({ team: 0, num, look, x: s * x + j(e), z: z + j(e), job, wait });
  const keep: SpecMan = { team: 2, num: "1", look: 5, x: 0, z: 2 };
  if (kind === "freekick") {
    const x = s * (4.5 + q() * 5), z = 20.5 + q() * 4, d = Math.hypot(x, z), wx = x - (x / d) * 9.15, wz = z - (z / d) * 9.15, off = Math.sign(x) * 0.95, n = easy ? 3 : 4;
    return { kind, seed, ball: "10", free: true, deep: 11, line: 11.5, par: 1, plan: [["shot"]], men: [
      { team: 0, num: "10", look: 4, x: x - 0.85, z: z + 1.15, job: "still" }, { team: 0, num: "8", look: 2, x: x - s * 4.6, z: z + 1.4, job: "still" }, { team: 0, num: "9", look: 0, x: -s * 5.5, z: 12.6, job: "near" }, { team: 0, num: "11", look: 3, x: -s * 9.5, z: 13, job: "far" },
      ...Array.from({ length: n }, (_, i): SpecMan => ({ team: 1, num: ["4", "5", "8", "9"][i]!, look: i, x: wx + off + (i - (n - 1) / 2) * 0.56, z: wz, wall: true })), { team: 1, num: "6", look: 2, x: -s * 5, z: 11.4, slot: -4 }, { team: 1, num: "3", look: 0, x: -s * 8.6, z: 11.8, slot: 4 }, keep] };
  }
  const line = (easy ? 16 : 18) + j(1.6), deep = (easy ? 12.5 : 11.5) + j(1.5), gap = j(1.3);
  // Their back line, and the men in front of it.
  const slots = easy ? [-6.4, 0, 6.4] : [-9.6, -3.2, 3.2, 9.6], looks = [0, 1, 2, 3], nums = easy ? ["2", "5", "3"] : ["2", "5", "6", "3"];
  const backs = slots.map((u, i): SpecMan => ({ team: 1, num: nums[i]!, look: looks[i]!, x: u * 0.86 + gap + j(0.6), z: line + (Math.abs(u) > 5 ? 0.7 : 0) + j(0.4), slot: u }));
  const mid = (num: string, look: number, x: number, z: number, slot = 0): SpecMan => ({ team: 1, num, look, x: s * x + j(0.8), z: z + j(0.8), slot, mid: true });
  const base = { kind, seed, line, deep };
  if (kind === "through") {
    const far = !easy && q() < 0.6;
    return { ...base, ball: far ? "8" : "10", par: far ? 3 : 2, plan: [...(far ? [["10"]] : []), ["9", "7"], ["shot"]], men: [
      ...(far ? [us("8", 2, -4, line + 19, "support")] : []), us("10", 4, far ? 2 : 0, line + 12, "pocket"), us("9", 0, 4, line + 2.4, "behind"), us("7", 1, 14, line + 5, "wing"), us("11", 3, -14, line + 5, "wing", 0.9 + q() * 0.6),
      ...backs, mid("14", 1, 1, line + (far ? 8 : 7)), ...(hard ? [mid("8", 0, -4, line + 6, -3)] : []), keep] };
  }
  if (kind === "onetwo") {
    return { ...base, ball: "10", par: 3, plan: [["9"], ["10", "7", "11"], ["shot"]], men: [
      us("10", 4, j(2), line + 11.5, "pocket"), us("9", 1, 2.5 + j(1.5), line + 4.4, "pocket"), us("7", 2, 12.5, line + 3, "wing", 0.7 + q() * 0.6), us("11", 3, -12.5, line + 3, "wing", 1 + q() * 0.6), ...(easy ? [] : [us("8", 0, -7, line + 15, "support")]),
      ...backs, mid("14", 1, j(1), line + 7.4), ...(hard ? [mid("8", 0, 5, line + 5.5, 4)] : []), keep] };
  }
  const four = !easy && q() < 0.5;
  return { ...base, ball: four ? "6" : "10", par: four ? 4 : 3, plan: [...(four ? [["10"]] : []), ["7"], ["far", "near", "edge"], ["shot"]], men: [
    ...(four ? [us("6", 2, -5, line + 16, "support")] : []), us("10", 4, four ? 1 : 3, line + 10.5, four ? "pocket" : "edge"), us("7", 1, 15, line + (hard ? 4 : 5.5), "wing", hard ? 0.15 : 0.6), us("9", 0, 2, line + 2, "near"), us("11", 3, -6, line + 2.4, "far"), ...(four ? [] : [us("8", 2, -5, line + 12, "edge")]),
    ...backs.map((m) => m.slot! * s > 5 ? { ...m, x: m.x - s * (hard ? 0.6 : 3.6) } : m), mid("14", 1, -1, line + 6.5), ...(hard ? [mid("8", 0, 6, line + 7, 4)] : []), keep] };
}
