import { puzzleDef } from "@/lib/duel/catalogue";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import type { PuzzleType } from "@/lib/duel/types";

import type { DeskStat } from "./text";

/**
 * Which frame, world picture and board shape each game has on the framed game screen (24 Dec 2026; docs/desktop-layout.md
 * "The framed game screen"). A game is on this screen only when it is in `DESK_FRAMES`: turning one on is one line here.
 * Display only. Art: public/desk-frame/ (kit/<kit>-{jamb,side,rail-t,rail-b}.webp, worlds/<world>.webp).
 */

/** The three frames every game without a kit of its own takes, by its category. */
export type DeskFamily = "study" | "cabinet" | "club";

export interface DeskFrameSpec {
  /** The frame's pictures. */
  kit: string;
  /** The picture that fills the window. */
  world: string;
  /** The board's shape, width / height: an arcade world's own, a puzzle's column. */
  ratio: number;
  /** The world picture is fitted to the window's height (a scene that must not be cropped top and bottom). */
  worldFit?: "height";
  /** The key lines as the signed picture words them; left out, the game's own (desktopKeys.ts). */
  keys?: readonly (readonly [readonly string[], string])[];
  /** A puzzle's progress line ("0 of 17 points") as the signed picture's figures; left out, text.ts reads the line itself. */
  figures?: (progress: string) => readonly DeskStat[];
}

/** The numbers in a progress line, in order. */
const numbers = (line: string) => (line.match(/\d+/g) ?? []).map(Number);

const ARROWS = ["←", "↑", "↓", "→"] as const;

export const DESK_FRAMES: Partial<Record<PuzzleType, DeskFrameSpec>> = {
  wordsmith: {
    kit: "nucleus",
    world: "nucleus",
    ratio: 390 / 620,
    keys: [[["A–Z"], "Pick a letter"], [["⌫"], "Take one back"], [["Enter"], "Send the word"], [["Esc"], "Clear"]],
    figures: (line) => {
      const [done = 0, target = 0] = numbers(line);
      const words = typeof document === "undefined" ? null : document.querySelector<HTMLElement>("[data-round-layout] [data-words-played]")?.dataset["wordsPlayed"];
      return [...(words ? [{ label: "Words", value: words }] : []), { label: "Points left", value: String(Math.max(0, target - done)) }];
    },
  },
  tubes: {
    kit: "tubes",
    world: "tubes",
    ratio: 760 / 1040,
    keys: [[["1", "to", "0"], "Pick a flask"], [["Z"], "Undo"], [["R"], "Reset"]],
    // "9 / 26 pours · Par 20": the pours and par large, the limit in the pours' label.
    figures: (line) => {
      const [pours = 0, limit, par] = numbers(line);
      return [
        { label: limit === undefined ? "Pours" : `Pours of ${limit}`, value: String(pours) },
        ...(par === undefined ? [] : [{ label: "Par", value: String(par) }]),
      ];
    },
  },
  snake: { kit: "snake", world: "snake", ratio: 468 / 868, keys: [[ARROWS, "Turn"]] },
  ricochet: {
    kit: "ricochet",
    world: "ricochet",
    ratio: 390 / 730,
    keys: [[["Space"], "Leap, again to double jump"], [["←", "→"], "Leap off a lantern"]],
  },
  minigolf: {
    kit: "minigolf",
    world: "minigolf",
    ratio: 532 / 1060,
    worldFit: "height",
    keys: [[["←", "→"], "Aim"], [["↑", "↓"], "Power"], [["C"], "Putt or chip"], [["Space"], "Play the shot"]],
  },
  pool: {
    kit: "pool",
    world: "pool",
    ratio: 532 / 1060,
    keys: [[["←", "→"], "Aim, Shift for fine"], [["↑", "↓"], "Power"], [["W", "A", "S", "D"], "Spin"], [["Space"], "Shoot"]],
  },
};

/** A game's family by its category (an arcade game by its group). */
export function deskFamilyOf(type: PuzzleType): DeskFamily {
  const { category } = puzzleDef(type);
  if (category === "speed" || category === "attention") return "cabinet";
  if (category !== "arcade") return "study";
  const group = arcadeGroupOf(type);
  return group === "sports" || group === "cards" || group === "strategy" ? "club" : "cabinet";
}

export function deskFrameOf(type: PuzzleType | undefined): DeskFrameSpec | null {
  return (type && DESK_FRAMES[type]) || null;
}

const ART = "/desk-frame";
export type DeskKitPart = "jamb" | "side" | "rail-t" | "rail-b";
export const deskKitUrl = (kit: string, part: DeskKitPart) => `${ART}/kit/${kit}-${part}.webp`;
export const deskWorldUrl = (world: string) => `${ART}/worlds/${world}.webp`;

/** Every picture one game's screen draws: what is fetched, on a computer only, for the game being played only. */
export function deskArtUrls(spec: DeskFrameSpec): string[] {
  return [deskWorldUrl(spec.world), ...(["side", "jamb", "rail-t", "rail-b"] as const).map((p) => deskKitUrl(spec.kit, p))];
}
