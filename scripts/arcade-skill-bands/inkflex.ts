/**
 * Rainbow Bridge on inkRev 19 (flexible ink): the simulated player bots/inkbridge.ts hands that stamp to.
 *
 * What the player does: looks at the level, imagines a number of drawings (a ramp or a sprung line under the spout, then
 * perhaps a second line where the coin would come down), judges which would pot the coin (better players imagine more and
 * judge truer, and care about the ink par), draws it with a hand's error at a human pace, and presses RELEASE, on a moving
 * pot at the read moment. On a live level the second line is drawn as the coin falls, one reaction after RELEASE. After a
 * miss the player has seen how the ink behaved, and judges the next drawing better.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { INK_INPUT_LIFT, INK_INPUT_RELEASE, INK_INPUT_STROKE, INK_LIVE_PRE_CAP, inkLiveNow, inkPhoneLine, type InkLevel, type InkState } from "../../src/lib/arcade/inkBridge";
import { drop, inkOf, points, solidAt, through, liveTicks, pace, steady, tidy, type Stroke } from "../ink-flex-courses";
import { driveEvents, Plan, type SkillBot } from "./bot";
import type { Human, SkillLevel } from "./human";

/** Drawings imagined on a first look, by level. */
const IDEAS: Record<SkillLevel, number> = { weak: 60, average: 100, good: 160, great: 240, near: 360, elite: 450, perfect: 700 };
const DRAW: Record<SkillLevel, number> = { weak: 5, average: 6, good: 7, great: 8, near: 9, elite: 10, perfect: 10 };
const DRAW_LIVE: Record<SkillLevel, number> = { weak: 8, average: 10, good: 11, great: 12, near: 13, elite: 14, perfect: 14 };
const PAR_CARE: Record<SkillLevel, number> = { weak: 0, average: 1, good: 2, great: 3, near: 4, elite: 5, perfect: 6 };

interface Idea { strokes: Stroke[]; go: number; value: number }

function imagine(lvl: InkLevel, human: Human, live: boolean, from: number, ideas: number, liveFrom: number): Idea[] {
  const out: Idea[] = [];
  const still: InkLevel = { ...lvl, slideAmp: 0 };
  const budget = (lvl.ink ?? 500) - 8;
  const par = lvl.inkPar ?? budget;
  const phases = lvl.slideAmp ? 10 : 1;
  const judge = (strokes: Stroke[]) => {
    const used = inkOf(strokes).ink;
    if (used > budget) return;
    let best: { v: number; go: number } | null = null;
    // Where does the coin come down, against where the pot can be?
    const seen = drop(still, strokes, 0, 420);
    let miss = 400;
    for (const p of seen.path) if (Math.abs(p.y - lvl.bucketY) < 9 && p.vy > 0) miss = Math.min(miss, Math.max(0, Math.abs(p.x - lvl.bucketX) - lvl.slideAmp));
    if (miss > 60 && seen.result !== 1) {
      out.push({ strokes, go: from, value: -miss / 40 - 2 });
      return;
    }
    for (let k = 0; k < phases; k++) {
      const go = from + Math.trunc((k * lvl.slidePeriod) / phases);
      if (drop(lvl, strokes, go, 420).result !== 1) continue;
      const v = 6 + steady(lvl, strokes, go, 3) / 2 - (used > par ? (human.p.judgement < 0.5 ? 1 : 0) * PAR_CARE[human.level] * Math.min(1, (used - par) / par + 0.3) : 0);
      if (!best || v > best.v) best = { v, go };
      if (human.level === "weak" || human.level === "average") break;
    }
    out.push({ strokes, go: best?.go ?? from, value: best?.v ?? -miss / 40 - 1 });
  };
  const line = (c: { x: number; y: number }, toward: number): Stroke => {
    const kind = human.u();
    if (kind < 0.45) return through(c, human.int(12, 30), human.int(60, 170), human.int(10, 42), toward);
    return through(c, human.int(60, 115), human.int(60, 115), human.int(2, 18), toward);
  };
  const anchors = lvl.anchors ?? [];
  for (let i = 0; i < ideas; i++) {
    const toward = human.chance(0.8) ? Math.sign(lvl.bucketX - lvl.spoutX) || 1 : human.chance(0.5) ? 1 : -1;
    let first = line({ x: lvl.spoutX, y: human.int(160, 470) }, toward);
    // A line between two anchors, where they stand either side of the spout.
    const [a, b] = [anchors[human.int(0, Math.max(0, anchors.length - 1))], anchors[human.int(0, Math.max(0, anchors.length - 1))]];
    if (a && b && a.x < lvl.spoutX && b.x > lvl.spoutX && human.chance(0.35)) first = { from: { ...a }, to: { ...b } };
    if (!tidy(first) || Math.abs(first.to.x - first.from.x) < 20) continue;
    if (live && inkOf([first]).ink > INK_LIVE_PRE_CAP - 6) continue;
    if (!live) judge([first]);
    if (!live && !human.chance(0.4)) continue;
    const d = drop(still, [first], 0, 300);
    const last = d.path.findLastIndex((p) => p.on >= 0);
    const falls = last < 0 ? [] : d.path.map((p, k) => ({ p, k })).filter(({ p, k }) => k > last + 8 && p.vy > 2 && p.y > 280 && p.y < 560 && p.x > 50 && p.x < 340);
    if (!falls.length) continue;
    const at = falls[human.int(0, falls.length - 1)]!;
    const second = line({ x: Math.round(at.p.x), y: Math.round(at.p.y) + 24 }, human.chance(0.75) ? Math.sign(lvl.bucketX - at.p.x) || 1 : human.chance(0.5) ? 1 : -1);
    if (!tidy(second)) continue;
    if (live) {
      second.at = liveFrom;
      if (solidAt(second) > at.k - 6) continue;
    }
    judge([first, second]);
  }
  return out;
}

