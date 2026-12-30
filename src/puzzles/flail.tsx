/**
 * Flail's stage, reveal and intro example (flailRev 1, Retro, Dec 2026; flailRev 2, 30 Dec 2026; docs/arcade-standard/flail.md).
 *
 * The control: a relative drag. Wherever the finger goes down, the ship's target moves by the finger's movement × 1.35 from
 * where the target was, so the thumb never covers the ship; the stage sends the target (kind 7, whole world px) only on
 * ticks where it changes, and the sim flies the ship to it. On a computer the arrow keys or WASD move the target.
 */
import { useMemo, useRef } from "react";

import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent, type CanvasSize } from "@/lib/arcade/engine";
import { FLAIL_CHECKPOINT_INTERVAL, FLAIL_H, FLAIL_REV_DEALT, FLAIL_START, FLAIL_SWINGS, FLAIL_W, flailCheckpoint, flailClampTarget, HURT_BALL, HURT_BOSS, HURT_CHARGER, HURT_MINE, type FlailState } from "@/lib/arcade/flail";
import { drawFlailRunPicture, FLAIL_BG, FLAIL_FINISH_MS, FLAIL_RUN_COLOURS, flailArtGame, flailFit, flailPlayGame, flailScene, flailSceneKey } from "@/lib/arcade/flail.renderer";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { encodeFlailRun, flailDealOf, flailRunSummary, FLAIL_TIME_MS, type FlailResult } from "@/lib/duel/flail";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { FlailPuzzleData } from "@/lib/duel/types";
import { flailSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import { FlailBox } from "./spaceBox";
import { dotMark, lineMark, ringMark, SpaceReveal, SpaceRunPicture, SpaceStill } from "./spaceParts";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** The finger's movement is scaled by this onto the target. */
export const FLAIL_DRAG_GAIN = 1.35;
/** The keys move the target this many world px a tick. */
const KEY_STEP = 8;
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};

/** The still: round one way, then back the other before the ball goes cold, caught with it burning through a wave. */
function introInput(s: FlailState): ArcadeInputEvent {
  const k = s.tick % 200;
  const a = (Math.floor(s.tick / 200) % 2 ? 200 - k : k) * 0.14;
  return { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: Math.round(195 + Math.cos(a) * 45), b: Math.round(400 + Math.sin(a) * 45), c: 0, d: 0 };
}
function FlailIntroExample() {
  const game = useMemo(() => flailArtGame(null, FLAIL_REV_DEALT), []);
  return <SpaceStill name="flail-intro" game={game} seed={27} ticks={320} input={introInput} width={FLAIL_W} height={FLAIL_H} caption="Drag to fly. Swing the spiked ball into them, and swing it back before it goes cold." />;
}

function FlailStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = flailDealOf(puzzle);
  const level = data?.level ?? null;
  /** The play area as last drawn (CSS px): the finger's place in the arena is worked out through the same fit. */
  const area = useRef<CanvasSize>({ width: FLAIL_W, height: FLAIL_H });
  const game = useMemo(() => {
    const g = flailPlayGame(level, data?.flailRev);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: FlailState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        g.draw(ctx, s, size);
      },
    };
  }, [level, data?.flailRev]);
  const latest = useRef<FlailState | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ fx: number; fy: number; bx: number; by: number } | null>(null);
  const held = useRef(new Set<string>());
  const current = () => target.current ?? (latest.current ? { x: latest.current.tx, y: latest.current.ty } : { ...FLAIL_START });
  const send = (t: { x: number; y: number }): PointerPayload => ({ k: ARCADE_INPUT_DRAG, a: t.x, b: t.y, c: 0 });

  const pointer = (kind: "down" | "move" | "up", px: number, py: number): PointerPayload | null => {
    // The stage hands over the touch as a share of the whole play area; the arena sits in it at one even scale.
    const { width, height } = area.current;
    const { k } = flailFit(width, height);
    const x = ((px / FLAIL_W) * width) / k;
    const y = ((py / FLAIL_H) * height) / k;
    if (kind === "down") {
      const base = current();
      drag.current = { fx: x, fy: y, bx: base.x, by: base.y };
      return send(base);
    }
    const d = drag.current;
    if (!d) return null;
    const wantX = Math.round(d.bx + (x - d.fx) * FLAIL_DRAG_GAIN);
    const wantY = Math.round(d.by + (y - d.fy) * FLAIL_DRAG_GAIN);
    const t = flailClampTarget(wantX, wantY);
    // Held at an edge: re-anchor, so the target leaves the edge as soon as the finger turns back.
    if (t.x !== wantX) d.fx = x - (t.x - d.bx) / FLAIL_DRAG_GAIN;
    if (t.y !== wantY) d.fy = y - (t.y - d.by) / FLAIL_DRAG_GAIN;
    target.current = t;
    if (kind === "up") drag.current = null;
    return send(t);
  };
  const tickInput = (state: FlailState): PointerPayload | null => {
    latest.current = state;
    if (!held.current.size) return null;
    const base = current();
    let dx = 0;
    let dy = 0;
    for (const key of held.current) {
      dx += KEYS[key]![0];
      dy += KEYS[key]![1];
    }
    if (!dx && !dy) return null;
    const step = dx && dy ? KEY_STEP * 0.71 : KEY_STEP;
    const t = flailClampTarget(Math.round(base.x + Math.sign(dx) * step), Math.round(base.y + Math.sign(dy) * step));
    target.current = t;
    return send(t);
  };

  return (
    <ArcadeCanvasStage
      diagKey="flail"
      sounds={flailSounds}
      label={`${gameDisplayName("flail")}: drag anywhere to fly; swing the spiked ball on its chain into the ships`}
      background={FLAIL_BG}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={flailScene}
      sceneKey={flailSceneKey}
      overlay={<ActionEdge />}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={FLAIL_W}
      worldH={FLAIL_H}
      game={game}
      checkpoint={flailCheckpoint}
      interval={FLAIL_CHECKPOINT_INTERVAL}
      encodeRun={encodeFlailRun}
      pointer={pointer}
      tickInput={tickInput}
      keys={(kind, raw) => {
        const key = raw.length === 1 ? raw.toLowerCase() : raw;
        if (!KEYS[key]) return false;
        if (kind === "down") held.current.add(key);
        else held.current.delete(key);
        return true;
      }}
      endHoldMs={(s) => (reducedMotion() ? 900 : FLAIL_FINISH_MS[s.ended === 1 ? "win" : "loss"])}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ================================ Reveal ================================ */

const HOW: Readonly<Record<number, string>> = { [HURT_BALL]: "your own ball", [HURT_MINE]: "a mine", [HURT_CHARGER]: "a charger", [HURT_BOSS]: "the boss" };
/** The reveal's headline for a replayed run. */
export function flailLine(r: Pick<FlailResult, "cleared" | "killed" | "total" | "wave" | "cause" | "shields" | "maxShields">): string {
  if (r.cleared) return `All ${r.total} wrecked, ${r.shields === r.maxShields ? "every shield kept" : `${r.shields} of ${r.maxShields} shields kept`}`;
  return r.cause ? `Lost to ${HOW[r.cause] ?? "a ship"} in wave ${r.wave}` : `Out of time in wave ${r.wave}`;
}

export function FlailRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = flailDealOf(puzzle);
  const run = useMemo(() => (data ? flailRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.flailRev) : null), [data?.seed, data?.level, data?.flailRev, myAnswer]);
  const paint = useMemo(() => (c: CanvasRenderingContext2D, size: { width: number; height: number }) => void (run && drawFlailRunPicture(c, run, size)), [run]);
  if (!run) return null;
  const lost = run.maxShields - run.shields;
  return (
    <SpaceRunPicture
      name="flail"
      paint={paint}
      ratio={FLAIL_H / FLAIL_W}
      label={`Your run: ${run.killed} of ${run.total} wrecked, ${run.bigs} big swings, the best swing took ${run.bestSwing}, ${run.shields} of ${run.maxShields} shields left`}
      stats={[
        { value: `${run.killed}/${run.total}`, label: "Wrecked", mark: FLAIL_RUN_COLOURS.wreck },
        { value: `${Math.min(run.bigs, FLAIL_SWINGS)}/${FLAIL_SWINGS}`, label: "Big swings", mark: FLAIL_RUN_COLOURS.big },
        { value: String(run.bestSwing), label: "Best swing", mark: FLAIL_RUN_COLOURS.hot },
        { value: `${run.shields}/${run.maxShields}`, label: "Shields left", mark: FLAIL_RUN_COLOURS.hurt },
      ]}
      keys={[
        { label: "The ball", mark: lineMark(FLAIL_RUN_COLOURS.path) },
        { label: "Burning", mark: lineMark(FLAIL_RUN_COLOURS.hot) },
        { label: "Wreck", mark: dotMark(FLAIL_RUN_COLOURS.wreck) },
        ...(run.bigs ? [{ label: "Big swing", mark: ringMark(FLAIL_RUN_COLOURS.big) }] : []),
        ...(lost ? [{ label: "Shield lost", mark: ringMark(FLAIL_RUN_COLOURS.hurt) }] : []),
      ]}
    />
  );
}

function FlailReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = flailDealOf(puzzle);
  const run = useMemo(() => (data ? flailRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.flailRev) : null), [data?.seed, data?.level, data?.flailRev, myAnswer]);
  if (!run) return null;
  return <SpaceReveal name="flail" line={flailLine(run)} picture={<FlailRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />} parts={run.parts} />;
}

/* ============================== The round's end ============================== */

export function flailBoxLine({ extra }: StoredRun): string | null {
  const killed = extra["killed"];
  if (typeof killed !== "number") return null;
  if (extra["cleared"] === true) return `All ${killed} wrecked, boss and all`;
  return `${killed} wrecked of ${extra["total"]}`;
}
export const flailRoundEnd = arcadeRoundEnd<FlailState>({
  outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "shields" : "clock" }),
  finishMs: FLAIL_FINISH_MS,
  marquee: true,
  line: flailBoxLine,
  Box: FlailBox,
});

export const flailPuzzleParts = {
  timeLimitMs: FLAIL_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Swing the spiked ball and wreck all six waves.",
    how: [
      { action: "Drag anywhere", detail: "to fly. The ball swings behind you on its chain: circle to build speed, turn hard to whip it." },
      { action: "A fast ball", detail: "wrecks what it hits. Armour only breaks when the ball burns." },
      { action: "Swing back", detail: "before the ring round the ball runs out. Too long one way and it goes cold: it only shoves until you swing it the other way." },
      { action: "Big swings", detail: "every four ships wrecked in one swing count. They hang back from a fast ball, so go and get them." },
      { action: "Keep clear", detail: "of the ships, of mines, and of your own burning ball. Each hit costs a shield." },
    ],
    score: "Wrecks 130, five big swings 30, shields 20 (one to spare), speed 20. Total 200.",
  } satisfies PuzzleInstructions,
  roundEnd: flailRoundEnd,
  IntroExample: FlailIntroExample,
  Stage: FlailStage,
  Reveal: FlailReveal,
  RunPicture: FlailRunPicture,
};

export { FlailStage, FlailReveal, FlailIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const flailPuzzle: PuzzleDefinition = {
  key: "flail",
  category: "arcade",
  ...flailPuzzleParts,
  name: gameDisplayName("flail"),
  generate: () => ({ type: "flail", seed: 1, flailRev: FLAIL_REV_DEALT }) satisfies FlailPuzzleData,
};
