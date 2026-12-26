/**
 * Turntable's (rings) levels beyond Normal (comebacks build 2, 18 Dec 2026; the signed gallery,
 * docs/mockups/retired-return-dec-2026/rings/design.md "Levels"). Plain data only: the phone reads it to draw the
 * level selector; the deal (src/lib/duel/ringsGear.server.ts) reads the trains in src/lib/duel/ringsGear.ts
 * (GEAR_TRAINS), which these settings mirror (turntable-gears-check proves the two the same).
 *
 * Normal is ringsRev 5's four rings with one pinion, par 4. Each level changes the shape of the train, not the clock:
 *   rings    the rings on the plate;
 *   pinions  the small rings (4 positions, so they swing twice as far);
 *   locked   a ring you cannot pick (Expert), only its neighbours move it;
 *   par      every deal's exact fewest turns (breadth-first search over every position);
 *   hint     Easy: the picked ring shows which way its next useful turn goes.
 *
 * These are each level's first train. From ringsRev 7 (26 Dec 2026) a round has one of its level's three or four
 * (GEAR_TRAINS_ALL), all at the same par; Easy's other two have one pinion.
 *
 * Any turn list that puts every jewel on its mark counts, so no level has a single answer: each deal's par is proved.
 */
import type { GameLevels } from "../gameLevels";

export type RingsLevelSettings = { rings: number; pinions: number; locked: boolean; par: number; hint: boolean };

const OPEN = { open: "any turn list that puts every jewel on its mark counts; each deal's par is proved by BFS (turntable-gears-check)" } as const;

export const LEVELS_RINGS: GameLevels<RingsLevelSettings> = {
  levels: {
    easy: { settings: { rings: 3, pinions: 0, locked: false, par: 3, hint: true }, oneSolution: OPEN },
    hard: { settings: { rings: 5, pinions: 2, locked: false, par: 6, hint: false }, oneSolution: OPEN },
    expert: { settings: { rings: 6, pinions: 2, locked: true, par: 8, hint: false }, oneSolution: OPEN },
  },
};

/** Normal's numbers (no registry row): ringsRev 5's four rings with one pinion. */
export const RINGS_NORMAL_SETTINGS: RingsLevelSettings = { rings: 4, pinions: 1, locked: false, par: 4, hint: false };
