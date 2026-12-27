/**
 * The Reactor's human-skill bots (a tool, not a check): `bun scripts/reactor-bots.ts [seeds=40] [--rev=1|2] [--level=expert] [--style=middle]`
 * (reactorRev 3, the stamp dealt today, unless --rev says otherwise).
 *
 * Each bot plays like a person at one of the shared skill levels (scripts/arcade-skill-bands/human.ts): it reads the
 * gauges with the profile's tracking lag, takes a think beat before it changes the keys it holds, holds at most two
 * keys (two thumbs), meets each alarm after a reaction time, taps each step after a read (longer on Expert, whose later
 * steps are hidden and must be remembered), sometimes taps the wrong step (a slip restarts the sequence) and lets go of
 * Start with the profile's timing error. Every run is scored through the server replay (replayReactorRun).
 *
 * `--style` is where it steers power: `ride` (the middle of the gold stripe all minute, the default and reactorRev 1's
 * reference controller), `peaks` (the middle of the range, the stripe only for Peak Demand), `middle` (the middle of the range
 * all minute) or `edge` (hard against the line at the top).
 *
 * It reports each level's median and mean by skill, and the design page's stop rule: whether Expert scores lower than
 * Hard for the same player.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  RC_INPUT_HOLD,
  RC_INPUT_TAP,
  RC_KEY_START,
  RC_REV,
  RC_OD,
  RC_REV_DEALT,
  RC_REV_PEAK,
  RC_WIN_HI,
  RC_WIN_LO,
  rcBit,
  rcDeal,
  rcInit,
  rcPeak,
  rcRules,
  rcStripe,
  rcStep,
  rcWitnessInput,
  type RcState,
} from "../src/lib/arcade/reactor";
import { replayReactorRun } from "../src/lib/duel/reactor";
import type { Level } from "../src/lib/duel/types";
import { Human, LEVELS, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { REACTOR_DEALS_V2 } from "../src/lib/duel/reactor2Deal.server";
import { REACTOR_DEALS_V3 } from "../src/lib/duel/reactor3Deal.server";
import { reactorRaw } from "./arcade-standard/reactor";
import { reactorRaw2 } from "./reactor2-lib";

const TICK_MS = 1000 / 60;

export const STYLES = ["middle", "peaks", "ride", "edge"] as const;
export type Style = (typeof STYLES)[number];
/** How far below the top of power's range a style steers it now. */
function underOf(style: Style, s: RcState): number {
  const stripe = s.rev === 3 ? rcStripe(s) : RC_OD;
  if (style === "ride") return stripe / 2;
  if (style === "edge") return 60;
  const middle = rcRules(s.level, s.rev).span / 2;
  if (style === "middle") return middle;
  const peak = rcPeak(s);
  return peak && (peak.on || peak.left < 150) ? stripe / 2 : middle;
}

