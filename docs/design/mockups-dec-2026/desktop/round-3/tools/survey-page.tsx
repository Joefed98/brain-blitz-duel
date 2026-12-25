/** Browser page for survey.ts: any game's own Stage, from the game loader, with the app's CSS (mockup tool, not a check). */
import { createRoot } from "react-dom/client";
import "../../../../../../src/styles.css";
import { loadGameDef } from "../../../../../../src/lib/duel/gameLoader";
import { Scene } from "three";

const w = window as unknown as {
  __sceneOnly?: boolean;
  __play: {
    type: string;
    puzzle: never;
    arcade: boolean;
    words: string[];
    seed?: Record<string, unknown> | null;
  };
};
if (w.__sceneOnly)
  (Scene.prototype as unknown as { onBeforeRender: () => void }).onBeforeRender = function (
    this: Scene,
  ) {
    this.children.forEach((c, i) => {
      if (i > 0) c.visible = false;
    });
  };
const { type, puzzle, arcade, words, seed } = w.__play;
void loadGameDef(type as never).then(async ({ Stage }) => {
  if (seed) (await import("../../../../../../scripts/shots/seed")).seedStageState(["mock"], seed);
  const started = Date.now();
  createRoot(document.getElementById("root")!).render(
    <div
      style={{ height: "100dvh", display: "flex", flexDirection: "column", position: "relative" }}
      data-arcade-play={arcade ? "" : undefined}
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
            puzzle={puzzle}
            stateKey="mock"
            phaseStartedAt={started}
            now={started}
            locked={false}
            onSubmit={() => undefined}
            checkWord={async (word: string) => ({
              valid: words.includes(word.toLowerCase()),
              points: word.length,
              word,
            })}
          />
        </div>
      </div>
    </div>,
  );
});
