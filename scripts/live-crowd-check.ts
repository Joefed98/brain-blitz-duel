/**
 * live-crowd-check (docs/live/server-plan.md section 12): a match object for a whole room. 3 to 16 seats on one field, through
 * the real server (CrowdHost) and phone (CrowdPhone) code on a simulated network. Two games: Hundred Metres, where nobody
 * can touch anybody, and a toy where everybody fights over the same coins (live-crowd-toy.ts).
 *
 *  1. Rooms of 3, 8 and 16 with a TV, on good and bad lines: every phone, the TV, the stored record and its replay agree.
 *  2. Coming late, coming new, coming too late, dropping for a moment, for long and for good, a TV that drops, restarts.
 *  3. Too few players, tampered times and values, floods, and tickets that are forged, old or for something else.
 *
 *   bun scripts/live-crowd-check.ts
 */
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { replayCrowdRecord, type AnyCrowdGame, type CrowdGame, type CrowdSetup } from "../src/lib/live/crowd/game";
import { CrowdHost } from "../src/lib/live/crowd/host";
import { CROWD_AWAY_MS, CROWD_COUNTDOWN_MS, CROWD_GATHER_MS, CROWD_WAIT_MS, verifyCrowdTicket } from "../src/lib/live/crowd/protocol";
import { sprintDeal, sprintLiveGame } from "../src/lib/live/games/sprint/race";
import { crowdTicket, MemoryCrowd, playCrowd, proveCrowd, type CrowdBot, type CrowdSimResult, type SimCrowd } from "./live-crowd-sim";
import { ScrambleBot, scrambleGame } from "./live-crowd-toy";
import { checker, same } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET, type Link } from "./live-field-sim";
import { sprintField } from "./live-sprint-bot";

const check = checker("live-crowd-check");
const line = (ms: number, jitter = 6): Link => ({ ms, jitter, stallEvery: 150, stallMs: 300 });
const race = (seed: number): CrowdSetup => ({ level: "normal", deal: sprintDeal(generateSprintLive(seed)) });

interface Kit<S extends { tick: number }> { game: CrowdGame<S>; bots: (n: number, seed: number) => CrowdBot<S>[]; setup: (seed: number) => CrowdSetup }
const SPRINT: Kit<never> = { game: sprintLiveGame, bots: sprintField, setup: race } as never;
const SCRAMBLE: Kit<never> = { game: scrambleGame, bots: (n: number, seed: number) => Array.from({ length: n }, (_, i) => new ScrambleBot(seed * 50 + i)), setup: () => ({ level: "normal", deal: [] }) } as never;

type Sim = SimCrowd<{ tick: number }>;
async function play(kit: Kit<never>, name: string, n: number, seed: number, more: { [K in keyof Sim]?: Sim[K] | undefined } = {}, told?: number[]): Promise<CrowdSimResult<{ tick: number }>> {
  const m = { game: kit.game, setup: kit.setup(seed), seed, bots: kit.bots(n, seed), links: Array.from({ length: n }, (_, i) => line(12 + ((i * 11) % 60))), tvAt: 1_000, ...more } as unknown as Sim;
  const r = await playCrowd(m);
  if (r.row.done?.record !== null) proveCrowd(check, `${m.game.id}, ${name}`, m, r, told);
  return r;
}
/** The comings and goings of a seat after the start: "1" in, "0" out. */
const moves = (r: CrowdSimResult<{ tick: number }>, seat: number): string => r.row.moves.filter(([, s]) => s === seat).map(([, , here]) => here).join("");

/* 1. Rooms of every size, good lines and bad */
for (const [kit, name] of [[SPRINT, "Hundred Metres"], [SCRAMBLE, "coins"]] as const) {
  for (const n of [3, 8, 16]) {
    const r = await play(kit, `${n} players`, n, 40 + n);
    check(same(r.row.done?.result?.seats, Array.from({ length: n }, (_, i) => i)), `${name}, ${n} players: all of them were in it`);
    check(r.undone.length === n + 1 && r.tvGap < 600, `${name}, ${n} players: the TV was never left ${r.tvGap} ms without news`);
    if (n === 8) {
      const again = await play(kit, "8 players again", 8, 48);
      check(again.row.done?.record === r.row.done?.record, `${name}: the same players on the same lines store the same record`);
    }
  }
  const bad = await play(kit, "bad lines", 5, 60, { links: [line(5), line(75, 20), line(120, 40), { ms: 40, jitter: 30, stallEvery: 40, stallMs: 900 }, line(200, 60)] });
  check(bad.row.done?.result?.seats.length === 5, `${name}, bad lines: nobody was left out`);
}

