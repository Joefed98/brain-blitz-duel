/**
 * Gold Rush's stage and intro example for goldrushRev 2 and 3 (docs/arcade-standard/goldrush.md); the round's own revision
 * picks the rules and the look (3: the signed December 2026 mine, lib/arcade/goldrushDeep.renderer.ts; 2: its plain one). The controls (kind 10, one event a tick, the sim's own input format):
 *  - a flick anywhere on the mine (lib/arcade/goldrushSwipe.ts): one tile that way, or the queued turn during a move; the
 *    finger kept down keeps digging until it lifts (0) or the digger is blocked;
 *  - TNT, bottom right, a dot a charge: one tap places one charge at the vehicle's tile (5);
 *  - Recover, bottom left: held two seconds, back to the depot without the load (6 pressed, 7 let go);
 *  - keys: arrows / WASD, Space, R held;
 *  - the four-way pad, where Settings → Game controls asks for it (off by default), in a band under the mine: a tap is one
 *    tile, held it keeps going. It sends the same directions as a flick.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import { withArcadeFx, type ArcadeFxSpec } from "@/lib/arcade/arcadeFx.renderer";
import { GOLDRUSH_BG, GOLDRUSH_FX, goldrushScene } from "@/lib/arcade/goldrush.renderer";
import {
  goldrush2Checkpoint, GR2_CHECKPOINT_INTERVAL, GR2_DOWN, GR2_INPUT, GR2_LEFT, GR2_RECOVER, GR2_RECOVER_OFF, GR2_RELEASE, GR2_RIGHT, GR2_TNT, GR2_UP, GOLDRUSH2_LEVELS, GOLDRUSH3_LEVELS, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT,
  type Goldrush2State,
} from "@/lib/arcade/goldrush2";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { drawGoldrushDeep, goldrushDeepScene } from "@/lib/arcade/goldrushDeep.renderer";
import { dotArt, HOME_KEY, homeKey, TNT_KEY, tntKey } from "@/lib/arcade/goldrushArt.renderer";
import { goldrush2ArtGame, GOLDRUSH2_WORLD_H, GOLDRUSH2_WORLD_W } from "@/lib/arcade/goldrush2.renderer";
import { GoldrushSwipe, goldrushHoldBlocked, useGoldrushPad } from "@/lib/arcade/goldrushSwipe";
import { goldrushSounds } from "@/lib/fx/gameSounds";
import { encodeGoldrush2Run } from "@/lib/duel/goldrush2";
import type { GoldrushPuzzleData } from "@/lib/duel/types";
import type { PuzzleStageProps } from "./types";

/** How long goldrushRev 2's end card shows in the world before the reveal (ms). */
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

/** What the controls show of the run, looked at ten times a second (display only). */
function useBandView(live: { current: Goldrush2State | null }, heldRef: { current: number }): BandView {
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
  return view;
}

/** Recover's hold: pressed once, let go once. */
function useRecoverHold(push: (p: PointerPayload) => void) {
  const recovering = useRef(false);
  const recover = (on: boolean) => {
    if (recovering.current === on) return;
    recovering.current = on;
    push(send(on ? GR2_RECOVER : GR2_RECOVER_OFF));
  };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      recover(true);
    },
    onPointerUp: () => recover(false),
    onPointerCancel: () => recover(false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  };
}

interface ControlsProps {
  live: { current: Goldrush2State | null };
  push: (p: PointerPayload) => void;
  heldRef: { current: number };
}

