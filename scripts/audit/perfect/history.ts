/**
 * Diagnose historical generation separately per game. Use the existing
 * fixtures and the exact same variants as deal-identity-check. The four
 * parts of that check still cover whole rooms and explicit DealOptions.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { setDealPin } from "../../../src/lib/duel/dealEra";
import {
  FIXTURE,
  PIN_VARIANTS,
  POST_RECORDING_PINS,
  SEEDS,
  TYPES,
  variantDigests,
  type DealIdentity,
} from "../../deal-identity-lib";
import type { PuzzleType } from "../../../src/lib/duel/types";

const { deals } = JSON.parse(gunzipSync(readFileSync(FIXTURE)).toString()) as DealIdentity;
const ids = process.argv.slice(2) as PuzzleType[];
if (ids.length === 0 || ids.some((id) => !TYPES.includes(id)))
  throw Error("Supply registered game IDs");
const seen: Record<string, string> = {};
variantDigests("live", null, SEEDS.liveSeeds, seen, ids);
for (const [name, pin] of Object.entries(PIN_VARIANTS))
  variantDigests(name, pin, SEEDS.pinSeeds, seen, ids);
// Some long-standing games have extra snapshots for pins that later
// became part of the common recording era. Include those keys as well.
for (const name of POST_RECORDING_PINS) {
  if (name in PIN_VARIANTS) continue;
  const subset = ids.filter(
    (id) => deals[[name, id, SEEDS.pinSeeds[0], "b"].join("|")] !== undefined,
  );
  if (subset.length)
    variantDigests(name, (on) => setDealPin(name, on), SEEDS.pinSeeds, seen, subset);
}
for (const id of ids) {
  const keys = Object.keys(deals).filter((k) => k.split("|")[1] === id);
  const actual = Object.keys(seen).filter((k) => k.split("|")[1] === id);
  const diffs = keys.filter((k) => seen[k] !== deals[k]);
  console.log(
    id,
    keys.length,
    "recorded",
    actual.length,
    "dealt",
    diffs.length,
    "different",
    diffs.slice(0, 4),
  );
  if (!keys.length || diffs.length || keys.length !== actual.length) process.exitCode = 1;
}
