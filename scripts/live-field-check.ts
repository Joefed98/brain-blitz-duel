/**
 * live-field-check (live server stage 1, docs/live/server-plan.md): the shared-field prototype, Rally live, with the same
 * server (FieldHost) and phone (FieldPhone) code the Worker runs, on a simulated network. live-field-worker-check runs it
 * again in Cloudflare's own runtime.
 *
 *  1. The game: the same inputs give the same match, whole numbers only, and the match turned half way round is the same
 *     match, so neither end has an edge. First to five, level is a draw, speed builds and resets.
 *  2. Two scripted players on lines from 10 to 240 ms: both phones and the server hold one identical record, it replays to
 *     its result unflagged, and neither phone's settled game ever differed from the server's.
 *  3. Unfair inputs: backdated, future-dated, out-of-range and unknown ones never change a settled tick or break the record.
 *  4. Dropped phones, a server restart, an object put to sleep, a player who never comes, two who both leave.
 *  5. Tickets and hostile messages.
 *  6. The messages and stored rows a match takes stay inside the plan's cost table.
 *  7. The switch is off, the Worker's switch is off, and nothing in the app imports the field code.
 *
 *   bun scripts/live-field-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LIVE_FIELD_ENABLED } from "../src/config/liveFieldConfig";
import { ARCADE_INPUT_DRAG, rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FieldHost, fieldMatchName, type FieldRow } from "../src/lib/live/field/host";
import { decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_COUNTDOWN_MS, FIELD_DELAY_TICKS, FIELD_WAIT_MS, type FieldServerMessage } from "../src/lib/live/field/protocol";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { RALLY_LIVE_RUN_TICKS, RALLY_LIVE_W, rallyLiveGame, rallyLiveTurn, type RallyLiveState } from "../src/lib/live/field/rallyLive";
import { RALLY_LIVE_TUNING } from "../src/lib/live/field/rallyLiveTuning";
import { MemoryRow, playSim, rallyFieldGame, SIM_ROOM, SIM_SECRET, simTicket, type Link, type SimMatch, type SimResult, type Skill } from "./live-field-sim";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
const ROOT = join(import.meta.dir, "..");

/* ------------------------------ 1. The game ------------------------------ */

/** Both paddles following the ball, `miss` seats standing still: long rallies, every wall, spin and point. */
function local(seed: number, miss: readonly number[], look?: (before: RallyLiveState, after: RallyLiveState, inputs: (ArcadeInputEvent | null)[]) => void): RallyLiveState {
  let s = rallyLiveGame.init(seed);
  let rng = seed;
  while (!rallyLiveGame.isOver(s)) {
    const inputs = [0, 1].map((seat) => {
      const r = rngBelow(rng, 71);
      rng = r.state;
      return miss.includes(seat) || r.value < 20 ? null : drag(s.tick + 1, Math.trunc(s.x / 256) + r.value - 45);
    });
    const after = rallyLiveGame.step(s, inputs);
    look?.(s, after, inputs);
    s = after;
  }
  return s;
}

let turned = true;
let whole = true;
let grew = true;
let reset = true;
let spun = 0;
for (let seed = 1; seed <= 25; seed++) {
  const end = local(seed, [], (before, after, inputs) => {
    const swapped = [inputs[1], inputs[0]].map((e) => (e ? drag(e.t, RALLY_LIVE_W - e.a) : null));
    turned &&= same(rallyLiveTurn(after), rallyLiveGame.step(rallyLiveTurn(before), swapped));
    whole &&= rallyLiveGame.sums(after).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    if (after.spin) spun++;
    if (after.rally > before.rally) grew &&= after.speed > before.speed || after.speed === RALLY_LIVE_TUNING.capSpeed;
    if (after.points.join() !== before.points.join()) reset &&= after.speed === RALLY_LIVE_TUNING.startSpeed;
  });
  check(same(end, local(seed, [])), `game: seed ${seed} played twice is the same match`);
}
check(turned, "game: every tick turned half way round, seats swapped, is the same tick of the turned match");
check(whole, "game: every number that decides play is whole");
check(grew && reset, "game: every return speeds the ball up to the cap, and a point resets it");
check(spun > 500, `game: the matches above have spin in them (${spun} ticks)`);
const serves = Array.from({ length: 200 }, (_, seed) => rallyLiveGame.init(seed).serveTo);
check(serves.filter(Boolean).length > 70 && serves.filter(Boolean).length < 130, "game: the first serve goes to either player as often");
for (const loser of [0, 1]) {
  const s = local(3, [loser]);
  const r = rallyLiveGame.result(s);
  check(r.winner === 1 - loser && r.points[1 - loser] === RALLY_LIVE_TUNING.winPoints && r.endTick < RALLY_LIVE_RUN_TICKS, `game: a player who stands still loses to five points, early (seat ${loser})`);
}
{
  const base = { ...rallyLiveGame.init(1), tick: RALLY_LIVE_RUN_TICKS };
  check(rallyLiveGame.isOver(base) && rallyLiveGame.result(base).winner === null, "game: level at 60 seconds is a draw");
  check(rallyLiveGame.result({ ...base, points: [2, 3] }).winner === 1, "game: ahead at 60 seconds wins");
}

