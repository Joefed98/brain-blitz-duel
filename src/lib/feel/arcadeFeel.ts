/**
 * The canvas pilots' feel (lane C, PR C1, 29 Nov 2026; presentation only). Each pilot game's existing success moments
 * (its effect spec's events, by kind) add a burst of the new particles; their flash, rings and shake are unchanged.
 * The hit-stop is not here: it holds only on a run's end (runEnd.ts; Joe's review of 29 Nov 2026). Only on a live
 * board (live.ts).
 */
import type { ArcadeFxKind } from "@/lib/arcade/arcadeFx.renderer";
import type { FeelPilotGame } from "./pilot";

/** The new particle shapes: a spark streaks along its flight and fades; a shard tumbles and falls. */
export type FeelParticle = "spark" | "shard";

export interface FeelRule {
  /** Extra particles from the moment's place (full effects; reduced effects take half, reduced motion none). */
  burst?: { shape: FeelParticle; n: number };
}

export const ARCADE_FEEL: Readonly<Partial<Record<FeelPilotGame, Partial<Record<ArcadeFxKind, FeelRule>>>>> = {
  // Breaker: power-ups and Fireballs spark, a row cleared sheds shards, the wall cleared sparks.
  breaker: {
    perfect: { burst: { shape: "spark", n: 6 } },
    clear: { burst: { shape: "shard", n: 10 } },
    final: { burst: { shape: "spark", n: 14 } },
  },
  // Gemstone: every cascade banner, long line and Jackpot sparks; par smashed sparks more.
  matchup: {
    combo: { burst: { shape: "spark", n: 8 } },
    perfect: { burst: { shape: "spark", n: 6 } },
    final: { burst: { shape: "spark", n: 14 } },
  },
  // High Rise: perfect drops and streaks spark; every 10 floors sheds shards.
  skyline: {
    perfect: { burst: { shape: "spark", n: 6 } },
    combo: { burst: { shape: "spark", n: 8 } },
    streak: { burst: { shape: "shard", n: 8 } },
  },
  // Summit: each card of a run of 5 or more sparks; a peak cleared sheds shards; the clear sparks.
  tripeaks: {
    combo: { burst: { shape: "spark", n: 5 } },
    perfect: { burst: { shape: "shard", n: 10 } },
    final: { burst: { shape: "spark", n: 14 } },
  },
};

/** The feel rule for one game's moment, if it has one. */
export function arcadeFeelRule(game: string, kind: ArcadeFxKind): FeelRule | null {
  return (ARCADE_FEEL as Record<string, Partial<Record<ArcadeFxKind, FeelRule>> | undefined>)[game]?.[kind] ?? null;
}
