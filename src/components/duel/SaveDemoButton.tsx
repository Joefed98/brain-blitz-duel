import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { saveIntroDemoFn, savePuzzleDemoFn } from "@/lib/duel/practice.functions";
import type { PuzzleDemoLog } from "@/lib/duel/puzzleDemo";
import type { PuzzleData } from "@/lib/duel/types";

import { hasIntroDemo } from "./IntroDemo";
import { puzzlePresentation, REVISED_PUZZLE_DEMOS } from "@/components/puzzles/wordInput";

// The key helpers live in demoKey.tsx (speed fix F1: the Games list reads them without this file's reveal renderers).
export { DevKeyStatus, useDemoKey, type DemoKeyStatus } from "./demoKey";

/** Dev-only (?dev=1&key=… practice): saves this run as the game's intro demo. */
export function SaveDemoButton({
  demoKey,
  puzzle,
  sealed,
  answer,
  recording = null,
}: {
  demoKey: string | null;
  puzzle: PuzzleData;
  sealed: string;
  answer: string | null | undefined;
  /** Puzzle games: the touches recorded on the fixed intro example. */
  recording?: PuzzleDemoLog | null;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const save = useServerFn(saveIntroDemoFn);
  const savePuzzle = useServerFn(savePuzzleDemoFn);
  const queryClient = useQueryClient();
  const engine = hasIntroDemo(puzzle.type);
  if (!demoKey) return null;
  if (engine ? !answer : !recording?.actions.length) return null;
  return (
    <button
      type="button"
      disabled={state === "saving" || state === "saved"}
      onClick={async () => {
        setState("saving");
        try {
          if (engine) await save({ data: { puzzle, sealed, answer: answer ?? "", dev: true, key: demoKey } });
          else await savePuzzle({ data: { puzzle, sealed, log: REVISED_PUZZLE_DEMOS.has(puzzle.type) ? { ...recording, presentation: puzzlePresentation(puzzle.type) } : recording, dev: true, key: demoKey } });
          await queryClient.invalidateQueries({ queryKey: ["intro-demo", puzzle.type] });
          setState("saved");
        } catch (error) {
          console.error("[intro demo] save failed", error);
          setState("failed");
        }
      }}
      style={{ zIndex: 100, top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)" }}
      className="press fixed right-3 rounded-full border border-border bg-card px-3 py-1 font-mono jz-text-caption uppercase tracking-widest text-foreground"
    >
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓" : state === "failed" ? "Save failed" : "Save as intro demo"}
    </button>
  );
}
