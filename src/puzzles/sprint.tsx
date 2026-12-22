/**
 * Hundred Metres' stage, reveal and intro example (Dec 2026, sprintRev 1), the first half: written, unregistered.
 * Nothing imports this file until the second half adds Hundred Metres to the registry (see the PR body's list). It reads
 * the stored race through the type guard `sprintDealOf`, so it needs no change to the PuzzleData union to compile, and
 * the exports are shaped for PuzzleDefinition (`sprintPuzzleParts`: everything but key, category and generate).
 *
 * Two pads, left and right: a press is a step on that thumb, logged on the round clock the moment the finger lands; a
 * press that moves up by SWIPE_PX before it lifts becomes a jump instead (the press is taken back and a jump logged at
 * that moment); one that moves down by SWIPE_PX is a dip at the line (D, taken back the same way). Keys on a computer: F
 * and J (or the left and right arrows) step, Space or the up arrow jumps, S or the down arrow dips. The stage walks its own log through the
 * same `replaySprint` the server grades with for the live picture, and submits the log at the line or the buzzer. The
 * phone never sends a time or a score.
 *
 * Later (not built here): other players as ghost runners in a room, and the 16-lane TV view.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  SPRINT_AIR_MS,
  SPRINT_DIP_ZONE_MM,
  SPRINT_DISTANCE_MM,
  SPRINT_LOG_MAX,
  SPRINT_STUMBLE_MS,
  SPRINT_TIME_MS,
  decodeSprintLog,
  encodeSprintLog,
  replaySprint,
  sprintAgreed,
  sprintDealOf,
  sprintLegs,
  sprintLevelRow,
  sprintSlips,
  sprintTimeLimitMs,
  type SprintInput,
  type SprintInputKind,
  type SprintLegKind,
  type SprintStepOutcome,
  type SprintPuzzleData,
} from "@/lib/duel/sprint";
import { sprintHelp } from "@/lib/duel/standard/sprintRules";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { useBoardFinish, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { publishHeaderClock } from "@/lib/gameFrame/headerClock";
import { useReducedMotion } from "@/lib/motion";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { soundCue } from "./logicFx";
import { SPRINT_MY_LANE, SPRINT_RUN_COLOURS, drawBoardPlain, drawPhotoFinish, drawRaceStrip, drawRunner, drawStadium, sprintLayout } from "./sprintStadium";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./sprint.css";

export const SPRINT_NAME = "Hundred Metres";

/** A press that moves this far up before it lifts is a jump. */
const SWIPE_PX = 24;
/** How long the beat cue stays after a stumble (ms). */
const BEAT_CUE_MS = 1_200;

/** The track view: metres shown behind and ahead of the runner, and the drawing's size. */
const VIEW_BEHIND_M = 5;
const VIEW_AHEAD_M = 20;
const VIEW_W = 360;
const VIEW_H = 150;
const GROUND_Y = 118;

const fmtTime = (ms: number) => (ms / 1000).toFixed(2);
/** A dip's saving: "0.5" for a whole tenth, else hundredths ("0.25"). */
const fmtDip = (ms: number) => (ms % 100 === 0 ? (ms / 1000).toFixed(1) : (ms / 100 / 10).toFixed(2));

