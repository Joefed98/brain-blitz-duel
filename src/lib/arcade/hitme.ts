/**
 * Hit Me (hitRev 1, 27 Dec 2026; hitRev 2, 30 Dec 2026; docs/arcade-standard/hitme.md): four guns, four hands of cards, and ships coming down four
 * lanes. Joe's pick from the December pitches (draft PR 986).
 *
 *  - Flick the card in hand to a gun. 21 fires it by itself and clears the whole lane; over 21 jams it.
 *  - Tap a gun from 12 up to fire early: 12 to 16 is one hit, 17 to 19 two, 20 three. What the first ship doesn't take goes
 *    on to the next.
 *  - A two-card 21 fires all four guns: its own lane is cleared, and the other three each get one hit and lose a shield.
 *  - Hard and Expert: only a 21 breaks a shield, and a shielded ship stops every other shot. Expert: some ships swing into
 *    the next lane halfway down.
 *  - The shoe is two true packs of 52, one after the other: a player who counts knows what is left, and a card thrown away
 *    is one less. With the last card gone the loaded guns can still fire; when none can, the ships left come down at once.
 *  - The ships a 21 shoots down pay as much as all the ships together, so one 21 through five beats five through one.
 *
 * The seed deals the packs and the ships; everyone gets the same cards in the same order. Integer only (CLAUDE.md rule 1).
 */
