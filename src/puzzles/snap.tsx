/**
 * Snap's stage, reveal and intro example (Dec 2026, snapRev 1), the first half: written, unregistered. Nothing imports
 * this file until the second half adds Snap to the registry (see the PR body's list). It reads the stored deal through
 * the type guard `isSnapPuzzle`, so it needs no change to the PuzzleData union to compile, and the exports are shaped
 * for PuzzleDefinition (`snapPuzzleParts`: everything but key, category and generate).
 *
 * The stage records every tap on the round clock ("log1:t,t,t"), walks them through the same `replaySnap` the server
 * grades with for the live count, and submits the log when the run ends. The phone never sends a score.
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { serverNow } from "@/lib/duel/clock";
import { TAP_LOG_MAX, encodeTapTimes, decodeTapTimes } from "@/lib/duel/tapLog";
import {
  SNAP_COLOURS,
  SNAP_REV_AGREED,
  SNAP_RULE_COLOUR,
  SNAP_RULE_NUMBER,
  SNAP_RULE_TEN,
  SNAP_TIME_MS,
  snapDealOf,
  replaySnap,
  snapGapOf,
  snapMatches,
  snapRuleOf,
  snapRunEndMs,
  snapTimeLimitMs,
  snapWindowIndex,
  type SnapCard,
  type SnapPuzzleData,
  type SnapRule,
} from "@/lib/duel/snap";
import { useStageState } from "@/lib/duel/stageState";
import { soundCue } from "@/lib/fx/soundCues";
import { NoInstructions } from "@/components/frame/Placement";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import {
  SNAP_AGREED_SPEED_FULL_MS,
  SNAP_FINISH_MAX_MISSES,
  SNAP_FINISH_MAX_WRONG,
  SNAP_SPEED_FULL_MS,
} from "@/lib/duel/standard/snapRules";
import { puzzleLevel } from "@/lib/levels/levels";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import {
  RevealBars,
  RevealCaption,
  RevealNumbers,
  RevealPanel,
} from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  SNAP_RULE_BANNER,
  SnapBanner,
  SnapBox,
  SnapRoundEnd,
  SnapStillPair,
  SnapStrip,
  SnapTable,
  snapBoxPair,
  snapHands,
  type SnapMatchCell,
  type SnapPair,
} from "./snapLook";
import type { SpeedOutcome } from "./speedBoxParts";
import "./snap.css";

export const SNAP_NAME = "Snap";

/** The one line each rule shows on screen. */
export const SNAP_RULE_TEXT: Record<SnapRule, string> = {
  [SNAP_RULE_NUMBER]: "Tap when the number matches",
  [SNAP_RULE_COLOUR]: "Tap when the colour matches",
  [SNAP_RULE_TEN]: "Tap when the two numbers add to ten",
};

/** A colour and its own shape (never colour alone): from the player-colour tokens, four far apart under colour-blind simulation. */
const COLOUR_VARS = [
  "var(--jz-player-2)",
  "var(--jz-player-4)",
  "var(--jz-player-6)",
  "var(--jz-player-0)",
] as const;
const COLOUR_NAMES = ["red", "violet", "blue", "yellow"] as const;

