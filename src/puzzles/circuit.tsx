/**
 * Circuit Duel's stage, reveal and intro example (circuitRev 1, Dec 2026; circuitRev 2, 22 Dec 2026; docs/arcade-standard/circuit.md), in the look
 * Joe signed off (docs/mockups/joulz-games-gallery/circuit/, 14 Dec 2026; built 18 Dec 2026).
 *
 * The stage draws at the canvas's own size and fills its slot (fillSlot, renderAtCanvasSize): the HUD, the 6 × 8
 * board full width with tiles as tall as the height allows, and the slim OVERDRIVE strip at the foot
 * (circuit.renderer.ts `ctLayout`). Input: a tap on a tile turns it (kind 1, its column and row), mapped through the same
 * layout the board is drawn with (`ctCellAt`); the OVERDRIVE strip is held (kind 2, 1 on, 0 off) by its own touch area
 * laid over the strip as drawn, so one thumb can hold it while another taps tiles. The strip's wanted state is sent by
 * the stage's tick (discreteTick) whenever the sim's differs, so a lost lift never leaves overdrive stuck on. On a
 * computer the arrows move a key cursor over the board, Space turns its tile, and Shift (or O) holds overdrive. An ended
 * run's finish plays in the world before the submit (circuitEndHoldMs; display only).
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { revealOverflow } from "@/components/duel/revealOverflow";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  CIRCUIT_REV_DEALT, CIRCUIT_REV_WIRE, CT_CHECKPOINT_INTERVAL, CT_COLS, CT_DX, CT_DY, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, CT_ROWS, ctAccepts, ctAhead, ctCheckpoint, ctExitFor, ctIndex, ctOnBoard,
  type CtState,
} from "@/lib/arcade/circuit";
import {
  CT_BG, CT_RUN_H, CT_RUN_W, CT_WORLD_H, CT_WORLD_W, circuitArtGame, circuitEndHoldMs, circuitScene, circuitSceneKey, ctCellAt, ctLayout, ctNewView, ctOnOverdrive,
  paintCircuitRun,
} from "@/lib/arcade/circuit.renderer";
import { circuitTraceOf, type CircuitTrace } from "@/lib/duel/circuitTrace";
import { CIRCUIT_TIME_MS, circuitDealOf, encodeCircuitRun, type CircuitResult } from "@/lib/duel/circuit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import { CIRCUIT_FINISH_LOSS_MS, CIRCUIT_FINISH_WIN_MS } from "@/lib/arcade/circuit2.renderer";
import { CircuitBox } from "@/components/joulz/CircuitBox";
import { circuitBoxLine } from "@/components/joulz/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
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
  const game = useMemo(() => circuitArtGame(undefined, undefined, CIRCUIT_REV_DEALT), []);
  return (
    <ArtStill
      game={game}
      worldW={CT_WORLD_W}
      worldH={CT_WORLD_H}
      seed={7}
      ticks={420}
      input={stillPilot}
      caption="Tap a tile to turn it. Keep the pulse on fresh wire; hold Overdrive to fit more in."
    />
  );
}

/** The OVERDRIVE strip's own touch area, laid over the strip as the canvas draws it (its arena box's layout). */
function OverdriveTouch({ locked, want, rev }: { locked: boolean; want: React.MutableRefObject<boolean>; rev: number }) {
  const node = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const arena = node.current?.parentElement;
    if (!arena) return;
    const measure = () => {
      const w = Math.round(arena.clientWidth);
      const h = Math.round(arena.clientHeight);
      if (w < 1 || h < 1) return;
      const { od, by, bh } = ctLayout(w, h, rev);
      // A finger's 44 px where the strip is drawn slimmer (375x667): the touch area grows up into the gap under the board.
      const up = Math.max(0, Math.min(44 - od.h, od.y - (by + bh)));
      const [top, height] = [od.y - up, od.h + up];
      setBox((b) => (b && b.left === od.x && b.top === top && b.width === od.w && b.height === height ? b : { left: od.x, top, width: od.w, height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(arena);
    return () => watch.disconnect();
  }, [rev]);
  return (
    <div
      ref={node}
      role="button"
      aria-label="Hold for overdrive"
      data-game-controls="overdrive"
      className="absolute touch-none select-none"
      style={box ?? { left: 0, top: 0, width: 0, height: 0 }}
      onPointerDown={(event) => {
        event.preventDefault();
        if (locked) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        want.current = true;
      }}
      onPointerUp={() => {
        want.current = false;
      }}
      onPointerCancel={() => {
        want.current = false;
      }}
      onLostPointerCapture={() => {
        want.current = false;
      }}
      onContextMenu={(event) => event.preventDefault()}
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = circuitDealOf(puzzle);
  const level: Level = puzzleLevel(data);
  const rev = data?.circuitRev ?? CIRCUIT_REV_DEALT;
  const view = useMemo(() => ctNewView(rev), [rev]);
  const game = useMemo(() => circuitArtGame(view, level, rev), [view, level, rev]);
  /** The overdrive the player is holding (touch area, the canvas strip or a key); the tick sends it when the sim's differs. */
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
      if (ctOnOverdrive(x, y, view)) {
        canvasOd.current = true;
        wantOd.current = true;
        return null;
      }
      const cell = ctCellAt(x, y, view);
      return cell ? { k: CT_INPUT_TURN, a: cell.x, b: cell.y, c: 0 } : null;
    }
    if (kind === "up" && canvasOd.current) {
      canvasOd.current = false;
      wantOd.current = false;
    }
    return null;
  };

  return (
    <ArcadeCanvasStage
      sounds={circuitSounds}
      diagKey="circuit"
      label={`${CIRCUIT_NAME}: tap a tile to turn it, hold the overdrive strip to run the pulse faster`}
      background={CT_BG}
      fitWorld
      fillSlot
      renderAtCanvasSize
      scene={circuitScene}
      sceneKey={circuitSceneKey}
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
      overlay={<OverdriveTouch locked={locked} want={wantOd} rev={rev} />}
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
      endHoldMs={circuitEndHoldMs}
    />
  );
}

/** The reveal's headline for a replayed run (screen readers and the picture's label). */
export function circuitLine(r: Pick<CircuitResult, "fresh" | "odFresh" | "best" | "burns" | "dead">, rev = 1): string {
  const end = r.dead ? "circuit dead" : r.burns === 0 ? "no burn-outs" : `${r.burns} burn-out${r.burns === 1 ? "" : "s"}`;
  return `${r.fresh} fresh tiles${rev >= 2 ? "" : ` · ${r.odFresh} in overdrive`} · best streak ${r.best} · ${end}`;
}

/** The nearest ancestor that scrolls (the reveal's column), else the page. */
function scrollerOf(node: HTMLElement | null): HTMLElement | null {
  for (let el = node?.parentElement ?? null; el; el = el.parentElement) {
    const o = getComputedStyle(el).overflowY;
    if (o === "auto" || o === "scroll") return el;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

/** The board's smallest width (CSS px): below this it stops reading, so the reveal scrolls instead. */
const RUN_PICTURE_MIN_W = 220;

const KEY_ITEM = { display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" } as const;

function KeyLine({ colour, glow }: { colour: string; glow?: boolean }) {
  return <span aria-hidden="true" style={{ display: "inline-block", width: 18, height: 5, borderRadius: 3, background: colour, boxShadow: glow ? "0 0 6px var(--jz-gold)" : undefined }} />;
}

function KeyDot({ colour, ring }: { colour: string; ring?: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: "inline-block", width: 12, height: 12, borderRadius: 6, background: colour, boxShadow: ring ? "0 0 0 2px var(--jz-bg), 0 0 0 3px var(--jz-gold)" : undefined }}
    />
  );
}

/**
 * Circuit Duel's picture of a run (the signed gallery's reveal, 14 Dec 2026): the big numbers (fresh tiles the main one,
 * in gold; circuitRev 2 drops Overdrive's, which scores nothing: its stretches still show on the board and in the key), then the final board as large as the space allows in the game's own panels and copper with every tile the
 * pulse ran lit along its wire (fresh gold, overdrive white-hot, loops cyan), the sources numbered in order, each
 * burn-out a red tile with a cross and, if the run was still live at the buzzer, the pulse where it ended, from the
 * stored run replayed tick by tick through the real sim (circuitTraceOf); then the key. No score is worked out here:
 * the stored score is the reveal's.
 */
export function CircuitRunView({ trace }: { trace: CircuitTrace }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [fit, setFit] = useState(0);
  // Start at the full width; then shrink the board by whatever the reveal overflows its column.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    setWidth(Math.max(RUN_PICTURE_MIN_W, Math.floor(node.clientWidth)));
  }, [fit, trace]);
  useLayoutEffect(() => {
    if (!width) return;
    const scroller = scrollerOf(box.current);
    if (!scroller) return;
    const over = revealOverflow(scroller);
    if (over > 0 && width > RUN_PICTURE_MIN_W) {
      const h = Math.round((CT_RUN_H * width) / CT_RUN_W) - over - 1;
      setWidth(Math.max(RUN_PICTURE_MIN_W, Math.floor((h * CT_RUN_W) / CT_RUN_H)));
    }
  }, [width]);
  useLayoutEffect(() => {
    const scroller = scrollerOf(box.current);
    if (!scroller || typeof ResizeObserver === "undefined") return;
    let last = `${scroller.clientWidth}x${scroller.clientHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (now === last) return;
      last = now;
      setFit((n) => n + 1);
    });
    watch.observe(scroller);
    return () => watch.disconnect();
  }, []);
  const cssW = width || RUN_PICTURE_MIN_W;
  const cssH = Math.round((CT_RUN_H * cssW) / CT_RUN_W);
  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || !width) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(cssW * ratio);
    node.height = Math.round(cssH * ratio);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, node.width, node.height);
    const k = (cssW * ratio) / CT_RUN_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    paintCircuitRun(ctx, trace);
  }, [trace, width, cssW, cssH]);
  const r = trace.result;
  const s = trace.state;
  const loops = trace.steps.some((st) => !st.fresh);
  /** circuitRev 2's picture is in the December 2026 look: the wire that ran is cyan, a loop gold. */
  const look2 = s.rev >= 2;
  const stats: { key: string; value: string; label: string; main?: boolean }[] = [
    { key: "fresh", value: `${r.fresh}`, label: r.fresh === 1 ? "Fresh tile" : "Fresh tiles", main: true },
    { key: "streak", value: `${r.best}`, label: "Best streak" },
    ...(s.rev >= 2 ? [] : [{ key: "overdrive", value: `${r.odFresh}`, label: "Overdrive" }]),
    { key: "sparks", value: `${s.sparks}/${s.lv.sparks}`, label: s.rev >= 2 ? "Sparks left" : "Sparks kept" },
  ];
  return (
    <div ref={box} data-circuit-run="" style={{ display: "flex", width: "100%", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div data-reveal-stats="" style={{ display: "grid", width: "100%", gridTemplateColumns: s.rev >= 2 ? "1.3fr 1fr 1fr" : "1.3fr 1fr 1fr 1fr", gap: 6 }}>
        {stats.map((stat) => (
          <div
            key={stat.key}
            data-reveal-stat={stat.key}
            style={{ minWidth: 0, borderRadius: 12, padding: "7px 4px 6px", textAlign: "center", background: "color-mix(in srgb, var(--jz-surface) 70%, transparent)" }}
          >
            <span
              style={{ display: "block", fontFamily: "var(--jz-font)", fontWeight: 900, fontSize: stat.main ? 34 : 26, lineHeight: "30px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", color: stat.main ? "var(--jz-gold)" : "var(--jz-text)" }}
            >
              {stat.value}
            </span>
            <span style={{ display: "block", fontFamily: "var(--jz-font)", fontWeight: 700, fontSize: 12, lineHeight: "15px", color: "var(--jz-text-3)" }}>{stat.label}</span>
          </div>
        ))}
      </div>
      <canvas
        ref={canvas}
        className="reveal-run-picture"
        style={{ display: "block", width: cssW, height: cssH, flexShrink: 0 }}
        role="img"
        aria-label={`Your board at the end: ${circuitLine(r, s.rev)}`}
        data-circuit-steps={trace.steps.length}
        data-circuit-burns={trace.burns.length}
      />
      <div
        data-circuit-run-key=""
        style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 14, rowGap: 4, fontFamily: "var(--jz-font)", fontSize: 13, lineHeight: "18px", fontWeight: 600, color: "var(--jz-text-2)" }}
      >
        <span style={KEY_ITEM}>
          <KeyDot colour={look2 ? "var(--jz-cyan)" : "var(--jz-gold)"} ring />
          Source
        </span>
        <span style={KEY_ITEM}>
          <KeyLine colour={look2 ? "var(--jz-cyan)" : "var(--jz-gold)"} />
          Fresh wire
        </span>
        {r.odFresh > 0 ? (
          <span style={KEY_ITEM}>
            <KeyLine colour="var(--jz-white)" glow />
            Overdrive
          </span>
        ) : null}
        {loops ? (
          <span style={KEY_ITEM}>
            <KeyLine colour={look2 ? "var(--jz-gold)" : "var(--jz-cyan)"} />
            Loop
          </span>
        ) : null}
        {trace.burns.length > 0 ? (
          <span style={KEY_ITEM}>
            <KeyDot colour="var(--jz-red)" />
            Burn-out
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** The arcade reveal's run picture (PuzzleDefinition.RunPicture). */
export function CircuitRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = circuitDealOf(puzzle);
  const level = puzzleLevel(data);
  const trace = useMemo(() => (data && myAnswer ? circuitTraceOf(data.seed, myAnswer, level, data.circuitRev) : null), [data?.seed, data?.circuitRev, level, myAnswer]);
  return trace ? <CircuitRunView trace={trace} /> : null;
}

/** The reveal's height below which the score's parts fold away, so nothing scrolls on a small phone (CSS px). */
const PARTS_MIN_H = 640;

/** The game's own reveal: the run's picture and big numbers, then the score's parts underneath where there is room. */
function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = circuitDealOf(puzzle);
  const level = puzzleLevel(data);
  const trace = useMemo(() => (data ? circuitTraceOf(data.seed, myAnswer ?? "", level, data.circuitRev) : null), [data?.seed, data?.circuitRev, level, myAnswer]);
  const frame = useRef<HTMLDivElement>(null);
  const [roomy, setRoomy] = useState(true);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () => setRoomy(node.clientHeight >= PARTS_MIN_H);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  if (!data || !trace) return null;
  return (
    <div ref={frame} data-circuit-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <CircuitRunView trace={trace} />
      {roomy ? (
        <div data-circuit-parts="" style={{ display: "grid", width: "100%", gridTemplateColumns: "1fr auto", columnGap: 10, fontFamily: "var(--jz-font)", fontSize: 15, lineHeight: "26px", color: "var(--jz-text-2)", flexShrink: 0 }}>
          {trace.result.parts.map((part) => (
            <div key={part.key} data-circuit-part={part.key} style={{ display: "contents" }}>
              <span style={{ minWidth: 0, borderTop: "1px solid var(--jz-line)" }}>{`${part.label} · ${part.detail}`}</span>
              <span style={{ borderTop: "1px solid var(--jz-line)", fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--jz-text)", textAlign: "right" }}>{`${part.points} / ${part.max}`}</span>
            </div>
          ))}
        </div>
      ) : null}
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
  /** The finish is drawn by circuit2.renderer.ts on the round end's moment; circuitRev 1's rounds end as they did. */
  roundEnd: arcadeRoundEnd<CtState>({
    outcome: (s) => (s.rev < CIRCUIT_REV_WIRE ? null : s.ended === 2 ? { result: "loss", cause: "burnout" } : { result: "win" }),
    finishMs: { win: CIRCUIT_FINISH_WIN_MS, loss: CIRCUIT_FINISH_LOSS_MS },
    Box: CircuitBox,
    line: circuitBoxLine,
  }),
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
  generate: () => ({ type: "circuit", seed: 1, circuitRev: CIRCUIT_REV_DEALT }) satisfies CircuitPuzzleData,
};

export { Stage as CircuitStage, Reveal as CircuitReveal, IntroExample as CircuitIntroExample };
