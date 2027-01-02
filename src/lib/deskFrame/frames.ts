import { puzzleDef } from "@/lib/duel/catalogue";
import { roomGroupOf, type RoomGroup } from "@/lib/duel/arcadeGroups";
import type { PuzzleCategory, PuzzleType } from "@/lib/duel/types";

import type { DeskStat } from "./text";

/**
 * Which frame, world picture and board shape each game has on the framed game screen (24 Dec 2026; docs/desktop-layout.md
 * "The framed game screen"). A game is on this screen only when it is in this file: turning one on is one line here.
 * Display only. Art: public/desk-frame/ (kit/<kit>-{jamb,side,rail-t,rail-b}.webp, worlds/<world>.webp).
 */

/** The eleven families, one for each category (an arcade game's is its group): three builds, each with its own face, corner and ornament. */
export type DeskFamily = Exclude<PuzzleCategory, "arcade"> | RoomGroup;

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
  /** The whole world is drawn, without the HUD band the plain arena cuts from it (lib/gameFrame/hudBands.ts), as the signed picture shows. */
  whole?: true;
}

/** The numbers in a progress line, in order. */
const numbers = (line: string) => (line.match(/\d+/g) ?? []).map(Number);

/** Every puzzle's board: the largest stage a puzzle is given. */
const PUZZLE = 760 / 1040;

const ARROWS = ["←", "↑", "↓", "→"] as const;

/** Games with a kit and a world of their own. */
const OWN_FRAMES: Partial<Record<PuzzleType, DeskFrameSpec>> = {
  wordsmith: {
    kit: "nucleus",
    world: "nucleus",
    // As signed: the wheel fills a narrower board (the largest puzzle stage would set it over its own counter).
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
    ratio: PUZZLE,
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

/** Key lines the side board words its own way, for games in their family's frame. */
const KEYS: Partial<Record<PuzzleType, DeskFrameSpec["keys"]>> = {
  sprint: [[["←", "→"], "Left, right"], [["Space"], "Jump"], [["↓"], "Dip"]],
  tightfit: [[["←", "→", "↑", "↓"], "Turn"], [["Q", "E"], "Spin"], [["Space"], "Hold to charge"]],
};

/** Puzzles whose board prints the signed figures itself (counts.ts): their goal line's progress is left out, as it is on a phone. */
const OWN_COUNTS: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["balance", "rings"]);

/** Mahjong's top row of tiles reaches into the band its HUD is cut by. */
const WHOLE: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["mahjong"]);

/**
 * Every other game, by the shape its board is drawn at (width / height): an arcade world's own, as measured on the plain arena (less
 * the band its HUD is cut by, plus the row of buttons under it), or a puzzle's stage.
 */
const FAMILY_FRAMES: readonly (readonly [ratio: number, games: string])[] = [
  [390 / 792, "freecell tripeaks mahjong fivehands rummy alleyroll swerve stampede bullseye bintoss allrounder"],
  [390 / 790, "blockfall"],
  [390 / 780, "storm pastlives sender"],
  [390 / 735, "skyline onebolt"],
  [390 / 730, "puckrush flip beat vertigo swallow flail"],
  [390 / 727, "cross hover"],
  [390 / 720, "nightshift curling chargebank downhill slipstream bastion hitme"],
  [390 / 660, "reactor"],
  [390 / 656, "homerun"],
  [390 / 610, "goldrush touchdown"],
  [390 / 700, "fragile bringdown"],
  [390 / 682, "freekick"],
  [360 / 680, "clayshoot"],
  [360 / 640, "landing"],
  [390 / 640, "onematch tightfit"],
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
  [390 / 691, "matchup"],
  [440 / 808, "tilt"],
  // With the row of buttons under the world, or a board that fills its column.
  [0.5, "inkbridge"],
  // Apex's world is held to 340 × 634 on a computer (desktopModes.ts) and scaled up to the board's box, evenly.
  [340 / 634, "racing"],
  // Interlock's tall board, as signed.
  [560 / 1040, "tilegrid"],
  [PUZZLE, "tendrop whack minesweeper wordslide wordhunt wordsearch letterwheel strikeout swapword wordthief balance target numpyramid checkout numline blowfirst sprint numhunt chain truecolours spotdiff maze pairmatch commonground unblock blockparty pipes flow iceslide push laser gravity rings sudoku tower safe bomb nonogram flood tents shikaku fences queens fillomino bridges kakuro cups snap trio roundtrip codebreaker blueprint untangle lightup trail balltrack"],
];

/** The family whose frame a game wears: its category, or an arcade game's group (a Joulz game keeps its old group's: Joulz has no frame art). */
export function deskFamilyOf(type: PuzzleType): DeskFamily {
  const { category } = puzzleDef(type);
  return category === "arcade" ? (roomGroupOf(type) ?? "retro") : category;
}

/** Games whose family frame wears their own colours, and whose world is their own or their family's in those colours. */
const DRESSED: ReadonlySet<string> = new Set(
  "tilegrid balance kakuro bridges iceslide rings sprint clayshoot landing spotdiff breaker swing reactor curling mahjong tripeaks outpost bubble".split(" "),
);

const FAMILY_SHAPE = new Map(FAMILY_FRAMES.flatMap(([ratio, games]) => games.split(" ").map((type) => [type, ratio] as const)));
const familySpecs = new Map<string, DeskFrameSpec>();

export function deskFrameOf(type: PuzzleType | undefined): DeskFrameSpec | null {
  if (!type) return null;
  const own = OWN_FRAMES[type];
  if (own) return own;
  const ratio = FAMILY_SHAPE.get(type);
  if (!ratio) return null;
  let spec = familySpecs.get(type);
  if (!spec) {
    const family = deskFamilyOf(type);
    // A game with no art yet: its family's frame in the app's slate, its family's world in slate.
    const art = DRESSED.has(type) ? { kit: type, world: type } : { kit: `family-${family}`, world: `plain-${family}` };
    familySpecs.set(type, (spec = { ...art, ratio, ...(KEYS[type] ? { keys: KEYS[type] } : null), ...(OWN_COUNTS.has(type) ? { figures: () => [] } : null), ...(WHOLE.has(type) ? { whole: true as const } : null) }));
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