/** The four-way pad's band under the mine (Settings → Game controls). */
function PadBand({ live, push, heldRef }: ControlsProps) {
  const view = useBandView(live, heldRef);
  const recoverHold = useRecoverHold(push);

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
          {...recoverHold}
          style={{ ...wide, height: 48, fontSize: 14, background: view.recovering ? "var(--jz-raised)" : "var(--jz-surface)" }}
        >
          Hold to recover
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── flicks and the two round buttons ───────────────────────── */

/**
 * Flicks and the round buttons, on the arena slot itself: the mine and the ground beside and below it out to the screen's
 * edges, never the header. The slot listens (nothing is laid over the mine) and holds the buttons at its bottom corners.
 */
function SwipeControls({ swipe, locked, ...controls }: ControlsProps & { swipe: GoldrushSwipe; locked: boolean; start: number; deep: boolean }) {
  const mark = useRef<HTMLSpanElement | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const now = useRef({ locked, push: controls.push });
  now.current = { locked, push: controls.push };
  const { heldRef } = controls;
  useEffect(() => setSlot(mark.current?.closest<HTMLElement>("[data-arena-slot]") ?? null), []);
  useEffect(() => {
    if (!slot) return;
    const out = (inputs: number[]) => {
      heldRef.current = swipe.held();
      for (const a of inputs) now.current.push(send(a));
    };
    const down = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.("button")) return;
      e.preventDefault();
      slot.setPointerCapture?.(e.pointerId);
      swipe.down(e.pointerId, e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      if (!swipe.has(e.pointerId)) return;
      // Before the start a flick is measured from where the finger is now: nothing waits in the queue.
      if (now.current.locked) swipe.down(e.pointerId, e.clientX, e.clientY);
      else out(swipe.move(e.pointerId, e.clientX, e.clientY));
    };
    const up = (e: PointerEvent) => out(now.current.locked ? swipe.cancel(e.pointerId) : swipe.up(e.pointerId, e.clientX, e.clientY));
    const cancel = (e: PointerEvent) => out(swipe.cancel(e.pointerId));
    const touch = slot.style.touchAction;
    slot.style.touchAction = "none";
    slot.addEventListener("pointerdown", down);
    slot.addEventListener("pointermove", move);
    slot.addEventListener("pointerup", up);
    slot.addEventListener("pointercancel", cancel);
    return () => {
      slot.style.touchAction = touch;
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerup", up);
      slot.removeEventListener("pointercancel", cancel);
    };
  }, [slot, swipe, heldRef]);
  return (
    <>
      <span ref={mark} hidden />
      {slot ? createPortal(<RoundButtons {...controls} />, slot) : null}
    </>
  );
}

/** One of the mine's own pixel pictures, `size` CSS px across. */
function Pixels({ make, size }: { make: () => HTMLCanvasElement | null; size: number }) {
  const node = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = node.current;
    const art = make();
    const x = c?.getContext("2d");
    if (!c || !art || !x) return;
    c.width = art.width;
    c.height = art.height;
    x.drawImage(art, 0, 0);
  }, [make]);
  return <canvas ref={node} aria-hidden="true" style={{ display: "block", width: size, height: size, imageRendering: "pixelated", pointerEvents: "none" }} />;
}
const LIT_DOT = () => dotArt(true) as HTMLCanvasElement | null;
const USED_DOT = () => dotArt(false) as HTMLCanvasElement | null;
const TNT_ART = () => tntKey() as HTMLCanvasElement | null;
const HOME_ART = () => homeKey() as HTMLCanvasElement | null;
/** The signed keys' own size: the mine's art pixel on a 390 px screen. */
const ART_PX = 390 / 198;
/** The signed places (goldrushRev 3): how far in from the slot's right and foot the TNT key stands. */
const DEEP_TNT = { right: 13, bottom: 12 };

const TNT_R = 30;
const DOT_R = 3.5;

