/**
 * Flail's stage, reveal and intro example (flailRev 1, Retro, Dec 2026; flailRev 2, 30 Dec 2026; flailRev 3, 1 Jan 2027;
 * docs/arcade-standard/flail.md).
 *
 * The control: a relative drag. Wherever the finger goes down, the ship's target moves by the finger's movement × 1.35 from
 * where the target was, so the thumb never covers the ship; the stage sends the target (kind 7, whole world px) only on
 * ticks where it changes, and the sim flies the ship to it. On a computer the arrow keys or WASD move the target.
 *
 * From flailRev 3 the thumb itself is a rule: lifting it throws the ball and the next touch calls it home, so the payload's
 * third number says whether it is down, and every lift and touch goes to the sim in order, one a tick. A touch the phone takes
 * away is not a lift: the ball stays on its chain. On a computer the mouse button is the thumb, or Space throws and calls.
 */
import { useMemo, useRef } from "react";

import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent, type CanvasSize } from "@/lib/arcade/engine";
import { FLAIL_CHECKPOINT_INTERVAL, FLAIL_H, FLAIL_REV_DEALT, FLAIL_START, FLAIL_SWINGS, FLAIL_W, flailClampTarget, HURT_BALL, HURT_BOSS, HURT_CHARGER, HURT_MINE } from "@/lib/arcade/flail";
import { flailAnyCheckpoint, isFlailThrow, type FlailAnyState } from "@/lib/arcade/flailGame";
import { FLAIL_CUTS, FLAIL_REV_THROW, FLAIL_THROW_LEVELS, FLAIL_THROW_MIN, FLAIL_THROW_START, flailAim } from "@/lib/arcade/flailThrow";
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

