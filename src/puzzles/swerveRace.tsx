/**
 * Swerve's stage and intro still for the race, swerveRev 6 to 8 (docs/arcade-standard/swerve.md). Two thumbs:
 *  - the left half is a stick that starts where the thumb lands: it points the nose, and lets go to nothing;
 *  - the right half is the engine: held it burns, lifted the ship drifts. A quick flick on it rolls (sideways), flips (up) or
 *    spends the boost (down). A flick made as the thumb lands does not light the engine first, so a drift stays a drift.
 *  - keys: the arrows point the nose, Space is the engine, A and D roll, W flips, S boosts.
 * The world is the 3D view (src/lib/three/games/swerverace3d.ts), or swerveRace.renderer.ts in 2D. Both only read the sim, and on
 * swerveRev 7 on both draw what swerveRace.sight.ts works out from it: the flight path, the burn, the gap and what stands in the way.
 */
import { useEffect, useMemo, useRef } from "react";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { swerve as rivalRead } from "@/lib/live/rival/reads";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import {
  SVR_BOOST,
  SVR_CHECKPOINT_INTERVAL,
  SVR_FLIP,
  SVR_INPUT_KIND,
  SVR_ROLL_LEFT,
  SVR_ROLL_RIGHT,
  SVR_RUN_TICKS,
  SVR_STICK,
  svrCheckpoint,
  svrClone,
  svrInit,
  svrStep,
  swerveRaceGame,
  type SvrState,
} from "@/lib/arcade/swerveRace";
import { svrLevelOf, svrRevOf } from "@/lib/arcade/swerveRaceCourse";
import { drawSvr, SVR_END_MS, svrNewView, type SvrView } from "@/lib/arcade/swerveRace.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeSwerveRaceRun } from "@/lib/duel/swerveRace";
import type { SwervePuzzleData } from "@/lib/duel/types";
import { swerveRaceSounds } from "@/lib/fx/gameSounds";
import { setSvrLive } from "@/lib/arcade/swerveRace.live";
import type { PuzzleStageProps } from "./types";

const BOX_W = 390,
  BOX_H = 792;

/** The intro still: a Normal course's first rocks from behind the ship, as the round draws them. */
export function SwerveRaceIntroExample() {
  const view = useRef(svrNewView(true)).current;
  const still = useMemo(() => {
    const s = svrClone(svrInit(15838, "normal", SVR_RUN_TICKS, 7));
    for (let i = 0; i < 118; i++) svrStep(s, null);
    s.charge = 460;
    return s;
  }, []);
  return (
    <ActionStill
      game="swerve"
      width={BOX_W}
      height={BOX_H}
      draw={(ctx, size) => drawSvr(ctx, still, size, view, 0)}
      caption="Left thumb points the nose. Hold your right thumb for the engine, lift it to drift. Swing the nose round, then burn."
    />
  );
}

/** How far the left thumb goes for a full stick (CSS px), and the rest in the middle where nothing happens. */
const STICK_PX = 62,
  STICK_REST = 0.09;
/** A flick: this far (CSS px) inside this long (ms), mostly one way. The next comes no sooner than FLICK_NEXT, the same one
 * again no sooner than FLICK_AGAIN. Straight after a flick the thumb goes home, and that is no flick the other way: until
 * FLICK_BACK it must go this far (FLICK_PAST) on past where the last one started. */
const FLICK_PX = 26,
  FLICK_MS = 130,
  FLICK_NEXT = 150,
  FLICK_AGAIN = 240,
  FLICK_BACK = 600,
  FLICK_PAST = 18;
const BACK: Record<number, number> = {
  [SVR_ROLL_LEFT]: SVR_ROLL_RIGHT,
  [SVR_ROLL_RIGHT]: SVR_ROLL_LEFT,
  [SVR_FLIP]: SVR_BOOST,
  [SVR_BOOST]: SVR_FLIP,
};
/** A thumb landing out of a drift lights the engine after this long (ms, three ticks), or a little later if it is already moving: it may be a flick, and a flick keeps the drift. */
const LIGHT_MS = 45,
  LIGHT_LATE_MS = 110;

export type SvrSend = (p: PointerPayload) => void;
/** What the two thumbs hold, as the sim takes it. */
export function svrControls(view: SvrView) {
  const held = { a: 0, b: 0, engine: 1, act: 0, count: 0 };
  const payload = (): PointerPayload => ({
    k: SVR_INPUT_KIND,
    a: held.a,
    b: held.b,
    c: held.engine | (held.act << 1) | (held.count << 4),
  });
  return {
    held,
    payload,
    stick(send: SvrSend, x: number, y: number) {
      const l = Math.hypot(x, y),
        k = l <= STICK_REST ? 0 : Math.min(1, (l - STICK_REST) / (1 - STICK_REST)) / l,
        a = Math.round(x * k * SVR_STICK),
        b = Math.round(-y * k * SVR_STICK);
      if (a === held.a && b === held.b) return;
      held.a = a;
      held.b = b;
      send(payload());
    },
    engine(send: SvrSend, on: boolean) {
      if (held.engine === (on ? 1 : 0)) return;
      held.engine = on ? 1 : 0;
      send(payload());
    },
    flick(send: SvrSend, act: number, engine = held.engine) {
      held.act = act;
      held.count = (held.count + 1) & 3;
      held.engine = engine;
      send(payload());
    },
    view,
  };
}
type Controls = ReturnType<typeof svrControls>;