/* 2. Coming and going. Tick 0 is about 3 s after the last arrival; the race runs from 6 s to about 17 s, the coins to 43 s */
{
  const late = await play(SPRINT, "one phone 7 s late", 4, 71, { arrive: [0, 30, 60, 7_000] });
  check(late.row.moves.find(([, s]) => s === 0)?.[0] === 1 && late.row.moves.find(([, s]) => s === 3)![0] === 1, "a phone that comes during the count is in from the gun");
  check(late.row.clock!.at - 1_800_000_000_000 - CROWD_COUNTDOWN_MS - CROWD_GATHER_MS < 200, "the room waited six seconds for it and no longer");
  const later = await play(SPRINT, "one phone 13 s late", 4, 72, { arrive: [0, 30, 60, 13_000] });
  check(later.row.moves.find(([, s]) => s === 3)![0] > 200 && later.row.done!.result!.seats.length === 4, "a phone that comes a second after GO still takes its lane");
  const fresh = await play(SCRAMBLE, "somebody new mid-match", 4, 73, { arrive: [0, 30, 60, 15_000], newcomers: [3] });
  check(fresh.row.clock!.at - 1_800_000_000_000 < CROWD_COUNTDOWN_MS + 400, "nobody waits for a player who isn't in the room yet");
  check(moves(fresh, 3) === "1" && fresh.row.done!.result!.points[3]! > 0, "a new player comes in partway and plays");
  const missed = await play(SCRAMBLE, "somebody new too late", 4, 74, { arrive: [0, 30, 60, 30_000], newcomers: [3] });
  check(moves(missed, 3) === "" && !missed.phones[3]!.playing && missed.phones[3]!.seat === 3, "after the cut-off a new player watches");
}
for (const kit of [SPRINT, SCRAMBLE]) {
  const { id } = kit.game as { id: string };
  const short = await play(kit, "short drops", 6, 81, { events: [{ at: 7_000, seat: 1, forMs: 2_500 }, { at: 8_000, seat: 4, forMs: 900 }, { at: 9_000, tv: true, forMs: 2_000 }] });
  check(moves(short, 1) === "1" && moves(short, 4) === "1", `${id}: a short drop never takes anybody out of the field`);
  check(short.counts.joins === 6 + 1 + 3, `${id}: all three came back (${short.counts.joins} connections)`);
  const restart = await play(kit, "a restart", 6, 82, { events: [{ at: 8_000, forMs: 1_200 }] });
  check(restart.row.done!.result!.seats.length === 6 && [0, 1, 2, 3, 4, 5].every((s) => moves(restart, s) === "1"), `${id}, a restart: everybody is still in`);
  const lost = await play(kit, "a restart that one doesn't come back from", 6, 83, { events: [{ at: 7_000, seat: 2, forMs: 500_000 }, { at: 8_000, forMs: 700 }] }, [0, 1, 3, 4, 5]);
  check(moves(lost, 2).startsWith("1"), `${id}: the others go on without somebody a restart lost`);
}
{
  const long = await play(SCRAMBLE, "fifteen seconds away", 5, 84, { events: [{ at: 10_000, seat: 2, forMs: 15_000 }, { at: 30_000, forMs: 800 }] });
  check(moves(long, 2) === "101", `away for fifteen seconds: out of the field, and back in it (${moves(long, 2)})`);
  const [, out, back] = long.row.moves.filter(([, s]) => s === 2).map(([t]) => t);
  check(Math.abs(out! - (10_000 - 3_150 + CROWD_AWAY_MS) * 0.06) < 40 && back! - out! > 200, `the seat left after ten seconds' silence (tick ${out})`);
  const gone = await play(SPRINT, "one gone for good", 4, 85, { events: [{ at: 7_000, seat: 3, forMs: 500_000 }] }, [0, 1, 2]);
  check(gone.row.done!.result!.places[3] === 4 && gone.counts.ms < 26_000, `one gone for good: the race ends once they are out, not at its longest (${gone.counts.ms} ms)`);
  const all = await play(SCRAMBLE, "everybody gone", 4, 86, { events: [0, 1, 2, 3].map((seat) => ({ at: 12_000 + seat * 50, seat, forMs: 500_000 })), tvAt: undefined }, []);
  check(all.row.done!.result!.endTick < 24 * 60 && all.counts.alarms > 0, `everybody gone: the alarm ends it as it stood (tick ${all.row.done!.result!.endTick})`);
}

