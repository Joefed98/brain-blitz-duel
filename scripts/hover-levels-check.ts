/**
 * Hover hoverRev 18 (2 Jan 2027, the levels made real; docs/arcade-standard/hover.md "hoverRev 18"):
 *
 *  1. the deal: every course of every level's list (hoverDealV18.server.ts) scores exactly 200 through the server replay by its stored
 *     proof run; rooms deal their level's list on hoverRev 18, and the pin hoverPreLevels hoverRev 17 as before;
 *  2. the levels: each asks more than the last in every way the table has: a quicker ship on a course that takes longer, tighter gates
 *     and tunnels, heights that change more, more packed in; the app's own copy of the table is the sim's; the best runs are later too;
 *  3. the courses: whole numbers, a way through everywhere, no two alike, at least seven kinds of section, the full length;
 *  4. the race itself is hoverRev 17's: the same inputs on the same course fly the same way; only the table, the courses and the
 *     time's line differ;
 *  5. after a crash: whatever the thumbs do, a ship that can't be hurt moves a believable step a tick, never through a long wall, and never
 *     gets stuck (hoverRev 17 threw it past a wall's end, up to 124 px in a tick);
 *  6. the score: 150 at the line, all 50 for a finish within the level's seconds of the best run, none at the 90 s.
 *
 *   bun scripts/hover-levels-check.ts        (the deal's proofs in two processes side by side)
 */
import { spawn } from "node:child_process";
import {
  hkClear, hoverSkimAdvance, hoverSkimCourseOf, hoverSkimGameFor, hoverSkimStdParts, hoverSkimTicks, HK_BOTH, HK_LONG, HK_START_TICKS, HOVER_REV_LEVELS, HOVER_REV_SKIM, HOVER_SKIM_LEVELS_V18,
  type HoverSkimState,
} from "../src/lib/arcade/hoverSkim";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generateHover } from "../src/lib/duel/hover.server";
import { hover18Deal, HOVER18_DEALS } from "../src/lib/duel/hoverDealV18.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hoverSkimProofRun, hoverSkimProofs } from "./hoverSkim-proof";

const DEAL_SIZE = 120;
const REV = HOVER_REV_LEVELS;
const FP = 256;
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};