/* ------------------------------ 2-4. Two players through the server ------------------------------ */

const EVEN: [Skill, Skill] = [{ speed: 12, error: 62 }, { speed: 12, error: 62 }];
const line = (ms: number, jitter: number): Link => ({ ms, jitter, stallEvery: 150, stallMs: 300 });

/** What every finished match must be, whatever happened to it. */
function whole2(name: string, r: SimResult, seed: number, only: readonly number[] = [0, 1]): void {
  const { done } = r.row;
  if (!done?.record) return void check(false, `${name}: the match was stored`);
  const replay = replayFieldRecord(rallyFieldGame, seed, done.record);
  check(!replay.flagged, `${name}: the record replays as stored (${replay.reason ?? "ok"})`);
  check(same(replay.result, done.result), `${name}: the stored result is the replay's`);
  for (const seat of only) {
    const { phone, undone } = r.players[seat]!;
    check(phone.done?.record === done.record && same(phone.done.result, done.result), `${name}: seat ${seat}'s phone was told the stored record`);
    check(phone.desyncs === 0, `${name}: seat ${seat}'s settled game never differed (${phone.desyncs})`);
    check(undone === 0, `${name}: seat ${seat} never saw a point undone`);
    const shown = r.players[seat]!.camera.view(1_800_000_000_000)?.points;
    check(same(shown, [replay.result.points[seat], replay.result.points[1 - seat]]), `${name}: seat ${seat} is shown the stored score at the end (${shown?.join("-")})`);
  }
}

const report: string[] = [];
const cost = { in: 0, rows: 0, ms: 0 };
for (const [rtt, jitter] of [[10, 1], [40, 5], [80, 10], [150, 20], [240, 40]] as const) {
  for (const seed of [11, 12, 13]) {
    // One line in three is far worse than the other.
    const m: SimMatch = { seed, links: [line(rtt / 2, jitter), seed === 13 ? line(100, 30) : line(rtt / 2, jitter)], skills: EVEN };
    const r = await playSim(m);
    whole2(`${rtt} ms, seed ${seed}`, r, seed);
    if (seed === 11 && rtt === 80) check(r.row.done!.record === (await playSim(m)).row.done!.record, "the same two players on the same lines store the same record");
    cost.in = Math.max(cost.in, r.counts.in);
    // Each save is a row; so is each time the alarm moves: the wait, the end, the clean-up.
    cost.rows = Math.max(cost.rows, r.store.saves + 3);
    cost.ms = Math.max(cost.ms, r.counts.ms);
  }
}
// The drawing, on lines that never stall: a stall longer than the server's delay moves the paddle itself, and no drawing hides it.
for (const [rtt, jitter] of [[10, 1], [40, 5], [80, 10], [150, 20]] as const) {
  const sum = { drawn: 0, plain: 0, worst: 0, plainWorst: 0 };
  for (const seed of [11, 12, 13]) {
    for (const { jumps } of (await playSim({ seed, links: [{ ms: rtt / 2, jitter }, { ms: rtt / 2, jitter }], skills: EVEN })).players) {
      sum.drawn += jumps.drawn;
      sum.plain += jumps.plainDrawn;
      sum.worst = Math.max(sum.worst, jumps.worst);
      sum.plainWorst = Math.max(sum.plainWorst, jumps.plainWorst);
    }
  }
  report.push(`round trip ${String(rtt).padStart(3)} ms: ball jumps drawn in 3 matches, both phones: ${sum.drawn} (worst ${Math.round(sum.worst)} px); without the camera ${sum.plain} (worst ${Math.round(sum.plainWorst)} px)`);
  check(sum.drawn * 2 < sum.plain && sum.worst * 2 < sum.plainWorst, `drawing: at ${rtt} ms the camera at least halves the ball's jumps (${JSON.stringify(sum)})`);
}

