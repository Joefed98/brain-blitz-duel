/**
 * The crowd beds (Lane D, stage 11, 29 Nov 2026; docs/sound-cues/crowd.md): a low crowd ambience under a room, and a busier
 * layer for the big moments. Placeholders (scripts/sound-lane-d/make-crowd.ts (deleted 5 Dec 2026, when Joe's picks replaced its files)); Joe's real ones go into the same slots
 * (docs/sound-cues/joe-sound-list.md).
 *
 *   crowd.murmur  a low murmur loop, under the whole room (lobby to podium)
 *   crowd.big     a busier, brighter loop played on top of the murmur: a rated match, the final round, the finish
 *   crowd.swell   a one-shot cheer as the final round is announced and as the podium's fanfare lands
 *
 * The rules:
 *  - Low in the mix: the murmur sits at CROWD_LEVELS.murmur, the big layer at CROWD_LEVELS.big, and both drop to
 *    LIVE_FACTOR of that during a live puzzle phase, so a game's own music and sounds always lead.
 *  - The existing ambience rule (gameSounds `ambienceCue`): the bed is on the effects channel (its volume and mute) and is
 *    held off while the music is muted or at zero, so either setting silences it.
 *  - It never reacts to scores or to who is ahead: the levels follow the room's phase and format only (no information
 *    leaks in a rated match, where the opponent's score is hidden).
 *  - The final round (setCrowdFinal, docs/sound-cues/final-round.md): both beds a little louder, the big layer on for the
 *    whole round and only dropped to 75 % (not half) during a live puzzle.
 *  - Faded in and out (CROWD_FADE_MS); a bed whose file isn't decoded yet starts when it is.
 * The room route mounts it with `useCrowdBed` (src/lib/sound/useCrowdBed.ts).
 */
import { ensureLoop, isMuted, isMusicMuted, loopPlaying, musicVolume, playCueSlot, setLoopLevel, stopLoop } from "../sound";
import type { SoundId } from "../fx/manifest";

export interface CrowdState {
  /** The room is under way (started or finished) and this screen is the room's. */
  on: boolean;
  /** A big moment: a rated match, the final round, the finish. Layers `crowd.big` over the murmur. */
  big: boolean;
  /** A live puzzle phase: both beds drop so the game leads. */
  live: boolean;
  /** The final round of a room or the Daily (set by `setCrowdFinal`, never by the room route): a bigger crowd for the whole round. */
  final?: boolean;
}

export const CROWD_OFF: CrowdState = { on: false, big: false, live: false };
export const CROWD_MURMUR = "crowd.murmur";
export const CROWD_BIG = "crowd.big";
export const CROWD_SWELL = "crowd.swell";
/** Each bed's level (0–1) before the live-round drop, on top of its file. Placeholder levels: Joe tunes them with his files. */
export const CROWD_LEVELS = { murmur: 0.35, big: 0.3 } as const;
/** The final round's levels (docs/sound-cues/final-round.md): both beds up, the big layer on for the whole round. */
export const CROWD_FINAL_LEVELS = { murmur: 0.4, big: 0.5 } as const;
/** The share of that level kept during a live puzzle phase. */
export const LIVE_FACTOR = 0.5;
/** The same in the final round: a live puzzle keeps most of the crowd, so the round stays big the whole way. */
export const FINAL_LIVE_FACTOR = 0.75;
export const CROWD_FADE_MS = 1200;
/** How long a level change (a final round, a live phase) takes. */
export const CROWD_RAMP_MS = 900;

/** What the bed drives: the real sound engine, or a stand-in in checks. */
export interface CrowdDriver {
  /** True when the bed may sound: effects and music both on (the ambience rule). */
  audible(): boolean;
  /** Starts the loop if it isn't playing (a file not yet decoded starts later, on the next apply). */
  start(slot: string, level: number, fadeMs: number): void;
  /** Moves a playing loop's level. */
  level(slot: string, level: number, rampMs: number): void;
  stop(slot: string, fadeMs: number): void;
  swell(): void;
}

/** The ambience rule: effects and music both on (not muted, music above zero). */
export function crowdAudible(): boolean {
  return !isMuted() && !isMusicMuted() && musicVolume() > 0;
}

const realDriver: CrowdDriver = {
  audible: crowdAudible,
  start: (slot, level, fadeMs) => ensureLoop(slot as SoundId, level, fadeMs),
  level: (slot, level, rampMs) => setLoopLevel(slot as SoundId, level, rampMs),
  stop: (slot, fadeMs) => {
    if (loopPlaying(slot as SoundId)) stopLoop(slot as SoundId, fadeMs);
  },
  swell: () => {
    playCueSlot(CROWD_SWELL);
  },
};
let driver: CrowdDriver = realDriver;
let state: CrowdState = CROWD_OFF;
let finalRound = false;

/** Checks only: stand in for the sound engine (null puts the real one back). */
export function setCrowdDriver(next: CrowdDriver | null): void {
  driver = next ?? realDriver;
}

/** The level a bed should have now (0 when it should be off). Pure. */
export function crowdLevel(bed: "murmur" | "big", s: CrowdState, audible: boolean): number {
  if (!audible || !s.on) return 0;
  if (s.final) return CROWD_FINAL_LEVELS[bed] * (s.live ? FINAL_LIVE_FACTOR : 1);
  if (bed === "big" && !s.big) return 0;
  return CROWD_LEVELS[bed] * (s.live ? LIVE_FACTOR : 1);
}

/** Brings the beds to `next` (or re-checks the current state: the settings changed, a file arrived). */
export function applyCrowd(next?: CrowdState): void {
  if (next) state = next;
  const shown: CrowdState = finalRound ? { ...state, big: true, final: true } : state;
  const audible = driver.audible();
  for (const [bed, slot] of [["murmur", CROWD_MURMUR], ["big", CROWD_BIG]] as const) {
    const level = crowdLevel(bed, shown, audible);
    if (level <= 0) {
      driver.stop(slot, CROWD_FADE_MS);
      continue;
    }
    driver.start(slot, level, CROWD_FADE_MS);
    driver.level(slot, level, CROWD_RAMP_MS);
  }
}

/**
 * The final round (a room's or the Daily's): both beds at their final levels and the big layer on for the whole round,
 * whatever the room's own state says. Called by `useFinalRoundSound`; `on` still decides whether the bed plays at all.
 */
export function setCrowdFinal(on: boolean): void {
  if (finalRound === on) return;
  finalRound = on;
  applyCrowd();
}

/** The one-shot cheer, only while the room's bed is on and audible. */
export function crowdSwell(): void {
  if (!state.on || !driver.audible()) return;
  driver.swell();
}

/** The cues that swell the crowd: the final round announced, the podium's fanfare. */
export const SWELL_ROOM_CUES: readonly string[] = ["room.finalRound"];
export const SWELL_PLAY_CUES: readonly string[] = ["podium_fanfare"];

/** Checks only: forget the state. */
export function resetCrowd(): void {
  state = CROWD_OFF;
  finalRound = false;
}
