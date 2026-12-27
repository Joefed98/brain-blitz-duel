/**
 * arcade-standard-check's entry for `sender` (Return to Sender, Action, 27 Dec 2026; docs/arcade-standard/sender.md): senderRev 1,
 * born on the standard: ships 130 on a straight line, ships sunk by their own missiles 50, and 20 for the city kept whole, for
 * clearing every wave. Perfect runs are the oracle's logs on dealt seeds of every level through the server replay (sender-check proves
 * the lists).
 */
import { SENDER_REV, SENDER_STD_SPEC, senderGameFor, senderInit, senderStdParts, type SenderState } from "../../src/lib/arcade/sender";
import { SENDER_DEALS } from "../../src/lib/duel/senderDeal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { senderOracleRun } from "../sender-oracle";
import type { StdEntry } from "./entry";

const rec = (s: SenderState) => Object.fromEntries((senderStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: SenderState) => Object.fromEntries((senderStdParts(s) ?? []).map((p) => [p.key, p.max]));
const game = senderGameFor("normal");
const fresh = senderInit(3, "normal");
const total = fresh.plan.ships;
/** A run that sank `sunk` ships, none by its own missile, and lost the city. */
const sank = (sunk: number, over: Partial<SenderState> = {}): SenderState => ({ ...fresh, acted: 1, tick: 1200, sunk, domes: [0, 0, 0], ended: 2, endTick: 1200, ...over });

export const entry: StdEntry = {
  type: "sender",
  field: "senderRev",
  rev: SENDER_REV,
  parts: SENDER_STD_SPEC.parts,
  spec: SENDER_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.map((level) => {
      const seed = SENDER_DEALS[level][0]!;
      const r = senderOracleRun(seed, level).result;
      return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a well opened, and nothing sunk", score: game.score(sank(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: game.score(senderInit(12, "normal")) }],
  help: { terms: ["ship", "itself", "City"] },
  core: { fullAt: total, at: (v) => sank(Math.max(0, Math.min(total, Math.round(v)))), parts: senderStdParts },
  extra(ok) {
    const cleared = sank(total, { ended: 1, domes: [2, 2, 2], returned: total });
    ok(game.score(cleared) === 200, "sender: every ship by its own fire and the city whole are 200");
    ok(game.score({ ...cleared, returned: 0 }) === 150, "sender: clearing it with nothing returned to sender is 150");
    ok(rec({ ...cleared, domes: [2, 1, 2] }).city! < 20 && rec({ ...cleared, ended: 3 }).city === 0, "sender: a cracked dome costs, and the city pays only for clearing every wave");
  },
};
