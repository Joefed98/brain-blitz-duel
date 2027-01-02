/**
 * strategy-demos-check (the Strategy overhaul, stage 3, 16 Nov 2026): the intro demos in scripts/fixtures/strategy-demos.json
 * (built by `bun scripts/strategy-demos-record.ts`) are ready to save.
 *
 *  - one demo for each of Tilt, Gemstone, Coral Pop, Rainbow Bridge and Ball Tracker;
 *  - each demo's puzzle is exactly the public half of the game's intro example deal (the fixed-seed Normal deal
 *    `practiceGenerateFn` gives with `example: true`, the only deal `saveIntroDemoFn` takes a run on), on the stamp rooms
 *    deal and at Normal (no `level` field);
 *  - each run scores exactly what the server's replay says (`gradeAnswer` on the example deal), the run is not flagged,
 *    and it fits the demo allowance;
 *  - the demo version rules (`getIntroDemoFn`, src/lib/duel/introDemo.functions.ts) accept each demo's stamp, so a demo
 *    recorded on an older stamp, or at another level, stays stopped.
 */
import { INK_REV_PLUCK } from "../src/lib/arcade/inkBridge";
import { readFileSync } from "node:fs";

import { gradeAnswer } from "../src/lib/duel/generate.server";
import { DEMO_MAX_CHARS, DEMO_LENGTH_TICKS, runSeed } from "../src/lib/arcade/introDemo";
import { dealtSignature } from "../src/lib/duel/dealSignature";
import { DEMOS_FIXTURE, STRATEGY_DEMO_TYPES, exampleDeal, type DemoEntry } from "./strategy-demos-record";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { playRevOf } from "./scoring-targets-revs";

setDealPin("balltrackPreAgreed", true); // Ball Tracker btRev 12 (22 Dec 2026) is balltrack-agreed-check's

// Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15): an Overcharge game's demo stays on the stamp below
// until the final pass re-records it on the new stamp (Joe, 29 Nov 2026: intro demos keep working), so it is checked
// against that stamp's example deal (the era pin); the dealt Overcharge stamp must keep the demo stamp's play.
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { balltrack: "balltrackPreOvercharge", matchup: "arcadePreDifficulty" }; // 2 Jan 2027: Gemstone's demo is matchupRev 16's, and rooms deal 17. 22 Dec 2026: Gemstone and Coral Pop were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026), so no pin. // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's

// Changed with Joe's approval, 23 Nov 2026 (D6): Tilt's demo was re-recorded on today's stamp (tiltRev 13), so the check deals today's game, no pin.
// Changed with Joe's approval, 19 Dec 2026: re-recorded again on tiltRev 14 (the Strategy redesign build); still today's game, no pin.

let failed = 0;
let passed = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  ✗ ${label}`);
  }
}

/** Stable JSON (sorted keys), so two equal deals compare equal whatever their key order. */
function canon(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canon).join(",")}]`;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

const demos = JSON.parse(readFileSync(DEMOS_FIXTURE, "utf8")) as DemoEntry[];
ok(demos.length === STRATEGY_DEMO_TYPES.length && STRATEGY_DEMO_TYPES.every((t) => demos.some((d) => d.type === t)), `one demo for each Strategy game (${demos.map((d) => d.type).join(", ")})`);

