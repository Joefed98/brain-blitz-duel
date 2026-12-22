/**
 * Rummy Rush rummyRev 2 (22 Dec 2026, docs/gameplay/games/rummy.md): the turn-par deals, the score and the older stamp.
 *
 *  1. The deals: Easy alone opens with one completed triple, every other level with nothing combined; a whole deck each;
 *     no deal twice; the level's clock, either pile and the groups shown at every level.
 *  2. Every dealt deal reaches exactly 200: its proof line (a player that never sees the stock) through generatePuzzle and
 *     the server's gradeSubmission, unflagged, within the deal's par.
 *  3. The score: 20 a combined card to 140; out within par 60, 5 less a turn over, never below 0; at time only the
 *     combined cards; no speed (the same line slower scores the same); a claimed score is never kept.
 *  4. rummyRev 1 is untouched: unstamped and rev 1 rounds replay to the scores recorded on main (rummy-check has the rest).
 *  5. The levels keep their order: each careful kit's median never rises from Easy to Expert, and better kits never score
 *     lower than weaker ones on a level.
 *  6. The table never recommends a draw on rummyRev 2 at any level, and shows the deal's par.
 *
 *   bun scripts/rummy-par-check.ts
 */
import { DECK } from "../src/lib/arcade/cards/cards";
import {
  RUMMY_BUZZER,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_REV_PAR,
  RUMMY_STD_SPEC_V2,
  rummyApplyDraw,
  rummyArrange,
  rummyGameAt,
  rummyParPoints,
  rummyStateLevel,
} from "../src/lib/arcade/cards/rummy";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { RUMMY_DEALS_V2 } from "../src/lib/arcade/cards/rummyDealsV2.data";
import { RUMMY_LEVEL_NAMES, RUMMY_V2_SECONDS } from "../src/lib/arcade/cards/rummyLevels";
import { rummyPrompt, rummyTellsOuts } from "../src/lib/arcade/cards/rummy.renderer";
import { decodeRummyRun, encodeRummyRunAt, generateRummy, replayRummyRun } from "../src/lib/duel/rummy";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { playRummyKit, rummySolutionsV2 } from "./rummy-kits";

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const levelArg = (name: string) => (name === "normal" ? undefined : name);

ok(stdSpecMax(RUMMY_STD_SPEC_V2) === 200 && RUMMY_STD_SPEC_V2.parts[0]!.key === "core", "rummyRev 2's parts sum to exactly 200, the core first");

/* 1 and 2. */
let proved = 0;
const all = new Set<number>();
for (const name of RUMMY_LEVEL_NAMES) {
  const game = rummyGameAt(name, RUMMY_REV_PAR);
  const list = RUMMY_DEALS_V2[name];
  const lines = rummySolutionsV2(name);
  ok(list.length >= 200 && lines.length === list.length, `${name}: at least 200 deals, a proof line for each (${list.length}, ${lines.length})`);
  ok(game.runTicks === RUMMY_V2_SECONDS[name] * 60, `${name}: a ${RUMMY_V2_SECONDS[name]} s run`);
  const dealt = generatePuzzle("rummy", { level: levelArg(name), bankSeed: 1 }) as ReturnType<typeof generateRummy>;
  for (let seed = 0; seed < list.length; seed++) {
    const at = `${name} deal ${seed}`;
    const s = game.init(seed);
    all.add(list[seed]![0]);
    ok(new Set([...s.hand, ...s.pile, ...s.stock]).size === DECK, `${at}: a whole deck`);
    ok(rummyArrange(s.hand).melded === (name === "easy" ? 3 : 0), `${at}: opens with ${name === "easy" ? "one completed triple" : "nothing combined"}`);
    ok(s.par === list[seed]![1] && s.rev === RUMMY_REV_PAR && rummyStateLevel(s).discardDraw && rummyStateLevel(s).showMelds, `${at}: carries its par; either pile, groups shown`);
    // The rooms' own puzzle on this deal (a seed below the deal count is the deal itself; room seeds are tried below).
    const puzzle = { ...dealt, seed };
    const run = playRummyKit("witness", puzzle.seed, name, puzzle.seed, puzzle.rummyRev);
    const rep = replayRummyRun(puzzle.seed, run.answer, puzzle.rummyRev, puzzle.level);
    const g = gradeSubmission(puzzle as never, run.answer, rep.finishSeconds * 1000);
    ok(puzzle.rummyRev === RUMMY_REV_PAR && g.score === 200 && rep.score === 200 && !rep.flagged && rep.out && rep.turns <= s.par!, `${at}: the proof line scores ${g.score} through gradeSubmission (out in ${rep.turns}, par ${s.par})`);
    proved++;
  }
}
ok(all.size === RUMMY_LEVEL_NAMES.reduce((a, n) => a + RUMMY_DEALS_V2[n].length, 0), "no deal is dealt at two levels or twice");
for (const name of RUMMY_LEVEL_NAMES) {
  for (let s = 0; s < 24; s++) {
    const p = generatePuzzle("rummy", { level: levelArg(name), bankSeed: 9_000 + s * 7919 }) as ReturnType<typeof generateRummy>;
    const run = playRummyKit("witness", p.seed, name, p.seed, p.rummyRev);
    ok(gradeSubmission(p as never, run.answer, 30_000).score === 200, `${name} room seed ${p.seed}: lands on a proved deal`);
  }
}

