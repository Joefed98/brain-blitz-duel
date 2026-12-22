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
import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useStageState } from "@/lib/duel/stageState";
import { soundCue } from "@/lib/fx/soundCues";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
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

/** The three rules as the rail names them, each with its own colour (tokens only). */
const SNAP_RULE_RAIL: Record<
  SnapRule,
  { name: string; hue: string; hint: string; matched: string }
> = {
  [SNAP_RULE_NUMBER]: {
    name: "Number",
    hue: "var(--category-speed)",
    hint: "Tap when the number matches",
    matched: "The numbers matched",
  },
  [SNAP_RULE_COLOUR]: {
    name: "Colour",
    hue: "var(--category-attention)",
    hint: "Tap when the colour matches",
    matched: "The colours matched",
  },
  [SNAP_RULE_TEN]: {
    name: "Make 10",
    hue: "var(--jz-cyan)",
    hint: "Tap when the two add up to ten",
    matched: "They added up to ten",
  },
};
const SNAP_RULES: readonly SnapRule[] = [SNAP_RULE_NUMBER, SNAP_RULE_COLOUR, SNAP_RULE_TEN];

/** The rules a deal plays, in the rail's order (Easy has no Make 10). */
const railRules = (deal: SnapPuzzleData): readonly SnapRule[] =>
  deal.rules ? SNAP_RULES.filter((r) => deal.rules!.includes(r)) : SNAP_RULES;

/** Is rule `r` over by card `top`: no later block of the deal plays it (Expert's rules come back). */
function ruleOver(deal: SnapPuzzleData, r: SnapRule, top: number, shown: SnapRule): boolean {
  if (!deal.rules) return r < shown;
  return r !== shown && !deal.rules.some((rule, b) => {
    const end = deal.phases[b + 1] ?? deal.cards.length;
    return rule === r && end > Math.max(0, top);
  });
}

/** How long a catch's "334 ms" pop and a wrong tap's shake stay up (ms of round clock). */
const SNAP_FEEDBACK_MS = 700;
/** The finishes' lengths before the shared tally and the reveal (ms). */
const SNAP_WIN_MS = 1_400;
const SNAP_LOSS_MS = 1_000;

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

/** The loss card's cracks (drawn over the frozen card, its own size). */
function Cracks({ h }: { h: number }) {
  const w = h * 0.7;
  const d = (pts: [number, number][]) =>
    pts.map(([x, y], i) => `${i ? "L" : "M"}${(w * x).toFixed(1)} ${(h * y).toFixed(1)}`).join(" ");
  return (
    <svg className="snap-crack" viewBox={`0 0 ${w.toFixed(1)} ${h.toFixed(1)}`} aria-hidden="true">
      <g>
        <path
          d={d([
            [0.62, 0],
            [0.55, 0.16],
            [0.66, 0.28],
            [0.5, 0.44],
            [0.6, 0.58],
            [0.47, 0.74],
            [0.54, 1],
          ])}
        />
        <path
          d={d([
            [0.55, 0.16],
            [0.34, 0.22],
          ])}
        />
        <path
          d={d([
            [0.5, 0.44],
            [0.26, 0.5],
            [0.14, 0.6],
          ])}
        />
        <path
          d={d([
            [0.6, 0.58],
            [0.82, 0.66],
          ])}
        />
      </g>
    </svg>
  );
}

/** Where the pile sits on a table `w` × `h`: centred between the gauge and the hint. */
export function snapPileBox(w: number, h: number) {
  const ch = Math.max(80, Math.min(Math.round(h * 0.5), 270));
  const cw = ch * 0.7;
  const top = Math.round((h - 24 - 34 - ch) / 2 + 28);
  const px = w / 2 - cw / 2 + cw * 0.2;
  return { ch, cw, top, px };
}

