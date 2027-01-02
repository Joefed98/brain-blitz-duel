/**
 * Records Return to Sender runs on senderRev 1 and 2 to scripts/fixtures/sender-legacy-runs.json: the two older stamps as they
 * played on the code BEFORE senderRev 3 was written (1 Jan 2027). sender-blink-check replays every one through the server's grade and
 * compares the score, the parts and a mark over every state of the run. It never writes over the file: these are the proof.
 *
 *   bun scripts/sender-legacy-record.ts
 */
import { existsSync, writeFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_REV_FIRST, type SenderRev } from "../src/lib/arcade/sender";
import { LEVELS } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";
import { senderBotEvents } from "./sender-bots";
import { senderLegacyRow, type SenderLegacyRow } from "./sender-legacy";

const FILE = new URL("./fixtures/sender-legacy-runs.json", import.meta.url);
if (existsSync(FILE)) throw new Error("sender-legacy-runs.json is already recorded and is never written again");

/** A thumb that taps and drags anywhere, for the odd corners: quick slips, wells on top of missiles, lifts with nothing held. */
function careless(seed: number): ArcadeInputEvent[] {
  let a = seed | 0;
  const r = (n: number) => {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    return (a >> 8) % n;
  };
  const out: ArcadeInputEvent[] = [];
  let down = false;
  for (let t = 1 + r(20); t < 4500; t += 1 + r(down ? 40 : 14)) {
    if (down && r(3) === 0) {
      out.push({ t, k: SENDER_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });
      down = false;
    } else {
      out.push({ t, k: SENDER_INPUT_HOLD, a: r(391), b: 200 + r(560), c: 0, d: 0 });
      down = true;
    }
  }
  return out;
}

const runs: SenderLegacyRow[] = [];
for (const rev of [SENDER_REV_FIRST, 2] as SenderRev[])
  for (const level of LEVELS) {
    for (const [i, skill] of (["weak", "average", "good", "near", "elite"] as const).entries()) {
      const seed = 7001 + i * 977;
      runs.push(senderLegacyRow(rev, level, seed, skill, senderBotEvents(seed, level, skill, new Human("sender", seed, skill), rev).events));
    }
    for (const seed of [31, 77]) runs.push(senderLegacyRow(rev, level, seed, "careless", careless(seed)));
  }
writeFileSync(FILE, `{\n "about": "Return to Sender on senderRev 1 and 2, recorded from the code before senderRev 3 (1 Jan 2027). Never re-recorded.",\n "runs": [\n${runs.map((r) => `  ${JSON.stringify(r)}`).join(",\n")}\n ]\n}\n`);
console.log(`${runs.length} runs, scores ${runs.map((r) => r.score).join(" ")}`);
