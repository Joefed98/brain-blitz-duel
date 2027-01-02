/**
 * Hit Me's scripted players (hitRev 1 and, with their `rev`, 2; docs/arcade-standard/hitme.md): the prover that takes a deal to 200, and four stand-ins
 * for people (a masher, a beginner, a good and a great hand). None of them is a person.
 *
 * The prover knows the pack and the ships. At most once every MOVE_EVERY ticks it deals, fires or waits, on the real sim,
 * and keeps the best lines. The people know only what the screen shows: the card in hand, the ones after it, and (the
 * great one) which cards of the pack are already gone.
 */
import {
  HIT_REV, HM_CHECKPOINT_INTERVAL, HM_INPUT, HM_LANES, HM_LINE, hitmeAdvance, hitmeCheckpoint, hitmeCopy, hitmeInit, hitmeScore, hitmeStdParts, hitmeStep, hmCard, hmLaneAt, hmPower, hmTargets, hmTotal,
  hmValue, type HmState,
} from "../src/lib/arcade/hitme";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeHitmeRun, replayHitmeRun, type HitmeResult } from "../src/lib/duel/hitme";
import type { Level } from "../src/lib/levels/levels";

export const MOVE_EVERY = 18;
const move = (s: HmState, a: number, b: number): ArcadeInputEvent => ({ t: s.tick + 1, k: HM_INPUT, a, b, c: 0, d: 0 });

/* ================================ The prover ================================ */

interface Line { s: HmState; ev: Link | null; v: number }
interface Link { e: ArcadeInputEvent; up: Link | null }

/** How good a line looks: ships and twenty-ones made, lives, how near the ships are, and what the hands hold. */
function worth(s: HmState): number {
  // Ships a 21 did not take are only free while enough are left for the quota.
  const wasted = s.killed - s.by21 + s.landed;
  const spare = s.ships.length - s.lv.goal;
  let v = s.lives * 900 + s.killed * 42 - (wasted > spare ? (wasted - spare) * 260 : wasted * 16) - s.busts * 25 - s.at * 1.5;
  const load = [0, 0, 0, 0];
  for (let i = 0; i < s.ships.length; i++) {
    if (s.hp[i]! <= 0 || s.ships[i]!.at > s.tick + s.skip) continue;
    const p = Math.max(0, s.y[i]! / 256 / HM_LINE);
    v -= 60 * p * p * p * (s.sh[i] ? 2 : 1);
    load[s.ships[i]!.to]!++;
  }
  for (let l = 0; l < HM_LANES; l++) {
    const t = hmTotal(s.hands[l]!);
    if (t) v += (t === 11 ? 16 : t === 10 ? 13 : t >= 12 && t <= 16 ? -4 : t >= 17 ? 2 : 5) * (load[l] ? 1 : 0.6);
  }
  return v;
}

export interface HitmeRun { raw: string; events: ArcadeInputEvent[]; state: HmState; result: HitmeResult }

