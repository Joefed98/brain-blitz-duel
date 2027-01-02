/**
 * Rainbow Bridge inkRev 19 (flexible ink, Stage 1; docs/gameplay/games/inkbridge.md, docs/arcade-standard/inkbridge.md):
 *  1. The deal: every level deals inkRev 19, every one of its 120 deals can come up, and inkPreFlex deals inkRev 18 still.
 *  2. The proof: stored runs, drawn at a human's pace, replay through the server to exactly 200 with every part full.
 *  3. The courses: the agreed pots, birds, moving pots, anchors and live levels; the ink is never less than the par; a live
 *     level's first line does not pot the coin by itself.
 *  4. Flexible ink: stiff near a hold, springier further away; anchors hold; many short strokes are one long one; the
 *     drawn bend and its preview are the sim's own, within 2 px of what the coin rolls on.
 *  5. The run: refunds, a failed drop, live drawing's safeguards, the coin in the air at the buzzer.
 *  6. inkRev 18 and earlier carry none of the new state. Help, levels and stamps read inkRev 19.
 *
 *   bun scripts/ink-flex-check.ts [--full]
 */
import * as ink from "../src/lib/arcade/inkBridge";
import type { InkState } from "../src/lib/arcade/inkBridge";
import * as F from "../src/lib/arcade/inkFlex";
import { INK_PLUCK_LEVELS } from "../src/lib/arcade/inkPluck";
import { inkBentSegs } from "../src/lib/arcade/inkBridge.renderer";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { checkFlexCourses, drop, INK_FLEX_NAMES, preAlone, slotOf, type Stroke } from "./ink-flex-courses";
import { FULL_DEPTH } from "./check-depth";

let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};

console.log("1. The deal");
for (const level of INK_FLEX_NAMES) {
  const opts = level === "normal" ? undefined : { level };
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("inkbridge", opts as never) as unknown as { seed: number; inkRev: number };
    // Changed 26 Dec 2026 (routine consequence of inkRev 20): arcadePreB deals inkRev 19, as rooms did.
    const now = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
    const again = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
    const old = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["inkPreFlex"] }, deal));
    ok(now.inkRev === 19, `${level} ${n}: rooms deal inkRev 19`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.inkRev === 18, `${level} ${n}: inkPreFlex deals inkRev 18`);
  }
}
{
  const seen = new Set<number>();
  for (let s = 1; s <= 4000; s++) seen.add(F.inkFlexDeal(s * 7919));
  ok(seen.size === F.INK_FLEX_DEALS && [...seen].every((d) => d >= 0 && d < F.INK_FLEX_DEALS), `all ${F.INK_FLEX_DEALS} deals come up (${seen.size})`);
}

console.log("2. The proof");
{
  const r = checkFlexCourses(FULL_DEPTH ? 1 : 10);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  console.log(`  ${r.replayed} of ${4 * F.INK_FLEX_DEALS} stored runs replayed to exactly 200`);
}

