/**
 * What a level changes, in plain words, for a game's intro and "?" help (16 Nov 2026). Shown only when the round's
 * dealt level isn't Normal (`levelNote(type, puzzleLevel(puzzle))`); Normal shows exactly the game's own text. Plain
 * data, no game imports, so the intro and the help can read it. A family session adds its game's lines here.
 */
import { NORMAL, type Level } from "./levels";

export const LEVEL_NOTES: Partial<Record<string, Partial<Record<Exclude<Level, "normal">, string>>>> = {
  puckrush: {
    easy: "Easy: a slower, smaller keeper that reacts later, no pillars or bar, and 8 goals to score.",
    hard: "Hard: a quicker keeper with more reach, and a pillar and a sliding bar together on every serve.",
    expert: "Expert: the quickest keeper, two pillars, a bar sliding across the middle, and 12 goals to score.",
  },
  vertigo: {
    easy: "Easy: a wide, slower course with gentle turns, few weak tiles and no sliding platforms, and the widest short roads.",
    hard: "Hard: a narrower, quicker course with sharper turns, two sliding platforms and tiles in a turn.",
    expert: "Expert: the narrowest and quickest course, the sharpest turns, the most weak tiles, the longest gap and three splits.",
  },
  fragile: {
    easy: "Easy: 14 slower globes, a wide ring that barely moves, and three kept up is a juggle.",
    hard: "Hard: 22 globes, five to keep up for a juggle, a quicker ring, and a gold globe fades after 5 seconds.",
    expert: "Expert: 25 globes, the narrowest ring at its quickest, and five banded globes that fall faster.",
  },
  bringdown: {
    easy: "Easy: small blocks, slow rocking towers, three charges and only two homes.",
    hard: "Hard: bigger blocks, a wide gap in each, steel towers no charge will start, and falls that rock two at once.",
    expert: "Expert: up to 13 towers a block, more steel, the quickest rings, and a home just past a near tower.",
  },
  outpost: {
    easy: "Easy: six waves of grunts and runners, one road at a time.",
    hard: "Hard: ten waves on both roads, with armour and flyers that ignore the road.",
    expert: "Expert: twelve faster waves, shielded raiders, and a branch that misses the junction.",
  },
  stampede: {
    easy: "Easy: the count over your squad shows what each split would make, and the walls ask for less.",
    hard: "Hard: lines that slide, some rows of three gates, traps right behind a gate and taller walls.",
    expert: "Expert: gates up to ×4, more sliding lines and rows of three, more traps right behind a gate and the tallest walls.",
  },
  curling: {
    easy: "Easy: the three red stones, two in the house and one thrown, stop further from the centre, and your stone’s whole path is shown.",
    hard: "Hard: the three red stones, two in the house and one thrown, stop closer to the centre.",
    expert: "Expert: the three red stones, two in the house and one thrown, stop the closest, with no pale blue part on the power bar and no dots.",
  },
  racing: {
    easy: "Easy: a wider track, a lower par pace, the gravel keeps 80 % of your speed, and braking points are painted before each sharp corner.",
    hard: "Hard: every km/h under the par pace costs more, the gravel keeps only 60 % of your speed and the tyre walls are closer.",
    expert: "Expert: tighter hairpins (Ridge Loop keeps its own), every km/h under par costs even more, the gravel keeps half your speed, the walls are closer, and only the corner speed signs help (no braking boards or racing line).",
  },
};

/**
 * Apex's levels on racingRev 5 (D6, 27 Nov 2026; docs/arcade-standard/racing.md "D6 levels"): the road narrows a level
 * up and the gravel keeps less of your speed (80 / 50 / 35 %); a racingRev 4 round keeps LEVEL_NOTES.racing above.
 */
export const RACING_D6_NOTES: Readonly<Record<Exclude<Level, "normal">, string>> = {
  easy: "Easy: a wider road, a lower par pace, the gravel keeps 80 % of your speed, and braking points are painted before each sharp corner.",
  hard: "Hard: a narrower road with the tyre walls closer, every km/h under the par pace costs more, and the gravel keeps half your speed.",
  expert: "Expert: the narrowest road, tighter hairpins (Ridge Loop keeps its own), every km/h under par costs even more, the gravel keeps about a third of your speed, and only the corner speed signs help (no braking boards or racing line).",
};

/** Apex's levels on racingRev 6 (22 Dec 2026): racingRev 5's roads, ranked by finish time (no par pace). */
export const RACING_V6_NOTES: Readonly<Record<Exclude<Level, "normal">, string>> = {
  easy: "Easy: a wider road and lane, the gravel keeps 80 % of your speed, and braking points are painted before each sharp corner.",
  hard: "Hard: a narrower road and lane, and the gravel keeps half your speed.",
  expert: "Expert: the narrowest road and lane, tighter hairpins (Ridge Loop keeps its own), the gravel keeps about a third of your speed, and only the corner speed signs help (no braking boards or racing line).",
};

/** The line for a game at a level, or null (Normal, or a game with no note). */
export function levelNote(type: string, level: Level): string | null {
  if (level === NORMAL) return null;
  return LEVEL_NOTES[type]?.[level as Exclude<Level, "normal">] ?? null;
}
