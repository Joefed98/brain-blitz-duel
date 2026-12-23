/**
 * Gold Rush's stage and intro example for goldrushRev 2 and 3 (docs/arcade-standard/goldrush.md), plain until the look is
 * built; the round's own revision picks the rules. The controls (kind 10, one event a tick, the sim's own input format):
 *  - the four-way pad under the left thumb: a tap is one tile, held it keeps moving and digs; a press during a move is
 *    the queued turn; lifting it stops after the current tile (0);
 *  - TNT under the right thumb: one tap places one charge at the vehicle's tile (5);
 *  - Recover: held two seconds, back to the depot without the load (6 pressed, 7 let go);
 *  - keys: arrows / WASD, Space, R held.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import { withArcadeFx, type ArcadeFxSpec } from "@/lib/arcade/arcadeFx.renderer";
import { GOLDRUSH_BG, GOLDRUSH_FX, goldrushScene } from "@/lib/arcade/goldrush.renderer";
import {
  goldrush2Checkpoint, GR2_CHECKPOINT_INTERVAL, GR2_DOWN, GR2_INPUT, GR2_LEFT, GR2_RECOVER, GR2_RECOVER_OFF, GR2_RELEASE, GR2_RIGHT, GR2_TNT, GR2_UP, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT,
  type Goldrush2State,
} from "@/lib/arcade/goldrush2";
import { goldrush2ArtGame, GOLDRUSH2_WORLD_H, GOLDRUSH2_WORLD_W } from "@/lib/arcade/goldrush2.renderer";
import { goldrushSounds } from "@/lib/fx/gameSounds";
import { encodeGoldrush2Run } from "@/lib/duel/goldrush2";
import type { GoldrushPuzzleData } from "@/lib/duel/types";
import type { PuzzleStageProps } from "./types";

/** How long the end card shows in the world before the reveal (ms). */
const END_HOLD_MS = 2400;

const send = (a: number): PointerPayload => ({ k: GR2_INPUT, a, b: 0, c: 0 });

/** The intro still: a short dig down and across (a picture only, never a run). */
function introInput(s: Goldrush2State): ArcadeInputEvent | null {
  const plan: Record<number, number> = { 1: GR2_DOWN, 60: GR2_RIGHT, 84: GR2_DOWN, 118: GR2_TNT, 120: GR2_LEFT };
  const a = plan[s.tick + 1];
  return a === undefined ? null : { t: s.tick + 1, k: GR2_INPUT, a, b: 0, c: 0, d: 0 };
}

export function Goldrush2IntroExample() {
  const game = useMemo(() => goldrush2ArtGame("normal"), []);
  return (
    <ArtStill
      game={game}
      worldW={GOLDRUSH2_WORLD_W}
      worldH={GOLDRUSH2_WORLD_H}
      seed={5}
      ticks={150}
      input={introInput}
      caption="Dig down for gems, blast through rock with TNT, and get the load back to the depot before time runs out."
    />
  );
}

/* ───────────────────────── the control band ───────────────────────── */

const KEY = {
  position: "absolute",
  width: 50,
  height: 50,
  borderRadius: 13,
  display: "grid",
  placeItems: "center",
  touchAction: "none",
  color: "var(--jz-text)",
  border: "2px solid var(--jz-line)",
} as const;

interface BandView {
  tnt: number;
  held: number;
  recovering: boolean;
  out: boolean;
}

