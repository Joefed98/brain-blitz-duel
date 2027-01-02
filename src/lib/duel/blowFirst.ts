/**
 * Who Blows First (Number), shared rules (blowRev 1, 27 Dec 2026): phone and server read the same file, pure, integers only.
 *
 * A rack of live bombs, one beat a second. Each shows a number that falls to 0, climbs to 100 or halves, and blows when it
 * gets there. Tap the one that will blow next to make it safe; the longer it is left, the more it pays (3 on its last beat,
 * 2 with one more to go, 1 with two more). Tap any other and it jams for a second and a lamp goes out; a bomb that blows
 * puts one out too, and the fifth ends the run. Every bomb out of the rack with a lamp still lit is a finish.
 *
 * Now and then two of the bombs are ringed: a call. The first tap on either names it as the one of the two that blows first,
 * and is locked. It has to be made beats ahead, before either is near its end, so it takes both numbers and what they do
 * each beat, not a number about to run out. Named right it is part of Nerve; named wrong, or not at all before the ring
 * closes, a lamp goes out. A ringed bomb cannot be cut until it is called.
 *
 * Everyone gets the same bombs in the same order (blowFirst.server.ts, built from the room seed and stored whole). The
 * answer is a tap log, "log1:socket@t,…" (round-clock ms); the server walks it against the stored deal (`replayBlow`), the
 * same walk the phone draws from. The phone never sends a score.
 *
 * blowRev 2 (30 Dec 2026) adds a late grace: a bomb whose number has run out blows BLOW_GRACE_MS after the beat, not on it, so
 * a cut a hair behind the beat is still its last beat's; a call closes as late. Nothing else changed: a run with no tap in those
 * moments scores the same on both. A deal with no stamp, or 1, blows on the beat.
 */
export const BLOW_REV = 1;
/** What new rounds are dealt. */
export const BLOW_REV_DEALT = 2;
/** blowRev 2: how long after its last beat a bomb can still be cut, and a call still named (ms). */
export const BLOW_GRACE_MS = 100;
export const blowGrace = (deal: Pick<BlowFirstPuzzleData, "blowRev">): number => ((deal.blowRev ?? BLOW_REV) >= 2 ? BLOW_GRACE_MS : 0);

/** The first beat lands one beat after the lead-in. */
export const BLOW_LEAD_IN_MS = 1_500;
export const BLOW_BEAT_MS = 1_000;
/** The run's last beat. The patient run is over by BLOW_DONE_BY, so the clock never beats a player with a lamp lit. */
export const BLOW_BEATS = 88;
export const BLOW_DONE_BY = 77;
export const BLOW_TIME_MS = BLOW_LEAD_IN_MS + BLOW_BEATS * BLOW_BEAT_MS + 500;
/** The lamps over the rack: each wrong cut and each blast puts one out. */
export const BLOW_SHIELDS = 5;
/** The beat each socket opens on (the rack fills up as the run goes). */
export const BLOW_OPEN: readonly number[] = [0, 0, 4, 10, 17, 24];
/** A new bomb drops in this long after a safe one goes, and this long after a blast. */
export const BLOW_LOAD_MS = 250;
export const BLOW_OUT_MS = 1_500;
/** A wrong tap jams that bomb this long. */
export const BLOW_JAM_MS = 1_000;
/** What a cut pays by the beats left (1 is the last beat). */
export const BLOW_NERVE_TOP = 3;
export const blowPay = (left: number): number => Math.max(0, BLOW_NERVE_TOP + 1 - left);
/** A call closes when the earlier of its two bombs is down to this many beats. */
export const BLOW_CALL_SHUT = 2;
/** A climbing bomb blows here. */
export const BLOW_CEILING = 100;

export const BLOW_DROP = 0;
export const BLOW_CLIMB = 1;
export const BLOW_HALF = 2;
export type BlowKind = 0 | 1 | 2;

export interface Bomb {
  /** What the number does each beat: falls by `r`, climbs by `r`, or halves. */
  k: BlowKind;
  /** The number it starts on. */
  n: number;
  r: number;
}

