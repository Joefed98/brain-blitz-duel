/**
 * A comet planner for Meteor's snakeRev 18 (src/lib/arcade/snakeLoops.ts), held to a person's limits: it knows nothing
 * until it has been on screen for `react` ticks, and never presses twice within `gap` ticks. It plays the real sim, one
 * press at a time, and records them, so what it returns is a run the server can replay.
 *
 * Used by the 200 proof (meteor-loops-oracle.ts), the tuning table (meteor-loops-tune.ts) and meteor-loops-check.
 */
import type { Level } from "@/lib/levels/levels";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { SNAKE_INPUT_TURN } from "@/lib/arcade/snake";
import {
  isSnakeLoops, snakeLoopAhead, snakeLoopFalling, snakeLoopsFor, snakeLoopStepTicks, type SnakeLoopsState,
} from "@/lib/arcade/snakeLoops";
import { LOOP_BRIGHT, LOOP_ENCLOSE_POINTS, LOOP_GOLDS_FULL, LOOP_STARS_FULL } from "@/lib/arcade/snakeLoopsTuning";

/** The "empty" and "wrap" players do their chore at most this often (ticks). */
const CHORE_EVERY = 240;

const COLS = 19;
const ROWS = 34;
const CELLS = COLS * ROWS;

/** loops: circle groups, pick singles between. direct: never circle. tiny: only the smallest loops round one or two stars.
 * empty: like loops but closes an empty loop every few seconds. wrap: like loops but goes round an edge every few seconds. */
export type Strategy = "loops" | "direct" | "tiny" | "empty" | "wrap";

export interface BotSkill {
  react: number;
  gap: number;
  /** Chance a press comes one square late, per mille. */
  slip: number;
  /** Squares of room, in all, this player leaves round a group: drawn from 0 to this for each group. */
  roomy: number;
  /** How far the choice between targets wanders from the best rate, per cent. */
  wander: number;
}
export const HUMAN_LIMITS: BotSkill = { react: 15, gap: 9, slip: 0, roomy: 0, wander: 0 };
/** Three people, for the tuning tables: slower to see and press, late now and then, and looser round a group. */
export const PEOPLE: Readonly<Record<"weak" | "average" | "strong", BotSkill>> = {
  weak: { react: 36, gap: 20, slip: 200, roomy: 8, wander: 70 },
  average: { react: 27, gap: 15, slip: 90, roomy: 6, wander: 40 },
  strong: { react: 20, gap: 11, slip: 30, roomy: 3, wander: 20 },
};

export interface BotRun {
  events: ArcadeInputEvent[];
  state: SnakeLoopsState;
  score: number;
  /** Ticks at which each star count was reached, for the pace figures. */
  crashes: { tail: number; rock: number };
  loopSizes: number[];
  captureTicks: number[];
  /** Groups whose loop, drawn with the room this player likes, would have been longer than the bright section. */
  oversized: number;
  /** The longest the tail got. */
  longest: number;
}