const GOOD: [Link, Link] = [line(20, 5), line(30, 5)];
for (const [name, shift] of [["backdated a second", -60], ["dated a second ahead", 60]] as const) {
  const r = await playSim({ seed: 21, links: GOOD, skills: EVEN, tamper: (seat, msg) => (seat === 0 && msg.m === "in" ? { ...msg, ev: msg.ev.map((e) => [Math.max(0, e[0] + shift), e[1], e[2], e[3], e[4], e[5]] as typeof e) } : msg) });
  whole2(`one player's inputs ${name}`, r, 21);
}
whole2("one player's inputs far out of range", await playSim({ seed: 22, links: GOOD, skills: EVEN, tamper: (seat, msg) => (seat === 1 && msg.m === "in" ? { ...msg, ev: msg.ev.map((e) => [e[0], e[1], e[2] * 1000, 9, 9, 9] as typeof e) } : msg) }), 22);

const drops = await playSim({ seed: 31, links: GOOD, skills: EVEN, events: [{ at: 12_000, seat: 1, forMs: 2_500 }, { at: 25_000, seat: 0, forMs: 900 }, { at: 25_400, seat: 1, forMs: 900 }] });
whole2("three dropped connections", drops, 31);
check(drops.counts.joins === 5, "three dropped connections: each phone came back");
const restart = await playSim({ seed: 32, links: GOOD, skills: EVEN, events: [{ at: 20_000, forMs: 1_500 }, { at: 40_500, forMs: 700 }] });
whole2("two server restarts", restart, 32);
check(restart.counts.joins === 6, "two server restarts: both phones came back both times");
const early = await playSim({ seed: 33, links: GOOD, skills: EVEN, events: [{ at: 1_500, forMs: 500 }] });
whole2("a restart in the first countdown", early, 33);
const left = await playSim({ seed: 34, links: GOOD, skills: EVEN, events: [{ at: 15_000, seat: 0, forMs: 500_000 }] });
whole2("one player left for good", left, 34, [1]);
check(left.row.done?.result?.winner !== 0, "one player left for good: the match is played out and the one who left does not win");
const both = await playSim({ seed: 35, links: GOOD, skills: EVEN, events: [{ at: 15_000, seat: 0, forMs: 500_000 }, { at: 15_000, seat: 1, forMs: 500_000 }] });
check(both.row.done === undefined || !!both.row.done.record, "both left: nothing false is stored");
{
  const store = both.store;
  const host = new FieldHost(SIM_SECRET, store);
  host.wake(1_900_000_000_000);
  host.wake(1_900_000_000_000 + FIELD_WAIT_MS);
  const row = store.load()!;
  check(!!row.done?.record && !replayFieldRecord(rallyFieldGame, 35, row.done.record).flagged, "both left: the alarm plays the match out and stores it");
}
const alone = await playSim({ seed: 36, links: GOOD, skills: EVEN, absent: 1 });
check(alone.row.done?.record === null && alone.players[0].phone.phase === "done" && alone.players[0].phone.done?.record === null, "a player who never came: the match is void and the other is told");
check(alone.counts.ms >= FIELD_WAIT_MS && alone.counts.ms < FIELD_WAIT_MS + 1000, "a player who never came: told after the wait");

