/**
 * bastion-armour-check (2 Jan 2027, the difficulty pass; ~20 s, no browser): Iron Wall's bastionRev 10
 * (docs/arcade-standard/bastion.md "bastionRev 10"): what a hit on each part does, that the marks sit on the parts they
 * mark, and that the words say what is open. arcade-difficulty-check bastion replays every deal's winning run to 200
 * through the server and the older rounds as they were.
 *
 *   bun scripts/bastion-armour-check.ts
 */
import { BASTION_REV_ARMOUR, BASTION_REV_PARTS, VALLEY_ARMOUR_MAX, VALLEY_BASE_MAX, VALLEY_LEVELS_V10, VALLEY_V10, valleyArmourOf, valleyOpenTakes, valleyStep, valleyTankRects, bastionValleyGameFor, type ValleyState } from "../src/lib/arcade/bastionValley";
import { drawValley } from "../src/lib/arcade/bastionValley.renderer";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { BASTION10_DEALS } from "../src/lib/duel/bastionDeal10.server";
import { BASTION9_DEALS } from "../src/lib/duel/bastionDeal9.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { withSeededRandom } from "../src/lib/duel/random";

let passed = 0, failed = 0;
const ok = (cond: unknown, label: string) => {
  if (cond) passed++;
  else failed++, console.log(`FAIL ${label}`);
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;

/* 1. What rooms deal, and the pin that deals the stamp before. */
for (const level of LEVELS) {
  const deal = (n: number) => withSeededRandom(1700 + n, () => generatePuzzle("bastion", level === "normal" ? undefined : ({ level } as never))) as unknown as { seed: number; bastionRev: number };
  for (let n = 0; n < 6; n++) {
    const now = deal(n), old = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => deal(n));
    ok(now.bastionRev === BASTION_REV_ARMOUR && BASTION10_DEALS[level].includes(now.seed), `${level} ${n}: rooms deal bastionRev 10 from its proved list`);
    ok(old.bastionRev === BASTION_REV_PARTS && BASTION9_DEALS[level].includes(old.seed), `${level} ${n}: arcadePreDifficulty deals bastionRev 9`);
  }
  ok(VALLEY_LEVELS_V10[level].waves.length === 5, `${level}: five waves`);
}
ok(LIVE_BANDS.bastion.rev === BASTION_REV_ARMOUR && VALLEY_ARMOUR_MAX + VALLEY_BASE_MAX === 200, "the live bands are bastionRev 10's: armour 150 and the wall 50");

/* 2. What a hit does, part by part. */
const shoot = (state: ValleyState, tank: number, part: "tracks" | "hull" | "turret") => {
  const s = structuredClone(state), t = s.tanks.find((q) => q.i === tank)!, r = valleyTankRects(t)[part];
  // A shell landing on the next tick, in the middle of the part (the tank held still).
  t.v = 0;
  s.shells = [{ x: (r[0] + r[2]) / 2, y: (r[1] + r[3]) / 2, from: s.tick, at: s.tick + 1 }];
  return valleyStep(s, null);
};
const ticksTo = (level: (typeof LEVELS)[number], kind: number, rev: number): ValleyState => {
  const g = bastionValleyGameFor(level, rev);
  let s = g.init(rev === BASTION_REV_ARMOUR ? BASTION10_DEALS[level][0]! : BASTION9_DEALS[level][0]!) as ValleyState;
  for (let n = 0; n < 5400; n++) {
    // Hold the wall up for as long as the search runs.
    s = { ...(g.step(s, null) as ValleyState), health: 50, ended: 0 } as ValleyState;
    const t = s.tanks.find((q) => q.kind === kind && valleyTankRects(q).hull[3] > 200);
    // On its own, so nothing stands in front of it.
    if (t && t.gun) return { ...s, tanks: [t] };
  }
  throw new Error(`${level}: no tank of kind ${kind}`);
};
for (const kind of [1, 2]) {
  const s = ticksTo("normal", kind, BASTION_REV_ARMOUR), t = s.tanks.find((q) => q.kind === kind && valleyTankRects(q).hull[3] > 200)!;
  const name = kind === 1 ? "a Medium" : "a Heavy", hp = (x: ValleyState) => x.tanks.find((q) => q.i === t.i)?.hp ?? 0;
  ok(hp(s) === VALLEY_V10.armour[kind] && hp(s) % VALLEY_V10.open === 0, `${name} starts on ${VALLEY_V10.armour[kind]} armour, whole plates of ${VALLEY_V10.open}`);
  ok(hp(shoot(s, t.i, "hull")) === hp(s) - 1, `${name}: a shell on the hull takes 1`);
  for (const part of ["tracks", "turret"] as const) {
    const broken = shoot(s, t.i, part), b = broken.tanks.find((q) => q.i === t.i)!;
    ok(b.hp === hp(s) && (part === "tracks" ? b.tracks === 0 : b.gun === 0), `${name}: the first shell on the ${part} breaks it and takes no armour`);
    ok(broken.marks.at(-1)?.r === (part === "tracks" ? 2 : 3), `${name}: the ${part} breaking is called out`);
    const again = shoot(broken, t.i, part);
    ok(hp(again) === hp(s) - 3 && again.marks.at(-1)?.r === 7, `${name}: a shell in the ${part}' gap takes 3, and is called out`);
    ok(hp(shoot(broken, t.i, "hull")) === hp(s) - 1, `${name}: the hull still takes 1 with the ${part} open`);
  }
}
ok(valleyArmourOf(0, 10) === 1 && valleyOpenTakes(9) === 2 && valleyArmourOf(1, 9) < valleyArmourOf(1, 10), "a Scout falls to one hit; bastionRev 9 keeps its double damage and its armour");

