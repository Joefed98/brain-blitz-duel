/**
 * A proved run of a dealt rolling race (vertigoRev 4), for the checks, the demos and the shots: the log stored with the deal
 * (scripts/fixtures/vertigo-roll-proof.json.gz, built by scripts/vertigo-roll-deal.ts), which scores exactly 200 on the server's replay.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { vgLevelOf, type VgLevel } from "../src/lib/arcade/vertigo";
import { decodeVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V4_DEAL } from "../src/lib/duel/vertigoDealV4.server";

let logs: Record<VgLevel, string[]> | null = null;
export const vertigoRollProofs = (): Record<VgLevel, string[]> => (logs ??= JSON.parse(gunzipSync(readFileSync(fileURLToPath(new URL("./fixtures/vertigo-roll-proof.json.gz", import.meta.url)))).toString("utf8")) as Record<VgLevel, string[]>);

export function vertigoRollProof(seed: number, level?: unknown): { raw: string; events: ArcadeInputEvent[] } {
  const lv = vgLevelOf(level), raw = vertigoRollProofs()[lv][VERTIGO_V4_DEAL[lv].indexOf(seed)];
  if (raw === undefined) throw new Error(`vertigo: ${seed} is not dealt at ${lv}`);
  return { raw, events: decodeVertigoRun(raw).events };
}
