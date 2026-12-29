/**
 * Ball Tracker on its agreed rules (btRev 12, 22 Dec 2026; docs/gameplay/games/balltrack.md): btRev 11's boards, deals
 * and replay (ballTrackLogic.ts) with no first-Go bonus, speed 30 and changes 20, unfinished by the best Go alone, and a
 * miss that puts the chosen start back with its first wrong cup named. Pure; shared.
 */
import { BTL_CUP_NAMES, BTL_FULL_BY_MS, BTL_TIME_MS, btlBoard, btlSimulate, type BtlDeal, type BtlRun } from "../ballTrackLogic";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";

export const BT_REV_AGREED = 12;

/** Trial values, for Joe's tuning. The boards, marbles and pars are BTL_BOARDS (ballTrackLogic.ts), as the page has them. */
export const BALLTRACK_AGREED = {
  speed: 30,
  /** All at par, falling evenly to 0 at twice par. */
  changes: 20,
  unfinished: 130,
  timeLimitMs: BTL_TIME_MS,
  fullByMs: BTL_FULL_BY_MS,
} as const;

export function usesBallTrackAgreed(p: { type?: string; btRev?: number } | null | undefined): boolean {
  return p?.type === "balltrack" && (p.btRev ?? 0) >= BT_REV_AGREED;
}

export interface BtMiss {
  /** The first marble that lands in the wrong cup, its run, and the cup it should have reached. */
  marble: number;
  run: BtlRun;
  runs: BtlRun[];
  cup: number;
}

/** Where a start first goes wrong, or null when every marble gets home. */
export function btFirstMiss(deal: BtlDeal, cfg: readonly number[]): BtMiss | null {
  const runs = btlSimulate(btlBoard(deal.level), cfg, deal.colours.length);
  const marble = runs.findIndex((r, k) => r.cup !== deal.colours[k]);
  return marble < 0 ? null : { marble, run: runs[marble]!, runs, cup: deal.colours[marble]! };
}

/** The reveal's steps through the first wrong marble: each paddle it passes, then the cup it lands in. */
export function btMissSteps(miss: BtMiss): string[] {
  const colour = BTL_CUP_NAMES[miss.cup];
  return [
    ...miss.run.path.map((s, k) => `Marble ${miss.marble + 1} (${colour}), paddle ${k + 1} of ${miss.run.path.length}: sent ${s.d ? "right" : "left"}`),
    `Marble ${miss.marble + 1} (${colour}) lands in the ${BTL_CUP_NAMES[miss.run.cup]} cup: the first wrong one`,
  ];
}

export const BALLTRACK_AGREED_INTRO = "Get every marble home; bonuses for speed and fewest changes. Up to 200.";

export function ballTrackAgreedInstructions(): PuzzleInstructions {
  return {
    goal: "Set the paddles so every marble finds its cup.",
    how: [
      { action: "Tap a paddle", detail: "to change where it starts." },
      { action: "Press Go:", detail: "the marbles drop one at a time, in the order shown." },
      { action: "Each paddle", detail: "sends a marble its way, then flips." },
      { action: "While marbles run", detail: "the paddles are locked. After a miss you see the first wrong cup, and your start comes back to change.", helpOnly: true },
      { action: "Changes", detail: "are the paddles you set differently from your last Go (at first, from the deal), added up over your Gos. Par is the fewest that can solve it.", helpOnly: true },
      { action: "Undo and Reset", detail: "are free before a Go. They give back nothing a Go has already spent.", helpOnly: true },
      { action: "Linked paddles", detail: "flip together, by a tap or a marble, and count as one change. On Expert one rail crosses another on a bridge.", helpOnly: true },
      { action: "At the buzzer", detail: "a Go already pressed still counts, at the time you pressed it.", helpOnly: true },
      { action: "Levels:", detail: "Easy is 3 marbles, 3 paddles and 2 cups, par 1; Normal 5 marbles, 5 paddles and 3 cups, par 2; Hard 7 marbles and a linked pair, par 3; Expert 9 marbles, 4 cups, two linked pairs and a bridge, par 4. Each is 60 seconds.", helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "every marble home on one Go",
      speed: { max: BALLTRACK_AGREED.speed, fullByS: BALLTRACK_AGREED.fullByMs / 1000 },
      bonuses: [{ label: "Changes", how: "all at par, none at twice par", max: BALLTRACK_AGREED.changes }],
      unfinished: "the most marbles one Go sent home, beyond those the deal sends by itself",
      total: 200,
    }),
  };
}
