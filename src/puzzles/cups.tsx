/**
 * Three Cups' stage, reveal and intro example (Dec 2026, cupsRev 1), the first half: written, unregistered. Nothing
 * imports this file until the second half adds Three Cups to the registry (see the PR body's list). It reads the stored
 * run through the type guard `cupsDealOf`, so it needs no change to the PuzzleData union to compile, and the exports are
 * shaped for PuzzleDefinition (`cupsPuzzleParts`: everything but key, category and generate).
 *
 * Each round the charge shows under its cup, the cups drop and swap (the stored moves, drawn by `cupsPoses`), then the
 * cups wait for a pick: a tap on a cup (or keys 1–5 on a computer) logs its slot on the round clock. The stage walks its
 * own log through the same `replayCups` the server grades with, so it knows the round, the phase and the result at every
 * moment, and it submits the log once the last round is settled. The phone never sends a score.
 *
 * Later (not built here): a room / TV mode where a wrong pick knocks you out.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  CUPS_LOG_MAX,
  CUPS_LOWER_MS,
  CUPS_SHOW_MS,
  cupsDealOf,
  cupsPoses,
  cupsShuffleMs,
  cupsTimeLimitMs,
  decodeCupsLog,
  encodeCupsLog,
  replayCups,
  type CupPose,
  type CupsPick,
  type CupsPuzzleData,
  type CupsRound,
} from "@/lib/duel/cups";
import { cupsLevelOf } from "@/lib/duel/cupsLevels";
import { cupsScoreLines } from "@/lib/duel/standard/cupsRules";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealCaption, RevealNumbers, RevealPanel, RevealPips, type PipState } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./cups.css";

export const CUPS_NAME = "Three Cups";

/** How far a cup lifts off the table to show the charge, and the swap arcs' height, as a share of the cup's height. */
const LIFT_SHOW = 0.85;

type Tone = "good" | "warn" | null;

/** One cup, drawn in SVG: a ribbed cup with a rim, upside down on the table. */
function CupArt() {
  return (
    <svg className="cups-cup-art" viewBox="0 0 80 90" aria-hidden="true">
      <path className="cups-cup-body" d="M14 84 L22 10 Q40 2 58 10 L66 84 Z" />
      <path className="cups-cup-rib" d="M20 30 Q40 24 60 30 M18 52 Q40 46 62 52" />
      <rect className="cups-cup-rim" x="8" y="80" width="64" height="9" rx="4" />
    </svg>
  );
}

/** The charge: a gold bolt in a glow, sitting on the table. */
function ChargeArt() {
  return (
    <svg className="cups-charge-art" viewBox="0 0 40 40" aria-hidden="true">
      <circle className="cups-charge-glow" cx="20" cy="20" r="18" />
      <path className="cups-charge-bolt" d="M23 3 L10 23 L19 23 L16 37 L30 15 L21 15 Z" />
    </svg>
  );
}

/**
 * The table: `cups` cups at their poses (cup i is the cup that began the round in slot i). `raised` lifts cups off the
 * table by a share (0–1); the charge sits under cup `chargeCup` (null: not drawn). A tap on a cup picks the slot it
 * stands in, when `onPick` is given.
 */
export function CupsTable({
  cups,
  poses,
  raised,
  chargeCup,
  tones,
  onPick,
}: {
  cups: number;
  poses: readonly CupPose[];
  raised: ReadonlyMap<number, number>;
  chargeCup: number | null;
  tones?: ReadonlyMap<number, Tone>;
  onPick?: ((slot: number) => void) | undefined;
}) {
  const x = (slot: number) => `${((slot + 0.5) / cups) * 100}%`;
  const charge = chargeCup !== null ? poses[chargeCup] : undefined;
  return (
    <div className="cups-table" data-cups-table="" data-cups={cups}>
      <div className="cups-felt" />
      {charge ? (
        <div className="cups-charge" data-cups-charge="" style={{ left: x(charge.slot) }}>
          <ChargeArt />
        </div>
      ) : null}
      {poses.map((pose, cup) => {
        const slot = Math.round(pose.slot);
        const up = raised.get(cup) ?? 0;
        const tone = tones?.get(cup) ?? null;
        return (
          <button
            key={cup}
            type="button"
            className="cups-cup"
            data-cups-cup={cup}
            data-slot={slot}
            data-tone={tone ?? "none"}
            data-raised={up > 0 ? "true" : "false"}
            disabled={!onPick}
            aria-label={`Cup ${slot + 1}`}
            style={{
              left: x(pose.slot),
              width: `${Math.min(30, 84 / cups)}%`,
              transform: `translate(-50%, calc(${pose.lift * 38}% - ${up * LIFT_SHOW * 100}%))`,
              zIndex: pose.lift < 0 ? 1 : 3,
            }}
            onPointerDown={onPick ? () => onPick(slot) : undefined}
          >
            <CupArt />
          </button>
        );
      })}
    </div>
  );
}

