/** Standard entry for the new stamp. The old roster and its proofs stay
 * intact until the revision lines listed in the audit are approved. */
import { HOVER_PITCH_SPEC, HP_BEST, HP_LIMIT, HP_SPLIT, hoverPitchGameFor, hoverPitchParts } from "../../../src/lib/arcade/hoverPitch";
import { HOVER16_DEALS } from "../../../src/lib/duel/hoverDealV16.server";
import { pitchLine } from "../../hoverPitch-pilot";
import type { StdEntry } from "../entry";

const game = hoverPitchGameFor();
const flown = (v: number) => {
  const s = game.init(1);
  return { ...s, acted: 1, tick: HP_LIMIT, distance: Math.ceil(s.course.len * v / 100), ended: v >= 100 ? 1 : 2 };
};

export const entry: StdEntry = {
  type: "hover",
  field: HOVER_PITCH_SPEC.field,
  rev: HOVER_PITCH_SPEC.rev,
  spec: HOVER_PITCH_SPEC,
  parts: HOVER_PITCH_SPEC.parts,
  liveSpec: true,
  perfect: () => (["easy", "normal", "hard", "expert"] as const).map((level) => {
    const seed = HOVER16_DEALS[level][0]!;
    const flight = pitchLine(seed, level);
    if (!flight || flight.result.flagged) throw new Error(`Missing verified line for ${level} ${seed}`);
    const { score, parts } = flight.result;
    return {
      label: `${level} ${seed}, clean gate exits`, score,
      parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
      partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
    };
  }),
  played: () => [{ label: "first press", score: game.score({ ...game.init(1), acted: 1 }), want: 1 }],
  idle: () => [{ label: "idle", score: game.score(game.init(1)) }],
  help: { terms: ["finish line", "50 s", "0.8 s", "90 s"] },
  core: { fullAt: 100, at: flown, parts: hoverPitchParts },
  extra(ok) {
    for (let n = 0; n <= 50; n++) {
      const tick = HP_BEST + HP_SPLIT * n;
      ok(game.score({ ...flown(100), tick }) === 200 - n, `Hover 17: exact time score at tick ${tick}`);
    }
    ok(game.score({ ...flown(40), right: 18, clean: 17, narrows: 4, picked: 1 }) === 60, "Hover 17: progress only before the finish");
  },
};
