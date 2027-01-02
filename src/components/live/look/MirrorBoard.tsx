import { memo, useEffect, useRef, useState, type ComponentType } from "react";

import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";
import { ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";
import { BOARD_FILL, GoalLine, useBoardTray } from "@/components/duel/GameFrame";
import { ArrowModeOverride } from "@/components/puzzles/GridDrag";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { usePuzzleSurfaces } from "@/components/puzzles/usePuzzleSurfaces";
import { GameKeysOff } from "@/lib/desktop";
import { serverNow } from "@/lib/duel/clock";
import { useGameDef } from "@/lib/duel/gameLoader";
import type { PuzzleData } from "@/lib/duel/types";
import { hasThumbRow } from "@/lib/gameFrame/thumbRow";
import { hushForDemo } from "@/lib/sound";
import type { PuzzleStageProps } from "@/puzzles/types";
import "./watch.css";

const nothing = () => undefined;
/** The board never asks the server anything for a watcher: what it told the player is part of the board already. */
const never = () => new Promise<never>(nothing);

/**
 * Another player's puzzle on this phone (src/lib/live/look): the game's own board under a key of its own, kept up to theirs by the
 * look feed. It takes no touch, makes no sound and sends nothing. `rev` goes up as the board changes. `play` is the player's side of scripts/watching-board-check.ts alone: the same tree,
 * taking touches.
 */
export const MirrorBoard = memo(function MirrorBoard({ puzzle, boardKey, startMs, rev, name, play }: { puzzle: PuzzleData; boardKey: string; startMs: number; rev: number; name: string; play?: Pick<PuzzleStageProps, "checkWord" | "checkMoves"> }) {
  const definition = useGameDef(puzzle.type);
  const Stage = definition?.Stage as ComponentType<PuzzleStageProps> | undefined;
  const screen = useRef<HTMLDivElement | null>(null);
  const region = useRef<HTMLDivElement | null>(null);
  const tray = useRef<HTMLDivElement | null>(null);
  const [thumbs, setThumbs] = useState<HTMLElement | null>(null);
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    hushForDemo(true);
    return () => hushForDemo(false);
  }, []);
  useBoardTray(region, tray, !!Stage);
  usePuzzleSurfaces(screen, puzzle.type, !!Stage);
  const thumbRow = hasThumbRow(puzzle.type);
  return (
    <div ref={screen} className="game-screen wm-board"
      data-category={definition?.theme?.accent}
      data-puzzle-surface={puzzle.type}
      data-puzzle-screen=""
      data-puzzle-play=""
      data-board-fill={BOARD_FILL.has(puzzle.type) ? "" : undefined}
      {...(name ? { role: "img", "aria-label": `${name}’s board` } : {})}>
      <div aria-hidden="true" className="screen-background">
        <div className="screen-drift" />
      </div>
      <div inert={!play} data-shell-column="game" data-game-column="" className="wm-board-in">
        <div data-round-layout data-frame="puzzle" className="wm-board-in">
          <GoalLine type={puzzle.type}>
            <div ref={region} data-game-region className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              <div ref={tray} data-game-tray aria-hidden="true" className="game-tray" />
              <PuzzleFrameHost on type={puzzle.type}>
                <div data-game-stage className="game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col">
                  <GameColumnLayout.Provider value>
                    <ArrowModeOverride.Provider value={false}>
                      <GameKeysOff.Provider value>
                        <ThumbRowContext.Provider value={thumbRow ? thumbs : null}>
                          {Stage ? (
                            <Stage key={boardKey} stateKey={boardKey} puzzle={puzzle} phaseStartedAt={startMs} now={now + rev / 1_000} locked={false} onSubmit={nothing} checkWord={play?.checkWord ?? never} checkMoves={play?.checkMoves ?? never} />
                          ) : null}
                        </ThumbRowContext.Provider>
                      </GameKeysOff.Provider>
                    </ArrowModeOverride.Provider>
                  </GameColumnLayout.Provider>
                  {thumbRow ? <ThumbRowHost setNode={setThumbs} /> : null}
                </div>
              </PuzzleFrameHost>
            </div>
          </GoalLine>
        </div>
      </div>
    </div>
  );
});
