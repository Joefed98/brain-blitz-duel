/**
 * Hover hoverRev 17's proof runs (scripts/fixtures/hoverSkim-proof.json.gz, written by hoverSkim-deal.ts): for every dealt course the
 * engines held in the best run its time is scored against, as [tick, engines] changes. A tool for the checks and recorders.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { Level } from "../src/lib/levels/levels";
import { HK_PLAYERS, hkFly, hkPlay, hkServer } from "./hoverSkim-players";

export interface HkProof {
  seed: number;
  best: number;
  acts: [number, number][];
}
let kept: Record<Level, HkProof[]> | null = null;
export const hoverSkimProofs = (): Record<Level, HkProof[]> =>
  (kept ??= JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/hoverSkim-proof.json.gz", import.meta.url))).toString()) as Record<Level, HkProof[]>);

/** A dealt course's proof run, as the phone would send it, through the server's own replay. */
export function hoverSkimProofRun(level: Level, p: HkProof) {
  const f = hkPlay(p.seed, level, p.best, p.acts);
  return { ...hkServer(p.seed, level, p.best, f), events: f.events };
}
/** The best run on any course: its proof when it is a dealt one, else the proof player's flight. */
export function hoverSkimBestRun(seed: number, level: Level, best: number) {
  const p = hoverSkimProofs()[level].find((q) => q.seed === seed && q.best === best);
  if (p) return hoverSkimProofRun(level, p);
  const f = hkFly(seed, level, HK_PLAYERS["proof"]!, 1, best);
  return { ...hkServer(seed, level, best, f), events: f.events };
}
