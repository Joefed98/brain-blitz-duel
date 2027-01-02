/**
 * Swallow the Sun's stage, reveal and intro example (swallowRev 1 and 2, Retro, Dec 2026; docs/arcade-standard/swallow.md).
 *
 * The control: a floating stick. Where the thumb goes down is its middle; dragging away steers that way, the full speed at
 * 34 px of the 390 px view (46 on rev 1), and the hole swings out across the screen the way the thumb pushes. Past that the middle follows the thumb, so a turn back bites at once. Letting go coasts to a
 * stop. The stage sends the lean (kind 7, whole px each way) only when it changes. On a computer the arrow keys or WASD lean it.
 */
import { useEffect, useMemo, useRef } from "react";

import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent, type CanvasSize } from "@/lib/arcade/engine";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { CAUSE_FADED, CAUSE_SUN, CAUSE_TORN, DUST, SUN, SWALLOW_CHECKPOINT_INTERVAL, SWALLOW_H, SWALLOW_FEEL, SWALLOW_REV2, SWALLOW_SKIMS, SWALLOW_W, swallowAt, swallowCheckpoint, swallowClampStick, swallowRevOf, type SwallowState } from "@/lib/arcade/swallow";
import { drawSwallowRunPicture, setSwallowStick, SWALLOW_BG, SWALLOW_FINISH_MS, SWALLOW_RUN_COLOURS, swallowArtGame, swallowFit, swallowPlayGame, swallowScene, swallowSceneKey } from "@/lib/arcade/swallow.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { encodeSwallowRun, swallowDealOf, swallowRunSummary, SWALLOW_TIME_MS, type SwallowResult } from "@/lib/duel/swallow";
import type { SwallowPuzzleData } from "@/lib/duel/types";
import { swallowSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import { SwallowBox } from "./spaceBox";
import { dotMark, lineMark, ringMark, SpaceReveal, SpaceRunPicture, SpaceStill } from "./spaceParts";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};

/** The still: eating the small worlds, then round the first bigger one it can reach, caught peeling it. */
function introInput(s: SwallowState): ArcadeInputEvent {
  let best = Infinity;
  let to = { x: 0, y: 0 };
  s.plan.bodies.forEach((b, i) => {
    const m = s.size[i]!;
    if (!m || b.kind === SUN) return;
    const at = swallowAt(s, i);
    const [dx, dy] = [at.x - s.x, at.y - s.y];
    const d = Math.max(1, Math.hypot(dx, dy));
    const r = Math.sqrt(m);
    const small = r <= s.r * (b.kind === DUST ? 1 : 0.9);
    const skim = s.tick > 420 && b.kind !== DUST && r > s.r && r < s.r * 1.8;
    if ((!small && !skim) || d * (skim ? 0.4 : 1) >= best) return;
    best = d * (skim ? 0.4 : 1);
    const off = skim ? d - r - s.r - s.r * 0.22 : d;
    const round = skim ? s.r * Math.max(0, 1.2 - Math.abs(off) / s.r) : 0;
    to = { x: (dx * off - dy * round) / d, y: (dy * off + dx * round) / d };
  });
  const lean = swallowClampStick(Math.trunc(to.x / 256) * 9, Math.trunc(to.y / 256) * 9, SWALLOW_FEEL[2].stick);
  return { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: lean.x, b: lean.y, c: 0, d: 0 };
}
function SwallowIntroExample() {
  const game = useMemo(() => swallowArtGame(), []);
  return <SpaceStill name="swallow-intro" game={game} seed={37} ticks={1424} input={introInput} width={SWALLOW_W} height={SWALLOW_H} caption="Drag to steer. Eat what is smaller, fly round what is bigger, then swallow the sun." />;
}

function SwallowStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = swallowDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = swallowRevOf(data?.swallowRev);
  const stick = SWALLOW_FEEL[rev].stick;
  /** The play area as last drawn (CSS px): the thumb's place in the view is worked out through the same fit. */
  const area = useRef<CanvasSize>({ width: SWALLOW_W, height: SWALLOW_H });
  const game = useMemo(() => {
    const g = swallowPlayGame(level, rev);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: SwallowState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        g.draw(ctx, s, size);
      },
    };
  }, [level, rev]);
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(new Set<string>());
  useEffect(() => () => setSwallowStick(null), []);
  const send = (x: number, y: number): PointerPayload => {
    const lean = swallowClampStick(Math.round(x), Math.round(y), stick);
    return { k: ARCADE_INPUT_DRAG, a: lean.x, b: lean.y, c: 0 };
  };

  const pointer = (kind: "down" | "move" | "up", px: number, py: number): PointerPayload | null => {
    const { width, height } = area.current;
    const { w, h } = swallowFit(width, height);
    const x = (px / SWALLOW_W) * w;
    const y = (py / SWALLOW_H) * h;
    if (kind === "down") {
      anchor.current = { x, y };
      setSwallowStick(anchor.current);
      return send(0, 0);
    }
    const a = anchor.current;
    if (!a) return null;
    if (kind === "up") {
      anchor.current = null;
      setSwallowStick(null);
      return send(0, 0);
    }
    const dx = x - a.x;
    const dy = y - a.y;
    const d = Math.hypot(dx, dy);
    if (d > stick) {
      a.x = x - (dx * stick) / d;
      a.y = y - (dy * stick) / d;
      setSwallowStick(a);
    }
    return send(dx, dy);
  };
  const lean = (): PointerPayload => {
    let dx = 0;
    let dy = 0;
    for (const key of held.current) {
      dx += KEYS[key]![0];
      dy += KEYS[key]![1];
    }
    return send(Math.sign(dx) * 100, Math.sign(dy) * 100);
  };

  return (
    <ArcadeCanvasStage
      diagKey="swallow"
      sounds={swallowSounds}
      label={`${gameDisplayName("swallow")}: drag anywhere to steer the black hole; eat what is smaller, skim what is bigger`}
      background={SWALLOW_BG}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={swallowScene}
      sceneKey={swallowSceneKey}
      overlay={<ActionEdge />}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SWALLOW_W}
      worldH={SWALLOW_H}
      game={game}
      checkpoint={swallowCheckpoint}
      interval={SWALLOW_CHECKPOINT_INTERVAL}
      encodeRun={encodeSwallowRun}
      pointer={pointer}
      keys={(kind, raw, push, _state, event) => {
        const key = raw.length === 1 ? raw.toLowerCase() : raw;
        if (!KEYS[key]) return false;
        if (kind === "down") {
          if (event.repeat) return true;
          held.current.add(key);
        } else held.current.delete(key);
        push(lean());
        return true;
      }}
      endHoldMs={(s) => (reducedMotion() ? 900 : SWALLOW_FINISH_MS[s.ended === 1 ? "win" : "loss"])}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ================================ Reveal ================================ */

const HOW: Readonly<Record<number, string>> = { [CAUSE_SUN]: "Burned on the sun", [CAUSE_TORN]: "Torn apart by a bigger world", [CAUSE_FADED]: "Faded away" };
/** The reveal's headline for a replayed run. */
export function swallowLine(r: Pick<SwallowResult, "sun" | "eaten" | "worlds" | "cause">): string {
  if (r.sun) return `You ate the sun, and ${r.eaten} of ${r.worlds} worlds`;
  return `${HOW[r.cause] ?? "Out of time"}, ${r.eaten} of ${r.worlds} worlds eaten`;
}

