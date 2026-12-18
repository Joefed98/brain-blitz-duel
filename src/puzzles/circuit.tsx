/**
 * Circuit Duel's stage, reveal and intro example (circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md), the first
 * half: written, unregistered. Nothing imports it yet; the second half registers `circuitPuzzleParts` (with key
 * "circuit", its category and `generateCircuit`). An unregistered stage reads its puzzle through `circuitDealOf` (the
 * PuzzleData union doesn't name it yet).
 *
 * Input: a tap on a tile turns it (kind 1, its column and row); the OVERDRIVE bar is held (kind 2, 1 on, 0 off) by its own
 * touch area laid over the bar, so one thumb can hold it while another taps tiles. The bar's wanted state is sent by the
 * stage's tick (discreteTick) whenever the sim's differs, so a lost lift never leaves overdrive stuck on. On a computer
 * the arrows move a key cursor over the board, Space turns its tile, and Shift (or O) holds overdrive.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { canvasRatio } from "@/lib/battery";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  CT_CHECKPOINT_INTERVAL, CT_COLS, CT_DX, CT_DY, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, CT_ROWS, ctAccepts, ctAhead, ctCheckpoint, ctExitFor, ctIndex, ctOnBoard,
  type CtState,
} from "@/lib/arcade/circuit";
import {
  CT_BG, CT_OD_BOX, CT_RUN_H, CT_RUN_W, CT_WORLD_H, CT_WORLD_W, circuitArtGame, circuitScene, ctCellAt, ctNewView, ctOnOverdrive, paintCircuitRun,
} from "@/lib/arcade/circuit.renderer";
import { circuitTraceOf, type CircuitTrace } from "@/lib/duel/circuitTrace";
import { CIRCUIT_TIME_MS, circuitDealOf, encodeCircuitRun, replayCircuitRun, type CircuitResult } from "@/lib/duel/circuit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import type { CircuitPuzzleData } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { circuitSounds } from "@/lib/fx/gameSounds";

export const CIRCUIT_NAME = "Circuit Duel";

/** A small autopilot for the intro still only: turn the tile ahead until it takes the pulse and keeps it on the board. */
function stillPilot(s: CtState): ArcadeInputEvent | null {
  const ahead = ctAhead(s);
  if (!ahead || s.tick % 3 !== 0) return null;
  const from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  const m = s.grid[ctIndex(ahead.x, ahead.y)]!;
  const out = ctAccepts(m, from) ? ctExitFor(m, from) : 0;
  const ok = out !== 0 && ctOnBoard(ahead.x + CT_DX[out]!, ahead.y + CT_DY[out]!);
  return ok ? null : { t: s.tick + 1, k: CT_INPUT_TURN, a: ahead.x, b: ahead.y, c: 0, d: 0 };
}

