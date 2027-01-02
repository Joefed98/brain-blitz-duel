/**
 * What a level changes, in plain words, for a game's intro and "?" help (16 Nov 2026). Shown only when the round's
 * dealt level isn't Normal (`levelNote(type, puzzleLevel(puzzle))`); Normal shows exactly the game's own text. Plain
 * data, no game imports, so the intro and the help can read it. A family session adds its game's lines here.
 */
import { NORMAL, type Level } from "./levels";

export const LEVEL_NOTES: Partial<Record<string, Partial<Record<Exclude<Level, "normal">, string>>>> = {
  puckrush: {
    easy: "Easy: an open table, and a slow keeper that leaves one side wide open.",
    hard: "Hard: a quicker keeper, a pillar from the start, then the sliding bar, then both at once.",
    expert: "Expert: the quickest keeper, two pillars or a wide bar from the start, and all of them from your sixth goal.",
  },
  vertigo: {
    easy: "Easy: a short course, the widest roads, the gentlest corners and the shortest gaps.",
    hard: "Hard: narrower and quicker, more of the hard tests packed closer together, and a low road that bends.",
    expert: "Expert: the longest course, the narrowest roads, the quickest ball, the sharpest corners and the longest gaps.",
  },
  fragile: {
    easy: "Easy: 9 slower globes, a wide ring that barely moves, and three kept up is a juggle.",
    hard: "Hard: 22 globes, five to keep up for a juggle, a quicker ring, and a gold globe fades after five and a half seconds.",
    expert: "Expert: 22 globes, the quickest ring, and three banded globes that fall faster.",
  },
  bringdown: {
    easy: "Easy: small blocks, slow rocking towers, three charges and only two homes.",
    hard: "Hard: bigger blocks, a wide gap in each, steel towers no charge will start, and falls that rock two at once.",
    expert: "Expert: up to 13 towers a block, more steel, the quickest rings, and a home just past a near tower.",
  },
  outpost: {
    easy: "Easy: troops, bikes and tanks, four towers to choose from and the longest pauses.",
    hard: "Hard: shields join them, most waves bring two kinds at once, and enemies are tougher.",
    expert: "Expert: medics heal the rest, every wave brings two or three kinds, and the pauses are shortest.",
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

/** racingRev 7's lines (2 Jan 2027): racingRev 6's road, and how much speed a corner asks for its surge. */
export const RACING_V7_NOTES: Readonly<Record<Exclude<Level, "normal">, string>> = {
  easy: "Easy: a wider road and lane, corners give their surge at a slower speed, the gravel lets go of your tyres sooner, and braking points are painted before each sharp corner.",
  hard: "Hard: a longer race on a narrower road and lane, corners ask for more speed, and gravel sticks to your tyres for longer.",
  expert: "Expert: the longest race on the narrowest road and lane, tighter hairpins (Ridge Loop keeps its own), corners ask for the most speed, gravel and walls cost the most, and only the corner speed signs help (no braking boards or racing line).",
};

/** The line for a game at a level, or null (Normal, or a game with no note). */
export function levelNote(type: string, level: Level): string | null {
  if (level === NORMAL) return null;
  return LEVEL_NOTES[type]?.[level as Exclude<Level, "normal">] ?? null;
}