export function SwallowRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = swallowDealOf(puzzle);
  const run = useMemo(() => (data ? swallowRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.swallowRev) : null), [data?.seed, data?.level, data?.swallowRev, myAnswer]);
  const paint = useMemo(() => (c: CanvasRenderingContext2D, size: { width: number; height: number }) => void (run && drawSwallowRunPicture(c, run, size)), [run]);
  if (!run) return null;
  return (
    <SpaceRunPicture
      name="swallow"
      paint={paint}
      ratio={1.2}
      label={`Your run: ${run.sun ? "the sun eaten" : "the sun not eaten"}, ${run.eaten} of ${run.worlds} worlds, ${run.skims} skimmed, ${run.bumps} ${run.bumps === 1 ? "tear" : "tears"}`}
      stats={[
        { value: `${run.eaten}/${run.worlds}`, label: "Worlds", mark: SWALLOW_RUN_COLOURS.path },
        { value: `${Math.min(run.skims, SWALLOW_SKIMS)}/${SWALLOW_SKIMS}`, label: "Skims", mark: SWALLOW_RUN_COLOURS.skim },
        { value: String(run.bumps), label: run.bumps === 1 ? "Tear" : "Tears", mark: SWALLOW_RUN_COLOURS.torn },
      ]}
      keys={[
        { label: "Your path", mark: lineMark(SWALLOW_RUN_COLOURS.path) },
        ...(run.skims ? [{ label: "Skimmed", mark: ringMark(SWALLOW_RUN_COLOURS.skim) }] : []),
        ...(run.eaten < run.worlds ? [{ label: "Left (dim)", mark: dotMark(SWALLOW_RUN_COLOURS.missed) }] : []),
        ...(run.bumps ? [{ label: "Tear", mark: dotMark(SWALLOW_RUN_COLOURS.torn) }] : []),
      ]}
    />
  );
}

function SwallowReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = swallowDealOf(puzzle);
  const run = useMemo(() => (data ? swallowRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.swallowRev) : null), [data?.seed, data?.level, data?.swallowRev, myAnswer]);
  if (!run) return null;
  return <SpaceReveal name="swallow" line={swallowLine(run)} picture={<SwallowRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />} parts={run.parts} />;
}

/* ============================== The round's end ============================== */

export function swallowBoxLine({ extra }: StoredRun): string | null {
  if (extra["sun"] === true) return "You ate the sun";
  if (extra["sun"] !== false) return null;
  return HOW[Number(extra["cause"])] ?? "Out of time";
}
export const swallowRoundEnd = arcadeRoundEnd<SwallowState>({
  outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? (s.cause === CAUSE_SUN ? "burned" : s.cause === CAUSE_TORN ? "torn" : "faded") : "clock" }),
  finishMs: SWALLOW_FINISH_MS,
  marquee: true,
  line: swallowBoxLine,
  Box: SwallowBox,
});

export const swallowPuzzleParts = {
  timeLimitMs: SWALLOW_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Eat your way up until you can swallow the sun.",
    how: [
      { action: "Drag anywhere", detail: "to steer. A short push is full speed, and the hole swings the way your thumb goes." },
      { action: "Eat", detail: "any world smaller than you, and you grow. A bigger one tears a piece off you." },
      { action: "Skim", detail: "a bigger world: fly round it, close, and its bright rim peels away fast until you can eat it. Hang still or go back over dark rim and it barely gives." },
      { action: "You fade", detail: "all the time, so keep eating. You can leave three worlds behind. The sun comes last." },
    ],
    score: "Worlds 80 (34 of the 37), six skims 40, the sun 50, speed 30. Total 200.",
  } satisfies PuzzleInstructions,
  roundEnd: swallowRoundEnd,
  IntroExample: SwallowIntroExample,
  Stage: SwallowStage,
  Reveal: SwallowReveal,
  RunPicture: SwallowRunPicture,
};

export { SwallowStage, SwallowReveal, SwallowIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const swallowPuzzle: PuzzleDefinition = {
  key: "swallow",
  category: "arcade",
  ...swallowPuzzleParts,
  name: gameDisplayName("swallow"),
  generate: () => ({ type: "swallow", seed: 1, swallowRev: SWALLOW_REV2 }) satisfies SwallowPuzzleData,
};