/** A run's inputs encoded as the phone does and replayed as the server does. */
export function hitmeRunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = HIT_REV): HitmeRun {
  let s = hitmeInit(seed, level, rev);
  const checkpoints: ReturnType<typeof hitmeCheckpoint>[] = [];
  let at = 0;
  while (!s.ended) {
    const e = events[at] && events[at]!.t === s.tick + 1 ? events[at++]! : null;
    s = hitmeStep(s, e);
    if (s.tick % HM_CHECKPOINT_INTERVAL === 0) checkpoints.push(hitmeCheckpoint(s));
  }
  const raw = encodeHitmeRun({ seed, claimedScore: hitmeScore(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], state: s, result: replayHitmeRun(seed, raw, level, undefined, rev) };
}

/** `every`: ticks between two moves (the intro demo's recording takes its time). */
export function proveEvents(seed: number, level: Level, width: number, every = MOVE_EVERY, rev: number = HIT_REV): ArcadeInputEvent[] {
  let beam: Line[] = [{ s: hitmeInit(seed, level, rev), ev: null, v: 0 }];
  let best: Line | null = null;
  while (beam.length) {
    const next = new Map<string, Line>();
    for (const q of beam) {
      const acts: (readonly [number, number] | null)[] = [null];
      const card = hmCard(q.s, q.s.at);
      const seen = new Set<string>();
      for (let l = 0; l < HM_LANES; l++) {
        if (q.s.jam[l]) continue;
        const hand = q.s.hands[l]!;
        const targets = hmTargets(q.s, l);
        const t = card < 0 ? 99 : hmTotal([...hand, card]);
        // Two empty, idle guns are the same gun; a bust and a 21 at nothing are never worth looking at.
        const twin = `${hmTotal(hand)}:${hand.length === 1 ? 1 : 2}:${targets.join(".")}`;
        if (t < 21 || (t === 21 && (targets.length || hand.length === 1))) if (targets.length || !seen.has(twin)) acts.push([l, 0]);
        seen.add(twin);
        if (targets.length && hmPower(hmTotal(hand))) acts.push([l, 1]);
      }
      for (const a of acts) {
        const s = hitmeCopy(q.s);
        const e = a ? move(s, a[0], a[1]) : null;
        hitmeAdvance(s, e);
        for (let k = 1; k < every && !s.ended; k++) hitmeAdvance(s, null);
        const line: Line = { s, ev: e ? { e, up: q.ev } : q.ev, v: worth(s) };
        if (s.ended) {
          const score = hitmeScore(s);
          if (!best || score > hitmeScore(best.s)) best = line;
          if (score === 200) return unwind(line);
          continue;
        }
        const key = `${s.at}|${s.hands.map((h) => h.map(hmValue).sort().join("")).join("/")}|${s.hp.join("")}${s.sh.join("")}|${s.jam.join()}`;
        const had = next.get(key);
        if (!had || had.v < line.v) next.set(key, line);
      }
    }
    beam = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
  }
  return best ? unwind(best) : [];
}
function unwind(l: Line): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  for (let k = l.ev; k; k = k.up) out.push(k.e);
  return out.reverse();
}

/** The proving run on a seed: the quick search, then wider ones if it falls short. */
export function proveRun(seed: number, level: Level, widths: readonly number[] = [14, 60, 160], rev: number = HIT_REV): HitmeRun {
  let best: HitmeRun | null = null;
  for (const w of widths) {
    const r = hitmeRunOf(seed, level, proveEvents(seed, level, w, MOVE_EVERY, rev), rev);
    if (!best || r.result.score > best.result.score) best = r;
    if (best.result.score === 200) break;
  }
  return best!;
}

/* ================================ The people ================================ */