/** The table at round-clock `t` of a round that started at `startMs` (display only). */
function tableAt(round: CupsRound, startMs: number, t: number): { poses: CupPose[]; raised: Map<number, number>; charge: number | null } {
  const raised = new Map<number, number>();
  const into = t - startMs;
  const shuffleFrom = CUPS_SHOW_MS + CUPS_LOWER_MS;
  if (into < shuffleFrom) {
    const poses = cupsPoses(round, 0);
    const lift = into < CUPS_SHOW_MS ? Math.min(1, into / 250) : Math.max(0, 1 - (into - CUPS_SHOW_MS) / CUPS_LOWER_MS);
    raised.set(round.start, lift);
    return { poses, raised, charge: round.start };
  }
  return { poses: cupsPoses(round, Math.min(into - shuffleFrom, cupsShuffleMs(round) + 1)), raised, charge: null };
}

function CupsStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = cupsDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.rounds.length}:${deal.rounds.map((r) => r.start).join("")}` : "";
  const log = useRef<CupsPick[]>([]);
  const submitted = useRef("");
  const [logVersion, setLogVersion] = useState(0);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);

  useEffect(() => {
    log.current = [];
    setLogVersion((v) => v + 1);
  }, [key]);

  // A frame-accurate local clock, so the cups move smoothly.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      setT(serverNow() - phaseStartedAt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt]);

  const limit = deal ? cupsTimeLimitMs(deal) : 0;
  const now = Math.min(t, limit);
  const replay = useMemo(() => (deal ? replayCups(deal, log.current, now) : null), [deal, logVersion, now]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeCupsLog(log.current));
  }, [logVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const over = !!replay && (replay.complete || t >= limit);
  // The last round settled, or the buzzer: send the log once.
  useEffect(() => {
    if (!deal || locked || !over || submitted.current === key) return;
    submitted.current = key;
    onSubmit(encodeCupsLog(log.current));
  }, [over, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (slot: number) => {
    if (!deal || !replay || locked || over || replay.live.phase !== "pick" || log.current.length >= CUPS_LOG_MAX) return;
    const at = Math.max(Math.round(serverNow() - phaseStartedAt), log.current[log.current.length - 1]?.t ?? 0);
    if (at < replay.live.openMs || at > replay.live.closeMs) return;
    log.current = [...log.current, { slot, t: at }];
    setLogVersion((v) => v + 1);
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !/^[1-5]$/.test(e.key)) return;
      e.preventDefault();
      pick(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deal || !replay) return null;

  const live = replay.live;
  const settled = replay.rounds[replay.rounds.length - 1];
  const showingResult = live.phase === "result" || live.phase === "done";
  const roundIndex = showingResult && settled ? replay.rounds.length - 1 : Math.min(live.round, deal.rounds.length - 1);
  const round = deal.rounds[roundIndex]!;
  let view: { poses: CupPose[]; raised: Map<number, number>; charge: number | null; tones?: Map<number, Tone> };
  if (showingResult && settled) {
    // The result: the cups as they stopped, your cup and the charge's lifted.
    const poses = cupsPoses(round, cupsShuffleMs(round) + 1);
    const cupIn = (slot: number) => poses.findIndex((p) => Math.round(p.slot) === slot);
    const raised = new Map<number, number>();
    const tones = new Map<number, Tone>();
    const answerCup = cupIn(settled.answer);
    raised.set(answerCup, 1);
    tones.set(answerCup, "good");
    if (settled.pick !== null && settled.pick !== settled.answer) {
      raised.set(cupIn(settled.pick), 1);
      tones.set(cupIn(settled.pick), "warn");
    }
    view = { poses, raised, charge: answerCup, tones };
  } else if (live.phase === "intro") {
    view = { poses: cupsPoses(round, 0), raised: new Map(), charge: null };
  } else {
    view = tableAt(round, live.startMs, now);
  }
  const errors = replay.wrong + replay.missed;
  const hint =
    live.phase === "intro"
      ? "Watch the charge"
      : live.phase === "show"
        ? "The charge is under this cup"
        : live.phase === "lower" || live.phase === "shuffle"
          ? "Keep your eye on it…"
          : live.phase === "pick"
            ? "Which cup? Tap it"
            : settled
              ? settled.correct
                ? "Right!"
                : settled.pick === null
                  ? "Too slow: it was here"
                  : "Wrong: it was here"
              : "";
  const extraCup = roundIndex > 0 && round.cups > deal.rounds[roundIndex - 1]!.cups && !showingResult && live.phase !== "pick";
  return (
    <div className="cups-stage" data-cups-stage="" data-phase={live.phase} data-level={deal.level ?? "normal"}>
      <HudPills
        testId="cups"
        items={[
          { id: "round", label: "Round", value: `${Math.min(roundIndex + 1, deal.rounds.length)}/${deal.rounds.length}` },
          { id: "right", label: "Right", value: replay.correct, tone: "good" as const },
          { id: "errors", label: "Misses", value: `${errors}/${deal.allowedErrors}`, ...(errors > deal.allowedErrors ? { tone: "warn" as const } : {}) },
        ]}
      />
      <div className="cups-view">
        {extraCup ? (
          <p className="cups-banner" data-cups-banner="">
            {round.cups === 4 ? "A 4th cup!" : "A 5th cup!"}
          </p>
        ) : null}
        <CupsTable cups={round.cups} poses={view.poses} raised={view.raised} chargeCup={view.charge} {...(view.tones ? { tones: view.tones } : {})} onPick={live.phase === "pick" && !locked && !over ? pick : undefined} />
      </div>
      <p className="cups-hint" data-cups-hint="" data-tone={showingResult && settled ? (settled.correct ? "good" : "warn") : "none"}>
        {hint}
      </p>
    </div>
  );
}

/** A fixed example for the round intro: three cups, the middle one lifted over the charge, the outer two swapping. */
function CupsIntroExample() {
  const round: CupsRound = { cups: 3, start: 1, swapMs: 500, moves: [[0, 2, 0]] };
  const poses = cupsPoses(round, 250);
  return (
    <div className="cups-example" data-cups-example="">
      <CupsTable cups={3} poses={poses} raised={new Map([[1, 1]])} chargeCup={1} />
      <p>Watch the charge go under a cup. Follow that cup through the swaps, then tap it.</p>
    </div>
  );
}

/** What the reveal reads: the server's stored breakdown when the round has one, else the same replay from the answer. */
function cupsRevealFigures(puzzle: CupsPuzzleData, myAnswer: string | null, extra: Record<string, unknown> | null | undefined) {
  if (extra && Array.isArray(extra["picks"])) {
    const picks = extra["picks"] as { cups: number; pick: number | null; answer: number; ms: number | null }[];
    return { picks, correct: Number(extra["correct"] ?? 0), wrong: Number(extra["wrong"] ?? 0), missed: Number(extra["missed"] ?? 0) };
  }
  const limit = cupsTimeLimitMs(puzzle);
  const r = replayCups(puzzle, myAnswer ? decodeCupsLog(myAnswer, limit).picks : [], limit);
  return {
    picks: r.rounds.map((x, i) => ({ cups: puzzle.rounds[i]!.cups, pick: x.pick, answer: x.answer, ms: x.pickMs === null ? null : x.pickMs - x.openMs })),
    correct: r.correct,
    wrong: r.wrong,
    missed: r.missed,
  };
}

function CupsReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = cupsDealOf(stored);
  if (!puzzle) return null;
  const f = cupsRevealFigures(puzzle, myAnswer, myExtra);
  const timed = f.picks.filter((p) => p.ms !== null && p.pick === p.answer).map((p) => p.ms!);
  const avg = timed.length ? Math.round(timed.reduce((a, b) => a + b, 0) / timed.length) : null;
  const pips: PipState[] = puzzle.rounds.map((_, i) => {
    const p = f.picks[i];
    if (!p) return "empty";
    return p.pick === null ? "miss" : p.pick === p.answer ? "hit" : "wrong";
  });
  return (
    <>
      <RevealNumbers
        testId="cups"
        items={[
          { id: "right", label: "Right", value: `${f.correct} of ${puzzle.rounds.length}`, tone: "gold" },
          { id: "wrong", label: "Wrong", value: f.wrong, tone: f.wrong ? "warn" : "good" },
          { id: "missed", label: "Missed", value: f.missed, ...(f.missed ? { tone: "warn" as const } : {}) },
          avg !== null ? { id: "pick", label: "Pick time", value: `${(avg / 1000).toFixed(2)} s` } : null,
        ]}
      />
      <RevealPanel title="Each round" testId="cups">
        <RevealPips testId="cups" label="Your picks, round by round" pips={pips} groups={4} />
        <RevealCaption>{`${cupsLevelOf(puzzle.level).fourthFrom !== null ? "More cups and faster swaps each round" : "Faster swaps each round"} · same shuffles for everyone`}</RevealCaption>
      </RevealPanel>
    </>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("cups"), category ("attention") and generate
 * (`generateCups(gameSeed(...), level)`), which the second half adds beside the registry entry. `timeLimitMs` is Normal's
 * longest run; each stored run carries its own.
 */
export const cupsPuzzleParts = {
  name: CUPS_NAME,
  timeLimitMs: 125_000,
  /** Graded from the pick log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your picks",
  instructions: {
    goal: "Follow the charge under the cups and pick the right one, round after round.",
    how: [
      { action: "Watch the charge", detail: "go under a cup, then follow that cup as the cups swap." },
      { action: "Tap the cup", detail: "when they stop. Quick picks score more." },
      { action: "Faster each round,", detail: "with a 4th and then a 5th cup, and a few fake swaps." },
      { action: "Same shuffles", detail: "for everyone.", helpOnly: true },
    ],
    score: cupsScoreLines(cupsLevelOf(null).allowedErrors).join(" "),
  } satisfies PuzzleInstructions,
  IntroExample: CupsIntroExample,
  Stage: CupsStage,
  Reveal: CupsReveal,
};

export { CupsStage, CupsReveal, CupsIntroExample };
