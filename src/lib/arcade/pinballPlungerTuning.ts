/**
 * Pinball pinRev 13's plunger (23 Dec 2026, docs/arcade-standard/pinball.md "pinRev 13"): its TRIAL numbers, in one place
 * for Joe's phone tuning. The first two turn a thumb's travel into the power that is recorded, on the phone only, so
 * changing them needs no new stamp: a stored run holds the power, never the distance.
 */

/** Trial: how far a thumb travels past the cancel distance for a full pull, table px (five lanes of 20). */
export const PLUNGER_PULL_PX = 100;
/** Trial: let go within this far (table px) of where the thumb landed and nothing launches. */
export const PLUNGER_CANCEL_PX = 10;

/** Trial, drawing only: an idle plunger twitches this often (ticks), for this long, this deep (table px). */
export const PLUNGER_TWITCH = { everyTicks: 180, forTicks: 24, px: 4 } as const;
/** Trial, drawing only: how strongly the half a thumb landed on glows. */
export const PLUNGER_GLOW = 0.2;

/** How far (table px) the waiting ball sinks with a full pull. The simulation moves it, so this one is part of the stamp. */
export const PLUNGER_SINK_PX = 14;
