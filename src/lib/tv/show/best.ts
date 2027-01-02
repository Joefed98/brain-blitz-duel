/**
 * The best moment (docs/live/tv-show.md; signed 25 Dec 2026): a few seconds of the round winner's run at half speed, where the
 * round board would stand (which rounds: model.ts bestRound). Pure.
 */
import { VERTIGO_REV_ROLL } from "@/lib/arcade/vertigo";
import type { PuzzleData } from "@/lib/duel/types";
import { momentRows, pickMoments, type Moment } from "@/lib/replay/moments";

/** A stretch of a run, in its ticks, at `speed`. */
export interface Clip {
  moment: number;
  start: number;
  end: number;
  speed: number;
}
export const tickOf = (clip: Clip, ms: number): number => Math.min(clip.end, clip.start + (Math.max(0, ms) * 60 * clip.speed) / 1000);

/** A moment less than this is not worth the whole television. */
const WORTH = 30;
/** Two seconds of the game in four of the room's, the moment in the middle of them. */
const TICKS = 120;
const LEAD = 60;
/** The frame has come in, then it runs. */
export const BEST_IN_MS = 420;

export const clipFor = (tick: number, endTick: number, ticks: number, lead: number, speed: number): Clip => {
  const start = Math.max(0, Math.min(endTick - ticks, tick - lead));
  return { moment: tick, start, end: Math.min(endTick, start + ticks), speed };
};
export function bestClip(moments: readonly Moment[], endTick: number, deal: PuzzleData): { clip: Clip; name: string } | null {
  // Never the finish itself: it is the same in every run, and there is no after.
  const [m] = pickMoments(moments.filter((x) => x.category !== "finish" && momentName(x, deal) !== null && x.tick >= LEAD && x.tick + TICKS - LEAD <= endTick), 1);
  return m && m.weight >= WORTH ? { clip: clipFor(m.tick, endTick, TICKS, LEAD, 0.5), name: momentName(m, deal)! } : null;
}
/** When its figure lands, ms from the beat's start. */
export const bestLands = (clip: Clip): number => BEST_IN_MS + ((clip.moment - clip.start) * 1000) / (60 * clip.speed);

/**
 * What happened, in the table's own plain words, or in what the game itself said where the table's cover two things, or a count.
 * Null where neither says which it was: that moment is left alone.
 */
export function momentName(m: Moment, deal: PuzzleData): string | null {
  // Which of its two it is, is the round's own rules (vertigo.renderer.ts).
  if (m.game === "vertigo" && m.id === "boost-fired") return Number((deal as { vertigoRev?: number }).vertigoRev ?? 0) >= VERTIGO_REV_ROLL ? "A kerb shot" : "A boost fired";
  const plain = (momentRows(m.game).find((r) => r.id === m.id)?.name ?? "").replace(/\s*\(\w+Rev \d+\)/, "").replace(/'/g, "’");
  if (plain && !/[(:]| or /.test(plain)) return plain;
  const said = m.caption.replace(/!/g, "").trim();
  return said !== plain && !/[(:]| or /.test(said) && /[a-z]{4}/i.test(said) ? said.charAt(0).toUpperCase() + said.slice(1).toLowerCase() : null;
}
/** How far into the run it was. */
export const runTime = (tick: number): string => (tick / 60).toFixed(1);