/** The still: round and round to full speed, then let go through a formation, caught as it goes in. */
function introInput(s: FlailAnyState): ArcadeInputEvent {
  const a = s.tick * 0.14;
  const t = s.tick + 1;
  const ready = isFlailThrow(s) && s.mode === 0 && s.tick > 90 && s.speed >= FLAIL_THROW_LEVELS[s.plan.level].full && flailAim(s).worth >= 4;
  if (isFlailThrow(s) && (ready || s.mode !== 0)) return { t, k: ARCADE_INPUT_DRAG, a: s.tx, b: s.ty, c: 0, d: 0 };
  return { t, k: ARCADE_INPUT_DRAG, a: Math.round(195 + Math.cos(a) * 36), b: Math.round(500 + Math.sin(a) * 36), c: 1, d: 0 };
}
function FlailIntroExample() {
  const game = useMemo(() => flailArtGame(null, FLAIL_REV_DEALT), []);
  return <SpaceStill name="flail-intro" game={game} seed={27} ticks={320} input={introInput} width={FLAIL_W} height={FLAIL_H} caption="Circle to swing, let go to throw, touch to call it home through them." />;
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
      draw: (ctx: CanvasRenderingContext2D, s: FlailAnyState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        g.draw(ctx, s, size);
      },
    };
  }, [level, data?.flailRev]);
  const latest = useRef<FlailAnyState | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ fx: number; fy: number; bx: number; by: number } | null>(null);
  const held = useRef(new Set<string>());
  const throws = data?.flailRev === FLAIL_REV_THROW;
  /** flailRev 3: the thumb as the sim has it, and its lifts and touches still to send, one a tick. */
  const thumb = useRef<{ down: 0 | 1; next: (0 | 1)[] }>({ down: 0, next: [] });
  const current = () => target.current ?? (latest.current ? { x: latest.current.tx, y: latest.current.ty } : { ...(throws ? FLAIL_THROW_START : FLAIL_START) });
  const send = (t: { x: number; y: number }): PointerPayload => ({ k: ARCADE_INPUT_DRAG, a: t.x, b: t.y, c: throws ? thumb.current.down : 0 });
  /** The thumb touches or lifts. A throw stops the ship where it is, so the next touch starts from there. */
  const press = (down: 0 | 1) => {
    const q = thumb.current;
    if ((q.next.at(-1) ?? q.down) === down) return;
    q.next.push(down);
    const s = latest.current;
    if (!down || !s || !isFlailThrow(s)) return;
    const thrown = q.next.length > 1 && s.mode === 0 && s.speed >= FLAIL_THROW_MIN;
    target.current = thrown ? flailClampTarget(s.sx >> 8, s.sy >> 8) : { x: s.tx, y: s.ty };
  };

  const pointer = (kind: "down" | "move" | "up", px: number, py: number): PointerPayload | null => {
    // The stage hands over the touch as a share of the whole play area; the arena sits in it at one even scale.
    const { width, height } = area.current;
    const { k } = flailFit(width, height);
    const x = ((px / FLAIL_W) * width) / k;
    const y = ((py / FLAIL_H) * height) / k;
    if (kind === "down") {
      if (throws) press(1);
      const base = current();
      if (throws) target.current = base;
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
    if (kind === "up") {
      drag.current = null;
      if (throws) press(0);
    }
    return send(t);
  };
  const tickInput = (state: FlailAnyState): PointerPayload | null => {
    latest.current = state;
    if (throws) {
      const next = thumb.current.next.shift();
      if (next !== undefined) thumb.current.down = next;
    }
    /** The thumb's own place this tick; the sim is told only when it changes. */
    const as = () => (throws && target.current ? send(target.current) : null);
    // A lifted thumb flies nothing: the ship waits where the throw left it.
    if (!held.current.size || (throws && !thumb.current.down)) return as();
    const base = current();
    let dx = 0;
    let dy = 0;
    for (const key of held.current) {
      dx += KEYS[key]![0];
      dy += KEYS[key]![1];
    }
    if (!dx && !dy) return as();
    const step = dx && dy ? KEY_STEP * 0.71 : KEY_STEP;
    const t = flailClampTarget(Math.round(base.x + Math.sign(dx) * step), Math.round(base.y + Math.sign(dy) * step));
    target.current = t;
    return send(t);
  };

  return (
    <ArcadeCanvasStage
      diagKey="flail"
      sounds={flailSounds}
      label={throws ? `${gameDisplayName("flail")}: hold and circle to swing the spiked ball, let go to throw it, touch to call it home through the ships` : `${gameDisplayName("flail")}: drag anywhere to fly; swing the spiked ball on its chain into the ships`}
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
      checkpoint={flailAnyCheckpoint}
      interval={FLAIL_CHECKPOINT_INTERVAL}
      encodeRun={encodeFlailRun}
      pointer={pointer}
      tickInput={tickInput}
      // The phone took the touch away (a call, a system swipe): the ball stays on its chain, and the next touch carries on.
      {...(throws ? { cancelPointer: () => void (drag.current = null) } : {})}
      keys={(kind, raw, _send, _state, event) => {
        const key = raw.length === 1 ? raw.toLowerCase() : raw;
        if (throws && key === " ") {
          if (kind === "down" && !event.repeat) press((thumb.current.next.at(-1) ?? thumb.current.down) ? 0 : 1);
          return true;
        }
        if (!KEYS[key]) return false;
        // The first key takes the chain in hand, as the first touch does.
        if (kind === "down" && throws && !latest.current?.acted) press(1);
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
  const throws = data?.flailRev === FLAIL_REV_THROW;
  return (
    <SpaceRunPicture
      name="flail"
      paint={paint}
      ratio={FLAIL_H / FLAIL_W}
      label={
        throws
          ? `Your run: ${run.killed} of ${run.total} wrecked in ${run.throws} throws, ${run.bigs} big cuts, the best throw took ${run.bestSwing}, ${run.shields} of ${run.maxShields} shields left`
          : `Your run: ${run.killed} of ${run.total} wrecked, ${run.bigs} big swings, the best swing took ${run.bestSwing}, ${run.shields} of ${run.maxShields} shields left`
      }
      stats={[
        { value: `${run.killed}/${run.total}`, label: "Wrecked", mark: FLAIL_RUN_COLOURS.wreck },
        throws
          ? { value: `${Math.min(run.bigs, FLAIL_CUTS)}/${FLAIL_CUTS}`, label: "Big cuts", mark: FLAIL_RUN_COLOURS.big }
          : { value: `${Math.min(run.bigs, FLAIL_SWINGS)}/${FLAIL_SWINGS}`, label: "Big swings", mark: FLAIL_RUN_COLOURS.big },
        throws ? { value: String(run.throws), label: `Throws · best ${run.bestSwing}`, mark: FLAIL_RUN_COLOURS.hot } : { value: String(run.bestSwing), label: "Best swing", mark: FLAIL_RUN_COLOURS.hot },
        { value: `${run.shields}/${run.maxShields}`, label: "Shields left", mark: FLAIL_RUN_COLOURS.hurt },
      ]}
      keys={[
        ...(throws
          ? [
              { label: "Out", mark: lineMark(FLAIL_RUN_COLOURS.hot) },
              { label: "Home", mark: lineMark(FLAIL_RUN_COLOURS.home) },
            ]
          : [
              { label: "The ball", mark: lineMark(FLAIL_RUN_COLOURS.path) },
              { label: "Burning", mark: lineMark(FLAIL_RUN_COLOURS.hot) },
            ]),
        { label: "Wreck", mark: dotMark(FLAIL_RUN_COLOURS.wreck) },
        ...(run.bigs ? [{ label: throws ? "Big cut" : "Big swing", mark: ringMark(FLAIL_RUN_COLOURS.big) }] : []),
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
export const flailRoundEnd = arcadeRoundEnd<FlailAnyState>({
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
    goal: "Throw the spiked ball through all six waves and call it home.",
    how: [
      { action: "Hold and circle", detail: "to swing the ball. Your ship goes where your thumb goes, and the ring round the ball closes as it speeds up." },
      { action: "Let go", detail: "to throw it along the dotted line. At full speed it goes through everything, armour too. A slow one stops at the first ship." },
      { action: "Touch", detail: "to call it home through whatever is in its way. Keep flying: it bends to you. Until it is back you have nothing to hit with." },
      { action: "Big cuts", detail: "wreck five or more, out and home together." },
      { action: "Few throws", detail: "score best. A ship hit on the chain counts as a throw, and stops the swing." },
    ],
    score: "Wrecks 30, ten big cuts 40, few throws 50, speed 60, shields 20 (one to spare). Total 200.",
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
