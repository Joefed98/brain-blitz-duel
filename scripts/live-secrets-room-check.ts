/**
 * live-secrets-room-check (docs/live/server-plan.md section 24): what a room's match keeps to itself. The real server and
 * phone code on a simulated network, with a table of dice under cups and a crowd of figures (live-secrets-toys.ts).
 *
 *  1. Whole matches of 3, 8 and 16 with a TV: every message sent is read, and no number that hasn't opened is in any but
 *     its owner's own. The record replays, the app's key draws the same, and another key doesn't.
 *  2. Somebody else's dice changed and nothing else: this phone's messages and the TV's stay the same, byte for byte.
 *  3. Each seat, the TV and the server dropped and brought back in every part of a hand: the same dice, nothing undone.
 *  4. The turn, the open call, the clock, and a player whose line goes.
 *  5. The crowd of figures: no phone or TV is told whose figure is whose, sent an input or a seed, and the record still holds.
 *
 *   bun scripts/live-secrets-room-check.ts
 */
import { crowdTick, decodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame, type CrowdGame } from "../src/lib/live/crowd/game";
import { CrowdHost, type CrowdOut } from "../src/lib/live/crowd/host";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdServerMessage } from "../src/lib/live/crowd/protocol";
import { SecretDraw } from "../src/lib/live/match/draw";
import { RecordOpenings, type SecretAsk } from "../src/lib/live/match/secrets";
import { crowdTicket, MemoryCrowd, playCrowd, proveCrowd, type CrowdSimResult, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET, type Link } from "./live-field-sim";
import { BID, CALL, CupsBot, cupsForRoom, EXACT, hallGame, HallBot, PAUSE, SOONEST, type Cups, type Hall } from "./live-secrets-toys";

const check = checker("live-secrets-room-check");
const line = (ms: number): Link => ({ ms, jitter: 8, stallEvery: 150, stallMs: 300 });
/** So many faces that a number can be looked for in every message: one of them turns up by chance about never. */
const MANY = 0x7fffffff;
const key = (game: { id: string; rev: number }, seed: number, secret = SIM_SECRET): SecretDraw => new SecretDraw(secret, { room: SIM_ROOM, gi: 0, round: 1, game: game.id, rev: game.rev, seed });
interface Said { to: number; body: string; ms: number }

interface Played { m: SimCrowd<Cups>; r: CrowdSimResult<Cups>; said: Said[]; bots: CupsBot[] }
async function table(n: number, seed: number, more: Partial<SimCrowd<Cups>> = {}, pace: (seat: number) => number = () => 1): Promise<Played> {
  const game = more.game ?? cupsForRoom(MANY);
  const bots = Array.from({ length: n }, (_, seat) => new CupsBot(new CrowdPhone(game), seed * 50 + seat, pace(seat)));
  const said: Said[] = [];
  const m: SimCrowd<Cups> = { game, setup: { level: "normal", deal: [] }, seed, bots, links: bots.map((_, i) => line(12 + ((i * 11) % 60))), tvAt: 1_000, tap: (to, body, ms) => said.push({ to, body, ms }), ...more };
  return { m, r: await playCrowd(m), said, bots };
}

/** Every tick of a stored match. */
function states(m: SimCrowd<Cups>, raw: string): Cups[] {
  const record = decodeCrowdRecord(raw);
  const logs = record.logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const openings = new RecordOpenings(m.game.secrets, record.opened);
  const out = [m.game.init(m.seed, m.setup)];
  while (out.at(-1)!.tick < record.endTick) out.push(crowdTick(m.game, out.at(-1)!, (seat, t) => logs[seat]!.get(t) ?? null, record.moves, openings.after(out.at(-1)!)));
  return out;
}

