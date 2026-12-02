/**
 * The last ten seconds (lane C, PR C4, Joe's decisions of 29 Nov 2026; presentation only): the Surge. Feel only: the
 * timer's colour and its own pulse are lane A's. At the 10 s mark one strong gold flash runs round the play area's edges
 * only (never the full-screen surge during play: Joe, 29 Nov 2026; the middle stays fully visible); then the edges beat
 * once a second in red on the same second boundaries as the timer's red pulse, and from 5 s a heartbeat haptic keeps
 * time (twice a second over the last three).
 *
 * The beat is the timer itself: lane A's timer rewrites its spoken label ("9 seconds remaining") on the very render
 * that restarts its red pulse, so watching that label (SurgePulse) puts the edge's beat on exactly its boundaries.
 * Pilot games only for now (stage 12 fills in the rest).
 */
import { FEEL_TIMINGS } from "./timings";
import { isFeelPilot, DOM_PILOT_AREAS, type FeelPilotGame } from "./pilot";

/** From this many seconds left the edges beat (lane A's red pulse runs over the same ten). */
export const SURGE_FROM_S = 10;
/** From this many seconds the heartbeat keeps time, and from FAST_S it beats twice a second. */
export const SURGE_HEART_FROM_S = 5;
export const SURGE_HEART_FAST_S = 3;
/** The edge pulse's length and its peak, as a share of it: lane A's timer pulse peaks 18 % into its second. */
export const SURGE_PULSE_MS = 1000;
export const SURGE_PULSE_PEAK = 0.18;
/** The 10 s mark's gold edge flash, ms (FEEL_TIMINGS.surgeFlashMs: it fades gently into the first red beat). */
export const SURGE_FLASH_MS = FEEL_TIMINGS.surgeFlashMs;

/** The seconds a timer's spoken label gives ("9 seconds remaining"), or null. */
export function labelSeconds(label: string | null | undefined): number | null {
  const m = /^(\d+) seconds? remaining/.exec(label ?? "");
  return m ? Number(m[1]) : null;
}

/** What a second boundary plays: the edge pulse (1–10 s left), and how many heartbeats (from 5 s, two from 3 s). */
/**
 * A red beat's step (Joe, 2 Dec 2026: the beats build progressively): 0 at the first beat (9 s left, the 10 s mark being
 * the gold flash), a step stronger every second, 1 at the last (1 s left); FEEL_TIMINGS.edges.surgeBeat says how strong.
 */
export function surgeBeatStrength(seconds: number): number {
  const first = SURGE_FROM_S - 1;
  return Math.max(0, Math.min(1, (first - seconds) / (first - 1)));
}

export function surgeBeat(seconds: number): { pulse: boolean; beats: number } {
  if (seconds < 1 || seconds > SURGE_FROM_S) return { pulse: false, beats: 0 };
  return { pulse: true, beats: seconds > SURGE_HEART_FROM_S ? 0 : seconds > SURGE_HEART_FAST_S ? 1 : 2 };
}

/* The pilot on screen: the arcade observer notes its game every frame; page-element pilots are told by their area. */
let lastPilot: { game: FeelPilotGame; at: number } | null = null;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function notePilotFrame(game: string, at: number = now()): void {
  if (isFeelPilot(game)) lastPilot = { game, at };
}

/** The pilot whose live round is on screen, or null (a canvas pilot drawn within the last second, or a page pilot's area). */
export function pilotOnScreen(at: number = now()): FeelPilotGame | null {
  if (typeof document !== "undefined") {
    for (const [game, area] of Object.entries(DOM_PILOT_AREAS) as [FeelPilotGame, string][])
      if (document.querySelector(`[data-game-stage] ${area}`)) return game;
  }
  return lastPilot && at - lastPilot.at < 1000 ? lastPilot.game : null;
}

/** Test hook. */
export function resetSurgeFeelForTest(): void {
  lastPilot = null;
}