console.log("3. The courses");
const POT = { easy: 110, normal: 64, hard: 58, expert: 58 } as const;
const LIVE_FROM = { easy: 10, normal: 8, hard: 7, expert: 6 } as const;
let across = 0;
let birded = 0;
for (const level of INK_FLEX_NAMES) {
  ok(F.inkFlexLiveFrom(level) === LIVE_FROM[level], `${level}: live from level ${LIVE_FROM[level] + 1}`);
  const texts = new Set<string>();
  for (let deal = 0; deal < F.INK_FLEX_DEALS; deal++) {
    const list = F.inkFlexCourse(level, deal);
    texts.add(JSON.stringify(list));
    ok(list.length === 10, `${level} ${deal}: ten levels`);
    let sways = 0;
    for (const [i, l] of list.entries()) {
      const at = `${level} ${deal}, level ${i + 1}`;
      const slot = slotOf(level, i);
      const birds = l.blocks.length;
      ok(l.potW === POT[level], `${at}: the pot is ${POT[level]} px`);
      ok(l.slideAmp > 0 === slot.moving, `${at}: the pot ${slot.moving ? "moves" : "stands still"}`);
      ok(birds <= slot.birds && birds >= slot.birds - 1, `${at}: ${slot.birds} birds, or one fewer (${birds})`);
      ok(l.ink! >= l.inkPar! && l.inkPar! > 0, `${at}: no less ink than the par`);
      ok(!l.clouds && !l.shamrock && !l.star && !l.silver && !l.wind, `${at}: no clouds to bounce on, clovers or pickups`);
      ok(l.anchors!.length <= 4 && l.anchors!.every((a) => a.x >= 12 && a.x <= 378 && a.y >= 120 && a.y <= 640), `${at}: anchors in the sky`);
      ok((l.guide === 1) === (level === "easy" && i === 0) && (!l.guide || l.anchors!.length === 2), `${at}: only Easy's first level marks a bridge, between two anchors`);
      if (l.blocks.some((b) => b.sway)) sways++;
      // Does a bird stand in the straight way from the spout to the pot?
      if (birds) {
        birded++;
        const hit = l.blocks.some((b) => {
          for (let k = 0; k <= 40; k++) {
            const x = l.spoutX + ((l.bucketX - l.spoutX) * k) / 40;
            const y = 84 + ((l.bucketY - 84) * k) / 40;
            if (x > b.x0 - 20 && x < b.x1 + 20 && y > b.y - 20 && y < b.y + 52) return true;
          }
          return false;
        });
        if (hit) across++;
      }
    }
    ok(level === "expert" ? sways >= 4 : sways === 0, `${level} ${deal}: birds sway on Expert alone (${sways} levels)`);
  }
  ok(texts.size === F.INK_FLEX_DEALS, `${level}: ${F.INK_FLEX_DEALS} different deals (${texts.size})`);
  if (level !== "easy")
    for (const deal of FULL_DEPTH ? Array.from({ length: 60 }, (_, i) => 2 * i) : [0, 34, 70])
      for (const l of F.inkFlexCourse(level, deal).slice(LIVE_FROM[level])) ok(!preAlone(l), `${level} ${deal}: a live level's first line does not pot the coin alone`);
  const mirror = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: object }> }>)["inkbridge"]!.levels[level];
  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(INK_PLUCK_LEVELS[level]), `${level}: gameLevels.ts copies INK_PLUCK_LEVELS`); // Changed 1 Jan 2027 (routine consequence of inkRev 22). Changed 26 Dec 2026 (routine consequence of inkRev 20): the registry mirrors the dealt stamp's levels
}
ok(across / birded > 0.5, `most levels with birds have one across the straight way to the pot (${across} of ${birded})`);
{
  const rules = F.INK_FLEX_LEVELS;
  ok(rules.easy.inkPct > rules.normal.inkPct && rules.normal.inkPct > rules.hard.inkPct && rules.hard.inkPct > rules.expert.inkPct, "less ink at every level");
}