import { stdFinal, stdLine, stdPart, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts, rankOf, shuffledDeck } from "./cards/cards";
import { inputRange, rngStep, rngValue, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { HITME_LEVELS, HITME_LEVELS_V3, type HitmeLevel } from "./hitmeLevels";
import type { BandParts } from "./scoreBands";
import type { Level } from "@/lib/levels/levels";

export { HITME_LEVELS, HITME_LEVELS_V3, type HitmeLevel };

export const HIT_REV = 1;
/**
 * hitRev 2 (30 Dec 2026): what the hand meant always happens. Flicks and taps made while a card is still landing wait their
 * turn, two cards deep; a gun about to clear takes a card a moment early; a ship at the line waits for a card or a shot
 * already on its way to its lane. The deal, the pace, the shots and the score are hitRev 1's.
 */
export const HIT_REV_QUEUE = 2;
/** hitRev 3 (2 Jan 2027): hitRev 2's play on the levels of `HITME_LEVELS_V3`, with more of the score on twenty-ones. */
export const HIT_REV_COUNT = 3;
export const HIT_REV_DEALT = HIT_REV_COUNT;
/** A level's numbers on a stamp. */
export const hitmeLevelAt = (level: Level, rev: number): HitmeLevel => (rev >= HIT_REV_COUNT ? HITME_LEVELS_V3 : HITME_LEVELS)[level];

const P = 256;
/** The world, px: the sky, the line the ships must not cross, the guns, the four hands, the pack. */
export const HM_W = 390;
export const HM_H = 720;
export const HM_LANES = 4;
export const HM_LANE = 97.5;
export const HM_LINE = 424;
export const HM_TOP = -40;
/** A ship can be hit once it is this far on (px). */
export const HM_SEEN = -16;
/** Where a swinging ship starts across, and how long it takes (px down). */
export const HM_SWING_FROM = 150;
export const HM_SWING_OVER = 70;

export const HM_RUN_TICKS = 75 * TICKS_PER_SECOND;
/** Ticks between two cards; ticks a gun stays jammed (5 s). */
export const HM_DEAL_REST = 7;
export const HM_JAM = 300;
/** hitRev 2: cards that may wait (the one in hand and the next, which every level shows); a jam this near its end (ticks) is waited out. */
export const HM_QUEUE = 2;
export const HM_JAM_SOON = 20;
/** hitRev 2: how far over the line (px) a ship is held for what is already on its way to its lane. */
export const HM_LATE = 8;
/** hitRev 2: a second tap on a gun that has just fired is one tap too many, not a mistake (ticks). */
export const HM_TAP_AGAIN = 20;
/** With the sky empty the next ship is brought up to this many ticks away. */
export const HM_NEXT = 24;
/** The shoe, packs of 52. */
export const HM_PACKS = 2;
/** The least total a gun can be fired on. */
export const HM_FIRE_FROM = 12;

export const HM_INPUT = 1;
/** a: the lane; b: 0 deals the card in hand to it, 1 fires it. */
export const HM_INPUT_RANGES = [inputRange(HM_INPUT, [0, 3], [0, 1])] as const;

export interface HmShip {
  lane: number;
  /** The tick it sets off, before any wait is skipped. */
  at: number;
  /** Hits it takes: 1 a glider, 2 a gunship, 3 a heavy. */
  hp: number;
  shield: boolean;
  /** The lane it swings into, or its own. */
  to: number;
  /** Its pace, 1/256 px a tick. */
  v: number;
}

export const HM_EV = { deal: 1, jam: 2, beam: 3, kill: 4, dent: 5, shield: 6, block: 7, land: 8, refuse: 9, natural: 10, pack: 11, clear: 12 } as const;
export interface HmEvent {
  t: number;
  k: number;
  lane: number;
  /** The ship's place (px), and a number: the total, the power, or the ship's hits. */
  y: number;
  n: number;
  /** The ship, or the card. */
  id: number;
}

export interface HmState {
  tick: number;
  seed: number;
  rev: number;
  level: Level;
  lv: HitmeLevel;
  /** The deal: every card in order, every ship. */
  cards: readonly number[];
  ships: readonly HmShip[];
  /** The next card's place in the deal. */
  at: number;
  /** Ticks skipped while the sky was empty. */
  skip: number;
  /** Per ship: its place down the lane (1/256 px), hits left (0: gone), its shield (0 or 1). */
  y: number[];
  hp: number[];
  sh: number[];
  /** The four hands' cards; each gun's jam, ticks left. */
  hands: number[][];
  jam: number[];
  /** Each tray's last hand, fired or lost, for the picture. */
  last: ({ t: number; c: readonly number[]; n: number } | null)[];
  rest: number;
  /** A flick made while the last card was still landing: its lane + 1. */
  held: number;
  /** hitRev 2: what is waiting its turn, first in first out: the lane × 2, and 1 more for a shot. */
  queue: number[];
  killed: number;
  landed: number;
  /** Ships shot down by 21s, a two-card one's other guns included. */
  by21: number;
  /** Twenty-ones that shot down a ship; every one made; two-card ones; hands lost over 21; shots fired early. */
  goals: number;
  made: number;
  naturals: number;
  busts: number;
  early: number;
  lives: number;
  /** 0 running, 1 every ship dealt with, 2 out of lives, 3 the buzzer. */
  ended: number;
  endTick: number;
  acted: number;
  hash: number;
  ev: HmEvent[];
}

export function hitmeLevelOf(level?: unknown): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ================================= The deal ================================ */

export interface HmDeal { cards: number[]; ships: HmShip[] }

/** The room a ship needs above and below its middle, px (a shield's bubble is the widest). */
const HM_ROOM = (o: HmShip): number => (o.shield ? 42 : o.hp === 3 ? 30 : 25);
/** The lanes a ship is in at `y` (px): both while it swings across. */
const inLane = (o: HmShip, y: number, lane: number): boolean => (o.lane === lane && (o.to === o.lane || y < HM_SWING_FROM + HM_SWING_OVER)) || (o.to === lane && y >= HM_SWING_FROM);
/** Whether `b`, coming after `a`, never touches it in a lane they share, from b's first tick to a's last. */
function clear(a: HmShip, b: HmShip): boolean {
  if (a.lane !== b.lane && a.lane !== b.to && a.to !== b.lane && a.to !== b.to) return true;
  const over = a.at + Math.trunc(((HM_LINE - HM_TOP) * P) / a.v);
  const need = HM_ROOM(a) + HM_ROOM(b);
  for (let t = b.at; t < over; t += 6) {
    const ya = HM_TOP + Math.trunc((a.v * (t - a.at)) / P);
    const yb = HM_TOP + Math.trunc((b.v * (t - b.at)) / P);
    if (Math.abs(ya - yb) >= need) continue;
    for (let l = 0; l < HM_LANES; l++) if (inLane(a, ya, l) && inLane(b, yb, l)) return false;
  }
  return true;
}

export function hitmeDeal(seed: number, level: Level, rev: number = HIT_REV): HmDeal {
  const lv = hitmeLevelAt(level, rev);
  const cards: number[] = [];
  for (let k = 0; k < HM_PACKS; k++) cards.push(...shuffledDeck(hashInts([seed >>> 0, 0x21, k])).deck);
  let rng = hashInts([seed >>> 0, 0x417, level.length * 7 + level.charCodeAt(0)]) | 0;
  const draw = (n: number) => {
    rng = rngStep(rng);
    return n <= 1 ? 0 : rngValue(rng) % n;
  };
  const ships: HmShip[] = [];
  let at = 20;
  let last = -1;
  let lastShield = -9;
  for (let k = 0; k < lv.ships; k++) {
    let lane = draw(HM_LANES);
    if (lane === last && draw(4)) lane = (lane + 1 + draw(HM_LANES - 1)) % HM_LANES;
    const end = k === lv.ships - 1;
    // The hard ones come thicker as the round goes on: from half the level's share to one and a half times it.
    const more = 50 + Math.trunc((100 * k) / lv.ships);
    const roll = draw(10000);
    const hp = end ? 3 : roll < lv.three * more ? 3 : roll < (lv.three + lv.two) * more ? 2 : 1;
    const shield = k >= 5 && k - lastShield > 1 && draw(100) < lv.shield;
    if (shield) lastShield = k;
    const swing = k >= 5 && !shield && draw(100) < lv.swing;
    const side = draw(2) ? 1 : -1;
    const v = hp === 1 ? lv.speed + (lv.speed >> 4) : hp === 3 ? lv.speed - (lv.speed >> 3) : lv.speed;
    // No two ships ever lie on each other: the lane drawn if it stays clear all the way down, else the next one round that
    // does; with none, it goes straight down, and then it waits.
    let ship: HmShip | null = null;
    for (let tries = 0; !ship && tries < 60; tries++) {
      for (let q = 0; !ship && q < HM_LANES * 2; q++) {
        const from = (lane + q) % HM_LANES;
        const to = swing && q < HM_LANES ? (from === 0 ? 1 : from === HM_LANES - 1 ? from - 1 : from + side) : from;
        const next: HmShip = { lane: from, at, hp, shield, to, v };
        if (ships.every((o) => clear(o, next))) ship = next;
      }
      if (!ship) at += 6;
    }
    ship ??= { lane, at, hp, shield, to: lane, v };
    last = ship.to;
    ships.push(ship);
    const step = Math.trunc((lv.gap * (60 + draw(70)) * (112 - Math.trunc((30 * k) / lv.ships))) / 10000);
    at += k > 5 && draw(100) < 25 ? Math.trunc(step / 3) : step;
  }
  return { cards, ships };
}

const deals = new Map<string, HmDeal>();
function dealOf(seed: number, level: Level, rev: number): HmDeal {
  const key = `${rev >= HIT_REV_COUNT ? 3 : 1}:${level}:${seed >>> 0}`;
  let d = deals.get(key);
  if (!d) {
    if (deals.size > 24) deals.clear();
    d = hitmeDeal(seed, level, rev);
    deals.set(key, d);
  }
  return d;
}

/* ================================= The hands =============================== */

export const hmValue = (card: number): number => Math.min(10, rankOf(card));
/** A hand's best total, an ace counting eleven where that fits. */
export function hmTotal(cards: readonly number[]): number {
  let n = 0;
  let ace = false;
  for (const c of cards) {
    const v = hmValue(c);
    n += v;
    if (v === 1) ace = true;
  }
  return ace && n + 10 <= 21 ? n + 10 : n;
}
/** The hits a hand fires with (21 clears the lane instead). */
export const hmPower = (total: number): number => (total >= 20 ? 3 : total >= 17 ? 2 : total >= HM_FIRE_FROM ? 1 : 0);

/* ================================= The run ================================= */

export function hitmeInit(seed: number, level?: Level | null, rev: number = HIT_REV): HmState {
  const at = hitmeLevelOf(level);
  const lv = hitmeLevelAt(at, rev);
  const d = dealOf(seed, at, rev);
  return {
    tick: 0, seed, rev, level: at, lv, cards: d.cards, ships: d.ships, at: 0, skip: 0,
    y: d.ships.map(() => HM_TOP * P), hp: d.ships.map((s) => s.hp), sh: d.ships.map((s) => (s.shield ? 1 : 0)),
    hands: [[], [], [], []], jam: [0, 0, 0, 0], last: [null, null, null, null], rest: 0, held: 0, queue: [], killed: 0, landed: 0, by21: 0, goals: 0, made: 0, naturals: 0, busts: 0, early: 0, lives: lv.lives,
    ended: 0, endTick: 0, acted: 0, hash: 7, ev: [],
  };
}

/** The lane a ship is in for a shot, at its place down (px): a swinging one changes over halfway across. */
export const hmLaneAt = (ship: HmShip, y: number): number => (ship.to !== ship.lane && y >= HM_SWING_FROM + HM_SWING_OVER / 2 ? ship.to : ship.lane);
/** Ships a lane's gun can reach, nearest the line first (indices). */
export function hmTargets(s: HmState, lane: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.ships.length; i++) {
    if (s.hp[i]! > 0 && s.y[i]! >= HM_SEEN * P && hmLaneAt(s.ships[i]!, s.y[i]! / P) === lane) out.push(i);
  }
  return out.sort((a, b) => s.y[b]! - s.y[a]! || a - b);
}
/** A card of the shoe by its place; -1 past the last one. */
export const hmCard = (s: Pick<HmState, "cards">, at: number): number => s.cards[at] ?? -1;

