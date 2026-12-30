/**
 * retro-demos-check (the Retro overhaul, stage 3, 16 Nov 2026; ~10 s, no browser, no database): the Retro intro demos in
 * scripts/retro-demos.json (scripts/retro-demos-lib.ts, recorded by scripts/retro-demos-record.ts) can be saved and will play.
 *
 *  1. Every Retro game has exactly one demo, in order.
 *  2. Each demo's puzzle is the game's intro example deal exactly (the public half practiceGenerateFn returns with
 *     `example: true`), so saveIntroDemoFn, which takes only a run on a deal the server sealed, accepts it.
 *  3. Its stamp is the one rooms deal (generatePuzzle) and LIVE_BANDS lists, and the run is on the deal's own seed.
 *  4. The intro-demo stop rule (introDemo.functions.ts) reads that stamp for the game, so the saved demo plays.
 *  5. Each run scores exactly what the server's replay says (gradeAnswer on the full example deal), and is played (not 0),
 *     and fits the demo allowance.
 *  6. The save script never prompts, reads only DEMOS_URL / INTRO_DEMO_KEY / DEMOS_GAMES / DEMOS_DRY, exits 2 without the
 *     URL or key and never prints the key.
 */
import { readFileSync } from "node:fs";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { DEMO_MAX_CHARS, runSeed } from "../src/lib/arcade/introDemo";
import { acceptIntroDemo, demoRevAccepted, SAME_PLAY_DEMO_REVS } from "../src/lib/duel/introDemo.functions";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { playRevOf } from "./scoring-targets-revs";
import { exampleDeal, FIXTURE_PATH, RETRO_DEMO_GAMES, serverScore, stampField, type RetroDemoFixture } from "./retro-demos-lib";

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks += 1;
  if (!cond) failures.push(`  ✗ ${label}`);
}
const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));

const fixture = JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as RetroDemoFixture;

/* 1 */
ok(fixture.demos.map((d) => d.type).join() === RETRO_DEMO_GAMES.join(), `one demo for each Retro game, in order (${fixture.demos.map((d) => d.type).join()})`);

const stopRules = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
// Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): an Overcharge game's demo stays on the stamp below
// until the final pass re-records it on the new stamp (Joe, 29 Nov 2026: intro demos keep working), so it is checked
// against that stamp's example deal (the era pin) and LIVE_BANDS' stamp must keep that stamp's play.
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { snake: "snakePreOvercharge", pinball: "pinballPreTall" }; // 22 Dec 2026: the other nine were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026)
// Archive stamp, current stamp, archived recording accepted, current stamp eligible.
// These pairs preserve the observed gates for review. A later recording change needs its own decision.
const versions: Record<string, [number, number, boolean, boolean]> = {
  // 22 Dec 2026: re-recorded on the December gameplay stamps, so the recording is on the live stamp and plays.
  // Pinball's was recorded on pinRev 11 and stops playing on pinRev 12's taller table (Joe, 22 Dec 2026: not re-recorded yet).
  snake: [16, 18, false, true], hover: [17, 17, true, true], breaker: [17, 17, true, true], blockfall: [6, 6, true, true],
  burst: [18, 18, true, true], wavefront: [19, 19, true, true], cross: [19, 19, true, true], // Spacewalk crossRev 19 since 26 Dec 2026 (was [18, 18, true, true]), Breaker brkRev 17 (was [16, 16, true, true])
  rally: [17, 17, true, true], beat: [16, 16, true, true], pinball: [11, 13, false, true],
};
/** The stamps those recordings replaced, and the stamp rooms dealt just before: a demo on either stays stopped. */
const replaced: Record<string, number[]> = { hover: [12, 14, 16], breaker: [13, 15, 16], blockfall: [2, 5], burst: [14, 17], wavefront: [16, 18], cross: [13, 17, 18], rally: [16], beat: [15], pinball: [9, 10] };
for (const demo of fixture.demos) {
  const t = demo.type;
  const pin = OVERCHARGE_DEMO_PIN[t];
  const pinned = <T,>(fn: () => T): T => (pin ? withDealOptions({ pins: [pin] }, fn) : fn());
  const { full, pub } = pinned(() => exampleDeal(t));
  const loose = full as unknown as Record<string, unknown>;
  /* 2 */
  ok(canon(demo.puzzle) === canon(pub), `${t}: the demo's puzzle is the intro example deal exactly`);
  /* 3 */
  const field = stampField(t);
  const dealt = (pinned(() => generatePuzzle(t)) as unknown as Record<string, unknown>)[field];
  ok(demo.field === field && demo.rev === dealt && demo.rev === loose[field], `${t}: recorded on the dealt stamp (${field} ${demo.rev}, rooms deal ${String(dealt)})`);
  const listed = LIVE_BANDS[t as keyof typeof LIVE_BANDS]!.rev;
  const versionsForGame = versions[t];
  if (versionsForGame) {
    const [archived, current, allowOld, allowLive] = versionsForGame;
    const live = exampleDeal(t).pub;
    const eligible = (puzzle: typeof live) => acceptIntroDemo(t, { puzzle } as Parameters<typeof acceptIntroDemo>[1]) !== null;
    ok(demo.rev === archived && listed === current && (generatePuzzle(t) as any)[field] === current &&
      (live as any)[field] === current, t + ": independent archive, live room, band and example stamps");
    ok(eligible(pub) === allowOld && eligible(live) === allowLive, t + ": historical and current intro gates");
    ok(!eligible({ ...live, [field]: -1 }), t + ": never play an unknown stamp");
    for (const old of replaced[t] ?? []) ok(!eligible({ ...live, [field]: old }), `${t}: a demo on ${field} ${old} stays stopped`);
  } else ok(listed === demo.rev || (!!pin && playRevOf(t, listed) === playRevOf(t, demo.rev)), `${t}: LIVE_BANDS lists the demo's stamp${pin ? " or an Overcharge stamp on its play" : ""}`);
  ok(runSeed(demo.run) === loose["seed"], `${t}: the run is on the deal's own seed (${runSeed(demo.run)})`);
  /* 4 */
  const rule = t in SAME_PLAY_DEMO_REVS
    ? (demoRevAccepted(t as keyof typeof SAME_PLAY_DEMO_REVS, demo.rev) === (versionsForGame?.[2] ?? true)) && stopRules.includes(`!demoRevAccepted("${t}", demo.puzzle.${field})) return null`)
    : new RegExp(`data\\.type === "${t}" && demo\\?\\.puzzle\\.type === "${t}" && [^\\n]*demo\\.puzzle\\.${field} !== `).test(stopRules);
  ok(rule, `${t}: the intro-demo stop rule reads ${field} and applies the expected compatibility rule`);
  /* 5 */
  const graded = serverScore(full, demo.run);
  ok(graded === demo.score, `${t}: the run scores what the server's replay says (${demo.score} stored, ${graded} graded)`);
  ok(demo.score > 0, `${t}: a played run (${demo.score})`);
  ok(demo.run.length <= DEMO_MAX_CHARS, `${t}: the run fits the demo allowance (${demo.run.length} chars)`);
}

