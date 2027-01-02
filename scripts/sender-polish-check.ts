/**
 * sender-polish-check: Return to Sender on senderRev 2 (30 Dec 2026; docs/arcade-standard/sender.md, "Rev 2").
 *
 *  1. senderRev 1 is untouched: the runs in scripts/fixtures/sender-rev1.json, recorded before rev 2 was written, score the same.
 *  2. The send-off: a shot let go of on a line that just passes its own sender is turned onto it, never by more than the level's
 *     cap, never towards another ship, and the aim line says home only when the shot gets there.
 *  3. A slip: a finger back at once, near by, keeps the well, its time and its missiles; late or far off it does not.
 *  4. Two from one lift: both home is a double return, once, and they never take each other out.
 *  5. The deal: rev 2 at every level; 1 and 2 are read, others refused.
 *  6. Every dealt seed reaches 200 through the server's grade on rev 2: a winning log for each, scripts/fixtures/sender-rev2-wins.json
 *     (scripts/sender-rev2-wins.ts), every one replayed here.
 *  7. The lazy plays still pay little (a sample; every seed with --full).
 *
 *   bun scripts/sender-polish-check.ts [--full]
 */
import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SENDER_COOL_LIFT, SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_LEVELS, SENDER_REGRASP, SENDER_REGRASP_NEAR, SENDER_REV_SECOND, senderAim, senderGameFor, type SenderMissile, type SenderRev, type SenderState,
} from "../src/lib/arcade/sender";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { senderDealOf } from "../src/lib/duel/sender";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generateSender } from "../src/lib/duel/sender.server";
import { SENDER_DEALS } from "../src/lib/duel/senderDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { SENDER_LAZY, SENDER_LAZY_MOST, senderLazyRun } from "./sender-lazy";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const U = 256;
// Rooms deal senderRev 3 since 1 Jan 2027 (sender-blink-check); this check is senderRev 2's, on the older list.
setDealPin("senderPreVolley", true);
let bad = 0;
function ok(cond: boolean, label: string): void {
  if (!cond) bad++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
}
const read = <T>(file: string): T => JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8")) as T;
const puzzle = (level: Level, seed: number, rev: number) => ({ type: "sender", seed, senderRev: rev, ...(level === "normal" ? {} : { level }) }) as never;
const grade = (p: never, answer: string) => gradeAnswer(p, answer, 0) as unknown as { score: number; extra: Record<string, unknown> };
const hold = (s: SenderState, a: number, b: number): ArcadeInputEvent => ({ t: s.tick + 1, k: SENDER_INPUT_HOLD, a, b, c: 0, d: 0 });
const lift = (s: SenderState): ArcadeInputEvent => ({ t: s.tick + 1, k: SENDER_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });

/* 1. The first stamp. */
{
  const { runs } = read<{ runs: { level: Level; seed: number; play: string; answer: string; score: number; parts: number[] }[] }>("sender-rev1.json");
  const off = runs.filter((r) => {
    const g = grade(puzzle(r.level, r.seed, 1), r.answer);
    return g.score !== r.score || g.extra["flagged"] || g.extra["part_core"] !== r.parts[0];
  });
  ok(runs.length === 16 && off.length === 0, `senderRev 1: ${runs.length} recorded runs replay and score as they did (${off.map((r) => `${r.level} ${r.play}`).join(", ") || "all"})`);
}

/** The first ship over the middle, silent, and missiles of our own placing held in a well at (195, 460) that is let go of next tick. */
function held(rev: SenderRev, level: Level, shots: (Partial<SenderMissile> & { x: number; y: number })[]): SenderState {
  const g = senderGameFor(level, rev);
  let s = g.init(SENDER_DEALS[level][0]!);
  while (!s.ships.length) s = g.step(s, null);
  const plan = { ...s.ships[0]!.plan, kind: "gun" as const, x: 195, y: 160, first: 100_000 };
  const ship = { ...s.ships[0]!, kind: "gun" as const, y: 160 * U, plan, fire: 100_000 };
  const missiles = shots.map((m, i) => ({ id: 900 + i, from: ship.id, colour: plan.colour, heavy: false, speed: 700, speed0: 500, caught: true, side: 1, ring: 60 * U, bearing: 0, swept: 20_000, yours: true, angle: 49152, ...m, })) as SenderMissile[];
  return { ...s, ships: [ship], missiles, acted: 1, well: { x: 195 * U, y: 460 * U, tx: 195, ty: 460, t: 50 } };
}
const flown = (s: SenderState, rev: SenderRev, n: number, each?: (s: SenderState) => void): SenderState => {
  const g = senderGameFor(s.level, rev);
  for (let i = 0; i < n && !s.ended; i++) {
    s = g.step(s, null);
    each?.(s);
  }
  return s;
};