/* 3. Every mark sits on the part it marks, and the words on screen match what is open. */
type Draw = { k: string; x0: number; y0: number; x1: number; y1: number; lw: number; c: string };
const record = (s: ValleyState): { strokes: Draw[]; words: string[] } => {
  const strokes: Draw[] = [], words: string[] = [], set: Record<string, unknown> = {};
  let path: [number, number][] = [];
  const api: Record<string, (...a: never[]) => unknown> = {
    beginPath: () => void (path = []),
    moveTo: (x: number, y: number) => void path.push([x, y]),
    lineTo: (x: number, y: number) => void path.push([x, y]),
    roundRect: (x: number, y: number, w: number, h: number) => void path.push([x, y], [x + w, y + h]),
    stroke: () => void (path.length && strokes.push({ k: "s", x0: Math.min(...path.map((p) => p[0])), y0: Math.min(...path.map((p) => p[1])), x1: Math.max(...path.map((p) => p[0])), y1: Math.max(...path.map((p) => p[1])), lw: Number(set["lineWidth"]), c: String(set["strokeStyle"]) })),
    fillText: (t: string) => void words.push(t),
    measureText: (t: string) => ({ width: t.length * 7 }),
  } as never;
  const ctx = new Proxy({}, { get: (_, k) => (k === "canvas" ? { width: 390, height: 720 } : (api[String(k)] ?? (() => ({ addColorStop() {} })))), set: (_, k, v) => ((set[String(k)] = v), true) }) as unknown as CanvasRenderingContext2D;
  drawValley(ctx, s, { width: 390, height: 720, dpr: 1 } as never);
  return { strokes, words };
};
{
  const s = ticksTo("normal", 1, BASTION_REV_ARMOUR), t = s.tanks.find((q) => q.kind === 1 && valleyTankRects(q).hull[3] > 200)!;
  const clear = { ...s, aimX: 380, aimY: 590, shells: [] } as ValleyState;
  let marks = 0, worst = 0;
  const fits = (state: ValleyState, color: string, part: "tracks" | "turret") => {
    const r = valleyTankRects(state.tanks.find((q) => q.i === t.i)!)[part];
    for (const d of record(state).strokes.filter((q) => q.c === color && q.x0 > r[0] - 8 && q.x1 < r[2] + 8 && q.y0 > r[1] - 8 && q.y1 < r[3] + 8)) {
      marks++;
      // The dark line under the mark is a little wider than the mark itself.
      const half = d.lw / 2 + 1;
      worst = Math.max(worst, r[0] - (d.x0 - half), r[1] - (d.y0 - half), d.x1 + half - r[2], d.y1 + half - r[3]);
      ok(d.x1 - d.x0 > (r[2] - r[0]) * 0.8, `marks: the ${part}' mark is as wide as the part`);
    }
  };
  fits(clear, "#7FD6FF", "tracks");
  fits(clear, "#FF8A4C", "turret");
  const cut = shoot(clear, t.i, "tracks"), silent = shoot(clear, t.i, "turret");
  fits(cut, "#FFD45E", "tracks");
  fits(silent, "#FFD45E", "turret");
  ok(marks >= 4 && worst <= 2, `marks: corners and gold frames within 2 px of the parts they mark (${marks}, worst ${worst.toFixed(1)} px)`);
  const fresh = record({ ...clear, cut: 0, silenced: 0 }).words;
  ok(["Break the cannon", "or the tracks", "to open it up"].every((w) => fresh.includes(w)) && !fresh.includes("×3"), "words: before the first part is broken, what to hit and why");
  const open = record(cut).words;
  ok(["It’s open!", "Shoot the gap ×3", "×3", "TRACKS CUT", "it can’t move"].every((w) => open.includes(w)), "words: once it is open, where to shoot, and what the hit did");
  ok(["CANNON OUT", "it can’t fire"].every((w) => record(silent).words.includes(w)), "words: a silenced cannon says it can't fire");
  ok(record(shoot(cut, t.i, "tracks")).words.includes("−3 ARMOUR"), "words: a shell in the gap says what it took");
}
const help = JSON.stringify(PUZZLE_INSTRUCTIONS.bastion);
ok(help.includes(`takes ${VALLEY_V10.open} armour`) && help.includes(`have ${VALLEY_V10.armour[1]} armour`) && help.includes(`have ${VALLEY_V10.armour[2]}`), "help: the gap and each tank's armour, from the game's own numbers");

console.log(`${failed ? "FAIL " : ""}bastion-armour-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
