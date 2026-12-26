/**
 * live-silence-check: finding 4 of the live server's audit (docs/live/audit-fixes-dec26.md). A player's ten seconds of silence
 * are their own, counted from when they were last heard, and run out at that moment whoever speaks next and however late the
 * alarm comes. Nothing is played after it, a socket that says nothing isn't a player, and the rival is judged by their own time.
 *
 *   bun scripts/live-silence-check.ts
 */
import { FIELD_AWAY_MS } from "../src/lib/live/field/protocol";
import { puckRushLiveGame } from "../src/lib/live/games/puckrush/game";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { checker, same } from "./live-field-prove";
import { pair, Pair, Room } from "./live-fix-kit";
import { scrambleGame } from "./live-crowd-toy";
import { MemoryRow } from "./live-field-sim";

const check = checker("live-silence-check");
const result = (store: MemoryRow) => store.load()!.done?.result;

for (const [name, game] of [["Rally", rallyLiveGame], ["Puck Rush", puckRushLiveGame]] as const) {
  // The audit's own case: both join, nobody ever answers the start, and the alarm comes at ten seconds, or a good while later.
  const ends = [];
  for (const late of [0, 40, 3_000, 60_000]) {
    const p = await pair(game as typeof rallyLiveGame);
    p.wake(FIELD_AWAY_MS + late);
    ends.push(JSON.stringify(result(p.store)));
    check(same(result(p.store)?.left, [0, 1]), `${name}, nobody answers: both have gone, with the alarm ${late} ms late`);
  }
  check(new Set(ends).size === 1, `${name}, nobody answers: however late the alarm, the match ended the same (${[...new Set(ends)].join(" ")})`);

  // One goes silent at 5 s. The other plays on, and is judged on their own silence.
  for (const quiet of [0, 1_000, 2_900]) {
    const p = await pair(game as typeof rallyLiveGame);
    p.chat(3_000, 5_000);
    p.chat(5_500, 11_500, [1]);
    p.say(1, 15_000 - quiet - 1);
    p.wake(15_000);
    check(same(result(p.store)?.left, [0]) && result(p.store)?.winner === 1, `${name}, one silent from 5 s, the other quiet for ${quiet} ms: the other wins`);
  }
  // Quiet for longer than that, but not for ten seconds: not gone, and not yet known to be there.
  for (const [back, left] of [[17_000, [0]], [20_900, [0]], [null, [0, 1]]] as const) {
    const p = await pair(game as typeof rallyLiveGame);
    p.chat(3_000, 5_000);
    p.chat(5_500, 11_000, [1]);
    p.wake(15_000);
    if (back === null) p.wake(21_000 + 500);
    else p.say(1, back);
    check(same(result(p.store)?.left, left), `${name}, the other quiet since 11 s and ${back === null ? "never heard again" : `heard at ${back / 1000} s`}: ${left.length === 1 ? "they win" : "both had gone"} (${JSON.stringify(result(p.store)?.left)})`);
    check(result(p.store)!.endTick <= Math.ceil(((15_000 - 3_000) * 60) / 1000), `${name}: and nothing was played after the first one's time ran out (tick ${result(p.store)!.endTick})`);
  }

  // Coming back a moment after the ten seconds, before the alarm has been: too late, just as if the alarm had.
  const orders = [];
  for (const first of ["the alarm", "the return", "the return, on a new line"]) {
    const p = await pair(game as typeof rallyLiveGame);
    p.chat(3_000, 5_000);
    p.chat(5_500, 15_000, [1], 250);
    if (first === "the alarm") p.wake(15_001);
    else if (first === "the return") p.say(0, 15_100);
    else await p.join(0, 15_100);
    p.wake(15_200);
    orders.push(JSON.stringify(p.store.load()!.done ?? null));
  }
  check(new Set(orders).size === 1 && orders[0] !== "null", `${name}: a return just after the ten seconds ends the same whichever comes first, it or the alarm`);
  const intime = await pair(game as typeof rallyLiveGame);
  intime.chat(3_000, 5_000);
  intime.chat(5_500, 14_800, [1], 250);
  intime.say(0, 14_990);
  intime.wake(15_000);
  check(!intime.host.done, `${name}: a return just inside them plays on`);
}

// Waiting for the start: an open socket that has said nothing for a while isn't somebody to begin with.
{
  const p = Pair.of(rallyLiveGame);
  await p.join(0, 0);
  await p.join(1, 9_000);
  check(!p.mail.some((m) => m.msg.m === "start"), "waiting: the match doesn't begin with a player last heard nine seconds ago");
  p.raw(0, 9_500, { m: "again" });
  check(p.mail.some((m) => m.msg.m === "start"), "waiting: it begins once they are heard");
}

// A room: a seat that has gone silent leaves on the tick its time ran out, whenever the server looks.
{
  const exits = [];
  const ends = [];
  for (const late of [0, 700, 4_000]) {
    const r = Room.of(scrambleGame, { level: "normal", deal: [] }, [1, 2, 3]);
    for (const seat of [0, 1, 2]) await r.join(seat, 0);
    r.chat(3_000, 5_000, [0, 1, 2]);
    r.chat(5_500, 14_900, [0, 1], 200);
    r.say(0, 15_000 + late);
    exits.push(r.host.finished()?.moves ?? (r.host as unknown as { row: { moves: number[][] } }).row.moves.find(([, seat, here]) => seat === 2 && here === 0)?.[0]);
    const all = Room.of(scrambleGame, { level: "normal", deal: [] }, [1, 2, 3]);
    for (const seat of [0, 1, 2]) await all.join(seat, 0);
    all.chat(3_000, 5_000, [0, 1, 2]);
    all.wake(15_000 + late);
    ends.push(all.store.load()!.done?.record ?? "none");
  }
  check(new Set(exits.map(String)).size === 1, `a room: a silent seat leaves on one tick, however late the server looks (${exits.join(", ")})`);
  check(new Set(ends).size === 1, "a room, everybody gone: it ended the same however late the alarm");
}
check.report();
