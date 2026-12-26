/**
 * live-secret-check: finding 7 of the live server's audit (docs/live/audit-fixes-dec26.md). It reads what is actually sent to
 * each phone. Nobody is told of the other's input while it could still be answered in time, and in an opener both play at once
 * nobody learns anything of the other's before both have played: not by a frame, a start, a preview or how far they are known.
 *
 *   bun scripts/live-secret-check.ts
 */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { CURL_INPUT_THROW } from "../src/lib/arcade/curling";
import type { FieldServerMessage } from "../src/lib/live/field/protocol";
import { cueBallLiveGame } from "../src/lib/live/games/cueball/game";
import { CUE_BALL_INPUT_LAG } from "../src/lib/live/games/cueball/lag";
import { curlChampLiveGame } from "../src/lib/live/games/curlchamp/game";
import { puckRushLiveGame } from "../src/lib/live/games/puckrush/game";
import { PR_INPUT_STICK } from "../src/lib/arcade/puckrush";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { scrambleGame } from "./live-crowd-toy";
import { checker, same } from "./live-field-prove";
import { type Pair, pair, Room } from "./live-fix-kit";

const check = checker("live-secret-check");
/** The rival's inputs in what one message says, as [tick, settled tick]. */
function told(msg: FieldServerMessage, rival: number): [number, number][] {
  if (msg.m === "start") return msg.logs[rival]!.map((e) => [e[0], msg.thr]);
  if (msg.m !== "f") return [];
  return [...msg.ev, ...((msg as { on?: number[][] }).on ?? [])].filter((e) => e[0] === rival).map((e) => [e[1]!, msg.thr]);
}

/* Both at once on one table: never above the settled tick, whichever line is the quicker. */
for (const [name, game, kind] of [["Rally", rallyLiveGame, ARCADE_INPUT_DRAG], ["Puck Rush", puckRushLiveGame, PR_INPUT_STICK]] as const) {
  for (const quick of [0, 1]) {
    const p = await pair(game as typeof rallyLiveGame);
    for (let i = 0; i < 40; i++) {
      const tick = 30 + i * 3;
      p.say(quick, p.at(tick) + 10, [[tick, kind, 40_000 + i, 40_000, 0, 0]]);
      p.say(1 - quick, p.at(tick) + 45, [[tick, kind, 41_000 + i, 41_000, 0, 0]]);
      if (i === 20) await p.join(1 - quick, p.at(tick) + 46);
    }
    const early = p.mail.filter((m) => m.seat >= 0).flatMap((m) => told(m.msg, 1 - m.seat).filter(([t, thr]) => t > thr));
    check(early.length === 0, `${name}, seat ${quick + 1} on the quicker line: no phone heard of an input before it was settled (${early.length} times, ${JSON.stringify(early[0])})`);
    const ahead = p.mail.filter((m) => m.seat >= 0 && m.msg.m === "f").filter((m) => m.msg.m === "f" && m.msg.tk[1 - m.seat]! > m.msg.thr);
    check(ahead.length === 0, `${name}: nor how far beyond it the other had got (${ahead.length})`);
    const all = p.mail.filter((m) => m.seat === 1 - quick).flatMap((m) => told(m.msg, quick));
    check(new Set(all.map(([t]) => t)).size >= 30, `${name}: and it heard of them all in the end (${new Set(all.map(([t]) => t)).size})`);
  }
}

