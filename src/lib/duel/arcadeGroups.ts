/**
 * Arcade groups (30 Oct 2026; Practice browsing, tile borders and, since 31 Oct 2026, the room settings sheet's
 * arcade chips, roomSettings.ts): the arcade games split into
 * Retro, Sports, Cards & Board, Action and Strategy on the Practice tab's Arcade side, and each arcade tile's
 * border takes its group's colour. Strategy (1 Nov 2026) was split out of Action: Coral Pop, Gemstone, Ball
 * Tracker, Tilt, Rainbow Bridge and High Rise moved, the rest of Action stayed. A room saved with the Action pick
 * before the split still deals both groups' games (roomSettings.ts `GROUPS_TOKEN`). High Rise moved back from Strategy
 * to Action on 3 Nov 2026 (Joe's decision), and Orbit moved from Retro to Action the same day (Joe's audit); as with
 * High Rise, a saved room's picks are unchanged and the game now deals under its new group. A game's group here is its main one; a game listed also in a group
 * (Pull! in Sports) is in alsoIn.ts, never here, so it keeps its own border and counts. Arcade rounds, the daily
 * arcade and scoring never read this: Arcade stays one category there.
 *
 * The Joulz group (25 Dec 2026, Joe): The Storm, Charge & Bank, The Divide and The Reactor left Action and Circuit Duel
 * left Strategy, wherever groups are SHOWN. What rooms saved before it, ranked matches, tournaments, the category
 * ratings and the weekly challenges read is `roomGroupOf` / `roomGroupTypes` below: the five groups as they stood, each
 * Joulz game still in its old one. New rooms play a Joulz game as their last round instead (roomSettings.ts `joulz`).
 *
 * Games are listed by registry id. Ids not registered yet (the new Sports and Cards & Board games) are
 * listed so their sessions only need to register the game; every reader skips an id the registry lacks.
 */
import { PUZZLE_REGISTRY, isRetired } from "./catalogue";
import type { PuzzleType } from "./types";

export type ArcadeGroup = "retro" | "sports" | "cards" | "action" | "strategy" | "joulz";
/** The groups a room picks from and ratings are kept in: every group but Joulz (the final round's, never a pick). */
export type RoomGroup = Exclude<ArcadeGroup, "joulz">;

export interface ArcadeGroupInfo {
  id: ArcadeGroup;
  label: string;
  /** The group's colour (the `--group-*` token in styles.css). */
  colour: string;
  /** Retro's tiles and dots carry a soft glow in its colour. */
  glow: boolean;
  /** Registry ids, in browsing order. */
  games: readonly string[];
}

export const ARCADE_GROUPS: readonly ArcadeGroupInfo[] = [
  {
    id: "retro",
    label: "Retro",
    colour: "#36E2F5",
    glow: true,
    // Hover, Breaker, Rally, Wavefront, Fission, Tempo, Meteor, Spacewalk (Jaywalk until 3 Nov 2026), Pinball.
    // Blockfall (1 Nov 2026). Orbit moved to Action on 3 Nov 2026 (Joe's audit). Gold Rush (Dec 2026).
    // Blockfall (1 Nov 2026). Orbit moved to Action on 3 Nov 2026 (Joe's audit). Touchdown (Dec 2026).
    // Swallow the Sun and Flail (27 Dec 2026).
    games: ["hover", "breaker", "rally", "wavefront", "burst", "beat", "snake", "cross", "pinball", "blockfall", "goldrush", "touchdown", "swallow", "flail"],
  },
  {
    id: "sports",
    label: "Sports",
    colour: "#4CC24A",
    glow: false,
    // Flightpath, Swish, then the new games (not registered yet).
    // Alley Roll (1 Nov 2026). Downhill and Slipstream (Dec 2026).
    // Alley Roll (1 Nov 2026). All-Rounder (2 Jan 2027).
    games: ["bullseye", "bintoss", "minigolf", "pool", "curling", "homerun", "freekick", "racing", "alleyroll", "downhill", "slipstream", "puckrush", "allrounder"],
  },
  {
    id: "cards",
    label: "Cards & Board",
    colour: "#FF5C93",
    glow: false,
    // Minefield moved to Logic on 13 Nov 2026 (Joe's decision). Hit Me (hitRev 1) joined on 27 Dec 2026.
    games: ["freecell", "mahjong", "tripeaks", "pokersquares", "fivehands", "pyramid", "golfsol", "muggins", "rummy", "hitme"],
  },
  {
    id: "action",
    label: "Action",
    colour: "#FF4D4D",
    glow: false,
    // Slice, Roofbound, Grappler, Ricochet (the ninja wall-climb, back from retirement on ricoRev 2, 1 Nov 2026), Bastion
    // (bastionRev 2, 1 Nov 2026), High Rise (back from Strategy, 3 Nov 2026), Orbit (from Retro, 3 Nov 2026: its HUD
    // takes Action's pills, not the pixel font).
    // takes Action's pills, not the pixel font). Swerve came back here on swerveRev 2 (18 Dec 2026, the rock field).
    // Past Lives and Return to Sender (27 Dec 2026, new).
    // One Bolt (boltRev 1) joined on 27 Dec 2026.
    games: ["slice", "flip", "swing", "ricochet", "bastion", "skyline", "orbit", "nightshift", "vertigo", "swerve", "stampede", "onebolt", "pastlives", "sender"],
  },
  {
    id: "strategy",
    label: "Strategy",
    // A blue-leaning violet: clear of Retro's cyan, Sports' green, Cards & Board's pink and Action's red,
    // and of Pattern's purple and Word's blue beside it in the room settings sheet; 6.3:1 on #0B0B0F.
    colour: "#8E80FF",
    glow: false,
    // Tilt, Gemstone, Coral Pop, Rainbow Bridge (their order in Action); High Rise went back to Action on 3 Nov 2026.
    // Ball Tracker left for Logic as a puzzle (btRev 11, comebacks build 2, 18 Dec 2026).
    // Tilt, Gemstone, Coral Pop, Rainbow Bridge, Ball Tracker (their order in Action); High Rise went back to Action
    // on 3 Nov 2026. Outpost (outpostRev 1, Dec 2026), the crystal tower defence. Bring It Down (27 Dec 2026).
    games: ["tilt", "matchup", "bubble", "inkbridge", "outpost", "bringdown"],
  },
  {
    id: "joulz",
    label: "Joulz",
    // Deep bolt (Joe, 25 Dec 2026): a gold clearly darker than --jz-gold (which stays for wins and main actions) and
    // clear of Speed's orange; 6.3:1 on --jz-bg.
    colour: "#C08400", // design-lint-ignore: the group list keeps each colour as a hex beside its token (practice-switch-check compares them)
    glow: false,
    // The Storm, Charge & Bank, The Divide and The Reactor (from Action), Circuit Duel (from Strategy).
    games: ["storm", "chargebank", "divide", "reactor", "circuit"],
  },
];

