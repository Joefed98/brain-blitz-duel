/** A player of live Curl Champ on a phone of its own, throwing a match worked out beforehand (live-curlchamp-plans.ts): the rival in the screen check's page, both players in the TV's. */
import { CURL_INPUT_THROW, curlCall } from "../src/lib/arcade/curling";
import type { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import type { CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { ghostShow } from "../src/lib/live/games/curlchamp/look";
import { CURL_CHAMP_INPUT_ORDER } from "../src/lib/live/games/curlchamp/opener";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "../src/lib/live/games/curlchamp/tuning";
import type { PlannedStone } from "./live-curlchamp-plans";

/** Which of its stones a seat is at: 0 the opening one. Null while it has none to throw. */
export function stoneOf(s: CurlChampLiveState, seat: number): { n: number; waited: number } | null {
  const { opener: o, play } = s;
  if (!s.openedAt) return o.winner === null && o.stage[seat] === 0 && s.tick > o.since ? { n: 0, waited: o.tick - o.since } : null;
  const { table } = play;
  if (play.turn !== seat || play.moving || table.clearAt || table.over || s.tick <= s.openedAt) return null;
  return { n: 1 + (table.extras ? T.stones * T.ends + table.extras - 1 : table.ends * T.stones + T.stones - table.left[seat]!), waited: play.tick - play.since };
}

/** Called on every frame; what it gives back (its aim, shown as it is found) is to be sent. */
export function plannedHand(phone: FieldPhone<CurlChampLiveState>, seat: number, stones: () => readonly (PlannedStone | null)[], think: number): (now: number) => FieldClientMessage | null {
  let thrown = "";
  let said = 0;
  return (now: number): FieldClientMessage | null => {
    const s = phone.at(phone.time(now), now);
    if (!s || phone.startsIn(now) > 0) return null;
    const o = s.opener;
    if (!s.openedAt && o.winner === seat && o.first === null && o.tick - o.wonAt > 130) {
      phone.input(CURL_CHAMP_INPUT_ORDER, [1], now);
      return null;
    }
    const at = stoneOf(s, seat);
    const to = at && stones()[at.n];
    if (!at || !to) return null;
    const key = `${at.n}:${o.retakes}`;
    if (thrown !== key && at.waited >= think) {
      thrown = key;
      const { broomX, weight } = curlCall(0, to.x, to.y, to.turn);
      phone.input(CURL_INPUT_THROW, [broomX, 0, weight * 2 + to.turn, 0], now);
      return null;
    }
    // The aim, shown as it is found.
    if (s.openedAt && thrown !== key && now - said >= 150) {
      said = now;
      const k = Math.min(1, at.waited / Math.max(1, think - 90));
      return phone.show(ghostShow(s.play.turns, { startX: 0, x: to.x * k, y: to.y * k, turn: to.turn }), now);
    }
    return null;
  };
}