/** The runner and the track around it at one moment (display only). */
export function SprintTrack({ puzzle, posMm, airborne, stumbling, steps, hurdles }: { puzzle: SprintPuzzleData; posMm: number; airborne: boolean; stumbling: boolean; steps: number; hurdles: readonly (boolean | null)[] }) {
  const pxPerM = VIEW_W / (VIEW_BEHIND_M + VIEW_AHEAD_M);
  const leftM = posMm / 1000 - VIEW_BEHIND_M;
  const x = (mm: number) => (mm / 1000 - leftM) * pxPerM;
  const inView = (mm: number) => x(mm) > -20 && x(mm) < VIEW_W + 20;
  const runnerX = x(posMm);
  const lift = airborne ? 22 : 0;
  const stride = steps % 2 === 0;
  const marks = Array.from({ length: 11 }, (_, k) => k * 10_000).filter(inView);
  return (
    <svg className="sprint-track" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={`${Math.floor(posMm / 1000)} metres run`} data-sprint-track="">
      <rect className="sprint-sky" x="0" y="0" width={VIEW_W} height={GROUND_Y} />
      <rect className="sprint-lane" x="0" y={GROUND_Y} width={VIEW_W} height={VIEW_H - GROUND_Y} />
      {marks.map((m) => (
        <g key={m}>
          <line className="sprint-mark" x1={x(m)} x2={x(m)} y1={GROUND_Y} y2={VIEW_H} />
          <text className="sprint-mark-text" x={x(m) + 3} y={VIEW_H - 6}>
            {m / 1000} m
          </text>
        </g>
      ))}
      {inView(SPRINT_DISTANCE_MM) ? <rect className="sprint-finish" x={x(SPRINT_DISTANCE_MM) - 3} y={GROUND_Y - 70} width="6" height={70 + VIEW_H - GROUND_Y} /> : null}
      {puzzle.hurdles.map((h, k) =>
        inView(h) ? (
          <g key={h} data-sprint-hurdle={k} data-state={hurdles[k] === true ? "cleared" : hurdles[k] === false ? "knocked" : "ahead"}>
            {hurdles[k] === null ? <rect className="sprint-window" x={x(h - puzzle.zoneFarMm)} y={GROUND_Y} width={x(h - puzzle.zoneNearMm) - x(h - puzzle.zoneFarMm)} height="7" /> : null}
            <g className="sprint-hurdle" transform={hurdles[k] === false ? `rotate(70 ${x(h)} ${GROUND_Y})` : undefined}>
              <line x1={x(h) - 6} x2={x(h) - 6} y1={GROUND_Y} y2={GROUND_Y - 34} />
              <line x1={x(h) + 6} x2={x(h) + 6} y1={GROUND_Y} y2={GROUND_Y - 34} />
              <rect x={x(h) - 9} y={GROUND_Y - 38} width="18" height="7" rx="2" />
            </g>
          </g>
        ) : null,
      )}
      <g className="sprint-runner" data-stumbling={stumbling ? "true" : "false"} transform={`translate(${runnerX} ${GROUND_Y - lift}) rotate(${stumbling ? 24 : airborne ? -8 : 6})`}>
        <circle cx="4" cy="-50" r="7" />
        <line x1="2" y1="-42" x2="-2" y2="-20" />
        <line x1="1" y1="-36" x2={stride ? 12 : -10} y2={stride ? -28 : -26} />
        <line x1="1" y1="-36" x2={stride ? -10 : 12} y2={stride ? -26 : -28} />
        <line x1="-2" y1="-20" x2={airborne ? 14 : stride ? 10 : -8} y2={airborne ? -12 : 0} />
        <line x1="-2" y1="-20" x2={airborne ? -12 : stride ? -9 : 9} y2={airborne ? -6 : 0} />
      </g>
    </svg>
  );
}

/** The starter's call at round-clock `t`. */
export function sprintStarterText(puzzle: Pick<SprintPuzzleData, "goMs">, t: number): string | null {
  if (t < puzzle.goMs - 1_600) return "On your marks";
  if (t < puzzle.goMs) return "Set";
  if (t < puzzle.goMs + 600) return "GO!";
  return null;
}

/** How long the in-world finishes run before the reveal (the frame waits for them): the win's run-on, photo finish
 * and RUN BANKED; the buzzer's pull-up, scoreboard and RUN BANKED. */
export const SPRINT_WIN_HOLD_MS = 3_400;
export const SPRINT_LOSS_HOLD_MS = 2_600;
/** When the finishes' pieces appear (ms after the line or the buzzer). */
const WIN_BOARD_MS = 700;
const WIN_BANKED_MS = 1_900;
const LOSS_BANKED_MS = 1_200;

