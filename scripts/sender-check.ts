/**
 * sender-check: Return to Sender on senderRev 1 (Action, 27 Dec 2026; docs/arcade-standard/sender.md).
 *
 *  1. The deal: six waves of the level's ships, neighbours apart, each ship with its own shots; the same for everyone.
 *  2. The rules: a missile inside the ring is caught, swings and leaves in a straight line the way it points; the middle blows the well
 *     up; the well snaps when its hold runs out; the shipped missile flies on until caught; a dome cracks, then falls; three down
 *     is the end; a ship's own missile returns it to sender, another's only wears it down, and armour stops it.
 *  3. The scoring: 130 + 50 + 20; the city pays only for clearing every wave; nothing without a touch of the screen.
 *  4. The levels climb in ships, armour, hold and a shorter aim line, not only in speed, and the help says the same.
 *  5. The deal's proof: 120 seeds a level, each at exactly 200 through the server's grade (a sample; all with --full, in parts).
 *  6. The server: a strong and a careless run replay unflagged at every level and store what the round reads.
 *
 *  7. The lazy plays (Codex's review, 27 Dec 2026): a missile still in the well is never "returned", the well cannot carry one into a
 *     ship, and dragging or nudging missiles at ships pays little.
 *
 *   bun scripts/sender-check.ts [--full] [--level=<one level's deal alone>]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SENDER_CORE, SENDER_COOL_LIFT, SENDER_DOME_HITS, SENDER_H, SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_LEVELS, SENDER_REACH, SENDER_RUN_TICKS, SENDER_SHIP_R, SENDER_W, SENDER_WELL_TOP, senderGameFor, senderPlan, senderStdParts, type SenderMissile, type SenderShipKind, type SenderState,
} from "../src/lib/arcade/sender";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeSenderRun, replaySenderRun, senderDealOf } from "../src/lib/duel/sender";
import { generateSender } from "../src/lib/duel/sender.server";
import { SENDER_DEALS } from "../src/lib/duel/senderDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";
import { senderBotEvents } from "./sender-bots";
import { SENDER_LAZY, SENDER_LAZY_MOST, senderLazyRun } from "./sender-lazy";
import { senderOracleRun, senderProve } from "./sender-oracle";

// Rooms deal senderRev 3 since 1 Jan 2027 (sender-blink-check); this check is senderRev 1's, on the older list and its own words.
setDealPin("senderPreVolley", true);
console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const ONE = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
const U = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal. */
for (const level of LEVELS) {
  const o = SENDER_LEVELS[level];
  for (const seed of SENDER_DEALS[level].slice(0, FULL ? 120 : 30)) {
    const plan = senderPlan(seed, level);
    const t = `waves: ${level} ${seed}`;
    ok(plan.waves.length === 6 && plan.waves.every((w, i) => [...w.map((q) => q.kind)].sort().join() === [...o.waves[i]!].sort().join()), `${t}: the level's own six waves`);
    ok(plan.ships === o.waves.reduce((n, w) => n + w.length, 0), `${t}: ${plan.ships} ships`);
    ok(plan.waves.every((w) => w.every((a, i) => w.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) > SENDER_SHIP_R[a.kind] + SENDER_SHIP_R[b.kind] - 6))), `${t}: no ship sits on another`);
    ok(plan.waves.every((w) => new Set(w.map((q) => q.colour)).size === w.length), `${t}: every ship of a wave has its own colour`);
    ok(JSON.stringify(plan) === JSON.stringify(senderPlan(seed, level)), `${t}: the same for every player`);
  }
}