/**
 * Where each Joulz game stood before the group (25 Dec 2026): its old group, and the game it followed there. Order
 * matters: a seeded deal shuffles the list as it stands, so rooms saved before the group deal exactly as they did only
 * from the same lists in the same order (joulz-finale-check).
 */
const BEFORE_JOULZ: readonly (readonly [game: string, group: RoomGroup, after: string])[] = [
  ["storm", "action", "nightshift"],
  ["chargebank", "action", "storm"],
  ["divide", "action", "swerve"],
  ["reactor", "action", "divide"],
  ["circuit", "strategy", "inkbridge"],
];

const BY_ID = new Map(ARCADE_GROUPS.map((g) => [g.id, g]));
const GROUP_OF = new Map<string, ArcadeGroup>(ARCADE_GROUPS.flatMap((g) => g.games.map((t) => [t, g.id] as const)));

export function arcadeGroupInfo(group: ArcadeGroup): ArcadeGroupInfo {
  return BY_ID.get(group)!;
}

/** The group a game id belongs to; null for a game in no group (puzzles, retired arcade games). */
export function arcadeGroupOf(type: string): ArcadeGroup | null {
  return GROUP_OF.get(type) ?? null;
}

/** True for a Joulz game (The Storm, Charge & Bank, The Divide, The Reactor, Circuit Duel). */
export const isJoulzGame = (type: string): boolean => GROUP_OF.get(type) === "joulz";

const ROOM_GROUP_OF = new Map(BEFORE_JOULZ.map(([game, group]) => [game, group] as const));

/**
 * The group a game is dealt and rated under: its own, or for a Joulz game the one it had before the Joulz group. Ranked
 * ratings, their boards and the weekly challenges keep to it (the database knows only the eleven categories).
 */
export function roomGroupOf(type: string): RoomGroup | null {
  const group = arcadeGroupOf(type);
  return group === "joulz" ? (ROOM_GROUP_OF.get(type) ?? null) : group;
}

/** True when the registry has this id. */
export function isRegisteredType(type: string): type is PuzzleType {
  return Object.prototype.hasOwnProperty.call(PUZZLE_REGISTRY, type);
}

/** A group's games the registry has and rooms deal (active arcade games), in the group's order. */
export function arcadeGroupTypes(group: ArcadeGroup): PuzzleType[] {
  return activeArcade(arcadeGroupInfo(group).games);
}

/** A room pick's games: the group's, with the Joulz games in their old places (see BEFORE_JOULZ). */
export function roomGroupTypes(group: RoomGroup): PuzzleType[] {
  const games = [...arcadeGroupInfo(group).games];
  for (const [game, home, after] of BEFORE_JOULZ) if (home === group) games.splice(games.indexOf(after) + 1, 0, game);
  return activeArcade(games);
}

function activeArcade(games: readonly string[]): PuzzleType[] {
  return games.filter(
    (t): t is PuzzleType => isRegisteredType(t) && !isRetired(t) && PUZZLE_REGISTRY[t].category === "arcade",
  );
}
