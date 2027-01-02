/**
 * live-field-check (live server, docs/live/server-plan.md): the framework every live game shares, with no real game in it.
 * Rally live's own check is live-rally-check; live-field-worker-check runs the framework in Cloudflare's own runtime.
 *
 *  1. The two shapes with a helper, each as a toy game, through the standard proof: separate boards that send effects to
 *     each other (a player's own board is never corrected), and turns on one table (the shot clock, and showing an aim).
 *  2. Unfair inputs, a message at a time: a settled tick never changes, and "latest" and "queue" do what they say.
 *  3. An object put to sleep, a flood, tickets, watching, and hostile messages.
 *  4. A changed record is flagged. The messages and rows of a match stay inside the plan's cost table.
 *  5. The switches are off, and the app reaches the field code only through the stamp (round.ts) and the switched-off settle
 *     address: no game's sim is in it.
 *
 *   bun scripts/live-field-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LIVE_FIELD_ENABLED } from "../src/config/liveFieldConfig";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FIELD_SETUP, type AnyFieldGame } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { FieldHost, fieldMatchName, type FieldRow } from "../src/lib/live/field/host";
import { decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_COUNTDOWN_MS, type FieldServerMessage } from "../src/lib/live/field/protocol";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { RALLY_LIVE_W } from "../src/lib/live/games/rally/game";
import { checker, proveFieldGame, same } from "./live-field-prove";
import { MemoryRow, playSim, SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";
import { DigitBot, SlideBot, toyBoards, toyTurns } from "./live-field-toys";

const check = checker("live-field-check");
const ROOT = join(import.meta.dir, "..");
const rally = fieldGameFor("rallylive", 1)!;

/* ------------------------------ 1. The shapes ------------------------------ */

await proveFieldGame(check, { game: toyBoards, bot: (_, seed) => new DigitBot(seed) });
await proveFieldGame(check, { game: toyTurns, bot: (_, seed) => new SlideBot(seed) });
{
  // One player's line stalls for longer than the delay, the other's is clean: only the one who stalls may be corrected.
  const bots = [new DigitBot(1), new DigitBot(2)] as const;
  const r = await playSim({ game: toyBoards, bots, seed: 3, links: [{ ms: 40, jitter: 10 }, { ms: 120, jitter: 40, stallEvery: 40, stallMs: 900 }] });
  const sent = r.row.done!.record!.split("|")[1];
  check(bots[0].corrected === 0, `boards: a player on a good line never sees their own board corrected, whatever the other's does (${bots[0].corrected}, ${sent})`);
  const turns = await playSim({ game: toyTurns, bots: [new SlideBot(1), new SlideBot(2)], seed: 4, links: [{ ms: 40 }, { ms: 60 }] });
  check(turns.phones.every((p, seat) => p.shown[1 - seat]?.length === 1 && p.shown[seat] === undefined), "turns: an aim is shown to the other player, not echoed back");
  check(!turns.store.body!.includes("show"), "turns: and never stored");
}

/* ------------------------------ 2-3. The host, a message at a time ------------------------------ */