/* 3. The score. */
ok([0, 1, 5, 11, 12, 20].map((o) => rummyParPoints(9 + o, 9)).join() === "60,55,35,5,0,0", "60 within par, 5 less for each turn over, never below 0");
ok(rummyParPoints(4, 9) === 60, "under par pays no more than par");
{
  const run = playRummyKit("witness", 3, "normal", 3, RUMMY_REV_PAR);
  const run0 = decodeRummyRun(run.answer)!;
  const late = { ...run0, events: run0.events.map((e, i) => ({ ...e, t: 3000 + i * 40 })) };
  const slow = replayRummyRun(3, encodeRummyRunAt("normal", RUMMY_REV_PAR)({ seed: 3, claimedScore: 200, events: late.events, endTick: late.events.at(-1)!.t, checkpoints: [] }), RUMMY_REV_PAR, null);
  ok(slow.out && slow.score === 200, `the same line played after 50 s still scores 200: no speed part (${slow.score})`);
  const claim = replayRummyRun(3, encodeRummyRunAt("normal", RUMMY_REV_PAR)({ seed: 3, claimedScore: 200, events: run0.events.slice(0, 2), endTick: 5400, checkpoints: [] }), RUMMY_REV_PAR, null);
  ok(claim.score < 200 && claim.score === Math.max(1, 20 * claim.melded), `a claimed 200 is not kept: the server scores ${claim.score} for ${claim.melded} combined`);
}
for (const name of RUMMY_LEVEL_NAMES) {
  for (let seed = 0; seed < 40; seed++) {
    const run = playRummyKit("weak", seed, name, seed, RUMMY_REV_PAR);
    const rep = replayRummyRun(seed, run.answer, RUMMY_REV_PAR, name);
    const par = rep.state.par!;
    const want = rep.out ? 140 + rummyParPoints(rep.turns, par) : Math.max(1, 20 * rep.melded);
    ok(!rep.flagged && rep.score === want, `${name} weak kit seed ${seed}: ${rep.melded} combined, ${rep.out ? `out in ${rep.turns} on par ${par}` : "not out"} scores ${want} (${rep.score})`);
    if (rep.state.ended === RUMMY_BUZZER) ok(rep.melded < RUMMY_HAND, `${name} weak kit seed ${seed}: the buzzer counts the combined cards only`);
  }
}

/* 4. The older stamp: an FNV sum of 240 rev 1 kit runs' answers and scores, recorded on main at 73e2e2bc2. */
{
  let h = 0x811c9dc5;
  const add = (t: string) => {
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0;
  };
  for (const name of RUMMY_LEVEL_NAMES) {
    for (const kit of ["random", "average", "near"] as const) {
      for (let i = 0; i < 20; i++) {
        const run = playRummyKit(kit, 5000 + i * 37, name);
        const r = replayRummyRun(5000 + i * 37, run.answer, i % 2 ? 1 : undefined, name);
        add(`${run.answer}|${r.score}|${r.melded}|${r.turns}|${r.flagged ? 1 : 0};`);
      }
    }
  }
  const RECORDED = "45327edc";
  ok(h.toString(16) === RECORDED, `rummyRev 1 plays and scores exactly as on main (${h.toString(16)}, recorded ${RECORDED})`);
  const old = withDealOptions({ pins: ["rummyPrePar"] }, () => generateRummy(5, "expert"));
  ok(old.rummyRev === 1 && generateRummy(5, "expert").rummyRev === RUMMY_REV_PAR, "the rummyPrePar pin deals rummyRev 1; rooms deal rummyRev 2");
}

