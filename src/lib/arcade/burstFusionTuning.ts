/**
 * Fission burstRev 18 (docs/gameplay/games/burst.md): every Trial number, in one place, for Joe's tuning. Plain data only (no
 * imports from the sim). Times are ticks (60 a second), distances px. Changing a number changes what the seeds play like, so
 * re-run `bun scripts/burst18-deal.ts` afterwards; once rooms have dealt the stamp, a change needs the next one.
 */
import type { Level } from "@/lib/levels/levels";

/** An atom's bounce: ordinary, light (higher) or heavy (lower). Its children keep it. */
export const BOUNCE_PLAIN = 0;
export const BOUNCE_LIGHT = 1;
export const BOUNCE_HEAVY = 2;

/** One atom that enters with a wave: its size (0 large, 1 medium, 2 small, 3 tiny) and its bounce. */
export interface FusionSpawn {
  size: number;
  bounce: number;
}
const L = (bounce = BOUNCE_PLAIN): FusionSpawn => ({ size: 0, bounce });
const M = (bounce = BOUNCE_PLAIN): FusionSpawn => ({ size: 1, bounce });
const S = (bounce = BOUNCE_PLAIN): FusionSpawn => ({ size: 2, bounce });

export interface FusionLevel {
  lives: number;
  /** The atoms' size, per cent of the ordinary table (35, 24, 15 and 9 px). */
  sizePct: number;
  /** Waves one to four. */
  waves: readonly (readonly FusionSpawn[])[];
  /** What the boss of wave five splits into at its third hit. */
  bossInto: readonly FusionSpawn[];
  /** Unstable fragments a wave (as many as it can use, if fewer). */
  unstable: number;
  /** Clear speed: all 6 points within `parHit` ticks for each hit the wave holds (never under `parMin`), none at `parZeroPct` per cent of it. */
  parHit: number;
  parMin: number;
  parZeroPct: number;
  /** Accuracy: all 4 points from this share of beams that hit, none at or under `accZero` (per cent). */
  accFull: number;
  accZero: number;
}

export const FUSION_LEVELS: Readonly<Record<Level, FusionLevel>> = {
  easy: {
    lives: 4, sizePct: 125, unstable: 3,
    waves: [[S(), S()], [M()], [M(), S()], [M(), M()]],
    bossInto: [M(), M()],
    parHit: 75, parMin: 420, parZeroPct: 300, accFull: 60, accZero: 20,
  },
  normal: {
    lives: 3, sizePct: 100, unstable: 3,
    waves: [[M()], [L(BOUNCE_LIGHT)], [M(BOUNCE_HEAVY), M()], [L(), S(BOUNCE_LIGHT)]],
    bossInto: [L(), L()],
    parHit: 50, parMin: 510, parZeroPct: 250, accFull: 70, accZero: 30,
  },
  hard: {
    lives: 3, sizePct: 100, unstable: 3,
    waves: [[M(), M(BOUNCE_LIGHT)], [L(BOUNCE_HEAVY)], [L(BOUNCE_LIGHT), M(BOUNCE_HEAVY)], [L(BOUNCE_HEAVY), M(BOUNCE_LIGHT)]],
    bossInto: [L(BOUNCE_LIGHT), L(BOUNCE_HEAVY)],
    parHit: 46, parMin: 450, parZeroPct: 220, accFull: 75, accZero: 40,
  },
  expert: {
    lives: 2, sizePct: 100, unstable: 4,
    waves: [[M(), M(BOUNCE_LIGHT), M(BOUNCE_HEAVY)], [L(BOUNCE_LIGHT), M(BOUNCE_HEAVY)], [L(BOUNCE_HEAVY), M(BOUNCE_LIGHT)], [L(BOUNCE_LIGHT), L(BOUNCE_HEAVY)]],
    bossInto: [L(BOUNCE_LIGHT), L(BOUNCE_HEAVY)],
    parHit: 42, parMin: 450, parZeroPct: 200, accFull: 80, accZero: 50,
  },
};

export const FUSION_TUNING = {
  /** The middle of an atom that splits it evenly, per cent of its radius either side of the centre; outside it, a side hit. */
  centrePct: 34,
  /** A side hit's two children: how fast each goes sideways, and how hard it is kicked up, per cent of an even split's. */
  outerSpeedPct: 125,
  innerSpeedPct: 60,
  outerKickPct: 70,
  innerKickPct: 130,
  /** How high each size's bounce lifts it (its lower edge), per cent of the chamber: ordinary, light and heavy atoms. */
  apexPct: [
    [84, 70, 54, 38],
    [96, 84, 68, 52],
    [58, 48, 38, 28],
  ],
  /** Protection after a lost life or a broken shield. */
  protectTicks: 60,
  /** Between waves. */
  gapTicks: 45,
  /** The boss: how much each unbroken ring adds to its radius, px. */
  ringPx: 6,
} as const;
