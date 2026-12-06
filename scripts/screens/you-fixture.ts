/**
 * Stage 10 PR 10.5's fixtures (4 Dec 2026): a player with nine badges and stars in four families (one game with all
 * three stars and Expert's crown), and a newer one with two badges and one family. Every figure is a stand-in through
 * the screen harness (window.__harnessProfile), drawn by scripts/screens/you-s10.ts and scripts/shots/you-shots.ts.
 */
import { PROFILE_RATED } from "./profile-fixture";
import { ACCOUNT_FIXTURE } from "../theme-screens";

const at = (day: number, hour = 12) => `2026-11-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00.000Z`;
const badge = (slug: string, day: number, hour = 12) => ({ slug, earnedAt: at(day, hour), number: slug === "founding-player" ? 42 : null, seen: true });

/** Nine badges earned (the page shows eight, newest first), two counted badges under way. */
export const YOU_BADGES = {
  account: true,
  earned: [
    badge("founding-player", 10),
    badge("first-win", 11),
    badge("friendly", 11, 13),
    badge("first-star", 12),
    badge("placed", 12, 14),
    badge("daily-habit", 18),
    badge("hot-streak", 20),
    badge("challenger", 22),
    badge("score-attack-champion", 28),
  ],
  card: ["founding-player", "first-win", "placed"],
  title: "rookie",
  unseen: [],
  progress: { "podium-regular": 3, century: 41 },
};

/** Two badges; the row of four is filled with the two nearest. */
export const YOU_BADGES_NEW = {
  account: true,
  earned: [badge("founding-player", 30), badge("first-win", 30, 18)],
  card: ["founding-player"],
  title: "rookie",
  unseen: [],
  progress: { "daily-habit": 5, "hot-streak": 1 },
};

const star = (best: number) => ({ best, star: best >= 175, starScore: best >= 175 ? best : null });

/** Stars in Logic (Box Six with all three and the crown), Word, Retro and Cards & Board: 10 stars. */
export const YOU_PROGRESS = {
  games: {
    sudoku: { easy: star(190), classic: star(184), hard: star(177), expert: star(181) },
    tower: { classic: star(179), expert: star(150) },
    safe: { easy: star(186) },
    nonogram: { classic: star(140) },
    wordsmith: { classic: star(188) },
    tilegrid: { easy: star(195), classic: star(176) },
    breaker: { classic: star(180) },
    freecell: { easy: star(178) },
  },
  stars: 10,
  gems: ["amber"],
  noteSeen: true,
  freshStartAt: null,
};

/** One family started (Word): a single chip. */
export const YOU_PROGRESS_NEW = {
  games: { wordsmith: { classic: star(162) } },
  stars: 0,
  gems: [],
  noteSeen: true,
  freshStartAt: null,
};

export const YOU_RATED = PROFILE_RATED;

/**
 * The card each account has equipped (Joe, 5 Dec 2026: the card at the top shows what players will actually see), served
 * as A1's loadout through the harness's Customise stand-in: the long-standing account in Galaxy with the gold frame, the
 * newer account in a free card art and the plain frame. The long-standing account's name in Gold Leaf, painted through
 * its background (theme-check judges it by its drawn pixels). Not Amethyst until it is redrawn brighter (it measures
 * about 4:1). Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background).
 */
const look = (slots: Record<string, string>) => ({ account: ACCOUNT_FIXTURE, catalogue: [], owned: Object.values(slots), slots });
export const YOU_LOOK = look({ "card-art": "card-art.galaxy", frame: "frame.gold", "name-colour": "name-colour.gold-leaf" });
export const YOU_LOOK_NEW = look({ "card-art": "card-art.circuit", frame: "frame.plain" });
