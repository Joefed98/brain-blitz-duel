/**
 * Breaker's arcade-standard entry on brkRev 14 (scripts/arcade-standard/breaker.ts until 26 Dec 2026), kept for the rounds
 * stored on it: release-standard.ts proves it beside brkRev 16's (`earlier` there) and the dealt brkRev 17's.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { BRK_REV_OVERCHARGE, BRK_V11_CLEAR_POINTS, BRK_V11_CORE_MAX, BRK_V11_GOLD_MAX, BRK_V11_SPEED_MAX, breakerStdParts } from "../../../src/lib/arcade/breaker";
import { replayBreakerRun } from "../../../src/lib/duel/breaker";
import type { StdEntry, StdRun } from "../entry";

const FIXTURE = new URL("../../fixtures/breaker-overcharge-perfect.json", import.meta.url); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)

/** The entry as it stood on brkRev 14 (brkRev 15 its rules and score exactly); kept for the rounds stored on it. */
export const entry: StdEntry = {
  type: "breaker",
  field: "brkRev",
  rev: BRK_REV_OVERCHARGE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
  parts: [
    // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13): the three labels below state its lines.
    // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): the core's label names Overcharge.
    { key: "core", label: "Bricks destroyed (full at 79 of 81, gold included, twice in Overcharge)", max: BRK_V11_CORE_MAX },
    { key: "clear", label: "Wall cleared", max: BRK_V11_CLEAR_POINTS },
    { key: "speed", label: "Speed (cleared by 80 s: full)", max: BRK_V11_SPEED_MAX },
    { key: "gold", label: "Gold bricks (15 each, 2 of 3 fill it)", max: BRK_V11_GOLD_MAX },
  ],
  /** A perfect run through the real scoring path: the stored flawless run replayed by the server. */
  perfect(): StdRun[] {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as { rev: number; seed: number; raw: string };
    const raw = gunzipSync(Buffer.from(fixture.raw, "base64")).toString("utf8");
    const run = replayBreakerRun(fixture.seed, raw, fixture.rev);
    if (run.flagged) throw new Error(`breaker perfect run flagged: ${run.reason ?? ""}`);
    const p = breakerStdParts(run.state);
    return [{ label: "the stored flawless bot run, server replay", score: run.score, parts: { core: p.core, clear: p.clear, speed: p.speed, gold: p.gold } }];
  },
};
