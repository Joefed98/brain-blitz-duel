/**
 * Writes the Cards & Board levels' help and intro text (the overhaul's stage 3, 15 Nov 2026) to
 * src/lib/levels/cardLevelText.data.ts: for each game and level, what changes (one plain line each, shown under HOW),
 * the intro's short SCORE line and the "?" help's SCORE text built from the level's own spec (stdHelp), so the words
 * always match the scoring. The phone reads the data file alone (no game code). `--check` compares without writing
 * (cards-levels-check runs it).
 *
 *   bun scripts/cards-level-text.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { stdHelp } from "../src/lib/arcade/arcadeStandard";
import { FC_V9_TABLE, fcV9Spec } from "../src/lib/arcade/cards/freecell";
import { mahjongBridgeSpec, MAHJONG_CLOCKS, MAHJONG_REV_CLOCKS, MAHJONG_TWO_RULES, MAHJONG_TWO_TILES } from "../src/lib/arcade/mahjong";
import { SUMMIT_DRAWS, SUMMIT9_SECONDS, SUMMIT9_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
import { FH_TURNS } from "../src/lib/arcade/cards/fiveHands";
import { FH_DRAFT_SECONDS, FH_STD_SPEC_V6 } from "../src/lib/arcade/cards/fiveHandsDraft";
import { PY_LEVEL_RULES_V4, PY_REV_ROWS, pyCardsIn, pyLevelSpec } from "../src/lib/arcade/cards/pyramid";

const OUT = "src/lib/levels/cardLevelText.data.ts";
type L = "easy" | "hard" | "expert";
const LV: L[] = ["easy", "hard", "expert"];
interface Text { goal: string; how: string[]; intro: string; score: string }

const hintLine = (cost: number, limit: number, idle: boolean) =>
  limit === 1 ? "One hint this round: the Hint button lights one good move." : cost ? `Hints: the Hint button lights one good move, ${cost} points each.` : `Hints are free: the Hint button lights one good move${idle ? ", and it lights by itself after 8 s without a move" : ""}.`;

const text: Record<string, Record<L, Text>> = { freecell: {} as Record<L, Text>, mahjong: {} as Record<L, Text>, tripeaks: {} as Record<L, Text>, fivehands: {} as Record<L, Text>, pyramid: {} as Record<L, Text> };
for (const l of LV) {
  const fc = FC_V9_TABLE[l];
  const cards = 4 * fc.topRank;
  text.freecell[l] = {
    goal: `Get all ${cards} cards home in few moves, in two minutes.`,
    how: [
      `${cards} cards (Ace to ${fc.topRank === 13 ? "King" : fc.topRank === 12 ? "Queen" : fc.topRank === 11 ? "Jack" : fc.topRank}), ${fc.cells} free cells.`,
      "Undo and Reset cost one move each, as often as you like.",
    ],
    intro: `Move all ${cards} cards home; bonuses for few moves and speed. Up to 200.`,
    score: stdHelp(fcV9Spec(l)),
  };
  // mahjongRev 8 (2 Jan 2027; the stacks since 26 Dec 2026): each level's clock, two bridges and 48 tiles at every level; how deep the gold-capped tiles lie, and hints on Easy alone.
  const mj = MAHJONG_TWO_RULES[l];
  text.mahjong[l] = {
    goal: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles in ${MAHJONG_CLOCKS[l].seconds} seconds.`,
    how: [
      l === "easy" ? "All four gold-capped tiles are free from the start: lift the bridge whose tiles you can match." : l === "hard" ? "All four gold-capped tiles have something in their way, so choose which bridge to dig for first." : "The gold-capped tiles are buried deepest, and lifting the wrong bridge first can leave you stuck until you undo.",
      `${mj.quads} faces appear four times, so pick which pair to take carefully.`,
      mj.hints ? hintLine(0, -1, true).replace("move", "pair").replace("a move", "a pair") : "No hints. Undo and Reset are free.",
    ],
    intro: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles, with a big bonus for speed. Up to 200.`,
    score: stdHelp(mahjongBridgeSpec(l, MAHJONG_REV_CLOCKS)),
  };
  // tripeaksRev 9 (2 Jan 2027; the park since 22 Dec 2026): no undo, hints or speed at any level.
  text.tripeaks[l] = {
    goal: `Clear the three peaks, one up or down from the discard, in ${SUMMIT9_SECONDS[l]} seconds.`,
    how: [
      `${SUMMIT9_SECONDS[l]} seconds and ${SUMMIT_DRAWS[l]} stock cards; ${l === "easy" ? "the easiest deals" : l === "hard" ? "deals with fewer ways through" : "the deals with the fewest ways through"}.`,
      `${l === "easy" ? "Playable cards glow" : "No glow: find the playable cards yourself"}; an Ace goes with a King and a Two.`,
      "Park one card a game: your run carries on, and you play it back like any other card.",
    ],
    intro: "Clear the peaks in long runs, with few stock cards. Up to 200.",
    score: stdHelp(SUMMIT9_STD_SPEC),
  };
  // fiveHandsRev 6 (2 Jan 2027; the draft since 22 Dec 2026): the clock, the decks and Easy's marked squares.
  const secs = FH_DRAFT_SECONDS[l];
  text.fivehands[l] = {
    goal: `Draft five poker hands, then pick a column, in ${secs} seconds.`,
    how: [
      `${secs} seconds for your ${FH_TURNS} cards and the column; ${l === "easy" ? "decks where good hands come readily" : l === "hard" ? "decks whose cards pull between hands" : "decks that ask you to give hands up"}.`,
      l === "easy" ? "Take up a card and the squares that suit it best are marked." : "No squares are marked; the hands are worth the same as on Normal.",
    ],
    intro: "Make poker hands in five rows, then pick a column. Finishing quickly adds more. Up to 200.",
    score: stdHelp(FH_STD_SPEC_V6),
  };
  // D6 (23 Nov 2026): pyramidRev 4's rows, the stock left and the Kings.
  const py = PY_LEVEL_RULES_V4[l];
  const pyCards = pyCardsIn(py.rows);
  const kings = py.kingsList.length === 1 ? `${py.kingsList[0]}` : py.kingsList.join(" or ");
  text.pyramid[l] = {
    goal: "Clear the pyramid in pairs that add to 13.",
    how: [
      `${py.rows} rows: ${pyCards} cards, ${52 - pyCards} in the stock; ${py.passes === 1 ? "one pass" : `${py.passes} passes`} through it; ${kings} Kings in the pyramid.`,
      ...(py.glow ? ["A picked card's partners glow."] : []),
      ...(py.hintLimit === 0 ? ["No glow and no hints: find each card's partner yourself."] : [hintLine(py.hintCost, py.hintLimit, l === "easy")]),
    ],
    intro: `Clear the ${py.rows}-row pyramid in pairs to 13; bonuses for a clear and speed. Up to 200.`,
    score: stdHelp(pyLevelSpec(l, PY_REV_ROWS)),
  };
}
const body = `/**
 * The Cards & Board levels' words (the overhaul's stage 3, 15 Nov 2026), written by scripts/cards-level-text.ts (do not
 * edit by hand): for each game and level, its goal, what changes (shown under HOW), the intro's SCORE line and the "?"
 * help's SCORE text (from the level's own spec). Plain data, so the phone loads no game code for it.
 */
export interface CardLevelText {
  goal: string;
  how: readonly string[];
  intro: string;
  score: string;
}

export const CARD_LEVEL_TEXT: Readonly<Record<string, Readonly<Record<"easy" | "hard" | "expert", CardLevelText>>>> = ${JSON.stringify(text, null, 2)};
`;
if (process.argv.includes("--check")) {
  const same = readFileSync(OUT, "utf8") === body;
  console.log(same ? "PASS card level text matches the levels' rules" : "FAIL card level text is out of date: run bun scripts/cards-level-text.ts");
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, body);
console.log(`wrote ${OUT}`);