function ControlBand({ live, push, heldRef }: { live: { current: Goldrush2State | null }; push: (p: PointerPayload) => void; heldRef: { current: number } }) {
  const read = (): BandView => {
    const s = live.current;
    return { tnt: s?.tnt ?? 0, held: heldRef.current, recovering: Boolean(s?.recover), out: Boolean(s?.out || s?.ended) };
  };
  const [view, setView] = useState<BandView>(read);
  useEffect(() => {
    const id = setInterval(() => {
      const next = read();
      setView((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One finger a key: the key it went down on is held until that finger lifts.
  const fingers = useRef(new Map<number, number>());
  const down = (dir: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, dir);
    heldRef.current = dir;
    push(send(dir));
  };
  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!fingers.current.delete(e.pointerId)) return;
    const still = [...fingers.current.values()].at(-1) ?? 0;
    heldRef.current = still;
    push(send(still || GR2_RELEASE));
  };
  const key = (dir: number, left: number, top: number, rot: number, label: string) => (
    <button
      type="button"
      aria-label={label}
      data-goldrush-key={dir}
      onPointerDown={down(dir)}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      style={{ ...KEY, left, top, background: view.held === dir ? "var(--jz-raised)" : "var(--jz-surface)" }}
    >
      <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true" style={{ transform: `rotate(${rot}deg)` }}>
        <path d="M5 14l6-6 6 6" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
  const recovering = useRef(false);
  const recover = (on: boolean) => {
    if (recovering.current === on) return;
    recovering.current = on;
    push(send(on ? GR2_RECOVER : GR2_RECOVER_OFF));
  };
  const wide = { borderRadius: 14, padding: "0 12px", touchAction: "none", border: "2px solid var(--jz-line)", color: "var(--jz-text)", fontWeight: 800 } as const;
  return (
    <div data-goldrush-band="" className="flex w-full shrink-0 items-end justify-between" style={{ height: 158, padding: "0 12px", gap: 16, opacity: view.out ? 0.6 : 1 }}>
      <div style={{ position: "relative", flex: "none", width: 150, height: 150 }}>
        {key(GR2_UP, 50, 0, 0, "Up")}
        {key(GR2_DOWN, 50, 100, 180, "Down")}
        {key(GR2_LEFT, 0, 50, -90, "Left")}
        {key(GR2_RIGHT, 100, 50, 90, "Right")}
      </div>
      <div className="flex flex-col" style={{ flex: "0 1 170px", minWidth: 0, gap: 10 }}>
        <button
          type="button"
          data-goldrush-tool="tnt"
          aria-label={`TNT: ${view.tnt} left`}
          onPointerDown={(e) => {
            e.preventDefault();
            push(send(GR2_TNT));
          }}
          onContextMenu={(e) => e.preventDefault()}
          style={{ ...wide, height: 88, fontSize: 20, background: "var(--jz-surface)", opacity: view.tnt ? 1 : 0.5 }}
        >
          TNT ×{view.tnt}
        </button>
        <button
          type="button"
          data-goldrush-tool="recover"
          aria-label="Hold for two seconds to go back to the depot without the load"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            recover(true);
          }}
          onPointerUp={() => recover(false)}
          onPointerCancel={() => recover(false)}
          onContextMenu={(e) => e.preventDefault()}
          style={{ ...wide, height: 48, fontSize: 14, background: view.recovering ? "var(--jz-raised)" : "var(--jz-surface)" }}
        >
          Hold to recover
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── the stage ───────────────────────── */

const KEY_DIRS: Record<string, number> = {
  ArrowUp: GR2_UP, w: GR2_UP, W: GR2_UP,
  ArrowRight: GR2_RIGHT, d: GR2_RIGHT, D: GR2_RIGHT,
  ArrowDown: GR2_DOWN, s: GR2_DOWN, S: GR2_DOWN,
  ArrowLeft: GR2_LEFT, a: GR2_LEFT, A: GR2_LEFT,
};

export function Goldrush2Stage({ data, stage }: { data: GoldrushPuzzleData; stage: PuzzleStageProps }) {
  const { locked, onSubmit, onDraftAnswer } = stage;
  const level = data.level ?? null;
  const rev = data.goldrushRev === GOLDRUSH_REV_DEEP ? GOLDRUSH_REV_DEEP : GOLDRUSH_REV_DEPOT;
  // The latest state, read by the control band (display only; the stage's own loop owns the run).
  const live = useRef<Goldrush2State | null>(null);
  const held = useRef(0);
  const keysHeld = useRef<string[]>([]);
  const game = useMemo((): ArcadeGame<Goldrush2State, ArcadeInputEvent | null> => {
    const g = goldrush2ArtGame(level, rev);
    return {
      ...g,
      draw: withArcadeFx(GOLDRUSH_FX as unknown as ArcadeFxSpec<Goldrush2State>, g.draw),
      init: (seed) => (live.current = g.init(seed)),
      step: (s, input) => (live.current = g.step(s, input)),
    };
  }, [level, rev]);

  return (
    <ArcadeCanvasStage
      diagKey="goldrush"
      label="Gold Rush: hold the pad to dig for gems, blast rock with TNT, and drive back to the depot to bank them"
      background={GOLDRUSH_BG}
      fitWorld
      renderAtCanvasSize
      scene={goldrushScene}
      sounds={goldrushSounds}
      endHoldMs={(state: Goldrush2State) => (state.ended ? END_HOLD_MS : 0)}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={GOLDRUSH2_WORLD_W}
      worldH={GOLDRUSH2_WORLD_H}
      game={game}
      checkpoint={goldrush2Checkpoint}
      interval={GR2_CHECKPOINT_INTERVAL}
      encodeRun={encodeGoldrush2Run}
      inputKind={GR2_INPUT}
      discrete
      pointer={() => null}
      keys={(kind, key, push, _state, event) => {
        const dir = KEY_DIRS[key];
        if (dir) {
          if (event.repeat) return true;
          keysHeld.current = keysHeld.current.filter((k) => KEY_DIRS[k] !== dir);
          if (kind === "down") keysHeld.current.push(key);
          const top = keysHeld.current.at(-1);
          held.current = top ? KEY_DIRS[top]! : 0;
          push(send(kind === "down" ? dir : held.current || GR2_RELEASE));
          return true;
        }
        if (key === " ") {
          if (kind === "down" && !event.repeat) push(send(GR2_TNT));
          return true;
        }
        if (key === "r" || key === "R") {
          if (!event.repeat) push(send(kind === "down" ? GR2_RECOVER : GR2_RECOVER_OFF));
          return true;
        }
        return false;
      }}
      footer={(push) => <ControlBand live={live} push={push} heldRef={held} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
