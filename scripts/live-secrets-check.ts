/**
 * live-secrets-check (docs/live/server-plan.md section 22): what one player knows and the others must not. (live-secret-check
 * is another thing: that nobody hears of a rival's input early.) A whole room's is live-secrets-room-check.
 *
 *  1. The drawing: SHA-256 and HMAC the same as the runtime's, every face as likely as the next over a million dice, a pack
 *     with no number twice, and nothing to be had from the seed, the ticket or one's own dice.
 *  2. Two players at cups (live-secrets-toys.ts), on good and bad lines: every message is read, each seat and the server are
 *     dropped in every part of a hand, and the record replays.
 *  3. The other's dice changed and nothing else: this phone's messages stay the same, byte for byte, until they open.
 *  4. Storing a match: the app draws every opened die again and holds the match back if one differs.
 *  5. Games without secrets send and store exactly what they did before there were any.
 *
 *   bun scripts/live-secrets-check.ts
 */
import { createHash, createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { storeLiveMatch } from "../src/lib/live/field/settle.server";
import { storeCrowdMatch } from "../src/lib/live/crowd/settle.server";
import type { AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { FIELD_SETUP, type AnyFieldGame, type FieldGame } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { hmacSha256, SecretDraw, sha256, type SecretTerms } from "../src/lib/live/match/draw";
import { decodeOpenings, encodeOpenings, type SecretAsk } from "../src/lib/live/match/secrets";
import type { Db } from "../src/lib/data/db.server";
import { crowdTicket, playCrowd, type SimCrowd } from "./live-crowd-sim";
import { ScrambleBot, scrambleGame } from "./live-crowd-toy";
import { checker, proveMatch, same } from "./live-field-prove";
import { playSim, SIM_ROOM, SIM_SECRET, simTicket, type Link, type SimMatch, type SimResult } from "./live-field-sim";
import { DigitBot, SlideBot, toyBoards, toyTurns } from "./live-field-toys";
import { CupsBot, cupsForRoom, cupsForTwo, PAUSE, type Cups } from "./live-secrets-toys";

const check = checker("live-secrets-check");
const hex = (bytes: Uint8Array): string => Buffer.from(bytes).toString("hex");
const text = (s: string): Uint8Array => new TextEncoder().encode(s);
const TERMS: SecretTerms = { room: SIM_ROOM, gi: 0, round: 1, game: "toycups", rev: 1, seed: 7 };
const key = (over: Partial<SecretTerms> = {}, secret = SIM_SECRET): SecretDraw => new SecretDraw(secret, { ...TERMS, ...over });
const MANY = 0x7fffffff;

/* 1. The drawing */
{
  const bytes = (n: number): Uint8Array => Uint8Array.from({ length: n }, (_, i) => (i * 167 + n) & 255);
  check(Array.from({ length: 400 }, (_, n) => n).every((n) => hex(sha256(bytes(n))) === createHash("sha256").update(bytes(n)).digest("hex")), "SHA-256 is the runtime's own, at every length to 400");
  check([1, 31, 32, 63, 64, 65, 200].every((k) => ["", "a", "é".repeat(90)].every((m) => hex(hmacSha256(bytes(k), m)) === createHmac("sha256", bytes(k)).update(m).digest("hex"))), "and so is HMAC, with short keys and long");
  const named = createHmac("sha256", text(SIM_SECRET)).update(`joulz-live-secret-1|${SIM_ROOM}|0|1|toycups|1|7`).digest();
  const byHand = (hand: number, seat: number, die: number): number => {
    for (let go = 0; ; go++) for (const b of createHmac("sha256", named).update(`${hand}.${seat}.${die}.6.${go}`).digest()) if (b < 252) return b % 6;
  };
  check([0, 1, 2, 3].every((hand) => same(key().draw({ hand, seat: 3, n: 5, of: 6 }), [0, 1, 2, 3, 4].map((die) => byHand(hand, 3, die)))), "a die is the HMAC it is said to be, drawn again at 252 and over");

  const faces = Array<number>(6).fill(0);
  const draw = key();
  const N = 1_000_000;
  let pairs = 0;
  for (let hand = 0; hand < N / 20; hand++) {
    const dice = [0, 1, 2, 3].map((seat) => draw.draw({ hand, seat, n: 5, of: 6 }));
    for (const d of dice.flat()) faces[d]!++;
    if (dice[0]![0] === dice[1]![0]) pairs++;
  }
  const chi = faces.reduce((a, f) => a + (f - N / 6) ** 2 / (N / 6), 0);
  check(chi < 25, `each face as often as the others over a million dice (${faces.join(", ")}; chi-square ${chi.toFixed(1)}, 25 would be one in 7,000)`);
  check(Math.abs(pairs / (N / 20) - 1 / 6) < 0.008, `the next player's die says nothing of mine: level ${((pairs * 2_000) / N).toFixed(1)} times in a hundred`);

  // The cheat knows the seed, the ticket and its own dice, and not the key: no guess of its own does better than chance.
  const truth = Array.from({ length: 3_000 }, (_, hand) => draw.draw({ hand, seat: 1, n: 1, of: 6 })[0]!);
  const guess = (name: string, d: SecretDraw, more: Partial<SecretAsk> = {}): void => {
    const right = truth.filter((v, hand) => d.draw({ hand, seat: 1, n: 1, of: 6, ...more })[0] === v).length;
    check(right < 600, `guessing from ${name} is right ${right} times in 3,000, and chance is 500`);
  };
  guess("the seed and the ticket", key({}, "0".repeat(32)));
  guess("its own dice", draw, { seat: 0 });
  guess("the match before", key({ round: 2 }));
  guess("the same seed in another room", key({ room: SIM_ROOM.replace("3f", "4f") }));
  const ticket = await simTicket({ type: "toycups", rev: 1, seed: 7 });
  const crowd = await crowdTicket(cupsForRoom(), 7, { level: "normal", deal: [] }, {});
  check([ticket, crowd].every((t) => !t.includes(hex(named)) && !Buffer.from(t.split(".").slice(0, 2).join("."), "base64url").includes(named)), "no ticket holds the match key");

  const pack = Array.from({ length: 16 }, (_, seat) => draw.draw({ hand: 0, seat, n: 3, of: 52, pack: true })).flat();
  check(new Set(pack).size === 48 && pack.every((c) => c >= 0 && c < 52), "a pack deals no card twice");
  const where = Array<number>(24).fill(0);
  for (let hand = 0; hand < 24_000; hand++) where[draw.draw({ hand, seat: 5, n: 1, of: 24, pack: true })[0]!]!++;
  check(where.every((w) => w > 850 && w < 1_150), `and every card is as likely in every place (${Math.min(...where)} to ${Math.max(...where)} of 1,000)`);
  check(draw.draw({ hand: 1, seat: 2, n: 200, of: MANY }).every((v) => v >= 0 && v < MANY), "wide numbers too");
  const throws = (run: () => unknown): boolean => {
    try {
      run();
      return false;
    } catch {
      return true;
    }
  };
  check(throws(() => key({}, "short")) && throws(() => draw.draw({ hand: 0, seat: 9, n: 3, of: 24, pack: true })), "no key, or too small a pack, is refused");
  for (const o of [[], [[[1, 2], [3]], [[4]]], [[[0]]]]) check(same(decodeOpenings(encodeOpenings(o)), o), `openings are read back as written (${JSON.stringify(o)})`);
}

/* 2. Two players */
const line = (ms: number): Link => ({ ms, jitter: 8, stallEvery: 150, stallMs: 300 });
interface Said { to: number; body: string; ms: number }
interface Played { r: SimResult<Cups>; said: Said[]; bots: [CupsBot, CupsBot]; game: FieldGame<Cups> }
async function play(seed: number, more: Partial<SimMatch<Cups>> = {}): Promise<Played> {
  const game = more.game ?? cupsForTwo(MANY);
  const bots: [CupsBot, CupsBot] = [new CupsBot(new FieldPhone(game), seed * 9), new CupsBot(new FieldPhone(game), seed * 9 + 1)];
  const said: Said[] = [];
  const as = bots.map((b) => ({ phone: b.phone, frame: (now: number) => b.frame(now) })) as unknown as SimMatch<Cups>["bots"];
  return { r: await playSim({ game, bots: as, seed, links: [line(20), line(45)], watchAt: 1_500, tap: (to, body, ms) => said.push({ to, body, ms }), ...more }), said, bots, game };
}
function prove(name: string, { r, said, bots, game }: Played): void {
  proveMatch(check, name, game, FIELD_SETUP, r);
  if (!r.row.done?.record) return;
  const replay = replayFieldRecord(game, r.row.seed, r.row.setup, r.row.done.record);
  const draw = key({ seed: r.row.seed });
  check(replay.revealed.length >= 3 && draw.drew(replay.revealed), `${name}: what opened is what the key draws (${replay.revealed.length} hands)`);
  check(!key({ seed: r.row.seed }, `${SIM_SECRET}x`).drew(replay.revealed), `${name}: another key draws something else`);
  const opened = new Map((r.row.opened ?? []).map(([t], hand) => [hand, t]));
  let leaks = 0;
  let owned = 0;
  for (let hand = 0; hand < 6; hand++)
    for (const seat of [0, 1]) {
      const texts = draw.draw({ hand, seat, n: 3, of: MANY }).map(String);
      for (const { to, body } of said) {
        if (!texts.some((t) => body.includes(t))) continue;
        const msg = JSON.parse(body) as { m: string; thr?: number };
        if (msg.m === "own") to === seat ? owned++ : leaks++;
        else if (msg.m === "done" ? !opened.has(hand) : (msg.thr ?? 0) < (opened.get(hand) ?? Infinity)) leaks++;
      }
      if (opened.has(hand) && bots[seat]!.own.get(hand) !== texts.join()) leaks++;
    }
  check(leaks === 0 && owned > 0, `${name}: each had their own dice, and no other die before it opened (${leaks} wrong in ${said.length} messages)`);
  check(bots.every((b) => !b.changed) && said.every(({ to, body }) => to >= 0 || !body.includes('"m":"own"')), `${name}: nobody's own dice changed, and whoever watches is told of none`);
}
const plain = await play(7);
prove("two players", plain);
check((await play(7)).r.row.done?.record === plain.r.row.done?.record, "the same players on the same lines store the same record");
prove("a slow line", await play(8, { links: [line(120), line(15)] }));
{
  // Every tick again, to know when each part of the second hand was.
  const { r, game } = plain;
  const logs = r.row.logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const opened = new Map(r.row.opened);
  const at = new Map<string, number>();
  for (let s = game.init(7, FIELD_SETUP); !game.isOver(s); s = game.step(s, logs.map((l) => l.get(s.tick + 1) ?? null), opened.get(s.tick + 1) ?? null)) {
    const part = s.hand !== 1 ? "" : s.phase === "play" && s.bid ? "bid" : s.phase;
    if (part && !at.has(part)) at.set(part, s.tick);
    if (s.phase === "shown" && s.tick === s.since) check(opened.has(s.tick), "the cups come off on the tick they are told");
  }
  const start = r.row.clock!.at - 1_800_000_000_000;
  const ms = (part: string, more: number): number => Math.round(start + (at.get(part)! * 1000) / 60) + more;
  const parts = { "before the first bid": ms("play", 300), "with a bid standing": ms("bid", 300), "after the call": ms("called", 400), "as the cups come off": ms("shown", -40), "with the cups off": ms("shown", 500) };
  await Promise.all(Object.entries(parts).flatMap(([part, when]) => [0, 1, undefined].map(async (seat) => prove(`${seat === undefined ? "the server" : `seat ${seat + 1}`} drops ${part}`, await play(7, { events: [{ at: when, ...(seat === undefined ? {} : { seat }), forMs: 1_200 }] })))));
}

/* 3. The other's dice changed, and nothing else */
{
  const game = cupsForTwo(MANY);
  const other = (asks: readonly SecretAsk[]): SecretAsk[] => asks.map((a) => (a.seat === 1 ? { ...a, hand: a.hand + 1_000 } : a));
  const swapped: typeof game = { ...game, secrets: { held: (s) => other(game.secrets!.held(s)), opens: (s) => other(game.secrets!.opens(s)) } };
  const [a, b] = [plain, await play(7, { game: swapped })];
  const until = Math.min(...[a, b].map((p) => p.said.find(({ body }) => body.includes('"op":'))!.ms));
  const heard = (p: Played, to: number): string[] => p.said.filter((s) => s.to === to && s.ms < until).map((s) => `${s.ms} ${s.body}`);
  for (const to of [0, -1]) check(heard(a, to).length > 20 && same(heard(a, to), heard(b, to)), `seat 2's dice changed: ${to < 0 ? "whoever watches" : "seat 1"} hears the same, at the same moment, byte for byte, until the cups come off (${heard(a, to).length} messages)`);
  check(!same(heard(a, 1), heard(b, 1)), "and seat 2 itself hears other dice");
}

/* 4. Stored: a database that only says what it is asked, and writes down what it is told to keep */
{
  const wrote: string[] = [];
  const db = (rows: Record<string, unknown>): Db => {
    const chain = (data: unknown): unknown => new Proxy(() => undefined, { get: (_, k) => (k === "then" ? (done: (v: unknown) => void) => done({ data, error: null }) : () => chain(data)) });
    return { from: (table: string) => chain(rows[table] ?? null), rpc: (name: string, args: unknown) => (wrote.push(JSON.stringify([name, args])), chain("stored")) } as unknown as Db;
  };
  const players = [1, 2, 3, 4].map((player_slot) => ({ player_slot, user_id: `u${player_slot}`, status: "active" }));
  const room = (stamp: object) => ({ id: SIM_ROOM, status: "in_progress", current_round: 1, phase: "puzzle", phase_started_at: new Date().toISOString(), tournament_history: [], puzzles_public: [{ type: "rally", seed: 7, timeLimitMs: 120_000, ...stamp }] });
  const note = (v: { stored: boolean; why?: string }): string => (v.stored ? "stored" : (v.why ?? "?"));

  const two = plain.r.row;
  const body = { v: 1 as const, kind: "field" as const, at: Date.now(), room: SIM_ROOM, gi: 0, round: 1, slots: [1, 2], game: "toycups", rev: 1, seed: 7, setup: two.setup, ranked: false, record: two.done!.record, result: two.done!.result };
  const store = (secret: string, record = body.record) => storeLiveMatch(db({ duels: room({ liveField: { id: "toycups", rev: 1 } }), duel_secrets: { puzzles_private: [{}] }, duel_players: players }), { ...body, record } as never, () => plain.game as unknown as AnyFieldGame, Date.now(), secret);
  const good = await store(SIM_SECRET);
  check(wrote.length > 0 && wrote.some((w) => w.includes(two.done!.record!.slice(0, 200))), `two players' match is stored (${note(good)})`);
  wrote.length = 0;
  const wrong = await store(`${SIM_SECRET}x`);
  check(!wrong.stored && wrong.final === true && note(wrong) === "other secrets than the key draws" && !wrote.length, `with dice the key doesn't draw it is held back, and nothing is written (${note(wrong)})`);

  const game = cupsForRoom(6);
  const bots = [0, 1, 2].map((seat) => new CupsBot(new CrowdPhone(game), 70 + seat));
  const played = await playCrowd({ game, setup: { level: "normal", deal: [] }, seed: 7, bots, links: [line(20), line(30), line(40)] });
  const { done, setup } = played.row;
  const said = { v: 1 as const, kind: "crowd" as const, at: Date.now(), room: SIM_ROOM, gi: 0, round: 1, game: "toytable", rev: 1, seed: 7, setup, record: done!.record };
  const app = { game: game as unknown as AnyCrowdGame, deal: () => ({ seed: 7, deal: [] }), grade: () => ({ isCorrect: true, score: 100, storedMs: 1_000, answer: "x", extra: {} }) };
  const keep = (secret: string) => storeCrowdMatch(db({ duels: room({ crowdField: { id: "toytable", rev: 1 } }), duel_secrets: { puzzles_private: [{}] }, duel_players: players }), said as never, () => app as never, Date.now(), secret);
  const kept = await keep(SIM_SECRET);
  check(wrote.length > 0, `a room's match is stored (${note(kept)})`);
  wrote.length = 0;
  const refused = await keep(`${SIM_SECRET}x`);
  check(!refused.stored && refused.final === true && note(refused) === "other secrets than the key draws" && !wrote.length, `and held back when its dice differ (${note(refused)})`);
}

/* 5. Games without secrets, as they were: every message to every screen and the stored record, before and after */
{
  const digest = (said: readonly Said[], record: string | null | undefined): string => createHash("sha256").update(said.map((s) => `${s.to} ${s.ms} ${s.body}`).join("\n")).update(record ?? "").digest("hex").slice(0, 24);
  const two = async (m: Omit<SimMatch<never>, "tap">): Promise<string> => {
    const said: Said[] = [];
    const r = await playSim({ ...m, tap: (to, body, ms) => said.push({ to, body, ms }) });
    return digest(said, r.row.done?.record);
  };
  const common = { links: [line(20), line(45)], watchAt: 1_500, events: [{ at: 9_000, seat: 1, forMs: 900 }, { at: 15_000, forMs: 700 }] };
  const said: Said[] = [];
  const room: SimCrowd<never> = { game: scrambleGame, setup: { level: "normal", deal: [] }, seed: 41, bots: [0, 1, 2, 3, 4].map((i) => new ScrambleBot(500 + i)), links: [0, 1, 2, 3, 4].map((i) => line(15 + i * 12)), tvAt: 1_000, events: [{ at: 9_000, seat: 1, forMs: 12_000 }, { at: 24_000, forMs: 700 }], tap: (to: number, body: string, ms: number) => said.push({ to, body, ms }) } as never;
  const r = await playCrowd(room);
  const now = {
    boards: await two({ game: toyBoards, bots: [new DigitBot(5), new DigitBot(6)], seed: 5, ...common } as never),
    turns: await two({ game: toyTurns, bots: [new SlideBot(5), new SlideBot(6)], seed: 5, ...common } as never),
    room: digest(said, r.row.done?.record),
  };
  // Taken on 2 January 2027 from the code as it stood the commit before (7fd8a2f13).
  const BEFORE = { boards: "3c7a3d08c20f31de6371e864", turns: "d5dce3a10c6feaf3cc6c833a", room: "f9e3a8b15a3d4d13aa452928" };
  check(same(now, BEFORE), `games without secrets send and store what they always did (${JSON.stringify(now)})`);
}

/* The drawing is the server's alone: nothing a phone loads may reach it. */
{
  const root = join(import.meta.dir, "../src");
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : []));
  const users = files(root).filter((f) => /from "[^"]*match\/draw"|from "\.\/draw"/.test(readFileSync(f, "utf8"))).map((f) => f.slice(root.length + 1)).filter((f) => f.startsWith("lib/live/")).sort();
  check(same(users, ["lib/live/crowd/host.ts", "lib/live/crowd/settle.server.ts", "lib/live/field/host.ts", "lib/live/field/settle.server.ts"]), `only the two servers and the two places that store a match draw (${users.join(", ")})`);
  check(!/draw"/.test(readFileSync(join(root, "lib/live/field/phone.ts"), "utf8") + readFileSync(join(root, "lib/live/crowd/phone.ts"), "utf8") + readFileSync(join(root, "lib/live/match/secrets.ts"), "utf8").replace(/\/\*\*[\s\S]*?\*\//g, "")), "and no phone does");
}
check.note(`the cups come off ${PAUSE} ticks after a call`);
check.report();
