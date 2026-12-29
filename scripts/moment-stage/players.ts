/**
 * The room every picture uses: names, scores and places are the signed results mockups' (docs/design/room-finish/final),
 * with the shop's more striking cards so both today's film and the designs show what a player owns. Rae, Dev and Luca
 * are guests (no card). Seat 1 is this phone.
 */
import { cardPlayerFromNameplate } from "@/design/identity/card/fromNameplate";
type Look = {
  avatarId: string;
  colour: number;
  art: string;
  frame: string;
  nameColour: string | null;
  badges: string[];
  tier: string | null;
  title: string;
};
const l = (
  avatarId: string,
  colour: number,
  art: string,
  frame: string,
  nameColour: string | null,
  tier: string,
  badges: string[] = [],
  title = "rookie",
): Look => ({ avatarId, colour, art, frame, nameColour, tier, badges, title });
export const PLAYERS: { name: string; colour: number; look: Look | null }[] = [
  {
    name: "Maya",
    colour: 7,
    look: l("orbit", 7, "neon-circuit", "diamond", "neon-cyan", "storm", [
      "champion",
      "hot-streak",
      "century",
    ]),
  },
  {
    name: "Kit",
    colour: 18,
    look: l("iron-wall", 18, "sunset", "obsidian", "electric-orange", "storm", [
      "arena-champion",
      "flawless",
    ]),
  },
  {
    name: "Jo",
    colour: 0,
    look: l("captain-joulz", 0, "static", "gold", "gold-leaf", "surge", ["century"]),
  },
  {
    name: "Sol",
    colour: 5,
    look: l("meteor", 5, "frost", "silver", "sapphire", "volt", ["first-win"]),
  },
  { name: "Bea", colour: 8, look: l("gemstone", 8, "emerald", "bronze", "emerald-glow", "volt") },
  {
    name: "Finn",
    colour: 14,
    look: l("hover", 14, "grid-runner", "neon-circuit", "neon-pink", "charge"),
  },
  { name: "Rae", colour: 1, look: null },
  {
    name: "Gus",
    colour: 25,
    look: l("pinball", 25, "diamond-plate", "obsidian", "chrome", "charge"),
  },
  { name: "Ari", colour: 3, look: l("blockzone", 3, "waves", "gold", null, "spark") },
  { name: "Lex", colour: 4, look: l("nucleus", 4, "hexes", "silver", null, "charge") },
  { name: "Dev", colour: 6, look: null },
  { name: "Nia", colour: 9, look: l("crazy-golf", 9, "circuit", "plain", null, "volt") },
  { name: "Mo", colour: 10, look: l("cue-ball", 10, "aurora", "bronze", null, "spark") },
  { name: "Luca", colour: 11, look: null },
  { name: "Kim", colour: 12, look: l("tempo", 12, "neon-wave", "diamond", null, "surge") },
  { name: "Lou", colour: 13, look: l("wavefront", 13, "neon-city", "plain", null, "spark") },
];
export const card = (k: Look) => ({
  avatarId: k.avatarId,
  colour: k.colour,
  gem: null,
  cardArt: `card-art.${k.art}`,
  frame: `frame.${k.frame}`,
  nameColour: k.nameColour ? `name-colour.${k.nameColour}` : null,
  badges: k.badges,
  title: k.title,
});
/** Round scores for seats 1 to 8 (the mockups' six, then two more), and what they add up to. */
export const SCORES = [
  [165, 160, 195, 168, 175, 185],
  [174, 170, 172, 155, 189, 185],
  [185, 180, 142, 154, 156, 168],
  [156, 150, 186, 151, 162, 168],
  [177, 174, 135, 123, 183, 177],
  [164, 160, 140, 159, 158, 151],
  [155, 155, 137, 150, 148, 146],
  [150, 150, 134, 141, 139, 152],
  [148, 131, 122, 138, 144, 140],
  [139, 142, 120, 133, 131, 146],
  [128, 140, 118, 126, 139, 133],
  [133, 121, 125, 119, 128, 137],
  [120, 127, 113, 124, 118, 129],
  [112, 118, 121, 108, 122, 116],
  [104, 109, 97, 112, 106, 111],
  [92, 88, 101, 95, 90, 104],
];
export const total = (i: number, rounds: number) =>
  SCORES[i]!.slice(0, rounds).reduce((a, b) => a + b, 0);
export const cardPlayer = (i: number, tier?: string) => {
  const p = PLAYERS[i]!;
  return p.look
    ? cardPlayerFromNameplate({
        kind: "card",
        name: p.name,
        playerNumber: 40 + i,
        tier: tier ?? p.look.tier,
        card: card(p.look) as never,
      })
    : cardPlayerFromNameplate({ kind: "plain", name: p.name, colour: p.colour });
};
/** The match's six games, one from each corner of the catalogue. */
export const TYPES = ["sudoku", "breaker", "wordsearch", "flow", "rally", "matchup"] as const;