console.log("4. Flexible ink");
const G = F.inkFlexGame();
ok(F.inkFlexGive(0) === 0 && F.inkFlexGive(F.INK_FLEX.rigid) === 0 && F.inkFlexGive(F.INK_FLEX.full) === 256 && F.inkFlexGive(900) === 256, "stiff up to `rigid`, all it can give from `full`");
for (let d = 1; d <= 200; d++) ok(F.inkFlexGive(d) >= F.inkFlexGive(d - 1), `the give never falls with distance (${d} px)`);
const empty = (anchors: { x: number; y: number }[] = []): ink.InkLevel => ({ ...F.inkFlexCourse("normal", 0)[0]!, spoutX: 195, blocks: [], bucketX: 40, bucketY: 700, slideAmp: 0, anchors });
const line = (x0: number, y0: number, x1: number, y1: number): Stroke => ({ from: { x: x0, y: y0 }, to: { x: x1, y: y1 } });
const highest = (strokes: Stroke[], anchors?: { x: number; y: number }[]) => {
  const d = drop(empty(anchors), strokes, 0, 200);
  const at = d.path.findIndex((p) => p.on >= 0);
  const back = d.path.slice(at + F.INK_FLEX.bendTicks + 1);
  return { springs: d.springs, rise: d.path[at]!.y - Math.min(...back.map((p) => p.y)) };
};
{
  const short = highest([line(155, 398, 235, 402)]);
  const mid = highest([line(120, 397, 270, 403)]);
  const long = highest([line(75, 396, 315, 404)]);
  ok(short.springs === 0 && short.rise <= 2, `an 80 px line is stiff: the coin rolls (${short.rise.toFixed(1)} px up)`);
  ok(mid.springs > 0 && mid.rise > 5, `a 150 px line flexes (${mid.rise.toFixed(1)} px up)`);
  ok(long.springs > 0 && long.rise > 1.8 * mid.rise, `a 240 px line springs the coin much higher (${long.rise.toFixed(1)} px)`);
  const pinned = highest([line(75, 396, 315, 404)], [{ x: 195, y: 402 }]);
  ok(pinned.springs === 0, "an anchor under the landing holds the same long line stiff");
  const beside = highest([line(75, 396, 315, 404)], [{ x: 195, y: 440 }]);
  ok(beside.rise === long.rise, "an anchor the line does not cross changes nothing");
  // Joining short strokes: end to end, with a gap, and overlapped.
  for (const [name, gap] of [["end to end", 0], ["with 6 px gaps", 6], ["overlapped by 8 px", -8]] as const) {
    const parts: Stroke[] = [];
    for (let x = 75; x < 315; x += 40) parts.push(line(x, Math.round(396 + (x - 75) / 30), Math.min(315, x + 40 - gap), Math.round(396 + (Math.min(315, x + 40 - gap) - 75) / 30)));
    const many = highest(parts);
    ok(many.springs > 0 && many.rise > 0.7 * long.rise, `six short strokes ${name} spring as one long one (${many.rise.toFixed(1)} of ${long.rise.toFixed(1)} px)`);
  }
  // The same ink drawn right to left is the same ink.
  const back = highest([line(315, 404, 75, 396)]);
  ok(Math.abs(back.rise - long.rise) < 6, `drawn the other way it springs the same (${back.rise.toFixed(1)} px)`);
}
{
  // The drawn bend meets the coin: at every tick of a bend, the drawn ink is a coin's radius and half the ribbon below it.
  let s = G.init(3) as InkState;
  s = { ...s, list: [empty(), ...s.list.slice(1)], ball: ink.inkSpoutBall(empty()), ink: 900 * 256 };
  const pts = ink.inkPhoneLine([75, 396, 315, 404]);
  const send = (e: Partial<ArcadeInputEvent> | null) => (s = G.step(s, e ? ({ t: s.tick + 1, a: 0, b: 0, c: 0, d: 0, ...e } as ArcadeInputEvent) : null) as InkState);
  for (let i = 0; i < pts.length; i += 2) send({ k: ink.INK_INPUT_STROKE, a: pts[i], b: pts[i + 1], c: i ? 0 : 1 });
  send({ k: ink.INK_INPUT_RELEASE, a: 1 });
  let bends = 0;
  let worst = 0;
  let deepest = 0;
  for (let i = 0; i < 200 && s.dropping; i++) {
    send(null);
    const segs = inkBentSegs(s);
    if (!segs) continue;
    bends++;
    const [x, y] = [s.ball.x / 256, s.ball.y / 256];
    let near = Infinity;
    for (const q of segs) {
      const dx = q.x1 - q.x0;
      const dy = q.y1 - q.y0;
      const u = Math.max(0, Math.min(1, ((x - q.x0) * dx + (y - q.y0) * dy) / (dx * dx + dy * dy)));
      near = Math.min(near, Math.hypot(x - q.x0 - u * dx, y - q.y0 - u * dy));
    }
    worst = Math.max(worst, Math.abs(near - ink.INK_RIBBON_COIN - ink.INK_RIBBON_HALF));
    deepest = Math.max(deepest, F.inkBendDepth(s.bend!) / 256);
    ok(segs[0]!.x0 === s.segs[0]!.x0 && Math.abs(segs[0]!.y0 - s.segs[0]!.y0) < 0.01, "the held end does not move");
  }
  ok(bends >= F.INK_FLEX.bendTicks - 1 && deepest > 5, `the ink bends as the coin lands (${bends} ticks, ${deepest.toFixed(1)} px deep)`);
  ok(worst <= 2, `the drawn bend is within 2 px of the coin's edge (${worst.toFixed(2)})`);
}

