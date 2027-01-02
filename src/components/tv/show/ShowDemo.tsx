/** The game's own demo in the title's frame (signed: the "title" sheet), as the phones play it then. `still`: what stands there until its first frame, and in its place where there is none. */
import { useState, type ReactNode } from "react";
import { hasIntroDemo, IntroDemo, introDemoAspect, useArcadeIntroDemo } from "@/components/duel/IntroDemo";
import { PuzzleIntroDemo, usePuzzleDemo } from "@/components/duel/PuzzleDemo";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

/** A game fills the frame's width, seen from a little below its middle. A puzzle's board has to be seen whole, and clear of the Captain. */
const LOW = 0.6;
const BOARD = { middle: 372, width: 640 } as const;

export default function ShowDemo({ type, width, height, still }: { type: PuzzleType; width: number; height: number; still: ReactNode }) {
  const quiet = useReducedMotion();
  const savedArcade = useArcadeIntroDemo(type);
  const savedPuzzle = usePuzzleDemo(type);
  const [ready, setReady] = useState(false);
  const [framed, setFramed] = useState<number | null>(null);
  const engine = hasIntroDemo(type);
  const arcade = !quiet && engine && savedArcade !== "pending" ? savedArcade : null;
  const puzzle = !quiet && !engine ? savedPuzzle : null;
  const aspect = (arcade ? introDemoAspect(type, arcade) : puzzle ? (framed ?? puzzle.log.w / puzzle.log.h) : null) || null;
  const w = !aspect ? 0 : arcade ? width : Math.min(BOARD.width, (height - 40) * aspect);
  const h = aspect ? w / aspect : 0;
  const top = arcade && h > height ? Math.min(0, Math.max(height - h, height / 2 - h * LOW)) : (height - h) / 2;
  const on = ready && w > 0;
  return (
    <div style={{ position: "relative", width, height }} data-tv-demo={on ? type : undefined}>
      <div style={on && arcade ? { visibility: "hidden" } : on ? { opacity: 0.18 } : undefined}>{still}</div>
      {w > 0 ? (
        <div className="tv-intro-demo" style={{ position: "absolute", left: arcade ? 0 : BOARD.middle - w / 2, top, width: w, height: h, visibility: on ? "visible" : "hidden" }}>
          {arcade ? <IntroDemo type={type} demo={arcade} onReady={() => setReady(true)} /> : puzzle ? <PuzzleIntroDemo demo={puzzle} onReady={() => setReady(true)} onAspect={setFramed} /> : null}
        </div>
      ) : null}
    </div>
  );
}
