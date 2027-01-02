/**
 * live-attack-kit-check (docs/live/attack/README.md): the attack rules every live game shares (src/lib/live/games/kit/attack.ts).
 *
 *  1. On their own: three seconds' warning, the answer (oldest first, what is over goes back), the streak, four at a time, two
 *     seconds between, eight waiting, never fatal by itself, and who is hit in a room of 2 to 16.
 *  2. In every registered game that uses them (live-attack-users.ts): whole matches, looked at on every tick.
 *
 *   bun scripts/live-attack-kit-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { ATTACK, attackComes, attackDue, attackLands, attackMiss, attackPlay, attackSeen, attackSums, attackTarget, checkAttack, NO_ATTACK, waitingIn, type AttackLane } from "../src/lib/live/games/kit/attack";
import { ATTACK_USERS } from "./live-attack-users";
import { checker, same } from "./live-field-prove";

const check = checker("live-attack-kit-check");
const R = ATTACK;
const BIG = 99;

/* 1. On their own. */

check(same(R, { warn: 180, grace: 120, most: 4, rest: 120, holds: 8, streak: 1 }), "the numbers Joe ordered: three seconds' warning, four at a time, two seconds between, eight waiting, a streak of one");
{
  const hit = attackComes(NO_ATTACK, 2, 1, 100);
  check(same(hit.waiting, [{ n: 2, at: 280, from: 1 }]) && hit.aimed === 2, "warning: what is sent is due three seconds later");
  let first = 0;
  for (let t = 100; !first; t++) if (attackDue(hit, t, true, BIG)) first = t;
  check(first === 280, `warning: nothing lands sooner (${first})`);
  let forced = 0;
  for (let t = 100; !forced; t++) if (attackDue(hit, t, false, BIG)) forced = t;
  check(forced === 400, `warning: once due it waits for a moment between moves, two seconds at most (${forced})`);
  check(same([attackSeen(hit, 100), attackSeen(hit, 190), attackSeen(hit, 281)], [{ n: 2, share: 1, seconds: 3, from: 1 }, { n: 2, share: 0.5, seconds: 2, from: 1 }, { n: 2, share: 0, seconds: 0, from: 1 }]), "warning: a screen is told how much, from whom and how long");
  check(attackSeen(NO_ATTACK, 5) === null, "warning: and nothing when nothing is coming");
}
{
  const queue = attackComes(attackComes(NO_ATTACK, 2, 1, 10), 3, 2, 20);
  const some = attackPlay(queue, 1);
  check(same(some.lane.waiting, [{ n: 1, at: 190, from: 1 }, { n: 3, at: 200, from: 2 }]) && some.send === 0 && some.lane.answered === 1 && some.lane.sent === 0, "answer: the oldest first, and nothing is sent while something is coming");
  const more = attackPlay(queue, 4);
  check(same(more.lane.waiting, [{ n: 1, at: 200, from: 2 }]) && more.send === 0, "answer: then the next, which keeps its own time");
  const over = attackPlay(attackComes(NO_ATTACK, 2, 1, 10), 4);
  check(over.lane.waiting.length === 0 && over.send === 2 && over.lane.sent === 2 && over.lane.answered === 2, "answer: what is over goes back at once");
  check(attackPlay(NO_ATTACK, 0).send === 0, "send: good play worth nothing sends nothing");
  for (const n of [1, 2, 4]) check(attackPlay(NO_ATTACK, n).send === n, `send: ${n} sends ${n} at once`);
}
{
  const one = attackPlay(NO_ATTACK, 2);
  const two = attackPlay(one.lane, 2);
  const three = attackPlay(two.lane, 0);
  check(same([one.send, two.send, three.send], [2, 3, 1]), "streak: the second in a row is worth one more, and so is each after it");
  check(attackPlay(attackMiss(two.lane), 2).send === 2, "streak: a move without one ends it");
  check(attackMiss(NO_ATTACK) === NO_ATTACK, "streak: and changes nothing else");
  const back = attackPlay(attackComes(one.lane, 1, 1, 5), 0);
  check(back.send === 0 && !back.lane.waiting.length, "streak: the extra one answers too");
}
{
  const full = attackComes(attackComes(NO_ATTACK, 5, 1, 0), 5, 2, 0);
  check(waitingIn(full) === 8 && same(full.waiting.map((h) => h.n), [5, 3]) && full.aimed === 10, "caps: eight wait at most, and what is over is lost");
  check(waitingIn(attackComes(full, 3, 1, 1)) === 8, "caps: a full queue takes no more");
  check(attackComes(NO_ATTACK, 0, 1, 3) === NO_ATTACK, "caps: nothing sent changes nothing");
  check(attackDue(full, 180, true, BIG) === 4, "caps: four land at once");
  const after = attackLands(full, 4, 180);
  check(same(after.waiting, [{ n: 1, at: 180, from: 1 }, { n: 3, at: 180, from: 2 }]) && after.landed === 4, "caps: the rest of it goes on waiting");
  let next = 181;
  while (!attackDue(after, next, true, BIG)) next++;
  check(next === 300, `caps: two seconds before any more (${next})`);
  check(attackSeen(after, 181)!.seconds === 2, "caps: and a screen counts those seconds too");
}
{
  const due = attackComes(NO_ATTACK, 4, 1, 0);
  check(same([3, 1, 0, -3].map((room) => attackDue(due, 999, true, room)), [3, 1, 0, 0]), "never fatal: only as much lands as the player has room for");
  const part = attackLands(due, 3, 999);
  check(waitingIn(part) === 1, "never fatal: what has no room goes on waiting");
  check(attackLands(due, 0, 999) === due, "never fatal: with no room nothing changes");
}
{
  let refused = false;
  try {
    checkAttack({ ...R, warn: 59 }, 30);
  } catch {
    refused = true;
  }
  check(refused && checkAttack(R, 30) === R, "a warning shorter than twice the settling delay is refused");
}
{
  const busy = attackPlay(attackComes(attackComes(NO_ATTACK, 3, 2, 7), 2, 1, 9), 1).lane;
  const keys: (keyof AttackLane)[] = ["rested", "streak", "sent", "answered", "landed", "aimed"];
  check(keys.every((k) => !same(attackSums(busy), attackSums({ ...busy, [k]: (busy[k] as number) + 1 }))), "checksum: every number is in it");
  check((["n", "at", "from"] as const).every((k) => !same(attackSums(busy), attackSums({ ...busy, waiting: busy.waiting.map((h, i) => (i ? { ...h, [k]: h[k] + 1 } : h)) }))), "checksum: and every hit on its way");
  check(attackSums(busy).every(Number.isInteger), "checksum: whole numbers");
}
for (let size = 2; size <= 16; size++) {
  // Everybody hits in turn, and some go out on the way.
  let seats = Array.from({ length: size }, () => ({ lane: NO_ATTACK, in: true }));
  let rng = size;
  let fair = true;
  let never = true;
  for (let i = 0; i < 400; i++) {
    const me = i % size;
    const roll = rngBelow(rng, 60);
    rng = roll.state;
    if (!roll.value && seats.filter((s) => s.in).length > 2) seats = seats.map((s, k) => (k === me ? { ...s, in: false } : s));
    if (!seats[me]!.in) continue;
    const to = attackTarget(seats, me);
    never &&= to !== null && to !== me && seats[to]!.in;
    seats = seats.map((s, k) => (k === to ? { ...s, lane: attackComes(s.lane, 1, me, i) } : s));
    const aimed = seats.filter((s) => s.in).map((s) => s.lane.aimed);
    fair &&= Math.max(...aimed) - Math.min(...aimed) <= 2;
  }
  check(never, `target, ${size} players: always another player who is still in`);
  check(fair, `target, ${size} players: the hits are shared out, never more than two apart`);
}
{
  const seat = (aimed: number, still = true) => ({ lane: { ...NO_ATTACK, aimed }, in: still });
  check(attackTarget([seat(0), seat(3), seat(1), seat(1)], 0) === 2, "target: whoever has had the least, and level goes to the next seat round");
  check(attackTarget([seat(0), seat(0), seat(0)], 1) === 2, "target: seat 1's next is seat 2");
  check(attackTarget([seat(0), seat(0, false)], 0) === null, "target: nobody left is nobody hit");
  check(attackTarget([seat(5), seat(9)], 0) === 1, "target: of two, always the other");
}

