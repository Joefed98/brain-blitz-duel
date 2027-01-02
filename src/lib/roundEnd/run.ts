/**
 * An arcade run's finish, played in the stage's own end hold (docs/build-dec-2026/README.md). The round on screen arms its
 * game here (useRoundEndSequence); the stage then asks `holdRoundEnd` how long to keep drawing the ended run before it sends
 * it. The answer is fixed before the hold begins, as every end hold has always worked, so nothing here can reach a score.
 *
 * Nothing armed (a game with no `roundEnd`, a demo, an intro example, a followed player's stage): the stage's own hold.
 */
import { checkOverride } from "@/lib/checkOverride";

import { announceFinish } from "./finishSounds";
import { setRoundEndMoment, setRoundEndRevealed } from "./moment";
import { ROUND_END_MARQUEE_MS, ROUND_END_STILL_MS } from "./timing";
import { finishLength, type RoundEndDefinition, type RoundOutcome } from "./types";

/** What the phone knows of an ended run: how it came out and when each part of its end plays (performance.now() ms). */
export interface ArcadeRunEnd {
  outcome: RoundOutcome;
  at: number;
  finishMs: number;
  marqueeMs: number;
  /** Time to read the settled playfield before the card. Never included in the stage's send timer. */
  clearMs?: number;
}

/** The round's end as this phone sent it. */
export interface RoundEnded {
  answer: string;
  by: "submit" | "clock";
}

interface Armed {
  key: string;
  type: string;
  definition: RoundEndDefinition;
  still: boolean;
  run: ArcadeRunEnd | null;
  ended: RoundEnded | null;
  /** The sequence is over: a later stage on this screen (a followed player's) holds as it always has. */
  closed: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  changed: () => void;
}

let armed: Armed | null = null;

/** The sequence only: this round's game, from its play screen's arrival to the round's end. Returns the way out. */
export function armRoundEnd(
  key: string,
  type: string,
  definition: RoundEndDefinition,
  still: boolean,
  changed: () => void,
): () => void {
  const mine: Armed = {
    key,
    type,
    definition,
    still,
    run: null,
    ended: null,
    closed: false,
    timer: null,
    changed,
  };
  armed = mine;
  return () => {
    if (mine.timer) clearTimeout(mine.timer);
    if (armed !== mine) return;
    armed = null;
    setRoundEndMoment(null);
    setRoundEndRevealed(null);
  };
}

/** This game's own finish has replaced the shared end beats for the round on screen (the gold beat, the buzzer tally). */
export function roundEndArmed(type: string): boolean {
  return armed?.type === type;
}

/** The sequence is over (its reveal is next). */
export function closeRoundEnd(key: string): void {
  if (armed?.key === key) armed.closed = true;
}

/** A screen sent this round's answer: called beside `noteSignatureSubmit`, once a round (the first note stands). */
export function noteRoundEnded(type: string, ended: RoundEnded): void {
  if (armed?.type !== type || armed.ended) return;
  armed.ended = ended;
  armed.changed();
}

/** What is known of the armed round. */
export function roundEndFacts(key: string): { run: ArcadeRunEnd | null; ended: RoundEnded | null } {
  return armed?.key === key ? { run: armed.run, ended: armed.ended } : { run: null, ended: null };
}

/**
 * The compare tool's outcome (dev builds only; scripts/shots/signed-compare.ts): `window.__DUELZ_ROUND_END__` = "win" or a
 * loss's cause draws that finish on the board as it stands, for a picture the tool has no played run for. Production builds
 * replace `import.meta.env.DEV` with false and drop it. It changes which picture is drawn, never a result.
 */
export function pictureOutcome(): RoundOutcome | null {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  const asked = checkOverride<string>("__DUELZ_ROUND_END__");
  if (!asked) return null;
  return asked === "win" ? { result: "win" } : { result: "loss", cause: asked };
}

const clock = () => performance.now();

/** The cue slot of a finish or the box (src/lib/fx/manifest.ts; silent until its file exists). */
export function roundEndCue(type: string, moment: "win" | "loss" | "box"): string {
  return moment === "box" ? `${type}.box` : `${type}.finish.${moment}`;
}

/**
 * An arcade stage's end hold, ms: call it once, as the sim says the run is over, with the hold the stage would keep
 * today. With the game's finish armed it starts the finish (then Retro's marquee) and answers their length instead.
 */
export function holdRoundEnd(state: unknown, todayMs: number): number {
  const round = armed;
  if (!round || round.closed || round.run || round.definition.kind !== "arcade") return todayMs;
  const { definition, still, type } = round;
  let outcome: RoundOutcome | null = null;
  try {
    outcome = pictureOutcome() ?? definition.outcome(state as never);
  } catch {
    /* display only: a finish that cannot read its run never stops the round */
  }
  if (!outcome) return todayMs;
  const finishMs = still ? ROUND_END_STILL_MS : finishLength(definition.finishMs, outcome);
  const marqueeMs = definition.marquee ? ROUND_END_MARQUEE_MS : 0;
  const at = clock();
  // Retro already shows the run banner, so its final picture needs a shorter pause.
  // A reduced-motion finish is a held picture from the outset.
  round.run = { outcome, at, finishMs, marqueeMs, clearMs: still ? 0 : marqueeMs ? 480 : 600 };
  setRoundEndMoment({ type, phase: "finish", outcome, startedAt: at, ms: finishMs, still });
  announceFinish(roundEndCue(type, outcome.result), finishMs + marqueeMs, still);
  if (marqueeMs > 0) {
    round.timer = setTimeout(() => {
      if (armed === round)
        setRoundEndMoment({
          type,
          phase: "marquee",
          outcome,
          startedAt: clock(),
          ms: marqueeMs,
          still,
        });
    }, finishMs);
  }
  round.changed();
  return finishMs + marqueeMs;
}

/** A registered arcade finish has begun: nothing else counts or banners over it. */
export function roundEndRunning(): boolean {
  return Boolean(armed?.run && !armed.closed);
}

/**
 * RUN BANKED's own clock for a game whose finish is registered: ms since the marquee's turn came, null before it; and
 * undefined when the game's end is today's (the Retro renderers keep their own clock).
 */
export function roundEndMarqueeAge(now: number): number | null | undefined {
  const run = armed?.run ?? null;
  if (!run) return undefined;
  const age = now - run.at - run.finishMs;
  return age < 0 || run.marqueeMs === 0 ? null : age;
}