function event(s: HmState, k: number, lane: number, y: number, n: number, id = -1): void {
  s.ev.push({ t: s.tick, k, lane, y: Math.trunc(y / P), n, id });
  if (s.ev.length > 36) s.ev.shift();
}

function kill(s: HmState, i: number, lane: number): void {
  s.hp[i] = 0;
  s.killed++;
  event(s, HM_EV.kill, lane, s.y[i]!, s.ships[i]!.hp, i);
}

/** One gun's shot up its lane. `full`: a 21, through everything. `side`: a two-card 21's shot in another lane. */
function shoot(s: HmState, lane: number, power: number, full: boolean, side: boolean): number {
  let left = power;
  let got = 0;
  let stop = -1;
  for (const i of hmTargets(s, lane)) {
    if (full) {
      kill(s, i, lane);
      got++;
      continue;
    }
    if (left <= 0) break;
    stop = i;
    if (s.sh[i]) {
      if (side) {
        s.sh[i] = 0;
        event(s, HM_EV.shield, lane, s.y[i]!, 0, i);
      } else {
        event(s, HM_EV.block, lane, s.y[i]!, 0, i);
      }
      break;
    }
    const d = Math.min(left, s.hp[i]!);
    left -= d;
    if (s.hp[i]! <= d) {
      kill(s, i, lane);
      got++;
    } else {
      s.hp[i] = s.hp[i]! - d;
      event(s, HM_EV.dent, lane, s.y[i]!, s.hp[i]!, i);
    }
  }
  // A shot with power to spare goes on out of the sky; one that was stopped ends at the ship.
  event(s, HM_EV.beam, lane, full || left > 0 || stop < 0 ? HM_TOP * P : s.y[stop]!, full ? 4 : power, side ? 1 : 0);
  return got;
}