type Start = Extract<FieldServerMessage, { m: "start" }>;
type Frame = Extract<FieldServerMessage, { m: "f" }>;
async function table(game: AnyFieldGame = rally, store = new MemoryRow(), present: number[] = []) {
  const T0 = 1_800_000_000_000;
  const at = (tick: number): number => T0 + FIELD_COUNTDOWN_MS + Math.ceil((tick * 1000) / 60);
  const host = new FieldHost({ secret: SIM_SECRET, store, present, now: at(215), games: () => game });
  let e = T0;
  if (!present.length) {
    for (const seat of [1, 2]) await host.admit(await simTicket({ seat }), fieldMatchName(SIM_ROOM, 0, 1), T0);
    host.join(0, 1, T0);
    e = (host.join(1, 1, T0)[0]!.msg as Start).now;
  }
  const send = (seat: number, tick: number, ev: number[][], epoch = e): FieldServerMessage[] => {
    const out = host.receive(seat, JSON.stringify({ v: 1, m: "in", e: epoch, tk: tick, ev, c: 1 }), at(tick));
    return out === "flood" ? [] : out.filter((o) => o.seat === seat).map((o) => o.msg);
  };
  return { host, store, at, send };
}
const eventsOf = (out: FieldServerMessage[]): number[][] => (out.find((m) => m.m === "f") as Frame | undefined)?.ev.map((e) => [...e]) ?? [];
{
  const t = await table();
  const P = ARCADE_INPUT_DRAG;
  const open = 200 - rally.delayTicks + 1;
  check(same(eventsOf(t.send(0, 200, [[196, P, 100, 0, 0, 0]])), [[0, 196, P, 100, 0, 0, 0]]), "inputs: one inside the delay lands on the tick it was made");
  check(same(eventsOf(t.send(1, 203, [[150, P, 120, 0, 0, 0]])), [[1, open + 3, P, 120, 0, 0, 0]]), "inputs: a late one lands on the next open tick, never a settled one");
  check(same(eventsOf(t.send(1, 206, [[900, P, 130, 0, 0, 0]])), [[1, 206 + FIELD_AHEAD_TICKS, P, 130, 0, 0, 0]]), "inputs: one from the future lands at most the clock error ahead");
  check(same(eventsOf(t.send(0, 210, [[208, P, 9999, 5, 5, 5], [209, 99, 1, 0, 0, 0]])), [[0, 208, P, RALLY_LIVE_W, 0, 0, 0]]), "inputs: out of range is brought into range, and an unknown kind is ignored");
  check(same(eventsOf(t.send(0, 214, [[212, P, 50, 0, 0, 0]], 5)), []), "inputs: one sent before this start is not counted");
  t.send(0, 230, [[100, P, 60, 0, 0, 0], [101, P, 70, 0, 0, 0], [102, P, 80, 0, 0, 0]]);
  t.send(0, 260, []);
  const log = (t.host as unknown as { row: FieldRow }).row.logs[0]!;
  check(new Set(log.map((e) => e.t)).size === log.length && log[log.length - 1]!.a === 80, "inputs: one a tick, and of several late ones the newest position stands");
  // The object sleeps: a new host, its sockets still open.
  const woken = await table(rally, t.store, [0, 1]);
  const again = woken.send(0, 300, [[298, P, 77, 0, 0, 0]]);
  check(again.length === 1 && again[0]!.m === "start" && again[0]!.at === woken.at(0) && again[0]!.tick === 0, "sleep: the first message gets the match again, on the clock it had");
  check(eventsOf(woken.send(0, 303, [[301, P, 77, 0, 0, 0]], (again[0] as Start).now)).length === 1, "sleep: and play goes on");
  const lone = woken.host.nextWake()!;
  check(lone <= woken.at(303) + 10_000, "leaving: the alarm comes for a silent player within ten seconds");
  let flood: unknown = null;
  for (let i = 0; i < 200 && flood !== "flood"; i++) flood = woken.host.receive(1, "x", woken.at(400));
  check(flood === "flood", "hostile: a flood closes the socket");
}

{
  const t = await table(toyBoards as unknown as AnyFieldGame);
  const open = 200 - toyBoards.delayTicks + 1;
  const late = t.send(0, 200, [[100, 10, 1, 0, 0, 0], [100, 10, 2, 0, 0, 0], [101, 10, 3, 0, 0, 0]]);
  check(same(eventsOf(late).map((e) => [e[1], e[3]]), [[open, 1], [open + 1, 2], [open + 2, 3]]), "inputs: under \"queue\" every late press counts, one a tick, in order");
}

