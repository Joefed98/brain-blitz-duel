import { useState } from "react";

import { hasIntroDemo, IntroDemo, introDemoAspect, useArcadeIntroDemo } from "@/components/duel/IntroDemo";
import { PuzzleIntroDemo, usePuzzleDemo } from "@/components/duel/PuzzleDemo";
import { useReducedMotion } from "@/lib/motion";
import type { PuzzleType } from "@/lib/duel/types";

import { TvIntroStill } from "./TvIntroStill";

/** The demo's largest size in the picture's box, stage px (tv.css .tv-intro-still). */
const DEMO = { width: 716, height: 760 } as const;

/**
 * The intro's picture on the TV (24 Dec 2026): what the phones show at that moment, large. The game's saved demo, drawn
 * with the game as it is today, where it has one (the still, a small example, kept some games' older look); until its
 * first frame is on, with no demo, or with reduced motion, the still, scaled up to fill the box. Nothing here takes input.
 */
export default function TvIntroPicture({ type }: { type: PuzzleType }) {
  const reducedMotion = useReducedMotion();
  const savedArcade = useArcadeIntroDemo(type);
  const savedPuzzle = usePuzzleDemo(type);
  const [ready, setReady] = useState(false);
  const [framed, setFramed] = useState<number | null>(null);
  const engine = hasIntroDemo(type);
  const arcade = !reducedMotion && engine && savedArcade !== "pending" ? savedArcade : null;
  const puzzle = !reducedMotion && !engine ? savedPuzzle : null;
  const aspect = arcade ? introDemoAspect(type, arcade) : puzzle ? (framed ?? puzzle.log.w / puzzle.log.h) : null;
  const width = aspect && aspect > 0 ? Math.min(DEMO.width, DEMO.height * aspect) : 0;
  const playing = width > 0 && ready;
  return (
    <div className="tv-intro-picture" data-tv-picture={playing ? "demo" : "still"}>
      <TvIntroStill type={type} hidden={playing} />
      {width > 0 ? (
        <div className="tv-intro-demo" style={{ width, height: width / aspect!, visibility: playing ? "visible" : "hidden" }}>
          {arcade ? (
            <IntroDemo type={type} demo={arcade} onReady={() => setReady(true)} />
          ) : puzzle ? (
            <PuzzleIntroDemo demo={puzzle} onReady={() => setReady(true)} onAspect={setFramed} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