export type Hands = "masher" | "beginner" | "good" | "great";
/** Small seeded noise of their own (never the sim's). */
export function noise(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What a hand is worth to someone who can't see the pack: the chance it becomes a 21, near enough, less the chance it jams. */
const worthOf = new Map<string, number>();
function handWorth(total: number, ace: boolean, deep = 0): number {
  if (total === 21) return 1;
  if (total > 21) return -0.6;
  const stop = total >= 20 ? 0.45 : total >= 17 ? 0.3 : total >= 12 ? 0.12 : 0;
  if (deep > 3) return stop;
  const key = `${total}:${ace}:${deep}`;
  const had = worthOf.get(key);
  if (had !== undefined) return had;
  let sum = 0;
  let bad = 0;
  for (let r = 1; r <= 13; r++) {
    const v = Math.min(10, r);
    let t = total + v;
    let a = ace;
    if (v === 1 && t + 10 <= 21) { t += 10; a = true; }
    if (t > 21 && a) { t -= 10; a = false; }
    // A card that would jam this gun goes to another one.
    if (t > 21) { bad++; continue; }
    sum += handWorth(t, a, deep + 1);
  }
  const go = (sum / 13) * 0.96 + (bad / 13) * stop * 0.9;
  const out = Math.max(stop, go);
  worthOf.set(key, out);
  return out;
}
const soft = (cards: readonly number[]) => cards.some((c) => hmValue(c) === 1) && cards.reduce((n, c) => n + hmValue(c), 0) + 10 <= 21;
const value = (cards: readonly number[]) => (cards.length ? handWorth(hmTotal(cards), soft(cards)) : 0.3);

const SKILL = {
  beginner: { think: 78, slip: 0.12, ahead: 0, panic: 0.72 },
  good: { think: 52, slip: 0.04, ahead: 1, panic: 0.8 },
  great: { think: 32, slip: 0.01, ahead: 2, panic: 0.86 },
} as const;

export function playAs(hands: Hands, seed: number, level: Level, salt = 1, log?: ArcadeInputEvent[], rev: number = HIT_REV): HmState {
  const go = (e: ArcadeInputEvent): ArcadeInputEvent => {
    log?.push(e);
    return e;
  };
  const s = hitmeInit(seed, level, rev);
  const r = noise(seed * 31 + salt * 977 + hands.length);
  let wait = 60;
  while (!s.ended) {
    if (wait-- > 0) {
      hitmeAdvance(s, null);
      continue;
    }
    if (hands === "masher") {
      wait = 8 + Math.floor(r() * 26);
      hitmeAdvance(s, go(move(s, Math.floor(r() * 4), r() < 0.75 ? 0 : 1)));
      continue;
    }
    const K = SKILL[hands];
    wait = Math.round(K.think * (0.7 + r() * 0.7));
    const danger = [0, 1, 2, 3].map((l) => {
      let d = 0;
      s.ships.forEach((ship, i) => {
        if (s.hp[i]! <= 0 || ship.at > s.tick + s.skip) return;
        const lane = hands === "beginner" ? hmLaneAt(ship, s.y[i]! / 256) : ship.to;
        if (lane === l) d = Math.max(d, 0.25 + s.y[i]! / 256 / HM_LINE);
      });
      return d;
    });
    const seen = Math.min(K.ahead, s.lv.ahead);
    const cards = Array.from({ length: seen + 1 }, (_, k) => hmCard(s, s.at + k)).filter((c) => c >= 0);
    // The best place for the cards you can see, one after the other.
    const plan = (hs: number[][], jam: readonly number[], k: number): { v: number; lane: number } => {
      if (k >= cards.length) return { v: 0, lane: -1 };
      let best = { v: -9, lane: -1 };
      for (let l = 0; l < HM_LANES; l++) {
        if (jam[l]) continue;
        const now = hs[l]!;
        const then = [...now, cards[k]!];
        const t = hmTotal(then);
        const need = 0.35 + danger[l]!;
        let v = (value(then) - value(now)) * need;
        if (t === 21) v = danger[l]! ? 1.1 * need + (then.length === 2 ? 0.5 : 0) - value(now) * 0.3 : then.length === 2 && danger.some((d) => d > 0) ? 0.4 : -0.1;
        if (t > 21) v = -0.7 - danger[l]! * 0.5;
        const rest = plan(hs.map((h, i) => (i === l ? (t >= 21 ? [] : then) : h)), t > 21 ? jam.map((j, i) => (i === l ? 1 : j)) : jam, k + 1);
        if (v + rest.v * 0.9 > best.v) best = { v: v + rest.v * 0.9, lane: l };
      }
      return best;
    };
    let act: readonly [number, number] | null = null;
    // Fire early: a ship about to land that this hand can deal with, or every place for the card is a bad one.
    let need = -1;
    for (let l = 0; l < HM_LANES; l++) {
      const t = hmTargets(s, l);
      const power = hmPower(hmTotal(s.hands[l]!));
      if (!t.length || !power || s.sh[t[0]!] || s.jam[l]) continue;
      const near = s.y[t[0]!]! / 256 / HM_LINE;
      if (near > K.panic && (!cards.length || hmTotal([...s.hands[l]!, cards[0]!]) !== 21) && (need < 0 || near > s.y[hmTargets(s, need)[0]!]! / 256 / HM_LINE)) need = l;
    }
    const p = plan(s.hands, s.jam, 0);
    if (need >= 0) act = [need, 1];
    else if (p.lane >= 0 && p.v > (hands === "beginner" ? -0.75 : -0.12)) act = [p.lane, 0];
    else {
      let best = 0;
      for (let l = 0; l < HM_LANES; l++) {
        const t = hmTargets(s, l);
        const total = hmTotal(s.hands[l]!);
        if (!hmPower(total)) continue;
        const v = t.length && !s.sh[t[0]!] ? 1 + Math.min(hmPower(total), s.hp[t[0]!]!) * 0.3 : 0.5 - value(s.hands[l]!) * 0.4;
        if (v > best) {
          best = v;
          act = [l, 1];
        }
      }
      if (!act && p.lane >= 0) act = [p.lane, 0];
    }
    if (act && r() < K.slip) act = [Math.floor(r() * 4), 0];
    hitmeAdvance(s, act ? go(move(s, act[0], act[1])) : null);
  }
  return s;
}

/* ================================ Lazy play ================================ */

/** Codex's review (docs/design/new-games-dec26/codex-review.md): play that asks no skill and must not score well. */
export const LAZY = {
  "fires everything at 12, a move every 9 ticks": (seed: number, level: Level) => fireAt12(seed, level, 9),
  "fires everything at 12, a move every 20 ticks": (seed: number, level: Level) => fireAt12(seed, level, 20),
  "fires everything at 12, a move every 32 ticks": (seed: number, level: Level) => fireAt12(seed, level, 32),
  "dumps cards into quiet lanes every 9 ticks": dumpCards,
} as const;

/** Builds the lane whose ship is lowest and fires any hand the moment it can. */
function fireAt12(seed: number, level: Level, every: number): HmState {
  const s = hitmeInit(seed, level);
  for (let wait = 30; !s.ended; wait--) {
    if (wait > 0) {
      hitmeAdvance(s, null);
      continue;
    }
    wait = every;
    const low = (l: number) => { const t = hmTargets(s, l)[0]; return t === undefined ? -1e9 : s.y[t]!; };
    const lanes = [0, 1, 2, 3].filter((l) => !s.jam[l]).sort((a, b) => low(b) - low(a));
    const ready = lanes.find((l) => hmTargets(s, l).length && hmPower(hmTotal(s.hands[l]!)));
    const build = lanes.find((l) => !hmPower(hmTotal(s.hands[l]!)));
    hitmeAdvance(s, ready !== undefined ? move(s, ready, 1) : build !== undefined ? move(s, build, 0) : null);
  }
  return s;
}

/** Throws every card at the lane with the fewest ships and never fires. */
function dumpCards(seed: number, level: Level): HmState {
  const s = hitmeInit(seed, level);
  for (let wait = 30; !s.ended; wait--) {
    if (wait > 0) {
      hitmeAdvance(s, null);
      continue;
    }
    wait = 9;
    const l = [0, 1, 2, 3].filter((q) => !s.jam[q]).sort((a, b) => hmTargets(s, a).length - hmTargets(s, b).length || hmTotal(s.hands[a]!) - hmTotal(s.hands[b]!))[0];
    hitmeAdvance(s, l === undefined ? null : move(s, l, 0));
  }
  return s;
}

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const N = Number(arg("n") ?? 8);
  const mid = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1]!;
  for (const level of (arg("level")?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const rows = (["masher", "beginner", "good", "great"] as const).map((h) => {
      const runs = Array.from({ length: N * 3 }, (_, i) => playAs(h, 1000 + (i % N) * 77, level, i));
      return `${h} ${mid(runs.map(hitmeScore))} (${Math.min(...runs.map(hitmeScore))}-${Math.max(...runs.map(hitmeScore))}) w${Math.round((100 * runs.filter((s) => s.ended === 1).length) / runs.length)} ${mid(runs.map((s) => Math.round(s.endTick / 60)))}s [${[0, 1, 2].map((k) => mid(runs.map((s) => hitmeStdParts(s)![k]!.points)))}] cards ${mid(runs.map((s) => s.at))} 21s ${mid(runs.map((s) => s.made))} jams ${mid(runs.map((s) => s.busts))}`;
    });
    console.log(level.padEnd(7), rows.join("\n        "));
    if (!process.argv.includes("--people")) {
      const t1 = Date.now();
      const p = Array.from({ length: N }, (_, i) => proveRun(1000 + i * 77, level));
      console.log(`        prover ${p.map((q) => `${q.result.score}${q.result.flagged ? "!" : ""}@${(q.state.endTick / 60).toFixed(0)}/${q.state.at}`).join(" ")}  ${((Date.now() - t1) / N).toFixed(0)} ms each`);
    }
  }
}
