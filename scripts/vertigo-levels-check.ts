/**
 * vertigo-levels-check: Vertigo on vertigoRev 5 (2 Jan 2027, the levels made real; docs/arcade-standard/vertigo.md "vertigoRev 5").
 * The race itself (the thumbs, the sim, the camera) is vertigoRev 4's and vertigo-roll-check holds it. No browser.
 *
 *  1. Rooms deal vertigoRev 5 on the 90 second clock from its own proved deal; pinned (vertigoPreLevels), vertigoRev 4 as before.
 *  2. The deal: every course dealt scores exactly 200 through the server's grade of the dealt puzzle; no two are alike but for a mirror,
 *     none crosses itself, and the road drawn has no seam.
 *  3. The levels: each asks more than the last: quicker, narrower, longer, sharper, longer gaps, more of the tests that take a move
 *     (walls, sharp corners, split roads), a low road that bends more, a full time nearer the best run; and even the best runs are later.
 *  4. A ball only kept to the middle and hopped over the gaps is home on Easy at the most, and gets less far at every level.
 *  5. Sharp corners are made on back spin and on no other move. The speed part, the score short of the gate, the older stamp's numbers.
 *
 *   bun scripts/vertigo-levels-check.ts [--full]   (section 5's corners on every course; ten of a level without)
 */
import { VERTIGO_REV_DEALT, VG_LEVEL_ORDER } from "../src/lib/arcade/vertigo";
import { VERTIGO_REV_LEVELS, VR_RUN_TICKS, vertigoRollGameFor, vrCourseOf, vrInit, vrStdParts, vrTarget, type VrState } from "../src/lib/arcade/vertigoRoll";
import { VR_ALL, VR_LEVELS, VR_LEVELS_V5, VR_PAR_SPAN, vrCourse, type VrKind } from "../src/lib/arcade/vertigoRollCourse";
import { vrSeam } from "../src/lib/arcade/vertigoRollView";
import { generateVertigo } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { VERTIGO_V5_DEAL } from "../src/lib/duel/vertigoDealV5.server";
import { middle, vrTime } from "./vertigo-levels-deal";
import { vertigoRollProofs } from "./vertigo-roll-line";
import { sharpCorners } from "./vertigo-roll-sharp";

