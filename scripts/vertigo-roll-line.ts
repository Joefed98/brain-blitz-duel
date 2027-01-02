/**
 * A proved run of a dealt rolling race (vertigoRev 4, or 5 with its levels made real), for the checks, the demos and the shots: the log stored with the deal
 * (vertigo-roll-proof.json.gz, built by scripts/vertigo-roll-deal.ts, and vertigo-levels-proof.json.gz, by scripts/vertigo-levels-deal.ts), which scores exactly 200 on the server's replay.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { vgLevelOf, type VgLevel } from "../src/lib/arcade/vertigo";
import { decodeVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V4_DEAL } from "../src/lib/duel/vertigoDealV4.server";
import { VERTIGO_V5_DEAL } from "../src/lib/duel/vertigoDealV5.server";

const logs = new Map<number, Record<VgLevel, string[]>>();
export function vertigoRollProofs(rev = 4): Record<VgLevel, string[]> {
  let all = logs.get(rev);
  if (!all) logs.set(rev, (all = JSON.parse(gunzipSync(readFileSync(fileURLToPath(new URL(`./fixtures/vertigo-${rev >= 5 ? "levels" : "roll"}-proof.json.gz`, import.meta.url)))).toString("utf8")) as Record<VgLevel, string[]>));
  return all;
}

export function vertigoRollProof(seed: number, level?: unknown, rev = 4): { raw: string; events: ArcadeInputEvent[] } {
  const lv = vgLevelOf(level), raw = vertigoRollProofs(rev)[lv][(rev >= 5 ? VERTIGO_V5_DEAL : VERTIGO_V4_DEAL)[lv].indexOf(seed)];
  if (raw === undefined) throw new Error(`vertigo: ${seed} is not dealt at ${lv}`);
  return { raw, events: decodeVertigoRun(raw).events };
}
