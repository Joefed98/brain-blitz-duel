/**
 * One Bolt's stage, reveal and intro still (boltRev 1, Action, 27 Dec 2026, and 2, 30 Dec 2026; docs/arcade-standard/onebolt.md), built to the
 * mockup Joe picked (draft PR 1005).
 *
 * The control: one thumb, anywhere. Touch launches the bolt; a drag points it (a stick that floats to where the thumb
 * landed, so it never covers the bolt); lifting strikes, dead straight and half as fast again. After a bounce the stick
 * starts again under the thumb, so the bolt keeps the line it came off with until the thumb moves. A new bolt wants a new
 * touch. Keys: the arrows steer, letting go strikes.
 *
 * boltRev 2 (30 Dec 2026): the finger draws on the hall itself. Every touch and move is a place (world px); the bolt runs along the
 * line and waits at the fingertip, and lifting lets it finish the line and strike on. A finger put down early, while the last
 * hall is still blowing, launches the next bolt as it lands. Keys lay the line ahead of the bolt.
 */
import { useMemo, useRef } from "react";

import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { RunEndPicture } from "@/components/puzzles/RunEndPicture";
import { iatan2 } from "@/lib/arcade/trig";
import { OB_CHECKPOINT_INTERVAL, OB_H, OB_INPUT, OB_LIFT, OB_W, BOLT_REV_DEALT, BOLT_REV_DRAW, oneboltCheckpoint, oneboltInit, oneboltStep, type ObState } from "@/lib/arcade/onebolt";
import { drawOnebolt, ONEBOLT_BG, ONEBOLT_LOSS_MS, ONEBOLT_WIN_MS, oneboltArtGame, oneboltEndHoldMs, oneboltScene, oneboltSceneKey } from "@/lib/arcade/onebolt.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeOneboltRun, oneboltDealOf, replayOneboltRun, type OneboltResult } from "@/lib/duel/onebolt";
import { ONEBOLT_TIME_MS, type OneboltPuzzleData } from "@/lib/duel/types";
import { oneboltSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import { OneboltBox } from "./boxes/oneboltBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** World px the thumb moves before it points; how far it can lead the stick. */
const STICK_FROM = 9;
const STICK_LEASH = 44;
/** The headings a thumb can ask for: 256 in a turn (the sim's 1024ths, in fours). */
const heading = (dx: number, dy: number): number => ((iatan2(Math.round(dy * 256), Math.round(dx * 256)) + 128) >> 8 << 2) & 1023;

/* ============================ The intro still ============================ */

let still: ObState | null = null;
/** The intro still: a fixed hall, the bolt swinging through its first robots (flown for the picture only). */
function introState(): ObState {
  if (still) return still;
  let s = oneboltInit(11, "normal", BOLT_REV_DEALT);
  for (let t = 1; t <= 230 && s.wired.length < 3 && !s.blast && !s.wait; t++) {
    const bots = s.halls[s.hall]!.bots;
    let to = -1;
    let least = Infinity;
    bots.forEach((b, i) => {
      const d = Math.hypot(b.x - s.x / 256, b.y - s.y / 256);
      if (!s.wired.includes(i) && d < least) {
        least = d;
        to = i;
      }
    });
    const b = bots[to]!;
    s = oneboltStep(s, t % 3 ? null : { t, k: OB_INPUT, a: b.x, b: b.y, c: 0, d: 0 });
  }
  still = s;
  return s;
}

function IntroExample() {
  return (
    <ActionStill
      game="onebolt"
      width={OB_W}
      height={OB_H}
      shownW={190}
      caption="Draw a line through the robots and the bolt runs along it. Let go to strike straight on. Wire up every robot and the hall blows."
      draw={(ctx, size) => drawOnebolt(ctx, introState(), size)}
    />
  );
}

/* ============================== The stage ============================== */

const KEY_X: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1, A: -1, D: 1 };
const KEY_Y: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, w: -1, s: 1, W: -1, S: 1 };

function OneboltStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = oneboltDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = data?.boltRev ?? BOLT_REV_DEALT;
  const draws = rev >= BOLT_REV_DRAW;
  const game = useMemo(() => oneboltArtGame(level, rev), [level, rev]);
  const stick = useRef<{ from: { x: number; y: number }; at: { x: number; y: number } } | null>(null);
  /** What the sim was at last tick, to see a bounce or a new bolt. */
  const seen = useRef({ bounces: 0, bolt: "0:0" });
  /** A touch must be told from the one before it, or the recorder keeps only the first. */
  const touches = useRef(0);
  const keys = useRef(new Set<string>());
  /** boltRev 2: the bolt can take a line (not while a hall blows or a bolt is spent). */
  const ready = useRef(true);

  const down = (): PointerPayload => ({ k: OB_INPUT, a: (touches.current = (touches.current + 1) & 1023), b: 2, c: 0 });
  const up = (): PointerPayload => ({ k: OB_INPUT, a: (touches.current = (touches.current + 1) & 1023), b: 0, c: 0 });

  /** boltRev 2: a place on the hall, for the line. */
  const mark = (k: number, x: number, y: number): PointerPayload => ({ k, a: Math.max(0, Math.min(OB_W, Math.round(x))), b: Math.max(0, Math.min(OB_H, Math.round(y))), c: 0 });
  const drawing = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") stick.current = { from: { x, y }, at: { x, y } };
    const s = stick.current;
    if (!s) return null;
    s.at = { x, y };
    if (kind === "up") stick.current = null;
    // Down while a hall blows or a bolt is spent: kept, and laid the moment the next one is ready (watchLine).
    if (!ready.current) return null;
    return mark(kind === "up" ? OB_LIFT : OB_INPUT, x, y);
  };
  const watchLine = (s: ObState): PointerPayload | null => {
    const was = ready.current;
    const now = !s.blast && !s.wait && !s.ended;
    ready.current = now;
    // A finished hall or a spent bolt lets go of the finger that was drawing; one put down since then waits.
    if (was && !now) {
      stick.current = null;
      keys.current.clear();
    }
    if (now && !was && stick.current) return mark(OB_INPUT, stick.current.at.x, stick.current.at.y);
    if (now && keys.current.size && s.tick % 3 === 0) {
      const [kx, ky] = lean();
      if (kx || ky) return mark(OB_INPUT, s.x / 256 + kx * 44, s.y / 256 + ky * 44);
    }
    return null;
  };
  const lean = (): [number, number] => {
    let x = 0;
    let y = 0;
    for (const k of keys.current) {
      x += KEY_X[k] ?? 0;
      y += KEY_Y[k] ?? 0;
    }
    return [Math.sign(x), Math.sign(y)];
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      stick.current = { from: { x, y }, at: { x, y } };
      return down();
    }
    const s = stick.current;
    if (kind === "up") {
      stick.current = null;
      return s ? up() : null;
    }
    if (!s) return null;
    s.at = { x, y };
    const dx = x - s.from.x;
    const dy = y - s.from.y;
    const d = Math.hypot(dx, dy);
    if (d < STICK_FROM) return null;
    if (d > STICK_LEASH) s.from = { x: x - (dx * STICK_LEASH) / d, y: y - (dy * STICK_LEASH) / d };
    return { k: OB_INPUT, a: heading(dx, dy), b: 1, c: 0 };
  };

  /** Every tick: a bounce starts the stick again where the thumb is; a new bolt lets go of it. */
  const watch = (s: ObState): PointerPayload | null => {
    const was = seen.current;
    const bolt = `${s.hall}:${s.tries}`;
    if (bolt !== was.bolt) {
      stick.current = null;
      keys.current.clear();
    } else if (s.bounces !== was.bounces && stick.current) stick.current.from = { ...stick.current.at };
    seen.current = { bounces: s.bounces, bolt };
    return null;
  };

  return (
    <ArcadeCanvasStage
      fingers="next"
      followsAll
      diagKey="onebolt"
      sounds={oneboltSounds}
      label={`${gameDisplayName("onebolt")}: draw a line through the robots, let go to strike straight on; wire up every robot with one bolt`}
      background={ONEBOLT_BG}
      fitWorld
      renderAtCanvasSize
      wholeSlot
      scene={oneboltScene}
      sceneKey={oneboltSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={OB_W}
      worldH={OB_H}
      game={game}
      checkpoint={oneboltCheckpoint}
      interval={OB_CHECKPOINT_INTERVAL}
      encodeRun={encodeOneboltRun}
      inputKind={OB_INPUT}
      pointer={draws ? drawing : pointer}
      cancelPointer={() => {
        stick.current = null;
      }}
      tickInput={draws ? watchLine : watch}
      keys={(kind, key, send, state) => {
        if (!(key in KEY_X) && !(key in KEY_Y) && key !== " ") return false;
        if (kind === "down") {
          if (keys.current.has(key)) return true;
          keys.current.add(key);
        } else if (!keys.current.delete(key)) return true;
        if (draws) {
          if (!keys.current.size && ready.current && state.go) {
            const a = ((state.aim ?? state.a) * Math.PI) / 32768;
            send(mark(OB_LIFT, state.x / 256 + Math.cos(a) * 30, state.y / 256 + Math.sin(a) * 30));
          }
          return true;
        }
        let x = 0;
        let y = 0;
        for (const k of keys.current) {
          x += KEY_X[k] ?? 0;
          y += KEY_Y[k] ?? 0;
        }
        send(!keys.current.size ? up() : x || y ? { k: OB_INPUT, a: heading(Math.sign(x), Math.sign(y)), b: 1, c: 0 } : down());
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      endHoldMs={oneboltEndHoldMs}
    />
  );
}

/* ============================== The reveal ============================== */

export function oneboltLine(r: Pick<OneboltResult, "cleared" | "robots" | "total" | "halls" | "hallCount">): string {
  return `${r.cleared ? "Every hall blown" : "Out of charge"} · ${r.robots} of ${r.total} robots · ${r.halls} of ${r.hallCount} halls`;
}

function useRun(puzzle: PuzzleRevealProps["puzzle"], answer: string | null | undefined): OneboltResult | null {
  const data = oneboltDealOf(puzzle);
  return useMemo(() => (data ? replayOneboltRun(data.seed, answer ?? "", data.level ?? null, undefined, data.boltRev) : null), [data?.seed, data?.level, data?.boltRev, answer]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The hall the run ended in, as it was left. */
export function OneboltRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const run = useRun(puzzle, myAnswer);
  const draw = useMemo(() => {
    const s = run?.state;
    if (!s) return null;
    // A cleared round shows its last hall wired, not an empty one.
    const last = s.halls.length - 1;
    const shown: ObState = s.ended === 1 ? { ...s, ended: 0, hall: last, wired: s.halls[last]!.bots.map((_, i) => i), wiredAt: s.halls[last]!.bots.map(() => s.ht), blast: 1, ev: [], tail: [] } : { ...s, ev: [] };
    return (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawOnebolt(ctx, shown, size);
  }, [run]);
  if (!run || !draw) return null;
  return <RunEndPicture game="onebolt" width={OB_W} height={OB_H} shownW={210} draw={draw} label={`The last hall: ${run.robots} of ${run.total} robots wired up in the round`} />;
}

function OneboltReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const run = useRun(puzzle, myAnswer);
  if (!run) return null;
  return (
    <div data-onebolt-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center text-sm font-semibold text-foreground">{oneboltLine(run)}</p>
      <OneboltRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      {run.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center text-sm text-muted-foreground">{`${part.label}: ${part.points} of ${part.max} (${part.detail})`}</p>
      ))}
    </div>
  );
}

/** The box's line, from the stored counts only. */
export function oneboltBoxLine({ extra }: StoredRun): string | null {
  const robots = extra["robots"];
  const halls = extra["halls"];
  if (typeof robots !== "number" || typeof halls !== "number") return null;
  return `${robots} robot${robots === 1 ? "" : "s"}, ${halls} blast${halls === 1 ? "" : "s"}`;
}

/** One Bolt's registry entry: the deal is the server's (`generateOnebolt`, src/lib/duel/onebolt.server.ts). */
export const oneboltPuzzle: PuzzleDefinition = {
  key: "onebolt",
  category: "arcade",
  name: gameDisplayName("onebolt"),
  timeLimitMs: ONEBOLT_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your last hall",
  roundEnd: arcadeRoundEnd<ObState>({
    // The stated objective: every hall blown.
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "bolts" : "clock" }),
    finishMs: { win: ONEBOLT_WIN_MS, loss: ONEBOLT_LOSS_MS },
    Box: OneboltBox,
    line: oneboltBoxLine,
    boxParts: ["Robots", "First bolt", "Speed"],
  }),
  IntroExample,
  Stage: OneboltStage,
  Reveal: OneboltReveal,
  RunPicture: OneboltRunPicture,
  generate: () => ({ type: "onebolt", seed: 1, boltRev: BOLT_REV_DEALT }) satisfies OneboltPuzzleData,
};

export { OneboltStage, OneboltReveal, IntroExample as OneboltIntroExample };
