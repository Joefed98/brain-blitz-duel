/**
 * Trio's stage, reveal and intro example (Dec 2026, trioRev 1), the first half: written, unregistered. Nothing imports
 * this file until the second half adds Trio to the registry (see the PR body's list). It reads the stored deal through
 * the type guard `isTrioPuzzle`, so it needs no change to the PuzzleData union to compile, and the exports are shaped for
 * PuzzleDefinition (`trioPuzzleParts`: everything but key, category and generate).
 *
 * The cards are ours: three shapes (a bolt, a wedge, a crest), one to three of them, three colours and three fills
 * (solid, outline, double outline). Colour is never the only signal: the shape, the count and the fill carry the rest.
 *
 * The stage records every claim on the round clock ("log1:a.b.c@t,…"), walks them through the same `replayTrio` the
 * server grades with to draw the table, and submits the log when the clock ends or no trio is left to find.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import {
  TRIO_LOCK_MS,
  TRIO_LOG_MAX,
  TRIO_TIME_MS,
  TRIO_TABLE,
  decodeTrioClaims,
  encodeTrioClaims,
  findTrios,
  trioDealOf,
  replayTrio,
  trioDims,
  trioStart,
  trioTimeLimitMs,
  trioValues,
  type TrioClaim,
  type TrioPuzzleData,
} from "@/lib/duel/trio";
import { trioRule, trioScoreLines } from "@/lib/duel/standard/trioRules";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./trio.css";

export const TRIO_NAME = "Trio";

const SHAPE_NAMES = ["bolt", "wedge", "crest"] as const;
const COLOUR_NAMES = ["red", "violet", "cyan"] as const;
const FILL_NAMES = ["solid", "outline", "double outline"] as const;
/** Three colours from the player-colour tokens, far apart under colour-blind simulation. */
const COLOUR_VARS = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-7)"] as const;
/** Our own three shapes, on a 24 × 24 grid. */
const SHAPE_PATHS = ["M13 2 5 13h6l-1 9 9-12h-6z", "M12 3 22 21H2z", "M4 4h16v9c0 4-4 7-8 9-4-2-8-5-8-9z"] as const;

export function trioCardLabel(card: number): string {
  const [shape, colour, number, fill] = trioValues(card);
  return `${number + 1} ${COLOUR_NAMES[colour]} ${FILL_NAMES[fill]} ${SHAPE_NAMES[shape]}${number ? "s" : ""}`;
}

function Mark({ shape, colour, fill }: { shape: number; colour: number; fill: number }) {
  const d = SHAPE_PATHS[shape]!;
  const c = COLOUR_VARS[colour]!;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {fill === 0 ? <path d={d} fill={c} /> : <path d={d} fill="none" stroke={c} strokeWidth="2.4" strokeLinejoin="round" />}
      {fill === 2 ? <path d={d} fill="none" stroke={c} strokeWidth="1.6" strokeLinejoin="round" transform="translate(12 12) scale(0.5) translate(-12 -12)" /> : null}
    </svg>
  );
}

export function TrioCardFace({ card, selected = false, flash, onPick, index }: { card: number | null; selected?: boolean; flash?: "wrong" | "found" | undefined; onPick?: (() => void) | undefined; index?: number }) {
  if (card === null) return <div className="trio-card" data-empty="true" aria-hidden="true" />;
  const [shape, colour, number, fill] = trioValues(card);
  return (
    <button
      type="button"
      className="trio-card"
      data-selected={selected ? "true" : "false"}
      data-flash={flash ?? ""}
      data-trio-card={index ?? ""}
      aria-pressed={selected}
      aria-label={trioCardLabel(card)}
      onPointerDown={onPick}
    >
      {Array.from({ length: number + 1 }, (_, i) => (
        <Mark key={i} shape={shape} colour={colour} fill={fill} />
      ))}
    </button>
  );
}

function TrioStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = trioDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.deck.slice(0, 6).join(",")}` : "";
  const claims = useRef<TrioClaim[]>([]);
  const submitted = useRef("");
  const [claimCount, setClaimCount] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [flash, setFlash] = useState<{ slots: number[]; kind: "wrong" | "found"; until: number } | null>(null);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);

  useEffect(() => {
    claims.current = [];
    setClaimCount(0);
    setPicked([]);
    setFlash(null);
  }, [key]);

  useEffect(() => {
    let raf = 0;
    const frame = () => {
      setT(serverNow() - phaseStartedAt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt]);

  const replay = useMemo(
    () => (deal ? replayTrio(deal, claims.current) : null),
    [deal, claimCount], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const limit = deal ? trioTimeLimitMs(deal) : 0;
  const dims = deal ? trioDims(deal) : 4;
  const dry = !!replay && replay.state.table.every((c) => c === null || c === undefined) === false && findTrios(replay.state.table, dims).length === 0;

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeTrioClaims(claims.current));
  }, [claimCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // The clock ran out, or no trio is left to find: send the log once.
  useEffect(() => {
    if (!deal || locked || submitted.current === key || !(t >= limit || dry)) return;
    submitted.current = key;
    onSubmit(encodeTrioClaims(claims.current));
  }, [t, dry, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deal || !replay) return null;

  const over = t >= limit || dry;
  const lockedUntil = replay.lockedUntil;
  const lockLeft = Math.max(0, lockedUntil - t);
  const rule = trioRule(deal.level);

  const pick = (slot: number) => {
    if (locked || over || lockLeft > 0 || replay.state.table[slot] === null) return;
    const next = picked.includes(slot) ? picked.filter((s) => s !== slot) : [...picked, slot];
    if (next.length < 3) {
      setPicked(next);
      return;
    }
    // The third card claims: stamped on the round clock, never earlier than the claim before.
    const log = claims.current;
    const stamp = Math.max(Math.round(serverNow() - phaseStartedAt), log[log.length - 1]?.t ?? 0);
    if (log.length >= TRIO_LOG_MAX) return;
    const slots = [...next].sort((a, b) => a - b) as [number, number, number];
    const after = replayTrio(deal, [...log, { slots, t: stamp }]);
    claims.current = [...log, { slots, t: stamp }];
    setClaimCount(claims.current.length);
    setPicked([]);
    setFlash({ slots, kind: after.outcomes[after.outcomes.length - 1] === "found" ? "found" : "wrong", until: stamp + 600 });
  };
  const flashing = flash && t < flash.until ? flash : null;

  return (
    <div className="trio-stage" data-trio-stage="">
      <HudPills
        testId="trio"
        items={[
          { id: "found", label: "Trios", value: `${replay.found.length}/${rule.goal}`, tone: replay.found.length >= rule.goal ? "good" : "gold" },
          { id: "wrong", label: "Wrong", value: replay.wrongAt.length, ...(replay.wrongAt.length > 0 ? { tone: "warn" as const } : {}) },
        ]}
      />
      <div className="trio-table" data-trio-table="">
        {Array.from({ length: TRIO_TABLE }, (_, slot) => (
          <TrioCardFace
            key={slot}
            index={slot}
            card={replay.state.table[slot] ?? null}
            selected={picked.includes(slot)}
            flash={flashing?.slots.includes(slot) ? flashing.kind : undefined}
            onPick={() => pick(slot)}
          />
        ))}
      </div>
      <div className="trio-lock" data-locked={lockLeft > 0 ? "true" : "false"} data-trio-lock="" aria-live="polite">
        {dry ? "No trios left" : lockLeft > 0 ? `Not a trio. Locked ${Math.ceil(lockLeft / 1000)} s` : "Pick three cards"}
      </div>
    </div>
  );
}

/** A fixed example for the round intro: one trio (same shape, all different colours, all different numbers, same fill). */
/** card = shape + 3 colour + 9 number + 27 fill: shape 0 (bolt), colours 0/1/2, numbers 1/2/3, fill 0 (solid). */
export const TRIO_EXAMPLE_CARDS: readonly number[] = [0, 12, 24];

function TrioIntroExample() {
  const cards = TRIO_EXAMPLE_CARDS;
  return (
    <div className="trio-example" data-trio-example="">
      <div className="trio-table">
        {cards.map((c, i) => (
          <TrioCardFace key={i} card={c} index={i} selected />
        ))}
      </div>
      <span>A trio: the same shape and fill, all different colours, all different numbers.</span>
    </div>
  );
}

function TrioReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = trioDealOf(stored);
  if (!puzzle) return null;
  const rule = trioRule(puzzle.level);
  let foundAt = myExtra?.["foundAt"] as number[] | undefined;
  let wrongAt = myExtra?.["wrongAt"] as number[] | undefined;
  if (!Array.isArray(foundAt) || !Array.isArray(wrongAt)) {
    const log = myAnswer?.startsWith("log1:") ? decodeTrioClaims(myAnswer, trioTimeLimitMs(puzzle)).claims : [];
    const r = replayTrio(puzzle, log);
    foundAt = r.found.map((f) => f.t);
    wrongAt = r.wrongAt;
  }
  const goalAt = foundAt.length >= rule.goal ? foundAt[rule.goal - 1]! : null;
  const gaps = foundAt.map((t, i) => t - (foundAt![i - 1] ?? 0));
  const slowest = Math.max(1, ...gaps);
  return (
    <>
      <RevealNumbers
        testId="trio"
        items={[
          { id: "found", label: "Trios", value: foundAt.length, tone: foundAt.length >= rule.goal ? "good" : "gold" },
          { id: "goal", label: `Goal of ${rule.goal}`, value: goalAt !== null ? `${(goalAt / 1000).toFixed(1)} s` : "Not reached", ...(goalAt === null ? { tone: "warn" as const } : {}) },
          { id: "wrong", label: "Wrong claims", value: wrongAt.length, ...(wrongAt.length > 0 ? { tone: "warn" as const } : { tone: "good" as const }) },
        ]}
      />
      {foundAt.length ? (
        <RevealPanel title="Time to each trio" testId="trio">
          <RevealBars
            testId="trio"
            label="Your trios"
            bars={gaps.map((ms, i) => ({
              share: Math.max(0.06, 1 - ms / (slowest * 1.1)),
              text: `${(ms / 1000).toFixed(1)}`,
              tone: ms < 5_000 ? ("gold" as const) : ms < 9_000 ? ("good" as const) : ("slow" as const),
              label: `Trio ${i + 1} - ${(ms / 1000).toFixed(1)} s`,
            }))}
          />
          <RevealCaption>Taller is quicker · seconds since the one before</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

/** Everything a PuzzleDefinition needs but key, category ("pattern") and generate (`generateTrio(gameSeed(...), level)`). */
export const trioPuzzleParts = {
  name: TRIO_NAME,
  timeLimitMs: TRIO_TIME_MS,
  /** Graded from the claim log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your trios",
  instructions: {
    goal: "Find trios among the twelve cards.",
    how: [
      { action: "A trio is three cards", detail: "where shape, colour, number and fill are each all the same or all different." },
      { action: "Tap three cards.", detail: `A wrong claim locks the table for ${TRIO_LOCK_MS / 1000} s.` },
      { action: "Found cards are replaced.", detail: "Keep going after the goal." },
    ],
    score: trioScoreLines().join(" "),
  } satisfies PuzzleInstructions,
  IntroExample: TrioIntroExample,
  Stage: TrioStage,
  Reveal: TrioReveal,
};

export { TrioStage, TrioReveal, TrioIntroExample, trioStart };
export type { TrioPuzzleData };