export function reactorHumanRun(seed: number, level: Level, skill: SkillLevel, rev: number = RC_REV_DEALT, style: Style = "ride"): { events: ArcadeInputEvent[]; score: number; state: RcState } {
  const h = new Human("reactor", seed, skill);
  const rules = rcRules(level, rev);
  const lag = Math.max(1, Math.round(h.p.trackLagMs / TICK_MS));
  let s: RcState = rcInit(seed, level, rcDeal(seed, level, rev), rev);
  const hist: RcState[] = [s];
  const events: ArcadeInputEvent[] = [];
  let pendingMask = -1;
  let pendingAt = 0;
  let wrongUntil = 0;
  let wrongMask = 0;
  let tapAt = -1;
  let tapStep = -1;
  let tapAlarm = -1;
  let startErr = h.timingTicks(1.2);
  while (!s.ended) {
    const t = s.tick + 1;
    const view = hist[Math.max(0, hist.length - 1 - lag)]!;
    // The keys: what the gauges (as last read) ask for, after a think beat.
    const w = rcWitnessInput({ ...view, held: s.held, alarm: -1 }, underOf(style, view));
    let want = w && w.k === RC_INPUT_HOLD ? w.a : s.held;
    // Start: let go by the sweep on screen, with the profile's timing error.
    const start = rcBit(RC_KEY_START);
    if (rules.sys >= 6 && !s.gen) {
      if (s.held & start) want = s.sweep >= RC_WIN_LO + 5 + startErr && s.sweep <= RC_WIN_HI + 6 ? want & ~start : want | start;
      else want |= start;
    } else if (s.held & start && s.gen) want &= ~start;
    if (t < wrongUntil) want = wrongMask;
    let ev: ArcadeInputEvent | null = null;
    if (want !== s.held) {
      if (pendingMask !== want) {
        pendingMask = want;
        pendingAt = t + Math.round(h.int(3, 9) * h.p.thinkScale);
        if (h.chance(h.p.mistake * 0.25)) {
          // A wrong key for a beat (the thumb lands on the neighbour).
          wrongMask = want ^ rcBit(h.int(0, rules.sys - 1));
          wrongUntil = t + h.reactTicks();
        }
      }
      if (t >= pendingAt) ev = { t, k: RC_INPUT_HOLD, a: want, b: 0, c: 0, d: 0 };
    } else pendingMask = -1;
    if (!(s.held & start)) startErr = h.timingTicks(1.2);
    // The alarm: seen after the lag, met after a reaction, each step read and tapped.
    if (!ev && view.alarm >= 0 && s.alarm >= 0) {
      if (tapAlarm !== s.alarm || tapStep !== s.done) {
        const first = tapAlarm !== s.alarm || s.done === 0;
        tapAlarm = s.alarm;
        tapStep = s.done;
        const read = (rules.hidden && s.done > 0 ? 1.6 : 1) * (first ? h.reactionMs() : 180 * h.p.thinkScale + Math.abs(h.timingMs(2)) + 60);
        tapAt = t + Math.max(4, Math.round(read / TICK_MS));
      }
      if (t >= tapAt) {
        const slipP = h.p.mistake * (rules.hidden ? 1.6 : 1);
        const steps = rules.steps;
        const a = h.chance(slipP) ? (s.done + h.int(1, steps - 1)) % steps : s.done;
        ev = { t, k: RC_INPUT_TAP, a, b: 0, c: 0, d: 0 };
        tapAt = t + 1_000_000;
      }
    }
    if (ev) events.push(ev);
    s = rcStep(s, ev);
    hist.push(s);
    if (hist.length > lag + 2) hist.shift();
  }
  const r = replayReactorRun(seed, rev === RC_REV ? reactorRaw(seed, level, events) : reactorRaw2(seed, level, events, rev), rev, level);
  return { events, score: r.score, state: r.state };
}

function median(xs: number[]): number {
  const a = [...xs].sort((x, y) => x - y);
  return a.length % 2 ? a[(a.length - 1) >> 1]! : (a[a.length / 2 - 1]! + a[a.length / 2]!) / 2;
}

if (import.meta.main) {
  const n = Number(process.argv.slice(2).find((a) => !a.startsWith("--")) ?? 40);
  const rev = Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? RC_REV_DEALT);
  const style = (process.argv.find((a) => a.startsWith("--style="))?.slice(8) ?? "ride") as Style;
  const dealt = rev === RC_REV_PEAK ? REACTOR_DEALS_V2 : REACTOR_DEALS_V3;
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
  const levels = (["easy", "normal", "hard", "expert"] as Level[]).filter((l) => !only || l === only);
  const table: Record<string, Record<string, { med: number; mean: number }>> = {};
  for (const skill of LEVELS) {
    table[skill] = {};
    for (const lv of levels) {
      const scores: number[] = [];
      for (let i = 0; i < n; i++) {
        const seed = rev === RC_REV ? 7001 + i * 7919 : dealt[lv][i % dealt[lv].length]!;
        if (rcDeal(seed, lv, rev).tries < 0) continue;
        scores.push(reactorHumanRun(seed, lv, skill, rev, style).score);
      }
      table[skill]![lv] = { med: median(scores), mean: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) };
    }
  }
  console.log(`The Reactor, human-skill bots through the server replay (reactorRev ${rev}, ${n} deals a level, style ${style})\n`);
  console.log(["skill".padEnd(14), ...levels.map((l) => l.padStart(14))].join(""));
  for (const skill of LEVELS) console.log([LEVEL_LABEL[skill].padEnd(14), ...levels.map((l) => `${table[skill]![l]!.med} (${table[skill]![l]!.mean})`.padStart(14))].join(""));
  console.log("\n(median (mean) of the stored score)\n");
  if (only) process.exit(0);
  let lower = 0;
  for (const skill of LEVELS) {
    const hd = table[skill]!.hard!.med;
    const ex = table[skill]!.expert!.med;
    const ok = ex < hd;
    if (ok) lower++;
    console.log(`Stop rule, ${LEVEL_LABEL[skill]}: Expert ${ex} vs Hard ${hd}: ${ok ? "Expert lower (as designed)" : "Expert NOT lower: the stop rule fires"}`);
  }
  console.log(`\nExpert scores lower than Hard for ${lower} of ${LEVELS.length} skill levels.`);
}
