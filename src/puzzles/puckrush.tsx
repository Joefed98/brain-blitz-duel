import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  PR3_TRIAL, prBodyOf, PR_CHECKPOINT_INTERVAL, PR_INPUT_SHOT, PR_INPUT_STICK, PR_U, PR_VMAX, PR_VMIN, prCanShoot, prCheckpoint, prLevelOf, puckRevOf, PUCKRUSH_REV_DEALT, PUCKRUSH_REV_STICK, type PrState,
} from "@/lib/arcade/puckrush";
import {
  PR_BG, prNewView, prSetLiveView, prShotFromDrag, prStill, prTouchStarts, puckRushArtGame, drawPuckRush, type PrView,
} from "@/lib/arcade/puckrush.renderer";
import { prStickTarget } from "@/lib/arcade/puckrushView";
import { prArenaScene } from "@/lib/arcade/puckrushScene.renderer";
import { encodePuckRushRun, replayPuckRushRun } from "@/lib/duel/puckrush";
import { PUCKRUSH_TIME_MS, type PuckRushPuzzleData } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote } from "@/lib/levels/levelNotes";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { puckRushSounds } from "@/lib/fx/gameSounds";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";

import { plOutcome, plResultLine, plSignedLook, plWon, PL_FINISH_MS, PUCKRUSH_LOOK_ART } from "@/lib/arcade/puckrushLook.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { PuckRushBox } from "@/components/puzzles/boxes/PuckRushBox";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The world the pointer maps into (the stage fills its slot; the renderer draws at the canvas's own size). */
export const PR_WORLD_W = 390;
export const PR_WORLD_H = 730;
/** The finger's sideways speed for the spin is read over its last this many ms. */
const FLICK_MS = 80;

const LOOK_ART = { game: "puckrush", names: PUCKRUSH_LOOK_ART } as const;

/** The intro still: a serve on its spot and the stick behind it, ready to strike. */
function IntroExample() {
  const view = useMemo<PrView>(() => prNewView(), []);
  return (
    <CardStill
      width={PR_WORLD_W}
      height={PR_WORLD_H}
      art={LOOK_ART}
      draw={(ctx, size) => drawPuckRush(ctx, prStill(1, "normal", 40, PUCKRUSH_REV_DEALT), size, view)}
      caption="Slide the stick with your thumb and strike the puck: hit it off centre to angle it, faster to shoot harder."
    />
  );
}

/** The footer's hint for the moment (the signed mockup's four): before the first shot, while aiming, the win, the loss. */
type Hint = "start" | "aim" | "won" | "lost";
const HINT_TEXT: Record<Hint, string> = {
  start: "Drag down anywhere, let go to shoot",
  aim: "Flick sideways as you let go: spin",
  won: "Target reached: run over",
  lost: "Time up",
};

/** The footer: the hint with its target mark, and the gold SPIN chip while the aimed shot carries spin. */
function HintRow({ hint, spin }: { hint: Hint; spin: boolean }) {
  const over = hint === "won" || hint === "lost";
  return (
    <div data-puckrush-hint={hint} data-game-controls="hint" className="flex h-[52px] shrink-0 items-center justify-center gap-2.5 px-4 text-center">
      {over ? null : (
        <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2" style={{ borderColor: "var(--jz-gold-ink)" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--jz-gold-ink)" }} />
        </span>
      )}
      <span className={`text-sm font-semibold ${over ? "text-foreground" : "text-muted-foreground"}`}>{HINT_TEXT[hint]}</span>
      {hint === "aim" && spin ? (
        <span data-puckrush-spin="" className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-extrabold" style={{ borderColor: "var(--jz-gold-ink)", color: "var(--jz-gold-ink)" }}>
          SPIN
        </span>
      ) : null}
    </div>
  );
}

interface Gesture {
  x0: number;
  y0: number;
  trail: { x: number; at: number }[];
}

/** The stage: the stick (puckRev 3 and later), or the pull-back shot of a round dealt before it. */
function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "puckrush" ? puckRevOf(props.puzzle.puckRev) : PUCKRUSH_REV_DEALT;
  return rev >= PUCKRUSH_REV_STICK ? <StickStage {...props} /> : <PullStage {...props} />;
}

