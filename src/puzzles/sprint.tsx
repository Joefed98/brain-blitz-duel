/**
 * Hundred Metres. The stage draws the server replay of its own timed inputs.
 * Earlier rounds use their original press and retract gesture. Revision 3
 * commits a short flick at contact, or a planted step and its later swipe.
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { SprintPads } from "./SprintPads";
import { SprintSignals } from "./SprintSignals";
import { SprintJumps } from "./SprintJumps";
import { readTakeoffs } from "./sprintTakeoffs";
import { useStageState } from "@/lib/duel/stageState";
import { serverNow } from "@/lib/duel/clock";
import {
  SPRINT_AIR_MS,
  SPRINT_DIP_ZONE_MM,
  SPRINT_DISTANCE_MM,
  SPRINT_LOG_MAX,
  SPRINT_STUMBLE_MS,
  SPRINT_TIME_MS,
  SPRINT_TICK_MS,
  sprintStride,
  decodeSprintLog,
  encodeSprintLog,
  replaySprint,
  sprintAgreed,
  sprintDealOf,
  sprintLegs,
  sprintSlips,
  sprintTimeLimitMs,
  type SprintInput,
  type SprintInputKind,
  type SprintLegKind,
  type SprintPuzzleData,
} from "@/lib/duel/sprint";
import { stripTimeline } from "@/lib/duel/standard/timeline";
import { sprintHelp } from "@/lib/duel/standard/sprintRules";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { useBoardFinish, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { NoInstructions } from "@/components/frame/Placement";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { publishHeaderClock } from "@/lib/gameFrame/headerClock";
import { useReducedMotion } from "@/lib/motion";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { soundCue } from "./logicFx";
import { withCharacter } from "@/lib/arcade/cast/cast";
import { characterEquipped } from "@/lib/skins/equipped";
import { onDressed } from "@/lib/arcade/cast/castSuit.renderer";
import { useCharacterRef } from "@/lib/squad/useCharacter";
import {
  drawSprintScene,
  loadSprintCaptain,
  sprintDipTop,
  sprintView,
  type SprintPose,
} from "./sprintLook.renderer";
import { SprintBox, SprintDistance, SprintFinishWords } from "./sprintLook";
import { SPRINT_RUN_COLOURS, drawRaceStrip } from "./sprintStrip";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./sprint.css";

export const SPRINT_NAME = "Hundred Metres";

/** A press that moves this far up before it lifts is a jump. */
const SWIPE_PX = 24;

/** The track view: metres shown behind and ahead of the runner, and the drawing's size. */
const VIEW_BEHIND_M = 5;
const VIEW_AHEAD_M = 20;
const VIEW_W = 360;
const VIEW_H = 150;
const GROUND_Y = 118;

const fmtTime = (ms: number) => (ms / 1000).toFixed(2);
/** The whole metres still to run. */
const metresShort = (mm: number) => Math.max(0, Math.ceil((SPRINT_DISTANCE_MM - mm) / 1000));
/** A dip's saving: "0.5" for a whole tenth, else hundredths ("0.25"). */
const fmtDip = (ms: number) =>
  ms % 100 === 0 ? (ms / 1000).toFixed(1) : (ms / 100 / 10).toFixed(2);