/* 3. Too few, and tampering */
{
  const two = await play(SPRINT, "two of five came", 5, 91, { arrive: [0, 50, Infinity, Infinity, Infinity] }, [0, 1]);
  check(two.row.clock!.at - 1_800_000_000_000 < CROWD_GATHER_MS + CROWD_COUNTDOWN_MS + 200 && same(two.row.done!.result!.seats, [0, 1]), "two of five came: they start after six seconds, and only they are placed");
  const one = await play(SPRINT, "one of three came", 3, 92, { arrive: [0, Infinity, Infinity] }, [0]);
  check(one.row.done?.record === null && one.phones[0]!.done?.record === null && one.tv!.done?.record === null, "one of three came: no match, and they and the TV are told");
  check(one.counts.ms >= CROWD_WAIT_MS && one.counts.ms < CROWD_WAIT_MS + 1_500, `one of three came: after fifteen seconds (${one.counts.ms} ms)`);
  const tvFirst = await play(SPRINT, "the TV first", 3, 93, { tvAt: 0, arrive: [4_000, 4_100, 4_200] });
  check(tvFirst.row.done?.record !== null, "a TV that comes first waits for the players");
  for (const [name, change] of [
    ["backdated a second", (e: number[]) => [Math.max(0, e[0]! - 60), ...e.slice(1)]],
    ["dated a second ahead", (e: number[]) => [e[0]! + 60, ...e.slice(1)]],
    ["wild numbers", (e: number[]) => [e[0]!, e[1]!, 999_999, -999_999, 999_999, 7]],
    ["an unknown kind", (e: number[]) => [e[0]!, 99, ...e.slice(2)]],
  ] as const)
    for (const kit of [SPRINT, SCRAMBLE]) await play(kit, name, 3, 94, { tamper: (seat, msg) => (seat === 1 && msg.m === "in" ? { ...msg, ev: msg.ev.map((e) => change(e) as never) } : msg) });
}
{
  const now = 1_800_000_000_000;
  const setup = race(5);
  const host = () => new CrowdHost({ secret: SIM_SECRET, store: new MemoryCrowd(), games: () => sprintLiveGame as unknown as AnyCrowdGame, now });
  const name = `${SIM_ROOM}:0:1`;
  const ticket = (over = {}, secret?: string) => crowdTicket(sprintLiveGame, 5, setup, { slots: [1, 2, 3], ...over }, secret);
  const why = async (h: CrowdHost, token: string, at = name): Promise<string> => {
    const a = await h.admit(token, at, now);
    return a.ok ? `seat ${a.seat}` : a.why;
  };
  const h = host();
  const good = await ticket();
  check((await why(h, good)) === "seat 0" && (await why(h, await ticket({ slot: 16 }))) === "seat 15", "each player's ticket opens their own seat, to the sixteenth");
  check((await why(h, await ticket({ slot: 0, role: "tv" }))) === "seat -1", "a TV's ticket opens no seat");
  check((await why(h, await ticket({ slot: 0, role: "tv", dark: true }))) === "the last round isn't shown", "a TV is refused in a dark last round");
  check((await why(h, await ticket({ slot: 2, dark: true }))) === "seat 1", "and the players aren't");
  check((await why(h, await ticket({ slot: 9, slots: [1, 2, 3, 9] }))) === "seat 8", "a player who joined the room since is let in");
  for (const [what, token] of [["another seed", await ticket({ seed: 6 })], ["other hurdles", await ticket({ deal: [3000, 1] })], ["another start", await ticket({ t0: 5 })]] as const) check((await why(h, token)) === "another match", `a ticket with ${what} is refused`);
  check((await why(h, await ticket({ round: 2 }))) === "another match" && (await why(host(), good, `${SIM_ROOM}:0:2`)) === "another match", "a ticket opens its own round only");
  check((await why(h, await ticket({ exp: now }))) === "ticket expired", "an old ticket is refused");
  const [body, sig] = good.split(".") as [string, string];
  const forged = await ticket({}, "another-secret-another-secret-another");
  for (const bad of [forged, `${body}.${sig.slice(0, -2)}AA`, `${btoa("{}")}.${sig}`, body, "", "a.b.c", `${good}.x`]) check(!(await verifyCrowdTicket(bad, SIM_SECRET, now)).ok, `a forged or broken ticket is refused (${bad.slice(-12)})`);
  check(!(await verifyCrowdTicket(good, "short", now)).ok, "no ticket is good without a proper secret");
  h.join(0, now);
  let flood = 0;
  for (let i = 0; i < 100; i++) if (h.receive(0, "{}", now + i) === "flood") flood++;
  check(flood === 40, `a flood is stopped after 60 messages in a second (${flood} of 100 refused)`);
  const long = replayCrowdRecord(sprintLiveGame, 5, setup, "crowd1|5|99999999|0|1.0.1,1.99.1,x|0=9,9,9,9,9,9;77=1|zz");
  check(long.flagged && long.result.endTick <= sprintLiveGame.runTicks, "a broken record is flagged and never runs past the clock");
  check(replayCrowdRecord(sprintLiveGame, 5, setup, "").flagged, "an empty record is flagged");
}
check.report();