/** Keys: how fast the arrows move the stick (table units a tick); Space drives it up the table at its top speed. */
const KEY_SPEED = Math.round(0.045 * PR_U);

/** puckRev 3: the stick goes where the thumb is, on the tick; the sim works out the strikes. */
function StickStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: PuckRushPuzzleData | null = puzzle.type === "puckrush" ? puzzle : null;
  const level = prLevelOf(data?.level);
  const view = useMemo(() => prNewView(), []);
  const game = useMemo(() => {
    const art = puckRushArtGame(view, level, data?.puckRev);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, s: PrState, size: { width: number; height: number }) => drawingLive(() => art.draw(ctx, s, size)) };
  }, [view, level, data?.puckRev]);
  const rev = puckRevOf(data?.puckRev);
  const body = prBodyOf({ rev });
  const signed = plSignedLook({ rev });
  useEffect(() => {
    if (signed) preloadSportsSprites(LOOK_ART.game, LOOK_ART.names);
  }, [signed]);
  useEffect(() => {
    prSetLiveView(view);
    return () => prSetLiveView(null);
  }, [view]);
  // A mouse holds the stick by its middle; a thumb sits behind it, so it never covers it (puckrushView prStickTarget).
  const mouse = useRef(false);
  useEffect(() => {
    const see = (e: PointerEvent) => {
      mouse.current = e.pointerType === "mouse";
    };
    window.addEventListener("pointerdown", see, true);
    window.addEventListener("pointermove", see, true);
    return () => {
      window.removeEventListener("pointerdown", see, true);
      window.removeEventListener("pointermove", see, true);
    };
  }, []);
  const last = useRef({ a: 0, b: 0 });
  const lifted = useRef(false);
  const held = useRef(new Set<string>());
  /** The stick's input: where the thumb asks for it, and whether it is touching. */
  const at = (c: 0 | 1): PointerPayload => ({ k: PR_INPUT_STICK, ...last.current, c });
  const target = (wx: number, wy: number): PointerPayload | null => {
    const t = prStickTarget(view.size.width, view.size.height, (wx * view.size.width) / PR_WORLD_W, (wy * view.size.height) / PR_WORLD_H, mouse.current, rev);
    if (t) last.current = t;
    return at(1);
  };
  const letGo = () => at(0);
  /** Every tick: a cancelled touch lets go; held keys walk the stick from where it is. */
  const tickInput = (s: PrState): PointerPayload | null => {
    if (lifted.current) {
      lifted.current = false;
      return letGo();
    }
    const k = held.current;
    if (!k.size) return null;
    const x = (k.has("ArrowRight") ? 1 : 0) - (k.has("ArrowLeft") ? 1 : 0);
    const y = (k.has("ArrowUp") ? 1 : 0) - (k.has("ArrowDown") ? 1 : 0);
    const up = k.has(" ") ? PR3_TRIAL.stickMax : y * KEY_SPEED;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    last.current = { a: clamp((s.mx ?? 0) + x * KEY_SPEED, -body.stickX, body.stickX), b: clamp((s.my ?? 0) + up, body.stickLow, body.stickHigh) };
    return at(1);
  };
  return (
    <ArcadeCanvasStage
      diagKey="puckrush"
      label={`${gameDisplayName("puckrush")}: slide the stick with your thumb and strike the puck past the keeper`}
      background={PR_BG}
      fitWorld
      fillSlot
      scene={prArenaScene}
      renderAtCanvasSize
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={PR_WORLD_W}
      worldH={PR_WORLD_H}
      endHoldMs={(s) => (plWon(s) ? PL_FINISH_MS.win : PL_FINISH_MS.loss)}
      game={game}
      view3d="puckrush"
      sounds={puckRushSounds}
      checkpoint={prCheckpoint}
      interval={PR_CHECKPOINT_INTERVAL}
      encodeRun={encodePuckRushRun}
      tickInput={tickInput}
      pointer={(kind, x, y) => {
        const t = target(x, y);
        return t && kind === "up" ? { ...t, c: 0 } : t;
      }}
      hover={target}
      cancelPointer={() => {
        lifted.current = true;
      }}
      keys={(kind, k) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(k)) return false;
        if (kind === "down") held.current.add(k);
        else if (held.current.delete(k) && !held.current.size) lifted.current = true;
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** puckRev 1 and 2: pull back below the puck and let go; a sideways flick spins it. */
function PullStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: PuckRushPuzzleData | null = puzzle.type === "puckrush" ? puzzle : null;
  const level = prLevelOf(data?.level);
  const view = useMemo(() => prNewView(), []);
  const live = useRef<PrState | null>(null);
  // The art game, noting the state it draws so a touch knows where the puck is (display only).
  const game = useMemo(() => {
    const art = puckRushArtGame(view, level, data?.puckRev);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, s: PrState, size: { width: number; height: number }) => {
      live.current = s;
      // The live stage's frame: the finish plaque draws here, never in a reveal or a replay (finishPlaque.renderer.ts).
      drawingLive(() => art.draw(ctx, s, size));
    } };
  }, [view, level, data?.puckRev]);
  const g = useRef<Gesture | null>(null);
  /** Set below: the draw tells the footer the moment (setState only when it changes). */
  const hintNow = useRef<((s: PrState) => void) | null>(null);
  // The footer's hint, changed only when the moment changes (a few renders a run, never a frame's).
  const [hint, setHintState] = useState<Hint>("start");
  const [spin, setSpinState] = useState(false);
  const hintRef = useRef<Hint>("start");
  const spinRef = useRef(false);
  const setHint = useCallback((h: Hint) => {
    if (hintRef.current !== h) setHintState((hintRef.current = h));
  }, []);
  const setSpin = useCallback((on: boolean) => {
    if (spinRef.current !== on) setSpinState((spinRef.current = on));
  }, []);
  useEffect(() => {
    hintNow.current = (s: PrState) => setHint(hintFor(s));
  });
  // The sound observer sees every frame's state in 2D and 3D alike: it also tells the footer the moment.
  const sounds = useMemo(
    () => () => {
      const inner = puckRushSounds();
      return {
        frame: (s: PrState, running: boolean) => {
          hintNow.current?.(s);
          inner.frame(s, running);
        },
        stop: () => inner.stop(),
      };
    },
    [],
  );
  const hintFor = (s: PrState): Hint => (s.ended === 1 ? "won" : s.ended === 2 ? "lost" : s.shots > 0 || view.drag ? "aim" : "start");
  const key = useRef<{ angle: number; power: number; spin: number; from: number | null }>({ angle: 0, power: 0.6, spin: 0, from: null });

  useEffect(() => {
    prSetLiveView(view);
    return () => prSetLiveView(null);
  }, [view]);

  /** World px (the stage's 390 × 730 mapping) to the canvas's own px, where the camera draws. */
  const toScreen = (x: number, y: number) => ({ x: (x * view.size.width) / PR_WORLD_W, y: (y * view.size.height) / PR_WORLD_H });

  const flickNow = (s: Gesture, now: number): number => {
    const first = s.trail.find((p) => now - p.at <= FLICK_MS) ?? s.trail[s.trail.length - 1]!;
    const last = s.trail[s.trail.length - 1]!;
    return (last.x - first.x) / Math.max(16, last.at - first.at);
  };

  const pointer = (kind: "down" | "move" | "up", wx: number, wy: number): PointerPayload | null => {
    const now = performance.now();
    const p = toScreen(wx, wy);
    const state = live.current;
    if (kind === "down") {
      g.current = null;
      view.drag = null;
      view.aim = null;
      if (!state || !prCanShoot(state) || !prTouchStarts(view.size, state, p.x, p.y)) return null;
      g.current = { x0: p.x, y0: p.y, trail: [{ x: p.x, at: now }] };
      view.drag = { x0: p.x, y0: p.y, x: p.x, y: p.y };
      return null;
    }
    const s = g.current;
    if (!s) return null;
    s.trail.push({ x: p.x, at: now });
    while (s.trail.length > 2 && now - s.trail[0]!.at > FLICK_MS * 2) s.trail.shift();
    const shot = prShotFromDrag(view.size, s.x0, s.y0, p.x, p.y, kind === "up" ? flickNow(s, now) : 0);
    view.drag = { x0: s.x0, y0: s.y0, x: p.x, y: p.y };
    view.aim = shot;
    if (state) setHint(hintFor(state));
    setSpin(!!shot && shot.c !== 0);
    if (kind === "move") return null;
    g.current = null;
    view.drag = null;
    view.aim = null;
    if (!shot || !state || !prCanShoot(state)) return null;
    return { a: shot.a, b: shot.b, c: shot.c };
  };

  return (
    <ArcadeCanvasStage
      diagKey="puckrush"
      label={`${gameDisplayName("puckrush")}: pull back below the puck and let go to shoot`}
      background={PR_BG}
      fitWorld
      fillSlot
      scene={prArenaScene}
      renderAtCanvasSize
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={PR_WORLD_W}
      worldH={PR_WORLD_H}
      endHoldMs={() => finishPlaqueHoldMs("puckrush")}
      game={game}
      view3d="puckrush"
      sounds={sounds}
      checkpoint={prCheckpoint}
      interval={PR_CHECKPOINT_INTERVAL}
      encodeRun={encodePuckRushRun}
      discrete
      inputKind={PR_INPUT_SHOT}
      pointer={pointer}
      discreteTick={(s) => {
        live.current = s;
        return null;
      }}
      keys={(kind, k, send, state) => {
        // Desktop: Left / Right aim, Up / Down spin (three steps each way), hold Space to charge and let go to shoot.
        const used = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(k);
        if (!used) return false;
        const ks = key.current;
        if (k === " ") {
          if (kind === "down" && ks.from === null && prCanShoot(state)) ks.from = performance.now();
          if (kind === "up" && ks.from !== null) {
            const power = Math.min(1, (performance.now() - ks.from) / 1000);
            ks.from = null;
            const speed = (PR_VMIN + power * (PR_VMAX - PR_VMIN)) / PR_U;
            const a = Math.round(Math.sin(ks.angle) * speed * PR_U);
            const b = Math.round(Math.cos(ks.angle) * speed * PR_U);
            if (prCanShoot(state)) send({ a, b, c: ks.spin });
          }
          return true;
        }
        if (kind !== "down") return true;
        if (k === "ArrowLeft" || k === "ArrowRight") ks.angle = Math.max(-1, Math.min(1, ks.angle + (k === "ArrowLeft" ? -0.05 : 0.05)));
        else ks.spin = Math.max(-3, Math.min(3, ks.spin + (k === "ArrowUp" ? 1 : -1)));
        view.aim = { a: Math.round(Math.sin(ks.angle) * 0.08 * PR_U), b: Math.round(Math.cos(ks.angle) * 0.08 * PR_U), c: ks.spin };
        setHint(hintFor(state));
        setSpin(ks.spin !== 0);
        view.drag = null;
        return true;
      }}
      footer={() => <HintRow hint={hint} spin={spin} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function puckRushLine(r: { goals: number; target: number; beats: number; shots?: number }, rev?: number): string {
  if ((rev ?? 1) >= 2) return `${r.goals} of ${r.target} goals · ${r.shots ?? 0} shots`;
  return `${r.goals} of ${r.target} goals · ${r.beats} past the read`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "puckrush") return null;
  const result = replayPuckRushRun(puzzle.seed, myAnswer ?? "", puzzle.puckRev, puzzle.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{puckRushLine(result, puzzle.puckRev)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`${result.shots} shots, ${result.saves} saved`}</p>
    </div>
  );
}

/** One run of serves and one keeper for everyone in a room; every run is replayed on the server for scoring. */
export const puckRushPuzzle: PuzzleDefinition = {
  key: "puckrush",
  name: gameDisplayName("puckrush"),
  category: "arcade",
  timeLimitMs: PUCKRUSH_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "puckrush", seed: 1, puckRev: PUCKRUSH_REV_DEALT }) satisfies PuckRushPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  // A level other than Normal says what it changes on the intro (levelNotes.ts; the "?" help shows the same line).
  introLine: (puzzle) => levelNote("puckrush", puzzleLevel(puzzle)),
  // The goal quota is the win; only the clock ends a run without it, so a loss shows what last set the player back.
  roundEnd: arcadeRoundEnd<PrState>({
    outcome: (s) => (plSignedLook(s) ? plOutcome(s) : null),
    finishMs: PL_FINISH_MS,
    Box: PuckRushBox,
    line: (run) => plResultLine(run.extra),
  }),
};