/* 1. The deal, two levels a process. */
interface Proof { seed: number; best: number; score: number; flagged: boolean; seconds: number; skips: number; rolls: number; bytes: number }
const asked = process.argv.find((a) => a.startsWith("--prove="))?.slice(8).split(",") as Level[] | undefined;
if (asked) {
  console.log(JSON.stringify(asked.map((level) => hoverSkimProofs(REV)[level].map((p): Proof => {
    const { raw, result: r } = hoverSkimProofRun(level, p, REV);
    return { seed: p.seed, best: p.best, score: r.score, flagged: r.flagged, seconds: hoverSkimTicks(r.state) / 60, skips: r.state.skips, rolls: r.state.rolls, bytes: raw.length };
  }))));
  process.exit(0);
}
const proofs = (await Promise.all([LEVELS.slice(0, 2), LEVELS.slice(2)].map((two) => new Promise<Proof[][]>((done, fail) => {
  const p = spawn("bun", [import.meta.path, `--prove=${two.join(",")}`], { stdio: ["ignore", "pipe", "inherit"] });
  let out = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${two}: exit ${code}`))));
})))).flat();
const middle = (v: readonly number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;
LEVELS.forEach((level, i) => {
  const list = HOVER18_DEALS[level];
  const by = new Map(proofs[i]!.map((p) => [p.seed, p]));
  ok(list.length === DEAL_SIZE && new Set(list.map((d) => d[0])).size === DEAL_SIZE, `${level}: ${DEAL_SIZE} distinct dealt courses (${list.length})`);
  for (const [seed, best] of list) {
    const p = by.get(seed);
    ok(p !== undefined && p.best === best && p.score === 200 && !p.flagged && Math.ceil(p.seconds) === best, `${level} course ${seed}: its proof run scores ${p?.score} through the server replay in ${p?.seconds} s against ${best} s`);
    ok((p?.skips ?? 0) >= 8 && (p?.rolls ?? 0) >= 2, `${level} course ${seed}: the proof run skips and rolls (${p?.skips}, ${p?.rolls})`);
    ok((p?.bytes ?? 1e9) < 14_000, `${level} course ${seed}: its log is short enough to send (${p?.bytes})`);
    ok(best + HOVER_SKIM_LEVELS_V18[level].grace! < 89, `${level} course ${seed}: the time part has room to fall before the 90 s (${best} s)`);
  }
  const s = proofs[i]!.map((p) => p.seconds);
  console.log(`  ${level}: ${list.length} courses, every one 200 through the server replay, best runs ${Math.min(...s).toFixed(1)} to ${Math.max(...s).toFixed(1)} s, the middle one ${middle(s).toFixed(1)} s`);
  if (i) ok(middle(s) > middle(proofs[i - 1]!.map((p) => p.seconds)) + 2, `${level}: even the best run takes longer than on the level before`);
  for (let k = 0; k < 4; k++) {
    const d = generateHover(level);
    ok(d.hoverRev === REV && list.some(([seed, best]) => seed === d.seed && best === d.raceBest), `${level}: rooms deal one of the level's proved courses with its best run`);
  }
  ok(JSON.stringify(hover18Deal(5, level)) === JSON.stringify(hover18Deal(5 + DEAL_SIZE, level)), `${level}: the same room seed always deals the same course`);
  ok(withDealOptions({ pins: ["hoverPreLevels"] }, () => generateHover(level)).hoverRev === HOVER_REV_SKIM, `${level}: the pin hoverPreLevels deals hoverRev 17`);
});

/* 2. The levels. */
LEVELS.forEach((level, i) => {
  const lv = HOVER_SKIM_LEVELS_V18[level];
  if (level !== "normal") ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(lv), `${level}: the registry's settings are the sim's`);
  if (!i) return;
  const was = HOVER_SKIM_LEVELS_V18[LEVELS[i - 1]!];
  ok(lv.base > was.base, `${level}: a quicker ship than the level before`);
  ok(lv.len * was.base > was.len * lv.base, `${level}: and still a longer race at that pace (${(was.len / was.base).toFixed(0)} s, now ${(lv.len / lv.base).toFixed(0)} s)`);
  ok(lv.open < was.open && lv.tunnel < was.tunnel, `${level}: tighter gates and tunnels`);
  ok(lv.swing > was.swing && lv.blocks > was.blocks && lv.pack! < was.pack!, `${level}: bigger changes of height, more in the way, everything closer together`);
  ok(lv.grace! < was.grace!, `${level}: the full time asks for a finish nearer the best run`);
});

/* 3. The courses. */
for (const level of LEVELS) {
  const lv = HOVER_SKIM_LEVELS_V18[level];
  const all = HOVER18_DEALS[level].map((d) => hoverSkimCourseOf(d[0], level, REV));
  ok(new Set(all.map((c) => c.solids.map((q) => `${q.x},${q.y},${q.w},${q.h}`).join(";"))).size === all.length, `${level}: no two courses alike`);
  let whole = true;
  let clear = true;
  for (const c of all) {
    if (!c.solids.every((q) => [q.x, q.y, q.w, q.h].every(Number.isInteger) && q.w > 0 && q.h > 0)) whole = false;
    for (let x = 100; x < c.len; x += 60) {
      const y = hkClear(c, x * FP, 465 * FP) >> 8;
      if (c.solids.some((q) => x + 12 > q.x && x - 12 < q.x + q.w && y + 12 > q.y && y - 12 < q.y + q.h)) clear = false;
    }
    ok(c.solids.some((q) => q.lit & 1 && q.w > 200 && q.x < 1_100), `${level}: a runway to skip on in the launch`);
    ok(c.len === lv.len && c.parts.at(-1)!.x1 >= c.len - 1 && new Set(c.parts.map((p) => p.name)).size >= 7, `${level}: the full length, at least seven kinds of section`);
  }
  ok(whole, `${level}: every size a whole number`);
  ok(clear, `${level}: a way through everywhere`);
}

/* 4. The race is hoverRev 17's: on one course, with one base pace, the two stamps fly the same. */
{
  const course = hoverSkimCourseOf(HOVER18_DEALS.hard[0]![0], "hard", REV);
  const from = (rev: number): HoverSkimState => ({ ...hoverSkimGameFor("hard", 70, rev).init(1), course, base: 200_000 });
  const a = from(HOVER_REV_SKIM);
  const b = from(REV);
  const acts = hoverSkimProofs(REV).hard[0]!.acts;
  let same = true;
  for (let i = 0, act = 0; a.tick < 4_000; ) {
    while (i < acts.length && acts[i]![0] === a.tick + 1) act = acts[i++]![1];
    hoverSkimAdvance(a, act);
    hoverSkimAdvance(b, act);
    if (a.x !== b.x || a.y !== b.y || a.a !== b.a || a.gain !== b.gain || a.crashes !== b.crashes || a.skips !== b.skips) same = false;
  }
  ok(same && a.skips > 3, `the same thumbs on the same course fly the same race on both stamps (${a.skips} skips)`);
}

/* 5. After a crash: small steps, never through a long wall, never stuck. Careless thumbs (none at all, and drawn ones) crash 20 or so times a race. */
{
  let held = 0, safe = 0, any = 0, through = 0, longest = 0, slid = 0, crashes = 0;
  for (const level of LEVELS) for (const [n, [seed, best]] of HOVER18_DEALS[level].slice(0, 40).entries()) {
    const s = hoverSkimGameFor(level, best, REV).init(seed);
    for (let act = 0, r = seed, still = 0; !s.ended; ) {
      if (n % 2 && s.tick % 9 === 0) { r = (Math.imul(r, 1_103_515_245) + 12_345) >>> 0; act = (r >>> 16) & 3; }
      const { x, y, hold } = s;
      hoverSkimAdvance(s, act);
      const step = Math.abs(s.y - y) / FP;
      any = Math.max(any, step);
      if (hold) held = Math.max(held, step);
      else if (s.safe > 0) safe = Math.max(safe, step);
      still = !hold && s.tick > HK_START_TICKS + 1 && s.x - x < FP / 4 ? still + 1 : 0;
      if (still) slid++;
      longest = Math.max(longest, still);
      if ((hold || s.safe > 0) && s.course.solids.some((q) => q.w > HK_LONG && s.x > (q.x + 7) * FP && s.x < (q.x + q.w) * FP && s.y > (q.y + 7) * FP && s.y < (q.y + q.h - 7) * FP)) through++;
    }
    crashes += s.crashes;
  }
  console.log(`  after ${crashes} crashes: at most ${held.toFixed(1)} px a tick held, ${safe.toFixed(1)} px unhurt, ${any.toFixed(1)} px ever; ${slid} ticks slid along a wall, ${longest} at the longest`);
  ok(safe <= 12 && held <= 18 && any <= 18, `no jumps: at most 12 px a tick while it can't be hurt and 18 px held or ever (${safe.toFixed(1)}, ${held.toFixed(1)}, ${any.toFixed(1)})`);
  ok(through === 0, `a ship that can't be hurt never goes through a long wall (${through} ticks inside one)`);
  ok(slid > 500 && longest <= 90, `a long wall met by a ship that can't be hurt is slid along and left behind, never stuck (${slid} ticks, ${longest} at the longest)`);
}

/* 6. The score. */
for (const level of LEVELS) {
  const best = 70;
  const g = hoverSkimGameFor(level, best, REV);
  const base = g.init(HOVER18_DEALS[level][0]![0]);
  const grace = HOVER_SKIM_LEVELS_V18[level].grace!;
  const at = (seconds: number) => hoverSkimStdParts({ ...base, acted: 1, ended: 1, x: base.course.len * FP, tick: HK_START_TICKS + seconds * 60 })!.map((p) => p.points).join();
  ok(at(best + grace) === "150,50" && at(best + grace + 1) !== "150,50" && at(90) === "150,0", `${level}: 150 at the line, all 50 up to ${grace} s behind the best run, none at the 90 s`);
  ok(g.score({ ...base, acted: 1, ended: 2, x: base.course.len * FP - 1 }) === 149, `${level}: short of the line never more than 149`);
  const held = { ...base };
  while (!held.ended) hoverSkimAdvance(held, HK_BOTH);
  ok(g.score(held) < 100, `${level}: both engines held all the way pays ${g.score(held)}`);
}

if (failures.length) {
  for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
  console.log(`hover-levels-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`hover-levels-check: all ${checks} checks passed`);