function proveSecret(name: string, { m, r, said, bots }: Played, told?: number[]): Cups[] {
  proveCrowd(check, name, m, r, told);
  const record = r.row.done?.record;
  if (!record) return [];
  const all = states(m, record);
  const draw = key(m.game, m.seed);
  const replay = replayCrowdRecord(m.game, m.seed, m.setup, record);
  check(replay.revealed.length > 0 && draw.drew(replay.revealed), `${name}: what opened is what the key draws`);
  check(!key(m.game, m.seed, `${SIM_SECRET}x`).drew(replay.revealed) && !key(m.game, m.seed + 1).drew(replay.revealed), `${name}: another key, or another match's, draws something else`);
  // Each hand's dice, whose they are, and the tick they opened.
  const hands = new Map<number, { cups: number[]; opened: number }>();
  for (const s of all) {
    if (s.hand < 0) continue;
    const h = hands.get(s.hand) ?? { cups: s.cups, opened: Infinity };
    if (s.phase === "shown") h.opened = Math.min(h.opened, s.tick);
    hands.set(s.hand, h);
  }
  let leaks = 0;
  let owned = 0;
  let late = 0;
  for (const [hand, { cups, opened }] of hands)
    for (const [seat, n] of cups.entries()) {
      if (!n) continue;
      const texts = draw.draw({ hand, seat, n, of: MANY }).map(String);
      for (const { to, body } of said) {
        if (!texts.some((t) => body.includes(t))) continue;
        const msg = JSON.parse(body) as { m: string; thr?: number };
        if (msg.m === "own") to === seat ? owned++ : leaks++;
        else if (msg.m !== "done" && (msg.thr ?? 0) < opened) leaks++;
        else if (msg.m === "done" && opened === Infinity) leaks++;
      }
      if (told?.includes(seat) !== false && opened < Infinity && bots[seat]!.own.get(hand) !== texts.join()) late++;
    }
  check(leaks === 0, `${name}: no dice in any message before they opened but the player's own (${leaks} of ${said.length} messages)`);
  check(owned > 0 && late === 0, `${name}: every player had their own dice, the right ones (${late} did not)`);
  check(bots.every((b) => !b.changed), `${name}: nobody's own dice ever changed in a hand`);
  check(said.every(({ body }) => !/joulz-live-secret|LIVE_HMAC/.test(body) && !body.includes(SIM_SECRET)), `${name}: no message names the key`);
  const waits = all.flatMap((s, i) => (s.phase === "shown" && all[i - 1]?.phase === "called" ? [s.tick - s.since + (all[i - 1]!.tick + 1 - all[i - 1]!.since)] : []));
  check(waits.length > 2 && waits.every((w) => w === PAUSE), `${name}: the cups come off ${PAUSE} ticks after the call, every time (${[...new Set(waits)].join()})`);
  return all;
}

/* 1. Whole matches */
for (const n of [3, 8, 16]) {
  const played = await table(n, 100 + n);
  const all = proveSecret(`${n} players and a TV`, played);
  check(played.r.row.done?.result?.seats.length === n && all.at(-1)!.hand >= 3, `${n} players: several hands were played (${all.at(-1)?.hand})`);
  check(played.said.every(({ to, body }) => to >= 0 || !body.includes('"m":"own"')), `${n} players: the TV is never told a player's own`);
  if (n === 3) {
    const again = await table(n, 100 + n);
    check(again.r.row.done?.record === played.r.row.done?.record, "the same players on the same lines store the same record");
    const text = played.r.row.done!.record!;
    const opened = text.slice(text.lastIndexOf("|") + 1);
    const turned = text.slice(0, text.lastIndexOf("|") + 1) + opened.replace(/^\d+/, (v) => String((Number(v) + 1) % MANY));
    check(replayCrowdRecord(played.m.game, played.m.seed, played.m.setup, turned).flagged || !key(played.m.game, played.m.seed).drew(replayCrowdRecord(played.m.game, played.m.seed, played.m.setup, turned).revealed), "one die changed in the record is caught");
    for (const [what, bad] of [["left out", opened.split(";").slice(1).join(";")], ["one too many", `${opened};1.2.3`], ["not numbers", opened.replace(/^\d+/, "x")]] as const)
      check(replayCrowdRecord(played.m.game, played.m.seed, played.m.setup, text.slice(0, text.lastIndexOf("|") + 1) + bad).flagged, `dice ${what}: the replay says so`);
  }
}