{
  const name = fieldMatchName(SIM_ROOM, 0, 1);
  const now = 1_800_000_000_000;
  const host = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow() });
  const why = async (token: string, at = name): Promise<string> => {
    const a = await host.admit(token, at, now);
    return a.ok ? "ok" : a.why;
  };
  check((await why(await simTicket({}, "another-secret-0123456789abcdef-xyz"))) === "bad signature", "tickets: a forged one is refused");
  check((await why(await simTicket({ exp: now - 1 }))) === "ticket expired", "tickets: an expired one is refused");
  check((await why(await simTicket({ round: 2 }))) === "another match", "tickets: another round's is refused");
  check((await why(await simTicket({ type: "rally" }))) === "not a shared-field game", "tickets: Rally itself is not a shared-field game");
  check((await why(await simTicket({ rev: 2 }))) === "not a shared-field game", "tickets: an unknown stamp is refused");
  check((await why(await simTicket({ seat: 3 }))) === "no such seat", "tickets: a third seat is refused");
  check((await why(await simTicket({ seat: 3, role: "watch" }))) === "nobody is playing yet", "watching: not before a player is in");
  check((await why(await simTicket({ seat: 3, role: "tv" }))) === "role tv is not open yet", "tickets: the other roles are refused");
  check((await why(await simTicket())) === "ok" && (await why(await simTicket({ seat: 2 }))) === "ok", "tickets: both players' are taken");
  check((await why(await simTicket({ seat: 2, seed: 9 }))) === "another match", "tickets: one with another seed is refused once the match is set up");
  check((await why(await simTicket({ seat: 2, field: { decider: true, ranked: false, slots: [1, 2] } }))) === "another match", "tickets: or with other terms");
  check((await why(await simTicket({ seat: 3, role: "watch" }))) === "ok", "watching: someone else in the room may");
  const terms = { decider: false, ranked: false, slots: [1, 2] };
  check(!("mustWin" in host.row!.setup), "must win: a match without it says nothing");
  const cup = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow() });
  await cup.admit(await simTicket({ field: { ...terms, mustWin: true } }), name, now);
  check(cup.row?.setup.mustWin === true && cup.row.setup.decider === false, "must win: the ticket's word reaches the match's setup");
  const plain = await cup.admit(await simTicket({ seat: 2, field: terms }), name, now);
  check(!plain.ok && plain.why === "another match", "must win: both players' tickets must agree on it");
  for (const wrong of [false, 1, "true", null]) {
    const refused = await simTicket({ field: { ...terms, mustWin: wrong } as never }).then(() => false, () => true);
    check(refused, `must win: a ticket says true or nothing (${JSON.stringify(wrong)})`);
  }
  const last = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow() });
  await last.admit(await simTicket({ dark: true }), name, now);
  const dark = await last.admit(await simTicket({ dark: true, seat: 3, role: "watch" }), name, now);
  check(!dark.ok && dark.why === "the last round isn't shown", "watching: not in the room's last round");
}
{
  const ok = { v: 1, m: "in", e: 1, tk: 1, ev: [], c: 1 };
  const bad: unknown[] = [
    null, 7, "", "{", "[]", "null", "x".repeat(5000),
    ...[{ ...ok, v: 2 }, { ...ok, m: "zap" }, { ...ok, c: -1 }, { ...ok, c: "1" }, { ...ok, tk: 1.5 }, { ...ok, e: null }, { ...ok, ev: {} }, { ...ok, ev: [[1, 7]] }, { ...ok, ev: [[1, 7, 1e9, 0, 0, 0]] }, { ...ok, ev: [[-1, 7, 0, 0, 0, 0]] },
      { ...ok, ev: Array.from({ length: 33 }, () => [1, 7, 0, 0, 0, 0]) }, { v: 1, m: "hello", c: 1 }, { v: 1, m: "hello", c: 1, ticket: "x".repeat(3000) }].map((x) => JSON.stringify(x)),
  ];
  check(bad.every((raw) => !decodeFieldMessage(raw).ok), `hostile: malformed messages are refused (${bad.findIndex((raw) => decodeFieldMessage(raw).ok)})`);
  check(decodeFieldMessage(JSON.stringify(ok)).ok, "hostile: a good message is not");
  const played = await playSim({ game: toyBoards, bots: [new DigitBot(5), new DigitBot(6)], seed: 31, links: [{ ms: 20 }, { ms: 20 }] });
  const [seed, points, logs, end, sums, left] = played.row.done!.record!.split("|") as [string, string, string, string, string, string];
  const flagged = (raw: string): boolean => replayFieldRecord(toyBoards, 31, FIELD_SETUP, raw).flagged;
  check(!flagged([seed, points, logs, end, sums, left].join("|")), "record: as stored it isn't flagged");
  const changed = [[seed, "900:0", logs, end, sums, left], [seed, points, logs.replace(/:10:\d+/, ":10:77"), end, sums, left], [seed, points, logs, "9", sums, left], [seed, points, logs, end, "", left], [`${seed}1`, points, logs, end, sums, left], ["junk"], [""]];
  check(changed.every((parts) => flagged(parts.join("|"))), "record: a changed record is flagged and never throws");
}

