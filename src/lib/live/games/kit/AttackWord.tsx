/** The word of the moment beside the table, not over it: for a game whose table fills the screen. `box` is where it goes, in px from the table's own corner. */
import { FitName } from "@/design/identity/NameFit";
import type { HudWord } from "./hud";
import "./attack.css";

export interface WordBox {
  left: number;
  top: number;
  width: number;
  height: number;
  /** A narrow column: everything is a little smaller, and stands at its top. */
  tight: boolean;
}

export function AttackWord({ word, box }: { word: HudWord | null; box: WordBox | null }) {
  if (!word || !box) return null;
  const { left, top, width, height, tight } = box;
  return (
    <div className="atk-word" data-tone={word.tone} data-tight={tight ? "" : undefined} role="status" style={{ left, top, width, height }}>
      <FitName key={word.text} text={word.text} className="atk-big" />
      {word.small ? <FitName key={word.small} text={word.small} className="atk-small" /> : null}
    </div>
  );
}