/* The openers. Seat 1 plays first; until seat 2 has, everything seat 2 hears must be what it would if seat 1 had done nothing. */
const openers = [
  { name: "Cue Ball's lag", game: cueBallLiveGame, play: (tick: number) => [tick, CUE_BALL_INPUT_LAG, 512, 0, 0, 0] },
  { name: "Curl Champ's opener", game: curlChampLiveGame, play: (tick: number) => [tick, CURL_INPUT_THROW, 0, 0, 900, 0] },
] as const;
for (const { name, game, play } of openers) {
  const run = async (first: number, plays: boolean): Promise<{ p: Pair; view: string }> => {
    const p = await pair(game as typeof rallyLiveGame);
    const second = 1 - first;
    const from = p.at(60);
    p.say(second, from - 20);
    for (let ms = from; ms < from + 3_000; ms += 250) {
      p.say(first, ms, plays && ms === from ? [play(59)] : []);
      if (plays && ms < from + 1_000) p.raw(first, ms + 5, { m: "show", d: [1, 2, 3] });
      if (ms === from + 1_500) await p.join(second, ms + 90);
      p.say(second, ms + 100);
    }
    // All that seat 2 was sent, but for what its own phone's clock and its own state say of time passing.
    const view = p.mail.filter((m) => m.seat === second && m.ms >= from).map(({ msg }) => (msg.m === "f" ? { m: "f", rival: told(msg, first) } : msg.m === "start" ? { m: "start", rival: msg.logs[first] } : msg));
    return { p, view: JSON.stringify(view.filter((v) => v.m !== "f" || (v as { rival: unknown[] }).rival.length)) };
  };
  for (const first of [0, 1]) {
    const [on, off] = [await run(first, true), await run(first, false)];
    check(on.view === off.view, `${name}, seat ${first + 1} first: the other hears nothing of it, on a new line either (${on.view.slice(0, 160)})`);
    // The settled tick and its checksum would give it away: they stand still at the tick before it.
    const frames = on.p.mail.filter((m) => m.seat === 1 - first && m.msg.m === "f" && m.ms > on.p.at(80)).map((m) => (m.msg as { thr: number }).thr);
    check(frames.every((thr) => thr < 60), `${name}: nor a checksum of the table after it (settled to ${Math.max(...frames)})`);
    // Then the other plays too, and hears it all once both stones or balls are done.
    const { p } = on;
    let ms = p.at(60) + 3_200;
    p.say(1 - first, ms, [play(Math.floor(((ms - p.at(0)) * 60) / 1000))]);
    for (; ms < p.at(0) + 40_000 && !told(p.mail.at(-1)!.msg, first).length; ms += 250) {
      p.say(first, ms + 20);
      p.say(1 - first, ms + 100);
    }
    const heard = p.mail.filter((m) => m.seat === 1 - first).flatMap((m) => told(m.msg, first));
    check(heard.length > 0, `${name}: once both have played it is told (at ${ms} ms)`);
  }
}

/* A room where players get in each other's way: a frame goes to everybody, so nothing in it may be unsettled. */
{
  const r = Room.of(scrambleGame, { level: "normal", deal: [] }, [1, 2, 3]);
  for (const seat of [0, 1, 2]) await r.join(seat, 0);
  for (let i = 0; i < 40; i++) {
    const tick = 30 + i * 6;
    for (const seat of [0, 1, 2]) r.say(seat, 3_000 + Math.ceil((tick * 1000) / 60) + 5 + seat * 30, [[tick, 1, 1_000 + i, 2_000, 0, 0]]);
    if (i === 20) await r.join(2, 3_000 + Math.ceil((tick * 1000) / 60) + 95);
  }
  const early = r.mail.flatMap(({ msg }) => (msg.m === "f" ? msg.ev.filter((e) => e[1] > msg.thr) : msg.m === "start" ? msg.ev.filter((e) => e[1] > msg.thr && e[0] !== msg.seat) : []));
  check(early.length === 0, `a room: nobody heard of a steer before it was settled (${early.length} times)`);
  const heard = r.mail.flatMap(({ msg }) => (msg.m === "f" ? msg.ev : []));
  check(heard.length > 90, `a room: and everybody heard of them all after (${heard.length})`);
  check(same([...new Set(heard.map((e) => e[0]))].sort(), [0, 1, 2]), "a room: of all three");
}
check.report();