export interface BlowFirstPuzzleData {
  type: "blowfirst";
  blowRev?: number;
  timeLimitMs?: number;
  /** Every bomb in the order they load (public: the phone draws them). */
  bombs: Bomb[];
  /** Sockets in the rack. */
  live: number;
  /** The plate shows what a number does each beat; the last beat burns hot (Easy). */
  plates: boolean;
  tell: boolean;
  /**
   * The calls, in order: each is led by the bomb `id` (its place in the deal), and rings it with another live bomb that blows
   * `gap` beats after it or more (`near`: one whose number is nearer its end than it looks, else the furthest from it).
   */
  calls: BlowCallDeal[];
  /** A call opens with this many beats left on its leader. */
  callAt: number;
  callGap: readonly [number, number];
}

export interface BlowCallDeal {
  id: number;
  near: boolean;
}

export function blowDealOf(puzzle: unknown): BlowFirstPuzzleData | null {
  const p = puzzle as Partial<BlowFirstPuzzleData> | null | undefined;
  if (!p || p.type !== "blowfirst" || !Array.isArray(p.bombs) || typeof p.live !== "number") return null;
  const rev = p.blowRev ?? BLOW_REV;
  return rev === BLOW_REV || rev === BLOW_REV_DEALT ? (p as BlowFirstPuzzleData) : null;
}

export function blowTimeLimitMs(puzzle: Pick<BlowFirstPuzzleData, "timeLimitMs">): number {
  return typeof puzzle.timeLimitMs === "number" && puzzle.timeLimitMs > 0 ? puzzle.timeLimitMs : BLOW_TIME_MS;
}

/** The number a bomb shows after `age` beats, held at its end. */
export function bombNumber(b: Bomb, age: number): number {
  if (b.k === BLOW_CLIMB) return Math.min(BLOW_CEILING, b.n + b.r * age);
  if (b.k === BLOW_HALF) return age > 30 ? 0 : b.n >> age;
  return Math.max(0, b.n - b.r * age);
}

/** Beats from loading to the blast. */
export function bombFuse(b: Bomb): number {
  if (b.k === BLOW_CLIMB) return Math.ceil((BLOW_CEILING - b.n) / b.r);
  if (b.k === BLOW_HALF) return 32 - Math.clz32(b.n);
  return Math.ceil(b.n / b.r);
}

export const blowBeatAt = (beat: number): number => BLOW_LEAD_IN_MS + beat * BLOW_BEAT_MS;

export interface BlowSocket {
  /** The bomb in it (its place in the deal), or -1. */
  id: number;
  age: number;
  /** Round-clock ms it is ready (a bomb dropping in), unjams, and refills after a blast. */
  readyAt: number;
  jamTill: number;
  outTill: number;
  /** Named, and named right: it waits for its last beat. */
  named: boolean;
  /** The beat it opens on, while shut. */
  shut: number;
}

export type BlowEvent =
  | { kind: "safe"; t: number; socket: number; id: number; left: number; pay: number; shown: number }
  | { kind: "wrong"; t: number; socket: number; id: number; left: number; soonest: number }
  | { kind: "blast"; t: number; socket: number; id: number }
  /** A call: named right, named wrong, or left until the ring closed (`socket` is the bomb that blows first). */
  | { kind: "call"; t: number; socket: number; other: number; id: number; how: "right" | "wrong" | "missed" };

/** The call that is open: the sockets of the bomb that blows first and the other one, and the beat it opened on. */
export interface BlowCall {
  first: number;
  other: number;
  beat: number;
}

export interface BlowState {
  t: number;
  /** Beats struck. */
  beat: number;
  next: number;
  sockets: BlowSocket[];
  safe: number;
  /** Cuts on the last beat, and the nerve paid. */
  last: number;
  nerve: number;
  wrong: number;
  blasts: number;
  /** Calls named right, and those named wrong or missed. */
  called: number;
  miscalled: number;
  call: BlowCall | null;
  over: boolean;
  events: BlowEvent[];
}