/* 2. Another seat's dice changed, and nothing else */
{
  const plain = cupsForRoom(MANY);
  // Seat 2's dice come from another hand's draw. The state, the bids and the calls don't know.
  const other = (asks: readonly SecretAsk[]): SecretAsk[] => asks.map((a) => (a.seat === 1 ? { ...a, hand: a.hand + 1_000 } : a));
  const swapped: typeof plain = { ...plain, secrets: { held: (s) => other(plain.secrets!.held(s)), opens: (s) => other(plain.secrets!.opens(s)) } };
  const [a, b] = [await table(4, 130), await table(4, 130, { game: swapped })];
  const first = (p: Played): number => p.said.find(({ body }) => body.includes('"op":'))!.ms;
  const until = Math.min(first(a), first(b));
  const heard = (p: Played, to: number): string[] => p.said.filter((s) => s.to === to && s.ms < until).map((s) => s.body);
  for (const to of [0, 2, 3, -1]) check(heard(a, to).length > 20 && same(heard(a, to), heard(b, to)), `seat 2's dice changed: ${to < 0 ? "the TV" : `seat ${to + 1}`} hears the same, byte for byte, until the cups come off (${heard(a, to).length} messages)`);
  check(!same(heard(a, 1), heard(b, 1)), "and seat 2 itself hears other dice");
  const sizes = (p: Played, to: number): number[] => p.said.filter((s) => s.to === to && s.ms < until && !s.body.includes('"own"')).map((s) => s.ms);
  check(same(sizes(a, 1), sizes(b, 1)), "and nothing comes sooner or later for it");
}

/* 3. Dropped and brought back in every part of a hand. The first hand begins about 3.2 s in */
{
  const { r, m } = await table(4, 140);
  const all = states(m, r.row.done!.record!);
  const at = (find: (s: Cups) => boolean): number => Math.round(r.row.clock!.at - 1_800_000_000_000 + (all.find(find)!.tick * 1000) / 60);
  const parts = { "before the first bid": at((s) => s.hand === 1 && s.phase === "play") + 300, "with a bid standing": at((s) => s.hand === 1 && s.bid > 0) + 300, "after the call": at((s) => s.hand === 1 && s.phase === "called") + 400, "as the cups come off": at((s) => s.hand === 1 && s.phase === "shown") - 40, "with the cups off": at((s) => s.hand === 1 && s.phase === "shown") + 600 };
  await Promise.all(
    Object.entries(parts).flatMap(([part, when]) => [
      ...[0, 1, 2, 3].map(async (seat) => proveSecret(`seat ${seat + 1} drops ${part}`, await table(4, 140, { events: [{ at: when, seat, forMs: 1_500 }] }))),
      (async () => proveSecret(`the TV drops ${part}`, await table(4, 140, { events: [{ at: when, tv: true, forMs: 1_500 }] })))(),
      (async () => proveSecret(`the server restarts ${part}`, await table(4, 140, { events: [{ at: when, forMs: 800 }] })))(),
    ]),
  );
}

/** A server driven by hand: seats that are heard twenty times a second and press when told to. */
async function driven<S extends { tick: number }>(game: CrowdGame<S>, n: number, seed = 7) {
  let now = 1_800_000_000_000;
  const store = new MemoryCrowd();
  const games = () => game as unknown as AnyCrowdGame;
  let host = new CrowdHost({ secret: SIM_SECRET, store, games, now });
  const slots = Array.from({ length: n }, (_, i) => i + 1);
  const e = Array<number>(n).fill(0);
  const quiet = new Set<number>();
  const said: { to: CrowdOut["to"]; msg: CrowdServerMessage }[] = [];
  const hear = (out: CrowdOut[] | "flood"): void => {
    if (out === "flood") throw new Error("flood");
    for (const o of out) {
      said.push(o);
      if (o.msg.m === "start" && typeof o.to === "number") e[o.to] = o.msg.e;
    }
  };
  const join = async (seat: number): Promise<void> => {
    const a = await host.admit(await crowdTicket(game, seed, { level: "normal", deal: [] }, { slot: seat + 1, slots }), `${SIM_ROOM}:0:1`, now);
    if (!a.ok) throw new Error(a.why);
    hear(host.join(seat, now));
  };
  const press = (seat: number, k: number, a = 0, back = 0): void => hear(host.receive(seat, JSON.stringify({ v: 1, m: "in", e: e[seat], tk: 0, ev: [[tick() + 1 - back, k, a, 0, 0, 0]], c: now }), now));
  const clock = (): { at: number; tick: number } => store.load()!.clock!;
  const tick = (): number => clock().tick + Math.floor(((now - clock().at) * 60) / 1000);
  const run = (ms: number): void => {
    for (let i = 0; i < ms; i += 50) {
      now += 50;
      for (const seat of slots.keys()) if (!quiet.has(seat)) hear(host.receive(seat, JSON.stringify({ v: 1, m: "in", e: e[seat], tk: 0, ev: [], c: now }), now));
    }
  };
  for (const seat of slots.keys()) await join(seat);
  run(3_400);
  const restart = async (): Promise<void> => {
    host = new CrowdHost({ secret: SIM_SECRET, store, games, now });
    for (const seat of slots.keys()) if (!quiet.has(seat)) await join(seat);
    run(2_600);
  };
  return { state: (): S => (host as unknown as { state: S }).state, press, run, store, said, quiet, join, restart, leave: (seat: number) => hear(host.leave(seat, now)), host: () => host };
}

