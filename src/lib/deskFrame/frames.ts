import { puzzleDef } from "@/lib/duel/catalogue";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import type { PuzzleType } from "@/lib/duel/types";

import type { DeskStat } from "./text";

/**
 * Which frame, world picture and board shape each game has on the framed game screen (24 Dec 2026; docs/desktop-layout.md
 * "The framed game screen"). A game is on this screen only when it is in this file: turning one on is one line here.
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
  /** A puzzle that lays itself out in its column: how wide the board may be where the window has the room (geometry.ts). */
  widest?: number | undefined;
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

/** Games with a kit and a world of their own. */
const OWN_FRAMES: Partial<Record<PuzzleType, DeskFrameSpec>> = {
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

/** A puzzle's column is up to this wide, the shape it has beside the plain side panel (765 × 900), where the window has the room. */
const PUZZLE_WIDEST = 0.85;

/**
 * Every other game on this screen, with its family's frame and room, by the shape its board is drawn at (width / height): an arcade
 * world's own, as measured on the plain arena (less the band its HUD is cut by, plus the row of buttons under it), or the column a
 * puzzle lays itself out in. A game that is not here keeps the plain arena: Apex, whose world is held to
 * 340 × 634 on a computer to keep its 60 frames a second (desktopModes.ts), so it can't fill a frame.
 */
const FAMILY_FRAMES: readonly (readonly [ratio: number, games: string, widest?: number])[] = [
  [390 / 792, "freecell tripeaks fivehands rummy alleyroll swerve bullseye bintoss"],
  [390 / 790, "blockfall"],
  [390 / 780, "storm"],
  [390 / 735, "skyline"],
  [390 / 730, "puckrush flip beat vertigo"],
  [390 / 727, "cross hover"],
  [390 / 720, "nightshift curling chargebank downhill slipstream bastion"],
  [390 / 660, "reactor"],
  [390 / 656, "homerun"],
  [390 / 610, "goldrush touchdown"],
  [360 / 680, "clayshoot"],
  [360 / 640, "landing"],
  [344 / 646, "bubble"],
  [420 / 784, "breaker rally"],
  [480 / 844, "swing"],
  [496 / 832, "divide"],
  [450 / 700, "orbit"],
  [359 / 471, "outpost"],
  [0.6, "circuit burst"],
  [390 / 800, "wavefront"],
  [390 / 776, "pinball"],
  // Less the band their HUD is cut by.
  [390 / 753, "mahjong"],
  [390 / 691, "matchup"],
  [440 / 808, "tilt"],
  // With the row of buttons under the world, or a board that fills its column.
  [0.5, "inkbridge"],
  [0.51, "freekick"],
  [0.723, "tendrop"],
  [0.73, "whack"],
  [0.75, "minesweeper"],
  [0.73, "tilegrid wordslide wordhunt wordsearch letterwheel strikeout swapword wordthief balance target numpyramid checkout numline sprint numhunt chain truecolours spotdiff maze pairmatch commonground unblock blockparty pipes flow iceslide push laser gravity rings sudoku tower safe bomb nonogram flood tents shikaku fences queens fillomino bridges kakuro cups snap trio roundtrip codebreaker blueprint untangle lightup trail balltrack", PUZZLE_WIDEST],
];

/** A game's family by its category (an arcade game by its group). */
export function deskFamilyOf(type: PuzzleType): DeskFamily {
  const { category } = puzzleDef(type);
  if (category === "speed" || category === "attention") return "cabinet";
  if (category !== "arcade") return "study";
  const group = arcadeGroupOf(type);
  return group === "sports" || group === "cards" || group === "strategy" ? "club" : "cabinet";
}

const FAMILY_SHAPE = new Map(FAMILY_FRAMES.flatMap(([ratio, games, widest]) => games.split(" ").map((type) => [type, { ratio, widest }] as const)));
const familySpecs = new Map<string, DeskFrameSpec>();

export function deskFrameOf(type: PuzzleType | undefined): DeskFrameSpec | null {
  if (!type) return null;
  const own = OWN_FRAMES[type];
  if (own) return own;
  const shape = FAMILY_SHAPE.get(type);
  if (!shape) return null;
  let spec = familySpecs.get(type);
  if (!spec) {
    const family = deskFamilyOf(type);
    familySpecs.set(type, (spec = { kit: family, world: family, ...shape }));
  }
  return spec;
}

/** Every game on this screen (the checks' and the shots' list). */
export const DESK_FRAME_TYPES: readonly PuzzleType[] = [...Object.keys(OWN_FRAMES), ...FAMILY_SHAPE.keys()] as PuzzleType[];

const ART = "/desk-frame";
export type DeskKitPart = "jamb" | "side" | "rail-t" | "rail-b";
export const deskKitUrl = (kit: string, part: DeskKitPart) => `${ART}/kit/${kit}-${part}.webp`;
export const deskWorldUrl = (world: string) => `${ART}/worlds/${world}.webp`;

/** Every picture one game's screen draws: what is fetched, on a computer only, for the game being played only. */
export function deskArtUrls(spec: DeskFrameSpec): string[] {
  return [deskWorldUrl(spec.world), ...(["side", "jamb", "rail-t", "rail-b"] as const).map((p) => deskKitUrl(spec.kit, p))];
}