const NEVER = -1_000_000;
const socket = (id: number, readyAt: number): BlowSocket => ({ id, age: 0, readyAt, jamTill: NEVER, outTill: NEVER, named: false, shut: 0 });

function load(deal: BlowFirstPuzzleData, s: BlowState, i: number, at: number): void {
  s.sockets[i] = s.next < deal.bombs.length ? socket(s.next++, at) : socket(-1, at);
}

export function blowStart(deal: BlowFirstPuzzleData): BlowState {
  const s: BlowState = { t: 0, beat: 0, next: 0, sockets: [], safe: 0, last: 0, nerve: 0, wrong: 0, blasts: 0, called: 0, miscalled: 0, call: null, over: false, events: [] };
  for (let i = 0; i < deal.live; i++) {
    s.sockets.push({ ...socket(-1, 0), shut: BLOW_OPEN[i] ?? 0 });
    if (!s.sockets[i]!.shut) load(deal, s, i, 0);
  }
  return s;
}

/** Is there a live bomb in the socket (dropped in, not blown)? A jammed one is still live. */
export const blowLive = (q: BlowSocket, t: number): boolean => q.id >= 0 && !q.shut && q.outTill === NEVER && q.readyAt <= t;
export const blowLeft = (deal: BlowFirstPuzzleData, q: BlowSocket): number => bombFuse(deal.bombs[q.id]!) - q.age;
/** blowRev 2: out of beats and still in its grace: it blows any moment, and a cut now is its last beat's. */
export const blowGoing = (deal: BlowFirstPuzzleData, q: BlowSocket): boolean => q.id >= 0 && !q.shut && q.outTill === NEVER && blowLeft(deal, q) <= 0;
/** Lamps out: a wrong tap, a blast, and a call named wrong or missed each put one out. */
export const blowSlips = (s: BlowState): number => s.blasts + s.wrong + s.miscalled;
export const blowShields = (s: BlowState): number => Math.max(0, BLOW_SHIELDS - blowSlips(s));

/** The fewest beats left on any bomb in the rack, one still dropping in included (else a fast thumb could empty it unread); one in its grace is not (it is as good as blown). */
export function blowSoonest(deal: BlowFirstPuzzleData, s: BlowState): number {
  let m = 999;
  for (const q of s.sockets) if (q.id >= 0 && !q.shut && q.outTill === NEVER && !blowGoing(deal, q)) m = Math.min(m, blowLeft(deal, q));
  return m;
}

function settle(deal: BlowFirstPuzzleData, s: BlowState): void {
  if (blowShields(s) === 0 || s.safe + s.blasts >= deal.bombs.length || s.beat >= BLOW_BEATS) s.over = true;
}

/** How far a bomb's number is from its end, as a player who ignores what it does each beat reads it. */
export const bombGap = (b: Bomb, age: number): number => (b.k === BLOW_CLIMB ? BLOW_CEILING - bombNumber(b, age) : bombNumber(b, age));

/** The socket a call led by socket `i` rings with it, or -1: never one that blows on the same beat. */
export function blowPartner(deal: BlowFirstPuzzleData, s: BlowState, i: number, near: boolean, t: number): number {
  const left = blowLeft(deal, s.sockets[i]!);
  const [lo, hi] = deal.callGap;
  let best = -1;
  let score = 0;
  s.sockets.forEach((q, j) => {
    if (j === i || !blowLive(q, t) || q.jamTill > t) return;
    const more = blowLeft(deal, q) - left;
    if (more < 1) return;
    const gap = bombGap(deal.bombs[q.id]!, q.age);
    const v = 1_000 + (near ? -gap : gap) + (more >= lo && more <= hi ? 1_000 : 0);
    if (v > score) [best, score] = [j, v];
  });
  return best;
}

