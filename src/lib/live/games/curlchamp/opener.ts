/**
 * The opening stone (docs/gameplay/games/curling.md, "Live"): both players throw one at the same moment, each on clear ice of
 * their own, and neither phone shows the other's until both have stopped. The nearer to the centre chooses who throws first.
 *
 *  - A stone not let go in time, or out of play, loses to one that is in play.
 *  - Exactly level (or both failed): thrown again. Level again: a seeded toss.
 *  - No choice made in time: the winner throws second, and so has the first end's last stone.
 */
import { rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { curlDist, type CurlingState } from "@/lib/arcade/curling";
import type { OpenerSpec } from "../opener";
import { CURL_ICE_V7, CURL_OPENER_END, handsOff, sheetAtRest, sheetSums, type CurlIce } from "./sheet";
import { CURL_CHAMP_LIVE_TUNING, type CurlChampLiveTuning } from "./tuning";

/** Input kind 5: the opener's winner chooses. a = 0 to throw first, 1 to throw second and have the first end's last stone. */
export const CURL_CHAMP_INPUT_ORDER = 5;

export interface CurlOpener {
  tick: number;
  seed: number;
  /** The tick this try begins after, and the tries before it. */
  since: number;
  retakes: number;
  sheets: readonly CurlingState[];
  /** Each seat's stone: 0 not let go, 1 on its way, 2 at rest (or never thrown). */
  stage: readonly number[];
  /** How far each stopped from the centre, units (-1: failed), once a try is settled. */
  last: readonly number[] | null;
  /** Who won it, and the tick it was settled on. */
  winner: number | null;
  wonAt: number;
  first: number | null;
}

const fresh = (ice: CurlIce, seed: number, since: number, retakes: number, last: CurlOpener["last"]): Omit<CurlOpener, "tick"> => ({
  seed, since, retakes, sheets: openerSheets(ice, seed, retakes), stage: [0, 0], last, winner: null, wonAt: 0, first: null,
});

/** A sheet each: clear on curlRev 7 (numbered apart, as rev 1 has them), and with the same frost for both on curlRev 9. */
function openerSheets(ice: CurlIce, seed: number, retakes: number): CurlingState[] {
  return [0, 1].map((seat) => ice.clear(seed, null, ice === CURL_ICE_V7 ? seat : CURL_OPENER_END + retakes));
}

export function curlOpener(t: CurlChampLiveTuning = CURL_CHAMP_LIVE_TUNING, ice: CurlIce = CURL_ICE_V7): OpenerSpec<CurlOpener> {
  const window = t.openerSeconds * 60 + t.graceTicks;
  const showTicks = t.showSeconds * 60;
  const chooseTicks = t.chooseSeconds * 60;
  const settled = (s: CurlOpener): CurlOpener => {
    const last = s.sheets.map((sheet, i) => (sheet.live[0] && s.stage[i] === 2 ? curlDist(sheet.x[0]!, sheet.y[0]!) : -1));
    const [a, b] = [last[0]!, last[1]!];
    const level = a === b;
    if (level && s.retakes < t.openerRetakes) return { ...fresh(ice, s.seed, s.tick + showTicks, s.retakes + 1, last), tick: s.tick };
    const winner = level ? rngBelow((s.seed ^ 0x70552a11) | 0, 2).value : b < 0 || (a >= 0 && a < b) ? 0 : 1;
    return { ...s, last, winner, wonAt: s.tick };
  };
  return {
    maxTicks: (t.openerRetakes + 1) * (window + ice.slideTicks + ice.travelCap + 2) + t.openerRetakes * showTicks + chooseTicks,
    showTicks,
    init: (seed) => ({ ...fresh(ice, seed, 0, 0, null), tick: 0 }),
    step: (s, inputs) => {
      const tick = s.tick + 1;
      if (tick <= s.since || s.first !== null) return { ...s, tick };
      if (s.winner !== null) {
        const said = inputs[s.winner];
        const second = said?.k === CURL_CHAMP_INPUT_ORDER ? said.a === 1 : tick - s.wonAt >= chooseTicks ? true : null;
        return { ...s, tick, first: second === null ? null : second ? 1 - s.winner : s.winner };
      }
      const late = tick - s.since >= window;
      const stage = [...s.stage];
      const sheets = s.sheets.map((sheet, i) => {
        if (stage[i] === 2) return sheet;
        const next = ice.step(sheet, (inputs[i] ?? null) as ArcadeInputEvent | null);
        if (stage[i] === 0) stage[i] = !sheetAtRest(next) ? 1 : late ? 2 : 0;
        else if (sheetAtRest(next)) stage[i] = 2;
        return stage[i] === 2 ? handsOff(next) : next;
      });
      const now = { ...s, tick, sheets, stage };
      return stage.every((at) => at === 2) ? settled(now) : now;
    },
    first: (s) => s.first,
    sums: (s) => [s.since, s.retakes, s.winner ?? -1, s.wonAt, s.first ?? -1, ...s.stage, ...s.sheets.flatMap(sheetSums)],
    since: (s) => s.since,
    // Until both stones have stopped: a stone still sliding can be brushed, and should not be brushed to beat one already seen.
    sealed: (s) => s.winner === null && s.first === null,
  };
}
