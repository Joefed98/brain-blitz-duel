/**
 * Three Cups (Attention, Dec 2026, cupsRev 1): the stage, the reveal and the intro picture.
 *
 * Each round the charge shows under its cup, the cups drop and swap (the stored moves, placed by `cupsPoses`), then the
 * cups wait for a pick: a tap on a cup (or keys 1–5 on a computer) logs its slot on the round clock. The stage walks its
 * own log through the same `replayCups` the server grades with, so it knows the round, the phase and the result at every
 * moment, and it submits the log once the last round is settled or the misses run out. The phone never sends a score.
 *
 * The look is Joe's signed December 2026 picture ("Centre stage"): the whole play area is the stage (cupsTable.ts), with
 * the twelve shuffles as lamps along the top and the pick's five seconds on a dial at the table's far edge. The run ends in
 * its own finish (src/lib/roundEnd) and its performance box, a footlit slate drawn in by a cane (cupsBox.tsx).
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { cupsLine } from "@/components/puzzles/attention/signedLines";
import { useShownRef } from "@/lib/duel/stageState";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { LooksStage } from "@/components/puzzles/attention/LooksStage";
import { looksEndMoving, looksEndSeconds, step, useLooksEnd } from "@/components/puzzles/attention/looksEnd";
import { RevealCaption, RevealNumbers, RevealPanel, RevealPips, type PipState } from "@/components/puzzles/SpeedRevealKit";
import { Button } from "@/design/components/Button";
import { canvasRatio } from "@/lib/battery";
import { serverNow } from "@/lib/duel/clock";
import {
  CUPS_LOG_MAX,
  CUPS_LOWER_MS,
  CUPS_SHOW_MS,
  cupsAnswerOf,
  cupsDealOf,
  cupsHeatOf,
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
  type CupsRoundResult,
} from "@/lib/duel/cups";
import { cupsHardestMiss, cupsPlay, cupsSlowed } from "@/lib/duel/attentionPlay/threeCups";
import { cupsInstructions } from "@/lib/duel/cupsText";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { SoundId } from "@/lib/fx/manifest";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { playGameCue } from "@/lib/sound";
import { CupsBox, showCupsRun } from "./cupsBox";
import { cupsTable, cupsTableArt, cupsTableX, drawCupsTable, type TableCup, type TablePicture } from "./cupsTable";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./cups.css";

/** The finishes' lengths (ms): the signed win and loss. */
const FINISH_MS = { win: 3_900, loss: 3_500 } as const;
/** A result's cups lift over this long (ms). */
const RESULT_LIFT_MS = 400;

/** A moment's own sound (src/lib/fx/manifest.ts, docs/sound-cues/three-cups.md). */
function cupsSound(cue: SoundId, volume = 0.7): void {
  playGameCue(cue, volume);
}

/* ================================ The board ================================ */

/**
 * The table, `w` × `h`, with `cups` cups as `picture` draws them; a tap on a cup's column picks its slot when `onPick`
 * is given (one transparent button a slot over the drawing, so a tap and keys 1–5 reach the same slots).
 */
