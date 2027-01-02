/**
 * arcade-standard-check's entry for `curling` (see ./entry.ts): curlRev 8 (26 Dec 2026, four stones) is the dealt stamp
 * (scripts/arcade-b/curling.ts); curlRev 7 (23 Dec 2026, one flowing delivery) is
 * still proved on its own (scripts/sports-controls/curling.ts), as is curlRev 6 (scripts/sports-gameplay/curling.ts); everything below about curlRev 5 is still asserted on it. What it said: Curl Champ curlRev 5 (the signed Sports redesign, Dec 2026;
 * curlRev 4 since 3 Nov 2026; docs/arcade-standard/curling.md). Stones 150 (closeness of every stone nearer the button than
 * every red, a straight line full at curlCoreFullFor: 95 points, 60 on Easy) + Takeouts 50 (every red of the end out of the
 * house at the end, the thrown reds too, shared evenly) = 200; the red ring and holding shot are cut. Perfect runs are the
 * curlRev 5 bank's witnesses through the server's replay on curlRev 5.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { witnessRaw, type WitnessV2 } from "../curling-bank";
import { curlingGameFor, curlingStdParts, CURLING_REV_V5 as CURLING_REV, CURLING_REV_V4, CURLING_STD_SPEC_V5 as CURLING_STD_SPEC, CURLING_STONES, CURL_STONE_PTS, CURL_V4_CORE_FULL, CURL_V5_TAKEOUT_PTS, curlInHouse, type CurlingState } from "../../src/lib/arcade/curling";
import { replayCurlingRun } from "../../src/lib/duel/curling";
import { CURLING_BANK_V5 } from "../../src/lib/duel/curlingBankV5.server";
import { proof as bar } from "../sports-gameplay/curling";
import { proof as delivery } from "../sports-controls/curling";
import { proof as four } from "../arcade-b/curling";
import { proof } from "../sports-feel/curling";
import { gameplay as aim } from "../arcade-difficulty/proofs/curling";
import { gameplayEntry } from "../sports-gameplay/entry";
import type { StdEntry } from "./entry";

const game = curlingGameFor(CURLING_REV);
const SEED = CURLING_BANK_V5[0]!;
// The fixture holds each sheet's throw plan; witnessRaw plays it into the log the phone would send.
const witness: Record<string, string> = Object.fromEntries(
  (JSON.parse(readFileSync(new URL("../fixtures/curling-witness-v5.json", import.meta.url), "utf8")) as WitnessV2[]).map((w) => [String(w.seed), witnessRaw(w, CURLING_REV)]),
);
const record = (s: CurlingState) => Object.fromEntries((curlingStdParts(s) ?? []).map((p) => [p.key, p.points]));

/** A built final state: the reds as dealt (none thrown, so none out), `pts` per throw as given. */
function final(pts: number[]): CurlingState {
  return { ...game.init(SEED), acted: 1, over: 1, thrown: CURLING_STONES, pts, four: pts.map(() => 0) };
}
const zeros = () => Array.from({ length: CURLING_STONES }, () => 0);

const before: StdEntry = {
  type: "curling",
  field: "curlRev",
  rev: CURLING_REV,
  before: CURLING_REV_V4,
  parts: CURLING_STD_SPEC.parts,
  spec: CURLING_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    CURLING_BANK_V5.map((seed) => {
      const run = replayCurlingRun(seed, witness[String(seed)] ?? "", CURLING_REV);
      return { label: `bank sheet ${seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) };
    }),
  played: () => [{ label: "a built state that threw eight stones and earned nothing", score: game.score(final(zeros())), want: 1 }],
  idle: () => [{ label: "an untouched run to the buzzer", score: (() => {
    let s = game.init(SEED);
    while (!game.isOver(s)) s = game.step(s, null);
    return game.score(s);
  })() }],
  // The core's measure is the stones' closeness points (15 a stone on the button), full at 95 on Normal.
  core: {
    fullAt: CURL_V4_CORE_FULL,
    at: (v: number) => final(Array.from({ length: CURLING_STONES }, (_, i) => Math.max(0, Math.min(CURL_STONE_PTS, v - i * CURL_STONE_PTS)))),
    parts: (s: any) => curlingStdParts(s),
  },
  older: () => curlingStdParts({ ...game.init(SEED), rev: 0 }) === null,
  extra(ok) {
    const keys = (s: CurlingState) => (curlingStdParts(s) ?? []).map((p) => p.key).join(" ");
    ok(keys(final(zeros())) === "core takeouts", "curling: curlRev 5 has two parts, Stones and Takeouts (red ring and holding shot cut)");
    const part = (s: CurlingState, k: string) => curlingStdParts(s)!.find((p) => p.key === k)!.points;
    ok(part(final(zeros()), "takeouts") === 0, "curling: reds as dealt, none thrown: takeouts 0");
    const s0 = final(zeros());
    const n = s0.theirs;
    for (let k = 0; k <= n; k++) {
      // Every red thrown (none waiting) and the first k knocked out of play; a red still in play counts out only off the house.
      const s = { ...s0, live: s0.live.map((v, i) => (i < k ? 0 : i < n ? 1 : v)), wait: s0.wait?.map(() => 0) } as CurlingState;
      let out = 0;
      for (let i = 0; i < n; i++) if (!s.live[i] || !curlInHouse(s.x[i]!, s.y[i]!)) out++;
      const want = Math.floor((CURL_V5_TAKEOUT_PTS * out) / Math.max(1, n));
      ok(part(s, "takeouts") === want, `curling: ${out} of ${n} reds out → takeouts ${want}`);
    }
    ok(part({ ...s0, live: s0.live.map((v, i) => (i < n ? 0 : v)), wait: s0.wait?.map(() => 0) } as CurlingState, "takeouts") === CURL_V5_TAKEOUT_PTS, "curling: every red out → takeouts 50");
  },
};

/** curlRev 10 (2 Jan 2027, the difficulty pass): four stones at 35 and the final house 60; curlRev 9's and older assertions all still run. */
export const entry: StdEntry = gameplayEntry(aim, gameplayEntry(proof, gameplayEntry(four, gameplayEntry(delivery, gameplayEntry(bar, before)))));
