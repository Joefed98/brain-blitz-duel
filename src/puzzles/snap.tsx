/**
 * Snap's stage, reveal and intro example (Dec 2026, snapRev 1), the first half: written, unregistered. Nothing imports
 * this file until the second half adds Snap to the registry (see the PR body's list). It reads the stored deal through
 * the type guard `isSnapPuzzle`, so it needs no change to the PuzzleData union to compile, and the exports are shaped
 * for PuzzleDefinition (`snapPuzzleParts`: everything but key, category and generate).
 *
 * The stage records every tap on the round clock ("log1:t,t,t"), walks them through the same `replaySnap` the server
 * grades with for the live count, and submits the log when the run ends. The phone never sends a score.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { serverNow } from "@/lib/duel/clock";
import { TAP_LOG_MAX, encodeTapTimes, decodeTapTimes } from "@/lib/duel/tapLog";
import {
  SNAP_COLOURS,
  SNAP_RULE_COLOUR,
  SNAP_RULE_NUMBER,
  SNAP_RULE_TEN,
  SNAP_TIME_MS,
  snapDealOf,
  replaySnap,
  snapGapMs,
  snapMatches,
  snapRuleAt,
  snapRunEndMs,
  snapTimeLimitMs,
  type SnapCard,
  type SnapPuzzleData,
  type SnapRule,
} from "@/lib/duel/snap";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { snapScoreLines } from "@/lib/duel/standard/snapRules";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./snap.css";

export const SNAP_NAME = "Snap";

/** The one line each rule shows on screen. */
export const SNAP_RULE_TEXT: Record<SnapRule, string> = {
  [SNAP_RULE_NUMBER]: "Tap when the number matches",
  [SNAP_RULE_COLOUR]: "Tap when the colour matches",
  [SNAP_RULE_TEN]: "Tap when the two numbers add to ten",
};

/** A colour and its own shape (never colour alone): from the player-colour tokens, four far apart under colour-blind simulation. */
const COLOUR_VARS = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-6)", "var(--jz-player-0)"] as const;
const COLOUR_NAMES = ["red", "violet", "blue", "yellow"] as const;

function ColourMark({ colour }: { colour: number }) {
  // Four marks of our own: a bolt, a ring, a diamond and a wedge.
  const c = Math.max(0, Math.min(SNAP_COLOURS - 1, colour));
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      {c === 0 ? <path d="M13 2 5 13h6l-1 9 9-12h-6z" /> : null}
      {c === 1 ? <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="4" /> : null}
      {c === 2 ? <path d="M12 2 22 12 12 22 2 12z" /> : null}
      {c === 3 ? <path d="M3 20 12 4l9 16z" /> : null}
    </svg>
  );
}

export function SnapCardFace({ card, role }: { card: SnapCard | null; role: "current" | "previous" }) {
  const style = card ? ({ ["--snap-card-colour" as string]: COLOUR_VARS[card.c] } as CSSProperties) : undefined;
  return (
    <div className="snap-card" data-role={role} data-empty={card ? "false" : "true"} style={style} aria-label={card ? `${card.r}, ${COLOUR_NAMES[card.c]}` : "No card yet"}>
      {card ? (
        <>
          <span className="snap-card-number">{card.r}</span>
          <ColourMark colour={card.c} />
        </>
      ) : null}
    </div>
  );
}

/** The card on top at round-clock `t` (-1 before the first flip). */
export function snapCardIndexAt(puzzle: Pick<SnapPuzzleData, "at">, t: number): number {
  let i = -1;
  for (let k = 0; k < puzzle.at.length; k++) {
    if (puzzle.at[k]! <= t) i = k;
    else break;
  }
  return i;
}

/** The rule to show at `t`: the rule of the card on top, or the next stretch's while its pause runs. */
export function snapShownRule(puzzle: SnapPuzzleData, t: number): { rule: SnapRule; fresh: boolean } {
  const top = snapCardIndexAt(puzzle, t);
  const next = top + 1;
  if (next < puzzle.cards.length && puzzle.phases.includes(next) && next > 0) {
    // The pause starts when the last card of the stretch has had its whole gap.
    const pauseFrom = puzzle.at[top]! + snapGapMs(top, puzzle.cards.length);
    if (t >= pauseFrom) return { rule: snapRuleAt(puzzle.phases, next), fresh: true };
  }
  if (top < 0) return { rule: snapRuleAt(puzzle.phases, 0), fresh: true };
  const rule = snapRuleAt(puzzle.phases, top);
  // The new rule keeps its highlight through the stretch's first card (nothing to match yet).
  return { rule, fresh: puzzle.phases.includes(top) };
}

function SnapStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = snapDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.at[0]}:${deal.cards.length}` : "";
  const taps = useRef<number[]>([]);
  const submitted = useRef("");
  const [logLength, setLogLength] = useState(0);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);
  const [feedback, setFeedback] = useState<{ kind: "hit" | "wrong"; text: string; until: number } | null>(null);

  useEffect(() => {
    taps.current = [];
    setLogLength(0);
    setFeedback(null);
  }, [key]);

  // A frame-accurate local clock, so a card shows the moment it flips.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      setT(serverNow() - phaseStartedAt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt]);

  const runEnd = deal ? snapRunEndMs(deal) : 0;
  const lastTap = taps.current[taps.current.length - 1] ?? 0;
  const replay = useMemo(
    () => (deal ? replaySnap(deal, taps.current, Math.max(t, lastTap)) : null),
    [deal, logLength, t, lastTap], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeTapTimes(taps.current));
  }, [logLength]); // eslint-disable-line react-hooks/exhaustive-deps

  // The run is over: send the log once.
  useEffect(() => {
    if (!deal || locked || submitted.current === key || t < runEnd) return;
    submitted.current = key;
    onSubmit(encodeTapTimes(taps.current));
  }, [t, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deal || !replay) return null;

  const top = snapCardIndexAt(deal, t);
  const shown = snapShownRule(deal, t);
  const over = t >= runEnd;
  const handleTap = () => {
    if (locked || over) return;
    const log = taps.current;
    const stamp = Math.max(Math.round(serverNow() - phaseStartedAt), log[log.length - 1] ?? 0);
    if (stamp < 0 || log.length >= TAP_LOG_MAX) return;
    const next = replaySnap(deal, [...log, stamp], stamp);
    taps.current = [...log, stamp];
    setLogLength(taps.current.length);
    const outcome = next.outcomes[next.outcomes.length - 1];
    if (outcome === "hit") {
      const ms = next.reactions.length ? stamp - deal.at[next.caughtAt.findIndex((c) => c === stamp)]! : 0;
      setFeedback({ kind: "hit", text: `${ms} ms`, until: stamp + 700 });
    } else if (outcome === "wrong") setFeedback({ kind: "wrong", text: "Wrong tap", until: stamp + 700 });
  };
  const live = feedback && t < feedback.until ? feedback : null;

  return (
    <div className="snap-stage" data-snap-stage="" data-snap-rule={shown.rule}>
      <div className="snap-rule" data-new={shown.fresh ? "true" : "false"} data-snap-rule-text="">
        {shown.fresh ? <small>New rule</small> : null}
        {SNAP_RULE_TEXT[shown.rule]}
      </div>
      <HudPills
        testId="snap"
        items={[
          { id: "caught", label: "Caught", value: replay.caught, tone: "good" },
          { id: "wrong", label: "Wrong", value: replay.wrong, ...(replay.wrong > 0 ? { tone: "warn" as const } : {}) },
        ]}
      />
      <div className="snap-pile">
        {top >= 1 ? <SnapCardFace card={deal.cards[top - 1]!} role="previous" /> : null}
        <SnapCardFace card={top >= 0 ? deal.cards[top]! : null} role="current" />
      </div>
      <button type="button" className="snap-tap" data-snap-tap="" data-feedback={live?.kind ?? ""} disabled={locked || over} onPointerDown={handleTap} aria-live="polite">
        {live ? live.text : over ? "Done" : "Tap"}
      </button>
    </div>
  );
}

/** A fixed example for the round intro: the three rules, a matching pair each (identical every time). */
function SnapIntroExample() {
  const rows: { rule: SnapRule; a: SnapCard; b: SnapCard; text: string }[] = [
    { rule: SNAP_RULE_NUMBER, a: { r: 7, c: 2 }, b: { r: 7, c: 0 }, text: "Same number: tap" },
    { rule: SNAP_RULE_COLOUR, a: { r: 3, c: 1 }, b: { r: 8, c: 1 }, text: "Same colour: tap" },
    { rule: SNAP_RULE_TEN, a: { r: 4, c: 3 }, b: { r: 6, c: 0 }, text: "Add up to ten: tap" },
  ];
  return (
    <div className="snap-example" data-snap-example="">
      {rows.map((row) => (
        <div className="snap-example-row" key={row.rule}>
          <SnapCardFace card={row.a} role="previous" />
          <SnapCardFace card={row.b} role="current" />
          <span>{row.text}</span>
        </div>
      ))}
    </div>
  );
}

/** What the reveal reads: the server's stored breakdown when the round has one, else the same replay from the answer. */
function snapRevealFigures(puzzle: SnapPuzzleData, myAnswer: string | null, extra: Record<string, unknown> | null | undefined) {
  const stored = extra?.["perCard"];
  if (Array.isArray(stored) && stored.length === puzzle.cards.length) {
    return { perCard: stored as (number | null)[], wrong: typeof extra?.["wrong"] === "number" ? (extra["wrong"] as number) : 0 };
  }
  const log = myAnswer?.startsWith("log1:") ? decodeTapTimes(myAnswer, snapTimeLimitMs(puzzle)).times : [];
  const replay = replaySnap(puzzle, log);
  const match = snapMatches(puzzle);
  return {
    perCard: puzzle.cards.map((_, k): number | null => {
      const c = replay.caughtAt[k];
      if (c !== null && c !== undefined) return c - puzzle.at[k]!;
      return match[k] ? -1 : null;
    }),
    wrong: replay.wrong,
  };
}

function SnapReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = snapDealOf(stored);
  if (!puzzle) return null;
  const { perCard, wrong } = snapRevealFigures(puzzle, myAnswer, myExtra);
  const matches = perCard.filter((v): v is number => v !== null);
  const reactions = matches.filter((v) => v >= 0);
  const missed = matches.length - reactions.length;
  const avg = reactions.length ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length) : null;
  return (
    <>
      <RevealNumbers
        testId="snap"
        items={[
          { id: "caught", label: "Caught", value: `${reactions.length} of ${matches.length}`, tone: "good" },
          { id: "avg", label: "Average", value: avg !== null ? `${avg} ms` : "—", tone: "gold" },
          { id: "missed", label: "Missed", value: missed, ...(missed > 0 ? { tone: "warn" as const } : {}) },
          { id: "wrong", label: "Wrong taps", value: wrong, ...(wrong > 0 ? { tone: "warn" as const } : { tone: "good" as const }) },
        ]}
      />
      {matches.length ? (
        <RevealPanel title="Each match" testId="snap">
          <RevealBars
            testId="snap"
            label="Your reactions"
            bars={matches.map((ms, i) =>
              ms < 0
                ? { share: 0.06, text: "Miss", tone: "miss" as const, label: `Match ${i + 1} - missed` }
                : { share: 1 - Math.min(ms, 800) / 900, text: `${ms}`, tone: ms < 300 ? ("gold" as const) : ms < 500 ? ("good" as const) : ("slow" as const), label: `Match ${i + 1} - ${ms} ms` },
            )}
          />
          <RevealCaption>Taller is faster · gold under 300 ms</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

/**
 * Everything a PuzzleDefinition needs but key, category ("speed") and generate (`generateSnap(gameSeed(...))`), which the
 * second half adds beside the registry entry. `timeLimitMs` is the round's clock.
 */
export const snapPuzzleParts = {
  name: SNAP_NAME,
  timeLimitMs: SNAP_TIME_MS,
  /** Graded from the tap log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your reactions",
  instructions: {
    goal: "Tap when the new card matches the one before.",
    how: [
      { action: "The rule changes:", detail: "first the number, then the colour, then two cards that add to ten." },
      { action: "Cards come faster and faster.", detail: "A new rule gets a short pause." },
      { action: "A wrong tap costs points.", detail: "Only tap a match." },
    ],
    score: snapScoreLines().join(" "),
  } satisfies PuzzleInstructions,
  IntroExample: SnapIntroExample,
  Stage: SnapStage,
  Reveal: SnapReveal,
};

export { SnapStage, SnapReveal, SnapIntroExample };
