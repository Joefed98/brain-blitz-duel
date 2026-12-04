/**
 * Stage 4 PR 4.3: the reveal sequence's one timeline table (the approved gallery's playable reveal, and the puzzle
 * answer reveal's opening beat, approved by Joe on 1 Dec 2026). Pure: every time the arcade reveal and the puzzle beat
 * use is worked out here from the stored score; the components only play it.
 *
 * Arcade reveals (the gallery): the arc starts charging at 200 ms and fills on an ease-out over
 * min(1,400, 600 + score / 200 × 800) ms, holding 140 ms at each tier mark it passes below the score, so the word can
 * land. Each tier arrives as its mark is passed; the score lands with a small settle; the top tier's word pulses; a chip
 * glides in 260 ms after the landing.
 *
 * Puzzle answer reveals (the opening beat, Joe's frames): the same charge with its holds, kept short so the beat adds
 * about 1 s (Joe): the charge and its holds take 550 ms in all (70 ms a hold), the tier word lands at 550 ms and fades
 * from 750 ms, and the arc glides into the verdict row's dial from 750 to 1,050 ms while the board rises.
 */
import { TIERS, type Tier, tierFor } from "@/lib/results/tiers";

export type SequenceSurface = "arcade" | "puzzle";

export const SEQUENCE = {
  arcade: {
    /** The arc starts charging (the screen's own entrance takes the first 200 ms). */
    startMs: 200,
    /** The charge's length before holds: 600 ms, plus up to 800 for a 200. */
    chargeBaseMs: 600,
    chargePerPointMs: 4,
    chargeMaxMs: 1400,
    /** The hold at each tier mark passed below the score. */
    holdMs: 140,
    /** The score's settle (1.03 → 1) as it lands. */
    settleMs: 320,
    /** The chip glides in after the landing. */
    chipAfterMs: 260,
  },
  puzzle: {
    startMs: 0,
    /** The charge and its holds, in all. */
    chargeTotalMs: 550,
    holdMs: 70,
    /** The tier word holds, then fades before the glide crosses the board. */
    tierFadeFromMs: 750,
    tierFadeMs: 100,
    /** The glide into the dial, while the board rises. */
    glideFromMs: 750,
    glideMs: 300,
    endMs: 1050,
  },
  /** The breakdown's bars (PR 4.2): each fills from empty in turn once the score has landed. */
  bars: {
    fillMs: 320,
    staggerMs: 110,
  },
} as const;

/** One tier's arrival on the timeline. */
export interface TierArrival {
  tier: Tier;
  /** When the fill reaches its mark (ms from the reveal's start). */
  at: number;
  /** The arc holds there before going on (a mark below the score). */
  holds: boolean;
}

export interface SequencePlan {
  surface: SequenceSurface;
  score: number;
  /** [time, value] points, linear between them: the fill and the number. */
  points: [number, number][];
  /** The score lands (the charge ends). */
  land: number;
  tiers: TierArrival[];
  /** The highest tier reached (its glow and pulses), or null below 150. */
  top: TierArrival | null;
  /** The puzzle beat's glide (null on arcade reveals). */
  glideFrom: number | null;
  /** Everything settled. */
  end: number;
}

const ease = (p: number) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 3;

/** The plan for a stored score on a surface. */
export function sequencePlan(score: number, surface: SequenceSurface): SequencePlan {
  const s = Math.max(0, Math.min(200, Math.round(score)));
  const marks = TIERS.map((t) => t.at).filter((m) => m <= s);
  const holdsBelow = marks.filter((m) => m < s).length;
  const row = SEQUENCE[surface];
  const holdMs = row.holdMs;
  const chargeMs =
    surface === "arcade"
      ? Math.min(SEQUENCE.arcade.chargeMaxMs, SEQUENCE.arcade.chargeBaseMs + s * SEQUENCE.arcade.chargePerPointMs)
      : SEQUENCE.puzzle.chargeTotalMs - holdsBelow * holdMs;
  const start = row.startMs;
  const points: [number, number][] = [[start, 0]];
  const tiers: TierArrival[] = [];
  let hold = 0;
  let prev = 0;
  const step = 4;
  for (let u = step; u <= chargeMs + step - 1; u += step) {
    const uu = Math.min(u, chargeMs);
    const v = s * ease(uu / chargeMs);
    let t = start + uu + hold;
    for (const m of marks) {
      if (prev < m && v >= m) {
        const tier = tierFor(m)!;
        // The exact moment the fill reaches the mark, between this step and the one before.
        const before = points[points.length - 1]!;
        const at = before[1] === v ? t : before[0] + ((m - before[1]) / (v - before[1])) * (t - before[0]);
        points.push([at, m]);
        const holds = m < s;
        tiers.push({ tier, at, holds });
        if (holds) {
          hold += holdMs;
          t += holdMs;
          points.push([at + holdMs, m]);
        }
      }
    }
    points.push([t, v]);
    prev = v;
  }
  points[points.length - 1]![1] = s;
  const land = points[points.length - 1]![0];
  const top = tiers.length ? tiers[tiers.length - 1]! : null;
  if (surface === "puzzle") {
    return { surface, score: s, points, land, tiers, top, glideFrom: SEQUENCE.puzzle.glideFromMs, end: SEQUENCE.puzzle.endMs };
  }
  const pulses = top ? top.tier.pulses * 480 + top.tier.word.length * 30 + 180 : 0;
  const end = Math.max(land + SEQUENCE.arcade.chipAfterMs + 320, top ? top.at + pulses : 0, land + SEQUENCE.arcade.settleMs);
  return { surface, score: s, points, land, tiers, top, glideFrom: null, end: Math.round(end) };
}

/** The fill and number at time t (ms from the reveal's start), whole numbers. */
export function valueAt(plan: SequencePlan, t: number): number {
  const p = plan.points;
  if (t <= p[0]![0]) return 0;
  for (let i = 1; i < p.length; i++) {
    const [t1, v1] = p[i]!;
    if (t <= t1) {
      const [t0, v0] = p[i - 1]!;
      return Math.round(t1 === t0 ? v1 : v0 + ((v1 - v0) * (t - t0)) / (t1 - t0));
    }
  }
  return plan.score;
}

/** The highest tier arrived by time t, or null. */
export function tierAt(plan: SequencePlan, t: number): TierArrival | null {
  let got: TierArrival | null = null;
  for (const x of plan.tiers) if (x.at <= t) got = x;
  return got;
}
