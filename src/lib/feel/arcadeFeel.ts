/**
 * The canvas pilots' feel (lane C, PR C1, 29 Nov 2026; presentation only). Each pilot game's existing success moments
 * (its effect spec's events, by kind) may add a hit-stop and a burst of the new particles. The rules read the state
 * the moment fired on, structurally (no game code imported), and never write it. Only on a live board (live.ts).
 */
import type { ArcadeFxKind } from "@/lib/arcade/arcadeFx.renderer";
import type { HitStop } from "./hitStop";
import type { FeelPilotGame } from "./pilot";

/** The new particle shapes: a spark streaks along its flight and fades; a shard tumbles and falls. */
export type FeelParticle = "spark" | "shard";

export interface FeelMoment {
  /** The counter's new value and its rise this frame, and the moment's text (if any). */
  count: number;
  delta: number;
  label: string | null;
}

export interface FeelRule {
  /** A hold on this moment, or a function deciding from the state (null: none). */
  hitStop?: HitStop | ((state: Record<string, unknown>, moment: FeelMoment) => HitStop | null);
  /** Extra particles from the moment's place (full effects; reduced effects take half, reduced motion none). */
  burst?: { shape: FeelParticle; n: number };
}

const num = (s: Record<string, unknown>, key: string): number => (typeof s[key] === "number" ? (s[key] as number) : 0);

export const ARCADE_FEEL: Readonly<Partial<Record<FeelPilotGame, Partial<Record<ArcadeFxKind, FeelRule>>>>> = {
  // Breaker: a row cleared holds, the whole wall holds longer; power-ups and Fireballs spark.
  breaker: {
    perfect: { burst: { shape: "spark", n: 6 } },
    clear: { hitStop: "big", burst: { shape: "shard", n: 10 } },
    final: { hitStop: "huge", burst: { shape: "spark", n: 14 } },
  },
  // Gemstone: a long cascade (5 steps) or a Jackpot set off holds; every cascade banner sparks.
  matchup: {
    combo: {
      hitStop: (s, m) => (m.label === "JACKPOT!" || num(s, "lastSteps") >= 5 ? "big" : null),
      burst: { shape: "spark", n: 8 },
    },
    perfect: { burst: { shape: "spark", n: 6 } },
    final: { hitStop: "huge", burst: { shape: "spark", n: 14 } },
  },
  // High Rise: every fifth perfect drop in a row holds; perfect drops spark; every 10 floors sheds shards.
  skyline: {
    perfect: { burst: { shape: "spark", n: 6 } },
    combo: { hitStop: (_s, m) => (m.count % 5 === 0 ? "big" : null), burst: { shape: "spark", n: 8 } },
    streak: { burst: { shape: "shard", n: 8 } },
  },
  // Summit: a peak cleared holds, a run reaching 10 holds; each card of a run of 5 or more sparks; the clear holds longest.
  tripeaks: {
    combo: {
      hitStop: (s) => (num(s, "run") === 10 ? "big" : null),
      burst: { shape: "spark", n: 5 },
    },
    perfect: { hitStop: "big", burst: { shape: "shard", n: 10 } },
    final: { hitStop: "huge", burst: { shape: "spark", n: 14 } },
  },
};

/** The feel rule for one game's moment, if it has one. */
export function arcadeFeelRule(game: string, kind: ArcadeFxKind): FeelRule | null {
  return (ARCADE_FEEL as Record<string, Partial<Record<ArcadeFxKind, FeelRule>> | undefined>)[game]?.[kind] ?? null;
}

/** The hold a rule asks for on this moment (null: none). */
export function feelHitStop(rule: FeelRule | null, state: object, moment: FeelMoment): HitStop | null {
  const h = rule?.hitStop;
  if (!h) return null;
  return typeof h === "function" ? h(state as Record<string, unknown>, moment) : h;
}