/* 4. The turn, the open call, the clock and a line that goes */
{
  const d = await driven(cupsForRoom(MANY), 4);
  const turn = (): Cups => d.state();
  const press = (seat: number, k: number, a = 0): void => {
    d.press(seat, k, a);
    d.run(500);
  };
  const [first, second, third, fourth] = [0, 1, 2, 3].map((i) => (turn().spot + i) % 4) as [number, number, number, number];
  press(second, BID, 5);
  press(first, CALL);
  check(turn().bid === 0 && turn().spot === first && turn().phase === "play", "a bid out of turn, and a call with nothing to call, don't count");
  press(first, BID, 5);
  check(turn().bid === 5 && turn().spot === second, "the one on the spot is heard, and the turn goes on");
  press(second, CALL);
  check(turn().phase === "play", `an answer sooner than ${SOONEST} ticks after the bid is dropped`);
  press(first, EXACT);
  press(second, EXACT);
  check(turn().phase === "play", "the bidder and the one on the spot can't call Exact while there are more than two");
  check(d.said.every(({ msg }) => msg.m !== "f" || msg.ev.every(([, , k]) => k === BID)), "nobody is ever told of a press that didn't count");
  // Two on one tick: the one who comes first after the one on the spot has it.
  d.press(fourth, EXACT);
  d.press(third, EXACT);
  d.run(400);
  check(turn().phase === "called" && turn().caller === third && turn().exact === 1, "two open calls on one tick: the nearer to the one on the spot has it");
  const unopened = key(cupsForRoom(MANY), 7);
  const dice = [0, 1, 2, 3].map((seat) => unopened.draw({ hand: 0, seat, n: 3, of: MANY }).join());
  const rows = (): string => [...d.store.kept.map.values()].join("\n");
  check(!dice.some((t) => rows().includes(t)), "nothing that hasn't opened is stored");
  await d.restart();
  check(turn().phase === "called" && !dice.some((t) => rows().includes(t)), "nor after a restart, with the cups still on");
  d.run(1_600);
  const told = d.said.findIndex(({ msg }) => msg.m === "f" && !!msg.op?.length);
  check(turn().phase === "shown" && dice.every((t) => rows().includes(t)) && told > 0, "and what has opened is stored and told");
  d.run(1_700);
  check(turn().hand === 1 && turn().phase === "play", "the next hand is dealt");
  // Nobody presses: the clock bids, and then it challenges.
  const spot = turn().spot;
  d.run(5_200);
  check(turn().bid === 1 && turn().bidder === spot, "out of time with nothing to challenge is the lowest bid");
  d.run(5_200);
  check(turn().phase === "called" && turn().caller === (spot + 1) % 4 && !turn().exact, "out of time is a challenge");
  d.run(3_300);
  // A line that goes: passed over at once, its dice still count, and after ten seconds it is out of the next hand.
  const gone = turn().spot;
  check(turn().hand === 2, "a third hand");
  d.quiet.add(gone);
  d.leave(gone);
  d.run(500);
  check(turn().spot === (gone + 1) % 4 && turn().here[gone] === 1 && turn().cups[gone] === 3, "a player whose line goes is passed over at once, and their dice still count");
  d.quiet.delete(gone);
  await d.join(gone);
  d.run(500);
  check(!turn().away[gone] && turn().here[gone] === 1, "back in time, they are in the turn again");
  const again = d.said.filter(({ to, msg }) => to === gone && msg.m === "own").at(-1)!.msg as { own: [number, number[]][] };
  check(again.own[0]![0] === 2 && again.own[0]![1].join() === unopened.draw({ hand: 2, seat: gone, n: 3, of: MANY }).join(), "and have their own dice for this hand again");
  d.quiet.add(gone);
  d.run(3_500);
  check(turn().away[gone] === 1 && turn().here[gone] === 1, "silent for three seconds on an open line is the same");
  d.run(8_000);
  check(turn().here[gone] === 0, "ten seconds on they have left");
  d.run(12_000);
  check(turn().hand >= 3 && turn().cups[gone] === 0, "and the next hand is dealt without them");
  check(d.said.every(({ to, msg }) => to !== gone || msg.m !== "own" || msg.own.every(([hand]) => hand <= 2)), "which they are told nothing of");
  while (!d.host().done) d.run(1_000);
  const row = d.host().finished()!;
  const replay = replayCrowdRecord(cupsForRoom(MANY), 7, row.setup, row.done!.record!);
  check(!replay.flagged && unopened.drew(replay.revealed), `all of it replays from the record (${replay.reason ?? "ok"})`);
  check(row.moves.some(([, , m]) => m === 2) && row.moves.some(([, , m]) => m === 3), "with who went quiet, and who came back");
}
{
  const d = await driven(cupsForRoom(MANY), 2);
  const [first, second] = [d.state().spot, 1 - d.state().spot];
  d.press(first, BID, 9);
  d.run(400);
  d.press(second, EXACT);
  d.run(400);
  check(d.state().phase === "called" && d.state().caller === second && d.state().exact === 1, "with only two left, the one on the spot may call Exact");
}

