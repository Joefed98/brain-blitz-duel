/**
 * The round end's lengths (docs/build-dec-2026/README.md "How it fits the time"). They fit inside the time each mode
 * already has: no room phase, clock or stored figure is changed for them.
 */
import { ARCADE_PHASE_SLACK_MS } from "@/lib/duel/catalogue";
import { ARCADE_LATE_RUN_MS } from "@/lib/duel/roomClose";

/** A finish runs 2.5 to 4 seconds (signed). */
export const ROUND_END_FINISH_MIN_MS = 2_500;
export const ROUND_END_FINISH_MAX_MS = 4_000;
/** The RUN BANKED marquee's room after a Retro finish (retroFx.renderer.ts RETRO_PAYOFF_MS; the check holds them equal). */
export const ROUND_END_MARQUEE_MS = 1_600;

/**
 * The longest an arcade stage may hold its run before sending it: the slack and late wait a room, the Daily and a
 * challenge already give a run past its own clock, less a second for the send itself.
 */
export const ARCADE_END_HOLD_MAX_MS = ARCADE_PHASE_SLACK_MS + ARCADE_LATE_RUN_MS - 1_000;

/** Reduced motion: how long the finish's settled last frame stands before the box. */
export const ROUND_END_STILL_MS = 1_200;

/** The box's arrival, then its counts (the score first, each part after it), ms from when the score is there to count. */
export const BOX_ARRIVE_MS = 350;
export const BOX_SCORE_MS = 700;
export const BOX_PART_MS = 320;
export const BOX_PART_STAGGER_MS = 110;

/** A room moves on for everyone, so its box leaves by itself: this long after its score landed, once the reveal has begun. */
export const ROOM_BOX_MS = 2_600;
/** While other players are still playing it waits longer for its button, then gives way to the live standings. */
export const ROOM_BOX_WAIT_MS = 6_000;
/** The least a box is up in a room, and the least the answer reveal is left. */
export const ROOM_BOX_MIN_MS = 1_400;
export const ROOM_REVEAL_MIN_MS = 3_000;
/** Whatever is on screen, the answer reveal shows with this much of its phase left. */
export const ROOM_LAST_CALL_MS = 2_000;
