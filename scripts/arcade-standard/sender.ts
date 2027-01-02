/**
 * arcade-standard-check's entry for `sender` (Return to Sender, Action; docs/arcade-standard/sender.md): senderRev 3 (1 Jan 2027, one at a
 * time): ships sunk by their own missiles 100 on a straight line, ships sunk 60, 20 for two full houses and 20 for the city kept whole, for
 * clearing every wave. Perfect runs are the deal's own winning logs at every level through the server replay (sender-blink-check replays
 * every one). senderRev 1 and 2 (ships 130, to sender 50, city 20) are sender-check's and sender-polish-check's.
 */
import { senderVolleyGameFor } from "../../src/lib/arcade/sender";
import { VOLLEY_STD_SPEC, volleyInit, volleyStdParts, type VolleyState } from "../../src/lib/arcade/senderVolley";
import { replaySenderRun } from "../../src/lib/duel/sender";
import { SENDER_VOLLEY_DEALS } from "../../src/lib/duel/senderVolleyDeal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { volleyWin } from "../sender-volley-runs";
import type { StdEntry } from "./entry";

const rec = (s: VolleyState) => Object.fromEntries(volleyStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: VolleyState) => Object.fromEntries(volleyStdParts(s).map((p) => [p.key, p.max]));
const game = senderVolleyGameFor("normal");
const fresh = volleyInit(3, "normal");
const total = fresh.plan.ships;
/** A run that sent `home` ships their own missiles and sank no others, with no full house, and lost the city. */
const sent = (home: number, over: Partial<VolleyState> = {}): VolleyState => ({ ...fresh, acted: 1, tick: 1200, sunk: home, returned: home, domes: [0, 0, 0], ended: 2, endTick: 1200, ...over });

export const entry: StdEntry = {
  type: "sender",
  field: "senderRev",
  rev: 3,
  parts: VOLLEY_STD_SPEC.parts,
  spec: VOLLEY_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.map((level) => {
      const seed = SENDER_VOLLEY_DEALS[level][0]!;
      const r = replaySenderRun(seed, volleyWin(seed, level).answer, level, undefined, 3);
      return { label: `${level} seed ${seed}'s winning run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state as VolleyState), partMaxes: maxes(r.state as VolleyState) };
    }),
  played: () => [{ label: "a well opened, and nothing sunk", score: game.score(sent(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: game.score(volleyInit(12, "normal")) }],
  help: { terms: ["ship", "own", "Full house", "City"] },
  // A ship sunk by its own missile also counts under Ships; the line is measured with that left out.
  core: { fullAt: total, at: (v) => sent(Math.max(0, Math.min(total, Math.round(v))), { sunk: 0 }), parts: volleyStdParts },
  extra(ok) {
    const cleared = sent(total, { ended: 1, domes: [2, 2, 2], full: 2 });
    ok(game.score(cleared) === 200, "sender: every ship by its own missile, two full houses and the city whole are 200");
    ok(game.score({ ...cleared, returned: 0, full: 0 }) === 80, "sender: clearing it with nothing returned to sender is 80");
    ok(game.score({ ...cleared, full: 1 }) === 190 && game.score({ ...cleared, full: 5 }) === 200, "sender: a full house is worth 10, and two are all that pay");
    ok(rec({ ...cleared, domes: [2, 1, 2] }).city! < 20 && rec({ ...cleared, ended: 3 }).city === 0, "sender: a cracked dome costs, and the city pays only for clearing every wave");
  },
};
