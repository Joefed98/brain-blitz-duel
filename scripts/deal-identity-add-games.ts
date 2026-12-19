/**
 * Adds the deals of games that are not yet in scripts/fixtures/deal-identity.json.gz (a game that joined after the
 * recording), under no pin and each check pin, exactly as deal-identity-record.ts records them. Every deal already
 * recorded is kept as it is (the script refuses to change one) and the whole rooms are kept. Pre-approved by Joe
 * (18 Dec 2026): fixtures re-recorded only to add the new game.
 *
 *   bun scripts/deal-identity-add-games.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

import { FIXTURE, PIN_VARIANTS, SEEDS, TYPES, dealDigest, type DealIdentity } from "./deal-identity-lib";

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
writeFileSync(FIXTURE, gzipSync(JSON.stringify(fixture)));
console.log(`added ${added} deals for ${missing.length} games (${missing.join(", ")}); ${Object.keys(fixture.deals).length} deals, ${Object.keys(fixture.rooms).length} rooms`);
