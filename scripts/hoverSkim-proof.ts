/**
 * Hover's proof runs on hoverRev 17 (scripts/fixtures/hoverSkim-proof.json.gz, written by hoverSkim-deal.ts) and hoverRev 18
 * (hover-levels-proof.json.gz, hover-levels-deal.ts): for every dealt course the engines held in the best run its time is scored
 * against, as [tick, engines] changes. A tool for the checks and recorders.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { HOVER_REV_LEVELS, HOVER_REV_SKIM } from "../src/lib/arcade/hoverSkim";
import type { Level } from "../src/lib/levels/levels";
import { HK_PLAYERS, hkFly, hkPlay, hkServer } from "./hoverSkim-players";

export interface HkProof {
  seed: number;
  best: number;
  acts: [number, number][];
}
const kept = new Map<number, Record<Level, HkProof[]>>();
export function hoverSkimProofs(rev: number = HOVER_REV_SKIM): Record<Level, HkProof[]> {
  let all = kept.get(rev);
  if (!all) {
    const file = rev >= HOVER_REV_LEVELS ? "hover-levels-proof" : "hoverSkim-proof";
    kept.set(rev, (all = JSON.parse(gunzipSync(readFileSync(new URL(`./fixtures/${file}.json.gz`, import.meta.url))).toString()) as Record<Level, HkProof[]>));
  }
  return all;
}

/** A dealt course's proof run, as the phone would send it, through the server's own replay. */
export function hoverSkimProofRun(level: Level, p: HkProof, rev: number = HOVER_REV_SKIM) {
  const f = hkPlay(p.seed, level, p.best, p.acts, rev);
  return { ...hkServer(p.seed, level, p.best, f, rev), events: f.events };
}
/** The best run on any course: its proof when it is a dealt one, else the proof player's flight. */
export function hoverSkimBestRun(seed: number, level: Level, best: number, rev: number = HOVER_REV_SKIM) {
  const p = hoverSkimProofs(rev)[level].find((q) => q.seed === seed && q.best === best);
  if (p) return hoverSkimProofRun(level, p, rev);
  const f = hkFly(seed, level, HK_PLAYERS["proof"]!, 1, best, { rev });
  return { ...hkServer(seed, level, best, f, rev), events: f.events };
}
