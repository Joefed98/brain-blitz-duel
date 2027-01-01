/** A round: six plays, all four kinds in it, each dealt from the round's seed and already proved to have a goal in it (proved.json). */
import { dealPlay, rng, type Kind } from "./deals"; import type { Spec, World } from "./rules"; import proved from "./proved.json";
export interface Mark { over: string; pts: number; corner: boolean; first: boolean; touches: number; words: string; beaten: number }
export const bank = proved as unknown as Record<string, Record<Kind, number[]>>;
export function roundOf(level: string, seed: number, only: Kind | "all" = "all"): Spec[] {
  const q = rng(seed * 2654435 + 11), pick = <T>(a: readonly T[]): T => a[Math.floor(q() * a.length)]!; q(); q();
  // Two through balls or one-twos more than the rest, and one free kick for a breather, never first.
  const extra: Kind[] = [pick(["through", "onetwo"] as const), pick(["through", "onetwo", "cross"] as const)], kinds: Kind[] = only === "all" ? ["through", "onetwo", "cross", ...extra, "freekick"] : Array<Kind>(6).fill(only);
  if (only === "all") { for (let i = 5; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!]; } const f = kinds.indexOf("freekick"); if (f < 2) { const j = 2 + Math.floor(q() * 4); [kinds[f], kinds[j]] = [kinds[j]!, kinds[f]!]; } }
  const used = new Set<string>();
  return kinds.map((k) => { const l = bank[level]![k]; let s = pick(l); for (let i = 0; i < 20 && used.has(k + s); i++) s = pick(l); used.add(k + s); return dealPlay(k, s, level); });
}
/** 25 a goal; 5 for a top corner (the first four), 5 for a first-time finish (the first three), 3 for no more touches than it needs (the first five). */
export function score(w: World, before: readonly Mark[], spec: Spec): Mark {
  const goal = w.over === "goal", corner = goal && !!w.shot?.corner, first = goal && w.first && !spec.free, neat = goal && w.touch <= spec.par, had = (f: (m: Mark) => boolean): number => before.filter((m) => m.pts > 0 && f(m)).length;
  const a = corner && had((m) => m.corner) < 4 ? 5 : 0, b = first && had((m) => m.first) < 3 ? 5 : 0, c = neat && had((m) => m.words.includes("neat")) < 5 ? 3 : 0;
  return { over: w.over, pts: goal ? 25 + a + b + c : 0, corner, first, touches: w.touch, beaten: w.beaten, words: goal ? ["Goal", a ? "top corner" : "", b ? "first time" : "", c ? "neat" : ""].filter(Boolean).join(", ") : "" };
}
