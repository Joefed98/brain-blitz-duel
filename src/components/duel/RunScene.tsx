/**
 * The play itself on an arcade answer reveal (30 Dec 2026; display only): the game as the run left it, as large as the
 * stage holds, with nothing cropped. The picture is the play screen's own, kept as the run ended (playPicture.ts), so a 3D game
 * shows its 3D view; a phone without one (a reload into the reveal) replays the stored run and draws its last tick with the
 * game's renderer. The box holds its space from the first paint, so nothing moves when the picture arrives. Never a grade.
 */
import { useLayoutEffect, useRef, useState } from "react";

import { canvasRatio } from "@/lib/battery";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import { playPicture } from "@/lib/roundEnd/playPicture";

interface Scene {
  w: number;
  h: number;
  /** Where the picture came from: the play screen, or the stored run replayed. */
  from: "play" | "replay";
  draw: (ctx: CanvasRenderingContext2D) => void;
}

/** The stored run's last tick, drawn by the game's own renderer. */
async function replayedScene(puzzle: PuzzleData, answer: string): Promise<Scene | null> {
  const [{ makePlaybackDrawer }, { makeStepper, replayToEnd }] = await Promise.all([import("@/lib/replay/playback.renderer"), import("@/lib/replay/steppers")]);
  const drawer = makePlaybackDrawer(puzzle);
  const stepper = makeStepper(puzzle, answer);
  if (!drawer || !stepper || stepper.needsDict) return null;
  const { state } = replayToEnd(stepper);
  return { w: drawer.worldW, h: drawer.worldH, from: "replay", draw: (ctx) => drawer.draw(ctx, state, true) };
}

export function RunScene({ puzzle, answer }: { puzzle: PuzzleData; answer: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [scene, setScene] = useState<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const seed = (puzzle as { seed?: unknown }).seed;

  useLayoutEffect(() => {
    setFailed(false);
    const kept = playPicture(puzzle.type, seed);
    if (kept) {
      setScene({ w: kept.width, h: kept.height, from: "play", draw: (ctx) => ctx.drawImage(kept.canvas, 0, 0, kept.width, kept.height) });
      return;
    }
    setScene(null);
    if (!answer) return;
    let live = true;
    // Start the module fetch now. The saved play picture above needs neither imports nor replay.
    void replayedScene(puzzle, answer).then(
      (next) => {
        if (!live) return;
        if (next) setScene(next);
        else setFailed(true);
      },
      () => live && setFailed(true),
    );
    return () => { live = false; };
  }, [puzzle, answer, seed]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const k = scene && size.w > 0 && size.h > 0 ? Math.min(size.w / scene.w, size.h / scene.h) : 0;
  const w = scene ? Math.floor(scene.w * k) : 0;
  const h = scene ? Math.floor(scene.h * k) : 0;

  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !scene || w < 2 || h < 2) return;
    if (!ctx) return setFailed(true);
    const ratio = canvasRatio();
    node.width = Math.round(w * ratio);
    node.height = Math.round(h * ratio);
    ctx.setTransform(node.width / scene.w, 0, 0, node.height / scene.h, 0, 0);
    ctx.imageSmoothingQuality = "high";
    try {
      scene.draw(ctx);
    } catch {
      setFailed(true);
    }
  }, [scene, w, h]);

  return (
    <div ref={box} data-run-scene={!failed && scene ? puzzle.type : "pending"} data-run-scene-from={scene?.from} className="run-scene">
      {failed || !scene ? (
        <div role="status" className="flex h-full items-center justify-center text-muted-foreground">
          {failed || !answer ? "No run picture available" : `Drawing your ${gameDisplayName(puzzle.type)} run…`}
        </div>
      ) : null}
      <canvas ref={canvas} role="img" aria-label={`${gameDisplayName(puzzle.type)}: your run as it ended`} className="run-scene-picture" style={{ width: w, height: h }} />
    </div>
  );
}