// The saved v16 tap run remains a v16 proof even after the live recording switches to pitch.
{
  const demo = JSON.parse(readFileSync("scripts/fixtures/hover-retro-demo-16.json", "utf8")) as RetroDemoFixture["demos"][number];
  const { full, pub } = withDealOptions({ pins: ["hoverPrePitch"] }, () => exampleDeal("hover"));
  ok(demo.type === "hover" && demo.field === "hoverRev" && demo.rev === 16 && pub.type === "hover" && pub.hoverRev === 16 &&
    canon(demo.puzzle) === canon(pub) && runSeed(demo.run) === pub.seed, "hover: archived demo matches the original revision 16 example");
  ok(demo.score === 200 && serverScore(full, demo.run) === demo.score && demo.run.length <= DEMO_MAX_CHARS, "hover: original revision 16 demo still scores 200");
}

/* 6 */
{
  const save = readFileSync("scripts/retro-demos-save.ts", "utf8");
  const envs = [...save.matchAll(/process\.env\[?\.?"?([A-Z_]+)"?\]?/g)].map((m) => m[1]);
  ok(envs.every((e) => ["DEMOS_URL", "INTRO_DEMO_KEY", "DEMOS_GAMES", "DEMOS_DRY", "NODE_OPTIONS"].includes(e!)), `the save script reads only its four variables (${[...new Set(envs)].join(", ")})`);
  ok(!/readline|prompt\(|process\.stdin/.test(save), "the save script never prompts");
  ok(/process\.exit\(2\)/.test(save) && /process\.exit\(1\)/.test(save) && /process\.exit\(0\)/.test(save), "the save script exits 0 / 1 / 2");
  ok(!/console\.\w+\([^)]*\bkey\b[^)]*\)/.test(save.replace(/INTRO_DEMO_KEY/g, "")), "the save script never prints the key");
  const run = Bun.spawnSync(["bun", "scripts/retro-demos-save.ts"], { env: { PATH: process.env["PATH"] ?? "" } });
  ok(run.exitCode === 2, `the save script exits 2 with no URL or key (${run.exitCode})`);
}

if (failures.length) {
  console.log(failures.join("\n"));
  console.log(`FAIL retro-demos-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS retro-demos-check: ${checks} checks — a demo for each Retro game on its intro example deal and dealt stamp, scoring what the server's replay says, playable under the stop rules; the save script's contract`);