function IntroExample() {
  const game = useMemo(() => circuitArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={CT_WORLD_W}
      worldH={CT_WORLD_H}
      seed={7}
      ticks={420}
      input={stillPilot}
      caption="Tap a tile to turn it. Keep the pulse on the wire; hold OVERDRIVE to run it faster."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = circuitDealOf(puzzle);
  const level: Level = puzzleLevel(data);
  const view = useMemo(() => ctNewView(), []);
  const game = useMemo(() => circuitArtGame(view, level), [view, level]);
  /** The overdrive the player is holding (touch area, the canvas bar or a key); the tick sends it when the sim's differs. */
  const wantOd = useRef(false);
  const lastOdSend = useRef(-100);
  const canvasOd = useRef(false);

  const discreteTick = (state: CtState): PointerPayload | null => {
    const want = wantOd.current ? 1 : 0;
    if (want === state.od || state.tick - lastOdSend.current < 3) return null;
    lastOdSend.current = state.tick;
    return { k: CT_INPUT_OVERDRIVE, a: want, b: 0, c: 0 };
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      if (ctOnOverdrive(x, y)) {
        canvasOd.current = true;
        wantOd.current = true;
        return null;
      }
      const cell = ctCellAt(x, y);
      return cell ? { k: CT_INPUT_TURN, a: cell.x, b: cell.y, c: 0 } : null;
    }
    if (kind === "up" && canvasOd.current) {
      canvasOd.current = false;
      wantOd.current = false;
    }
    return null;
  };

  const b = CT_OD_BOX;
  const pct = (v: number, of: number) => `${(100 * v) / of}%`;

  return (
    <ArcadeCanvasStage
      sounds={circuitSounds}
      diagKey="circuit"
      label={`${CIRCUIT_NAME}: tap a tile to turn it, hold the overdrive bar to run the pulse faster`}
      background={CT_BG}
      fitWorld
      scene={circuitScene}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={CT_WORLD_W}
      worldH={CT_WORLD_H}
      game={game}
      checkpoint={ctCheckpoint}
      interval={CT_CHECKPOINT_INTERVAL}
      encodeRun={encodeCircuitRun}
      discrete
      inputKind={CT_INPUT_TURN}
      pointer={pointer}
      discreteTick={discreteTick}
      overlay={
        // The OVERDRIVE bar's own touch area (over the bar the canvas draws), so it can be held while tiles are tapped.
        <div
          role="button"
          aria-label="Hold for overdrive"
          data-game-controls="overdrive"
          className="absolute touch-none select-none"
          style={{ left: pct(b.x, CT_WORLD_W), top: pct(b.y, CT_WORLD_H), width: pct(b.w, CT_WORLD_W), height: pct(b.h, CT_WORLD_H) }}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            wantOd.current = true;
          }}
          onPointerUp={() => {
            wantOd.current = false;
          }}
          onPointerCancel={() => {
            wantOd.current = false;
          }}
          onLostPointerCapture={() => {
            wantOd.current = false;
          }}
          onContextMenu={(event) => event.preventDefault()}
        />
      }
      keys={(kind, key, send) => {
        if (key === "Shift" || key === "o" || key === "O") {
          wantOd.current = kind === "down";
          return true;
        }
        const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (kind !== "down") return key in moves || key === " ";
        if (key in moves) {
          const [dx, dy] = moves[key]!;
          const c = view.cursor ?? { x: 2, y: 3 };
          view.cursor = { x: Math.min(CT_COLS - 1, Math.max(0, c.x + dx)), y: Math.min(CT_ROWS - 1, Math.max(0, c.y + dy)) };
          return true;
        }
        if (key === " ") {
          const c = view.cursor ?? { x: 2, y: 3 };
          view.cursor = c;
          send({ k: CT_INPUT_TURN, a: c.x, b: c.y, c: 0 });
          return true;
        }
        return false;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run (screen readers and the picture's label). */
export function circuitLine(r: Pick<CircuitResult, "fresh" | "odFresh" | "best" | "burns" | "dead">): string {
  const end = r.dead ? "circuit dead" : r.burns === 0 ? "no burn-outs" : `${r.burns} burn-out${r.burns === 1 ? "" : "s"}`;
  return `${r.fresh} fresh tiles · ${r.odFresh} in overdrive · best streak ${r.best} · ${end}`;
}

/** The widest the run picture is drawn (CSS px): the board stays a picture, never a wall. */
const RUN_PICTURE_MAX_W = 300;

/** The reveal's height outside the board: the numbers, the key, the parts and the gaps between (CSS px). */
const REVEAL_REST_H = 240;

const KEY_ITEM = { display: "inline-flex", alignItems: "center", gap: 6 } as const;

function KeyLine({ colour, glow, thick }: { colour: string; glow?: boolean; thick?: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: "inline-block", width: 18, height: thick ? 5 : 4, borderRadius: 3, background: colour, boxShadow: glow ? `0 0 6px ${colour}` : undefined }}
    />
  );
}

/**
 * Circuit Duel's picture of a run (round 2, Dec 2026): the four numbers the score is made of in big type, then the final
 * board as the stage draws it with every tile the pulse ran lit along its wire (fresh gold, overdrive a hotter gold,
 * loops cyan), each source a gold orb and each burn-out red at its cell, from the stored run replayed tick by tick
 * through the real sim (circuitTraceOf). No score is worked out here: the stored score is the reveal's.
 */
export function CircuitRunView({ trace, maxWidth = RUN_PICTURE_MAX_W }: { trace: CircuitTrace; maxWidth?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(RUN_PICTURE_MAX_W);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(200, Math.min(maxWidth, Math.round(node.clientWidth || maxWidth))));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [maxWidth]);
  const cssH = Math.round((CT_RUN_H * width) / CT_RUN_W);
  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const ratio = canvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(cssH * ratio);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, node.width, node.height);
    const k = (width * ratio) / CT_RUN_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    paintCircuitRun(ctx, trace);
  }, [trace, width, cssH]);
  const r = trace.result;
  const s = trace.state;
  const loops = trace.steps.some((st) => !st.fresh);
  const stats: { key: string; value: string; label: string }[] = [
    { key: "fresh", value: `${r.fresh}`, label: r.fresh === 1 ? "Fresh tile" : "Fresh tiles" },
    { key: "streak", value: `${r.best}`, label: "Best streak" },
    { key: "overdrive", value: `${r.odFresh}`, label: "Overdrive tiles" },
    { key: "sparks", value: `${s.sparks} / ${s.lv.sparks}`, label: "Sparks kept" },
  ];
  return (
    <div ref={box} data-circuit-run="" className="reveal-run" style={{ alignItems: "center" }}>
      <div className="reveal-stats" data-reveal-stats="" style={{ width: "100%", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
        {stats.map((stat) => (
          <div key={stat.key} className="reveal-stat" data-reveal-stat={stat.key}>
            <span className="reveal-stat-value" style={{ fontSize: 28, lineHeight: "32px", whiteSpace: "nowrap" }}>{stat.value}</span>
            <span className="reveal-stat-label" style={{ whiteSpace: "normal", textAlign: "center", lineHeight: "16px" }}>{stat.label}</span>
          </div>
        ))}
      </div>
      <canvas
        ref={canvas}
        className="reveal-run-picture"
        style={{ width, height: cssH }}
        role="img"
        aria-label={`Your board at the end: ${circuitLine(r)}`}
        data-circuit-steps={trace.steps.length}
        data-circuit-burns={trace.burns.length}
      />
      <div data-circuit-run-key="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 16, rowGap: 4, fontFamily: "var(--jz-font)", fontSize: 13, fontWeight: 600, color: "var(--reveal-text-2, var(--jz-text-2))" }}>
        <span style={KEY_ITEM}>
          <KeyLine colour="color-mix(in srgb, var(--jz-gold) 65%, var(--jz-art-gold-deep))" />
          Fresh wire
        </span>
        {r.odFresh > 0 ? (
          <span style={KEY_ITEM}>
            <KeyLine colour="var(--jz-white)" glow thick />
            Overdrive
          </span>
        ) : null}
        {loops ? (
          <span style={KEY_ITEM}>
            <KeyLine colour="var(--jz-cyan)" />
            Loop
          </span>
        ) : null}
        {trace.burns.length > 0 ? (
          <span style={KEY_ITEM}>
            <span aria-hidden="true" style={{ display: "inline-block", width: 12, height: 12, borderRadius: 6, background: "var(--jz-red)" }} />
            Burn-out
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** The arcade reveal's run picture (PuzzleDefinition.RunPicture): the second half registers it. */
export function CircuitRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = circuitDealOf(puzzle);
  const level = puzzleLevel(data);
  const trace = useMemo(() => (data && myAnswer ? circuitTraceOf(data.seed, myAnswer, level) : null), [data?.seed, level, myAnswer]);
  return trace ? <CircuitRunView trace={trace} /> : null;
}

/** The game's own reveal: the run's picture and big numbers, then the score's parts small underneath. */
function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = circuitDealOf(puzzle);
  const level = puzzleLevel(data);
  const trace = useMemo(() => (data ? circuitTraceOf(data.seed, myAnswer ?? "", level) : null), [data?.seed, level, myAnswer]);
  // The board is drawn as large as the space leaves once the numbers, the key and the parts have theirs (so nothing
  // needs a scroll on a small phone), never wider than RUN_PICTURE_MAX_W.
  const frame = useRef<HTMLDivElement>(null);
  const [maxWidth, setMaxWidth] = useState(RUN_PICTURE_MAX_W);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () => {
      const h = node.clientHeight;
      if (h > 0) setMaxWidth(Math.max(200, Math.min(RUN_PICTURE_MAX_W, Math.floor(((h - REVEAL_REST_H) * CT_RUN_W) / CT_RUN_H))));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  if (!data || !trace) return null;
  return (
    <div ref={frame} data-circuit-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto px-3">
      <CircuitRunView trace={trace} maxWidth={maxWidth} />
      <div data-circuit-parts="" style={{ display: "grid", width: "100%", maxWidth: RUN_PICTURE_MAX_W, gridTemplateColumns: "1fr auto", columnGap: 10, rowGap: 2, fontFamily: "var(--jz-font)", fontSize: 13, color: "var(--reveal-text-2, var(--jz-text-2))" }}>
        {trace.result.parts.map((part) => (
          <div key={part.key} data-circuit-part={part.key} style={{ display: "contents" }}>
            <span style={{ minWidth: 0 }}>{`${part.label} · ${part.detail}`}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "var(--jz-text)", textAlign: "right" }}>{`${part.points} / ${part.max}`}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("circuit"), category and generate (`generateCircuit(gameSeed(...), level)`
 * from circuit.server.ts), which the second half adds beside the registry entry. `timeLimitMs` is the round's clock.
 */
export const circuitPuzzleParts = {
  name: CIRCUIT_NAME,
  timeLimitMs: CIRCUIT_TIME_MS,
  revealMs: 6_000,
  /** Graded from the replayed run, so any answer "passes" check(); the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  RunPicture: CircuitRunPicture,
};

/** Circuit Duel's registry entry (the second half, 18 Dec 2026): the deal is the server's (`generateCircuit`). */
export const circuitPuzzle: PuzzleDefinition = {
  key: "circuit",
  category: "arcade",
  ...circuitPuzzleParts,
  name: gameDisplayName("circuit"),
  generate: () => ({ type: "circuit", seed: 1, circuitRev: 1 }) satisfies CircuitPuzzleData,
};

export { Stage as CircuitStage, Reveal as CircuitReveal, IntroExample as CircuitIntroExample };
