import {
  HM_LANES, HM_LINE, hitmeAdvance, hitmeInit, hmCard, hmPower, hmTargets, hmTotal, hmValue, type HmState,
} from "../../../src/lib/arcade/hitme";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { Level } from "../../../src/lib/levels/levels";
import { HM_INPUT } from "../../../src/lib/arcade/hitme";
import { noise, playAs } from "../../hitme-lib";
import { play, stampOf } from "../bands";
import type { Player } from "../lib";

/**
 * Hit Me's master (2 Jan 2027). The bands tool's "great" hand (scripts/hitme-lib.ts) plays the good one's way, only faster: it never
 * counts what has gone and never waits, so it throws cards away early and makes fewer twenty-ones than the good hand. This one plays as
 * a card player would: it knows from the cards gone what each gun is likely to become, looks at the cards on show, holds a card back
 * while there is time rather than waste it, and fires early only when a ship is about to land.
 */
const THINK = 34;
const SLIP = 0.01;

function master(seed: number, level: Level, rev: number, log: ArcadeInputEvent[], salt = 0): HmState {
  const s = hitmeInit(seed, level, rev);
  const r = noise(seed * 31 + 977 + salt * 7001);
  const go = (a: number, b: number): ArcadeInputEvent => {
    const e = { t: s.tick + 1, k: HM_INPUT, a, b, c: 0, d: 0 };
    log.push(e);
    return e;
  };
  let wait = 60;
  while (!s.ended) {
    if (wait-- > 0) {
      hitmeAdvance(s, null);
      continue;
    }
    wait = Math.round(THINK * (0.7 + r() * 0.7));
    const shown = Array.from({ length: s.lv.ahead + 1 }, (_, k) => hmCard(s, s.at + k)).filter((c) => c >= 0);
    // What is left of this pack after the cards on show, by value.
    const left = Array<number>(11).fill(0);
    const from = s.at + shown.length;
    for (let v = 1; v <= 10; v++) left[v] = v === 10 ? 16 : 4;
    for (let k = Math.floor(from / 52) * 52; k < from; k++) left[hmValue(s.cards[k]!)]!--;
    const all = left.reduce((a, b) => a + b, 0) || 1;
    /** How good a gun's hand is, in ships a 21 would take: the chance it gets there, less what a hand stuck high is worth. */
    const memo = new Map<string, number>();
    const hope = (hand: readonly number[], deep = 0): number => {
      const total = hmTotal(hand);
      const low = hand.reduce((n, c) => n + Math.min(10, c), 0);
      const key = `${total}:${low}:${deep}`;
      const had = memo.get(key);
      if (had !== undefined) return had;
      let sum = 0;
      if (deep < 3)
        for (let v = 1; v <= 10; v++) {
          if (!left[v]) continue;
          const t = low + v;
          const ace = v === 1 || low !== total;
          const now = ace && t + 10 <= 21 ? t + 10 : t;
          if (now > 21) continue;
          sum += left[v]! * (now === 21 ? 1 : 0.86 * hope(now === t ? [t] : [t], deep + 1));
        }
      const out = sum / all;
      memo.set(key, out);
      return out;
    };
    const held = (hand: readonly number[]): number => (hand.length ? hope(hand.map(hmValue)) : hope([]) * 0.96);
    const ships = Array.from({ length: HM_LANES }, () => ({ n: 0, near: 0 }));
    s.ships.forEach((ship, i) => {
      if (s.hp[i]! <= 0 || ship.at > s.tick + s.skip) return;
      const q = ships[ship.to]!;
      q.n++;
      q.near = Math.max(q.near, s.y[i]! / 256 / HM_LINE);
    });
    const want = (l: number): number => 0.45 + Math.min(3, ships[l]!.n) * 0.55 + ships[l]!.near * 0.5;
    const look = (hs: readonly (readonly number[])[], jam: readonly number[], gone: readonly number[], k: number): { v: number; lane: number } => {
      const card = shown[k];
      if (card === undefined) return { v: 0, lane: -1 };
      let best = { v: -99, lane: -1 };
      for (let l = 0; l < HM_LANES; l++) {
        if (jam[l]) continue;
        const then = [...hs[l]!, card];
        const t = hmTotal(then);
        const n = gone[l] ? 0 : ships[l]!.n;
        let v = (held(then) - held(hs[l]!)) * want(l);
        if (t === 21) v = n ? n * 1.05 + ships[l]!.near * 0.3 + (then.length === 2 ? 0.5 : 0) - held(hs[l]!) * 0.3 : -0.35 - held(hs[l]!) * 0.3;
        if (t > 21) v = -1.1 - want(l) * 0.3;
        const rest = look(hs.map((h, i) => (i === l ? (t >= 21 ? [] : then) : h)), t > 21 ? jam.map((j, i) => (i === l ? 1 : j)) : jam, t === 21 ? gone.map((g, i) => (i === l ? 1 : g)) : gone, k + 1);
        if (v + rest.v * 0.9 > best.v) best = { v: v + rest.v * 0.9, lane: l };
      }
      return best;
    };
    const p = look(s.hands, s.jam, [0, 0, 0, 0], 0);
    // A ship about to land, and what can stop it: the hand in its lane as it is, unless this card makes it 21.
    let act: readonly [number, number] | null = null;
    let worst = 0.8;
    for (let l = 0; l < HM_LANES; l++) {
      const t = hmTargets(s, l);
      if (!t.length || s.jam[l] || s.sh[t[0]!]) continue;
      const near = s.y[t[0]!]! / 256 / HM_LINE;
      if (near <= worst || !hmPower(hmTotal(s.hands[l]!))) continue;
      if (shown.length && hmTotal([...s.hands[l]!, shown[0]!]) === 21) act = [l, 0];
      else act = [l, 1];
      worst = near;
    }
    const near = Math.max(...ships.map((q) => q.near));
    if (!act && p.lane >= 0) {
      if (p.v > -0.05 || (near > 0.55 && p.v > -0.4)) act = [p.lane, 0];
      else if (near > 0.55) {
        // Nowhere good for the card: fire the hand that is worth least as it stands, at a ship if there is one.
        let best = -9;
        for (let l = 0; l < HM_LANES; l++) {
          const power = hmPower(hmTotal(s.hands[l]!));
          const t = hmTargets(s, l);
          if (!power || s.jam[l]) continue;
          const v = (t.length && !s.sh[t[0]!] ? 0.5 : 0) - held(s.hands[l]!);
          if (v > best) {
            best = v;
            act = [l, 1];
          }
        }
        act ??= [p.lane, 0];
      } else wait = 12;
    } else if (!act && !shown.length) {
      for (let l = 0; l < HM_LANES && !act; l++) if (hmTargets(s, l).length && hmPower(hmTotal(s.hands[l]!))) act = [l, 1];
    }
    if (act && r() < SLIP) act = [Math.floor(r() * 4), 0];
    hitmeAdvance(s, act ? go(act[0], act[1]) : null);
  }
  return s;
}

/** The run of a player of a strength on a deal, and its taps. */
export function hitmeHands(strength: "beginner" | "good" | "master", seed: number, level: Level, rev: number, log: ArcadeInputEvent[], salt = 0): HmState {
  return strength === "master" ? master(seed, level, rev, log, salt) : playAs(strength, seed, level, 1, log, rev);
}

export const player: Player = (p, strength, level) => {
  const events: ArcadeInputEvent[] = [];
  hitmeHands(strength, p.seed, level, stampOf(p)!, events);
  return play(p, { events });
};
