/**
 * King of the Hill's stand-in answers (Stage 7, PR 6) for theme-check, no-wrap-check and the review shots, served by
 * scripts/safe-area-harness.tsx from window.__harnessHills: a game's hill at its widest (16-character names, a hidden
 * player, your own best outside the top 5) and the week's kings (yours, a hidden one, a long name).
 */
import { hillRule, hillWeekWindow, ukWeekKey, type HillBoardPage, type HillKing, type HillRow } from "../src/lib/leaderboards/hills";
import { row } from "./leaderboards-fixture";

export interface HarnessHills {
  boards: Record<string, HillBoardPage>;
  kings: HillKing[];
}

/** A 16-character name of wide capitals: the longest a username can be, at about its widest. */
export const WIDE_NAME = "WarMachineMMXXVI";

const hillRow = (rank: number, value: number, i: number, timeMs: number, extra: Parameters<typeof row>[3] = {}): HillRow => ({ ...row(rank, value, i, extra), timeMs });

/** A hill's page for `game` (the week of the moment it is drawn). */
export function hillPageFixture(game: string, opts: { empty?: boolean; hiddenKing?: boolean; meInside?: boolean } = {}): HillBoardPage {
  const week = ukWeekKey(Date.now());
  const top: HillRow[] = opts.empty
    ? []
    : [
        // The widest 16-character name we know of on the king's card and in the first row (Joe: names shrink to fit).
        hillRow(1, 196, 0, 48_000, opts.hiddenKing ? { hidden: true } : { name: WIDE_NAME }),
        hillRow(2, 196, 1, 53_000),
        hillRow(3, 194, 2, 39_000, { hidden: !opts.hiddenKing }),
        hillRow(4, 188, 3, 62_000, opts.meInside ? { isMe: true, name: "Electromagnetic9" } : {}),
        hillRow(5, 185, 4, 59_000),
      ];
  const me = opts.empty ? null : opts.meInside ? top[3]! : hillRow(14, 171, 5, 71_000, { isMe: true });
  return { game, week, closesAt: hillWeekWindow(week).closesAt, rule: hillRule(game), top, me, total: opts.empty ? 0 : 38 };
}

/** The week's kings: yours, a hidden one and long names. */
export function hillKingsFixture(): HillKing[] {
  return [
    { game: "wordsmith", row: hillRow(1, 196, 0, 48_000) },
    { game: "tilegrid", row: hillRow(1, 190, 1, 51_000, { isMe: true }) },
    { game: "balance", row: hillRow(1, 188, 2, 40_000, { hidden: true }) },
    { game: "target", row: hillRow(1, 194, 3, 40_000) },
    { game: "snake", row: hillRow(1, 200, 3, 90_000) },
    { game: "tubes", row: hillRow(1, 177, 4, 64_000) },
    { game: "pool", row: hillRow(1, 182, 1, 70_000) },
    { game: "matchup", row: hillRow(1, 160, 5, 90_000) },
    { game: "blockfall", row: hillRow(1, 199, 2, 90_000) },
  ];
}

export function hillsFixture(): HarnessHills {
  return {
    boards: { tubes: hillPageFixture("tubes"), sudoku: { ...hillPageFixture("sudoku"), tried: true }, pool: hillPageFixture("pool", { hiddenKing: true, meInside: true }), tilt: hillPageFixture("tilt", { empty: true }) },
    kings: hillKingsFixture(),
  };
}
