/**
 * Vertigo's run summary data (Dec 2026; display only): this player's stored log stepped through the sim (the same steps
 * the server's replay takes) with the Dart's line kept: where it was across the deck at each distance, which stretches
 * were in the air (hops) or boosted, which gems it took and where it went over, if it did. The reveal draws them on the
 * course unrolled into three columns (vertigoSummary.renderer.ts); nothing here is sent or stored.
 */
import { VERTIGO_REV_RACE, VG_BACK, VG_FALL, VG_LAUNCH, vgDealOf, vgGot, vgRouteOf, type VgDeal, type VgState } from "./vertigo";

export interface VgSummaryPoint {
  /** Distance and across (sim units); in the air (a hop); boosting. */
  s: number;
  u: number;
  air: boolean;
  boost: boolean;
  /** vertigoRev 2: the line starts again here (back on a checkpoint). */
  cut?: true;
}

export interface VgSummary {
  state: VgState;
  deal: VgDeal;
  line: VgSummaryPoint[];
  /** Each gem: taken or not. */
  got: boolean[];
  gems: number;
  boosts: number;
  /** 1 through the gate, 2 over the edge, 3 the run's limit. */
  ended: number;
  /** vertigoRev 2: where it went over (across in the shared course's frame). */
  falls?: { s: number; u: number }[];
}

/**
 * The run's line, gathered from the states a replay steps through, in order (`observe` for each, then `finish` with the
 * final state). Fed by the server's own replay (replayVertigoRun's observer), so the summary is the run that was scored.
 */
export function vgSummaryCollector(): { observe: (s: VgState) => void; finish: (s: VgState) => VgSummary } {
  const line: VgSummaryPoint[] = [];
  let lastS = Number.NEGATIVE_INFINITY;
  let cut = false;
  const falls: { s: number; u: number }[] = [];
  const observe = (s: VgState) => {
    if (s.phase === VG_LAUNCH || (s.phase === VG_FALL && s.fallTick < s.tick)) return;
    if (s.rev >= VERTIGO_REV_RACE) {
      if (s.phase === VG_BACK) {
        cut = true;
        return;
      }
      // Across in the shared course's frame: a route's own middle added.
      const u = s.u + (vgRouteOf(vgDealOf(s), s)?.c ?? 0);
      if (s.phase === VG_FALL) falls.push({ s: s.s, u });
      else if (!cut && s.s - lastS < 24 && s.ended === 0) return;
      lastS = s.s;
      line.push({ s: s.s, u, air: s.air > 0, boost: s.boost > 0, ...(cut ? { cut: true as const } : {}) });
      cut = false;
      return;
    }
    // A point every few hundredths of a unit is plenty for a line drawn a few px wide.
    if (s.s - lastS < 24 && s.ended === 0 && s.phase !== VG_FALL) return;
    lastS = s.s;
    line.push({ s: s.s, u: s.u, air: s.air > 0, boost: s.boost > 0 });
  };
  const finish = (s: VgState): VgSummary => {
    const deal = vgDealOf(s);
    return { state: s, deal, line, got: deal.gems.map((_, i) => vgGot(s, i)), gems: s.gems, boosts: s.boosts, ended: s.ended, ...(s.rev >= VERTIGO_REV_RACE ? { falls } : {}) };
  };
  return { observe, finish };
}

/** The headline words: "Through the gate" / "Over the edge" and the boosts. */
export function vgSummaryWords(sum: VgSummary): { title: string; sub: string } {
  const b = `${sum.boosts} ${sum.boosts === 1 ? "boost" : "boosts"}`;
  if (sum.falls) {
    const n = sum.state.falls ?? 0;
    return { title: sum.ended === 1 ? "Through the gate" : "Out of time", sub: `${n ? `${n} ${n === 1 ? "fall" : "falls"}` : "No falls"}, ${b}` };
  }
  if (sum.ended === 1) return { title: "Through the gate", sub: `No falls, ${b}` };
  if (sum.ended === 2) return { title: "Over the edge", sub: b };
  return { title: "Out of time", sub: b };
}
