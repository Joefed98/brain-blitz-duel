/**
 * Where a puzzle prints its own counts, for the framed desktop screen's left board (docs/desktop-layout.md). The board already shows
 * every one of these or says it to a screen reader, so the side board tells a player nothing the game doesn't. Display only.
 */
import type { PuzzleType } from "@/lib/duel/types";

import { countStats, type DeskStat } from "./text";

/** The shared counts: PlayCount's facts, the looks' own lines and the word scenes' marks. */
const SHARED = ".play-count, .look-count, .lb-count, .ptn-count, .scene-count-item";

interface Count {
  /** The game's own element, where it isn't one of the shared ones. */
  at?: string;
  /** The names of figures the board draws bare ("12", "0 km"), in order. */
  as?: readonly string[];
  /** Pieces to count: the tiles still on the tray. */
  pieces?: readonly [label: string, at: string];
}

const COUNTS: Partial<Record<PuzzleType, Count>> = {
  tilegrid: { pieces: ["Tiles left", "[data-tg-loose]"] },
  wordhunt: { at: ".fg-target-count" },
  strikeout: { at: ".so-pips > b", as: ["Strikes left"] },
  target: { at: ".nex-col > p.sr-only" },
  numline: { at: "[data-game-arena] > p.sr-only" },
  numhunt: { at: "[data-ascend-climb] > p.sr-only" },
  chain: { at: "[data-chain-count]" },
  truecolours: { at: ".tcl-words" },
  maze: { at: ".labyrinth-look > p.sr-only" },
  pairmatch: { at: "[data-game-stage] .sr-only[role=status]" },
  commonground: { at: ".ground-count", as: ["Found"] },
  sprint: { at: ".spl-metres", as: ["Run"] },
  clayshoot: { at: "[data-clay-figure], [data-clay-figure] ~ span:nth-of-type(3)" },
  balance: { as: ["Hung"] },
  bridges: { at: ".play-count, .il-stage > p.sr-only" },
  bomb: { at: "[data-bomb-play] > .sr-only[role=status]" },
  cups: { at: "[data-cups-stage] > .sr-only[role=status], [data-cups-misses]" },
  snap: { at: ".snl-words" },
  blowfirst: { at: ".blw-togo" },
  blueprint: { at: "[data-blu-dock] > .sr-only[role=status]" },
  flood: { as: ["Pours"] },
  roundtrip: { as: ["Loop", "Return"] },
};

/** The counts on the board now, one string a fact. */
export function readCounts(layout: ParentNode, type: PuzzleType | undefined): string[] {
  const count = type ? COUNTS[type] : undefined;
  const found = [...layout.querySelectorAll<HTMLElement>(count?.at ?? SHARED)];
  const outer = found.filter((el) => !found.some((other) => other !== el && other.contains(el)));
  const texts = outer.flatMap((el) => {
    const items = el.matches(".scene-count-item") ? [el] : [...el.querySelectorAll(".scene-count-item")];
    // A word scene's mark is a picture, its name for a screen reader and its value, with no space between them.
    if (items.length) return items.map((item) => [...item.children].map((c) => c.textContent ?? "").join(" "));
    return (el.children.length && el.matches(SHARED) ? [...el.children] : [el]).map((fact) => fact.textContent ?? "");
  }).map((text) => text.replace(/\s+/g, " ").trim());
  if (count?.pieces) texts.push(`${count.pieces[0]} ${layout.querySelectorAll(count.pieces[1]).length}`);
  return texts.filter(Boolean);
}

/** The left board's figures for those counts; a line of plain words is not a figure. */
export const statsOfCounts = (texts: readonly string[], type: PuzzleType | undefined): DeskStat[] => countStats(texts, type ? COUNTS[type]?.as : undefined);