/* The host, a message at a time. */
type Start = Extract<FieldServerMessage, { m: "start" }>;
type Frame = Extract<FieldServerMessage, { m: "f" }>;
async function table(store = new MemoryRow(), present: number[] = []): Promise<{ host: FieldHost; store: MemoryRow; at: (tick: number) => number; send: (seat: number, tick: number, ev: number[][], e?: number) => FieldServerMessage[] }> {
  const host = new FieldHost(SIM_SECRET, store, present);
  const T0 = 1_800_000_000_000;
  let e = T0;
  if (!present.length) {
    for (const seat of [1, 2]) await host.admit(await simTicket({ seat }), fieldMatchName(SIM_ROOM, 0, 1), T0);
    host.join(0, 1, T0);
    const out = host.join(1, 1, T0);
    e = (out[0]!.msg as Start).now;
  }
  const at = (tick: number): number => T0 + FIELD_COUNTDOWN_MS + Math.ceil((tick * 1000) / 60);
  const send = (seat: number, tick: number, ev: number[][], epoch = e): FieldServerMessage[] => {
    const out = host.receive(seat, JSON.stringify({ v: 1, m: "in", e: epoch, tk: tick, ev, c: 1 }), at(tick));
    return out === "flood" ? [] : out.map((o) => o.msg);
  };
  return { host, store, at, send };
}
const eventsOf = (out: FieldServerMessage[]): number[][] => (out.find((m) => m.m === "f") as Frame | undefined)?.ev.map((e) => [...e]) ?? [];
{
  const t = await table();
  const P = ARCADE_INPUT_DRAG;
  const open = 200 - FIELD_DELAY_TICKS + 1;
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
  const before = t.host.nextWake();
  const woken = await table(t.store, [0, 1]);
  check(woken.host.nextWake() === before, "sleep: a woken host keeps the match's clock");
  const again = woken.send(0, 300, [[298, P, 77, 0, 0, 0]]);
  check(again.length === 1 && again[0]!.m === "start", "sleep: the first message gets the match again");
  check(eventsOf(woken.send(0, 303, [[301, P, 77, 0, 0, 0]], (again[0] as Start).now)).length === 1, "sleep: and play goes on");
  let flood: unknown = null;
  for (let i = 0; i < 200 && flood !== "flood"; i++) flood = woken.host.receive(1, "x", woken.at(400));
  check(flood === "flood", "hostile: a flood closes the socket");
}

/* ------------------------------ 5. Tickets and messages ------------------------------ */

{
  const name = fieldMatchName(SIM_ROOM, 0, 1);
  const now = 1_800_000_000_000;
  const host = new FieldHost(SIM_SECRET, new MemoryRow());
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
  check((await why(await simTicket())) === "ok" && (await why(await simTicket({ seat: 2 }))) === "ok", "tickets: both players' are taken");
  check((await why(await simTicket({ seat: 2, seed: 9 }))) === "another match", "tickets: one with another seed is refused once the match is set up");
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
  const record = drops.row.done!.record!;
  const [seed, points, logs, end, sums] = record.split("|") as [string, string, string, string, string];
  const flagged = (raw: string): boolean => replayFieldRecord(rallyFieldGame, 31, raw).flagged;
  check([[seed, "5:0", logs, end, sums], [seed, points, logs.replace(/:7:(\d+)/, ":7:1$1"), end, sums], [seed, points, logs, "9", sums], [seed, points, logs, end, ""], [`${seed}1`, points, logs, end, sums], ["junk"], [""]].every((parts) => flagged(parts.join("|"))), "record: a changed record is flagged and never throws");
}

/* ------------------------------ 6. Cost ------------------------------ */

const requests = cost.in / 20 + 2 + 1;
check(requests <= 150 && cost.rows <= 60 && cost.ms <= 70_000, `cost: a full match stays inside the plan's table (${JSON.stringify(cost)})`);
report.push(`the most a full match took: ${cost.in} messages in (${Math.ceil(requests)} billed requests), ${cost.rows} rows written, ${(cost.ms / 1000).toFixed(1)} s`);

/* ------------------------------ 7. Off ------------------------------ */

check(LIVE_FIELD_ENABLED === false, "switch: the app's is off");
check(/"LIVE_FIELD": "off"/.test(readFileSync(join(ROOT, "workers/live-field/wrangler.jsonc"), "utf8")), "switch: the Worker's is off");
const users = readdirSync(join(ROOT, "src"), { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("lib/live/field/") && f !== "config/liveFieldConfig.ts")
  .filter((f) => /live\/field|liveFieldConfig/.test(readFileSync(join(ROOT, "src", f), "utf8")));
check(users.length === 0, `switch: nothing in the app imports the field code (${users.join(", ")})`);
const plumbing = ["index.ts", "object.ts"].map((f) => readFileSync(join(ROOT, "workers/live-field/src", f), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")).join("\n");
check(!/setTimeout|setInterval|\.accept\(/.test(plumbing), "cost: the Worker has no timer and never holds its object awake");

console.log(`  ran in ${Math.round(performance.now() / 1000)} s`);
for (const l of report) console.log(`  ${l}`);
if (failures.length) {
  for (const f of failures) console.error(`  FAIL ${f}`);
  console.error(`live-field-check: FAIL (${failures.length} of ${passes + failures.length})`);
  process.exit(1);
}
console.log(`live-field-check: PASS (${passes} assertions)`);
