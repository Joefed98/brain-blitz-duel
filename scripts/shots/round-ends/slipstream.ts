/**
 * Slipstream's round ends by real play on slipstreamRev 2, as the input log. The win is the oracle's own race. The loss is
 * a race nobody rides: he rolls round and comes in behind the rest, for 0. Any touch at all scores 150 or more, because
 * the slowest race there is still crosses the line inside the clock, so a played race is always a win and there is no
 * `loss-clock` here: running out of time cannot be played, so the compare tool asks for that finish. Mid-play is the
 * signed moment: eleven metres before the bell's line, the pack in front.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SS_INPUT_RIDE, SS_LAP, SS_M, slipstreamGameFor, slipstreamStep, type SlipstreamState } from "../../../src/lib/arcade/slipstream";
import { ORACLE_PLANS, slipstreamOracleEvents, slipstreamRider } from "../../slipstream-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import { driveOn } from "./drive";
import type { Recipes } from "./recipe";

type Level = Parameters<typeof slipstreamGameFor>[0];
const deal = (p: FullPuzzle) => p as unknown as { seed: number; level?: Level };
const race = (p: FullPuzzle): AuditInput => ({ events: slipstreamOracleEvents(deal(p).seed, deal(p).level, ORACLE_PLANS, 2).events });

/** In the pack, then out for the signed places on the track: coming to the bell's line, and on the straight past it with the bell in sight. */
const toBell = (past: number) => (ctx: DriverCtx) =>
  driveOn<SlipstreamState>(ctx, "__DUELZ_SLIPSTREAM_STATE__", (s) => slipstreamStep(s, null), (from) => {
    const ride = slipstreamRider({ ...ORACLE_PLANS[0]!, finalM: 60, jumpE: 990, bridgeE: 40, bridgeM: 45, swoop: 0, cover: 0 }), events: ArcadeInputEvent[] = [];
    let s = from;
    while (!s.ended && s.pos < 2 * SS_LAP + past * SS_M) {
      const r = ride(s), e = r.sprint !== s.sprint || r.lane !== s.lane ? { t: s.tick + 1, k: SS_INPUT_RIDE, a: r.sprint, b: r.lane, c: 0, d: 0 } : null;
      if (e) events.push(e);
      s = slipstreamStep(s, e);
    }
    return { events, tick: s.tick };
  });

export default {
  easy: { level: "easy", play: toBell(-11.5) },
  expert: { level: "expert", play: toBell(9) },
  win: { audit: race },
  "loss-outsprinted": { audit: () => ({ events: [] }) },
} satisfies Recipes;