const rules = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
// Comebacks build 2 (18 Dec 2026): Ball Tracker is a Logic puzzle (btRev 11). Its stored arcade demo is still checked in
// full on the arcade deal it was recorded on (the `balltrackPreLogic` pin, as before), and this proves it never plays on
// btRev 11: rooms deal btRev 11 and the intro never shows an arcade demo for Ball Tracker.
ok(Number((exampleDeal("balltrack").pub as Record<string, unknown>)["btRev"]) === 11 && /&& type !== "balltrack"/.test(readFileSync("src/components/duel/IntroDemo.tsx", "utf8")), "balltrack: rooms deal btRev 11 (a Logic puzzle) and the intro never plays its arcade demo");
for (const demo of demos) {
  const pin = OVERCHARGE_DEMO_PIN[demo.type];
  // Ball Tracker's demo is the arcade run's (comebacks build 2): its deal lines run with `balltrackPreLogic` too.
  const pins: DealPin[] = [...(pin ? [pin] : []), ...(demo.type === "balltrack" ? (["balltrackPreLogic"] as DealPin[]) : [])];
  withDealOptions({ pins }, () => {
  const { full, pub } = exampleDeal(demo.type);
  ok(canon(demo.puzzle) === canon(pub), `${demo.type}: the demo's puzzle is exactly the intro example deal's public half`);
  ok(!("level" in demo.puzzle), `${demo.type}: the example deal is Normal (no level)`);
  // The stamp rooms deal: the example deal carries the game's live stamps.
  // Ball Tracker: the arcade era's stamps, as main's practice stamps had them before btRev 11 (comebacks build 2).
  const sig = demo.type === "balltrack" ? "btRev=10 puzzleScoreRev=3 speedPar=1" : demo.type === "matchup" ? "matchupRev=16 puzzleScoreRev=3 speedPar=1" /* 2 Jan 2027: rooms deal 17, the same rules, and the intro accepts both */ : dealtSignature(demo.type);
  const stamps = sig.split(" ").filter(Boolean);
  const sameStamp = (k: string, v: string) => String((demo.puzzle as Record<string, unknown>)[k]) === v || (!!pin && playRevOf(demo.type, Number(v)) === playRevOf(demo.type, Number((demo.puzzle as Record<string, unknown>)[k])));
  ok(stamps.every((kv) => { const [k, v] = kv.split("="); return sameStamp(k!, v!); }), `${demo.type}: on the stamps rooms deal${pin ? " or the Overcharge stamp's play" : ""} (${sig})`);
  const graded = gradeAnswer(full, demo.run, 0);
  ok(graded.score === demo.score, `${demo.type}: the run scores exactly what the server's replay says (${graded.score} = ${demo.score})`);
  ok(!(graded.extra as Record<string, unknown> | undefined)?.["flagged"], `${demo.type}: the server's replay doesn't flag the run`);
  ok(demo.score > 0, `${demo.type}: the demo plays (scores ${demo.score})`);
  ok(demo.run.length > 0 && demo.run.length <= DEMO_MAX_CHARS, `${demo.type}: the run fits the demo allowance (${demo.run.length} chars)`);
  ok(runSeed(demo.run) === Number((demo.puzzle as Record<string, unknown>)["seed"]), `${demo.type}: the run's seed is the deal's`);
  const ticks = Number(demo.run.split("~")[0]!.split("|")[3]);
  ok(ticks >= DEMO_LENGTH_TICKS, `${demo.type}: the run covers the demo's ${DEMO_LENGTH_TICKS} ticks (${ticks})`);
  });
}

// The version rules: each game's rule names today's stamp, and a demo at another level never plays.
// Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build: Tilt's demo re-recorded on the dealt tiltRev 14).
ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_TIMED/.test(rules), "Tilt: only a tiltRev 16 demo plays"); // Changed 22 Dec 2026 (routine consequence of tiltRev 15)
ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(rules), "Gemstone: only a matchupRev 16 or 17 demo plays (the same rules)"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026
ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_SHOTS/.test(rules), "Coral Pop: only a bubbleRev 17 demo plays"); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17); Changed 22 Dec 2026 (routine consequence of bubbleRev 16)
ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_PLUCK/.test(rules), "Rainbow Bridge: only an inkRev 22 demo plays"); // Changed 1 Jan 2027 (routine consequence of inkRev 22). Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed 22 Dec 2026 (routine consequence of inkRev 19)
ok(/data\.type === "balltrack" && demo\?\.puzzle\.type === "balltrack" && !btIsV7Play\(demo\.puzzle\.btRev\)/.test(rules), "Ball Tracker: only a btRev 7+ demo plays");
ok(/STRATEGY_DEMO_GAMES\.has\(data\.type\) && demo && puzzleLevel\(demo\.puzzle\) !== NORMAL\) return null/.test(rules), "a Strategy demo dealt at another level than Normal never plays");

// The save script: refuses a deal that isn't the fixture's, never prints the key, the agreed exits.
const save = readFileSync("scripts/strategy-demos-save.ts", "utf8");
ok(/canon\(deal\.puzzle\) !== canon\(demo\.puzzle\)/.test(save), "the save script refuses unless the server's deal matches the fixture exactly");
ok(/process\.exit\(2\)/.test(save) && /process\.exit\(any \? 1 : 0\)/.test(save), "the save script exits 2 without a URL or key, 1 on any failure, 0 when all saved");
ok(!/console\.(log|error)\([^)]*\bkey\b(?!s)/.test(save), "the save script never prints the key");

console.log(failed ? `FAIL strategy-demos-check: ${failed} of ${passed + failed} checks failed` : `PASS strategy-demos-check: ${passed} checks — five Strategy demos on their intro example deals, each scoring what the server's replay says`);
process.exit(failed ? 1 : 0);