/** The win's deck: the run's small cards, two rows to a stretch, every caught match lit gold. */
function WinDeck({
  puzzle,
  pips,
  w,
  h,
  avg,
}: {
  puzzle: SnapPuzzleData;
  pips: SnapPip[];
  w: number;
  h: number;
  avg: number | null;
}) {
  const cols = 10;
  // Two rows of ten to a stretch: three stretches for sixty cards, two for Easy's forty.
  const groups = Math.max(1, Math.ceil(puzzle.cards.length / 20));
  const rowCount = groups * 2;
  const gap = h < 420 ? 3 : 4;
  const ratio = h < 420 ? 1.22 : 1.36;
  const plateH = 84;
  // As wide as the table allows, but never taller than leaves the average's plate on the table (12 px above and below).
  const chFit = (h - 24 - 14 - plateH - rowCount * gap - (groups - 1) * (gap * 2 + 2)) / rowCount;
  const cw = Math.max(12, Math.min(Math.floor((w - 28 - gap * (cols - 1)) / cols), Math.floor(chFit / ratio)));
  const ch = Math.round(cw * ratio);
  const deckH = rowCount * ch + rowCount * gap + (groups - 1) * (gap * 2 + 2);
  const top = Math.max(14, Math.round((h - (deckH + 14 + plateH)) / 2));
  const rows: ReactNode[] = [];
  for (let g = 0; g < groups; g++)
    for (let r = 0; r < 2; r++)
      rows.push(
        <div
          className="snap-deck-row"
          key={`${g}-${r}`}
          style={{ gap, marginBottom: r ? (g < groups - 1 ? gap * 2 + 2 : 0) : gap }}
        >
          {Array.from({ length: cols }, (_, j) => {
            const k = g * 20 + r * 10 + j;
            const card = puzzle.cards[k];
            if (!card) return null;
            const kind = pips[k] === "caught" ? "caught" : pips[k] === "miss" ? "miss" : "plain";
            return (
              <div
                key={k}
                className="snap-mini"
                data-k={kind}
                style={
                  {
                    width: cw,
                    height: ch,
                    ["--snap-card-colour" as string]: COLOUR_VARS[card.c],
                    ["--mf" as string]: `${Math.round(cw * 0.5)}px`,
                    ["--ms" as string]: `${Math.round(cw * 0.36)}px`,
                  } as CSSProperties
                }
              >
                <b>{card.r}</b>
                <ColourMark colour={card.c} />
              </div>
            );
          })}
        </div>,
      );
  return (
    <>
      <div className="snap-deck" style={{ top }} data-snap-deck="">
        {rows}
      </div>
      <div className="snap-deckband" style={{ top, height: deckH }} />
      <div className="snap-avg" style={{ top: top + deckH + 14 }}>
        <b>
          {avg ?? "—"}
          {avg !== null ? <small>ms</small> : null}
        </b>
        <span>Average reaction</span>
      </div>
    </>
  );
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
    text: string;
    until: number;
    at: number;
  } | null>(null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const table = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 340, h: 420 });

  useBeforePaint(() => {
    const el = table.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [key]);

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

  // The finish on the board (the frame's WIN / LOSS): the deck lights up, or the missed card freezes red.
  useBoardFinish({
    // The loss is drawn on the board (the missed card frozen red), so it stands in for the shared tally.
    replacesTally: true,
    win: ({ reduced }) => {
      setFinish("win");
      soundCue("snap.finish");
      return reduced ? 240 : SNAP_WIN_MS;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("snap.fail");
      return reduced ? 240 : SNAP_LOSS_MS;
    },
  });

  const caughtSoFar = replay?.caught ?? 0;
  const lastReaction = (() => {
    if (!deal || !replay) return null;
    for (let k = deal.cards.length - 1; k >= 0; k--) {
      const c = replay.caughtAt[k];
      if (c !== null && c !== undefined) return c - deal.at[k]!;
    }
    return null;
  })();
  const total = deal ? snapMatches(deal).filter(Boolean).length : 0;
  const over = deal ? t >= runEnd : false;
  // The outcome the server will reach from the same log (the stage draws it at the end; the server's grade is the score).
  const finished = replay
    ? replay.misses <= SNAP_FINISH_MAX_MISSES && replay.wrong <= SNAP_FINISH_MAX_WRONG
    : false;
  const outcome: "win" | "loss" | null = finish ?? (over ? (finished ? "win" : "loss") : null);
  // A run that ends short of the finish draws its loss on the board (the missed card frozen red): the round's finish is
  // claimed for it, so the shared "Final tally" steps aside, as Flash does (one finish a round).
  const lossPlayed = useRef("");
  useEffect(() => {
    if (outcome !== "loss" || finish || !deal || lossPlayed.current === key) return;
    lossPlayed.current = key;
    claimFinishMoment("snap", SNAP_LOSS_MS);
    soundCue("snap.fail");
  }, [outcome, finish, deal, key]);
  const top = deal ? snapCardIndexAt(deal, t) : -1;
  const shown = deal
    ? snapShownRule(deal, t)
    : { rule: SNAP_RULE_NUMBER as SnapRule, fresh: false };
  const pausing = !!deal && shown.fresh && top >= 0 && shown.rule !== snapRuleOf(deal, top);
  const rail = SNAP_RULE_RAIL[shown.rule];
  const reactions = replay ? replay.reactions : [];
  const avg = reactions.length
    ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length)
    : null;
  const missedNow = pipsNow.filter((k) => k === "miss").length;
  const gap =
    deal && top >= 0
      ? snapGapOf(deal, top)
      : deal
        ? snapGapOf(deal, 0)
        : 0;

  const figure = !deal
    ? null
    : outcome === "win"
      ? {
          value: caughtSoFar,
          unit: `of ${total} matches`,
          sub: `${plural(replay?.wrong ?? 0, "wrong tap")} · ${missedNow} missed`,
          tone: "gold" as const,
        }
      : outcome === "loss"
        ? {
            value: caughtSoFar,
            unit: missedNow ? `${missedNow} missed` : `${plural(replay?.wrong ?? 0, "wrong tap")}`,
            sub: `of ${total} matches · ${missedNow > SNAP_FINISH_MAX_MISSES ? "they got away" : "too many wrong taps"}`,
            tone: "warn" as const,
          }
        : {
            value: caughtSoFar,
            ...(lastReaction !== null ? { unit: `${lastReaction} ms` } : {}),
            sub: pausing
              ? `new rule coming · ${rail.name}`
              : `of ${total} matches · ${(gap / 1000).toFixed(1)} s a card`,
          };
  const inSlot = useFrameFigure(figure);
  const frameOn = usePuzzleFrameOn();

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
      const k = next.caughtAt.findIndex((c) => c === stamp);
      const ms = k >= 0 ? stamp - deal.at[k]! : 0;
      setFeedback({ kind: "hit", text: `${ms} ms`, until: stamp + SNAP_FEEDBACK_MS, at: stamp });
      let streak = 0;
      for (let i = next.outcomes.length - 1; i >= 0; i--) {
        const o = next.outcomes[i];
        if (o === "ignored") continue;
        if (o !== "hit") break;
        streak += 1;
      }
      soundCue("snap.hit", 1 + Math.min(6, streak - 1) * 0.04);
    } else if (result === "wrong") {
      setFeedback({ kind: "wrong", text: "Wrong tap", until: stamp + SNAP_FEEDBACK_MS, at: stamp });
      soundCue("snap.wrong");
    }
    setT(clock());
  };

  tapRef.current = handleTap;
  const live = feedback && t < feedback.until ? feedback : null;
  const box = snapPileBox(size.w, size.h);
  const cur = top >= 0 ? deal.cards[top]! : null;
  const prev = top >= 1 ? deal.cards[top - 1]! : null;
  const hitNow =
    live?.kind === "hit" &&
    top >= 0 &&
    replay.caughtAt[top] !== null &&
    replay.caughtAt[top] !== undefined;
  const fast = top >= 0 && gap <= 850;
  const ruleOn = outcome === "win" ? 3 : pausing ? -1 : shown.rule;
  // The loss card: the last match that got away (or, with none missed, the last wrong tap's card).
  const lossIdx = (() => {
    if (outcome !== "loss") return -1;
    const miss = pipsNow.lastIndexOf("miss");
    if (miss >= 1) return miss;
    for (let i = replay.outcomes.length - 1; i >= 0; i--) {
      if (replay.outcomes[i] !== "wrong") continue;
      const k = snapWindowIndex(deal, taps[i]!);
      if (k >= 1) return k;
    }
    return top;
  })();
  const tableRule =
    outcome === "loss" && lossIdx >= 0
      ? snapRuleOf(deal, lossIdx)
      : outcome === "win"
        ? snapRuleOf(deal, deal.cards.length - 1)
        : shown.rule;
  const tint = SNAP_RULE_RAIL[tableRule].hue;
  const tableStyle = { ["--snap-glow" as string]: tint } as CSSProperties;

  return (
    <div
      className="snap-stage"
      data-stage-column="snap"
      data-frame={frameOn ? "" : undefined}
      data-snap-stage=""
      data-snap-rule={shown.rule}
      data-snap-outcome={outcome ?? ""}
    >
      {/* The board is the rail and the table together, so the frame keeps its tray gap above the rail too. */}
      <div className="snap-board" data-game-arena="tall">
        <div className="snap-rail" data-snap-rail="" role="list" aria-label="Rules">
          {railRules(deal).map((r) => {
            const on = ruleOn === 3 || r === ruleOn || (pausing && r === shown.rule);
            const done = !on && ruleOver(deal, r, top, shown.rule);
            return (
              <div
                key={r}
                role="listitem"
                className="snap-rl"
                style={{ ["--c" as string]: SNAP_RULE_RAIL[r].hue } as CSSProperties}
                data-on={on ? "" : undefined}
                data-done={done ? "" : undefined}
                data-sweep={pausing && r === shown.rule ? "" : undefined}
              >
                <i />
                {SNAP_RULE_RAIL[r].name}
                {shown.fresh && r === shown.rule && !outcome && top < 0 ? <em>New</em> : null}
              </div>
            );
          })}
        </div>
        {!inSlot ? (
          <div className="snap-twin" data-figure-twin="" aria-live="polite">
            Caught {caughtSoFar} · Wrong {replay.wrong}
          </div>
        ) : null}
        <div
          ref={table}
          className="snap-table"
          data-snap-table=""
          style={tableStyle}
          data-sweep={pausing ? "" : undefined}
        >
          <div className="snap-felt" />
          {pausing ? (
            <div
              key={`sweep-${shown.rule}`}
              className="snap-felt snap-felt-fresh"
              style={{ ["--snap-glow" as string]: rail.hue } as CSSProperties}
            />
          ) : null}
          {pausing ? (
            <div
              key={`band-${shown.rule}`}
              className="snap-sweep"
              style={{ ["--snap-glow" as string]: rail.hue } as CSSProperties}
            />
          ) : null}
          {outcome === "win" ? (
            <WinDeck puzzle={deal} pips={pipsNow} w={size.w} h={size.h} avg={avg} />
          ) : (
            <>
              <div className="snap-gauge" data-snap-gauge="" aria-hidden="true">
                {Array.from({ length: Math.ceil(pipsNow.length / 20) }, (_, g) => g).map((g) => (
                  <div key={g}>
                    {pipsNow.slice(g * 20, g * 20 + 20).map((kind, j) => (
                      <u
                        key={j}
                        data-k={outcome === "loss" && g * 20 + j === lossIdx ? "cur" : kind}
                      />
                    ))}
                  </div>
                ))}
              </div>
              {outcome === "loss" && lossIdx >= 0 ? (
                <>
                  <div className="snap-pile">
                    {lossIdx >= 1 ? (
                      <TableCard
                        card={deal.cards[lossIdx - 1]!}
                        h={box.ch * 0.86}
                        x={box.px - box.cw * 0.42}
                        y={box.top + box.ch * 0.1}
                        rot={-7}
                        cls="prev"
                      />
                    ) : null}
                    <TableCard
                      card={deal.cards[lossIdx]!}
                      h={box.ch}
                      x={box.px + box.cw * 0.06}
                      y={box.top}
                      rot={2.5}
                      cls="cur frozen"
                    >
                      <Cracks h={box.ch} />
                    </TableCard>
                  </div>
                  <div
                    className="snap-cap"
                    style={{ top: box.top + box.ch + 16 }}
                    data-snap-loss=""
                  >
                    <b>{pipsNow[lossIdx] === "miss" ? "Missed it" : "Wrong tap"}</b>
                    <span>
                      {pipsNow[lossIdx] === "miss"
                        ? SNAP_RULE_RAIL[snapRuleOf(deal, lossIdx)].matched
                        : "Those two didn't match"}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="snap-pile" key={`pile-${top}`}>
                    {prev ? (
                      <TableCard
                        card={prev}
                        h={box.ch * 0.86}
                        x={box.px - box.cw * 0.42}
                        y={box.top + box.ch * 0.1}
                        rot={-7}
                        cls="prev"
                      />
                    ) : null}
                    {cur ? (
                      <TableCard
                        card={cur}
                        h={box.ch}
                        x={box.px + box.cw * 0.06}
                        y={box.top}
                        rot={2.5}
                        cls={`cur${hitNow ? " hit" : ""}${live?.kind === "wrong" ? " wrong" : ""}`}
                      />
                    ) : (
                      <div
                        className="snap-sc snap-sc-back"
                        style={
                          {
                            ["--ch" as string]: `${box.ch}px`,
                            ["--cw" as string]: `${(box.ch * 0.7).toFixed(1)}px`,
                            left: box.px + box.cw * 0.06,
                            top: box.top,
                          } as CSSProperties
                        }
                        aria-label="No card yet"
                      />
                    )}
                  </div>
                  {fast && !pausing ? (
                    <div
                      className="snap-streaks"
                      style={{ top: box.top, height: box.ch }}
                      aria-hidden="true"
                    >
                      {[0.16, 0.34, 0.52, 0.7].map((f, i) => (
                        <u
                          key={i}
                          style={{
                            left: Math.round(size.w / 2 - box.cw * 0.95 - i * 6),
                            top: Math.round(box.ch * f),
                            width: 46 + i * 6,
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                  {live ? (
                    <div
                      key={live.at}
                      className="snap-pop"
                      data-kind={live.kind}
                      style={{
                        left: Math.round(size.w / 2 + box.cw * 0.26),
                        top: Math.round(box.top - 30),
                      }}
                    >
                      {live.text}
                    </div>
                  ) : null}
                  {shown.rule === SNAP_RULE_TEN &&
                  !pausing &&
                  prev &&
                  cur &&
                  snapRuleOf(deal, top) === SNAP_RULE_TEN &&
                  !deal.phases.includes(top) ? (
                    <div className="snap-sum" style={{ top: Math.round(box.top + box.ch + 14) }}>
                      {prev.r} + {cur.r} = {prev.r + cur.r}
                    </div>
                  ) : null}
                  <div className="snap-hint" data-snap-rule-text="">
                    {pausing ? SNAP_RULE_TEXT[shown.rule] : SNAP_RULE_TEXT[shown.rule]}
                  </div>
                </>
              )}
            </>
          )}
          <div className="snap-edge" />
          <span data-board-finished={outcome ? "" : undefined} hidden />
        </div>
      </div>
      <div className="snap-controls" data-game-controls="tap">
        <button
          type="button"
          className="snap-tap"
          data-snap-tap=""
          data-feedback={live?.kind ?? ""}
          data-off={over || locked ? "" : undefined}
          disabled={locked || over}
          onPointerDown={handleTap}
        >
          <b>{over ? "Done" : "Tap"}</b>
          <span>
            {over
              ? outcome === "win"
                ? "Round complete"
                : "Round over"
              : pausing
                ? "cards pause for a moment"
                : "when it matches"}
          </span>
        </button>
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
          <div className="snap-example-pair">
            <TableCard card={row.a} h={52} x={2} y={10} rot={-7} cls="prev" />
            <TableCard card={row.b} h={60} x={34} y={2} rot={2.5} cls="cur" />
          </div>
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
