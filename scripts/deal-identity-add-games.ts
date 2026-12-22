/**
 * Adds the deals of games that are not yet in scripts/fixtures/deal-identity.json.gz (a game that joined after the
 * recording), under no pin and each check pin, exactly as deal-identity-record.ts records them. Every deal already
 * recorded is kept as it is (the script refuses to change one) and the whole rooms are kept. It also records the deals of any era switch added since (its pinned deals, as deal-identity-check's options pass compares them). Pre-approved by Joe
 * (18 Dec 2026): fixtures re-recorded only to add the new game.
 *
 *   bun scripts/deal-identity-add-games.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

import { DEAL_PIN_NAMES } from "../src/lib/duel/dealEra";
import { FIXTURE, PIN_VARIANTS, POST_RECORDING_PINS, SEEDS, TYPES, dealDigest, type DealIdentity } from "./deal-identity-lib";

const fixture = JSON.parse(gunzipSync(readFileSync(FIXTURE)).toString()) as DealIdentity;
const recorded = new Set(Object.keys(fixture.deals).filter((k) => k.startsWith("live|")).map((k) => k.split("|")[1]!));
const missing = TYPES.filter((t) => !recorded.has(t));
const variants: [string, ((on: boolean) => unknown) | null][] = [["live", null], ...Object.entries(PIN_VARIANTS)];
let added = 0;
for (const [name, pin] of variants) {
  const seeds = pin ? SEEDS.pinSeeds : SEEDS.liveSeeds;
  pin?.(true);
  try {
    for (const type of missing) {
      for (const seed of seeds) {
        for (const banked of [true, false]) {
          const key = `${name}|${type}|${seed}|${banked ? "b" : "l"}`;
          if (key in fixture.deals) throw new Error(`${key} is already recorded`);
          fixture.deals[key] = dealDigest(type, seed, banked);
          added++;
        }
      }
    }
  } finally {
    pin?.(false);
  }
}
// Era switches added after the recording (a comeback redesign's own pin, e.g. ringsPreGears) that the check proves through
// its "options" pass: each one's deals under that pin, for every game, as the other pins are recorded. A pin the check
// already holds fixed (POST_RECORDING_PINS) or a variant above is not recorded again.
// Only the switches that arrived with the new-games batch (comebacks build 2 and the Retro redesign); the older ones
// deal-identity-check already fails on main without a record, and those stay as they are.
const BATCH_PINS = ["rallyPreRedesign", "beatPreRedesign", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall"];
// A game that joined after such a pin was first recorded has no deals under it yet: those keys are added too (a key that
// already exists is never touched).
const newPins = DEAL_PIN_NAMES.filter((n) => BATCH_PINS.includes(n) && !(POST_RECORDING_PINS as readonly string[]).includes(n));
for (const name of newPins) {
  for (const type of TYPES) {
    for (const seed of SEEDS.pinSeeds) {
      for (const banked of [true, false]) {
        const key = `${name}|${type}|${seed}|${banked ? "b" : "l"}`;
        if (key in fixture.deals) continue;
        fixture.deals[key] = dealDigest(type, seed, banked, { pins: [name] });
        added++;
      }
    }
  }
}
if (newPins.length) console.log(`era switches checked for missing deals: ${newPins.join(", ")}`);
writeFileSync(FIXTURE, gzipSync(JSON.stringify(fixture)));
console.log(`added ${added} deals for ${missing.length} games (${missing.join(", ")}); ${Object.keys(fixture.deals).length} deals, ${Object.keys(fixture.rooms).length} rooms`);
