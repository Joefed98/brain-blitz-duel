/**
 * Downhill's stage, reveal and intro example (downhillRev 1, Sports, Dec 2026; docs/arcade-standard/downhill.md), the
 * first half: written, unregistered. Nothing imports this file yet; the second half adds the registry entry from
 * `downhillPuzzleParts` (everything a PuzzleDefinition needs but key, category and generate).
 *
 * The controls, all writing one lean (kind 7, −64 … 64), sent only on ticks where it changes:
 *  - drag: wherever the finger goes down, its sideways movement from there leans the skier (full lean 70 world px
 *    away); lifting the finger runs straight again;
 *  - keys (a computer): ← and → lean hard while held;
 *  - tilt (an option): the TILT button asks for motion readings once (iPhone needs the tap) and sets "straight" at the
 *    angle the phone is held; tilting the phone then leans (src/lib/arcade/downhillTilt.ts). A finger on the screen
 *    or a held key wins over the tilt while it lasts.
 *
 * Ghosts (later): other players' runs on the same course would draw here as faint skiers, replayed from their stored
 * logs on this seed (display only, through ArcadeCanvasStage's `ghost` reading as Apex's ghost cars do); nothing about a
 * ghost ever reaches the sim, so a run's score stays its own.
 */
import { useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { downhillCheckpoint, downhillSeconds, DH_CHECKPOINT_INTERVAL, DH_GATES, DH_GOLD, DH_INPUT_LEAN, DH_LEAN_MAX, type DownhillState } from "@/lib/arcade/downhill";
import { DOWNHILL_BG, DOWNHILL_WORLD_H, DOWNHILL_WORLD_W, downhillAmbient, downhillArtGame, downhillPlayGame, downhillScene } from "@/lib/arcade/downhill.renderer";
import { useDownhillTilt, type TiltStatus } from "@/lib/arcade/downhillTilt";
import { downhillDealOf, DOWNHILL_TIME_MS, encodeDownhillRun, replayDownhillRun, type DownhillResult } from "@/lib/duel/downhill";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { DownhillPuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const DOWNHILL_NAME = "Downhill";
/** A drag this many world px sideways from where the finger went down is full lean. */
export const DOWNHILL_DRAG_FULL = 70;

const clampLean = (v: number) => Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, Math.round(v)));

/** The intro still's autopilot: lean for the next gate's centre (a picture only, never a run). */
function introInput(state: DownhillState): ArcadeInputEvent | null {
  const g = state.plan.gates[state.next];
  if (!g) return null;
  const ticks = Math.max(6, (g.y * 256 - state.py) / Math.max(1, state.vy));
  const want = (g.x * 256 - state.px) / ticks;
  const lean = clampLean(((want - state.vx * 0.5) * DH_LEAN_MAX) / state.lv.lat);
  return lean === state.lean ? null : { t: state.tick + 1, k: DH_INPUT_LEAN, a: lean, b: 0, c: 0, d: 0 };
}

function DownhillIntroExample() {
  const game = useMemo(() => downhillArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={DOWNHILL_WORLD_W}
      worldH={DOWNHILL_WORLD_H}
      seed={11}
      ticks={520}
      input={introInput}
      caption="Drag left or right to lean. Ski between each gate's poles, grab the gold flags, beat the par time."
    />
  );
}

const TILT_LABEL: Record<TiltStatus, string> = {
  off: "Tilt",
  asking: "Tilt…",
  on: "Tilt on",
  denied: "No tilt",
  unsupported: "No tilt",
};

/** The TILT button over the arena's foot (one tap asks for motion readings; a second turns tilt off). */
function TiltButton({ status, onTap }: { status: TiltStatus; onTap: () => void }) {
  if (status === "unsupported") return null;
  const on = status === "on";
  return (
    <button
      type="button"
      data-downhill-tilt={status}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      aria-pressed={on}
      aria-label={on ? "Tilt steering on: tap to turn it off" : "Steer by tilting the phone"}
      className="absolute bottom-3 right-3 z-10 rounded-full px-4 text-sm font-extrabold uppercase tracking-wide"
      style={{
        minHeight: 44,
        minWidth: 72,
        background: on ? "var(--jz-gold)" : "var(--jz-surface)",
        color: on ? "var(--jz-on-gold)" : "var(--jz-text)",
        border: "1px solid var(--jz-gold)",
      }}
    >
      {TILT_LABEL[status]}
    </button>
  );
}

function DownhillStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = downhillDealOf(puzzle);
  const level = data?.level ?? null;
  const game = useMemo(() => downhillPlayGame(level), [level]);
  /** The lean from each control, and whether the player has touched any control yet. */
  const drag = useRef<{ x0: number; lean: number } | null>(null);
  const held = useRef(new Set<string>());
  const tiltLean = useRef<number | null>(null);
  const started = useRef(false);
  const tilt = useDownhillTilt((lean) => {
    tiltLean.current = lean;
    started.current = true;
  });

  /** The lean the controls ask for now: a finger first, then keys, then tilt, else straight. */
  const wanted = (): number => {
    if (drag.current) return drag.current.lean;
    if (held.current.size) return (held.current.has("ArrowRight") ? DH_LEAN_MAX : 0) - (held.current.has("ArrowLeft") ? DH_LEAN_MAX : 0);
    if (tilt.status === "on" && tiltLean.current !== null) return tiltLean.current;
    return 0;
  };

  const pointer = (kind: "down" | "move" | "up", x: number): PointerPayload | null => {
    started.current = true;
    if (kind === "down") {
      drag.current = { x0: x, lean: 0 };
    } else if (drag.current) {
      drag.current.lean = clampLean(((x - drag.current.x0) * DH_LEAN_MAX) / DOWNHILL_DRAG_FULL);
      if (kind === "up") drag.current = null;
    }
    return { k: DH_INPUT_LEAN, a: wanted(), b: 0, c: 0 };
  };

  const tickInput = (): PointerPayload | null => {
    if (!started.current) return null;
    return { k: DH_INPUT_LEAN, a: wanted(), b: 0, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="downhill"
      label={`${DOWNHILL_NAME}: drag left or right to lean the skier through the gates`}
      background={DOWNHILL_BG}
      fitWorld
      scene={downhillScene}
      ambient={downhillAmbient}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={DOWNHILL_WORLD_W}
      worldH={DOWNHILL_WORLD_H}
      game={game}
      checkpoint={downhillCheckpoint}
      interval={DH_CHECKPOINT_INTERVAL}
      encodeRun={encodeDownhillRun}
      pointer={(kind, x) => pointer(kind, x)}
      tickInput={tickInput}
      keys={(kind, key) => {
        if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
        started.current = true;
        if (kind === "down") held.current.add(key);
        else held.current.delete(key);
        return true;
      }}
      overlay={<TiltButton status={tilt.status} onTap={() => (tilt.status === "on" ? tilt.stop() : void tilt.start())} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function downhillLine(r: Pick<DownhillResult, "finished" | "time" | "par" | "gates" | "gold" | "poles">): string {
  const how = r.finished ? `Finished in ${downhillSeconds(r.time)} (par ${downhillSeconds(r.par)})` : "Out of time";
  return `${how} · ${r.gates} of ${DH_GATES} gates · ${r.gold} of ${DH_GOLD} gold${r.poles ? ` · ${r.poles} pole${r.poles === 1 ? "" : "s"} hit` : ""}`;
}

function DownhillReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = downhillDealOf(puzzle);
  if (!data) return null;
  const result = replayDownhillRun(data.seed, myAnswer ?? "", data.level ?? null);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{`${result.score} points`}</p>
      <p className="whitespace-normal break-words text-center font-mono text-sm text-foreground">{downhillLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same course for everyone</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("downhill"), category (Sports, added in the second half) and generate
 * (`generateDownhill(roomSeed, level)` from src/lib/duel/downhill.server.ts). `timeLimitMs` is the round's clock.
 */
export const downhillPuzzleParts = {
  name: DOWNHILL_NAME,
  timeLimitMs: DOWNHILL_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Ski the slalom: through every gate, as fast as you can.",
    how: [
      { action: "Drag left or right", detail: "to lean; let go to run straight. Leaning hard turns fast but costs speed." },
      { action: "Pass between", detail: "each gate's two poles. Clip a pole and you slow down." },
      { action: "Tilt:", detail: "tap TILT to steer by tilting the phone instead." },
    ],
    score: "Gates: every gate counts the same, up to 130. Gold flags: 3 for each of 10, up to 30. Speed: finish by the par time for all 40, none 3 seconds after it. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: DownhillIntroExample,
  Stage: DownhillStage,
  Reveal: DownhillReveal,
};

export { DownhillStage, DownhillReveal, DownhillIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const downhillPuzzle: PuzzleDefinition = {
  key: "downhill",
  category: "arcade",
  ...downhillPuzzleParts,
  name: gameDisplayName("downhill"),
  generate: () => ({ type: "downhill", seed: 1, downhillRev: 1 }) satisfies DownhillPuzzleData,
};