/* 5. Figures: the state itself is the secret */
{
  const n = 6;
  const said: Said[] = [];
  const bots = Array.from({ length: n }, (_, i) => new HallBot(900 + i));
  const m: SimCrowd<Hall> = { game: hallGame, setup: { level: "normal", deal: [] }, seed: 31, bots, links: bots.map((_, i) => line(15 + i * 9)), tvAt: 1_000, tap: (to, body, ms) => said.push({ to, body, ms }), events: [{ at: 8_000, seat: 2, forMs: 1_200 }, { at: 12_000, tv: true, forMs: 900 }, { at: 16_000, forMs: 700 }] };
  const r = await playCrowd(m);
  proveCrowd(check, "figures", m, r);
  const draw = key(hallGame, 31);
  const replay = replayCrowdRecord(hallGame, 31, m.setup, r.row.done!.record!);
  const who = replay.state.who;
  check(draw.drew(replay.revealed) && new Set(who).size === who.length, `every player has a figure of their own (${who.slice(0, n).join()})`);
  const heard = said.filter(({ body }) => !body.includes('"m":"done"')).map(({ to, body }) => ({ to, msg: JSON.parse(body) as { m: string; seed?: number; ev?: unknown[]; mv?: unknown[]; state?: Hall } }));
  const seen = heard.flatMap(({ to, msg }) => (msg.state ? [{ to, state: msg.state }] : []));
  check(seen.length > 500 && seen.every(({ to, state }) => state.who.every((f, seat) => f === -1 || (seat === to && f === who[seat]))), `no phone is told whose a figure is but its own, and the TV none (${seen.length} pictures)`);
  check(r.phones.every((p, seat) => p.settled!.who[seat] === who[seat]), "and each phone is told its own");
  check(heard.every(({ msg }) => msg.m !== "f" && !msg.ev?.length && !msg.mv?.length && !msg.seed) && seen.every(({ state }) => state.rng === 0 && state.points.every((p) => !p)), "no input, coming or going, seed, chance or score is sent while it runs");
  const sorts = [...new Set(heard.map(({ msg }) => msg.m))].sort().join();
  check(sorts === "start,t,v,wait,you", `only these are sent before the end: ${sorts}`);
  const pictures = (to: number): number[] => said.filter((s) => s.to === to && s.body.includes('"m":"v"')).map((s) => s.ms);
  const gaps = (to: number): number => Math.max(...pictures(to).slice(1, 40).map((ms, i) => ms - pictures(to)[i]!));
  check(gaps(-1) < 250, `a picture comes at least every ${gaps(-1)} ms`);
  const phone = new CrowdPhone(hallGame);
  phone.hello("x", 0);
  const start = { v: 1, m: "start", g: 1, e: 1, seat: 0, playing: true, seed: 0, setup: m.setup, at: 0, tick: 0, thr: 0, ev: [], mv: [], seq: 0, now: 0 };
  const picture = (tick: number) => ({ ...replay.state, tick });
  phone.receive(JSON.stringify({ ...start, state: picture(0) }), 0);
  for (const tick of [6, 12, 11]) phone.receive(JSON.stringify({ v: 1, m: "v", g: 1, state: picture(tick), ack: 0, playing: true, now: tick * 16 }), tick * 16);
  const between = phone.between(9)!;
  check(between[0].tick === 6 && between[1].tick === 12 && between[2] === 0.5 && phone.settled!.tick === 12, "a phone draws between two pictures, and an old one changes nothing");
}
check.report();