function Thumbs({ controls, view, send }: { controls: Controls; view: SvrView; send: SvrSend }) {
  const left = useRef<{ id: number; x: number; y: number } | null>(null);
  const right = useRef<{
    id: number;
    x: number;
    y: number;
    down: number;
    before: number;
    flicked: number;
    act: number;
    home: { x: number; y: number };
    settle: ReturnType<typeof setTimeout> | null;
    trail: { t: number; x: number; y: number }[];
  } | null>(null);
  const at = (e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } => {
    const b = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) * view.size.width) / (b.width || 1),
      y: ((e.clientY - b.top) * view.size.height) / (b.height || 1),
    };
  };
  useEffect(
    () => () => {
      if (right.current?.settle) clearTimeout(right.current.settle);
    },
    [],
  );
  const lift = (id: number): void => {
    if (left.current?.id === id) {
      left.current = null;
      view.thumbs.stick = null;
      controls.stick(send, 0, 0);
    }
    if (right.current?.id === id) {
      if (right.current.settle) clearTimeout(right.current.settle);
      right.current = null;
      view.thumbs.engine = null;
      controls.engine(send, false);
    }
  };
  const zone = { touchAction: "none", WebkitUserSelect: "none", userSelect: "none" } as const,
    off = {
      onPointerUp: (e: React.PointerEvent) => lift(e.pointerId),
      onPointerCancel: (e: React.PointerEvent) => lift(e.pointerId),
      onLostPointerCapture: (e: React.PointerEvent) => lift(e.pointerId),
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  return (
    <>
      <div
        data-swerve-nose=""
        role="application"
        aria-label="Point the nose"
        className="absolute inset-y-0 left-0 w-1/2"
        style={zone}
        onPointerDown={(e) => {
          e.preventDefault();
          if (left.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const p = at(e);
          left.current = { id: e.pointerId, ...p };
          view.thumbs.stick = { x: p.x, y: p.y, tx: p.x, ty: p.y };
        }}
        onPointerMove={(e) => {
          const f = left.current;
          if (!f || f.id !== e.pointerId) return;
          const p = at(e),
            dx = p.x - f.x,
            dy = p.y - f.y,
            l = Math.hypot(dx, dy);
          // Past the edge the stick comes along with the thumb, so turning back answers at once.
          if (l > STICK_PX) {
            f.x = p.x - (dx * STICK_PX) / l;
            f.y = p.y - (dy * STICK_PX) / l;
          }
          view.thumbs.stick = {
            x: f.x,
            y: f.y,
            tx: f.x + (p.x - f.x) * 0.72,
            ty: f.y + (p.y - f.y) * 0.72,
          };
          controls.stick(send, (p.x - f.x) / STICK_PX, (p.y - f.y) / STICK_PX);
        }}
        {...off}
      />
      <div
        data-swerve-engine=""
        role="button"
        aria-label="Hold for the engine, flick to roll, flip or boost"
        className="absolute inset-y-0 right-0 w-1/2"
        style={zone}
        onPointerDown={(e) => {
          e.preventDefault();
          if (right.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const p = at(e);
          const f = {
            id: e.pointerId,
            ...p,
            down: e.timeStamp,
            before: controls.held.engine,
            flicked: -1e9,
            act: 0,
            home: { x: p.x, y: p.y },
            settle: null as ReturnType<typeof setTimeout> | null,
            trail: [{ t: e.timeStamp, ...p }],
          };
          right.current = f;
          view.thumbs.engine = { x: p.x, y: p.y, dx: 0, dy: 0 };
          const light = (): void => {
            if (right.current === f) controls.engine(send, true);
          };
          if (!f.before)
            f.settle = setTimeout(() => {
              const l = f.trail.at(-1)!;
              if (Math.hypot(l.x - p.x, l.y - p.y) < 8) light();
              else f.settle = setTimeout(light, LIGHT_LATE_MS - LIGHT_MS);
            }, LIGHT_MS);
        }}
        onPointerMove={(e) => {
          const f = right.current;
          if (!f || f.id !== e.pointerId) return;
          const p = at(e),
            t = e.timeStamp;
          f.trail.push({ t, ...p });
          // A resting thumb sends nothing, so it was still at a point until the one after it: a flick is measured from where it rested.
          while (f.trail.length > 1 && f.trail[1]!.t < t - FLICK_MS) f.trail.shift();
          const o = f.trail[0]!,
            dx = p.x - o.x,
            dy = p.y - o.y,
            far = Math.max(Math.abs(dx), Math.abs(dy)),
            near = Math.min(Math.abs(dx), Math.abs(dy)),
            show = 40 / Math.max(40, Math.hypot(p.x - f.x, p.y - f.y));
          view.thumbs.engine = { x: f.x, y: f.y, dx: (p.x - f.x) * show, dy: (p.y - f.y) * show };
          if (far < FLICK_PX || near > far * 0.7 || t - f.flicked < FLICK_NEXT) return;
          const act =
            Math.abs(dx) > Math.abs(dy)
              ? dx < 0
                ? SVR_ROLL_LEFT
                : SVR_ROLL_RIGHT
              : dy < 0
                ? SVR_FLIP
                : SVR_BOOST;
          if (act === f.act && t - f.flicked < FLICK_AGAIN) return;
          if (act === BACK[f.act] && t - f.flicked < FLICK_BACK) {
            const past =
              Math.abs(dx) > Math.abs(dy)
                ? Math.sign(dx) * (p.x - f.home.x)
                : Math.sign(dy) * (p.y - f.home.y);
            if (past < FLICK_PAST) return;
          }
          // A flick straight off the landing leaves the engine as it was before the thumb came down, until the thumb rests.
          const landing = t - f.down < FLICK_MS + 60 && f.before === 0;
          if (f.settle) {
            clearTimeout(f.settle);
            f.settle = null;
          }
          controls.flick(send, act, landing ? 0 : 1);
          if (landing)
            f.settle = setTimeout(() => {
              if (right.current === f) controls.engine(send, true);
            }, 160);
          f.flicked = t;
          f.act = act;
          f.home = { x: o.x, y: o.y };
          f.x = p.x;
          f.y = p.y;
          f.trail = [{ t, ...p }];
        }}
        {...off}
      />
    </>
  );
}

export function SwerveRaceStage({
  data,
  stage,
}: {
  data: SwervePuzzleData;
  stage: PuzzleStageProps;
}) {
  const { locked, onSubmit, onDraftAnswer } = stage;
  const level = svrLevelOf(data.level),
    view = useRef(svrNewView()).current;
  const controls = useRef(svrControls(view)).current;
  const pressed = useRef(new Set<string>()).current;
  useEffect(() => {
    preloadActionArt("swerve");
    setSvrLive(view);
    return () => setSvrLive(null);
  }, [view]);
  const game = useMemo(
    () =>
      swerveRaceGame(
        level,
        data.best ?? SVR_RUN_TICKS - 1,
        svrRevOf(data.swerveRev),
        (ctx, state, size) => drawSvr(ctx, state, size, view),
      ),
    [level, data.best, data.swerveRev, view],
  );
  return (
    <ArcadeCanvasStage
      diagKey="swerve"
      rival={rivalRead}
      label={`${gameDisplayName("swerve")}: left thumb points the nose, right thumb is the engine; flick it to roll, flip or boost`}
      background="#1C0D45"
      fitWorld
      fillSlot
      renderAtCanvasSize
      view3d="swerverace"
      sounds={swerveRaceSounds}
      endHoldMs={(state) => (state.done ? SVR_END_MS.win : SVR_END_MS.loss)}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={BOX_W}
      worldH={BOX_H}
      game={game}
      checkpoint={svrCheckpoint}
      interval={SVR_CHECKPOINT_INTERVAL}
      encodeRun={encodeSwerveRaceRun}
      inputKind={SVR_INPUT_KIND}
      pointer={() => null}
      overlay={(send) => (
        <>
          <Thumbs controls={controls} view={view} send={send} />
          <ActionEdge />
        </>
      )}
      keys={(kind, key, send, _state: SvrState, event) => {
        const k = key.length === 1 ? key.toLowerCase() : key,
          on = kind === "down";
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(k)) {
          if (on) pressed.add(k);
          else pressed.delete(k);
          const x = (pressed.has("ArrowRight") ? 1 : 0) - (pressed.has("ArrowLeft") ? 1 : 0),
            y = (pressed.has("ArrowDown") ? 1 : 0) - (pressed.has("ArrowUp") ? 1 : 0),
            l = Math.hypot(x, y) || 1;
          controls.stick(send, (x / l) * 0.86, (y / l) * 0.86);
          return true;
        }
        if (k === " ") {
          controls.engine(send, on);
          return true;
        }
        const act =
          k === "a"
            ? SVR_ROLL_LEFT
            : k === "d"
              ? SVR_ROLL_RIGHT
              : k === "w"
                ? SVR_FLIP
                : k === "s"
                  ? SVR_BOOST
                  : 0;
        if (!act) return false;
        if (on && !event.repeat) controls.flick(send, act);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
