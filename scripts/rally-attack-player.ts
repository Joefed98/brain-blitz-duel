/**
 * Rally rallyRev 17's planner, held to the human limits: the proof that a dealt seed's 200 is in reach
 * (docs/arcade-standard/rally.md "rallyRev 17").
 *
 * It looks from one paddle contact to the next: it finds the next ball to reach the paddle, tries a spread of contact
 * points, plays each through the real sim and keeps the best few runs (a small beam). Its finger obeys a person's
 * limits: it stays still for REACT ticks (0.25 s) after a contact or a new gold ball, then takes at least MOVE ticks
 * (0.15 s) over a slide, in even steps, one slide a contact.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rallyCheckpoint, rallyGameFor, rallyPaddleWOf, RALLY_CHECKPOINT_INTERVAL, RALLY_PADDLE_LIFT, RALLY_V10_H, RALLY_V16_BALL_R, type RallyState } from "../src/lib/arcade/rally";
import { rallyAttackParts, RALLY_REV_ATTACK } from "../src/lib/arcade/rallyAttack";
import { encodeRallyRun, replayRallyRun } from "../src/lib/duel/rally";
import type { Level } from "../src/lib/levels/levels";

export const REACT = 15;
export const MOVE = 9;
/** The longest a slide is stretched to when there is time (a calmer finger, and no accidental spin). */
const EASY_MOVE = 18;
const LINE = (RALLY_V10_H - RALLY_PADDLE_LIFT - RALLY_V16_BALL_R) * 256;
const NEVER = 1e9;

type Game = ReturnType<typeof rallyGameFor>;
interface Node {
  s: RallyState;
  /** Ticks from which the finger may start its next slide. */
  free: number;
  value: number;
  /** What each ball's flight still up the court will bring (points, by gold ball). */
  hope: Record<number, number>;
  events: { e: ArcadeInputEvent[]; up: Node["events"] | null };
}
export const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
export const sum = (s: RallyState) => rallyAttackParts(s)!.reduce((n, p) => n + p.points, 0);

/** The next ball to reach the paddle's line if nothing moves: when, where and which (-1 blue). */
export function nextArrival(game: Game, from: RallyState): { tick: number; x: number; id: number } | null {
  // The paddle's touch changes the ball, so look at each ball the tick it crosses the line.
  let s = from;
  while (!game.isOver(s)) {
    const n = game.step(s, null);
    const was = [{ id: -1, x: s.x, y: s.y, vy: s.vy }, ...s.golds.map((g) => ({ id: g.id!, x: g.x, y: g.y, vy: g.vy }))];
    for (const b of was) if (b.vy > 0 && b.y < LINE && b.y + b.vy >= LINE) return { tick: n.tick, x: b.x, id: b.id };
    s = n;
  }
  return null;
}

/** What a gold ball's flight up the court will bring, looked at on its own: the score it ends on. */
export function flightScore(game: Game, s: RallyState, id: number): number {
  let t: RallyState = { ...s, relaunch: NEVER, golds: s.golds.filter((g) => g.id === id) };
  for (let i = 0; i < 400 && t.golds[0]?.ret === 1 && !game.isOver(t); i++) t = game.step(t, null);
  // A lit chance is worth part of the finish it opens.
  return sum(t) + (t.golds[0]?.lit ? (s.atk!.rev ? 16 : 9) : 0);
}

/** How badly the balls' next arrivals crowd each other: two a finger cannot get between cost the run. */
export function crowded(game: Game, s: RallyState): number {
  const at: { t: number; x: number }[] = [];
  const see = (id: number) => {
    let t: RallyState = { ...s, golds: id < 0 ? [] : s.golds.filter((g) => g.id === id), relaunch: id < 0 ? s.relaunch ?? 0 : NEVER, atk: { ...s.atk!, due: [0, 0] } };
    for (let i = 0; i < 420 && !game.isOver(t); i++) {
      const b = id < 0 ? t : t.golds[0];
      if (!b) return;
      if (b.vy > 0 && b.y + b.vy >= LINE) return void at.push({ t: t.tick, x: b.x / 256 });
      t = game.step(t, null);
    }
  };
  see(-1);
  for (const g of s.golds) see(g.id!);
  at.sort((a, b) => a.t - b.t);
  let bad = 0, was = s.tick, x = s.paddleX;
  const w = rallyPaddleWOf(s) + 2 * RALLY_V16_BALL_R;
  for (const a of at) {
    const far = Math.abs(a.x - x) > w * 0.7;
    if (far && a.t - was < REACT + MOVE + 3) bad += 40;
    else if (a.t - was < REACT + MOVE + 3) bad += 12;
    was = a.t;
    x = a.x;
  }
  return bad;
}

export interface AttackRun { score: number; state: RallyState; events: ArcadeInputEvent[]; raw: string }