const FULL = process.argv.includes("--full"), REV = VERTIGO_REV_LEVELS;
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
const mid = (v: readonly number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/* 1. Rooms and the pin. */
ok(REV === 5 && VERTIGO_REV_DEALT === REV, "stamp: rooms deal vertigoRev 5");
for (const level of VG_LEVEL_ORDER) {
  const p = generateVertigo(level), was = withDealOptions({ pins: ["vertigoPreLevels"] }, () => generateVertigo(level));
  ok(p.vertigoRev === REV && p.timeLimitMs === 93_000 && VERTIGO_V5_DEAL[level].includes(p.seed), `rooms: ${level} deals vertigoRev 5 from its proved deal`);
  ok(was.vertigoRev === 4 && was.timeLimitMs === 93_000, `rooms: ${level} pinned before the levels, vertigoRev 4 on the same clock`);
}

/* 2. Every course dealt. */
const proofs = vertigoRollProofs(REV), best = new Map<string, number>(), asks = new Map<string, number>();
const TESTS: readonly VrKind[] = ["wall", "back", "stones", "side", "three", "two"];
for (const level of VG_LEVEL_ORDER) {
  const deal = VERTIGO_V5_DEAL[level], shapes = new Map<string, number>(), pars: number[] = [], units: number[] = [], tests: number[] = [];
  let short = 0, seam = 0, crossed = 0, late = 0;
  deal.forEach((seed, i) => {
    const puzzle = { type: "vertigo", seed, vertigoRev: REV, timeLimitMs: 93_000, ...(level === "normal" ? {} : { level }) } as PuzzleData;
    if (gradeAnswer(puzzle, proofs[level][i]!, 93_000 - 70_000, 93_000).score !== 200) short++;
    const c = vrCourse(seed, level, REV), flip = (Math.sign(c.pieces.find((p) => p.k)?.k ?? 1) || 1);
    const shape = `${c.sections.map((q) => q.kind).join()}|${c.pieces.map((p) => `${Math.round((p.k * flip) / 400)}:${Math.round(p.len / (1 << 20))}`).sort().join()}`;
    shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
    seam = Math.max(seam, vrSeam(c));
    if (c.draws >= 39) crossed++;
    if (vrTarget({ seed, lv: VG_LEVEL_ORDER.indexOf(level), rev: REV }) > VR_RUN_TICKS - 180) late++;
    pars.push(c.par / 60); units.push(c.units); tests.push(c.sections.filter((q) => TESTS.includes(q.kind)).length);
  });
  ok(deal.length >= 100 && new Set(deal.map((s) => Math.floor(s / VR_PAR_SPAN))).size === deal.length, `deal: ${level} has 100 or more different courses (${deal.length})`);
  ok(proofs[level].length === deal.length && short === 0, `deal: every ${level} course scores 200 through the server's grade (${short} short)`);
  ok([...shapes.values()].every((n) => n <= 2), `deal: no two ${level} courses are alike but for a mirror`);
  ok(seam < 0.01 && crossed === 0, `deal: the ${level} road has no seam and never crosses itself (${seam.toFixed(4)}, ${crossed})`);
  ok(late === 0, `deal: on every ${level} course the speed part has at least 3 seconds to fall in`);
  best.set(level, mid(pars)); asks.set(level, mean(tests)); best.set(`${level} units`, mean(units));
  console.log(`  ${level}: ${deal.length} courses, every one 200 through the server's grade; best runs ${Math.min(...pars).toFixed(1)} to ${Math.max(...pars).toFixed(1)} s, the middle one ${mid(pars).toFixed(1)} s; ${mean(units).toFixed(0)} units, ${mean(tests).toFixed(1)} sections that ask for a move`);
}

/* 3. The levels. */
VG_LEVEL_ORDER.forEach((level, i) => {
  if (!i) return;
  const a = VR_LEVELS_V5[VG_LEVEL_ORDER[i - 1]!], b = VR_LEVELS_V5[level], was = VG_LEVEL_ORDER[i - 1]!;
  ok(b.base > a.base && b.wide < a.wide && b.thin < a.thin && b.slab < a.slab, `${level}: quicker and narrower than the level before`);
  ok(b.sharp > a.sharp && b.side > a.side && b.back > a.back && b.gap[0] > a.gap[0] && b.leap[0] > a.leap[0], `${level}: sharper corners and longer gaps`);
  ok(b.low! > a.low! && b.grace! < a.grace!, `${level}: a low road that bends more, and the full time asks for a finish nearer the best run`);
  const road = (l: string) => best.get(`${l} units`)! / asks.get(l)!;
  ok(road(level) < road(was), `${level}: less road to each test (${road(was).toFixed(0)} units, now ${road(level).toFixed(0)})`);
  ok(best.get(`${level} units`)! > best.get(`${was} units`)!, `${level}: a longer course (${best.get(`${was} units`)!.toFixed(0)}, now ${best.get(`${level} units`)!.toFixed(0)})`);
  ok(asks.get(level)! > asks.get(was)! + 0.5, `${level}: more sections that ask for a move (${asks.get(was)!.toFixed(1)}, now ${asks.get(level)!.toFixed(1)})`);
  ok(best.get(level)! > best.get(was)! + 1, `${level}: even the best run takes longer (${best.get(was)!.toFixed(1)} s, now ${best.get(level)!.toFixed(1)} s)`);
});

/* 4. The one rule: keep to the middle, hop the gaps. */
{
  const took = VG_LEVEL_ORDER.map((level) => mid(VERTIGO_V5_DEAL[level].slice(0, 30).map((seed) => vrTime(middle(seed, level)))));
  took.forEach((t, i) => { if (i) ok(t > took[i - 1]! && t > 97, `${VG_LEVEL_ORDER[i]}: a ball only kept to the middle and hopped is not home, by more than on the level before (${took.map((q) => q.toFixed(0)).join(", ")} s)`); });
}

/* 5. Sharp corners, the score. */
for (const level of VG_LEVEL_ORDER) {
  let other = 0, missed = 0, corners = 0;
  for (const seed of VERTIGO_V5_DEAL[level].slice(0, FULL ? 60 : 10)) { const q = sharpCorners(seed, level, 99, REV); other += q.other; missed += q.corners - q.back; corners += q.corners; }
  ok(corners > 0 && other === 0 && missed === 0, `${level}: ${corners} sharp corners made on back spin and on no other move (${missed} missed, ${other} another way)`);
  const seed = VERTIGO_V5_DEAL[level][0]!, full = vrTarget({ seed, lv: VG_LEVEL_ORDER.indexOf(level), rev: REV });
  const at = (pct: number, endTick = VR_RUN_TICKS): VrState => ({ ...vrInit(seed, level, REV), acted: 1, ended: pct >= 100 ? 1 : 3, best: Math.min(VR_ALL, Math.ceil((VR_ALL * pct) / 100)), tick: endTick, endTick });
  const pts = (s: VrState) => vrStdParts(s).map((p) => p.points).join();
  ok(full === vrCourseOf(at(0)).par + VR_LEVELS_V5[level].grace!, `${level}: the target is the level's ${VR_LEVELS_V5[level].grace! / 60} s behind the course's best run`);
  ok(pts(at(100, full)) === "150,50" && pts(at(100, full + 60)) !== "150,50" && pts(at(100)) === "150,0", `${level}: 150 at the gate, all 50 at the target, none at the buzzer`);
  const g = vertigoRollGameFor(level, REV);
  ok(g.score(at(99.9999)) === 149 && g.score(at(0)) === 1 && g.score(vrInit(seed, level, REV)) === 0, `${level}: 0 to 149 short of the gate, nothing for a ball nobody touched`);
  // The same race: on one course the two stamps' states differ in the stamp alone.
  const a = vertigoRollGameFor(level).init(seed), b = g.init(seed);
  ok(JSON.stringify({ ...a, rev: 0 }) === JSON.stringify({ ...b, rev: 0 }) && a.rev === 4 && b.rev === 5, `${level}: a race starts as vertigoRev 4's did`);
  ok(VR_LEVELS[level].grace === undefined && vrTarget(vrInit(seed, level)) === vrCourseOf(vrInit(seed, level)).par, `${level}: vertigoRev 4's target is still the best run itself`);
}

if (failures.length) {
  for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
  console.log(`vertigo-levels-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`vertigo-levels-check: all ${checks} checks passed`);