console.log("5. The run");
{
  const ev = (s: InkState, e: Partial<ArcadeInputEvent>) => G.step(s, { t: s.tick + 1, a: 0, b: 0, c: 0, d: 0, ...e } as ArcadeInputEvent) as InkState;
  const s0 = G.init(5) as InkState;
  const drawn = ev(ev(ev(s0, { k: ink.INK_INPUT_STROKE, a: 60, b: 640, c: 1 }), { k: ink.INK_INPUT_STROKE, a: 90, b: 640 }), { k: ink.INK_INPUT_STROKE, a: 120, b: 640 });
  ok(drawn.ink < s0.ink && drawn.segs.length > 0, "drawing uses ink");
  const undone = ev(drawn, { k: ink.INK_INPUT_UNDO });
  const reset = ev(drawn, { k: ink.INK_INPUT_RESET });
  ok(undone.ink === s0.ink && !undone.segs.length && reset.ink === s0.ink && !reset.segs.length, "Undo and Reset give all the ink back");
  let s = ev(drawn, { k: ink.INK_INPUT_RELEASE, a: 1 });
  while (s.dropping) s = G.step(s, null) as InkState;
  ok(s.fails === 1 && s.level === 0 && !s.segs.length && s.ink === s0.ink && !s.ended, "a failed drop clears the lines and the level is played again");
  // Drop again ends a drop as a miss.
  s = ev(ev(s, { k: ink.INK_INPUT_RELEASE, a: 2 }), { k: ink.INK_INPUT_DROP_AGAIN, a: 3 });
  ok(s.fails === 2 && !s.dropping, "Drop again ends the drop");
  // Live drawing: nothing within the coin's zone, and faded ink is not solid until the finger lifts.
  const live = { ...(G.init(5) as InkState), level: 8, levels: 8 } as InkState;
  const falling = ev({ ...live, ball: ink.inkSpoutBall(live.list[8]!), ink: live.list[8]!.ink! * 256 }, { k: ink.INK_INPUT_RELEASE, a: 1 });
  const bx = Math.round(falling.ball.x / 256);
  const by = Math.round(falling.ball.y / 256);
  const close = ev(falling, { k: ink.INK_INPUT_STROKE, a: bx + 10, b: by + 10, c: 1 });
  ok(!close.draftPenDown && !close.draftSegs.length, "no live drawing next to the coin");
  let draft = ev(falling, { k: ink.INK_INPUT_STROKE, a: 40, b: 645, c: 1 });
  draft = ev(ev(draft, { k: ink.INK_INPUT_STROKE, a: 60, b: 645 }), { k: ink.INK_INPUT_STROKE, a: 80, b: 645 });
  ok(draft.draftSegs.length > 0 && !draft.segs.length, "live ink is faded until the finger lifts");
  const solid = ev(draft, { k: ink.INK_INPUT_LIFT, a: 2 });
  ok(solid.segs.length > 0 && !solid.draftSegs.length && solid.holds!.a.length === solid.segs.length, "and solid, and held at its ends, once it does");
}
{
  // The buzzer: a coin on its way is played out on the last tick; an untouched run ends at 0.
  const s0 = G.init(5) as InkState;
  const under = { ...s0.list[0]!, blocks: [], bucketX: s0.list[0]!.spoutX, slideAmp: 0 };
  const late = { ...s0, list: [under, ...s0.list.slice(1)], tick: ink.INK_RUN_TICKS - 3 } as InkState;
  let s = G.step(late, { t: late.tick + 1, k: ink.INK_INPUT_RELEASE, a: 1, b: 0, c: 0, d: 0 }) as InkState;
  while (!G.isOver(s)) s = G.step(s, null) as InkState;
  ok(s.levels === 1 && s.tick === ink.INK_RUN_TICKS && s.ended === 1, "a coin in the air at the buzzer still counts");
  let idle = { ...s0, tick: ink.INK_RUN_TICKS - 2 } as InkState;
  while (!G.isOver(idle)) idle = G.step(idle, null) as InkState;
  ok(idle.levels === 0 && G.score(idle) === 0, "an untouched run scores 0");
}

console.log("6. Older rounds, help and stamps");
for (const rev of [15, 16, 17, 18]) {
  const s = ink.inkBridgeGameFor(rev).init(ink.INK_REV_FLEX * 101) as InkState;
  ok(s.flex === undefined && s.holds === undefined && s.bend === undefined, `inkRev ${rev} carries none of the new state`);
}
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.inkbridge);
  ok(!/clover|trick shot|Overcharge|bounce cloud/i.test(help), "the help names no clovers, trick shots, bounce clouds or Overcharge");
  ok(!/anchor|White dashes/i.test(help) && /Ink is firm/.test(help) && /The dots/.test(help), "the help says the ink is firm and what the dots are, and nothing of anchors"); // Changed 1 Jan 2027 (routine consequence of inkRev 22)
  ok(LIVE_BANDS.inkbridge?.rev === 22, "LIVE_BANDS lists inkRev 22"); // Changed 1 Jan 2027 (routine consequence of inkRev 22). Changed 26 Dec 2026 (routine consequence of inkRev 20)
  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("22"), "practice deals inkRev 22"); // Changed 1 Jan 2027 (routine consequence of inkRev 22). Changed 26 Dec 2026 (routine consequence of inkRev 20)
}

for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
console.log(failures.length ? `ink-flex-check: FAIL (${failures.length} of ${checks})` : `PASS ink-flex-check: ${checks} checks`);
if (failures.length) process.exit(1);