/** TNT at the bottom right with a dot a charge (hollow: used), Recover small at the bottom left; both over the mine. */
function RoundButtons({ live, push, heldRef, start, deep }: ControlsProps & { start: number; deep: boolean }) {
  const view = useBandView(live, heldRef);
  const recoverHold = useRecoverHold(push);
  const dots = Math.max(start, view.tnt);
  // Along the button's lower edge, 16 px apart, closer once there are many.
  const step = Math.min(0.42, 3 / Math.max(1, dots - 1));
  const round = { position: "absolute", borderRadius: "50%", display: "grid", placeItems: "center", padding: 0, touchAction: "none", border: "2px solid var(--jz-line)", color: "var(--jz-text)", fontWeight: 800, ...(deep ? { border: 0, background: "transparent" } : null) } as const;
  const place = deep ? DEEP_TNT : { right: 20, bottom: 13 };
  return (
    <div data-goldrush-round="" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 0, zIndex: 2, opacity: view.out ? 0.6 : 1 }}>
      <button
        type="button"
        data-goldrush-tool="recover"
        aria-label="Hold for two seconds to go back to the depot without the load"
        {...recoverHold}
        style={deep ? { ...round, left: 13, bottom: 7, width: 44, height: 44, filter: view.recovering ? "brightness(1.35)" : undefined } : { ...round, left: 12, bottom: 4, width: 44, height: 44, background: view.recovering ? "var(--jz-raised)" : "var(--jz-surface)" }}
      >
        {deep ? <Pixels make={HOME_ART} size={HOME_KEY * ART_PX} /> : <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12l7-7 7 7M12 20v-9M8 15l4-4 4 4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>}
      </button>
      <button
        type="button"
        data-goldrush-tool="tnt"
        aria-label={`TNT: ${view.tnt} left`}
        onPointerDown={(e) => {
          e.preventDefault();
          push(send(GR2_TNT));
        }}
        onContextMenu={(e) => e.preventDefault()}
        style={{ ...round, ...place, width: TNT_R * 2, height: TNT_R * 2, fontSize: 17, ...(deep ? null : { background: "var(--jz-surface)" }) }}
      >
        {deep ? (
          <span style={{ opacity: view.tnt ? 1 : 0.5, filter: view.tnt ? "drop-shadow(0 0 9px rgba(255,106,58,0.55))" : undefined }}>
            <Pixels make={TNT_ART} size={TNT_KEY * ART_PX} />
          </span>
        ) : (
          <span style={{ opacity: view.tnt ? 1 : 0.5 }}>TNT</span>
        )}
      </button>
      {deep ? (
        <div aria-hidden="true" data-goldrush-dots={view.tnt} style={{ position: "absolute", right: place.right + TNT_R, bottom: place.bottom + TNT_R, width: 0, height: 0, pointerEvents: "none" }}>
          {Array.from({ length: dots }, (_, i) => {
            const q = Math.PI / 2 + ((dots - 1) / 2 - i) * step;
            const on = i < view.tnt;
            return (
              <span key={i} style={{ position: "absolute", left: Math.cos(q) * (TNT_R + 8) - 3 * ART_PX, top: Math.sin(q) * (TNT_R + 8) - 3 * ART_PX, filter: on ? "drop-shadow(0 0 4px rgba(255,176,46,0.8))" : undefined }}>
                <Pixels make={on ? LIT_DOT : USED_DOT} size={6 * ART_PX} />
              </span>
            );
          })}
        </div>
      ) : (
      <svg aria-hidden="true" data-goldrush-dots={view.tnt} width={96} height={96} viewBox="-48 -48 96 96" style={{ position: "absolute", right: place.right + TNT_R - 48, bottom: place.bottom + TNT_R - 48, pointerEvents: "none", overflow: "visible" }}>
        {Array.from({ length: dots }, (_, i) => {
          const q = Math.PI / 2 + ((dots - 1) / 2 - i) * step;
          const on = i < view.tnt;
          return <circle key={i} cx={Math.cos(q) * (TNT_R + 8)} cy={Math.sin(q) * (TNT_R + 8)} r={DOT_R} fill={on ? "var(--jz-text)" : "var(--jz-surface)"} stroke="var(--jz-text)" strokeWidth={1.5} />;
        })}
      </svg>
      )}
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
  const pad = useGoldrushPad();
  const swipe = useRef(new GoldrushSwipe()).current;
  const keysHeld = useRef<string[]>([]);
  const deep = rev === GOLDRUSH_REV_DEEP;
  const foot = useMemo(() => retroFoot<Goldrush2State>(drawGoldrushDeep), []);
  const game = useMemo((): ArcadeGame<Goldrush2State, ArcadeInputEvent | null> => {
    const g = goldrush2ArtGame(level, rev);
    return {
      ...g,
      draw: deep ? foot.draw : withArcadeFx(GOLDRUSH_FX as unknown as ArcadeFxSpec<Goldrush2State>, g.draw),
      init: (seed) => (live.current = g.init(seed)),
      step: (s, input) => (live.current = g.step(s, input)),
    };
  }, [level, rev, deep, foot]);

  const startTnt = (rev === GOLDRUSH_REV_DEEP ? GOLDRUSH3_LEVELS : GOLDRUSH2_LEVELS)[level ?? "normal"].tnt;

  return (
    <ArcadeCanvasStage
      diagKey="goldrush"
      label="Gold Rush: flick to dig for gems, blast rock with TNT, and drive back to the depot to bank them"
      background={GOLDRUSH_BG}
      fitWorld
      fillSlot={deep}
      renderAtCanvasSize
      scene={(ctx, view) => {
        if (!deep) return goldrushScene(ctx, view);
        goldrushDeepScene(ctx, view);
        foot.attach(ctx, view);
      }}
      sounds={goldrushSounds}
      endHoldMs={(state: Goldrush2State) => (!state.ended ? 0 : deep ? retroFinishHoldMs("goldrush") : END_HOLD_MS)}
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
      overlay={pad ? undefined : (push) => <SwipeControls swipe={swipe} locked={Boolean(locked)} live={live} push={push} heldRef={held} start={startTnt} deep={deep} />}
      discreteTick={(state) => {
        // A held flick ends where the digger is blocked; going on takes a new one.
        const dir = swipe.held();
        if (!dir || !goldrushHoldBlocked(state, dir)) return null;
        held.current = 0;
        return send(swipe.stop()[0]!);
      }}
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
      footer={pad ? (push) => <PadBand live={live} push={push} heldRef={held} /> : undefined}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