/* 2. The rules. */
const hold = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: SENDER_INPUT_HOLD, a, b, c: 0, d: 0 });
const lift = (t: number): ArcadeInputEvent => ({ t, k: SENDER_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });
const game = senderGameFor("normal");
/** Normal's round with its first ship over the middle and one missile of our own placing. */
function stage(level: Level, m: Partial<SenderMissile>, kind: SenderShipKind = "gun"): SenderState {
  const g = senderGameFor(level);
  let s = g.init(SENDER_DEALS[level][0]!);
  while (!s.ships.length) s = g.step(s, null);
  const ship = { ...s.ships[0]!, kind, x: 195 * U, y: 160 * U, plan: { ...s.ships[0]!.plan, kind, x: 195, y: 160, first: 100_000 } };
  const missile = { id: 900, from: ship.id, colour: ship.plan.colour, heavy: false, x: 195 * U, y: 400 * U, angle: 16384, speed: 400, speed0: 400, caught: false, side: 0, ring: 0, bearing: 0, swept: 0, yours: false, ...m } as SenderMissile;
  return { ...s, ships: [ship], missiles: [missile] };
}
{
  // Falling past the well's left side: caught, round it goes, and off in a straight line.
  let s = stage("normal", { x: 140 * U, y: 380 * U });
  const g = game;
  s = g.step(s, hold(s.tick + 1, 200, 440));
  while (!s.missiles[0]!.caught && s.tick < 400) s = g.step(s, null);
  ok(s.missiles[0]!.caught && Math.hypot(s.missiles[0]!.x / U - 200, s.missiles[0]!.y / U - 440) <= SENDER_REACH + 2, "rules: a missile inside the ring is caught");
  const slow = s.missiles[0]!.speed;
  for (let i = 0; i < 70; i++) s = g.step(s, null);
  ok(s.missiles[0]!.speed > slow && s.missiles[0]!.yours, "rules: it swings faster and faster, and is yours once it has gone round");
  s = g.step(s, lift(s.tick + 1));
  const a = s.missiles[0]!;
  ok(!s.well && s.cool > 0 && s.cool <= SENDER_COOL_LIFT, "rules: a lift lets go, and the next well is ready almost at once");
  for (let i = 0; i < 10; i++) s = g.step(s, null);
  const b = s.missiles.find((q) => q.id === a.id);
  if (b) {
    const turn = Math.atan2(b.y - a.y, b.x - a.x) - (a.angle / 65536) * 2 * Math.PI;
    ok(b.angle === a.angle && Math.abs(Math.sin(turn)) < 0.03 && Math.cos(turn) > 0, "rules: it leaves in a straight line, the way it was pointing");
  }
  // Opened on top of it.
  let c = stage("normal", { x: 200 * U, y: 436 * U });
  c = g.step(c, hold(c.tick + 1, 200, 440));
  while (c.well && c.tick < 400) c = g.step(c, null);
  ok(c.moments.some((m) => m.k === "burst") && !c.missiles.length && c.cool > SENDER_COOL_LIFT, `rules: a well opened on a missile (within ${SENDER_CORE} px of its middle) blows up`);
  // Held to the end.
  let d = stage("normal", { x: 20 * U, y: 90 * U, angle: 0 });
  d = g.step(d, hold(d.tick + 1, 300, 300));
  const from = d.tick;
  while (d.well && d.tick < 800) d = g.step(d, null);
  ok(d.moments.some((m) => m.k === "snap") && Math.abs(d.tick - from - SENDER_LEVELS.normal.hold) <= 2, "rules: the well snaps when its hold runs out");
}
{
  // Straight up into the ship over it, its own and another's, at every level.
  const shot = (level: Level, kind: SenderShipKind, own: boolean) => {
    let s = stage(level, { x: 195 * U, y: 400 * U, angle: 49152, speed: 900, yours: true, ...(own ? {} : { from: 12345, colour: 4 }) }, kind);
    const g = senderGameFor(level);
    const id = s.ships[0]!.id;
    let hits = 0;
    while (s.ships.some((q) => q.id === id) && hits < 12) {
      const q = s.ships[0]!;
      s = { ...s, missiles: [{ ...s.missiles[0]!, id: 901 + hits, heavy: false, x: q.x, y: q.y + 90 * U, angle: 49152, speed: 900, speed0: 400, caught: false, yours: true, from: own ? id : 12345 } as SenderMissile] };
      while (s.missiles.length && s.missiles[0]!.y > 0 && s.missiles.some((m) => m.id === 901 + hits)) s = g.step(s, null);
      hits++;
    }
    return { hits: s.ships.some((q) => q.id === id) ? 0 : hits, returned: s.returned };
  };
  for (const level of LEVELS)
    for (const kind of ["gun", "twin", "heavy", "flag"] as const) {
      const o = SENDER_LEVELS[level];
      const mine = shot(level, kind, true);
      ok(mine.hits === o.own[kind] && mine.returned === 1, `rules: ${level}, a ${kind} takes ${o.own[kind]} of its own missiles and counts as returned (${mine.hits}, ${mine.returned})`);
      const other = shot(level, kind, false);
      ok(other.hits === o.other[kind] && other.returned === 0, `rules: ${level}, a ${kind} ${o.other[kind] ? `takes ${o.other[kind]} of another ship's` : "is armoured against another ship's"} (${other.hits})`);
    }
}
{
  // Nobody defends the city: domes crack, then fall, and the third one ends it.
  let s = game.init(SENDER_DEALS.normal[1]!);
  const cracks: number[] = [];
  while (!game.isOver(s)) {
    const before = s.domes.reduce((a, b) => a + b, 0);
    s = game.step(s, s.tick === 0 ? hold(1, 20, 100) : s.tick === 1 ? lift(2) : null);
    const lost = before - s.domes.reduce((a, b) => a + b, 0);
    if (lost) cracks.push(lost);
  }
  ok(s.ended === 2 && s.domes.every((d) => d === 0) && cracks.reduce((a, b) => a + b, 0) === 3 * SENDER_DOME_HITS && cracks.every((c) => c === 1), "rules: each dome cracks, then falls, and the third one down ends the run");
}

/* 3. The scoring. */
{
  const s = game.init(9);
  const n = s.plan.ships;
  const at = (over: Partial<SenderState>) => game.score({ ...s, acted: 1, ...over });
  ok(at({ ended: 1, sunk: n, returned: n }) === 200, "scoring: every ship by its own fire and the city whole make 200");
  ok(at({ ended: 1, sunk: n, returned: 0, domes: [1, 0, 0] }) < 140 && at({ ended: 1, sunk: n, returned: 0 }) === 150, "scoring: clearing it without returning one is 150 at best");
  ok(at({ ended: 2, sunk: n - 1, returned: n - 1, domes: [0, 0, 0] }) < 200 && Object.fromEntries(senderStdParts({ ...s, acted: 1, ended: 3, sunk: 5 })!.map((p) => [p.key, p.points])).city === 0, "scoring: the city pays only for clearing every wave");
  let idle = game.init(9);
  while (!game.isOver(idle)) idle = game.step(idle, null);
  ok(game.score(idle) === 0, "scoring: a phone nobody touches scores 0");
}

/* 4. The levels. */
{
  const L = LEVELS.map((l) => SENDER_LEVELS[l]);
  const ships = L.map((l) => l.waves.reduce((n, w) => n + w.length, 0));
  const armoured = L.map((l) => Object.values(l.other).filter((v) => v === 0).length);
  ok(L.every((l, i) => i === 0 || (ships[i]! >= ships[i - 1]! && armoured[i]! >= armoured[i - 1]! && l.hold < L[i - 1]!.hold && l.own.flag > L[i - 1]!.own.flag)), "levels: each asks as much or more of ships, armour, timing and the flagship");
  ok(L.map((l) => l.line).join() === "92,66,50,38" && armoured.join() === "0,0,3,4", "levels: the aim line shortens, the big ships are armoured, then every ship is");
  const how = JSON.stringify(PUZZLE_INSTRUCTIONS.sender);
  ok(how.includes(`${L[0]!.own.flag} of its own missiles on Easy, ${L[1]!.own.flag} on Normal, ${L[2]!.own.flag} on Hard and ${L[3]!.own.flag} on Expert`), "levels: the help says the flagship's own hits");
}

/* 5. The deal's proof, through the server's own grade. */
for (const level of LEVELS) {
  const list = SENDER_DEALS[level];
  ok(list.length === 120 && new Set(list).size === 120, `deal: ${level} has 120 different seeds`);
  if (ONE && ONE !== level) continue;
  for (const [i, seed] of list.entries()) {
    if (!FULL && i % 40 !== LEVELS.indexOf(level)) continue;
    const graded = gradeAnswer({ type: "sender", seed, senderRev: 1, ...(level === "normal" ? {} : { level }) } as never, senderOracleRun(seed, level).answer, 0);
    ok(graded.score === 200, `deal: ${level} seed ${seed} is proved at 200 (got ${graded.score})`);
  }
}
{
  const dealt = LEVELS.map((level) => generateSender(123456, level));
  ok(dealt.every((p, i) => SENDER_DEALS[LEVELS[i]!].includes(p.seed) && senderDealOf(p)?.seed === p.seed), "deal: a room is dealt from its level's proved list");
  ok(JSON.stringify(generateSender(77)) === JSON.stringify(generateSender(77)) && generateSender(77).level === undefined, "deal: the same room seed deals the same round, and Normal stores no level");
  ok(senderDealOf({ type: "sender", seed: 5, senderRev: 4 } as never) === null, "deal: a revision this app does not know is refused");
}

/* 6. The server. */
for (const level of LEVELS) {
  const seed = SENDER_DEALS[level][7]!;
  for (const skill of ["weak", "good"] as const) {
    const r = senderBotEvents(seed, level, skill, new Human("sender", seed, skill));
    const proved = senderProve(seed, level, r.events, r.state);
    ok(!proved.result.flagged && proved.result.score === senderGameFor(level).score(r.state), `server: a ${skill} ${level} run replays as it was played`);
  }
}
{
  const seed = SENDER_DEALS.normal[2]!;
  const graded = gradeAnswer({ type: "sender", seed, senderRev: 1 } as never, senderOracleRun(seed, "normal").answer, 0);
  const x = graded.extra as unknown as Record<string, unknown>;
  ok(x["cleared"] === true && x["sunk"] === x["ships"] && x["returned"] === x["ships"] && x["domes"] === 3 && Number(x["part_core"]) === 130, "server: what the box, the summary and the challenges read is stored");
  const forged = replaySenderRun(seed, encodeSenderRun({ seed: seed + 1, claimedScore: 200, events: [hold(1, 100, 300)], endTick: SENDER_RUN_TICKS, checkpoints: [] } as never));
  ok(forged.score < 200, "server: a claimed score is never believed");
  ok(SENDER_W === 390 && SENDER_H === 780, "server: the world is 390 by 780");
}

/* 7. The lazy plays. */
{
  // Its own missile, still swinging, put on the ship: it wears it down as another ship's would, and is never returned.
  for (const level of LEVELS) {
    let s = stage(level, { x: 140 * U, y: 380 * U });
    const g = senderGameFor(level);
    s = g.step(s, hold(s.tick + 1, 200, 440));
    for (let i = 0; i < 90 && !s.missiles[0]?.caught; i++) s = g.step(s, null);
    const m = s.missiles[0];
    if (!m?.caught) {
      ok(false, `lazy: ${level}, staging a held missile`);
      continue;
    }
    const id = s.ships[0]!.id;
    s = { ...s, missiles: [{ ...m, yours: true }], ships: [{ ...s.ships[0]!, x: m.x, y: m.y, plan: { ...s.ships[0]!.plan, x: Math.round(m.x / U), y: Math.round(m.y / U) } }] };
    s = g.step(s, null);
    const armoured = SENDER_LEVELS[level].other.gun === 0;
    ok(s.returned === 0 && s.ships.some((q) => q.id === id) === armoured, `lazy: ${level}, a held missile is never returned to sender (${s.returned})`);
  }
  // And the well cannot take one there.
  let lowest = 0;
  for (const level of LEVELS) for (const seed of SENDER_DEALS[level]) for (const q of senderPlan(seed, level).waves.flat()) lowest = Math.max(lowest, q.y + SENDER_SHIP_R[q.kind]);
  ok(SENDER_WELL_TOP - SENDER_REACH > lowest, `lazy: nothing swinging round the highest well reaches the lowest ship (${SENDER_WELL_TOP - SENDER_REACH} below ${lowest})`);
}
for (const level of LEVELS) {
  if (ONE && ONE !== level) continue;
  const list = SENDER_DEALS[level].filter((_, i) => FULL || i % 6 === LEVELS.indexOf(level));
  for (const play of SENDER_LAZY) {
    const got = list.map((seed) => senderGameFor(level).score(senderLazyRun(seed, level, play)));
    const mean = got.reduce((a, b) => a + b, 0) / got.length;
    const most = play === "drag" ? 40 : 100;
    ok(mean < most, `lazy: ${level}, ${play} pays under ${most} on average (${mean.toFixed(0)})`);
    ok(Math.max(...got) < SENDER_LAZY_MOST, `lazy: ${level}, ${play} never reaches ${SENDER_LAZY_MOST} on a dealt seed (best ${Math.max(...got)})`);
    if (process.argv.includes("--show")) console.log(`${level} ${play}: mean ${mean.toFixed(0)}, best ${Math.max(...got)}`);
  }
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL sender-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS sender-check: ${checks} checks${FULL ? ` (every dealt seed${ONE ? ` of ${ONE}` : ""})` : ""}`);