/** The runner and the track around it at one moment (display only). */
export function SprintTrack({
  puzzle,
  posMm,
  airborne,
  stumbling,
  steps,
  hurdles,
}: {
  puzzle: SprintPuzzleData;
  posMm: number;
  airborne: boolean;
  stumbling: boolean;
  steps: number;
  hurdles: readonly (boolean | null)[];
}) {
  const pxPerM = VIEW_W / (VIEW_BEHIND_M + VIEW_AHEAD_M);
  const leftM = posMm / 1000 - VIEW_BEHIND_M;
  const x = (mm: number) => (mm / 1000 - leftM) * pxPerM;
  const inView = (mm: number) => x(mm) > -20 && x(mm) < VIEW_W + 20;
  const runnerX = x(posMm);
  const lift = airborne ? 22 : 0;
  const stride = steps % 2 === 0;
  const marks = Array.from({ length: 11 }, (_, k) => k * 10_000).filter(inView);
  return (
    <svg
      className="sprint-track"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`${Math.floor(posMm / 1000)} metres run`}
      data-sprint-track=""
    >
      <rect className="sprint-sky" x="0" y="0" width={VIEW_W} height={GROUND_Y} />
      <rect className="sprint-lane" x="0" y={GROUND_Y} width={VIEW_W} height={VIEW_H - GROUND_Y} />
      {marks.map((m) => (
        <g key={m}>
          <line className="sprint-mark" x1={x(m)} x2={x(m)} y1={GROUND_Y} y2={VIEW_H} />
          {/* A mark at the edge keeps its line and drops its words, which the frame would cut. */}
          {x(m) < VIEW_W - 34 ? (
            <text className="sprint-mark-text" x={x(m) + 3} y={VIEW_H - 6}>
              {m / 1000} m
            </text>
          ) : null}
        </g>
      ))}
      {inView(SPRINT_DISTANCE_MM) ? (
        <rect
          className="sprint-finish"
          x={x(SPRINT_DISTANCE_MM) - 3}
          y={GROUND_Y - 70}
          width="6"
          height={70 + VIEW_H - GROUND_Y}
        />
      ) : null}
      {puzzle.hurdles.map((h, k) =>
        inView(h) ? (
          <g
            key={h}
            data-sprint-hurdle={k}
            data-state={
              hurdles[k] === true ? "cleared" : hurdles[k] === false ? "knocked" : "ahead"
            }
          >
            {hurdles[k] === null ? (
              <rect
                className="sprint-window"
                x={x(h - puzzle.zoneFarMm)}
                y={GROUND_Y}
                width={x(h - puzzle.zoneNearMm) - x(h - puzzle.zoneFarMm)}
                height="7"
              />
            ) : null}
            <g
              className="sprint-hurdle"
              transform={hurdles[k] === false ? `rotate(70 ${x(h)} ${GROUND_Y})` : undefined}
            >
              <line x1={x(h) - 6} x2={x(h) - 6} y1={GROUND_Y} y2={GROUND_Y - 34} />
              <line x1={x(h) + 6} x2={x(h) + 6} y1={GROUND_Y} y2={GROUND_Y - 34} />
              <rect x={x(h) - 9} y={GROUND_Y - 38} width="18" height="7" rx="2" />
            </g>
          </g>
        ) : null,
      )}
      <g
        className="sprint-runner"
        data-stumbling={stumbling ? "true" : "false"}
        transform={`translate(${runnerX} ${GROUND_Y - lift}) rotate(${stumbling ? 24 : airborne ? -8 : 6})`}
      >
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
export function sprintStarterText(
  puzzle: Pick<SprintPuzzleData, "goMs">,
  t: number,
): string | null {
  if (t < puzzle.goMs - 1_600) return "On your marks";
  if (t < puzzle.goMs) return "Set";
  if (t < puzzle.goMs + 600) return "GO!";
  return null;
}

/** How long the round's finishes run before the performance box (ms): the tape and the lights; the lone floodlight. */
export const SPRINT_WIN_HOLD_MS = 3_400;
export const SPRINT_LOSS_HOLD_MS = 3_600;
/** The line's run-on: how far he carries past the tape (metres) and how fast. */
const RUN_ON_M = 0.12;
const RUN_ON_MPS = 4.2;
/** A knocked hurdle goes over in this long, a stride of the run covers this much track, and the dip holds this long. */
const FALL_MS = 320;
const STRIDE_M = 4.4;
const DIP_MS = 420;

function SprintStage({
  puzzle,
  phaseStartedAt,
  roundNow = serverNow,
  stateKey,
  locked,
  onSubmit,
  onDraftAnswer,
}: PuzzleStageProps) {
  const deal = sprintDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.goMs}:${deal.hurdles.join(".")}` : "";
  const stride = !!deal && sprintStride(deal);
  const [stored, save] = useStageState<SprintInput[]>(stateKey ?? "", "sprintSteps", () => []);
  const restore = stride && stateKey ? stored : [];
  const log = useRef<SprintInput[]>(restore);
  const [choosing, setChoosing] = useState(false);
  const clock = useRef(roundNow);
  clock.current = stride ? roundNow : serverNow;
  const submitted = useRef("");
  const who = useCharacterRef("sprint");
  const press = useRef<Map<number, { y: number; index: number; jumped: boolean }>>(new Map());
  // Bumped on every change to the log (a swipe can take a press back and add a jump: the same length, a new log).
  const [logVersion, setLogVersion] = useState(0);
  const [t, setT] = useState(() => clock.current() - phaseStartedAt);
  const box = useRef<HTMLDivElement | null>(null);
  const frameOn = usePuzzleFrameOn();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 390, h: 700 });
  const reduced = useReducedMotion();
  const heard = useRef<{
    n: number;
    cleared: number;
    knocks: number;
    slips: number;
    dip: boolean;
    go: boolean;
    set: boolean;
    end: boolean;
  }>({ n: 0, cleared: 0, knocks: 0, slips: 0, dip: false, go: false, set: false, end: false });

  const installed = useRef<{ key: string; stateKey: string | undefined } | null>(null);
  useEffect(() => {
    if (installed.current?.key === key && installed.current.stateKey === stateKey) return;
    installed.current = { key, stateKey };
    log.current = stride && stateKey ? stored : [];
    press.current.clear();
    setChoosing(false);
    const restored =
      deal && log.current.length
        ? replaySprint(deal, log.current, Math.max(0, clock.current() - phaseStartedAt))
        : null;
    heard.current = {
      n: log.current.length,
      cleared: restored?.cleared ?? 0,
      knocks: restored?.knocks ?? 0,
      slips: 0,
      dip: !!restored?.dip,
      go: false,
      set: false,
      end: false,
    };
    setLogVersion((v) => v + 1);
  }, [key, stateKey, stored, deal, stride, phaseStartedAt]);

  // A frame-accurate local clock, so the runner moves smoothly.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      // The box is up: the last picture stands still behind it.
      const at = clock.current() - phaseStartedAt;
      if (roundEndNow("sprint")?.phase !== "box") setT(at);
      // The shot tools read the round clock (dev only).
      if (import.meta.env?.DEV && typeof window !== "undefined")
        Object.assign(window as unknown as object, {
          __duelzSprintT: at,
          __duelzSprintNow: () => serverNow() - phaseStartedAt,
          __duelzSprintDeal: deal,
          __duelzSprintLog: log.current,
        });
      raf = arenaFrame(frame, SPRINT_LOSS_HOLD_MS);
    };
    raf = arenaFrame(frame, SPRINT_LOSS_HOLD_MS);
    return () => cancelArenaFrame(frame, raf);
  }, [phaseStartedAt, deal]);

  // The world fills the stage's box: measured, and drawn at the device's pixel ratio.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      // Layout size (not getBoundingClientRect: a transform on the way in would shrink the world for good).
      const r = { width: el.clientWidth, height: el.clientHeight };
      if (r.width > 0 && r.height > 0)
        setSize((s) =>
          Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5
            ? s
            : { w: r.width, h: r.height },
        );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const limit = deal ? sprintTimeLimitMs(deal) : SPRINT_TIME_MS;
  // Show the position at which this tick accepts a jump. The original
  // render could show up to a full tick of movement in advance of play.
  const onTrack = stride ? Math.floor(t / SPRINT_TICK_MS) * SPRINT_TICK_MS : t;
  const readAt = deal ? Math.max(deal.goMs, Math.min(onTrack, limit)) : 0;
  const moves = log.current;
  const replay = useMemo(
    () => (deal ? replaySprint(deal, moves, readAt) : null),
    [deal, moves, readAt],
  );

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeSprintLog(log.current));
  }, [logVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const crossed = !!replay && (replay.raceMs !== null || t >= limit);
  // Let a flick begun at the tape resolve before submitting an upright run.
  const over = crossed && !choosing;
  // The line or the buzzer: send the log once.
  useEffect(() => {
    if (!deal || locked || !over || submitted.current === key) return;
    submitted.current = key;
    // The buzzer's loss is drawn in the world (the lone floodlight, the display): it is the round's finish, so the
    // shared "At the buzzer" steps aside for it (the line's win claims it through the frame's board finish).
    if (replay!.raceMs === null) claimFinishMoment("sprint", reduced ? 1_200 : SPRINT_LOSS_HOLD_MS);
    onSubmit(encodeSprintLog(log.current));
  }, [over, locked, key, deal, onSubmit, replay, reduced]);

  // The finishes are drawn in the world (the tape and the lights, the buzzer's display): the frame waits for them.
  useBoardFinish({
    win: () => (reduced ? 1_200 : SPRINT_WIN_HOLD_MS),
    loss: () => (reduced ? 1_200 : SPRINT_LOSS_HOLD_MS),
    replacesTally: true,
  });

  const stamp = () =>
    Math.max(Math.round(clock.current() - phaseStartedAt), log.current.at(-1)?.t ?? 0);
  const commit = (moves: SprintInput[], pending: boolean) => {
    setChoosing(pending);
    if (locked || !deal || submitted.current === key || !moves.length) return;
    const next = log.current.slice();
    for (const { k, t } of moves) {
      if (next.length >= SPRINT_LOG_MAX || t < 0 || t >= limit) continue;
      next.push({ k, t: Math.max(next.at(-1)?.t ?? 0, t) });
    }
    log.current = next;
    if (stateKey) save(next);
    setLogVersion((v) => v + 1);
  };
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
    if (
      index >= 0 &&
      index === log.current.length - 1 &&
      (log.current[index]!.k === "L" || log.current[index]!.k === "R")
    )
      log.current = log.current.slice(0, -1);
    add(k);
  };

  useEffect(() => {
    if (!deal || stride) return;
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
  });

  const now = readAt;
  const L = useMemo(() => sprintView(size.w, size.h), [size.w, size.h]);
  const end = useRoundEnd("sprint");
  // When the line was crossed on the round clock (the dip's saving is off the time, not off the picture).
  const crossT =
    deal && replay && replay.raceMs !== null
      ? deal.goMs + (replay.splits[9] ?? replay.raceMs)
      : null;
  const since =
    crossT !== null ? Math.max(0, t - crossT) : t >= limit ? Math.max(0, t - limit) : -1;
  const won = crossT !== null && over;
  const lost = !won && over && t >= limit;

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
      if (stride && o === "ignored" && !over && log.current[i]!.t >= now) break;
      h.n = i + 1;
      if (o === "step") soundCue("sprint.step");
      else if (o === "stumble" || o === "badDip" || o === "mistimed") soundCue("sprint.stumble");
      else if (o === "dip") soundCue("sprint.dip");
    }
    if (!stride) h.n = outs.length;
    if (replay.cleared > h.cleared) soundCue("sprint.clear");
    if (replay.knocks > h.knocks) soundCue("sprint.knock");
    h.cleared = replay.cleared;
    h.knocks = replay.knocks;
    if (!h.end && (won || lost)) {
      h.end = true;
      soundCue(won ? "sprint.finish" : "sprint.buzzer");
    }
  }, [replay, t]); // eslint-disable-line react-hooks/exhaustive-deps

  // His drawings load with the stage; the first frame after they land draws him.
  const [, setDrawn] = useState(false);
  useEffect(() => loadSprintCaptain(() => setDrawn(true)), []);
  // When each knocked hurdle began to fall (round clock), for its topple.
  const fell = useRef<Record<number, number>>({});
  useEffect(() => {
    fell.current = {};
  }, [key]);

  // The world, drawn every frame from the replay.
  useEffect(() => {
    const c = canvas.current;
    if (!deal || !replay || !c) return;
    const ctx = typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!ctx) return;
    const ratio = arcadeCanvasRatio();
    const bw = Math.round(L.W * ratio);
    const bh = Math.round(L.H * ratio);
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const moment = roundEndNow("sprint");
    const finishP =
      !moment || moment.type !== "sprint"
        ? 0
        : moment.phase === "finish"
          ? roundEndProgress(moment, performance.now())
          : 1;
    const still = reduced || (moment !== null && moment.phase !== "finish");
    const metres = replay.distanceMm / 1000;
    const pos =
      metres + (won ? (still ? RUN_ON_M : Math.min(RUN_ON_M, (since / 1000) * RUN_ON_MPS)) : 0);
    const next = deal.hurdles.findIndex(
      (h, k) => replay.hurdles[k] === null && h > replay.distanceMm,
    );
    const airborne = replay.end.airUntil > now;
    const air = airborne
      ? L.CAPT_H *
        0.66 *
        Math.sin((Math.PI * (now - (replay.end.airUntil - SPRINT_AIR_MS))) / SPRINT_AIR_MS)
      : 0;
    const stumbling = !over && now - replay.end.stumbleAt < SPRINT_STUMBLE_MS;
    const dipped =
      !!replay.dip &&
      !still &&
      (won ? since < DIP_MS : replay.distanceMm >= SPRINT_DISTANCE_MM - SPRINT_DIP_ZONE_MM);
    const step = Math.floor(((((metres / STRIDE_M) % 1) + 1) % 1) * 8);
    const pose: SprintPose =
      t < deal.goMs
        ? "ready"
        : dipped
          ? "dip"
          : over
            ? "run"
            : airborne
              ? "hurdle"
              : (`cycle${step}` as SprintPose);
    withCharacter(who.current, () => drawSprintScene(
      ctx,
      L,
      {
        pos,
        pose,
        lean: stumbling ? 0.3 * Math.sin((Math.PI * (now - replay.end.stumbleAt)) / SPRINT_STUMBLE_MS) : 0,
        air,
        dust: stumbling,
        hurdles: deal.hurdles.map((h, k) => {
          if (replay.hurdles[k] !== false) return { at: h / 1000, fallen: 0 };
          const from = (fell.current[k] ??= now);
          return { at: h / 1000, fallen: still ? 1 : Math.min(1, (now - from) / FALL_MS) };
        }),
        strip: next >= 0 && !over ? [(deal.hurdles[next]! - deal.zoneFarMm) / 1000, (deal.hurdles[next]! - deal.zoneNearMm) / 1000] : null,
        finish: moment ? { win: moment.outcome.result === "win", p: finishP, metres } : null,
      },
      ratio,
    )); // prettier-ignore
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
    press.current.set(e.pointerId, { y: e.clientY, index, jumped: false });
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current.get(e.pointerId);
    if (!p || p.jumped || Math.abs(p.y - e.clientY) < SWIPE_PX) return;
    p.jumped = true;
    const up = p.y > e.clientY;
    swipeFrom(p.index, up ? "J" : "D");
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    press.current.delete(e.pointerId);
  };

  const starter = sprintStarterText(deal, t);
  const shortM = metresShort(replay.distanceMm);
  const metres = Math.floor(replay.distanceMm / 1000);

  return (
    <div
      className="sprint-stage"
      data-sprint-stage=""
      data-level={deal.level ?? "normal"}
      data-sprint-end={won ? "win" : lost ? "loss" : ""}
    >
      <NoInstructions />
      <div className="sprint-world" ref={box}>
        <canvas
          ref={canvas}
          className="sprint-canvas"
          data-sprint-track=""
          role="img"
          aria-label={`${metres} ${metres === 1 ? "metre" : "metres"} run, ${replay.cleared} of ${deal.hurdles.length} hurdles cleared`}
          style={{ width: `${L.W}px`, height: `${L.H}px` }}
        />
        <ol className="sprint-sr">
          {deal.hurdles.map((h, k) => (
            <li
              key={h}
              data-sprint-hurdle={k}
              data-state={
                replay.hurdles[k] === true
                  ? "cleared"
                  : replay.hurdles[k] === false
                    ? "knocked"
                    : "ahead"
              }
            >
              Hurdle {k + 1} at {(h / 1000).toFixed(1)} m:{" "}
              {replay.hurdles[k] === true
                ? "cleared"
                : replay.hurdles[k] === false
                  ? "knocked"
                  : "ahead"}
            </li>
          ))}
        </ol>
        <SprintDistance metres={metres} />
        {stride && !over && !end ? (
          <SprintSignals puzzle={deal} run={replay} elapsed={t} view={L} />
        ) : null}
        {starter && !won ? (
          <div
            className="spl-call"
            data-sprint-starter=""
            data-go={starter === "GO!" ? "true" : "false"}
            style={{ top: `${Math.round(L.TRACK + (L.lanes[3]!.y - L.TRACK) / 2)}px` }}
          >
            {starter.toUpperCase()}
          </div>
        ) : null}
        {/* A staged race finishes too, without opening a performance box. */}
        {end || (stride && won) ? (
          <div
            style={
              won
                ? { position: "absolute", inset: `${Math.round(sprintDipTop(L))}px 0 auto` }
                : undefined
            }
          >
            <SprintFinishWords
              won={won}
              dip={
                replay.dip && replay.dip.savedMs > 0 ? (replay.dip.savedMs / 1000).toFixed(2) : null
              }
              short={shortM}
              now={reduced || end?.phase === "box"}
            />
          </div>
        ) : null}
        {/* The whole play area takes the thumbs, each on its own half: nothing is drawn for them. */}
        {stride ? (
          <SprintPads
            key={key}
            stamp={stamp}
            commit={commit}
            locked={locked || over}
            crossing={crossed}
          />
        ) : (
          <div className="sprint-pads" data-game-controls="pad">
            {(["L", "R"] as const).map((side) => (
              <button
                key={side}
                type="button"
                className="sprint-pad"
                data-sprint-pad={side}
                disabled={locked || over}
                onPointerDown={onDown(side)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label={
                  side === "L"
                    ? "Left thumb: step (swipe up to jump, down to dip)"
                    : "Right thumb: step (swipe up to jump, down to dip)"
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** A fixed example for the round intro: a runner before a hurdle, its take-off window marked, and the two thumbs. */
function SprintIntroExample() {
  const example: SprintPuzzleData = {
    type: "sprint",
    sprintRev: 3,
    goMs: 850,
    hurdles: [13_000, 21_500],
    zoneFarMm: 2_400,
    zoneNearMm: 600,
    rhythmTolPct: 40,
    speedFullMs: 10_400,
    speedZeroMs: 20_000,
  };
  return (
    <div className="sprint-example" data-sprint-example="">
      <SprintTrack
        puzzle={example}
        posMm={11_400}
        airborne={false}
        stumbling={false}
        steps={1}
        hurdles={[null, null]}
      />
      <p>Tap left, right, left. Swipe up on gold.</p>
    </div>
  );
}

/** What the reveal reads: the server's stored breakdown when the round has one, else the same replay from the answer. */
function sprintRevealFigures(
  puzzle: SprintPuzzleData,
  myAnswer: string | null,
  extra: Record<string, unknown> | null | undefined,
) {
  const num = (k: string) => (typeof extra?.[k] === "number" ? (extra[k] as number) : null);
  const inputs = myAnswer
    ? decodeSprintLog(
        sprintStride(puzzle) ? stripTimeline(myAnswer) : myAnswer,
        sprintTimeLimitMs(puzzle),
      ).inputs
    : [];
  const stored = !!extra && Array.isArray(extra["splits"]) && Array.isArray(extra["hurdles"]);
  // The picture's pieces are stored from the server's replay (trail, slips, each 10 m's run); a round stored without
  // them (or a practice round shown from the answer) replays the log for them, display only.
  const r =
    stored && Array.isArray(extra!["trail"]) && Array.isArray(extra!["legs"])
      ? null
      : replaySprint(puzzle, inputs);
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
      takeoffs: Array.isArray(extra!["takeoffs"])
        ? (extra!["takeoffs"] as [number, number][])
        : undefined,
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
    takeoffs: rr.takeoffs,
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
function SprintRaceStrip({
  f,
  hurdles,
  height,
  jumps,
}: {
  f: ReturnType<typeof sprintRevealFigures>;
  hurdles: readonly number[];
  height: number;
  jumps: ReturnType<typeof readTakeoffs>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(340);
  const [, setDrawn] = useState(0);
  const who = useCharacterRef("sprint");
  useEffect(() => {
    void characterEquipped().then(() => setDrawn((n) => n + 1));
    loadSprintCaptain(() => setDrawn((n) => n + 1));
    return onDressed(() => setDrawn((n) => n + 1));
  }, []);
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
    withCharacter(who.current, () => drawRaceStrip(ctx, w, height, { trail: f.trail, hurdles, states: f.hurdles, slipsMm: f.slipsMm, endMm: f.raceMs !== null ? SPRINT_DISTANCE_MM : f.distanceMm, dipAtMm: f.dipSavedMs !== null && f.dipSavedMs > 0 ? f.dipAtMm : null })); // prettier-ignore
  });
  const mx = (m: number) => 12 + ((w - 26) * m) / 100;
  return (
    <div className="sprint-rvpic" ref={wrap} style={{ height: `${height}px` }} data-sprint-race="">
      <canvas
        ref={ref}
        style={{ width: `${w}px`, height: `${height}px` }}
        role="img"
        aria-label="Your race from the start to the line"
      />
      {jumps.length ? (
        <SprintJumps jumps={jumps} width={w} height={height} />
      ) : (
        <span className="sprint-rvlbl" data-tone="gold" style={{ left: "10px", top: "6px" }}>
          YOUR RACE
        </span>
      )}
      {(
        [
          [0, "0"],
          [50, "50 m"],
          [100, "100"],
        ] as const
      ).map(([m, label]) => (
        <span
          key={m}
          className="sprint-rvlbl"
          style={{
            left: `${Math.round(mx(m) - (m === 0 ? 0 : m === 100 ? 22 : 16))}px`,
            top: `${height - 15}px`,
          }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function SprintReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = sprintDealOf(stored);
  // Known on the first draw: the reveal fits its boards to it, and a strip that changed height after was drawn over its key.
  const tall = typeof window === "undefined" || window.innerHeight > 700;
  if (!puzzle) return null;
  const f = sprintRevealFigures(puzzle, myAnswer, myExtra);
  const laps = f.splits.map((s, i) =>
    s === null ? null : s - (i > 0 ? (f.splits[i - 1] ?? 0) : 0),
  );
  const shown = laps.filter((l): l is number => l !== null);
  const best = shown.length ? Math.min(...shown) : 0;
  const finished = f.raceMs !== null;
  const agreed = sprintAgreed(puzzle);
  const slips = sprintSlips(puzzle, f);
  const dipped = f.dipSavedMs !== null && f.dipSavedMs > 0;
  const stride = sprintStride(puzzle);
  const jumps = stride ? readTakeoffs(puzzle, myAnswer, f) : [];
  const slipText = slips ? `${slips} stumble${slips === 1 ? "" : "s"}` : "No stumbles";
  const dipText =
    f.dipAtMm !== null
      ? `Dip ${(f.dipAtMm / 1000).toFixed(2)} m out`
      : f.badDips
        ? "Early dip"
        : "No dip";
  const line = stride
    ? finished
      ? [slipText, dipText].join(" · ")
      : `${metresShort(f.distanceMm)} m short`
    : finished
      ? [
          `${fmtTime(f.raceMs!)} s`,
          `${f.cleared} clean hurdle${f.cleared === 1 ? "" : "s"}`,
          ...(dipped
            ? [`dip −${fmtDip(f.dipSavedMs!)} s`]
            : slips
              ? [`${slips} stumble${slips === 1 ? "" : "s"}`]
              : []),
        ].join(" · ")
      : [
          `${Math.floor(f.distanceMm / 1000)} m`,
          agreed
            ? `${f.cleared}/${puzzle.hurdles.length} hurdles`
            : `${Math.floor(f.rhythmMm / 1000)} m in rhythm`,
          `${slips} stumble${slips === 1 ? "" : "s"}`,
        ].join(" · ");
  const barMax = tall ? 112 : 62;
  const nums: [string, string][] = finished
    ? [
        ["Time", `${fmtTime(f.raceMs!)} s`],
        [
          "Dip",
          stride && !dipped
            ? f.badDips
              ? "Early"
              : f.dipSavedMs === 0
                ? "0 s"
                : "None"
            : sprintDipText(f.dipSavedMs, f.badDips),
        ],
        ["Top speed", `${Math.round((f.topSpeed * 36) / 10_000)} km/h`],
        ["Hurdles", `${f.cleared}/${puzzle.hurdles.length}`],
      ]
    : [
        ["Distance", `${Math.floor(f.distanceMm / 1000)} m`],
        agreed
          ? ["Hurdles", `${f.cleared}/${puzzle.hurdles.length}`]
          : ["In rhythm", `${Math.floor(f.rhythmMm / 1000)} m`],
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
      <SprintRaceStrip f={f} hurdles={puzzle.hurdles} jumps={jumps} height={tall ? 190 : 112} />
      <div className="sprint-rvkey">
        {key.map(([label, colour]) => (
          <span key={label} className="sprint-rvkt">
            <i style={{ background: colour }} />
            {label}
          </span>
        ))}
      </div>
      <div className="sprint-rvh">Each 10 metres</div>
      <div
        className="sprint-rvsplits"
        style={{ height: `${tall ? 150 : 92}px` }}
        data-speed-reveal-bars=""
      >
        {laps.map((ms, i) => {
          const kind = f.legs[i] ?? null;
          const h = ms === null ? 6 : Math.round(barMax * (best / ms));
          return (
            <div key={i} className="sprint-rvs">
              {ms === null ? (
                <div className="sprint-rvsb" data-kind="miss" style={{ height: "6px" }} />
              ) : (
                <>
                  <div
                    className="sprint-rvsb"
                    data-kind={kind ?? "rhythm"}
                    style={{ height: `${h}px`, background: SPRINT_RUN_COLOURS[kind ?? "rhythm"] }}
                  />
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
    goal: "Clear the hurdles and race to 100 m.",
    how: [
      { action: "Tap left and right", detail: "in a steady beat." },
      { action: "Gold footprints", detail: "show which side to tap." },
      { action: "Swipe up", detail: "when the arrow turns gold." },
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
  const result = replaySprint(
    deal,
    decodeSprintLog(sprintStride(deal) ? stripTimeline(answer) : answer, sprintTimeLimitMs(deal))
      .inputs,
  );
  if (result.raceMs !== null) return { text: "Finished the race" };
  return count(Math.floor(result.distanceMm / 1000), 100, "metres", { one: "metre" });
}

export const sprintPuzzle: PuzzleDefinition = {
  ...sprintPuzzleParts,
  achieved,
  key: "sprint",
  category: "speed",
  roundEnd: puzzleRoundEnd({
    // The line crossed, read from the run's own replay (the server grades the same log).
    outcome: ({ puzzle, answer }) => {
      const deal = sprintDealOf(puzzle);
      if (!deal) return null;
      const run = replaySprint(
        deal,
        decodeSprintLog(
          sprintStride(deal) ? stripTimeline(answer) : answer,
          sprintTimeLimitMs(deal),
        ).inputs,
      );
      return run.raceMs !== null ? { result: "win" } : { result: "loss", cause: "clock" };
    },
    // The stored race time, and whether the dip saved any. How far short a loss was is not stored: it keeps the reveal's line.
    line: ({ extra: { raceMs, dipSavedMs } }) =>
      typeof raceMs === "number"
        ? `${fmtTime(raceMs)} s ${typeof dipSavedMs === "number" && dipSavedMs > 0 ? "after the dip" : "on the line"}`
        : null,
    finishMs: { win: SPRINT_WIN_HOLD_MS, loss: SPRINT_LOSS_HOLD_MS },
    Box: SprintBox,
  }),
  generate: () =>
    ({
      type: "sprint",
      sprintRev: 1,
      goMs: 3_000,
      hurdles: [],
      zoneFarMm: 2_400,
      zoneNearMm: 600,
      rhythmTolPct: 40,
      speedFullMs: 11_000,
      speedZeroMs: 20_000,
    }) satisfies SprintPuzzleData,
};