/** Closes the call whose time is up, then opens the next if its leader has come down to `callAt`. */
function calls(deal: BlowFirstPuzzleData, s: BlowState, t: number): void {
  const c = s.call;
  if (c) {
    const q = s.sockets[c.first]!;
    if (blowLeft(deal, q) > BLOW_CALL_SHUT || t < blowBeatAt(s.beat) + blowGrace(deal)) return;
    s.call = null;
    s.miscalled += 1;
    s.events.push({ kind: "call", t, socket: c.first, other: c.other, id: q.id, how: "missed" });
    settle(deal, s);
    if (s.over) return;
  }
  for (let i = 0; i < s.sockets.length; i++) {
    const q = s.sockets[i]!;
    if (!blowLive(q, t) || q.jamTill > t || blowLeft(deal, q) !== deal.callAt) continue;
    const lead = deal.calls.find((x) => x.id === q.id);
    const other = lead ? blowPartner(deal, s, i, lead.near, t) : -1;
    if (other < 0) continue;
    s.call = { first: i, other, beat: s.beat };
    return;
  }
}

function blast(s: BlowState, i: number, t: number, from: number): void {
  const q = s.sockets[i]!;
  s.blasts += 1;
  q.outTill = from + BLOW_OUT_MS;
  s.events.push({ kind: "blast", t, socket: i, id: q.id });
}

/** Every live bomb takes one step at `t`. */
function tick(deal: BlowFirstPuzzleData, s: BlowState, t: number): void {
  // The clock's very last beat has no grace: the run ends on it.
  const wait = blowGrace(deal) > 0 && s.beat < BLOW_BEATS;
  s.sockets.forEach((q, i) => {
    if (!blowLive(q, t)) return;
    q.age += 1;
    if (blowLeft(deal, q) <= 0 && !wait) blast(s, i, t, t);
  });
  settle(deal, s);
}

/** blowRev 2: the grace after beat `s.beat` is over at `t`: what was not cut blows, and a call not named closes. */
function graceOver(deal: BlowFirstPuzzleData, s: BlowState, t: number): void {
  s.t = Math.max(s.t, t);
  let blew = false;
  s.sockets.forEach((q, i) => {
    if (!blowGoing(deal, q)) return;
    blast(s, i, t, blowBeatAt(s.beat));
    blew = true;
  });
  if (blew) settle(deal, s);
  if (!s.over && s.call) calls(deal, s, t);
}
const waiting = (deal: BlowFirstPuzzleData, s: BlowState): boolean => (s.call !== null && blowLeft(deal, s.sockets[s.call.first]!) <= BLOW_CALL_SHUT) || s.sockets.some((q) => blowGoing(deal, q));

/** Refills every blown socket whose wait is over by `t`. */
function refill(deal: BlowFirstPuzzleData, s: BlowState, t: number): void {
  for (;;) {
    let pick = -1;
    s.sockets.forEach((q, i) => {
      if (q.outTill !== NEVER && q.outTill <= t && (pick < 0 || q.outTill < s.sockets[pick]!.outTill)) pick = i;
    });
    if (pick < 0) return;
    load(deal, s, pick, s.sockets[pick]!.outTill);
  }
}

/** Runs the clock on to `t` (beats at `t` have struck). */
export function blowAdvance(deal: BlowFirstPuzzleData, s: BlowState, t: number): void {
  const grace = blowGrace(deal);
  const late = () => {
    const at = blowBeatAt(s.beat) + grace;
    if (grace && !s.over && at <= t && waiting(deal, s)) graceOver(deal, s, at);
  };
  late();
  while (!s.over && blowBeatAt(s.beat + 1) <= t) {
    const at = blowBeatAt(s.beat + 1);
    refill(deal, s, at);
    s.beat += 1;
    s.t = at;
    tick(deal, s, at);
    if (!s.over) s.sockets.forEach((q, i) => (q.shut && s.beat >= q.shut ? load(deal, s, i, at) : undefined));
    if (!s.over) calls(deal, s, at);
    late();
  }
  if (!s.over && t > s.t) {
    refill(deal, s, t);
    s.t = t;
  }
}

