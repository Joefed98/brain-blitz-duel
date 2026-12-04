/**
 * The scoring-targets revisions (18 Oct 2026, docs/scoring-targets.md): the
 * revision rooms deal now for each arcade band game, and the revision whose play
 * it keeps (only the score curve moved; Swish's binRev 5 also shortens the
 * spinner). Older checks that pin "rooms deal revision N" compare playRevOf(dealt)
 * with N, so they keep proving the play they were written for;
 * scoring-targets-check proves the new revisions themselves.
 */
import { LIVE_BANDS, liveBornOnStandard, liveStrictRev, type LiveBandGame } from "../src/lib/arcade/liveBands";

/**
 * type → [the target revision (18 Oct 2026), the revision whose play it keeps]. Rooms now deal the score-bands
 * revision after it (19 Oct 2026, LIVE_BANDS: the same play again, band 3), so the target is LIVE_BANDS' rev − 1.
 */
export const TARGET_REVS: Partial<Record<LiveBandGame, readonly [target: number, play: number]>> = Object.fromEntries(
  (Object.keys(LIVE_BANDS) as LiveBandGame[])
    .filter((type) => type !== "junction" && !liveBornOnStandard(type))
    .map((type) => [type, [liveStrictRev(type) - 1, liveStrictRev(type) - 2] as const]),
);

/** The score-bands revision rooms deal (19 Oct 2026), the same play as the target revision (an expanded game's `strictRev`, docs/scoring-200.md). */
export const STRICT_REVS: Partial<Record<LiveBandGame, number>> = Object.fromEntries(
  (Object.keys(LIVE_BANDS) as LiveBandGame[]).filter((type) => type !== "junction" && !liveBornOnStandard(type)).map((type) => [type, liveStrictRev(type)]),
);

/**
 * Later score-only revisions: type → [the revision, the revision whose play it keeps]. Joe's phone notes (27 Oct
 * 2026, docs/arcade-phone-notes-oct-2026.md): Roofbound flipRev 9 and Tilt tiltRev 9 keep flipRev 8's and tiltRev 8's play
 * on lifted curves (arcade-phone-notes-check proves it). The arcade scoring standard (29 Oct 2026): Breaker brkRev 11
 * keeps brkRev 10's play, scored in fixed parts (breaker-standard-check proves it). Meteor snakeRev 11 keeps snakeRev 10's play
 * exactly on new scoring (snake-standard-check proves it). Slice sliceRev 11 keeps
 * sliceRev 10's play (slice-standard-check proves it). Flightpath bullRev 9
 * keeps bullRev 8's play on the standard's parts (bullseye-standard-check proves it). Ball Tracker btRev 8
 * keeps btRev 7's play (arcade-standard-check), Rainbow Bridge inkRev 12 inkRev 11's (ink-v11-check), Orbit orbitRev 13
 * orbitRev 12's (orbit-expand-check), Wavefront wavRev 12 wavRev 11's (wavefront-phone-check) (docs/arcade-standard/balltrack.md).
 */
export const LIFT_REVS: Partial<Record<LiveBandGame, readonly [lift: number, play: number]>> = {
  flip: [9, 8],
  tilt: [9, 8],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/hover.md): Hover hoverRev 10 keeps hoverRev 9's
  // play in fixed parts to 200 (hover-standard-check proves it).
  hover: [10, 9],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/breaker.md): Breaker brkRev 11 keeps brkRev 10's play.
  breaker: [11, 10],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/snake.md): Meteor snakeRev 11 keeps snakeRev 10's play.
  snake: [11, 10],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/slice.md): Slice sliceRev 11 keeps sliceRev 10's play.
  slice: [11, 10],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/beat.md): Tempo beatRev 11 keeps beatRev 10's play.
  beat: [11, 10],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/bullseye.md): Flightpath bullRev 9 keeps bullRev 8's play.
  bullseye: [9, 8],
  // The arcade scoring standard (29 Oct 2026, docs/arcade-standard/README.md, batch C): each keeps its predecessor's play.
  balltrack: [8, 7],
  inkbridge: [12, 11],
  orbit: [13, 12],
  wavefront: [12, 11],
};

/**
 * The arcade scoring standard's score-only revisions (29 Oct 2026, src/lib/arcade/arcadeStandard.ts): type → [the
 * revision, the revision whose play it keeps]. Roofbound flipRev 10 keeps flipRev 9's play, which is flipRev 8's. Meteor
 * snakeRev 12 (1 Nov 2026, gold stars count 2 towards the core, full at 20) keeps snakeRev 11's play, which is snakeRev 10's
 * (snake-rev12-check proves it). Roofbound flipRev 11 (3 Nov 2026, no star pickups, the flow streak) keeps flipRev 8's course,
 * hazards and moves (the runner's path, crashes and saves tick for tick); only the pickups and the scoring differ
 * (flip-rev11-check proves it).
 */