export const flexBot: SkillBot = ({ game, seed, human }) => {
  const init = game.init(seed) as InkState;
  const plan = new Plan();
  const level = human.level;
  let key = "";
  let lastLevel = -1;
  let attempt = 0;
  let presses = 0;
  const press = (k: number) => ({ k, a: (presses = (presses + 1) % 256), b: 0, c: 0, d: 0 });
  const wobble = (s: Stroke, scale: number): number[] => {
    const ox = human.aim(1, scale);
    const oy = human.aim(1, scale);
    const rot = human.aim(1, scale) / 150;
    const dx = s.to.x - s.from.x;
    const dy = s.to.y - s.from.y;
    const x0 = Math.round(Math.max(0, Math.min(390, s.from.x + ox)));
    const y0 = Math.round(s.from.y + oy);
    return inkPhoneLine([x0, y0, Math.round(Math.max(0, Math.min(390, x0 + dx - dy * rot))), Math.round(y0 + dy + dx * rot)]);
  };
  const lay = (pts: number[], ticks: number[], t: number): number => {
    let at = t;
    for (let i = 0; i < pts.length; i += 2) at = plan.at(Math.max(at + (i ? 1 : 0), t + (ticks[i / 2] ?? (ticks.at(-1) ?? 0) + 1)), { k: INK_INPUT_STROKE, a: pts[i]!, b: pts[i + 1]!, c: i ? 0 : 1, d: 0 });
    return at;
  };
  return driveEvents(
    game,
    (s: InkState, t) => {
      const now = `${s.level}:${s.fails}`;
      if (now !== key) {
        attempt = s.level === lastLevel ? attempt + 1 : 0;
        lastLevel = s.level;
        key = now;
        plan.clear();
        const lvl = s.list[s.level]!;
        const live = inkLiveNow(s);
        let at = t + (attempt ? human.thinkTicks(1300) : human.thinkTicks(2800 + 200 * s.level + (live ? 1200 : 0)));
        const liveFrom = human.reactTicks() + human.int(8, 14);
        const ideas = imagine(lvl, human, live, at + 90, IDEAS[level], liveFrom);
        const chosen = ideas[human.pick(ideas.map((i) => i.value), 0.6 ** (attempt + 1))];
        if (!chosen) {
          plan.at(at, press(INK_INPUT_RELEASE));
          return plan.take(t);
        }
        for (const st of chosen.strokes.filter((x) => x.at === undefined)) {
          const pts = wobble(st, attempt ? 0.65 : 1);
          at = lay(pts, pace(st, DRAW[level]), at) + human.int(12, 18);
        }
        at += human.thinkTicks(500, 0.4);
        if (lvl.slideAmp) {
          let go = chosen.go;
          while (go < at) go += lvl.slidePeriod;
          at = Math.max(at, go + human.timingTicks() + Math.round(human.normal() * human.p.judgement * 12));
        }
        plan.at(at, press(INK_INPUT_RELEASE));
        for (const st of chosen.strokes.filter((x) => x.at !== undefined)) {
          const pts = wobble(st, 1.4);
          const end = lay(pts, points(st).length ? liveTicks(st).map((k) => Math.round((k * 14) / DRAW_LIVE[level])) : [], at + st.at!);
          plan.at(end + 1, press(INK_INPUT_LIFT));
        }
      }
      return plan.take(t) as Omit<ArcadeInputEvent, "t"> | null;
    },
    init,
  );
};