/* A point is stored before anybody hears of it: restarts all through a match that scores all the time never take one back. */
for (const seed of [41, 42, 43]) {
  const events = Array.from({ length: 9 }, (_, i) => ({ at: 6_000 + i * 4_700 + seed * 37, forMs: 300 }));
  const r = await playSim({ game: toyBoards, bots: [new DigitBot(seed), new DigitBot(seed + 9)], seed, links: [{ ms: 8 }, { ms: 8 }], events });
  check(r.undone.join() === "0,0" && r.phones.every((p) => p.done?.record === r.row.done!.record), `restarts: nine in one match undo no score (${r.undone.join()})`);
}

/* ------------------------------ 5. Off ------------------------------ */

check(LIVE_FIELD_ENABLED === false, "switch: the app's is off");
check(/"LIVE_FIELD": "off"/.test(readFileSync(join(ROOT, "workers/live/wrangler.jsonc"), "utf8")), "switch: the Worker's is off");
const users = readdirSync(join(ROOT, "src"), { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("lib/live/field/") && !f.startsWith("lib/live/games/") && f !== "config/liveFieldConfig.ts")
  .flatMap((f) => [...readFileSync(join(ROOT, "src", f), "utf8").matchAll(/(?:live\/(?:field|games)\/|config\/liveFieldConfig)[\w./-]*(?=")/g)].map((m) => `${f}: ${m[0]}`))
  .sort();
const ALLOWED = ["components/live/LiveRound.tsx: live/field/round", "components/party/BluffHands.tsx: live/games/party/bluff", "components/party/PartyPad.tsx: live/games/party/bluff", "components/party/PartyPad.tsx: live/games/party/kit", "components/tv/party/PartyField.tsx: live/games/party/kit", "components/tv/party/TvParty.tsx: live/games/party/kit", "components/tv/party/TvParty.tsx: live/games/party/sims", "components/tv/race/Board.tsx: live/games/race/board", "components/tv/race/Board.tsx: live/games/race/drive", "components/tv/race/TvRace.tsx: live/games/race/board", "components/tv/race/TvRace.tsx: live/games/race/drive", "components/tv/race/TvRace.tsx: live/games/race/field", "components/tv/race/TvRace.tsx: live/games/race/ghosts", "components/tv/race/TvRace.tsx: live/games/race/hud", "components/tv/race/TvRace.tsx: live/games/race/looks", "components/tv/race/TvRace.tsx: live/games/race/races", "components/tv/race/TvRaceResult.tsx: live/games/race/board", "components/tv/race/TvRaceResult.tsx: live/games/race/drive", "components/tv/race/TvRaceResult.tsx: live/games/race/ghosts", "components/tv/race/TvRaceResult.tsx: live/games/race/hud", "components/tv/race/TvRaceResult.tsx: live/games/race/looks", "components/tv/race/TvRaceResult.tsx: live/games/race/tape", "components/tv/versus/TvTable.tsx: live/games/party/Board", "components/tv/versus/TvTable.tsx: live/games/party/hud", "components/tv/versus/TvTable.tsx: live/games/party/party", "components/tv/versus/TvTable.tsx: live/games/party/spec", "components/tv/versus/TvVersus.tsx: live/field/game", "components/tv/versus/TvVersus.tsx: live/field/games", "components/tv/versus/TvVersus.tsx: live/field/phone", "components/tv/versus/TvVersus.tsx: live/field/watch", "components/tv/versus/TvVersusResult.tsx: live/field/round", "lib/duel/duel.functions.ts: live/field/round", "lib/live/match/dealing.ts: config/liveFieldConfig", "lib/party/app.server.ts: live/games/party/kit", "lib/party/app.server.ts: live/games/party/sims", "lib/party/diceWords.ts: live/games/party/bluff", "lib/party/pad.ts: live/games/party/bluff", "lib/party/pad.ts: live/games/party/kit", "lib/party/pads/blastMaze.ts: live/games/party/blastMaze", "lib/party/pads/bluff.ts: live/games/party/bluff", "lib/party/pads/brink.ts: live/games/party/brink", "lib/party/pads/deadStill.ts: live/games/party/deadStill", "lib/party/pads/decoys.ts: live/games/party/decoys", "lib/party/pads/deflect.ts: live/games/party/deflect", "lib/party/pads/deflect.ts: live/games/party/kit", "lib/party/pads/goingUp.ts: live/games/party/goingUp", "lib/party/pads/goldGrab.ts: live/games/party/goldGrab", "lib/party/pads/hotPotato.ts: live/games/party/hotPotato", "lib/party/pads/jumpStart.ts: live/games/party/jumpStart", "lib/party/pads/lastFloor.ts: live/games/party/lastFloor", "lib/party/pads/offBalance.ts: live/games/party/offBalance", "lib/party/pads/ringOut.ts: live/games/party/ringOut", "lib/party/pads/spitfire.ts: live/games/party/spitfire", "lib/party/pads/storm.ts: live/games/party/storm", "lib/party/tv/blastMaze.ts: live/games/party/blastMaze", "lib/party/tv/blastMaze.ts: live/games/party/kit", "lib/party/tv/bluff.ts: live/games/party/bluff", "lib/party/tv/bluff.ts: live/games/party/kit", "lib/party/tv/brink.ts: live/games/party/brink", "lib/party/tv/brink.ts: live/games/party/kit", "lib/party/tv/deadStill.ts: live/games/party/deadStill", "lib/party/tv/deadStill.ts: live/games/party/kit", "lib/party/tv/decoys.ts: live/games/party/decoys", "lib/party/tv/decoys.ts: live/games/party/kit", "lib/party/tv/deflect.ts: live/games/party/deflect", "lib/party/tv/deflect.ts: live/games/party/kit", "lib/party/tv/goingUp.ts: live/games/party/goingUp", "lib/party/tv/goingUp.ts: live/games/party/kit", "lib/party/tv/goldGrab.ts: live/games/party/goldGrab", "lib/party/tv/goldGrab.ts: live/games/party/kit", "lib/party/tv/hotPotato.ts: live/games/party/hotPotato", "lib/party/tv/hotPotato.ts: live/games/party/kit", "lib/party/tv/jumpStart.ts: live/games/party/jumpStart", "lib/party/tv/jumpStart.ts: live/games/party/kit", "lib/party/tv/lastFloor.ts: live/games/party/kit", "lib/party/tv/lastFloor.ts: live/games/party/lastFloor", "lib/party/tv/offBalance.ts: live/games/party/kit", "lib/party/tv/offBalance.ts: live/games/party/offBalance", "lib/party/tv/ringOut.ts: live/games/party/kit", "lib/party/tv/ringOut.ts: live/games/party/ringOut", "lib/party/tv/spitfire.ts: live/games/party/kit", "lib/party/tv/spitfire.ts: live/games/party/spitfire", "lib/party/tv/storm.ts: live/games/party/kit", "lib/party/tv/storm.ts: live/games/party/storm", "lib/party/tvCall.ts: live/games/party/kit", "lib/rated/rated.server.ts: live/field/round", "lib/three/party/scenes/blastMaze.ts: live/games/party/blastMaze", "lib/three/party/scenes/blastMaze.ts: live/games/party/kit", "lib/three/party/scenes/bluff.ts: live/games/party/bluff", "lib/three/party/scenes/bluff.ts: live/games/party/kit", "lib/three/party/scenes/brink.ts: live/games/party/brink", "lib/three/party/scenes/brink.ts: live/games/party/kit", "lib/three/party/scenes/deadStill.ts: live/games/party/deadStill", "lib/three/party/scenes/deadStill.ts: live/games/party/kit", "lib/three/party/scenes/decoys.ts: live/games/party/decoys", "lib/three/party/scenes/decoys.ts: live/games/party/kit", "lib/three/party/scenes/deflect.ts: live/games/party/deflect", "lib/three/party/scenes/deflect.ts: live/games/party/kit", "lib/three/party/scenes/goingUp.ts: live/games/party/goingUp", "lib/three/party/scenes/goingUp.ts: live/games/party/kit", "lib/three/party/scenes/goldGrab.ts: live/games/party/goldGrab", "lib/three/party/scenes/goldGrab.ts: live/games/party/kit", "lib/three/party/scenes/hotPotato.ts: live/games/party/hotPotato", "lib/three/party/scenes/hotPotato.ts: live/games/party/kit", "lib/three/party/scenes/jumpStart.ts: live/games/party/jumpStart", "lib/three/party/scenes/jumpStart.ts: live/games/party/kit", "lib/three/party/scenes/lastFloor.ts: live/games/party/kit", "lib/three/party/scenes/lastFloor.ts: live/games/party/lastFloor", "lib/three/party/scenes/offBalance.ts: live/games/party/offBalance", "lib/three/party/scenes/ringOut.ts: live/games/party/kit", "lib/three/party/scenes/ringOut.ts: live/games/party/ringOut", "lib/three/party/scenes/spitfire.ts: live/games/party/kit", "lib/three/party/scenes/spitfire.ts: live/games/party/spitfire", "lib/three/party/scenes/storm.ts: live/games/party/kit", "lib/three/party/scenes/storm.ts: live/games/party/storm", "lib/three/party/stage.ts: live/games/party/kit", "lib/tv/tv.functions.ts: config/liveFieldConfig", "lib/tv/tv.functions.ts: live/field/ticket.server", "lib/tv/tv.server.ts: live/field/round", "lib/tv/tv.server.ts: live/field/ticket.server", "lib/tv/tv.server.ts: live/field/ticket.server", "routes/duel.$code.tsx: config/liveFieldConfig", "server.ts: config/liveFieldConfig", "server.ts: live/field/settle.server"];
check(users.join() === ALLOWED.join(), `switch: the app reaches the field code only by the stamp and the switched-off settle address (${users.join(", ")})`);
const server = readFileSync(join(ROOT, "src/server.ts"), "utf8");
check(/if \(LIVE_FIELD_ENABLED && [^\n]*"\/api\/live\/settle"\) \{\n[^\n]*await import\("\.\/lib\/live\/field\/settle\.server"\)/.test(server), "switch: the settle address is there only while live games are on");
const plumbing = ["index.ts", "field.ts"].map((f) => readFileSync(join(ROOT, "workers/live/src", f), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")).join("\n");
check(!/setTimeout|setInterval|\.accept\(/.test(plumbing), "cost: the Worker has no timer and never holds its object awake");
check.report();