/** A tap on a socket at `t`; a tap on nothing live, or on a jammed bomb, does nothing. On a ringed one it is the call. */
export function blowTap(deal: BlowFirstPuzzleData, s: BlowState, i: number, t: number): BlowEvent | null {
  blowAdvance(deal, s, t);
  const q = s.sockets[i];
  if (s.over || !q || !blowLive(q, t) || q.jamTill > t || t < BLOW_LEAD_IN_MS) return null;
  const c = s.call;
  if (c && (i === c.first || i === c.other)) {
    const right = i === c.first;
    const e: BlowEvent = { kind: "call", t, socket: c.first, other: c.other, id: s.sockets[c.first]!.id, how: right ? "right" : "wrong" };
    s.call = null;
    if (right) {
      s.called += 1;
      q.named = true;
    } else s.miscalled += 1;
    s.events.push(e);
    settle(deal, s);
    return e;
  }
  // In its grace a bomb is still on its last beat.
  const going = blowGoing(deal, q);
  const left = going ? 1 : blowLeft(deal, q);
  const soonest = going ? 1 : blowSoonest(deal, s);
  if (left <= soonest) {
    const pay = blowPay(left);
    const e: BlowEvent = { kind: "safe", t, socket: i, id: q.id, left, pay, shown: bombNumber(deal.bombs[q.id]!, going ? q.age - 1 : q.age) };
    s.safe += 1;
    s.nerve += pay;
    if (left === 1) s.last += 1;
    s.events.push(e);
    load(deal, s, i, t + BLOW_LOAD_MS);
    settle(deal, s);
    return e;
  }
  const e: BlowEvent = { kind: "wrong", t, socket: i, id: q.id, left, soonest };
  s.wrong += 1;
  q.jamTill = t + BLOW_JAM_MS;
  s.events.push(e);
  settle(deal, s);
  return e;
}

export interface BlowTap {
  socket: number;
  t: number;
}

/** Walks a tap log against the deal up to `upTo` (the phone's now; the server's whole run). */
export function replayBlow(deal: BlowFirstPuzzleData, taps: readonly BlowTap[], upTo: number = blowBeatAt(BLOW_BEATS)): BlowState {
  const s = blowStart(deal);
  for (const tap of taps) {
    if (s.over || tap.t > upTo) break;
    blowTap(deal, s, tap.socket, tap.t);
  }
  blowAdvance(deal, s, upTo);
  return s;
}

/** A finish: every bomb out of the rack with a lamp still lit. */
export const blowWon = (deal: BlowFirstPuzzleData, s: BlowState): boolean => blowShields(s) > 0 && s.safe + s.blasts >= deal.bombs.length;

/* -------------------------------- the tap log -------------------------------- */

const PREFIX = "log1:";
export const BLOW_LOG_MAX = 600;

export const encodeBlowTaps = (taps: readonly BlowTap[]): string => PREFIX + taps.map((x) => `${x.socket}@${Math.round(x.t)}`).join(",");

export interface BlowLogDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: string | null;
}

/** Reads a tap log as tapLog.ts does: out of order moves up to the tap before; before the round, after `latestMs`, beyond the cap or unreadable is dropped. */
export function decodeBlowTaps(answer: string, latestMs: number): { taps: BlowTap[]; diag: BlowLogDiag } {
  const diag: BlowLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const raw = typeof answer === "string" ? answer : "";
  const taps: BlowTap[] = [];
  const drop = (why: string) => {
    diag.dropped += 1;
    diag.first ??= why;
  };
  if (!raw.startsWith(PREFIX)) {
    if (raw.length) {
      diag.received = 1;
      drop("not a tap log");
    }
    return { taps, diag };
  }
  const items = raw.length > PREFIX.length ? raw.slice(PREFIX.length).split(",") : [];
  diag.received = items.length;
  let previous = 0;
  items.forEach((item, index) => {
    const m = /^(\d)@(\d{1,7})$/.exec(item);
    if (index >= BLOW_LOG_MAX) return drop("beyond the tap cap");
    if (!m) return drop("unreadable tap");
    let t = Number(m[2]);
    if (t > latestMs) return drop("tap after the round");
    if (t < previous) {
      t = previous;
      diag.clamped += 1;
      diag.first ??= "tap out of order";
    }
    previous = t;
    taps.push({ socket: Number(m[1]), t });
  });
  return { taps, diag };
}
