/** Browser page for boards.ts: one game's own Stage with the app's CSS and nothing else (mockup tool, not a check). */
import { createRoot } from "react-dom/client";
import "../../../../../src/styles.css";
import type { PuzzleDefinition } from "../../../../../src/puzzles/types";
import { readLiveHud } from "../../../../../src/lib/rated/liveHud";

import { Scene } from "three";

/** `__sceneOnly`: draws a 3D game's surroundings without its course, ball or club (what may continue past the board). */
if ((window as unknown as { __sceneOnly?: boolean }).__sceneOnly)
  (Scene.prototype as unknown as { onBeforeRender: () => void }).onBeforeRender = function (
    this: Scene,
  ) {
    this.children.forEach((c, i) => {
      if (i > 0) c.visible = false;
    });
  };
const H = (window as unknown as { __play: { type: string; puzzle: never; words: string[] } })
  .__play;
(window as unknown as { __hud: () => unknown }).__hud = readLiveHud;
const GAMES: Record<string, () => Promise<PuzzleDefinition>> = {
  wordsmith: async () => (await import("../../../../../src/puzzles/wordsmith")).wordsmithPuzzle,
  tubes: async () => (await import("../../../../../src/puzzles/sortTubes")).sortTubesPuzzle,
  snake: async () => (await import("../../../../../src/puzzles/snake")).snakePuzzle,
  ricochet: async () => (await import("../../../../../src/puzzles/ricochet")).ricochetPuzzle,
  minigolf: async () => (await import("../../../../../src/puzzles/minigolf")).minigolfPuzzle,
  pool: async () => (await import("../../../../../src/puzzles/pool")).poolPuzzle,
};
void GAMES[H.type]!().then(({ Stage }) => {
  const started = Date.now();
  createRoot(document.getElementById("root")!).render(
    <div
      style={{ height: "100dvh", display: "flex", flexDirection: "column", position: "relative" }}
      data-arcade-play={/wordsmith|tubes/.test(H.type) ? undefined : ""}
    >
      <div
        data-game-region=""
        data-game-column=""
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div
          data-game-stage=""
          className="game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col"
        >
          <Stage
            puzzle={H.puzzle}
            stateKey="mock"
            phaseStartedAt={started}
            now={started}
            locked={false}
            onSubmit={() => undefined}
            checkWord={async (word) => ({
              valid: H.words.includes(word.toLowerCase()),
              points: word.length,
              word,
            })}
          />
        </div>
      </div>
    </div>,
  );
});
