/**
 * A game's Stage, Reveal and intro example, drawn from its own chunk (speed fix 1, Nov 2026; gameLoader.ts).
 * Rooms, practice, the Daily and challenges preload the game before these mount, so they normally draw on
 * the first frame; if the chunk is still on its way, the Stage keeps its space empty and the Reveal shows progress and
 * the example draws nothing until it lands, then the game's own component mounts once. The Stage also asks for the
 * game's own sounds (lib/sound.ts loadGameSounds).
 */
import { LoadingLine } from "@/design/components";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { Level } from "@/lib/levels/levels";
import { useEffect } from "react";

import type { PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "@/puzzles/types";
import { loadGameSounds } from "@/lib/sound";
import { useGameDef } from "@/lib/duel/gameLoader";
import type { RemovedPuzzleType } from "@/lib/duel/removedGames";
import type { PuzzleType } from "@/lib/duel/types";

export function GameStage(props: PuzzleStageProps) {
  const definition = useGameDef(props.puzzle.type);
  // The game's own sounds (speed fix 5; normally decoded during its intro, here too after a reload mid-round).
  useEffect(() => loadGameSounds(props.puzzle.type), [props.puzzle.type]);
  if (!definition) return <div data-game-loading className="flex min-h-0 flex-1" />;
  const Stage = definition.Stage;
  return <Stage {...props} />;
}

export function GameReveal(props: PuzzleRevealProps) {
  const definition = useGameDef(props.puzzle.type);
  if (!definition) return <div data-reveal-waiting=""><LoadingLine label={`Revealing ${gameDisplayName(props.puzzle.type)}`} size={24} /></div>;
  const Reveal = definition.Reveal;
  return <Reveal {...props} />;
}

export function GameIntroExample({ type, level }: { type: PuzzleType | RemovedPuzzleType; level?: Level | null }) {
  const definition = useGameDef(type);
  if (!definition) return null;
  const Example = definition.IntroExample;
  return <Example level={level ?? null} />;
}

/**
 * An arcade game's own picture of the run on the answer reveal (the Action overhaul, stage 2, 15 Nov 2026): drawn by the
 * game's `RunPicture` (PuzzleDefinition) under the score and breakdown when it has one, nothing otherwise. Display only.
 */
export function GameRunPicture(props: RunPictureProps) {
  const definition = useGameDef(props.puzzle.type);
  const Picture = definition?.RunPicture;
  if (!Picture) return null;
  return <Picture {...props} />;
}

/** True once the game's chunk is in and it draws its own run picture (its stats then replace the reveal's tiles). */
export function useHasRunPicture(type: PuzzleType): boolean {
  return Boolean(useGameDef(type)?.RunPicture);
}