function fire(s: HmState, lane: number, total: number): void {
  const full = total === 21;
  const natural = full && s.hands[lane]!.length === 2;
  let got = shoot(s, lane, hmPower(total), full, false);
  if (full) {
    s.made++;
    if (natural) {
      s.naturals++;
      event(s, HM_EV.natural, lane, HM_LINE * P, 21);
      for (let l = 0; l < HM_LANES; l++) if (l !== lane) got += shoot(s, l, 1, false, true);
    }
    s.by21 += got;
    if (got) s.goals++;
  } else {
    s.early++;
  }
  s.last[lane] = { t: s.tick, c: s.hands[lane]!, n: total };
  s.hands[lane] = [];
  s.hash = hashInts([s.hash, s.tick, lane, total, got]);
}

function deal(s: HmState, lane: number): void {
  if (s.jam[lane]) {
    event(s, HM_EV.refuse, lane, HM_LINE * P, 0);
    return;
  }
  const card = hmCard(s, s.at);
  if (card < 0) {
    event(s, HM_EV.refuse, lane, HM_LINE * P, 2);
    return;
  }
  s.at++;
  if (s.at % 52 === 0) event(s, HM_EV.pack, lane, HM_LINE * P, 0);
  const hand = [...s.hands[lane]!, card];
  s.hands[lane] = hand;
  s.rest = HM_DEAL_REST;
  const total = hmTotal(hand);
  event(s, HM_EV.deal, lane, HM_LINE * P, total, card);
  if (total > 21) {
    s.last[lane] = { t: s.tick, c: hand, n: total };
    s.hands[lane] = [];
    s.jam[lane] = HM_JAM;
    s.busts++;
    event(s, HM_EV.jam, lane, HM_LINE * P, total, card);
    s.hash = hashInts([s.hash, s.tick, lane, total]);
  } else if (total === 21) {
    fire(s, lane, 21);
  }
}