function CupsBoard({ w, h, cups, picture, onPick, arena }: { w: number; h: number; cups: number; picture: TablePicture; onPick?: ((slot: number) => void) | undefined; arena?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ratio = typeof window === "undefined" ? 1 : canvasRatio();
  const g = useMemo(() => cupsTable(w, h, cups), [w, h, cups]);
  const art = useMemo(() => cupsTableArt(g, ratio), [g, ratio]);
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dw = Math.max(1, Math.round(w * ratio));
    const dh = Math.max(1, Math.round(h * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawCupsTable(ctx, g, ratio, art, picture);
  });
  const col = g.gap * g.k;
  return (
    <div className="cups-board" data-game-arena={arena ? "cups" : undefined} data-cups-table="" data-cups={cups} style={{ width: w, height: h }}>
      <canvas ref={canvas} className="cups-canvas" style={{ width: w, height: h }} aria-hidden="true" />
      {picture.charge ? <i className="cups-marker" data-cups-charge={Math.round(picture.charge.slot)} aria-hidden="true" /> : null}
      {Array.from({ length: cups }, (_, slot) => (
        <button
          key={slot}
          type="button"
          className="cups-hit"
          data-cups-cup={slot}
          data-slot={slot}
          data-raised={picture.cups.some((c) => Math.round(c.slot) === slot && (c.up || c.raise > 0)) ? "true" : "false"}
          disabled={!onPick}
          aria-label={`Cup ${slot + 1}`}
          style={{ left: cupsTableX(g, slot) * g.k - col / 2, width: col, top: (g.base - g.cupH - 40) * g.k, height: (g.cupH + 100) * g.k }}
          onPointerDown={onPick ? () => onPick(slot) : undefined}
        />
      ))}
    </div>
  );
}

/** The cup standing in `slot` once a round's moves are done. */
function cupInSlot(poses: readonly CupPose[], slot: number): number {
  return poses.findIndex((p) => Math.round(p.slot) === slot);
}

const settledPoses = (round: CupsRound) => cupsPoses(round, cupsShuffleMs(round) + 1);
const rest = (round: CupsRound): TableCup[] => settledPoses(round).map((p) => ({ slot: p.slot, arc: 0, raise: 0 }));

/** A settled round's result as drawn: the cups as they stopped; your cup lifts on nothing, or on the charge. */
function resultPicture(round: CupsRound, settled: Pick<CupsRoundResult, "pick" | "answer" | "correct">, since: number, t: number): TablePicture {
  const poses = settledPoses(round);
  const cups = rest(round);
  const up = step(since, 0, RESULT_LIFT_MS);
  const right = cupInSlot(poses, settled.answer);
  if (!settled.correct && settled.pick !== null) {
    const mine = cupInSlot(poses, settled.pick);
    cups[mine] = { ...cups[mine]!, raise: 0.6 * up, up: true };
  }
  cups[right] = { ...cups[right]!, raise: up, up: true };
  return { cups, charge: { slot: settled.answer }, t };
}

/** The table `into` ms into a round (show, lower, shuffle, pick; display only). */
function playPicture(round: CupsRound, into: number, t: number, showMs = CUPS_SHOW_MS, lowerMs = CUPS_LOWER_MS): TablePicture {
  const shuffleFrom = showMs + lowerMs;
  if (into < shuffleFrom) {
    const cups = cupsPoses(round, 0).map((p): TableCup => ({ slot: p.slot, arc: 0, raise: 0 }));
    const lift = into < showMs ? step(into, 0, 260) : 1 - step(into, showMs, lowerMs);
    cups[round.start] = { ...cups[round.start]!, raise: lift, up: into < showMs };
    return { cups, charge: { slot: round.start }, t };
  }
  const poses = cupsPoses(round, Math.min(into - shuffleFrom, cupsShuffleMs(round) + 1));
  return { cups: poses.map((p) => ({ slot: p.slot, arc: p.lift, raise: 0 })), charge: null, t };
}

/**
 * The win, `s` seconds in (3.9 s): the charge's cup lifts, two spotlights swing in and meet on it, the charge flares, and
 * the light settles round it. `from`: how far that cup was already lifted when the finish began.
 */
function winPicture(round: CupsRound, answer: number, s: number, from: number): TablePicture {
  const cups = rest(round);
  const k = cupInSlot(settledPoses(round), answer);
  cups[k] = { ...cups[k]!, raise: Math.max(from, step(s, 0.15, 1.45)), up: true };
  const settle = step(s, 2, 1);
  return {
    cups,
    charge: { slot: answer, size: 1 + 0.72 * step(s, 0.9, 1) - 0.42 * settle + 0.22 * Math.sin(Math.PI * step(s, 1.35, 0.72)) },
    lights: {
      spots: { on: step(s, 0, 0.35), meet: step(s, 0.85, 1.05), tight: settle, slot: answer },
      rays: step(s, 1.3, 0.55) * (1 - step(s, 2.1, 0.7)),
      arcs: step(s, 1.4, 0.4),
    },
    t: s,
  };
}

/**
 * The loss, `s` seconds in (3.5 s): your empty cup tips over towards the front of the table, the right cup lifts, and the
 * lamp narrows to one cold beam on the charge as the house dims.
 */
function lossPicture(round: CupsRound, settled: Pick<CupsRoundResult, "pick" | "answer">, s: number, from: number): TablePicture {
  const cups = rest(round);
  const poses = settledPoses(round);
  const right = cupInSlot(poses, settled.answer);
  if (settled.pick !== null && settled.pick !== settled.answer) {
    const mine = cupInSlot(poses, settled.pick);
    cups[mine] = { ...cups[mine]!, raise: 0.6 * from * (1 - step(s, 0, 0.3)), tip: Math.max(0, Math.min(1, (s - 0.12) / 2.1)), up: true };
  }
  cups[right] = { ...cups[right]!, raise: Math.max(from, step(s, 0.15, 1.35)), up: true };
  return { cups, charge: { slot: settled.answer }, lights: { narrow: { on: step(s, 0.1, 2.6), slot: settled.answer }, dim: step(s, 0.3, 2.6) * (settled.pick !== null && Math.abs(settled.pick - settled.answer) === 1 ? 0.7 : 1) }, t: s };
}

/** The twelve shuffles along the top: gold won, red missed, an open ring still to come. */
function CupsLamps({ of, won, w, lit }: { of: number; won: readonly boolean[]; w: number; lit?: boolean }) {
  const gap = Math.min(20, (w - 40) / of);
  return (
    <div className="cups-lamps" data-cups-lamps="" data-lit={lit ? "" : undefined} style={{ ["--lamp-gap" as string]: `${gap}px` }} aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} data-lamp={i < won.length ? (won[i] ? "won" : "missed") : "open"} />
      ))}
    </div>
  );
}