function ColourMark({ colour }: { colour: number }) {
  // Four marks of our own: a bolt, a ring, a diamond and a wedge.
  const c = Math.max(0, Math.min(SNAP_COLOURS - 1, colour));
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      {c === 0 ? <path d="M13 2 5 13h6l-1 9 9-12h-6z" /> : null}
      {c === 1 ? (
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="4" />
      ) : null}
      {c === 2 ? <path d="M12 2 22 12 12 22 2 12z" /> : null}
      {c === 3 ? <path d="M3 20 12 4l9 16z" /> : null}
    </svg>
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
export function snapShownRule(
  puzzle: SnapPuzzleData,
  t: number,
): { rule: SnapRule; fresh: boolean } {
  const top = snapCardIndexAt(puzzle, t);
  const next = top + 1;
  if (next < puzzle.cards.length && puzzle.phases.includes(next) && next > 0) {
    // The pause starts when the last card of the stretch has had its whole gap.
    const pauseFrom = puzzle.at[top]! + snapGapOf(puzzle, top);
    if (t >= pauseFrom) return { rule: snapRuleOf(puzzle, next), fresh: true };
  }
  if (top < 0) return { rule: snapRuleOf(puzzle, 0), fresh: true };
  const rule = snapRuleOf(puzzle, top);
  // The new rule keeps its highlight through the stretch's first card (nothing to match yet).
  return { rule, fresh: puzzle.phases.includes(top) };
}

/** The three rules as the reveal and the intro still name them, each in its banner's colour. */
const SNAP_RULE_RAIL: Record<SnapRule, { name: string; hue: string }> = {
  [SNAP_RULE_NUMBER]: { name: SNAP_RULE_BANNER[SNAP_RULE_NUMBER], hue: "var(--jz-gold)" },
  [SNAP_RULE_COLOUR]: { name: SNAP_RULE_BANNER[SNAP_RULE_COLOUR], hue: "var(--jz-cyan)" },
  [SNAP_RULE_TEN]: { name: SNAP_RULE_BANNER[SNAP_RULE_TEN], hue: "var(--jz-success)" },
};
const SNAP_RULES: readonly SnapRule[] = [SNAP_RULE_NUMBER, SNAP_RULE_COLOUR, SNAP_RULE_TEN];

/** The rules a deal plays, in the rail's order (Easy has no Make 10). */
const railRules = (deal: SnapPuzzleData): readonly SnapRule[] =>
  deal.rules ? SNAP_RULES.filter((r) => deal.rules!.includes(r)) : SNAP_RULES;

/** How long a catch's or a wrong tap's ring stays on the card (ms of round clock). */
const SNAP_FEEDBACK_MS = 700;

/** Each card's state on the deck gauge and the win's deck. */
export type SnapPip = "up" | "cur" | "plain" | "caught" | "miss";

/** The gauge at round-clock `t`: every card's state (a match is missed once its window has closed untapped). */
export function snapPips(
  puzzle: SnapPuzzleData,
  replay: ReturnType<typeof replaySnap>,
  top: number,
  t: number,
): SnapPip[] {
  const match = snapMatches(puzzle);
  return puzzle.cards.map((_, k): SnapPip => {
    if (k > top) return "up";
    if (replay.caughtAt[k] !== null && replay.caughtAt[k] !== undefined) return "caught";
    if (k === top && t < puzzle.at[k]! + snapGapOf(puzzle, k) + 150) return "cur";
    return match[k] ? "miss" : "plain";
  });
}

/** One card on the table, drawn at height `h` (its width is 0.7 of it). Also the tile's and poster's art. */
export function TableCard({
  card,
  h,
  x,
  y,
  rot,
  cls,
  children,
}: {
  card: SnapCard;
  h: number;
  x: number;
  y: number;
  rot: number;
  cls: string;
  children?: ReactNode;
}) {
  const style = {
    ["--ch" as string]: `${h}px`,
    ["--cw" as string]: `${(h * 0.7).toFixed(1)}px`,
    ["--snap-card-colour" as string]: COLOUR_VARS[card.c],
    left: x,
    top: y,
    transform: `rotate(${rot}deg)`,
  } as CSSProperties;
  return (
    <div
      className={`snap-sc ${cls}`}
      style={style}
      data-snap-card={cls.split(" ")[0]}
      aria-label={`${card.r}, ${COLOUR_NAMES[card.c]}`}
    >
      <span className="snap-idx">
        <span>{card.r}</span>
        <i>
          <ColourMark colour={card.c} />
        </i>
      </span>
      <b className="snap-rank">{card.r}</b>
      <span className="snap-mk">
        <ColourMark colour={card.c} />
      </span>
      <u className="snap-band" />
      {children}
    </div>
  );
}

/** The run's outcome by the finish rule, from the same replay the server grades with. */
const snapRunWon = (replay: ReturnType<typeof replaySnap>) =>
  replay.misses <= SNAP_FINISH_MAX_MISSES && replay.wrong <= SNAP_FINISH_MAX_WRONG;

/** The two cards the finish is about: a win's last catch; a loss's last match that got away, or its last wrong tap. */
function snapEndPair(deal: SnapPuzzleData, replay: ReturnType<typeof replaySnap>, taps: readonly number[]): SnapPair {
  const match = snapMatches(deal);
  const caught = (k: number) => replay.caughtAt[k] !== null && replay.caughtAt[k] !== undefined;
  const last = (is: (k: number) => boolean) => deal.cards.reduce((found, _, k) => (k >= 1 && is(k) ? k : found), -1);
  let k = snapRunWon(replay) ? last((i) => match[i]! && caught(i)) : last((i) => match[i]! && !caught(i));
  if (k < 1)
    for (let i = replay.outcomes.length - 1; i >= 0 && k < 1; i--)
      if (replay.outcomes[i] === "wrong") k = snapWindowIndex(deal, taps[i]!);
  if (k < 1) k = deal.cards.length - 1;
  return { prev: deal.cards[k - 1]!, cur: deal.cards[k]!, rule: snapRuleOf(deal, k) };
}

function SnapStage({
  puzzle,
  phaseStartedAt,
  roundNow = serverNow,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey,
}: PuzzleStageProps) {
  const deal = snapDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.at[0]}:${deal.cards.length}` : "";
  // The round's taps live outside the component (a room update cannot reset them); a stage with no round key keeps its own.
  const localKey = useId();
  const [taps, setTaps] = useStageState<number[]>(
    stateKey ?? `snap-local:${localKey}`,
    `snapTaps:${key}`,
    () => [],
  );
  const submitted = useRef("");
  const clock = () => roundNow() - phaseStartedAt;
  const [t, setT] = useState(clock);
  const [feedback, setFeedback] = useState<{
    kind: "hit" | "wrong";
    until: number;
    at: number;
  } | null>(null);
  // The local clock: it re-draws only when what is shown changes (a flip, a pause, a pop running out), not every frame.
  const runEnd = deal ? snapRunEndMs(deal) : 0;
  const shownAt = (now: number) => {
    if (!deal) return "";
    const top = snapCardIndexAt(deal, now);
    const rule = snapShownRule(deal, now);
    const pop = feedback && now < feedback.until ? feedback.at : -1;
    return `${top}|${rule.rule}|${rule.fresh ? 1 : 0}|${now >= runEnd ? 1 : 0}|${pop}|${top >= 0 && now >= deal.at[top]! + snapGapOf(deal, top) + 150 ? 1 : 0}`;
  };
  const shownKey = useRef("");
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const now = clock();
      const next = shownAt(now);
      if (next !== shownKey.current) {
        shownKey.current = next;
        setT(now);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt, roundNow, key, feedback]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastTap = taps[taps.length - 1] ?? 0;
  const replay = useMemo(
    () => (deal ? replaySnap(deal, taps, Math.max(t, lastTap)) : null),
    [deal, taps, t, lastTap],
  );

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeTapTimes(taps));
  }, [taps]); // eslint-disable-line react-hooks/exhaustive-deps

  // The run is over: send the log once.
  useEffect(() => {
    if (!deal || locked || submitted.current === key || t < runEnd) return;
    submitted.current = key;
    onSubmit(encodeTapTimes(taps));
  }, [t, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new rule's sweep: one cue as its pause starts.
  const ruleCue = useRef("");
  useEffect(() => {
    if (!deal) return;
    const shown = snapShownRule(deal, t);
    const top = snapCardIndexAt(deal, t);
    const id = `${key}:${top}:${shown.rule}`;
    if (
      shown.fresh &&
      top >= 0 &&
      shown.rule !== snapRuleOf(deal, top) &&
      ruleCue.current !== id
    ) {
      ruleCue.current = id;
      soundCue("snap.rule");
    }
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps
  // Each flip: a quiet card flick; a match that went by untapped: a soft thud.
  const flipCue = useRef(-1);
  const missCue = useRef(-1);
  const pipsNow = deal && replay ? snapPips(deal, replay, snapCardIndexAt(deal, t), t) : [];
  useEffect(() => {
    if (!deal) return;
    const top = snapCardIndexAt(deal, t);
    if (top > flipCue.current && top >= 0 && t < runEnd) {
      flipCue.current = top;
      soundCue("snap.deal");
    }
    const lastMiss = pipsNow.lastIndexOf("miss");
    if (lastMiss > missCue.current) {
      missCue.current = lastMiss;
      soundCue("snap.miss");
    }
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps

  const over = deal ? t >= runEnd : false;
  const top = deal ? snapCardIndexAt(deal, t) : -1;
  const shown = deal
    ? snapShownRule(deal, t)
    : { rule: SNAP_RULE_NUMBER as SnapRule, fresh: false };
  // The round's end (src/lib/roundEnd): the finish is drawn on the table, from the same replay the server runs.
  const end = useRoundEnd("snap");
  const ending = end?.phase === "finish" ? end.outcome.result : null;
  useEffect(() => {
    if (ending) soundCue(ending === "win" ? "snap.finish" : "snap.fail");
  }, [ending]);

  // A computer's keys: Space or Enter taps (DESKTOP_KEYS), wherever the focus is but a text field.
  const tapRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat || e.altKey || e.ctrlKey || e.metaKey)
        return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      tapRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!deal || !replay) return null;

  const handleTap = () => {
    if (locked || over) return;
    const log = taps;
    const stamp = Math.max(Math.round(clock()), log[log.length - 1] ?? 0);
    if (stamp < 0 || log.length >= TAP_LOG_MAX) return;
    const nextLog = [...log, stamp];
    const next = replaySnap(deal, nextLog, stamp);
    setTaps(nextLog);
    const result = next.outcomes[next.outcomes.length - 1];
    if (result === "hit") {
      setFeedback({ kind: "hit", until: stamp + SNAP_FEEDBACK_MS, at: stamp });
      let streak = 0;
      for (let i = next.outcomes.length - 1; i >= 0; i--) {
        const o = next.outcomes[i];
        if (o === "ignored") continue;
        if (o !== "hit") break;
        streak += 1;
      }
      soundCue("snap.hit", 1 + Math.min(6, streak - 1) * 0.04);
    } else if (result === "wrong") {
      setFeedback({ kind: "wrong", until: stamp + SNAP_FEEDBACK_MS, at: stamp });
      soundCue("snap.wrong");
    }
    setT(clock());
  };

  tapRef.current = handleTap;
  const live = feedback && t < feedback.until ? feedback : null;
  const cur = top >= 0 ? deal.cards[top]! : null;
  const prev = top >= 1 ? deal.cards[top - 1]! : null;
  const match = snapMatches(deal);
  const cells = pipsNow.flatMap((kind, k): SnapMatchCell[] =>
    match[k] ? [kind === "caught" ? "caught" : kind === "miss" ? "miss" : "next"] : [],
  );
  const pair = over ? snapEndPair(deal, replay, taps) : null;
  if (pair) snapBoxPair.current = pair;
  const rule = end && pair ? pair.rule : shown.rule;

  return (
    <div
      className="snl-stage"
      data-stage-column="snap"
      data-snap-stage=""
      data-snap-rule={rule}
      data-snap-outcome={over ? (snapRunWon(replay) ? "win" : "loss") : ""}
    >
      <NoInstructions />
      <div className="snl-play" data-game-arena="tall">
        <div className="snl-fit">
          <SnapBanner rule={rule} fresh={shown.fresh && !end} gone={end?.phase === "box"} />
          <button
            type="button"
            className="snl-table"
            data-snap-table=""
            data-snap-tap=""
            data-feedback={live?.kind ?? ""}
            aria-label="Snap"
            disabled={locked || over}
            onPointerDown={handleTap}
          >
            {end && pair ? (
              <SnapRoundEnd key={end.phase} moment={end} pair={pair} hands={snapHands(deal, replay.caughtAt)} />
            ) : (
              <SnapTable prev={prev} cur={cur} turn={top} feedback={live?.kind ?? null} />
            )}
            <span data-board-finished={over ? "" : undefined} hidden />
          </button>
          <SnapStrip cells={cells} />
          <span className="snl-words" aria-live="polite">
            Caught {replay.caught} · Wrong {replay.wrong}
          </span>
          <span className="snl-words" data-snap-rule-text="">{SNAP_RULE_TEXT[shown.rule]}</span>
        </div>
      </div>
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The intro still: the three rules, a matching pair each on a strip of the table (fixed, identical every time). */
function SnapIntroExample() {
  const rows: { rule: SnapRule; a: SnapCard; b: SnapCard; text: string }[] = [
    { rule: SNAP_RULE_NUMBER, a: { r: 7, c: 2 }, b: { r: 7, c: 0 }, text: "Same number: tap" },
    { rule: SNAP_RULE_COLOUR, a: { r: 3, c: 1 }, b: { r: 8, c: 1 }, text: "Same colour: tap" },
    { rule: SNAP_RULE_TEN, a: { r: 4, c: 3 }, b: { r: 6, c: 0 }, text: "Add up to ten: tap" },
  ];
  return (
    <div className="snap-example" data-snap-example="">
      {rows.map((row) => (
        <div
          className="snap-example-row"
          key={row.rule}
          data-snap-rule={row.rule}
          style={{ ["--c" as string]: SNAP_RULE_RAIL[row.rule].hue } as CSSProperties}
        >
          <SnapStillPair a={row.a} b={row.b} />
          <span>
            <b className="snap-example-rule">{SNAP_RULE_RAIL[row.rule].name}</b>
            {row.text}
          </span>
        </div>
      ))}
    </div>
  );
}

/** What the reveal reads: the server's stored breakdown when the round has one, else the same replay from the answer. */
function snapRevealFigures(
  puzzle: SnapPuzzleData,
  myAnswer: string | null,
  extra: Record<string, unknown> | null | undefined,
) {
  const stored = extra?.["perCard"];
  if (Array.isArray(stored) && stored.length === puzzle.cards.length) {
    return {
      perCard: stored as (number | null)[],
      wrong: typeof extra?.["wrong"] === "number" ? (extra["wrong"] as number) : 0,
      wrongAt: Array.isArray(extra?.["wrongAt"]) ? (extra["wrongAt"] as number[]) : [],
    };
  }
  const log = myAnswer?.startsWith("log1:")
    ? decodeTapTimes(myAnswer, snapTimeLimitMs(puzzle)).times
    : [];
  const replay = replaySnap(puzzle, log);
  const match = snapMatches(puzzle);
  return {
    perCard: puzzle.cards.map((_, k): number | null => {
      const c = replay.caughtAt[k];
      if (c !== null && c !== undefined) return c - puzzle.at[k]!;
      return match[k] ? -1 : null;
    }),
    wrong: replay.wrong,
    wrongAt: log.filter((_, i) => replay.outcomes[i] === "wrong"),
  };
}

/** Each rule's mistakes over the run: its missed matches and the wrong taps made under it. */
function mistakesByRule(puzzle: SnapPuzzleData, perCard: readonly (number | null)[], wrongAt: readonly number[]) {
  return railRules(puzzle).map((rule) => ({
    rule,
    missed: perCard.filter((v, k) => v === -1 && snapRuleOf(puzzle, k) === rule).length,
    wrong: wrongAt.filter((t) => {
      const k = snapWindowIndex(puzzle, t);
      return k >= 0 && snapRuleOf(puzzle, k) === rule;
    }).length,
  }));
}

function SnapReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = snapDealOf(stored);
  if (!puzzle) return null;
  const { perCard, wrong, wrongAt } = snapRevealFigures(puzzle, myAnswer, myExtra);
  const agreed = (puzzle.snapRev ?? 1) >= SNAP_REV_AGREED;
  const fullMs = agreed ? SNAP_AGREED_SPEED_FULL_MS : SNAP_SPEED_FULL_MS;
  const goodMs = agreed ? 650 : 500;
  const matches = perCard.filter((v): v is number => v !== null);
  const reactions = matches.filter((v) => v >= 0);
  const missed = matches.length - reactions.length;
  const avg = reactions.length
    ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length)
    : null;
  return (
    <>
      <RevealNumbers
        testId="snap"
        items={[
          {
            id: "caught",
            label: "Caught",
            value: `${reactions.length} of ${matches.length}`,
            tone: "good",
          },
          { id: "avg", label: "Average", value: avg !== null ? `${avg} ms` : "—", tone: "gold" },
          {
            id: "missed",
            label: "Missed",
            value: missed,
            ...(missed > 0 ? { tone: "warn" as const } : {}),
          },
          {
            id: "wrong",
            label: "Wrong taps",
            value: wrong,
            ...(wrong > 0 ? { tone: "warn" as const } : { tone: "good" as const }),
          },
        ]}
      />
      {agreed && missed + wrong > 0 ? (
        <RevealPanel title="Mistakes by rule" testId="snap-rules">
          <RevealNumbers
            testId="snap-rules"
            items={mistakesByRule(puzzle, perCard, wrongAt).map((m) => ({
              id: `rule-${m.rule}`,
              label: `${SNAP_RULE_RAIL[m.rule].name}: ${m.missed} missed, ${m.wrong} wrong`,
              value: m.missed + m.wrong,
              tone: m.missed + m.wrong > 0 ? ("warn" as const) : ("good" as const),
            }))}
          />
        </RevealPanel>
      ) : null}
      {matches.length ? (
        <RevealPanel title="Each match" testId="snap">
          <RevealBars
            testId="snap"
            label="Your reactions"
            bars={matches.map((ms, i) =>
              ms < 0
                ? {
                    share: 0.06,
                    text: "Miss",
                    tone: "miss" as const,
                    label: `Match ${i + 1} - missed`,
                  }
                : {
                    share: 1 - Math.min(ms, 800) / 900,
                    text: `${ms}`,
                    tone:
                      (agreed ? ms <= fullMs : ms < fullMs)
                        ? ("gold" as const)
                        : ms < goodMs
                          ? ("good" as const)
                          : ("slow" as const),
                    label: `Match ${i + 1} - ${ms} ms`,
                  },
            )}
          />
          <RevealCaption>Taller is faster · gold {agreed ? "by" : "under"} {fullMs} ms</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

/**
 * Everything a PuzzleDefinition needs but key, category ("speed") and generate (`generateSnap(gameSeed(...))`), which the
 * second half adds beside the registry entry. `timeLimitMs` is the round's clock.
 */
/** Stage 12's shared finish in plain words: the matches caught ("18 of 21 matches"), from the same replay the server runs. */
function achieved(puzzle: unknown, answer: string): Achieved | null {
  const deal = snapDealOf(puzzle);
  if (!deal) return null;
  const log = answer?.startsWith("log1:")
    ? decodeTapTimes(answer, snapTimeLimitMs(deal)).times
    : [];
  const replay = replaySnap(deal, log);
  return count(replay.caught, snapMatches(deal).filter(Boolean).length, "matches");
}

export const snapPuzzleParts = {
  name: SNAP_NAME,
  timeLimitMs: SNAP_TIME_MS,
  /** Graded from the tap log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your reactions",
  achieved,
  IntroExample: SnapIntroExample,
  Stage: SnapStage,
  Reveal: SnapReveal,
  roundEnd: puzzleRoundEnd({
    // The finish rule read from the run's own replay (the server grades the same log); the run ends when the cards do.
    outcome: ({ puzzle, answer }): SpeedOutcome | null => {
      const deal = snapDealOf(puzzle);
      if (!deal) return null;
      const log = answer.startsWith("log1:") ? decodeTapTimes(answer, snapTimeLimitMs(deal)).times : [];
      const run = replaySnap(deal, log);
      const line = run.misses === 0 ? `All ${run.total} matches caught` : `${run.caught} of ${run.total} matches caught`;
      return snapRunWon(run)
        ? { result: "win", says: { line } }
        : { result: "loss", cause: "clock", says: { line, counts: [{ name: "False taps", text: String(run.wrong) }] } };
    },
    finishMs: { win: 3_800, loss: 3_600 },
    Box: SnapBox,
  }),
};

/** Snap's registry entry (the second half, Dec 2026). The deal is generate.server.ts's `generateSnap(gameSeed)`. */
export const snapPuzzle: PuzzleDefinition = {
  ...snapPuzzleParts,
  key: "snap",
  name: gameDisplayName("snap"),
  category: "speed",
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  generate: () => ({ type: "snap", snapRev: SNAP_REV_AGREED, cards: [], at: [], phases: [] }),
};

export { SnapStage, SnapReveal, SnapIntroExample };