/** One ship lands: a life gone, and the round with the last of them. */
function land(s: HmState, i: number): void {
  const ship = s.ships[i]!;
  s.hp[i] = 0;
  s.landed++;
  s.lives--;
  event(s, HM_EV.land, hmLaneAt(ship, HM_LINE), HM_LINE * P, ship.hp, i);
  s.hash = hashInts([s.hash, s.tick, i, 99]);
  if (s.lives <= 0) {
    s.ended = 2;
    s.endTick = s.tick;
  }
}

/** No card left and no gun that can fire: every ship still to come lands now, the next one down first, as it would have. */
function allDown(s: HmState): void {
  const left = s.ships.map((_, i) => i).filter((i) => s.hp[i]! > 0);
  left.sort((a, b) => s.y[b]! - s.y[a]! || s.ships[a]!.at - s.ships[b]!.at || a - b);
  for (const i of left) {
    land(s, i);
    if (s.ended) return;
  }
  s.ended = 1;
  s.endTick = s.tick;
  event(s, HM_EV.clear, 0, HM_LINE * P, 0);
}

/** hitRev 2: a flick or a tap joins what is waiting. A third card takes the second one's place, and any new card the place of one waiting for a jam. */
function enqueue(s: HmState, lane: number, shot: number): void {
  const q = s.queue;
  if (!shot) {
    const cards = q.filter((e) => !(e & 1));
    const first = q.findIndex((e) => !(e & 1));
    if (first >= 0 && s.jam[q[first]! >> 1]) q.splice(first, 1);
    else if (cards.length >= HM_QUEUE) q.splice(q.lastIndexOf(cards[cards.length - 1]!), 1);
  } else if (q.includes(lane * 2 + 1)) return;
  q.push(lane * 2 + shot);
}

/** hitRev 2: everything waiting that can happen now does. A shot waits only for a card on its way to its own gun. */
function playQueue(s: HmState): void {
  for (let k = 0; k < s.queue.length; ) {
    const lane = s.queue[k]! >> 1;
    if (s.queue[k]! & 1) {
      if (s.queue.slice(0, k).includes(lane * 2)) {
        k++;
        continue;
      }
      s.queue.splice(k, 1);
      const total = hmTotal(s.hands[lane]!);
      const last = s.last[lane];
      if (!s.jam[lane] && hmPower(total)) fire(s, lane, total);
      else if (s.jam[lane] || s.hands[lane]!.length || !last || s.tick - last.t > HM_TAP_AGAIN) event(s, HM_EV.refuse, lane, HM_LINE * P, 1);
      continue;
    }
    // Cards go in order: one that must wait holds the ones behind it.
    if (s.rest || s.queue.slice(0, k).some((e) => !(e & 1)) || (s.jam[lane]! > 0 && s.jam[lane]! <= HM_JAM_SOON)) {
      k++;
      continue;
    }
    s.queue.splice(k, 1);
    deal(s, lane);
    k = 0;
  }
}