const SHOE = (
  <svg className="sprint-shoe" viewBox="0 0 26 26" aria-hidden="true">
    <path d="M4 17c0-3 1-7 3-9l3 2c2 1 4 1 6 0l1 3c2 1 5 2 5 4v2H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M4 21h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The beat meter's last eight steps: g in rhythm, a loose (a fresh start), r a stumble or a mistimed jump. */
export function sprintBeats(outcomes: readonly SprintStepOutcome[], inputs: readonly SprintInput[]): string {
  const out: string[] = [];
  let chain = 0;
  outcomes.forEach((o, i) => {
    const k = inputs[i]?.k;
    if (o === "step") {
      chain++;
      out.push(chain >= 3 ? "g" : "a");
    } else if (o === "jump") {
      chain = 0;
      out.push("g");
    } else if (o === "stumble" || o === "mistimed" || o === "badDip") {
      chain = 0;
      out.push("r");
    } else if (o === "dip") out.push("g");
    else if (o === "down" && (k === "L" || k === "R")) out.push("r");
  });
  return out.slice(-8).join("").padEnd(8, ".");
}

function SprintStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = sprintDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.goMs}:${deal.hurdles.join(".")}` : "";
  const log = useRef<SprintInput[]>([]);
  const submitted = useRef("");
  const press = useRef<Map<number, { y: number; index: number; jumped: boolean; side: "L" | "R" }>>(new Map());
  const [down, setDown] = useState<{ side: "L" | "R"; swipe: "up" | "down" | null } | null>(null);
  // Bumped on every change to the log (a swipe can take a press back and add a jump: the same length, a new log).
  const [logVersion, setLogVersion] = useState(0);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);
  const box = useRef<HTMLDivElement | null>(null);
  const frameOn = usePuzzleFrameOn();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 390, h: 700 });
  const reduced = useReducedMotion();
  const heard = useRef<{ n: number; cleared: number; knocks: number; slips: number; dip: boolean; go: boolean; set: boolean; end: boolean }>({ n: 0, cleared: 0, knocks: 0, slips: 0, dip: false, go: false, set: false, end: false });

  useEffect(() => {
    log.current = [];
    heard.current = { n: 0, cleared: 0, knocks: 0, slips: 0, dip: false, go: false, set: false, end: false };
    setLogVersion((v) => v + 1);
  }, [key]);

  // A frame-accurate local clock, so the runner moves smoothly.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const at = serverNow() - phaseStartedAt;
      setT(at);
      // The shot tools read the round clock (dev only).
      if (import.meta.env?.DEV && typeof window !== "undefined") Object.assign(window as unknown as object, { __duelzSprintT: at, __duelzSprintNow: () => serverNow() - phaseStartedAt, __duelzSprintDeal: deal, __duelzSprintLog: log.current });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt]);

  // The world fills the stage's box: measured, and drawn at the device's pixel ratio.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      // Layout size (not getBoundingClientRect: a transform on the way in would shrink the world for good).
      const r = { width: el.clientWidth, height: el.clientHeight };
      if (r.width > 0 && r.height > 0) setSize((s) => (Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5 ? s : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const limit = deal ? sprintTimeLimitMs(deal) : SPRINT_TIME_MS;
  const replay = useMemo(() => (deal ? replaySprint(deal, log.current, Math.max(deal.goMs, Math.min(t, limit))) : null), [deal, logVersion, t, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeSprintLog(log.current));
  }, [logVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const over = !!replay && (replay.raceMs !== null || t >= limit);
  // The line or the buzzer: send the log once.
  useEffect(() => {
    if (!deal || locked || !over || submitted.current === key) return;
    submitted.current = key;
    // The buzzer's loss is drawn in the world (the scoreboard, the trail, RUN BANKED): it is the round's finish, so the
    // shared "At the buzzer" steps aside for it (the line's win claims it through the frame's board finish).
    if (replay!.raceMs === null) claimFinishMoment("sprint", reduced ? 1_200 : SPRINT_LOSS_HOLD_MS);
    onSubmit(encodeSprintLog(log.current));
  }, [over, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // The finishes are drawn in the world (the line, the photo finish, the buzzer's scoreboard): the frame waits for them.
  useBoardFinish({ win: () => (reduced ? 1_200 : SPRINT_WIN_HOLD_MS), loss: () => (reduced ? 1_200 : SPRINT_LOSS_HOLD_MS), replacesTally: true });

  const stamp = () => Math.max(Math.round(serverNow() - phaseStartedAt), log.current[log.current.length - 1]?.t ?? 0);
  const add = (k: SprintInputKind): number => {
    if (locked || over || log.current.length >= SPRINT_LOG_MAX) return -1;
    const at = stamp();
    if (at < 0) return -1;
    log.current = [...log.current, { k, t: at }];
    setLogVersion((v) => v + 1);
    return log.current.length - 1;
  };
  const swipeFrom = (index: number, k: "J" | "D") => {
    // The press that became a swipe is taken back if nothing came after it; the jump (up) or dip (down) is logged now.
    if (index >= 0 && index === log.current.length - 1 && (log.current[index]!.k === "L" || log.current[index]!.k === "R")) log.current = log.current.slice(0, -1);
    add(k);
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key;
      if (k === "f" || k === "F" || k === "ArrowLeft") add("L");
      else if (k === "j" || k === "J" || k === "ArrowRight") add("R");
      else if (k === " " || k === "ArrowUp") add("J");
      else if (k === "ArrowDown" || k === "s" || k === "S") add("D");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const now = deal ? Math.max(deal.goMs, Math.min(t, limit)) : 0;
  const L = useMemo(() => sprintLayout(size.w, size.h), [size.w, size.h]);
  // When the line was crossed on the round clock (the dip's saving is off the time, not off the picture).
  const crossT = deal && replay && replay.raceMs !== null ? deal.goMs + (replay.splits[9] ?? replay.raceMs) : null;
  const since = crossT !== null ? Math.max(0, t - crossT) : t >= limit ? Math.max(0, t - limit) : -1;
  const won = crossT !== null;
  const lost = !won && !!deal && t >= limit;

  // Sounds: each new event in the replay plays its cue once (display only, never fed back).
  useEffect(() => {
    if (!deal || !replay) return;
    const h = heard.current;
    if (!h.set && t >= deal.goMs - 1_600 && t < deal.goMs) {
      h.set = true;
      soundCue("sprint.set");
    }
    if (!h.go && t >= deal.goMs && t < deal.goMs + 600) {
      h.go = true;
      soundCue("sprint.go");
    }
    const outs = replay.outcomes;
    for (let i = h.n; i < outs.length; i++) {
      const o = outs[i];
      if (o === "step") soundCue("sprint.step");
      else if (o === "stumble" || o === "badDip" || o === "mistimed") soundCue("sprint.stumble");
      else if (o === "dip") soundCue("sprint.dip");
    }
    h.n = outs.length;
    if (replay.cleared > h.cleared) soundCue("sprint.clear");
    if (replay.knocks > h.knocks) soundCue("sprint.knock");
    h.cleared = replay.cleared;
    h.knocks = replay.knocks;
    if (!h.end && (won || lost)) {
      h.end = true;
      soundCue(won ? "sprint.finish" : "sprint.buzzer");
    }
  }, [replay, t]); // eslint-disable-line react-hooks/exhaustive-deps

  // The world, drawn every frame from the replay.
  useEffect(() => {
    const c = canvas.current;
    if (!deal || !replay || !c) return;
    const ctx = typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!ctx) return;
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    const bw = Math.round(L.W * dpr);
    const bh = Math.round(L.H * dpr);
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, L.W, L.H);
    const posM = replay.distanceMm / 1000 + (won ? Math.min(2.5, (since / 1000) * 4.2) * (reduced ? 0 : 1) + (reduced ? 2.5 : 0) : 0);
    const next = deal.hurdles.findIndex((h, k) => replay.hurdles[k] === null && h > replay.distanceMm);
    const strip = next >= 0 && !over ? ([(deal.hurdles[next]! - deal.zoneFarMm) / 1000, (deal.hurdles[next]! - deal.zoneNearMm) / 1000] as const) : null;
    const air = replay.end.airUntil > now ? L.CAPT_H * 0.6 * Math.sin((Math.PI * (now - (replay.end.airUntil - SPRINT_AIR_MS))) / SPRINT_AIR_MS) : 0;
    const stumbling = now - replay.end.stumbleAt < SPRINT_STUMBLE_MS;
    const finalStretch = replay.distanceMm >= SPRINT_DISTANCE_MM - SPRINT_DIP_ZONE_MM;
    drawStadium(ctx, L, {
      pos: posM,
      blur: replay.end.v > 7_000 && !over,
      flash: won && since < 2_400,
      cheer: won,
      dimFrom: lost ? replay.distanceMm / 1000 + 0.6 : null,
      trail: lost ? replay.trail : null,
      hurdles: deal.hurdles.map((h) => h / 1000),
      states: replay.hurdles,
      strip,
      tape: posM > 82 ? (won ? "broken" : "whole") : null,
      board: (won && since >= WIN_BOARD_MS) || lost,
    });
    if (won && since >= WIN_BOARD_MS) drawPhotoFinish(ctx, L);
    if (lost) drawBoardPlain(ctx, L);
    const running = t >= deal.goMs && !lost && !(won && since >= WIN_BOARD_MS);
    drawRunner(ctx, L, {
      kind: won && since >= WIN_BOARD_MS ? "win" : running ? "run" : "ready",
      phase: ((replay.distanceMm / 1000 / 2.2) % 1 + 1) % 1,
      lean: won ? Math.max(0, 0.62 - since / 900) : stumbling ? 0.55 : replay.dip && finalStretch ? 0.62 : air > 0 ? 0.22 : 0,
      air,
      speedLines: running && replay.end.v > 7_500,
      dust: stumbling,
      t: won ? Math.max(0, since - WIN_BOARD_MS) : 300,
    });
  });

  // The race clock: white in the header from the gun to the line, as the signed gallery has it.
  const raceMs = deal && replay ? (replay.raceMs ?? Math.max(0, now - deal.goMs)) : 0;
  // Joe, 18 Dec 2026: in the header's right, as the signed gallery has it (lib/gameFrame/headerClock.ts), on the live round only.
  const clockText = deal && replay && frameOn ? fmtTime(raceMs) : null;
  useEffect(() => {
    publishHeaderClock(clockText ? { text: clockText } : null);
  }, [clockText]);
  useEffect(() => () => publishHeaderClock(null), []);

  if (!deal || !replay) return null;

  const onDown = (side: "L" | "R") => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const index = add(side);
    press.current.set(e.pointerId, { y: e.clientY, index, jumped: false, side });
    setDown({ side, swipe: null });
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current.get(e.pointerId);
    if (!p || p.jumped || Math.abs(p.y - e.clientY) < SWIPE_PX) return;
    p.jumped = true;
    const up = p.y > e.clientY;
    swipeFrom(p.index, up ? "J" : "D");
    setDown({ side: p.side, swipe: up ? "up" : "down" });
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    press.current.delete(e.pointerId);
    setDown(null);
  };

  const starter = sprintStarterText(deal, t);
  const airborne = replay.end.airUntil > now;
  const stumbling = now - replay.end.stumbleAt < SPRINT_STUMBLE_MS;
  const nextSide = (() => {
    for (let i = log.current.length - 1; i >= 0; i--) {
      const k = log.current[i]!.k;
      if (k === "L") return "R";
      if (k === "R") return "L";
    }
    return "L";
  })();
  const lastClear = (() => {
    for (let i = log.current.length - 1; i >= 0; i--) if (replay.outcomes[i] === "jump") return log.current[i]!.t;
    return -1;
  })();
  const myLane = L.lanes[SPRINT_MY_LANE]!;
  const juiceAt = { left: L.RUNNER_X + L.CAPT_H * 0.4, top: myLane.y - L.CAPT_H * 0.95 };
  const shortM = Math.max(0, Math.ceil((SPRINT_DISTANCE_MM - replay.distanceMm) / 1000));
  const beats = sprintBeats(replay.outcomes, log.current);
  const agreed = sprintAgreed(deal);
  // The first beats after a stumble: when the runner's feet are back, which thumbs to tap (sprintRev 2).
  const beatCue = agreed && !over && !stumbling && now >= deal.goMs && replay.end.stumbleAt > 0 && now - replay.end.stumbleAt < SPRINT_STUMBLE_MS + BEAT_CUE_MS;
  const firstHint = t < deal.goMs + 1_500 && replay.steps === 0;

  return (
    <div className="sprint-stage" data-sprint-stage="" data-level={deal.level ?? "normal"} data-sprint-end={won ? "win" : lost ? "loss" : ""}>
      <div className="sprint-world" ref={box}>
        <canvas ref={canvas} className="sprint-canvas" data-sprint-track="" role="img" aria-label={`${Math.floor(replay.distanceMm / 1000)} metres run, ${replay.cleared} of ${deal.hurdles.length} hurdles cleared`} style={{ width: `${L.W}px`, height: `${L.H}px` }} />
        <ol className="sprint-sr">
          {deal.hurdles.map((h, k) => (
            <li key={h} data-sprint-hurdle={k} data-state={replay.hurdles[k] === true ? "cleared" : replay.hurdles[k] === false ? "knocked" : "ahead"}>
              Hurdle {k + 1} at {(h / 1000).toFixed(1)} m: {replay.hurdles[k] === true ? "cleared" : replay.hurdles[k] === false ? "knocked" : "ahead"}
            </li>
          ))}
        </ol>
        <div className="sprint-hud" data-sprint-hud="">
          <div className="sprint-chip">
            <span className="sprint-chipk">M</span>
            <span className="sprint-chipv">{Math.floor(replay.distanceMm / 1000)}</span>
          </div>
          <div className="sprint-chip">
            <span className="sprint-chipk">Hurdles</span>
            <span className="sprint-chipv">
              {replay.cleared}/{deal.hurdles.length}
            </span>
          </div>
          <div className="sprint-chip sprint-beat" aria-label="Your last eight steps">
            <span className="sprint-chipk">Beat</span>
            {beats.split("").map((b, i) => (
              <i key={i} className="sprint-bd" data-beat={b} />
            ))}
          </div>
        </div>
        {starter && !won ? (
          <div className="sprint-juice sprint-pill" data-sprint-starter="" data-go={starter === "GO!" ? "true" : "false"} style={{ top: `${Math.round(L.lanes[0]!.y + 10)}px` }}>
            {starter.toUpperCase()}
          </div>
        ) : null}
        {!won && !lost && airborne && lastClear >= 0 && now - lastClear < SPRINT_AIR_MS + 200 ? (
          <div className="sprint-juice" style={{ left: `${juiceAt.left}px`, top: `${juiceAt.top}px` }}>
            CLEAR
          </div>
        ) : null}
        {!won && !lost && stumbling ? (
          <div className="sprint-juice" data-tone="red" style={{ left: `${juiceAt.left}px`, top: `${juiceAt.top}px` }}>
            STUMBLE
          </div>
        ) : null}
        {beatCue ? (
          <div className="sprint-juice" data-sprint-beat-cue="" style={{ left: `${juiceAt.left}px`, top: `${juiceAt.top}px` }}>
            LEFT · RIGHT · LEFT
          </div>
        ) : null}
        {replay.dip && replay.dip.savedMs > 0 && (!won || since < WIN_BOARD_MS) ? (
          <div className="sprint-juice" data-sprint-dip="" style={{ left: `${L.RUNNER_X + L.CAPT_H * 1.15}px`, top: `${myLane.y - L.CAPT_H * 0.3}px` }}>
            DIP −{fmtDip(replay.dip.savedMs)} s
          </div>
        ) : null}
        {won && since >= WIN_BOARD_MS ? (
          <div className="sprint-board" data-sprint-finish="" style={{ left: `${L.board.x}px`, top: `${L.board.y}px`, width: `${L.board.w}px`, height: `${L.board.h}px` }}>
            <span className="sprint-boardt">PHOTO FINISH</span>
            <span className="sprint-boardv" data-at="top">
              {fmtTime(replay.raceMs!)}
            </span>
            {replay.dip && replay.dip.savedMs > 0 ? <span className="sprint-boards">DIP −{fmtDip(replay.dip.savedMs)} S</span> : agreed ? <span className="sprint-boards">NO DIP · 0.5 S LOST</span> : null}
          </div>
        ) : null}
        {lost ? (
          <>
            <div className="sprint-board" data-plain="" style={{ left: `${L.board.x}px`, top: `${L.board.y}px`, width: `${L.board.w}px`, height: `${L.board.h}px` }}>
              <span className="sprint-boardt">TIME</span>
              <span className="sprint-boardv" data-at="middle">
                {Math.floor(replay.distanceMm / 1000)} m
              </span>
              <span className="sprint-boards" data-tone="gold">
                {agreed ? `${replay.cleared}/${deal.hurdles.length} HURDLES` : `${Math.floor(replay.rhythmMm / 1000)} M IN RHYTHM`}
              </span>
            </div>
            {since < LOSS_BANKED_MS ? (
              <div className="sprint-juice sprint-pill" data-tone="red" style={{ top: `${Math.round(L.lanes[0]!.y + 10)}px` }}>
                TIME · {shortM} M SHORT
              </div>
            ) : null}
          </>
        ) : null}
        {(won && since >= WIN_BANKED_MS) || (lost && since >= LOSS_BANKED_MS) ? (
          <div className="sprint-banked" data-sprint-banked="" style={{ top: `${L.WB - 52}px` }}>
            RUN BANKED
          </div>
        ) : null}
        <div className="sprint-pads" data-game-controls="pad" style={{ height: `${L.PADS}px` }}>
          {firstHint ? <div className="sprint-pads-hint">TAP LEFT, RIGHT · SWIPE UP TO JUMP</div> : null}
          {(["L", "R"] as const).map((side) => {
            const isDown = down?.side === side;
            return (
              <button
                key={side}
                type="button"
                className="sprint-pad"
                data-sprint-pad={side}
                data-next={!over && t >= deal.goMs - 1_600 && nextSide === side ? "true" : "false"}
                data-down={isDown ? "true" : "false"}
                data-swipe={isDown && down?.swipe ? down.swipe : "none"}
                data-off={over || stumbling ? "true" : "false"}
                disabled={locked || over}
                onPointerDown={onDown(side)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label={side === "L" ? "Left thumb: step (swipe up to jump, down to dip)" : "Right thumb: step (swipe up to jump, down to dip)"}
              >
                <span className="sprint-shoe-wrap" data-side={side}>
                  {SHOE}
                </span>
                <span className="sprint-padk">{side === "L" ? "LEFT" : "RIGHT"}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A fixed example for the round intro: a runner before a hurdle, its take-off window marked, and the two thumbs. */
function SprintIntroExample() {
  const example: SprintPuzzleData = {
    type: "sprint",
    goMs: 3_000,
    hurdles: [13_000, 21_500],
    zoneFarMm: 2_400,
    zoneNearMm: 600,
    rhythmTolPct: 40,
    speedFullMs: 11_000,
    speedZeroMs: 20_000,
  };
  return (
    <div className="sprint-example" data-sprint-example="">
      <SprintTrack puzzle={example} posMm={9_000} airborne={false} stumbling={false} steps={1} hurdles={[null, null]} />
      <p>Tap left, right, left in a steady beat. Swipe up in the gold strip before each hurdle.</p>
    </div>
  );
}

/** What the reveal reads: the server's stored breakdown when the round has one, else the same replay from the answer. */
function sprintRevealFigures(puzzle: SprintPuzzleData, myAnswer: string | null, extra: Record<string, unknown> | null | undefined) {
  const num = (k: string) => (typeof extra?.[k] === "number" ? (extra[k] as number) : null);
  const inputs = myAnswer ? decodeSprintLog(myAnswer, sprintTimeLimitMs(puzzle)).inputs : [];
  const stored = !!extra && Array.isArray(extra["splits"]) && Array.isArray(extra["hurdles"]);
  // The picture's pieces are stored from the server's replay (trail, slips, each 10 m's run); a round stored without
  // them (or a practice round shown from the answer) replays the log for them, display only.
  const r = stored && Array.isArray(extra!["trail"]) && Array.isArray(extra!["legs"]) ? null : replaySprint(puzzle, inputs);
  if (stored) {
    const hurdles = extra!["hurdles"] as (boolean | null)[];
    const splits = extra!["splits"] as (number | null)[];
    const dipAtMm = num("dipAtMm");
    const dipSavedMs = num("dipSavedMs");
    return {
      raceMs: num("raceMs"),
      distanceMm: num("distanceMm") ?? 0,
      rhythmMm: num("rhythmMm") ?? 0,
      stumbles: num("stumbles") ?? 0,
      mistimed: num("mistimed") ?? 0,
      cleared: num("cleared") ?? 0,
      topSpeed: num("topSpeed") ?? 0,
      dipSavedMs,
      dipAtMm,
      badDips: num("badDips") ?? 0,
      splits,
      hurdles,
      trail: (r ? r.trail : (extra!["trail"] as [number, number, 0 | 1][])) ?? [],
      slipsMm: (r ? r.slipsMm : (extra!["slipsMm"] as number[])) ?? [],
      legs: r ? sprintLegs(puzzle, r) : (extra!["legs"] as (SprintLegKind | null)[]),
    };
  }
  const rr = r!;
  return {
    raceMs: rr.raceMs,
    distanceMm: rr.distanceMm,
    rhythmMm: rr.rhythmMm,
    stumbles: rr.stumbles,
    mistimed: rr.mistimed,
    cleared: rr.cleared,
    topSpeed: rr.topSpeed,
    dipSavedMs: rr.dip ? rr.dip.savedMs : null,
    dipAtMm: rr.dip ? rr.dip.atMm : null,
    badDips: rr.badDips,
    splits: rr.splits,
    hurdles: rr.hurdles,
    trail: rr.trail,
    slipsMm: rr.slipsMm,
    legs: sprintLegs(puzzle, rr),
  };
}

/** The reveal's dip card: the time it took off, or that it came early or not at all. */
function sprintDipText(savedMs: number | null, badDips: number): string {
  if (savedMs !== null && savedMs > 0) return `−${fmtDip(savedMs)} s`;
  if (badDips > 0) return "Too early";
  if (savedMs === 0) return "Too far out";
  return "None";
}

/** The YOUR RACE picture on a canvas of its own (display only). */
function SprintRaceStrip({ f, hurdles, height }: { f: ReturnType<typeof sprintRevealFigures>; hurdles: readonly number[]; height: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(340);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // The layout width (clientWidth ignores the reveal's scale-in transform, which getBoundingClientRect would measure).
    const ro = new ResizeObserver(() => setW(Math.max(120, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current;
    const ctx = c && typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!c || !ctx) return;
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRaceStrip(ctx, w, height, { trail: f.trail, hurdles, states: f.hurdles, slipsMm: f.slipsMm, endMm: f.raceMs !== null ? SPRINT_DISTANCE_MM : f.distanceMm, dipAtMm: f.dipSavedMs !== null && f.dipSavedMs > 0 ? f.dipAtMm : null });
  });
  const mx = (m: number) => 12 + ((w - 26) * m) / 100;
  return (
    <div className="sprint-rvpic" ref={wrap} style={{ height: `${height}px` }} data-sprint-race="">
      <canvas ref={ref} style={{ width: `${w}px`, height: `${height}px` }} role="img" aria-label="Your race from the start to the line" />
      <span className="sprint-rvlbl" data-tone="gold" style={{ left: "10px", top: "6px" }}>
        YOUR RACE
      </span>
      {(
        [
          [0, "0"],
          [50, "50 m"],
          [100, "100"],
        ] as const
      ).map(([m, label]) => (
        <span key={m} className="sprint-rvlbl" style={{ left: `${Math.round(mx(m) - (m === 0 ? 0 : m === 100 ? 22 : 16))}px`, top: `${height - 15}px` }}>
          {label}
        </span>
      ))}
    </div>
  );
}

function SprintReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = sprintDealOf(stored);
  const [tall, setTall] = useState(true);
  useEffect(() => {
    if (typeof window !== "undefined") setTall(window.innerHeight > 700);
  }, []);
  if (!puzzle) return null;
  const f = sprintRevealFigures(puzzle, myAnswer, myExtra);
  const laps = f.splits.map((s, i) => (s === null ? null : s - (i > 0 ? (f.splits[i - 1] ?? 0) : 0)));
  const shown = laps.filter((l): l is number => l !== null);
  const best = shown.length ? Math.min(...shown) : 0;
  const finished = f.raceMs !== null;
  const agreed = sprintAgreed(puzzle);
  const slips = sprintSlips(puzzle, f);
  const dipped = f.dipSavedMs !== null && f.dipSavedMs > 0;
  const line = finished
    ? [`${fmtTime(f.raceMs!)} s`, `${f.cleared} clean hurdle${f.cleared === 1 ? "" : "s"}`, ...(dipped ? [`dip −${fmtDip(f.dipSavedMs!)} s`] : slips ? [`${slips} stumble${slips === 1 ? "" : "s"}`] : [])].join(" · ")
    : [`${Math.floor(f.distanceMm / 1000)} m`, agreed ? `${f.cleared}/${puzzle.hurdles.length} hurdles` : `${Math.floor(f.rhythmMm / 1000)} m in rhythm`, `${slips} stumble${slips === 1 ? "" : "s"}`].join(" · ");
  const barMax = tall ? 112 : 62;
  const nums: [string, string][] = finished
    ? [
        ["Time", `${fmtTime(f.raceMs!)} s`],
        ["Dip", sprintDipText(f.dipSavedMs, f.badDips)],
        ["Top speed", `${Math.round((f.topSpeed * 36) / 10_000)} km/h`],
        ["Hurdles", `${f.cleared}/${puzzle.hurdles.length}`],
      ]
    : [
        ["Distance", `${Math.floor(f.distanceMm / 1000)} m`],
        agreed ? ["Hurdles", `${f.cleared}/${puzzle.hurdles.length}`] : ["In rhythm", `${Math.floor(f.rhythmMm / 1000)} m`],
        [slips === 1 ? "Stumble" : "Stumbles", String(slips)],
      ];
  const key: [string, string][] = [
    ["in rhythm", SPRINT_RUN_COLOURS.rhythm],
    ["off the beat", SPRINT_RUN_COLOURS.off],
    ["stumble / knock", SPRINT_RUN_COLOURS.stumble],
    ...(dipped ? ([["dip", SPRINT_RUN_COLOURS.dip]] as [string, string][]) : []),
  ];
  return (
    <div className="sprint-rv" data-sprint-reveal="" data-finished={finished ? "true" : "false"}>
      <p className="sprint-rvline" data-fit="1">
        {line}
      </p>
      <span className="sprint-sr">
        {f.cleared} of {puzzle.hurdles.length} hurdles cleared.
      </span>
      <SprintRaceStrip f={f} hurdles={puzzle.hurdles} height={tall ? 190 : 112} />
      <div className="sprint-rvkey">
        {key.map(([label, colour]) => (
          <span key={label} className="sprint-rvkt">
            <i style={{ background: colour }} />
            {label}
          </span>
        ))}
      </div>
      <div className="sprint-rvh">Each 10 metres</div>
      <div className="sprint-rvsplits" style={{ height: `${tall ? 150 : 92}px` }} data-speed-reveal-bars="">
        {laps.map((ms, i) => {
          const kind = f.legs[i] ?? null;
          const h = ms === null ? 6 : Math.round(barMax * (best / ms));
          return (
            <div key={i} className="sprint-rvs">
              {ms === null ? (
                <div className="sprint-rvsb" data-kind="miss" style={{ height: "6px" }} />
              ) : (
                <>
                  <div className="sprint-rvsb" data-kind={kind ?? "rhythm"} style={{ height: `${h}px`, background: SPRINT_RUN_COLOURS[kind ?? "rhythm"] }} />
                  <div className="sprint-rvsv" style={{ bottom: `${18 + h}px` }}>
                    {(ms / 1000).toFixed(2)}
                  </div>
                </>
              )}
              <div className="sprint-rvst">{(i + 1) * 10}</div>
            </div>
          );
        })}
      </div>
      <div className="sprint-rvnums" style={{ ["--sprint-rv-n" as string]: nums.length }}>
        {nums.map(([k, v]) => (
          <div key={k} className="sprint-rvnum">
            <div className="sprint-rvv">{v}</div>
            <div className="sprint-rvk">{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key, category ("speed") and generate (`generateSprint(gameSeed(...), level)`),
 * which the second half adds beside the registry entry. `timeLimitMs` is the round's clock.
 */
export const sprintPuzzleParts = {
  name: SPRINT_NAME,
  timeLimitMs: SPRINT_TIME_MS,
  /** Graded from the input log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your race",
  instructions: {
    goal: "Run 100 metres over the hurdles as fast as you can.",
    how: [
      { action: "Tap left, right, left…", detail: "a steady beat is faster than mashing." },
      { action: "Out of rhythm, or the same thumb twice,", detail: "and you stumble." },
      { action: "Swipe up", detail: "in the gold strip before each hurdle to clear it." },
      { action: "Swipe down", detail: "at the line to dip." },
    ],
    score: sprintHelp(),
  } satisfies PuzzleInstructions,
  IntroExample: SprintIntroExample,
  Stage: SprintStage,
  Reveal: SprintReveal,
};

export { SprintStage, SprintReveal, SprintIntroExample };

/** Hundred Metres' definition (Speed). The deal is the server's (generate.server.ts `generateSprint`); this placeholder only fills the field. */
/** Stage 12's shared finish: "Finished the race", or the metres run of the 100 ("42 of 100 metres"), from the run's own replay. Display only. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = sprintDealOf(puzzle);
  if (!deal) return null;
  const result = replaySprint(deal, decodeSprintLog(answer, sprintTimeLimitMs(deal)).inputs);
  if (result.raceMs !== null) return { text: "Finished the race" };
  return count(Math.floor(result.distanceMm / 1000), 100, "metres", { one: "metre" });
}

export const sprintPuzzle: PuzzleDefinition = {
  ...sprintPuzzleParts,
  achieved,
  key: "sprint",
  category: "speed",
  generate: () =>
    ({ type: "sprint", sprintRev: 1, goMs: 3_000, hurdles: [], zoneFarMm: 2_400, zoneNearMm: 600, rhythmTolPct: 40, speedFullMs: 11_000, speedZeroMs: 20_000 }) satisfies SprintPuzzleData,
};
