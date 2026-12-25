/**
 * The plan for all the live games, as the tables in BUILD-NOTES.md (a mockup tool). The games, names and categories come from the
 * app's code; the shapes from survey.ts's folder. It stops if a live game is missing from the plan or a hero is over the limit.
 *   SHAPES=<survey folder> bun docs/design/mockups-dec-2026/desktop/round-3/tools/plan.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { arcadeGroupOf } from "../../../../../../src/lib/duel/arcadeGroups";
import { isRetired, PUZZLE_TYPES, puzzleInfo } from "../../../../../../src/lib/duel/catalogue";
import { gameDisplayName } from "../../../../../../src/lib/duel/gameNames";

const ORDER =
  "Word,Number,Logic,Pattern,Speed,Attention,Retro,Action,Sports,Cards & Board,Strategy".split(",");
const LABEL: Record<string, string> = { cards: "Cards & Board" };
const cap = (g: string) => LABEL[g] ?? g.charAt(0).toUpperCase() + g.slice(1);
/** [category, id, name] of every live game. */
const live = (): [string, string, string][] =>
  PUZZLE_TYPES.filter((t) => !isRetired(t))
    .map((t): [string, string, string] => {
      const c = puzzleInfo(t).category;
      return [cap(c === "arcade" ? String(arcadeGroupOf(t)) : c), t, gameDisplayName(t)];
    })
    .sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));

/** Drawn in this folder. */
const DONE = "wordsmith tubes snake pool ricochet minigolf swing bubble clayshoot curling".split(
  " ",
);
/** The game already draws, or has a 3D scene of, what lies past its board: photograph it, take play out of the picture. */
const TAKE =
  "alleyroll bastion bintoss bullseye downhill freekick homerun racing slipstream puckrush hover wavefront orbit swerve skyline vertigo flip inkbridge cups".split(
    " ",
  );
/** A strong place of its own that nobody has drawn wide. The family picture until then. */
const PAINT =
  "maze tents lightup goldrush checkout touchdown safe unblock push nightshift bomb".split(" ");
const HERO: Record<string, string> = {
  ricochet: "Action",
  bastion: "Action",
  minigolf: "Sports",
  homerun: "Sports",
  pinball: "Retro",
  cups: "Attention",
  safe: "Logic",
  unblock: "Pattern",
  checkout: "Number",
  mahjong: "Cards & Board",
  bubble: "Strategy",
};
const all = live();
const ids = all.map(([, t]) => t);
for (const t of [...DONE, ...TAKE, ...PAINT, ...Object.keys(HERO)])
  if (!ids.includes(t)) throw new Error(`${t} is not a live game`);
if (new Set([...DONE, ...TAKE, ...PAINT]).size !== DONE.length + TAKE.length + PAINT.length)
  throw new Error("a game is in two lists");
const kind = (t: string) =>
  DONE.includes(t)
    ? "Own, drawn"
    : TAKE.includes(t)
      ? "Own, from its art"
      : PAINT.includes(t)
        ? "Family, own later"
        : "Family";
const shape = (t: string) => {
  const f = `${process.env.SHAPES}/wide/${t}.json`;
  const w = existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")).world as number[] | null) : null;
  return t === "fivehands" || t === "rally"
    ? "from its code"
    : w?.[0] && w[0] < w[1]!
      ? `${Math.round(w[0])} × ${Math.round(w[1]!)}`
      : "760 × 1040";
};
const groups = [...new Set(all.map(([g]) => g))];
console.log(
  `| Category | Games | Own, drawn | Own, from its art | Family, own later | Family |\n| --- | --- | --- | --- | --- | --- |`,
);
const count = (g: string | null, k: string) =>
  all.filter(([h, t]) => (!g || h === g) && kind(t) === k).length || "";
const KINDS = ["Own, drawn", "Own, from its art", "Family, own later", "Family"];
for (const g of groups) {
  if (Object.values(HERO).filter((h) => h === g).length > 2)
    throw new Error(`${g}: more than two heroes`);
  console.log(
    `| ${g} | ${all.filter(([h]) => h === g).length} | ${KINDS.map((k) => count(g, k)).join(" | ")} |`,
  );
}
console.log(
  `| **All** | **${all.length}** | ${KINDS.map((k) => `**${count(null, k)}**`).join(" | ")} |`,
);
for (const g of groups) {
  console.log(
    `\n**${g}**\n\n| Game | Id | Board | World picture | Frame |\n| --- | --- | --- | --- | --- |`,
  );
  for (const [h, t, n] of all)
    if (h === g)
      console.log(
        `| ${n} | \`${t}\` | ${shape(t)} | ${kind(t)} | ${t === "ricochet" || t === "minigolf" ? "Its own" : HERO[t] ? "Its own (proposed)" : "Family"} |`,
      );
}
