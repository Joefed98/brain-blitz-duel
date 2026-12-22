/**
 * Three Cups (Attention, Dec 2026, cupsRev 1): the stage, the reveal and the intro picture.
 *
 * Each round the charge shows under its cup, the cups drop and swap (the stored moves, placed by `cupsPoses`), then the
 * cups wait for a pick: a tap on a cup (or keys 1–5 on a computer) logs its slot on the round clock. The stage walks its
 * own log through the same `replayCups` the server grades with, so it knows the round, the phase and the result at every
 * moment, and it submits the log once the last round is settled or the misses run out. The phone never sends a score.
 *
 * The look is Joe's signed Attention gallery, round 3 (PR 719, 14 Dec 2026): the table drawn on a canvas (cupsScene.ts)
 * inside the puzzle frame, the round as the frame's one big figure ("round 5 / 12 · 4 right"), the Misses pips and a
 * plain hint in the controls row, and the round's finish on the board: a win lights every cup in turn; a loss lifts your
 * empty cup and the right one, with the charge's last swaps drawn on the felt. Since 18 Dec 2026 (Joe's step-2
 * answers, still cupsRev 1: never dealt) the run ends on the miss that runs the misses out, and the win is the signed
 * frame's gold rings and lit cups with no wash over the table.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { HudPills } from "@/components/puzzles/HudPills";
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
import { cupsLevelOf } from "@/lib/duel/cupsLevels";
import { cupsInstructions } from "@/lib/duel/cupsText";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import type { SoundId } from "@/lib/fx/manifest";
import { playSound } from "@/lib/sound";
import { CUPS_RING_GOLD, CUPS_RING_RIGHT, cupsGeometry, cupsPickRing, cupsRoom, cupsSlotX, drawCupsScene, type CupDraw, type CupsPicture } from "./cupsScene";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./cups.css";

/** The win and loss on the board (ms), and their calm versions. */
const WIN_MS = 1_600;
const LOSS_MS = 1_200;
const FINISH_REDUCED_MS = 240;
/** A result's cups lift over this long (ms). */
const RESULT_LIFT_MS = 400;
/** The board's least height (px). */
const MIN_BOARD_H = 240;

/** A moment's own sound (silent slots until Joe's recordings: src/lib/fx/manifest.ts, docs/sound-cues/three-cups.md). */
function cupsSound(cue: SoundId, volume = 0.7): void {
  playSound(cue, volume);
}

/* ================================ The board ================================ */

/**
 * The table, `w` × `h`, with `cups` cups as `picture` draws them; a tap on a cup's column picks its slot when `onPick`
 * is given (one transparent button a slot over the drawing, so a tap and keys 1–5 reach the same slots).
 */