/** `rev`: rallyRev 18 (the difficulty pass, 2 Jan 2027) is played the same way on its own levels. */
export function playAttack(seed: number, level: Level, beam = 8, rev = RALLY_REV_ATTACK): AttackRun {
  const game = rallyGameFor(rev, level);
  let nodes: Node[] = [{ s: game.init(seed), free: REACT, value: 0, hope: {}, events: { e: [], up: null } }];
  let best: Node = nodes[0]!;
  while (nodes.length) {
    const out: Node[] = [];
    for (const node of nodes) {
      const at = nextArrival(game, node.s);
      if (!at) continue;
      const half = rallyPaddleWOf(node.s) / 2;
      const kids: Node[] = [];
      const seen = new Set<number>();
      for (let k = -8; k <= 8; k++) {
        const x = Math.round(at.x / 256 - (k / 8) * (half + 4));
        const start = Math.max(node.free, node.s.tick + 1);
        const room = at.tick - 2 - start;
        const to = Math.max(0, Math.min(420, x));
        if (seen.has(to)) continue;
        seen.add(to);
        const steps = Math.max(MOVE, Math.min(EASY_MOVE, room - 10));
        const still = Math.abs(to - node.s.aimX) < 1;
        if (!still && room < MOVE) continue;
        const events: ArcadeInputEvent[] = [];
        if (!still) for (let i = 1; i <= steps; i++) events.push(drag(start + i - 1, Math.round(node.s.aimX + ((to - node.s.aimX) * i) / steps)));
        const by = new Map(events.map((e) => [e.t, e]));
        let s = node.s;
        const hits = s.hits + s.goldHits;
        while (!game.isOver(s) && s.tick < at.tick + 12 && s.hits + s.goldHits === hits) s = game.step(s, by.get(s.tick + 1) ?? null);
        const kid: Node = { s, free: s.tick + REACT, value: 0, hope: { ...node.hope }, events: { e: events, up: node.events } };
        if (sum(s) > sum(best.s) || (sum(s) === sum(best.s) && s.tick < best.s.tick)) best = kid;
        if (game.isOver(s) || (s.lives ?? 0) < (node.s.lives ?? 0)) continue;
        if (s.hits + s.goldHits === hits) continue; // a ball let go: never worth it here
        if (at.id >= 0) kid.hope[at.id] = flightScore(game, s, at.id) - sum(s);
        for (const g of s.golds) if (g.id !== at.id && !g.ret && !g.lit) kid.hope[g.id!] = 0;
        kid.value = Math.min(200, sum(s) + Object.values(kid.hope).reduce((a, b) => a + b, 0)) - s.tick / 100 - crowded(game, s);
        kids.push(kid);
      }
      kids.sort((a, b) => b.value - a.value);
      out.push(...kids.slice(0, 5));
    }
    if (sum(best.s) >= 200) break;
    out.sort((a, b) => b.value - a.value);
    nodes = out.slice(0, beam);
  }
  const events: ArcadeInputEvent[] = [];
  for (let e: Node["events"] | null = best.events; e; e = e.up) events.unshift(...e.e);
  return finishRun(seed, level, events, rev);
}

/** The log played through the phone's sim, with its checkpoints. */
export function finishRun(seed: number, level: Level, events: ArcadeInputEvent[], rev = RALLY_REV_ATTACK): AttackRun {
  const game = rallyGameFor(rev, level);
  const by = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (s.tick % RALLY_CHECKPOINT_INTERVAL === 0) checkpoints.push(rallyCheckpoint(s));
  }
  const kept = events.filter((e) => e.t <= s.tick);
  return { score: game.score(s), state: s, events: kept, raw: encodeRallyRun({ seed, claimedScore: game.score(s), events: kept, endTick: s.tick, checkpoints }) };
}

export const serverAttack = (seed: number, level: Level, raw: string, rev = RALLY_REV_ATTACK) => replayRallyRun(seed, raw, rev, level);

if (import.meta.main) {
  const { roomSeed } = await import("./arcade-skill-bands/games");
  const levels = (process.argv[2] ?? "easy,normal,hard,expert").split(",") as Level[];
  for (const level of levels) for (let n = 0; n < Number(process.argv[3] ?? 4); n++) {
    const t = performance.now();
    const r = playAttack(roomSeed(n), level, Number(process.argv[4] ?? 8));
    const a = r.state.atk!;
    console.log(level, n, r.score, `${(r.state.tick / 60).toFixed(1)}s`, `blue ${r.state.hits} gold ${r.state.goldHits} set ${a.setups} dif ${a.difficults} std ${a.standards} miss ${a.missed} speed ${r.state.speed} lives ${r.state.lives}`, `${(performance.now() - t).toFixed(0)}ms`);
  }
}