/* 2. In every game that uses them. */

const ROOT = join(import.meta.dir, "../src/lib/live/games");
const users = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "kit")
  .map((d) => d.name)
  .filter((d) => readdirSync(join(ROOT, d)).some((f) => /\.ts$/.test(f) && /\battackPlay\(/.test(readFileSync(join(ROOT, d, f), "utf8"))));
check(same([...users].sort(), [...new Set(ATTACK_USERS.map((u) => u.folder))].sort()), `every game that uses the attack is played here (${users.join(", ")})`);

for (const { folder, game, rules, lanes, out, player, seeds } of ATTACK_USERS) {
  const name = `${game.id}@${game.rev}`;
  check(fieldGameFor(game.id, game.rev) !== null, `${name}: it is registered`);
  check(same(rules, R), `${name}: it plays by the shared numbers`);
  check(checkAttack(rules, game.delayTicks) === rules, `${name}: its warning outlasts its settling delay`);
  const text = readdirSync(join(ROOT, folder)).filter((f) => /\.ts$/.test(f)).map((f) => readFileSync(join(ROOT, folder, f), "utf8")).join("\n");
  check(/attackSums\(/.test(text), `${name}: every number of its attack is in its checksum`);
  const ok = { warned: true, most: true, rest: true, holds: true, fatal: true, kept: true, sent: true };
  const sum = { sent: 0, answered: 0, landed: 0 };
  for (const seed of seeds) {
    const hands = Array.from({ length: game.seats }, (_, seat) => player(seat, seed));
    const last = Array.from({ length: game.seats }, () => -Infinity);
    let s = game.init(seed, FIELD_SETUP);
    while (!game.isOver(s)) {
      const t = s.tick + 1;
      const inputs: (ArcadeInputEvent | null)[] = hands.map((h) => h(s, t));
      const after = game.step(s, inputs);
      const was = lanes(s);
      const now = lanes(after);
      let sent = 0;
      let aimed = 0;
      now.forEach((lane, i) => {
        const old = was[i]!;
        sent += lane.sent - old.sent;
        aimed += lane.aimed - old.aimed;
        // A hit is in the queue as it was, or it is new and a whole warning away.
        ok.warned &&= lane.waiting.every((h) => old.waiting.some((w) => w.at === h.at && w.from === h.from && w.n >= h.n) || h.at === t + R.warn);
        const landed = lane.landed - old.landed;
        ok.holds &&= waitingIn(lane) <= R.holds;
        ok.kept &&= waitingIn(old) + lane.aimed - old.aimed >= waitingIn(lane) + landed;
        if (landed) {
          ok.warned &&= old.waiting[0]!.at <= t;
          ok.most &&= landed <= R.most;
          ok.rest &&= t - last[i]! >= R.rest;
          ok.fatal &&= !out(after, i);
          last[i] = t;
        }
      });
      // On the last tick what is sent may be thrown away; on every other it is aimed at somebody.
      ok.sent &&= sent === aimed || game.isOver(after);
      s = after;
    }
    for (const lane of lanes(s)) {
      sum.sent += lane.sent;
      sum.answered += lane.answered;
      sum.landed += lane.landed;
    }
  }
  check(ok.warned, `${name}: every hit is seen for three seconds before it lands`);
  check(ok.most, `${name}: never more than four at once`);
  check(ok.rest, `${name}: two seconds between landings`);
  check(ok.holds, `${name}: never more than eight waiting`);
  check(ok.fatal, `${name}: no run ends on the tick a hit lands`);
  check(ok.kept, `${name}: nothing lands or waits that was not sent`);
  check(ok.sent, `${name}: what is sent is what is aimed at somebody`);
  check(sum.sent > 0 && sum.answered > 0 && sum.landed > 0, `${name}: these matches had hits sent, answered and landed (${sum.sent}, ${sum.answered}, ${sum.landed})`);
  check.note(`${name}: ${seeds.length} matches, ${sum.sent} sent, ${sum.answered} answered, ${sum.landed} landed`);
}

check.report();