/** The pick's own clock: five seconds round a small dial at the table's far edge. */
function CupsDial({ y, leftMs, ofMs }: { y: number; leftMs: number; ofMs: number }) {
  const R = 21.9;
  const round = 2 * Math.PI * R;
  return (
    <div className="cups-dial" data-cups-dial="" style={{ top: y }} aria-hidden="true">
      <svg viewBox="0 0 46 46">
        <circle cx="23" cy="23" r="21.8" className="cups-dial-face" />
        <circle cx="23" cy="23" r={R} className="cups-dial-arc" strokeDasharray={`${(round * Math.max(0, Math.min(1, leftMs / ofMs))).toFixed(1)} ${round.toFixed(1)}`} />
      </svg>
      <b>{Math.max(0, Math.ceil(leftMs / 1000))}</b>
    </div>
  );
}

/* ================================ The stage ================================ */

function CupsStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const deal = cupsDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.rounds.length}:${deal.rounds.map((r) => r.start).join("")}` : "";
  const log = useRef<CupsPick[]>([]);
  const submitted = useRef("");
  const [logged, setLogVersion] = useState(0);
  const logVersion = useShownRef(stateKey, "log", log, logged);
  const word = deal && cupsHeatOf(deal) ? "heat" : "shuffle";
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);
  const end = useLooksEnd("cups", FINISH_MS, (outcome) => cupsSound(outcome.result === "win" ? "cups.win" : "cups.loss", 0.7), "answer");

  useEffect(() => {
    log.current = [];
    setLogVersion((v) => v + 1);
  }, [key]);

  const limit = deal ? cupsTimeLimitMs(deal) : 0;
  const now = Math.min(t, limit);
  const replay = useMemo(() => (deal ? replayCups(deal, log.current, now) : null), [deal, logVersion, now]); // eslint-disable-line react-hooks/exhaustive-deps
  const over = !!replay && (replay.complete || replay.out || t >= limit);
  // A frame-accurate clock while anything moves (the run, its last result, the finish on the board); still after.
  const moving = looksEndMoving(end, performance.now());
  const still = over && (replay?.live.phase === "done" || t >= limit) && !moving;
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const frame = () => {
      setT(serverNow() - phaseStartedAt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt, still]);

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeCupsLog(log.current));
  }, [logVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last round settled, or the buzzer: send the log once.
  useEffect(() => {
    if (!deal || locked || !over || submitted.current === key) return;
    submitted.current = key;
    onSubmit(encodeCupsLog(log.current));
  }, [over, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (slot: number) => {
    if (!deal || !replay || locked || over || replay.live.phase !== "pick" || log.current.length >= CUPS_LOG_MAX) return;
    if (slot >= (deal.rounds[replay.live.round]?.cups ?? 0)) return;
    const at = Math.max(Math.round(serverNow() - phaseStartedAt), log.current[log.current.length - 1]?.t ?? 0);
    if (at < replay.live.openMs || at > replay.live.closeMs) return;
    log.current = [...log.current, { slot, t: at }];
    cupsSound("cups.pick", 0.5);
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

  // The moments' sounds (docs/sound-cues/three-cups.md): a cup lifting on the charge, each move, a round's result.
  const heard = useRef("");
  useEffect(() => {
    if (!deal || !replay || end) return;
    const live = replay.live;
    const settled = replay.rounds[replay.rounds.length - 1];
    let moment = "";
    if (live.phase === "show") moment = `show:${live.round}`;
    else if (live.phase === "shuffle") moment = `move:${live.round}:${Math.floor((now - live.openMs + cupsShuffleMs(deal.rounds[live.round]!)) / deal.rounds[live.round]!.swapMs)}`;
    else if ((live.phase === "result" || live.phase === "done") && settled) moment = `result:${replay.rounds.length}`;
    if (!moment || moment === heard.current) return;
    heard.current = moment;
    if (moment.startsWith("show")) cupsSound("cups.lift", 0.5);
    else if (moment.startsWith("move")) cupsSound("cups.swap", 0.4);
    else if (settled) cupsSound(settled.correct ? "cups.right" : "cups.wrong", 0.6);
  });

  const errors = replay ? replay.wrong + replay.missed : 0;
  const play = cupsPlay(deal);
  const live = replay?.live;
  const settled = replay?.rounds[replay.rounds.length - 1];
  const showingResult = live?.phase === "result" || live?.phase === "done";
  const roundIndex = deal && replay && live ? (showingResult && settled ? replay.rounds.length - 1 : Math.min(live.round, deal.rounds.length - 1)) : 0;
  // How far the last round's cups had lifted as the finish began: the finish carries on from there.
  const liftedAt = useRef(0);

  if (!deal || !replay || !live) return null;

  const round = deal.rounds[roundIndex]!;
  const secs = t / 1000;
  const since = settled ? now - (settled.pickMs ?? settled.closeMs) : 0;
  if (!end) liftedAt.current = showingResult ? step(since, 0, RESULT_LIFT_MS) : 0;
  let picture: TablePicture;
  let cups = round.cups;
  if (end) {
    const s = looksEndSeconds(end, FINISH_MS, performance.now());
    // The last shuffle picked, else the one on the table when the clock ran out.
    const last = settled ? deal.rounds[replay.rounds.length - 1]! : round;
    cups = last.cups;
    picture =
      end.outcome.result === "win"
        ? winPicture(last, settled ? settled.answer : cupsAnswerOf(last), s, liftedAt.current)
        : lossPicture(last, settled ?? { pick: null, answer: cupsAnswerOf(last) }, s, liftedAt.current);
    if (end.still || end.phase !== "finish") picture.t = 1;
  } else if (showingResult && settled) {
    picture = resultPicture(round, settled, since, secs);
  } else if (live.phase === "intro") {
    picture = { cups: cupsPoses(round, 0).map((p) => ({ slot: p.slot, arc: 0, raise: 0 })), charge: null, t: secs };
  } else {
    const lowerMs = cupsHeatOf(deal)?.lowerMs ?? CUPS_LOWER_MS;
    picture = playPicture(round, now - live.startMs, secs, live.openMs - cupsShuffleMs(round) - lowerMs - live.startMs, lowerMs);
  }
  const picking = live.phase === "pick" && !locked && !over && !end;
  const won = replay.rounds.map((r) => r.correct);
  showCupsRun(won, deal.rounds.length);
  // The last pick's lamp lights as the finish's lights meet, not before.
  const held = Boolean(end && settled && liftedAt.current < 0.5 && looksEndSeconds(end, FINISH_MS, performance.now()) < 1.4);
  const joined = roundIndex > 0 && round.cups > deal.rounds[roundIndex - 1]!.cups;
  // Said, never drawn: the play screen carries no instructions (the intro and the help do).
  const hint = end
    ? null
    : live.phase === "intro" || live.phase === "show" || live.phase === "lower"
      ? joined && live.phase !== "intro"
        ? `A ${round.cups === 4 ? "4th" : "5th"} cup joins`
        : "Watch the charge"
      : live.phase === "pick"
        ? "Pick the cup with the charge"
        : showingResult && settled
          ? settled.correct
            ? "Right"
            : settled.pick === null
              ? "Too slow: it was here"
              : "Not that one: it was here"
          : null;
  const resultTone = showingResult && settled && !end ? (settled.correct ? "good" : "warn") : "none";
  return (
    <LooksStage className="cups-stage" data-cups-stage="" data-phase={live.phase} data-level={deal.level ?? "normal"} data-cups-finish={end?.outcome.result}>
      {({ w, h }) => (
        <>
          <CupsBoard w={w} h={h} cups={cups} picture={picture} onPick={picking ? pick : undefined} arena />
          <CupsLamps of={deal.rounds.length} won={held ? won.slice(0, -1) : won} w={w} lit={!!end && !held} />
          {picking ? <CupsDial y={135.7 + 158 * (cupsTable(w, h, cups).k - 1)} leftMs={live.closeMs - now} ofMs={live.closeMs - live.openMs} /> : null}
          {end?.outcome.result === "win" ? (
            <p className="cups-won" data-cups-won="" style={{ top: cupsWonY(w, h, cups), opacity: step(looksEndSeconds(end, FINISH_MS, performance.now()), 1.4, 0.4) }}>
              {`${replay.correct} / ${deal.rounds.length}`}
            </p>
          ) : null}
          <span className="sr-only" role="status">{`${word === "heat" ? "Heat" : "Shuffle"} ${Math.min(roundIndex + 1, deal.rounds.length)} of ${deal.rounds.length}, ${replay.correct} right`}</span>
          <span className="sr-only" data-cups-misses={errors}>{play ? `${errors} missed, a finish allows ${deal.allowedErrors}` : `${errors} of ${deal.allowedErrors} misses`}</span>
          {hint ? (
            <span className="sr-only" data-cups-hint="" data-tone={resultTone}>
              {hint}
            </span>
          ) : null}
        </>
      )}
    </LooksStage>
  );
}

/** The win's count on the felt: two thirds of the way from the cups' feet to the stitching. */
function cupsWonY(w: number, h: number, cups: number): number {
  const g = cupsTable(w, h, cups);
  return (g.base + (g.rim.cy + g.rim.b - 44 - g.base) * 0.665) * g.k;
}

/** The middle of the table in a small frame (the intro's picture, the slow replay): the cups fill it. */
function CupsCloseUp({ w, h, cups, picture }: { w: number; h: number; cups: number; picture: TablePicture }) {
  const whole = Math.round(h * 1.5);
  return (
    <div className="cups-close" style={{ width: w, height: h }}>
      <div style={{ transform: `translateY(${-Math.round(h * 0.23)}px)` }}>
        <CupsBoard w={w} h={whole} cups={cups} picture={picture} />
      </div>
    </div>
  );
}

/* ================================ The intro picture ================================ */

/** A fixed picture for the round intro: three cups, the middle one lifted over the charge (the gallery's Easy). */
function CupsIntroExample() {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 320);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const round: CupsRound = { cups: 3, start: 1, swapMs: 500, moves: [[0, 2, 0]] };
  const picture: TablePicture = { cups: cupsPoses(round, 0).map((p, i) => ({ slot: p.slot, arc: 0, raise: i === 1 ? 1 : 0 })), charge: { slot: 1 }, t: 0.4 };
  const h = Math.round(Math.min(300, Math.max(200, w * 0.72)));
  return (
    <div ref={el} className="cups-example" data-cups-example="">
      {w > 0 ? <CupsCloseUp w={w} h={h} cups={3} picture={picture} /> : null}
    </div>
  );
}

/* ================================ The reveal ================================ */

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

/**
 * cupsRev 2's slow replay of the hardest shuffle missed: the same moves at a third of the speed, from the charge going
 * under to the cups lifting on the pick and the right cup. It plays only when asked.
 */
function CupsSlowReplay({ puzzle, index, pick }: { puzzle: CupsPuzzleData; index: number; pick: number | null }) {
  const [at, setAt] = useState<number | null>(null);
  const round = useMemo(() => cupsSlowed(puzzle.rounds[index]!), [puzzle, index]);
  const stopMs = CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(round);
  const endMs = stopMs + 2_000;
  const playing = at !== null && at < endMs;
  useEffect(() => {
    if (!playing) return;
    const from = performance.now() - (at ?? 0);
    let raf = requestAnimationFrame(function frame() {
      const now = performance.now() - from;
      setAt(Math.min(now, endMs));
      if (now < endMs) raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = cupsAnswerOf(round);
  const settled: CupsRoundResult = { startMs: 0, openMs: stopMs, closeMs: stopMs, pick, pickMs: null, answer, correct: false };
  return (
    <RevealPanel title={`Your hardest miss: ${cupsHeatOf(puzzle) ? "heat" : "shuffle"} ${index + 1}`} testId="cups-replay">
      <div className="flex justify-center" data-cups-replay={playing ? "playing" : "done"}>
        <CupsCloseUp w={260} h={132} cups={round.cups} picture={at !== null && at < stopMs ? playPicture(round, at, at / 1000) : resultPicture(round, settled, (at ?? endMs) - stopMs, (at ?? endMs) / 1000)} />
      </div>
      {!playing ? <RevealCaption>{pick === null ? "No pick" : `You picked ${pick + 1}`} · Charge under cup {answer + 1}</RevealCaption> : null}
      {playing ? null : (
        <div className="flex justify-center">
          <Button variant="secondary" size={44} data-cups-watch="" onClick={() => setAt(0)}>
            {at === null ? "Watch it slowly" : "Watch again"}
          </Button>
        </div>
      )}
    </RevealPanel>
  );
}

function CupsReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = cupsDealOf(stored);
  if (!puzzle) return null;
  const f = cupsRevealFigures(puzzle, myAnswer, myExtra);
  const hardest = cupsPlay(puzzle) ? cupsHardestMiss(f.picks) : null;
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
          { id: "missed", label: "No pick", value: f.missed, ...(f.missed ? { tone: "warn" as const } : {}) },
          avg !== null ? { id: "pick", label: "Avg. pick", value: `${(avg / 1000).toFixed(2)} s` } : null,
        ]}
      />
      <RevealPanel title={cupsHeatOf(puzzle) ? "Each heat" : "Each shuffle"} testId="cups">
        <RevealPips testId="cups" label={cupsHeatOf(puzzle) ? "Your picks, heat by heat" : "Your picks, shuffle by shuffle"} pips={pips} groups={4} />
        <RevealCaption>{puzzle.rounds.length} rounds · {cupsHeatOf(puzzle) ? "same heats for everyone" : "same shuffles for everyone"}</RevealCaption>
      </RevealPanel>
      {hardest === null ? null : <CupsSlowReplay puzzle={puzzle} index={hardest} pick={f.picks[hardest]!.pick} />}
    </>
  );
}

/** Stage 12's shared finish: rounds picked right ("9 of 12 rounds right"), from the same replay the server grades with. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = cupsDealOf(puzzle);
  if (!deal) return null;
  const limit = cupsTimeLimitMs(deal);
  const r = replayCups(deal, decodeCupsLog(answer ?? "", limit).picks, limit);
  return cupsHeatOf(deal) ? count(r.correct, deal.rounds.length, "heats right", { one: "heat right" }) : count(r.correct, deal.rounds.length, "rounds right", { one: "round right" });
}

export const cupsPuzzle: PuzzleDefinition = {
  key: "cups",
  name: gameDisplayName("cups"),
  category: "attention",
  // Normal's fixed clock; each stored run carries its level's (`timeLimitMs`, cupsLevels.ts).
  timeLimitMs: 120_000,
  revealMs: 6_000,
  generate: () => ({ type: "cups", cupsRev: 1, rounds: [], allowedErrors: 2 }) satisfies CupsPuzzleData,
  /** Graded from the pick log on the server; the score is the server's. */
  check: () => false,
  revealHeading: "Your picks",
  IntroExample: CupsIntroExample,
  Stage: memo(CupsStage, sameLockedBoard),
  Reveal: CupsReveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: FINISH_MS, Box: CupsBox, line: cupsLine }),
};

/** The definition's parts with its help words (cupsText.ts), as the first half's checks read them. */
export const cupsPuzzleParts = { ...cupsPuzzle, instructions: cupsInstructions() };

export { CupsStage, CupsReveal, CupsIntroExample };