/* 5. The order. */
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const KITS = ["weak", "average", "good", "great", "near"] as const;
const table: Record<string, number[]> = {};
for (const name of RUMMY_LEVEL_NAMES) {
  for (const kit of KITS) {
    table[`${name}/${kit}`] = Array.from({ length: 200 }, (_, seed) => replayRummyRun(seed, playRummyKit(kit, seed, name, seed, RUMMY_REV_PAR).answer, RUMMY_REV_PAR, name).score);
  }
  console.log(`${name.padEnd(7)}${KITS.map((k) => `${k} median ${med(table[`${name}/${k}`]!)} mean ${mean(table[`${name}/${k}`]!).toFixed(0)}`).join(" · ")}`);
}
for (const kit of KITS) {
  const means = RUMMY_LEVEL_NAMES.map((n) => mean(table[`${n}/${kit}`]!));
  ok(means.every((m, i) => i === 0 || m < means[i - 1]!), `${kit}: Easy, Normal, Hard and Expert get harder in that order (${means.map((m) => m.toFixed(0)).join(" > ")})`);
}
for (const name of RUMMY_LEVEL_NAMES) {
  const means = KITS.map((k) => mean(table[`${name}/${k}`]!));
  ok(mean(means.slice(2)) > means[1]! && means[1]! > means[0]!, `${name}: better play scores more (${means.map((m) => m.toFixed(0)).join(", ")})`);
}

/* 6. The table. */
for (const name of RUMMY_LEVEL_NAMES) {
  const run = playRummyKit("near", 1, name, 1, RUMMY_REV_PAR);
  const game = rummyGameAt(name, RUMMY_REV_PAR);
  let s = game.init(1);
  let hinted = false;
  let e = 0;
  while (!game.isOver(s)) {
    if (s.drew < 0 && (rummyTellsOuts(s) || /ONE AWAY/.test(JSON.stringify(rummyPrompt(s))))) hinted = true;
    const ev = run.events[e];
    s = game.step(s, ev && ev.t === s.tick + 1 ? (e++, ev) : null);
  }
  ok(!hinted, `${name}: no draw is ever recommended`);
  const open = game.init(1);
  ok(rummyApplyDraw(open, RUMMY_FROM_DISCARD) !== null && rummyApplyDraw(open, RUMMY_FROM_STOCK) !== null, `${name}: either pile may be drawn`);
}

/* The screens on a rummyRev 2 deal (happy-dom): the stage draws, the reveal and the run picture show the run. */
{
  const { mount, React } = await import("./new-games-dom");
  const { RummyStage, RummyReveal } = await import("../src/puzzles/rummy");
  const p = generateRummy(77);
  const run = playRummyKit("good", p.seed, null, p.seed, p.rummyRev);
  const rep = replayRummyRun(p.seed, run.answer, p.rummyRev, null);
  let m = await mount(React.createElement(RummyStage, { puzzle: p as never, phaseStartedAt: Date.now(), now: Date.now(), locked: false, onSubmit: () => undefined }));
  ok(m.container.querySelector("canvas") !== null, "the stage mounts its canvas");
  await m.unmount();
  m = await mount(React.createElement(RummyReveal, { puzzle: p as never, myAnswer: run.answer, myCorrect: true, myReactionAvgMs: null, timeLimitMs: 93_000 }));
  ok((m.container.textContent ?? "").includes(`${rep.melded}/7`), "the reveal's run picture shows the cards combined");
  await m.unmount();
}

if (failures.length) {
  console.log(`\nFAIL rummy-par-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`rummy-par-check: all passed (${assertions} assertions; ${proved} deals proved to 200)`);
