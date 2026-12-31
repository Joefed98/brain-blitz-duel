import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { DEMO_LENGTH_TICKS, demoTouches, runAtTick as runFrame } from "@/lib/arcade/introDemo";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { preloadGameData } from "@/lib/duel/gamePreload";
import { getIntroDemoFn } from "@/lib/duel/introDemo.functions";
import { INTRO_DEMO_TYPES } from "@/lib/duel/introDemoTypes";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { canvasRatio } from "@/lib/battery";

const RING_TICKS = 18; // 300 ms at 60 ticks a second
// Display-only switch for the white touch rings in demo playback.
const DEMO_SHOW_TOUCHES = false;

type DemoArt = typeof import("./introDemoArt");

let art: DemoArt | null = null;
let artLoading: Promise<DemoArt> | null = null;

/**
 * Every game's art for its demo, loaded once there is a demo to play (Dec 2026): the intro used to wait for all of it
 * before it could show, on a quick start too, which never plays one. A failed load is tried again by the next demo.
 */
function loadDemoArt(): Promise<DemoArt> {
  artLoading ??= import("./introDemoArt").then(
    (m) => (art = m),
    (error: unknown) => {
      artLoading = null;
      throw error;
    },
  );
  return artLoading;
}

/**
 * True when this type has an engine renderer, so its intro shows a demo. Ball Tracker is a Logic puzzle from btRev 11
 * (comebacks build 2, 18 Dec 2026): its intro shows its own example, never an arcade run's demo.
 */
export function hasIntroDemo(type: PuzzleType): boolean {
  return INTRO_DEMO_TYPES.has(type) && type !== "balltrack";
}

/** A recorded demo the intro can play: its stored puzzle and run. */
export interface ArcadeIntroDemo {
  puzzle: PuzzleData;
  run: string;
}

/**
 * The saved engine demo for this type: "pending" while it loads, null when there is none to play
 * (never recorded, unreachable, or stopped by revision in getIntroDemoFn until it is re-recorded).
 */
export function useArcadeIntroDemo(type: PuzzleType, enabled = true): ArcadeIntroDemo | "pending" | null {
  const fetchDemo = useServerFn(getIntroDemoFn);
  const { data: demo, isPending } = useQuery({
    enabled,
    queryKey: ["intro-demo", type],
    queryFn: () => fetchDemo({ data: { type } }),
    staleTime: 5 * 60_000,
  });
  const saved = useMemo<ArcadeIntroDemo | null>(() => (demo?.puzzle?.type === type && demo.input_log?.run ? { puzzle: demo.puzzle, run: demo.input_log.run } : null), [demo, type]);
  // The demo is still pending until the art that draws it is here: the game's still holds the box, as while it loads.
  const [ready, setReady] = useState(art !== null);
  const wanted = enabled && saved !== null && hasIntroDemo(type);
  useEffect(() => {
    if (!wanted || ready) return;
    let live = true;
    loadDemoArt().then(
      () => live && setReady(true),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [wanted, ready]);
  if (saved) return !wanted || ready ? saved : "pending";
  return isPending ? "pending" : null;
}

/** The demo's world shape (width / height), so the intro can reserve its box before it draws. */
export function introDemoAspect(type: PuzzleType, demo: ArcadeIntroDemo): number | null {
  const renderer = art?.ARCADE_REVEAL_RENDERERS[type];
  if (!art || !renderer) return null;
  const h = art.revealWorldH(renderer, demo.puzzle);
  return h > 0 ? renderer.worldW / h : null;
}

/**
 * Looping intro demo: the saved run replayed from its seed on the sim clock,
 * ticks 1–480, drawn with the game's own renderer. Visual only, silent.
 * Inside the intro's fixed box (IntroStage): the game's still shows until this
 * has drawn its first frame (onReady), never a blank canvas with a DEMO tag.
 */
export function IntroDemo({ type, demo, onReady }: { type: PuzzleType; demo: ArcadeIntroDemo; onReady?: () => void }) {
  const renderer = art?.ARCADE_REVEAL_RENDERERS[type];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const worldH = art && renderer ? art.revealWorldH(renderer, demo.puzzle) : 0;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!renderer || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = canvasRatio();
    const scale = canvas.clientWidth / renderer.worldW;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    const touches = demoTouches(demo.run, renderer.worldW, worldH);

    const drawTick = (tick: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.save();
      try {
        renderer.drawFinal(ctx, demo.puzzle, runFrame(demo.run, tick), "demo");
      } catch (error) {
        console.error("[intro demo] draw failed", error);
      }
      ctx.restore();
      if (!DEMO_SHOW_TOUCHES) return;
      for (const touch of touches) {
        const age = tick - touch.t;
        if (age < 0 || age >= RING_TICKS) continue;
        const fade = 1 - age / RING_TICKS;
        ctx.strokeStyle = `rgba(255,255,255,${0.9 * fade})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const x = touch.x ?? renderer.worldW / 2;
        const y = touch.y ?? worldH - 40;
        ctx.arc(x, y, 14 + age, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    // No demo frame is drawn until the game's world art has loaded (or failed),
    // so a frame never shows code art that the art is about to replace.
    let cancelled = false;
    let frame = 0;
    // Letterfall's demo replays words, so it also waits for its dictionary.
    void Promise.all([art?.preloadGameArt(type), preloadGameData(type)]).then(() => {
      if (cancelled) return;
      let lastTick = -1;
      const started = performance.now();
      const loop = (now: number) => {
        const tick = (Math.floor(((now - started) * TICKS_PER_SECOND) / 1000) % DEMO_LENGTH_TICKS) + 1;
        // Two sim ticks per drawn frame keeps the replay-to-tick cost low.
        if (tick !== lastTick && (tick - lastTick >= 2 || tick < lastTick)) {
          const first = lastTick < 0;
          lastTick = tick;
          drawTick(tick);
          if (first) readyRef.current?.();
        }
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [renderer, demo, type, worldH]);

  if (!art || !renderer) return null;
  return (
    <div
      className="intro-demo relative overflow-hidden rounded-lg border border-border bg-background"
      style={{ aspectRatio: `${renderer.worldW} / ${worldH}` }}
    >
      <canvas role="img" ref={canvasRef} className="block h-full w-full" aria-label={`${gameDisplayName(type)} demo`} />
      <span style={art.strategyDemoBadge(demo.puzzle)} className="absolute right-1.5 top-1 font-mono text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Demo
      </span>
    </div>
  );
}
