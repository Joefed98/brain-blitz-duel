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
  SPRINT_DIP_ZONE_MM,
  SPRINT_DISTANCE_MM,
  SPRINT_LOG_MAX,
  SPRINT_STUMBLE_MS,
  SPRINT_TIME_MS,
  decodeSprintLog,
  encodeSprintLog,
  replaySprint,
  sprintDealOf,
  sprintLevelRow,
  sprintTimeLimitMs,
  type SprintInput,
  type SprintInputKind,
  type SprintPuzzleData,
} from "@/lib/duel/sprint";
import { sprintScoreLines } from "@/lib/duel/standard/sprintRules";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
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

function SprintStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = sprintDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.goMs}:${deal.hurdles.join(".")}` : "";
  const log = useRef<SprintInput[]>([]);
  const submitted = useRef("");
  const press = useRef<Map<number, { y: number; index: number; jumped: boolean }>>(new Map());
  // Bumped on every change to the log (a swipe can take a press back and add a jump: the same length, a new log).
  const [logVersion, setLogVersion] = useState(0);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);

  useEffect(() => {
    log.current = [];
    setLogVersion((v) => v + 1);
  }, [key]);

  // A frame-accurate local clock, so the runner moves smoothly.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      setT(serverNow() - phaseStartedAt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt]);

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
    onSubmit(encodeSprintLog(log.current));
  }, [over, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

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

  if (!deal || !replay) return null;

  const onDown = (side: "L" | "R") => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const index = add(side);
    press.current.set(e.pointerId, { y: e.clientY, index, jumped: false });
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current.get(e.pointerId);
    if (!p || p.jumped || Math.abs(p.y - e.clientY) < SWIPE_PX) return;
    p.jumped = true;
    swipeFrom(p.index, p.y > e.clientY ? "J" : "D");
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    press.current.delete(e.pointerId);
  };

  const now = Math.max(deal.goMs, Math.min(t, limit));
  const raceMs = replay.raceMs ?? Math.max(0, now - deal.goMs);
  const starter = sprintStarterText(deal, t);
  const airborne = replay.end.airUntil > now;
  const stumbling = now - replay.end.stumbleAt < SPRINT_STUMBLE_MS;
  const nextSide = (() => {
    for (let i = log.current.length - 1; i >= 0; i--) {
      const k = log.current[i]!.k;
      if (k === "L") return "R";
      if (k === "R") return "L";
    }
    return null;
  })();

  return (
    <div className="sprint-stage" data-sprint-stage="" data-level={deal.level ?? "normal"}>
      <HudPills
        testId="sprint"
        items={[
          { id: "distance", label: "Metres", value: Math.floor(replay.distanceMm / 1000) },
          { id: "time", label: "Time", value: fmtTime(raceMs), ...(replay.raceMs !== null ? { tone: "good" as const } : {}) },
          { id: "hurdles", label: "Hurdles", value: `${replay.cleared}/${deal.hurdles.length}` },
          { id: "stumbles", label: "Stumbles", value: replay.stumbles, ...(replay.stumbles > 0 ? { tone: "warn" as const } : {}) },
        ]}
      />
      <div className="sprint-view">
        <SprintTrack puzzle={deal} posMm={replay.distanceMm} airborne={airborne} stumbling={stumbling} steps={replay.steps} hurdles={replay.hurdles} />
        {starter ? (
          <div className="sprint-starter" data-sprint-starter="" data-go={starter === "GO!" ? "true" : "false"}>
            {starter}
          </div>
        ) : null}
        {replay.raceMs !== null ? (
          <div className="sprint-starter" data-sprint-finish="" data-go="true">
            {fmtTime(replay.raceMs)} s
          </div>
        ) : null}
        {replay.dip && replay.dip.savedMs > 0 ? (
          <div className="sprint-juice" data-sprint-dip="">
            DIP −{fmtDip(replay.dip.savedMs)} s
          </div>
        ) : null}
      </div>
      <p className="sprint-hint" data-sprint-hint="">
        {stumbling ? "Stumble! Find your rhythm" : airborne ? "Over!" : replay.distanceMm >= SPRINT_DISTANCE_MM - SPRINT_DIP_ZONE_MM - 5_000 ? "Swipe down at the line to dip" : "Left, right, left… swipe up to jump"}
      </p>
      <div className="sprint-pads">
        {(["L", "R"] as const).map((side) => (
          <button
            key={side}
            type="button"
            className="sprint-pad"
            data-sprint-pad={side}
            data-next={nextSide === side ? "true" : "false"}
            disabled={locked || over}
            onPointerDown={onDown(side)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            aria-label={side === "L" ? "Left thumb: step (swipe up to jump, down to dip)" : "Right thumb: step (swipe up to jump, down to dip)"}
          >
            <span className="sprint-pad-side">{side === "L" ? "Left" : "Right"}</span>
            <span className="sprint-pad-hint">Tap · swipe up to jump</span>
          </button>
        ))}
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
  if (extra && Array.isArray(extra["splits"]) && Array.isArray(extra["hurdles"])) {
    return {
      raceMs: num("raceMs"),
      distanceMm: num("distanceMm") ?? 0,
      rhythmMm: num("rhythmMm") ?? 0,
      stumbles: num("stumbles") ?? 0,
      mistimed: num("mistimed") ?? 0,
      cleared: num("cleared") ?? 0,
      topSpeed: num("topSpeed") ?? 0,
      dipSavedMs: num("dipSavedMs"),
      badDips: num("badDips") ?? 0,
      splits: extra["splits"] as (number | null)[],
    };
  }
  const inputs = myAnswer ? decodeSprintLog(myAnswer, sprintTimeLimitMs(puzzle)).inputs : [];
  const r = replaySprint(puzzle, inputs);
  return { raceMs: r.raceMs, distanceMm: r.distanceMm, rhythmMm: r.rhythmMm, stumbles: r.stumbles, mistimed: r.mistimed, cleared: r.cleared, topSpeed: r.topSpeed, dipSavedMs: r.dip ? r.dip.savedMs : null, badDips: r.badDips, splits: r.splits };
}

/** The reveal's dip line: the time it took off, or that it came early or not at all. */
function sprintDipItem(savedMs: number | null, badDips: number) {
  if (savedMs !== null && savedMs > 0) return { id: "dip", label: "Dip", value: `−${fmtDip(savedMs)} s`, tone: "good" as const };
  if (badDips > 0) return { id: "dip", label: "Dip", value: "Too early", tone: "warn" as const };
  if (savedMs === 0) return { id: "dip", label: "Dip", value: "Too far out" };
  return { id: "dip", label: "Dip", value: "None" };
}

function SprintReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const puzzle = sprintDealOf(stored);
  if (!puzzle) return null;
  const f = sprintRevealFigures(puzzle, myAnswer, myExtra);
  const laps = f.splits.map((s, i) => (s === null ? null : s - (i > 0 ? (f.splits[i - 1] ?? 0) : 0)));
  const shown = laps.filter((l): l is number => l !== null);
  const best = shown.length ? Math.min(...shown) : 0;
  return (
    <>
      <RevealNumbers
        testId="sprint"
        items={[
          { id: "time", label: f.raceMs !== null ? "Time" : "Distance", value: f.raceMs !== null ? `${fmtTime(f.raceMs)} s` : `${Math.floor(f.distanceMm / 1000)} m`, tone: "gold" },
          ...(f.raceMs === null ? [{ id: "rhythm", label: "In rhythm", value: `${Math.floor(f.rhythmMm / 1000)} m` }] : []),
          { id: "top", label: "Top speed", value: `${Math.round((f.topSpeed * 36) / 10_000)} km/h` },
          { id: "hurdles", label: "Hurdles cleared", value: `${f.cleared} of ${puzzle.hurdles.length}`, ...(f.cleared === puzzle.hurdles.length ? { tone: "good" as const } : {}) },
          { id: "stumbles", label: "Stumbles", value: f.stumbles + f.mistimed, ...(f.stumbles + f.mistimed > 0 ? { tone: "warn" as const } : { tone: "good" as const }) },
          ...(f.raceMs !== null || f.dipSavedMs !== null || f.badDips > 0 ? [sprintDipItem(f.dipSavedMs, f.badDips)] : []),
        ]}
      />
      {shown.length ? (
        <RevealPanel title="Each 10 metres" testId="sprint">
          <RevealBars
            testId="sprint"
            label="Your splits"
            bars={laps.map((ms, i) =>
              ms === null
                ? { share: 0.06, text: "–", tone: "miss" as const, label: `${(i + 1) * 10} m - not reached` }
                : { share: Math.max(0.08, best / ms), text: fmtTime(ms), tone: ms === best ? ("gold" as const) : ms < best * 1.15 ? ("good" as const) : ("slow" as const), label: `${(i + 1) * 10} m - ${fmtTime(ms)} s` },
            )}
          />
          <RevealCaption>Taller is faster · gold your quickest 10 m</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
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
    score: sprintScoreLines(sprintLevelRow({}).speedFullMs).join(" "),
  } satisfies PuzzleInstructions,
  IntroExample: SprintIntroExample,
  Stage: SprintStage,
  Reveal: SprintReveal,
};

export { SprintStage, SprintReveal, SprintIntroExample };