function CupsBoard({ w, h, cups, picture, onPick, arena }: { w: number; h: number; cups: number; picture: CupsPicture; onPick?: ((slot: number) => void) | undefined; arena?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ratio = typeof window === "undefined" ? 1 : canvasRatio();
  const g = useMemo(() => cupsGeometry(w, h, cups), [w, h, cups]);
  const room = useMemo(() => cupsRoom(g, ratio), [g, ratio]);
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dw = Math.max(1, Math.round(w * ratio));
    const dh = Math.max(1, Math.round(h * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawCupsScene(ctx, g, ratio, room, picture);
  });
  const col = g.cupW * 1.06;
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
          style={{ left: cupsSlotX(g, slot) - col / 2, width: col, top: g.tableTop, height: g.tableBot - g.tableTop }}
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

/** The charge's way through a round's real swaps, slot by slot (its last `hops` changes), for the loss's path. */
function chargePath(round: CupsRound, hops = 3): number[] {
  const path = [round.start];
  for (const [a, b, fake] of round.moves) {
    if (fake) continue;
    const at = path[path.length - 1]!;
    if (at === a) path.push(b);
    else if (at === b) path.push(a);
  }
  return path.slice(-(hops + 1));
}

const rest = (round: CupsRound): CupDraw[] => cupsPoses(round, cupsShuffleMs(round) + 1).map((p) => ({ slot: p.slot, arc: 0, raise: 0 }));

/** A settled round's result as drawn: the cups as they stopped; your cup and the charge's lifted. */
function resultPicture(round: CupsRound, settled: CupsRoundResult, since: number, t: number): CupsPicture {
  const poses = cupsPoses(round, cupsShuffleMs(round) + 1);
  const cups = rest(round);
  const up = Math.max(0, Math.min(1, since / RESULT_LIFT_MS));
  const right = cupInSlot(poses, settled.answer);
  if (settled.correct) {
    cups[right] = { ...cups[right]!, raise: up, up: true, ring: CUPS_RING_GOLD, lit: 0.35 * up };
  } else {
    if (settled.pick !== null) {
      const mine = cupInSlot(poses, settled.pick);
      cups[mine] = { ...cups[mine]!, raise: 0.73 * up, up: true, cross: up >= 1 };
    }
    cups[right] = { ...cups[right]!, raise: up, up: true, ring: CUPS_RING_RIGHT };
  }
  return { cups, charge: { slot: settled.answer }, t };
}

/** The table `into` ms into a round (show, lower, shuffle, pick; display only). */
function playPicture(round: CupsRound, into: number, t: number, picking: boolean): CupsPicture {
  const shuffleFrom = CUPS_SHOW_MS + CUPS_LOWER_MS;
  if (into < shuffleFrom) {
    const cups = cupsPoses(round, 0).map((p): CupDraw => ({ slot: p.slot, arc: 0, raise: 0 }));
    const lift = into < CUPS_SHOW_MS ? Math.min(1, into / 250) : Math.max(0, 1 - (into - CUPS_SHOW_MS) / CUPS_LOWER_MS);
    cups[round.start] = { ...cups[round.start]!, raise: lift, up: into < CUPS_SHOW_MS };
    return { cups, charge: { slot: round.start }, t };
  }
  const poses = cupsPoses(round, Math.min(into - shuffleFrom, cupsShuffleMs(round) + 1));
  return { cups: poses.map((p, i) => ({ slot: p.slot, arc: p.lift, raise: 0, ...(picking ? { ring: cupsPickRing(t, i) } : {}) })), charge: null, t };
}

/** The win on the board (the signed win frame): the last cup lifts on the charge, then the charge lights every cup in turn and a gold ring shows under each; no wash over the table. */
function winPicture(round: CupsRound, answer: number, since: number, reduced: boolean): CupsPicture {
  const s = reduced ? 3 : since / 1000;
  const cups = rest(round);
  const poses = cupsPoses(round, cupsShuffleMs(round) + 1);
  const k = cupInSlot(poses, answer);
  const bolts: { from: number; to: number }[] = [];
  cups.forEach((c, i) => {
    const slot = Math.round(c.slot);
    const on = Math.max(0, Math.min(1, (s - 0.5 - Math.abs(slot - answer) * 0.18) / 0.3));
    cups[i] = i === k ? { ...c, raise: Math.min(1, s / 0.4) * 0.97, ring: CUPS_RING_GOLD, lit: 1 } : { ...c, raise: on * 0.1, lit: on, ring: on > 0.5 ? CUPS_RING_GOLD : null };
    if (i !== k && on > 0 && on < 1 && !reduced) bolts.push({ from: answer, to: slot });
  });
  return { cups, charge: { slot: answer, scale: 1 + Math.min(0.4, s * 0.3), power: 1.4 }, bolts, t: s };
}

/** The loss on the board: your cup lifts on nothing, then the right one, with the charge's last swaps drawn. */
function lossPicture(round: CupsRound, settled: Pick<CupsRoundResult, "pick" | "answer">, since: number, reduced: boolean): CupsPicture {
  const s = reduced ? 3 : since / 1000;
  const cups = rest(round);
  const poses = cupsPoses(round, cupsShuffleMs(round) + 1);
  const up = Math.min(1, s / 0.5);
  const right = cupInSlot(poses, settled.answer);
  if (settled.pick !== null && settled.pick !== settled.answer) {
    const mine = cupInSlot(poses, settled.pick);
    cups[mine] = { ...cups[mine]!, raise: 0.73 * up, cross: up >= 1 };
  }
  cups[right] = { ...cups[right]!, raise: Math.max(0, Math.min(1, (s - 0.5) / 0.4)), ring: CUPS_RING_RIGHT };
  return { cups, charge: { slot: settled.answer }, path: chargePath(round), t: s };
}

/* ================================ The stage ================================ */

type Finish = { kind: "win" | "loss"; at: number; reduced: boolean };

function CupsStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = cupsDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.rounds.length}:${deal.rounds.map((r) => r.start).join("")}` : "";
  const log = useRef<CupsPick[]>([]);
  const submitted = useRef("");
  const [logVersion, setLogVersion] = useState(0);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);
  const [finish, setFinish] = useState<Finish | null>(null);
  const framed = usePuzzleFrameOn();

  useEffect(() => {
    log.current = [];
    setFinish(null);
    setLogVersion((v) => v + 1);
  }, [key]);

  const limit = deal ? cupsTimeLimitMs(deal) : 0;
  const now = Math.min(t, limit);
  const replay = useMemo(() => (deal ? replayCups(deal, log.current, now) : null), [deal, logVersion, now]); // eslint-disable-line react-hooks/exhaustive-deps
  const over = !!replay && (replay.complete || replay.out || t >= limit);
  // A frame-accurate clock while anything moves (the run, its last result, the finish on the board); still after.
  const finishDone = !!finish && performance.now() - finish.at > (finish.kind === "win" ? WIN_MS : LOSS_MS) + 400;
  const still = over && (replay?.live.phase === "done" || t >= limit) && (finishDone || locked);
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

  // The moments' sounds (silent slots for now): a cup lifting on the charge, each move, a round's result.
  const heard = useRef("");
  useEffect(() => {
    if (!deal || !replay || finish) return;
    const live = replay.live;
    const settled = replay.rounds[replay.rounds.length - 1];
    let moment = "";
    if (live.phase === "show") moment = `show:${live.round}`;
    else if (live.phase === "shuffle") moment = `move:${live.round}:${Math.floor((now - live.startMs - CUPS_SHOW_MS - CUPS_LOWER_MS) / deal.rounds[live.round]!.swapMs)}`;
    else if ((live.phase === "result" || live.phase === "done") && settled) moment = `result:${replay.rounds.length}`;
    if (!moment || moment === heard.current) return;
    heard.current = moment;
    if (moment.startsWith("show")) cupsSound("cups.lift", 0.5);
    else if (moment.startsWith("move")) cupsSound("cups.swap", 0.4);
    else if (settled) cupsSound(settled.correct ? "cups.right" : "cups.wrong", 0.6);
  });

  // The board's size: the play space less the controls row and, in the frame, the figure's slot above.
  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const controls = region.querySelector<HTMLElement>("[data-cups-controls]");
    const read = () => {
      const w = Math.floor(el.clientWidth) || 360;
      const slot = framed ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD : 0;
      const h = Math.floor(Math.max(MIN_BOARD_H, region.clientHeight - (controls?.offsetHeight ?? 40) - 8 - slot));
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [framed]);

  useBoardFinish({
    win: (fin) => {
      lightBoardFinish(fin);
      setFinish({ kind: "win", at: performance.now(), reduced: fin.reduced });
      cupsSound("cups.win", 0.7);
      return fin.reduced ? FINISH_REDUCED_MS : WIN_MS;
    },
    loss: (fin) => {
      lightBoardFinish(fin);
      setFinish({ kind: "loss", at: performance.now(), reduced: fin.reduced });
      cupsSound("cups.loss", 0.6);
      return fin.reduced ? FINISH_REDUCED_MS : LOSS_MS;
    },
  });

  const errors = replay ? replay.wrong + replay.missed : 0;
  const play = cupsPlay(deal);
  // cupsRev 2 plays on past the allowed misses; only the older stamp runs out.
  const out = !!deal && !play && errors > deal.allowedErrors;
  const live = replay?.live;
  const settled = replay?.rounds[replay.rounds.length - 1];
  const showingResult = live?.phase === "result" || live?.phase === "done";
  const roundIndex = deal && replay && live ? (showingResult && settled ? replay.rounds.length - 1 : Math.min(live.round, deal.rounds.length - 1)) : 0;
  useFrameFigure(
    deal && replay
      ? {
          label: "round",
          value: Math.min(roundIndex + 1, deal.rounds.length),
          of: deal.rounds.length,
          unit: out ? "out of misses" : `${replay.correct} right`,
          ...(finish?.kind === "win" ? { tone: "gold" as const } : out || finish?.kind === "loss" ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  if (!deal || !replay || !live) return null;

  const round = deal.rounds[roundIndex]!;
  const secs = t / 1000;
  let picture: CupsPicture;
  let cups = round.cups;
  if (finish?.kind === "win") {
    // The last settled round (a finished run's last pick), else the round on the board (a finish played early).
    const last = settled ? deal.rounds[replay.rounds.length - 1]! : round;
    cups = last.cups;
    picture = winPicture(last, settled ? settled.answer : cupsAnswerOf(last), performance.now() - finish.at, finish.reduced);
  } else if (finish?.kind === "loss") {
    // The round that lost it: the last one picked wrong or missed (the run ends on the miss that runs the misses out).
    const lostAt = replay.rounds.map((r, i) => (r.correct ? -1 : i)).filter((i) => i >= 0).pop();
    const at = lostAt ?? Math.max(0, replay.rounds.length - 1);
    const lost = replay.rounds[at];
    const lr = deal.rounds[at]!;
    cups = lr.cups;
    picture = lossPicture(lr, lost ?? { pick: null, answer: cupsAnswerOf(lr) }, performance.now() - finish.at, finish.reduced);
  } else if (showingResult && settled) {
    picture = resultPicture(round, settled, now - (settled.pickMs ?? settled.closeMs), secs);
  } else if (live.phase === "intro") {
    picture = { cups: cupsPoses(round, 0).map((p) => ({ slot: p.slot, arc: 0, raise: 0 })), charge: null, t: secs };
  } else {
    picture = playPicture(round, now - live.startMs, secs, live.phase === "pick" && !locked && !over);
  }
  const picking = live.phase === "pick" && !locked && !over && !finish;
  const joined = roundIndex > 0 && round.cups > deal.rounds[roundIndex - 1]!.cups;
  const hint = finish
    ? null
    : live.phase === "intro" || live.phase === "show" || live.phase === "lower"
      ? joined && live.phase !== "intro"
        ? `A ${round.cups === 4 ? "4th" : "5th"} cup joins`
        : "Watch the charge"
      : live.phase === "pick"
        ? "Tap the cup with the charge"
        : showingResult && settled
          ? settled.correct
            ? "Right"
            : settled.pick === null
              ? "Too slow: it was here"
              : "Not that one: it was here"
          : null;
  const pips = deal.allowedErrors + 1;
  const resultTone = showingResult && settled && !finish ? (settled.correct ? "good" : "warn") : "none";
  return (
    <div className="cups-stage" data-stage-column="2" data-cups-stage="" data-phase={live.phase} data-level={deal.level ?? "normal"} data-cups-finish={finish?.kind}>
      <div ref={space} className="cups-space">
        {box ? <CupsBoard w={box.w} h={box.h} cups={cups} picture={picture} onPick={picking ? pick : undefined} arena /> : null}
      </div>
      <div data-game-controls="status" data-cups-controls="" className="cups-controls">
        <span className="sr-only" role="status">{`Round ${Math.min(roundIndex + 1, deal.rounds.length)} of ${deal.rounds.length}, ${replay.correct} right`}</span>
        <HudPills
          testId="cups"
          items={[
            {
              id: "misses",
              label: "Misses",
              value: play ? (
                <span data-cups-misses={errors} aria-label={`${errors} missed, a finish allows ${deal.allowedErrors}`}>
                  {`${errors} (${deal.allowedErrors} allowed)`}
                </span>
              ) : (
                <span className="cups-pips" data-cups-misses={errors} aria-label={`${errors} of ${deal.allowedErrors} misses`}>
                  {Array.from({ length: pips }, (_, i) => (
                    <i key={i} data-on={i < errors ? "" : undefined} />
                  ))}
                </span>
              ),
            },
            hint
              ? {
                  id: "hint",
                  value: (
                    <span data-cups-hint="" data-tone={resultTone}>
                      {hint}
                    </span>
                  ),
                  ...(resultTone === "warn" ? { tone: "warn" as const } : {}),
                }
              : null,
          ]}
        />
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
  const picture: CupsPicture = { cups: cupsPoses(round, 0).map((p, i) => ({ slot: p.slot, arc: 0, raise: i === 1 ? 1 : 0 })), charge: { slot: 1 }, t: 0.4 };
  const h = Math.round(Math.min(300, Math.max(200, w * 0.72)));
  return (
    <div ref={el} className="cups-example" data-cups-example="">
      {w > 0 ? <CupsBoard w={w} h={h} cups={3} picture={picture} /> : null}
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
    <RevealPanel title={`Your hardest miss: round ${index + 1}`} testId="cups-replay">
      {at === null ? null : (
        <div className="flex justify-center" data-cups-replay={playing ? "playing" : "done"}>
          <CupsBoard w={300} h={200} cups={round.cups} picture={at < stopMs ? playPicture(round, at, at / 1000, false) : resultPicture(round, settled, at - stopMs, at / 1000)} />
        </div>
      )}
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
          { id: "missed", label: "Missed", value: f.missed, ...(f.missed ? { tone: "warn" as const } : {}) },
          avg !== null ? { id: "pick", label: "Pick time", value: `${(avg / 1000).toFixed(2)} s` } : null,
        ]}
      />
      <RevealPanel title="Each round" testId="cups">
        <RevealPips testId="cups" label="Your picks, round by round" pips={pips} groups={4} />
        <RevealCaption>{`${cupsLevelOf(puzzle.level).fifthFrom !== null ? "More cups and faster swaps each round" : "Faster swaps each round"} · same shuffles for everyone`}</RevealCaption>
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
  return count(r.correct, deal.rounds.length, "rounds right", { one: "round right" });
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
  Stage: CupsStage,
  Reveal: CupsReveal,
  achieved,
};

/** The definition's parts with its help words (cupsText.ts), as the first half's checks read them. */
export const cupsPuzzleParts = { ...cupsPuzzle, instructions: cupsInstructions() };

export { CupsStage, CupsReveal, CupsIntroExample };