/* 2. The send-off. */
for (const level of LEVELS) {
  const cap = SENDER_LEVELS[level].sendOff;
  let [turned, most, broken, foreign, helped, plain] = [0, 0, 0, 0, 0, 0];
  for (let a = 49152 - 6000; a <= 49152 + 6000; a += 150) {
    for (const rev of [1, 2] as const) {
      const s = held(rev, level, [{ x: 195 * U, y: 420 * U, angle: a }]);
      // What the drawing says on the frame before the lift, and what the lift does.
      const after = senderGameFor(level, rev).step(s, lift(s));
      const aim = senderAim(after.ships, { ...after.missiles[0]!, x: s.missiles[0]!.x, y: s.missiles[0]!.y, angle: a }, level, rev)!;
      const by = Math.abs(after.missiles[0]!.angle - a);
      const home = flown(after, rev, 200).returned === 1;
      if (rev === 1) {
        if (by) broken++;
        if (home) plain++;
      } else {
        if (by) turned++;
        most = Math.max(most, by);
        if (home) helped++;
        if (aim.home !== home) broken++;
      }
    }
    const s = held(2, level, [{ x: 195 * U, y: 420 * U, angle: a, from: 12345 }]);
    if (senderGameFor(level, 2).step(s, lift(s)).missiles[0]!.angle !== a) foreign++;
  }
  ok(turned > 0 && most <= cap && broken === 0 && foreign === 0, `send-off: ${level}, turned by ${most} at most (cap ${cap}, ${((cap * 360) / 65536).toFixed(0)} degrees), "home" is always so, and another ship's shot is never turned (${broken}, ${foreign})`);
  ok(helped > plain && helped < 60, `send-off: ${level}, ${helped} of 81 lines go home, ${plain} without it: it still has to be aimed`);
}
ok(LEVELS.every((l, i) => i === 0 || SENDER_LEVELS[l].sendOff <= SENDER_LEVELS[LEVELS[i - 1]!].sendOff), "send-off: no kinder on a harder level");

/* 3. A slip of the finger. */
{
  const slip = (rev: SenderRev, away: number, off: number) => {
    const g = senderGameFor("normal", rev);
    let s = held(rev, "normal", [{ x: 195 * U, y: 400 * U, angle: 0 }]);
    s = g.step(s, lift(s));
    for (let i = 1; i < away; i++) s = g.step(s, null);
    return g.step(s, hold(s, 195 + off, 460));
  };
  const [kept, late, far, old] = [slip(2, 3, 10), slip(2, SENDER_REGRASP + 1, 10), slip(2, 3, SENDER_REGRASP_NEAR + 10), slip(1, 3, 10)];
  ok(!!kept.well && kept.well.t >= 50 && kept.missiles[0]!.caught && kept.missiles[0]!.yours && !kept.moments.some((m) => m.k === "well"), "slip: back after 3 ticks it is the same well, with the time it had left and its missile still yours");
  ok(!!late.well && late.well.t <= 2, "slip: back after the time it is a fresh well");
  ok(!far.well && !old.well && far.cool > 0 && SENDER_COOL_LIFT > 3, "slip: put down far off, or on rev 1, the wait after a lift still holds");
}

/* 4. The double return. */
{
  const twice = (rev: SenderRev) => {
    let doubles: number[] = [];
    let s = held(rev, "normal", [{ x: 190 * U, y: 420 * U, angle: 49152 }, { x: 196 * U, y: 426 * U, angle: 49152 }]);
    s = { ...s, ships: [{ ...s.ships[0]!, kind: "flag", plan: { ...s.ships[0]!.plan, kind: "flag" } }] };
    s = senderGameFor("normal", rev).step(s, lift(s));
    const taken = s.missiles.length < 2;
    s = flown(s, rev, 200, (q) => (doubles = [...doubles, ...q.moments.filter((m) => m.t === q.tick && m.k === "double").map((m) => m.n)]));
    return { doubles, taken, own: s.ships[0]?.own ?? 0 };
  };
  const [one, two] = [twice(1), twice(2)];
  ok(one.taken && one.doubles.length === 0, "double: on rev 1 two shots let go of side by side took each other out");
  ok(!two.taken && two.own === 2 && two.doubles.join() === "2", `double: on rev 2 both go home and it is called once (${two.own} home, called ${two.doubles.length})`);
}

/* 5. The deal. */
ok(LEVELS.every((l) => Array.from({ length: 200 }, (_, i) => generateSender(i, l)).every((p) => p.senderRev === 2 && p.senderRev === SENDER_REV_SECOND && SENDER_DEALS[l].includes(p.seed))), "deal: every level deals senderRev 2 from its proved list");
ok([1, 2].every((r) => senderDealOf(puzzle("normal", 5, r)) !== null) && [0, 4, undefined].every((r) => senderDealOf(puzzle("normal", 5, r as never)) === null), "deal: revisions 1 and 2 are read, one this app does not know is refused");
ok(senderGameFor("normal").init(5).rev === 1, "deal: a game asked for without a revision is the first one");

/* 6. The proof. */
{
  const wins = read<Record<Level, Record<string, string>>>("sender-rev2-wins.json");
  for (const level of LEVELS) {
    const short = SENDER_DEALS[level].filter((seed) => {
      const answer = wins[level]?.[seed];
      if (!answer) return true;
      const g = grade(puzzle(level, seed, 2), answer);
      return g.score !== 200 || Boolean(g.extra["flagged"]);
    });
    ok(short.length === 0, `proof: ${level}, ${SENDER_DEALS[level].length - short.length} of ${SENDER_DEALS[level].length} dealt seeds reach 200 on senderRev 2 (${short.join(", ") || "none short"})`);
  }
}

/* 7. The lazy plays. */
for (const level of LEVELS)
  for (const play of SENDER_LAZY) {
    const got = SENDER_DEALS[level].filter((_, i) => FULL || i % 6 === LEVELS.indexOf(level)).map((seed) => senderGameFor(level, 2).score(senderLazyRun(seed, level, play, 2)));
    const mean = got.reduce((a, b) => a + b, 0) / got.length;
    ok(mean < 100 && Math.max(...got) < SENDER_LAZY_MOST, `lazy: ${level}, ${play} pays ${mean.toFixed(0)} on average and ${Math.max(...got)} at best over ${got.length} seeds`);
  }

console.log(bad ? `FAIL  sender-polish-check: ${bad} failed` : "PASS  sender-polish-check");
process.exit(bad ? 1 : 0);
