/**
 * Tempo beatRev 16's numbers (docs/gameplay/games/beat.md; docs/arcade-standard/beat.md "beatRev 16"), in one place for
 * Joe's tuning. Plain data: no sim import, so the Games page and the deal can read it. Every one marked Trial may move
 * (with a new stamp once rounds have been dealt); the points are agreed.
 */
import type { Level } from "@/lib/levels/levels";

/**
 * The tracks, in the order a seed counts them (beatSongs.data.ts holds their charts; beat16-check keeps the two alike):
 * here so the intro's preload and the practice page's row need no chart.
 */
export const SONG_LIST = [
  { key: "pixelrush", name: "Pixel Rush", sound: "music_beat_pixelrush" },
  { key: "neonhighway", name: "Neon Highway", sound: "music_beat_neonhighway" },
] as const;
export type SongKey = (typeof SONG_LIST)[number]["key"];
export const SONG_KEYS = SONG_LIST.map((s) => s.key);

/** The track a seed names. beatRev 16 has these two for good: more tracks come with a new stamp. */
export function songTrackIndex(seed: number): number {
  return (seed >>> 0) % SONG_LIST.length;
}

/** Agreed: the shared bars, and what each of the five choices pays at the most. */
export const SONG_SHARED = 150;
export const SONG_STANDARD = 6;
export const SONG_ADVANCED = 10;
/** Agreed: a note's worth, per cent: Perfect, Good, OK, Miss. */
export const SONG_WORTH = { perfect: 100, good: 75, ok: 25, miss: 0 } as const;
/** Trial: a choice let go by plays Standard, with this many missed notes added to that branch. */
export const SONG_CHOICE_MISS = 1;

export interface SongLevel {
  /** Lanes to the Instrumental, and from it (the charts are made for these: scripts/tempo-tracks/charts.ts). */
  lanes: number;
  later: number;
  /** Trial: the hit windows, ticks either side of the line, and the notes' fall, ticks. */
  perfect: number;
  good: number;
  ok: number;
  fall: number;
}
export const SONG_LEVELS: Record<Level, SongLevel> = {
  easy: { lanes: 3, later: 3, perfect: 5, good: 10, ok: 16, fall: 110 },
  normal: { lanes: 4, later: 5, perfect: 4, good: 8, ok: 13, fall: 90 },
  hard: { lanes: 5, later: 5, perfect: 3, good: 6, ok: 11, fall: 75 },
  expert: { lanes: 6, later: 6, perfect: 3, good: 6, ok: 11, fall: 60 },
};

/**
 * beatRev 17 (2 Jan 2027, the difficulty pass): tighter windows at every level, and a Good and an OK are worth less, so a
 * player's timing tells. Its charts (beatSongs17.data.ts) open plainer and end busier.
 */
export const SONG17_LEVELS: Record<Level, SongLevel> = {
  easy: { lanes: 3, later: 3, perfect: 3, good: 8, ok: 13, fall: 110 },
  normal: { lanes: 4, later: 5, perfect: 2, good: 6, ok: 10, fall: 90 },
  hard: { lanes: 5, later: 5, perfect: 2, good: 5, ok: 8, fall: 75 },
  expert: { lanes: 6, later: 6, perfect: 2, good: 3, ok: 5, fall: 60 },
};
export const SONG17_WORTH = { perfect: 100, good: 50, ok: 10, miss: 0 } as const;

/** Trial: a choice's two cards show this long before it opens (ticks). */
export const SONG_CARDS_BEFORE = 100;

/** Trial: Fever starts by itself when the meter fills (Perfects and Goods fill it, a miss empties it), for these ticks. No points. */
export const SONG_FEVER = { full: 60, perfect: 3, good: 1, ticks: 480 } as const;

/** Trial: competitive rounds all play the day's track; the next day plays the next. */
export const SONG_ROTATION_DAYS = 1;
/** The track competitive rounds play at a time: the same one for everybody that day. */
export function songRotation(nowMs: number): number {
  return Math.floor(nowMs / (SONG_ROTATION_DAYS * 86_400_000)) % SONG_LIST.length;
}

/** The sound a Tempo round will play, to fetch ahead: its own track once its puzzle is known, else the day's (an older round's is the bed). */
export function songSoundFor(puzzle: { type: string; seed?: number; beatRev?: number } | null | undefined, nowMs: number): "music_beat" | (typeof SONG_LIST)[number]["sound"] {
  if (puzzle?.type === "beat" && (puzzle.beatRev ?? 0) < 16) return "music_beat";
  return SONG_LIST[puzzle?.type === "beat" ? songTrackIndex(puzzle.seed ?? 0) : songRotation(nowMs)]!.sound;
}

/** Trial: the lead's level in the mix: playing well, after a miss, and in Fever; and how far it moves a frame. */
export const SONG_LEAD = { play: 1, miss: 0.25, fever: 1.25, back: 0.08, drop: 0.25 } as const;