/** One tick, on `s` itself (the proof players roll this forward by the thousand; the game steps through `hitmeStep`). */
export function hitmeAdvance(s: HmState, input: ArcadeInputEvent | null): void {
  if (s.ended) return;
  s.tick++;
  if (s.rest) s.rest--;
  for (let l = 0; l < HM_LANES; l++) if (s.jam[l]) s.jam[l] = s.jam[l]! - 1;
  if (s.rev >= HIT_REV_QUEUE) {
    if (input && input.k === HM_INPUT) {
      s.acted = 1;
      enqueue(s, input.a, input.b);
    }
    playQueue(s);
    input = null;
  }
  if (s.held && !s.rest) {
    const lane = s.held - 1;
    s.held = 0;
    deal(s, lane);
  }
  if (input && input.k === HM_INPUT) {
    s.acted = 1;
    const lane = input.a;
    if (input.b === 0) {
      if (s.rest) s.held = lane + 1;
      else deal(s, lane);
    } else {
      const total = hmTotal(s.hands[lane]!);
      if (s.jam[lane] || !hmPower(total)) event(s, HM_EV.refuse, lane, HM_LINE * P, 1);
      else fire(s, lane, total);
    }
  }
  if (s.at >= s.cards.length && s.hands.every((h) => !hmPower(hmTotal(h)))) {
    allDown(s);
    return;
  }
  let up = 0;
  let next = -1;
  let left = 0;
  const now = s.tick + s.skip;
  for (let i = 0; i < s.ships.length; i++) {
    if (s.hp[i]! <= 0) continue;
    const ship = s.ships[i]!;
    if (ship.at > now) {
      left++;
      if (next < 0 || ship.at < next) next = ship.at;
      continue;
    }
    s.y[i] = s.y[i]! + ship.v;
    if (s.y[i]! >= HM_LINE * P && !(s.y[i]! < (HM_LINE + HM_LATE) * P && s.queue.some((e) => e >> 1 === hmLaneAt(ship, HM_LINE)))) {
      land(s, i);
      if (s.ended) return;
      continue;
    }
    up++;
    left++;
  }
  if (!left) {
    s.ended = 1;
    s.endTick = s.tick;
    event(s, HM_EV.clear, 0, HM_LINE * P, 0);
  } else if (!up && next - now > HM_NEXT) {
    s.skip += next - now - HM_NEXT;
  }
  if (!s.ended && s.tick >= HM_RUN_TICKS) {
    s.ended = 3;
    s.endTick = s.tick;
  }
}

/** A copy that shares nothing the next tick writes. */
export const hitmeCopy = (s: HmState): HmState => ({ ...s, y: s.y.slice(), hp: s.hp.slice(), sh: s.sh.slice(), hands: s.hands.slice(), queue: s.queue.slice(), jam: s.jam.slice(), last: s.last.slice(), ev: s.ev.slice() });

export function hitmeStep(state: HmState, input: ArcadeInputEvent | null): HmState {
  if (state.ended) return state;
  const s = hitmeCopy(state);
  hitmeAdvance(s, input);
  return s;
}

/* ================================ The score ================================ */

export const HITME_STD_SPEC: StdSpec = {
  field: "hitRev",
  rev: HIT_REV,
  parts: [
    { key: "core", label: "Ships", max: 90, how: "an even share for each ship you shoot down" },
    { key: "goals", label: "Twenty-ones", max: 90, how: "an even share for each ship shot down by a 21, up to the level's goal" },
    { key: "unhurt", label: "Unhurt", max: 20, how: "the lives you have left once every ship is dealt with" },
  ],
};

/** hitRev 2's: the same parts. */
export const HITME_STD_SPEC_V2: StdSpec = { ...HITME_STD_SPEC, rev: HIT_REV_QUEUE };

