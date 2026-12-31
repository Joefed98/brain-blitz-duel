/**
 * Stampede's stage, intro example and run picture (stampedeRev 1, Action, 27 Dec 2026; docs/arcade-standard/stampede.md).
 *
 * One thumb: drag anywhere to steer the squad (relative: the squad moves with the finger, so the thumb never covers it).
 * While the thumb is down the squad runs as a tight pack; lift it and they fan out across the road. The log says where the
 * squad was sent and whether the thumb was down (kind 1: `a` the target across, `b` 1 held). The server replays it.
 */
import { useEffect, useMemo, useRef } from "react";

import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import {
  ST_CHECKPOINT_INTERVAL, ST_EDGE, ST_INPUT, ST_RUN_TICKS, ST_STD_SPEC, ST_STEER, STAMPEDE_REV, STAMPEDE_REV_DEALT, stBest, stCheckpoint, stCuts, stInit, stLevelOf, stRoad,
  type StCheckpoint, type StLastGate, type StState,
} from "@/lib/arcade/stampede";
import { drawStampede, STAMPEDE_BG, STAMPEDE_LOSS_MS, STAMPEDE_WIN_MS, stampedeArtGame, stampedeOutcome, type StLookView } from "@/lib/arcade/stampede.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeStampedeRun, replayStampedeRun } from "@/lib/duel/stampede";
import type { StampedePuzzleData } from "@/lib/duel/types";
import { stampedeSounds } from "@/lib/fx/gameSounds";
import { levelNote } from "@/lib/levels/levelNotes";
import { puzzleLevel } from "@/lib/levels/levels";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { StampedeBox } from "./boxes/stampedeBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** The box the pointer is read in (the renderer fills the real slot). */
const BOX_W = 390;
const BOX_H = 792;
/** Road across for a finger's px: a little over one for one on the screen, so a thumb's sweep reaches both rails. */
export const ST_DRAG_GAIN = 1.15;

export const stampedeDealOf = (puzzle: unknown): StampedePuzzleData | null => {
  const p = puzzle as Partial<StampedePuzzleData> | null | undefined;
  if (p?.type !== "stampede" || typeof p.seed !== "number") return null;
  const rev = p.stampedeRev ?? STAMPEDE_REV;
  return rev === STAMPEDE_REV || rev === STAMPEDE_REV_DEALT ? (p as StampedePuzzleData) : null;
};

/** The intro's still: a gate with a limit on a fixed road, the squad spread across both. */
function StampedeIntroExample() {
  const state = useMemo(() => {
    // A squad of 24 with its first gate a second away, fanned to send each side what it takes.
    const gate = stRoad(11, "normal").rows.find((r) => r.t === 1)!;
    const best = stBest(24, gate.gates!, stCuts(gate, 90));
    return { ...stInit(11, "normal"), n: 24, z: gate.z - 256 * 95, x: best.x * 256, tx: best.x * 256, f: best.f, acted: 1, tick: 90 } satisfies StState;
  }, []);
  return (
    <ActionStill
      game="stampede"
      width={BOX_W}
      height={620}
      shownW={190}
      draw={(ctx, size) => drawStampede(ctx, state, size)}
      caption="Drag to steer, lift your thumb to fan out. Fill the gate with a limit; the rest take the other."
    />
  );
}

function StampedeStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = stampedeDealOf(puzzle);
  const level = stLevelOf(puzzleLevel(puzzle));
  const rev = data?.stampedeRev ?? STAMPEDE_REV;
  const view = useRef<StLookView>({ live: true }).current;
  const game = useMemo(() => stampedeArtGame(level, rev, view), [level, rev, view]);
  useEffect(() => preloadActionArt("stampede"), []);
  /** What the controls hold: the target across (kept to a fraction of a px here, sent whole) and whether the thumb is down. */
  const held = useRef({ a: 0, b: 0 });
  const drag = useRef<{ x: number } | null>(null);
  const keys = useRef(new Set<string>());
  const payload = (): PointerPayload => ({ k: ST_INPUT, a: Math.round(held.current.a), b: held.current.b, c: 0 });
  const steer = (by: number) => {
    held.current.a = Math.max(-ST_EDGE, Math.min(ST_EDGE, held.current.a + by));
  };

  const pointer = (kind: "down" | "move" | "up", x: number): PointerPayload | null => {
    if (kind === "down") {
      drag.current = { x };
      held.current.b = 1;
      return payload();
    }
    const d = drag.current;
    if (!d) return null;
    // Step by step, so turning back at a rail answers at once.
    steer((x - d.x) * ST_DRAG_GAIN);
    d.x = x;
    if (kind === "up") {
      drag.current = null;
      held.current.b = keys.current.has(" ") ? 1 : 0;
    }
    return payload();
  };

  return (
    <ArcadeCanvasStage<StState, StCheckpoint>
      diagKey="stampede"
      endHoldMs={(state) => (state.ended === 1 ? STAMPEDE_WIN_MS : STAMPEDE_LOSS_MS)}
      label={`${gameDisplayName("stampede")}: drag to steer; thumb down the squad runs tight, lift it and they fan out`}
      background={STAMPEDE_BG}
      fitWorld
      fillSlot
      renderAtCanvasSize
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={BOX_W}
      worldH={BOX_H}
      game={game}
      sounds={stampedeSounds}
      checkpoint={stCheckpoint}
      interval={ST_CHECKPOINT_INTERVAL}
      encodeRun={encodeStampedeRun}
      inputKind={ST_INPUT}
      pointer={(kind, x) => pointer(kind, x)}
      cancelPointer={() => {
        drag.current = null;
        held.current.b = 0;
      }}
      // A held arrow walks the target across at the squad's own pace.
      tickInput={() => {
        const way = (keys.current.has("ArrowRight") ? 1 : 0) - (keys.current.has("ArrowLeft") ? 1 : 0);
        if (!way) return null;
        steer(way * ST_STEER);
        return payload();
      }}
      keys={(kind, key, send) => {
        const k = key === "a" || key === "A" ? "ArrowLeft" : key === "d" || key === "D" ? "ArrowRight" : key === "Spacebar" ? " " : key;
        if (k !== "ArrowLeft" && k !== "ArrowRight" && k !== " ") return false;
        if (kind === "down") keys.current.add(k);
        else keys.current.delete(k);
        if (k === " ") {
          // Space is the thumb: down is tight.
          const b = kind === "down" || drag.current ? 1 : 0;
          if (b !== held.current.b) {
            held.current.b = b;
            send(payload());
          }
        }
        return true;
      }}
      overlay={() => <ActionEdge />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** Every gate of a run as it was taken (the server's replay, run here to draw it). */
export function stampedeGates(puzzle: StampedePuzzleData, raw: string): { gates: StLastGate[]; state: StState } {
  const gates: StLastGate[] = [];
  const { state } = replayStampedeRun(puzzle.seed, raw, puzzleLevel(puzzle), puzzle.stampedeRev, (s) => {
    if (!s.gate) return;
    // A gate is written once as they run through it and again once it is paid (past the trap after it).
    if (s.gate.row === gates.at(-1)?.row) gates[gates.length - 1] = s.gate;
    else gates.push(s.gate);
  });
  return { gates, state };
}

/** The run, gate by gate: what each made of the squad, against its best split. */
function StampedeRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const deal = stampedeDealOf(puzzle);
  const run = useMemo(() => (deal && myAnswer ? stampedeGates(deal, myAnswer) : null), [deal, myAnswer]);
  if (!deal || !run) return null;
  const { gates, state } = run;
  const perfect = gates.filter((g) => g.pay >= 100).length;
  return (
    <>
      <RevealNumbers
        testId="stampede"
        items={[
          { id: "walls", label: "Walls", value: `${state.walls} of 3`, tone: state.walls === 3 ? "good" : "warn" },
          { id: "perfect", label: "Perfect splits", value: `${perfect} of ${gates.length}`, tone: "gold" },
          { id: "top", label: "Biggest squad", value: state.top },
        ]}
      />
      {gates.length ? (
        <RevealPanel title="Gate by gate" testId="stampede">
          <RevealBars
            testId="stampede"
            label="How close each gate came to its best split"
            bars={gates.map((g, i) => ({
              share: Math.max(0, g.pay) / 100,
              text: String(Math.max(0, g.out - g.lost)),
              tone: g.pay >= 100 ? "gold" : g.pay >= 60 ? "good" : g.pay > 0 ? "slow" : "miss",
              label: `Gate ${i + 1}: ${g.was} in, ${Math.max(0, g.out - g.lost)} left, best ${g.best}${g.led ? "" : ", not steered"}`,
            }))}
          />
          <RevealCaption>How many each gate left you, after the saw or mob past it · gold is the best split</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

function StampedeReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  return myAnswer ? <StampedeRunPicture puzzle={puzzle} myAnswer={myAnswer} /> : null;
}

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const stampedePuzzle: PuzzleDefinition = {
  key: "stampede",
  name: gameDisplayName("stampede"),
  category: "arcade",
  timeLimitMs: (ST_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3_000,
  revealMs: 6_000,
  generate: () => ({ type: "stampede", seed: 1, stampedeRev: STAMPEDE_REV_DEALT }) satisfies StampedePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  introLine: (puzzle) => levelNote("stampede", puzzleLevel(puzzle)),
  IntroExample: StampedeIntroExample,
  Stage: StampedeStage,
  Reveal: StampedeReveal,
  RunPicture: StampedeRunPicture,
  roundEnd: arcadeRoundEnd<StState>({
    outcome: stampedeOutcome,
    finishMs: { win: STAMPEDE_WIN_MS, loss: STAMPEDE_LOSS_MS },
    Box: StampedeBox,
  }),
};

export { StampedeStage, StampedeReveal, StampedeRunPicture, StampedeIntroExample };