/** A small PRNG of the bot's own (never the sim's). */
export function botRandom(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

interface Known { singles: number[]; group: number[]; gold: number; blocked: Uint8Array }
interface Plan { dirs: number[]; goal: number; ticks: number; gain: number }
interface Live { state: SnakeLoopsState; lastPress: number }

const press = (t: number, a: number): ArcadeInputEvent => ({ t, k: SNAKE_INPUT_TURN, a, b: 0, c: 0, d: 0 });

/** The press the plan wants now, or -1. */
function wanted(state: SnakeLoopsState, dirs: readonly number[], at: number): number {
  const q = state.lp.turns;
  if (q.length >= 2) return -1;
  const want = dirs[at + q.length];
  if (want === undefined) return -1;
  return want === (q[q.length - 1] ?? state.dir) ? -1 : want;
}

export function playLoops(level: Level, seed: number, strategy: Strategy, skill: BotSkill, botSeed: number, bright = LOOP_BRIGHT, deadline = 3600): BotRun {
  const game = snakeLoopsFor(level, bright);
  const rand = botRandom(botSeed);
  const step = (s: SnakeLoopsState, e: ArcadeInputEvent | null) => game.step(s, e) as SnakeLoopsState;
  const first = game.init(seed);
  if (!isSnakeLoops(first)) throw new Error("not snakeRev 18");
  // The board shows when the run starts: nothing is pressed before this player could have seen it.
  const live: Live = { state: first, lastPress: skill.react - skill.gap };
  const events: ArcadeInputEvent[] = [];
  const seenAt = new Map<string, number>();
  const crashes = { tail: 0, rock: 0 };
  const loopSizes: number[] = [];
  const captureTicks: number[] = [];
  let oversized = 0;
  let longest = 0;
  let roomFor = -1;
  let room = 0;

  const known = (s: SnakeLoopsState): Known => {
    const since = (key: string) => {
      let t = seenAt.get(key);
      if (t === undefined) seenAt.set(key, (t = s.tick === 0 ? -99 : s.tick));
      return s.tick - t >= skill.react;
    };
    const blocked = new Uint8Array(CELLS);
    for (const r of s.rocks ?? []) blocked[r] = 1;
    for (const f of snakeLoopFalling(s)) if (since(`r${f.cell}`)) blocked[f.cell] = 1;
    const g = s.lp.groups.length;
    const groupSeen = since(`g${g}`);
    return {
      singles: s.lp.singles.filter((c) => since(`s${c}`)),
      group: groupSeen ? s.lp.group : [],
      gold: groupSeen ? s.lp.gold : -1,
      blocked,
    };
  };
  /** Forget a star that has gone, so the same square later counts as new. */
  const forget = (s: SnakeLoopsState) => {
    for (const key of [...seenAt.keys()]) if (key[0] === "s" && !s.lp.singles.includes(Number.parseInt(key.slice(1), 10))) seenAt.delete(key);
  };

  /** Plays `dirs` on from a state exactly as the live loop would (no slips); null if it crashes or a press comes too late. */
  const rehearse = (from: Live, dirs: readonly number[], blocked: Uint8Array): SnakeLoopsState | null => {
    let s = from.state;
    let last = from.lastPress;
    let at = 0;
    while (at < dirs.length) {
      let e: ArcadeInputEvent | null = null;
      const want = wanted(s, dirs, at);
      if (want >= 0 && s.tick + 1 >= last + skill.gap) { e = press(s.tick + 1, want); last = s.tick + 1; }
      const next = step(s, e);
      if (next.dead || (next.graceUsed ?? 0) > (s.graceUsed ?? 0)) return null;
      const moved = next.body[0] !== s.body[0];
      if (moved) {
        if (next.dir !== dirs[at] || blocked[next.body[0]!]) return null;
        at += 1;
      }
      s = next;
      if (game.isOver(s)) return s;
    }
    return s;
  };

  /* Breadth-first reach over (square, direction), with the tail moving off as it goes. */
  const dist = new Int32Array(CELLS * 4);
  const from = new Int32Array(CELLS * 4);
  const lift = new Int32Array(CELLS);
  const reach = (s: SnakeLoopsState, blocked: Uint8Array) => {
    dist.fill(-1);
    lift.fill(0);
    const len = s.body.length + s.lp.grow;
    for (let i = s.body.length - 1; i >= 0; i--) lift[s.body[i]!] = Math.max(lift[s.body[i]!]!, len - i);
    const quick = 2 * snakeLoopStepTicks(s) - 1 < skill.gap;
    const start = s.body[0]! * 4 + s.dir;
    dist[start] = 0;
    from[start] = -1;
    const queue = [start];
    for (let h = 0; h < queue.length; h++) {
      const node = queue[h]!;
      const dir = node & 3;
      const cell = node >> 2;
      const d = dist[node]!;
      const justTurned = from[node]! >= 0 && (from[node]! & 3) !== dir;
      for (const turn of [0, 1, 3]) {
        if (turn && quick && justTurned) continue;
        const nd = (dir + turn) & 3;
        const { cell: to } = snakeLoopAhead(s, nd, cell);
        if (blocked[to] || lift[to]! > d + 1) continue;
        const next = to * 4 + nd;
        if (dist[next]! >= 0) continue;
        dist[next] = d + 1;
        from[next] = node;
        queue.push(next);
      }
    }
    return queue.length;
  };
  const pathTo = (node: number): number[] => {
    const out: number[] = [];
    for (let n = node; from[n]! >= 0; n = from[n]!) out.push(n & 3);
    return out.reverse();
  };
  const bestNode = (cell: number): number => {
    let best = -1;
    for (let d = 0; d < 4; d++) { const n = cell * 4 + d; if (dist[n]! > 0 && (best < 0 || dist[n]! < dist[best]!)) best = n; }
    return best;
  };

  /** A few more squares on the end that stay clear, so a finished plan never runs straight into something. */
  const tailOff = (s: SnakeLoopsState, blocked: Uint8Array, last: number): number[] | null => {
    const go = (cell: number, dir: number, n: number, turned: boolean): number[] | null => {
      if (n === 5) return [];
      for (const turn of [0, 1, 3]) {
        if (turn && turned) continue;
        const nd = (dir + turn) & 3;
        const { cell: to } = snakeLoopAhead(s, nd, cell);
        if (blocked[to]) continue;
        const i = s.body.lastIndexOf(to);
        if (i >= 0 && s.body.length + s.lp.grow - i > n + 1) continue;
        const rest = go(to, nd, n + 1, turn !== 0);
        if (rest) return [nd, ...rest];
      }
      return null;
    };
    return go(s.body[0]!, last, 0, false);
  };

  const worth = (s: SnakeLoopsState, t: SnakeLoopsState): number => {
    // Past 35 stars a group still has to be cleared before the next gold star comes.
    const clearing = s.eaten >= LOOP_STARS_FULL && (s.goldsEaten ?? 0) < LOOP_GOLDS_FULL ? 3 : 0;
    const left = (x: SnakeLoopsState) => (x.lp.groups.length === s.lp.groups.length ? x.lp.group.length : 0);
    const v = (x: SnakeLoopsState) => 4 * Math.min(LOOP_STARS_FULL, x.eaten) + clearing * (s.lp.group.length - left(x)) + 5 * Math.min(LOOP_GOLDS_FULL, x.goldsEaten ?? 0) + 1.6 * Math.min(LOOP_ENCLOSE_POINTS, x.lp.enclosed);
    return v(t) - v(s);
  };

  const replan = (): Plan | null => {
    const s = live.state;
    const k = known(s);
    reach(s, k.blocked);
    const options: { cost: number; dirs: () => number[] }[] = [];
    const groupCells = [...k.group, ...(k.gold >= 0 ? [k.gold] : [])];
    if (roomFor !== s.lp.groups.length) {
      roomFor = s.lp.groups.length;
      room = Math.floor(rand() * (skill.roomy + 1));
      const all = [...s.lp.group, s.lp.gold].filter((c) => c >= 0);
      const span = (v: number[]) => Math.max(...v) - Math.min(...v) + 2;
      const around = 2 * (span(all.map((c) => Math.trunc(c / COLS))) + span(all.map((c) => c % COLS)) + room);
      if (all.length > 1 && around > bright) { oversized += 1; while (room > 0 && around - 2 * room + 2 * (room - 1) > bright) room -= 1; room = Math.max(0, room - 1); }
    }
    const loopTo = (cells: number[]) => {
      if (cells.length === 0) return;
      const rows = cells.map((c) => Math.trunc(c / COLS));
      const cols = cells.map((c) => c % COLS);
      const r0 = Math.min(...rows) - 1, r1 = Math.max(...rows) + 1, c0 = Math.min(...cols) - 1, c1 = Math.max(...cols) + 1;
      for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) for (let c = 0; c <= 3; c++) for (let d = 0; d <= 3; d++) {
        const extra = a + b + c + d;
        if (extra < room - 1 || extra > Math.max(3, room + 1)) continue;
        const top = r0 - a, bottom = r1 + b, left = c0 - c, right = c1 + d;
        if (top < 0 || bottom >= ROWS || left < 0 || right >= COLS) continue;
        const ring: number[] = [];
        for (let x = left; x < right; x++) ring.push(top * COLS + x);
        for (let y = top; y < bottom; y++) ring.push(y * COLS + right);
        for (let x = right; x > left; x--) ring.push(bottom * COLS + x);
        for (let y = bottom; y > top; y--) ring.push(y * COLS + left);
        const n = ring.length;
        if (n > bright || n > s.body.length + s.lp.grow + 6) continue;
        if (ring.some((x) => k.blocked[x])) continue;
        for (let i = 0; i < n; i++) for (const way of [1, -1]) {
          const cell = ring[i]!;
          const dirAt = (j: number) => {
            const x = ring[(i + way * j + 2 * n * 4) % n]!;
            const y = ring[(i + way * (j + 1) + 2 * n * 4) % n]!;
            const diff = y - x;
            return diff === 1 ? 1 : diff === -1 ? 3 : diff === COLS ? 2 : 0;
          };
          const node = bestNode(cell);
          if (node < 0) continue;
          let best = -1;
          for (let d = 0; d < 4; d++) {
            const nn = cell * 4 + d;
            if (dist[nn]! > 0 && (d + 2) % 4 !== dirAt(0) && (best < 0 || dist[nn]! < dist[best]!)) best = nn;
          }
          if (best < 0) continue;
          const at = best;
          // A loop needs its own length of tail by the time it closes, laid since the last edge or wormhole.
          options.push({ cost: dist[at]! + n, dirs: () => [...pathTo(at), ...Array.from({ length: n }, (_, j) => dirAt(j))] });
        }
      }
    };
    const goTo = (cell: number) => {
      for (let d = 0; d < 4; d++) {
        const node = cell * 4 + d;
        if (dist[node]! > 0) options.push({ cost: dist[node]!, dirs: () => pathTo(node) });
      }
    };
    if (strategy !== "tiny" && strategy !== "direct") {
      loopTo(groupCells);
      for (const one of k.singles) goTo(one);
      if (s.lp.enclosed >= LOOP_ENCLOSE_POINTS) for (const c of groupCells) goTo(c);
      if (groupCells.length < 3) for (const one of k.singles) loopTo([...groupCells, one]);
    } else if (strategy === "tiny") {
      for (const one of [...k.singles, ...groupCells]) { loopTo([one]); if (s.body.length < 10) goTo(one); }
    } else {
      for (const one of [...k.singles, ...groupCells]) goTo(one);
    }
    const pick = (list: typeof options, most: number): Plan | null => {
      list.sort((a, b) => a.cost - b.cost);
      let best: (Plan & { rate: number }) | null = null;
      let tried = 0;
      for (const o of list) {
        if (tried >= most) break;
        const dirs = o.dirs();
        if (dirs.length === 0) continue;
        tried += 1;
        const end = rehearse(live, dirs, k.blocked);
        if (!end) continue;
        const gain = worth(s, end);
        if (gain <= 0) continue;
        const more = end.lp.done ? [] : tailOff(end, k.blocked, end.dir);
        if (!more) continue;
        const ticks = end.tick - s.tick;
        const rate = (gain / (ticks + 20)) * (1 + (skill.wander / 100) * (2 * rand() - 1));
        if (!best || rate > best.rate) best = { dirs: [...dirs, ...more], goal: dirs.length, ticks, gain, rate };
      }
      return best;
    };
    const loops = options.filter((o) => o.cost > 0);
    // Try the nearest of each kind: the list is cheapest first, so loops and singles both get a look.
    const n = loops.length;
    const plan = n ? pick(loops, 60) : null;
    if (plan) return plan;
    // Nothing worth going for: keep to open space.
    const roam = tailOff(s, k.blocked, s.dir);
    return roam ? { dirs: roam, goal: Math.min(2, roam.length), ticks: 0, gain: 0 } : null;
  };

  /** "empty": the smallest loop this player can press, closed on nothing. "wrap": the shortest way round an edge. */
  const choreOf = (blocked: Uint8Array): Plan | null => {
    const s = live.state;
    const tries: number[][] = [];
    if (strategy === "empty") {
      const side = Math.ceil(skill.gap / snakeLoopStepTicks(s));
      for (const way of [1, 3]) tries.push([0, 1, 2, 3].flatMap((n) => Array<number>(side).fill((s.dir + way * n) & 3)));
    } else {
      reach(s, blocked);
      const ends: { d: number; node: number; dir: number }[] = [];
      for (let cell = 0; cell < CELLS; cell++) for (let dir = 0; dir < 4; dir++) {
        const d = dist[cell * 4 + dir]!;
        if (d >= 0 && snakeLoopAhead(s, dir, cell).jump === 1) ends.push({ d, node: cell * 4 + dir, dir });
      }
      ends.sort((x, y) => x.d - y.d);
      for (const e of ends.slice(0, 12)) tries.push([...pathTo(e.node), e.dir]);
    }
    for (const dirs of tries) {
      const end = rehearse(live, dirs, blocked);
      if (!end || (strategy === "empty" && end.lp.empties === s.lp.empties)) continue;
      const more = tailOff(end, blocked, end.dir);
      if (more) return { dirs: [...dirs, ...more], goal: dirs.length, ticks: 0, gain: 1 };
    }
    return null;
  };

  let plan: Plan | null = null;
  let at = 0;
  let late = -1;
  let sinceChore = 0;
  let stamp = "";
  while (!game.isOver(live.state) && live.state.tick < deadline) {
    const s = live.state;
    const moment = s.sinceMove === 0;
    if (moment) {
      forget(s);
      const k = known(s);
      const now = `${k.singles.join()}|${k.group.join()}|${k.gold}|${k.blocked.reduce((a, b) => a + b, 0)}`;
      const ringing = plan && plan.gain > 0 && at < plan.goal;
      const hit = plan?.dirs.slice(at).length ? pathHits(s, plan.dirs.slice(at), k.blocked) : true;
      // A new thing on screen is worth a new look, but a loop under way is finished first unless a rock is coming down on it.
      if (!plan || at >= plan.goal || hit || (now !== stamp && !ringing)) {
        const chore = (strategy === "empty" || strategy === "wrap") && sinceChore > CHORE_EVERY && s.lp.turns.length === 0 ? choreOf(k.blocked) : null;
        if (chore) {
          plan = chore;
          sinceChore = 0;
        } else plan = replan();
        at = 0;
      }
      stamp = now;
    }
    sinceChore += 1;
    let e: ArcadeInputEvent | null = null;
    if (plan) {
      const want = wanted(s, plan.dirs, at);
      if (want >= 0 && s.tick + 1 >= live.lastPress + skill.gap) {
        if (late < 0) late = rand() * 1000 < skill.slip ? snakeLoopStepTicks(s) : 0;
        if (late > 0) late -= 1;
        else { late = -1; e = press(s.tick + 1, want); live.lastPress = s.tick + 1; events.push(e); }
      }
    }
    const next = step(s, e);
    if (next.body[0] !== s.body[0]) {
      if (plan && next.dir === plan.dirs[at]) at += 1;
      else plan = null;
    }
    if ((next.graceUsed ?? 0) > (s.graceUsed ?? 0) || next.dead) {
      if (next.dead && next.rockHit) crashes.rock += 1;
      else if (next.dead) crashes.tail += 1;
      else if (pathHits(s, [s.lp.turns[0] ?? s.dir], (() => { const b = new Uint8Array(CELLS); for (const r of next.rocks ?? []) b[r] = 1; return b; })())) crashes.rock += 1;
      else crashes.tail += 1;
      plan = null;
    }
    if (next.lp.captures > s.lp.captures) { loopSizes.push(next.lp.mark!.cells.length); captureTicks.push(next.tick); }
    longest = Math.max(longest, next.body.length);
    live.state = next;
  }
  return { events, state: live.state, score: game.score(live.state), crashes, loopSizes, captureTicks, oversized, longest };
}

/** Whether going `dirs` from here meets a blocked square. */
function pathHits(s: SnakeLoopsState, dirs: readonly number[], blocked: Uint8Array): boolean {
  let cell = s.body[0]!;
  for (const d of dirs) {
    cell = snakeLoopAhead(s, d, cell).cell;
    if (blocked[cell]) return true;
  }
  return false;
}