// Tilt tiltRev 11 (3 Nov 2026) is not listed: it deals no gold stars, so its world is not tiltRev 10's (the marbles move
// the same for the same log, but there is nothing to collect); its own check is tilt-rev11-check.
// Jaywalk crossRev 11 (3 Nov 2026, docs/arcade-standard/cross.md "crossRev 11") keeps crossRev 10's courses and walker exactly
// (its coins taken out, which never moved the walker), scored on the no-stop streak (cross-rev11-check proves it).
export const STD_REVS: Partial<Record<LiveBandGame, readonly [std: number, play: number]>> = { flip: [11, 8], snake: [12, 10], cross: [11, 10] };

/**
 * The revision whose play a dealt revision keeps: the target and score-bands revisions map to the target's
 * predecessor, a later score-only revision (LIFT_REVS, STD_REVS) to the revision it re-scores, any other is itself.
 */
/**
 * Deal-only revisions (3 Nov 2026): type → [the revision, the revision whose game it plays exactly]. Roofbound flipRev 12
 * is flipRev 11's game dealt only on its proved courses (flip-deal-check).
 */
export const DEAL_REVS: Partial<Record<LiveBandGame, readonly [deal: number, game: number]>> = { flip: [12, 11] };

/**
 * The scoring audit's score-only revisions (Nov 2026, docs/audit-nov-2026/scoring.md): type → [the revision, the
 * revision whose play it keeps exactly, tick for tick and checksum for checksum]. Spacewalk crossRev 12, Wavefront wavRev
 * 13 and Fission burstRev 11 don't charge the life that ends the run and cap mistakes at half the core (Fission also
 * charges wasted beams); High Rise skylineRev 10 counts perfects over the first 61 floors; Slice sliceRev 13 scores its
 * core and combo on straight lines from 0 (scoring-audit-arcade-check proves each).
 */
export const AUDIT_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = {
  cross: [12, 11],
  wavefront: [13, 12],
  burst: [11, 10],
  skyline: [10, 9],
  slice: [13, 12],
};

/**
 * The Retro overhaul's score-only revisions (15 Nov 2026, docs/design/game-reviews/retro.md): type → [the revision, the
 * revision whose play it keeps exactly]. Tempo beatRev 12 scores a missed note 0 rather than −2; Fission burstRev 12's
 * wave-clear bonus runs out at three times the quick time (retro-overhaul-check proves the same play and that no run
 * scores less).
 */
export const RETRO_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = {
  beat: [12, 11],
  // Fission burstRev 12: burstRev 11's play tick for tick; its wave-clear bonus runs out at three times the quick time.
  burst: [12, 11],
  // Pinball pinRev 7: pinRev 6's play tick for tick; one J-O-U-L-Z set fills its part.
  pinball: [7, 6],
};

/** Stage 3 of the Retro overhaul (16 Nov 2026): Pinball pinRev 8 keeps pinRev 7's play tick for tick (it counts outlane saves). */
export const RETRO_STAGE3_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { pinball: [8, 7] };

/**
 * D5's ladder stamps (23 Nov 2026): type → [the revision, the revision whose play older checks were written for].
 * Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's brkRev 13 and pinRev 9): checks that pin
 * "rooms deal brkRev 12 / pinRev 8" keep proving that play.
 */
export const D5_LADDER_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [13, 12], pinball: [9, 8] };

/** Overcharge (lane C, set 2, 29 Nov 2026): each stamp keeps the stamp below's play (only a seeded 8 s window of double core). */
export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16], pinball: [10, 9], rally: [15, 14], beat: [14, 13], cross: [15, 13], ricochet: [6, 5], bastion: [6, 5], orbit: [18, 17], bubble: [13, 12], balltrack: [10, 9] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's pinRev 10, rallyRev 15, beatRev 14, crossRev 15 (crossRev 13's Normal play)); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's ricoRev 6, bastionRev 6, orbitRev 18, bubbleRev 13, btRev 10)
export function playRevOf(type: string, rev: number | undefined | null): number | undefined | null {
  // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14).
  const oc = OVERCHARGE_REVS[type as LiveBandGame];
  if (oc && rev === oc[0]) return playRevOf(type, oc[1]);
  // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's brkRev 13 and pinRev 9).
  const d5 = D5_LADDER_REVS[type as LiveBandGame];
  if (d5 && rev === d5[0]) return playRevOf(type, d5[1]);
  const stage3 = RETRO_STAGE3_REVS[type as LiveBandGame];
  if (stage3 && rev === stage3[0]) return playRevOf(type, stage3[1]);
  const retro = RETRO_REVS[type as LiveBandGame];
  if (retro && rev === retro[0]) return playRevOf(type, retro[1]);
  const audit = AUDIT_REVS[type as LiveBandGame];
  if (audit && rev === audit[0]) return playRevOf(type, audit[1]);
  const deal = DEAL_REVS[type as LiveBandGame];
  if (deal && rev === deal[0]) return playRevOf(type, deal[1]);
  const std = STD_REVS[type as LiveBandGame];
  if (std && rev === std[0]) return std[1];
  const lift = LIFT_REVS[type as LiveBandGame];
  if (lift && rev === lift[0]) return lift[1];
  const pair = TARGET_REVS[type as LiveBandGame];
  return pair && (rev === pair[0] || rev === STRICT_REVS[type as LiveBandGame]) ? pair[1] : rev;
}