/** hitRev 3: fewer points for shooting, more for twenty-ones, which start past what any hand gets by luck. */
export const HITME3_SHIPS_MAX = 70;
export const HITME3_GOALS_MAX = 110;
export const HITME_STD_SPEC_V3: StdSpec = {
  field: "hitRev",
  rev: HIT_REV_COUNT,
  parts: [
    { key: "core", label: "Ships", max: HITME3_SHIPS_MAX, how: "an even share for each ship you shoot down" },
    { key: "goals", label: "Twenty-ones", max: HITME3_GOALS_MAX, how: `an even share for each ship shot down by a 21 after the first ${HITME_LEVELS_V3.normal.from}, all of it at ${HITME_LEVELS_V3.normal.goal}` },
    { key: "unhurt", label: "Unhurt", max: 20, how: "the lives you have left once every ship is dealt with" },
  ],
};

export function hitmeStdParts(s: HmState): StdPart[] | null {
  if (s?.rev === HIT_REV_COUNT) {
    const from = s.lv.from ?? 0;
    return [
      stdPart(HITME_STD_SPEC_V3, "core", stdLine(HITME3_SHIPS_MAX, s.killed, s.ships.length), `${s.killed} of ${s.ships.length}`),
      stdPart(HITME_STD_SPEC_V3, "goals", stdLine(HITME3_GOALS_MAX, Math.max(0, Math.min(s.by21, s.lv.goal) - from), s.lv.goal - from), `${Math.min(s.by21, s.lv.goal)} of ${s.lv.goal}`),
      stdPart(HITME_STD_SPEC_V3, "unhurt", s.ended === 1 ? stdLine(20, s.lives, s.lv.lives) : 0, s.ended === 1 ? `${s.lives} of ${s.lv.lives} lives` : "ships left"),
    ];
  }
  if (s?.rev !== HIT_REV && s?.rev !== HIT_REV_QUEUE) return null;
  const goals = Math.min(s.by21, s.lv.goal);
  return [
    stdPart(HITME_STD_SPEC, "core", stdLine(90, s.killed, s.ships.length), `${s.killed} of ${s.ships.length}`),
    stdPart(HITME_STD_SPEC, "goals", stdLine(90, goals, s.lv.goal), `${goals} of ${s.lv.goal}`),
    stdPart(HITME_STD_SPEC, "unhurt", s.ended === 1 ? stdLine(20, s.lives, s.lv.lives) : 0, s.ended === 1 ? `${s.lives} of ${s.lv.lives} lives` : "ships left"),
  ];
}

export function hitmeScore(s: HmState): number {
  return stdFinal(stdSum(hitmeStdParts(s) ?? []), s.acted === 1);
}

export function hitmeBandParts(s: HmState): BandParts {
  const parts = hitmeStdParts(s) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: s.killed, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: s.ended === 1, text: `${s.killed} of ${s.ships.length} ships` };
}

/* ============================== Checkpoints ================================ */

export const HM_CHECKPOINT_INTERVAL = 300;
export const HM_CHECKPOINT_KEYS = ["tick", "killed", "lives", "checksum"] as const;
export interface HmCheckpoint {
  tick: number;
  killed: number;
  lives: number;
  checksum: number;
}
export function hitmeCheckpoint(s: HmState): HmCheckpoint {
  return { tick: s.tick, killed: s.killed, lives: s.lives, checksum: hashInts([s.tick, s.at, s.skip, s.killed, s.by21, s.goals, s.made, s.busts, s.early, s.lives, ...s.hands.map(hmTotal), ...s.jam, s.hash, ...s.queue]) };
}

const games = new Map<string, ArcadeGame<HmState, ArcadeInputEvent | null>>();
/** The game at a level (one object each, so a stage's memo holds). `draw` is the renderer's own (hitme.renderer.ts). */
export function hitmeGameFor(level?: unknown, rev: number = HIT_REV): ArcadeGame<HmState, ArcadeInputEvent | null> {
  const lv = hitmeLevelOf(level);
  const key = `${rev}:${lv}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "hitme", runTicks: HM_RUN_TICKS, init: (seed) => hitmeInit(seed, lv, rev), step: hitmeStep, isOver: (s) => s.ended !== 0, score: hitmeScore, draw: () => {}, inputRanges: HM_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const hitmeGame = hitmeGameFor("normal");
