/**
 * Flightpath's simulated hands (a review tool, not a check): how four hands score on bullRev 11 and 12 by level. Each sees
 * the sight a reaction late, drags it to the gold with an error, corrects once, then lets go when the sight has steadied.
 * None knows about wind or a lead: they put what the screen shows on the gold, as a new player does.
 *
 *   bun scripts/sports-feel/bullseye-hands.ts [--runs=12]
 */
import { BULLSEYE_REV_TRUE, FP_DRAW, FP_DRAW_MAX, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, fpBossAt, fpInit, fpReticle, fpScore, fpSettings, fpSight, fpStep, fpSway, type FpState } from "../../src/lib/arcade/flight10";
import { LEVELS } from "../sports-gameplay/proof";

/** Reaction (ticks), the first drag's error and the corrected one's (cm). */
const HANDS = { weak: [24, 9, 5], average: [18, 6, 3], good: [14, 4, 1.8], great: [11, 2.5, 1] } as const;
const RUNS = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 12);

function play(rev: number, level: (typeof LEVELS)[number], hand: keyof typeof HANDS, seed: number): number {
  const [react, first, second] = HANDS[hand];
  let n = seed * 7919 + 17;
  const rnd = () => ((n = (n * 48271) % 2147483647), n / 2147483647);
  const bell = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  let s: FpState = fpInit(seed, level, rev);
  const seen: { x: number; y: number }[] = [];
  let at = -1;
  let k = 0;
  let from = { x: 0, y: 0 };
  let err = { x: 0, y: 0 };
  let steadyFor = 0;
  while (!s.ended) {
    if (s.phase !== FP_READY && s.phase !== FP_DRAW) {
      s = fpStep(s, null);
      continue;
    }
    if (at !== s.arrowIndex) (at = s.arrowIndex), (k = 0), (seen.length = 0), (from = { x: s.aimX, y: s.aimY }), (err = { x: bell() * first, y: bell() * first }), (steadyFor = 0);
    k++;
    const boss = fpBossAt(s.setup.arrows[s.arrowIndex]!, s.tick);
    // How far the middle of the sight is from the gold on the screen (quarter cm), a little late.
    const mid = rev >= BULLSEYE_REV_TRUE ? { x: fpReticle(s).cx, y: fpReticle(s).cy } : (({ x, y }, w) => ({ x: x - w.x, y: y - w.y }))(fpSight(s), fpSway(s));
    seen.push({ x: (boss.x - mid.x) / 64 + s.aimX, y: (boss.y - mid.y) / 64 + s.aimY });
    if (k < react) {
      s = fpStep(s, null);
      continue;
    }
    if (k === react + 44) err = { x: bell() * second, y: bell() * second };
    const want = seen[Math.max(0, seen.length - 1 - Math.floor(react / 2))]!;
    const u = Math.min(1, (k - react) / 26);
    const e = u * u * (3 - 2 * u);
    const step = k > react + 26 ? 0.25 : 1;
    const goal = { x: want.x + err.x * 4, y: want.y + err.y * 4 };
    const b = Math.round(step === 1 ? from.x + (goal.x - from.x) * e : s.aimX + (goal.x - s.aimX) * step);
    const c = Math.round(step === 1 ? from.y + (goal.y - from.y) * e : s.aimY + (goal.y - s.aimY) * step);
    const still = Math.abs(b - s.aimX) + Math.abs(c - s.aimY) < 2;
    const aim = still && rev < BULLSEYE_REV_TRUE ? { b: s.aimX, c: s.aimY } : { b, c };
    if (s.breath === 1) steadyFor++;
    const go = steadyFor > react + 4 || (k > 200 && s.drawV >= FP_DRAW_MAX) || s.breathUsed >= fpSettings(s).breath;
    const same = aim.b === s.aimX && aim.c === s.aimY && s.phase === FP_DRAW && s.drawV >= FP_DRAW_MAX;
    s = fpStep(s, go ? { t: s.tick + 1, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, ...aim, d: 0 } : same ? null : { t: s.tick + 1, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, ...aim, d: 0 });
  }
  if (process.argv.includes("--log") && seed === 1) console.log(rev, level, hand, s.arrows.map((a) => (a.x10 ? "X" : a.ring)).join(" "), (s.endedTick / 60).toFixed(0));
  return fpScore(s);
}
for (const rev of [11, 12]) for (const level of LEVELS) {
  const row = (Object.keys(HANDS) as (keyof typeof HANDS)[]).map((h) => {
    const all = Array.from({ length: RUNS }, (_, i) => play(rev, level, h, i + 1)).sort((a, b) => a - b);
    return `${h} ${all[Math.floor(RUNS / 2)]} (${all[Math.floor(RUNS * 0.1)]} to ${all[Math.floor(RUNS * 0.9)]})`;
  });
  console.log(`bullRev ${rev} ${level.padEnd(6)} ${row.join("  ")}`);
}
