/**
 * The standard proof of a live game (docs/live/server-plan.md, "How to add a game"): give it the game and a bot, and it
 * plays full matches through the real server and phone code on good and bad lines. A game's own check calls it once and
 * then tests its own rules. Not a check itself.
 *
 *   const check = checker("live-puckrush-check");
 *   await proveFieldGame(check, { game: puckRushLiveGame, bot: (seat, seed) => new PuckBot(seat, seed) });
 *   check.report();
 *
 * What it proves: both phones, the server's stored row and the replay agree on one record, whatever the lines do;
 * neither phone's settled game ever differs; no score a phone showed is ever undone; every number is whole; scores are 0 to 200, the
 * winner's never the lower; tampered
 * times and values, dropped phones, restarts, leaving, no-shows and watching all end as the framework says.
 */
import { FIELD_SETUP, fieldResult, type FieldGame, type FieldResult, type FieldSetup } from "../src/lib/live/field/game";
import { FIELD_AWAY_MS, FIELD_WAIT_MS } from "../src/lib/live/field/protocol";
import { decodeFieldRecord, replayFieldRecord } from "../src/lib/live/field/record";
import { liveScores } from "../src/lib/live/field/round";
import { playSim, type Link, type SimBot, type SimMatch, type SimResult } from "./live-field-sim";

export interface Checker {
  (ok: boolean, message: string): void;
  /** A line printed with the result. */
  note(line: string): void;
  /** Prints the outcome; exits 1 on any failure. */
  report(): void;
}

export function checker(name: string): Checker {
  const failures: string[] = [];
  const notes: string[] = [];
  let passes = 0;
  const check = ((ok, message) => {
    if (ok) passes++;
    else failures.push(message);
  }) as Checker;
  check.note = (line) => void notes.push(line);
  check.report = () => {
    for (const n of notes) console.log(`  ${n}`);
    if (failures.length) {
      for (const f of failures) console.error(`  FAIL ${f}`);
      console.error(`${name}: FAIL (${failures.length} of ${passes + failures.length})`);
      process.exit(1);
    }
    console.log(`${name}: PASS (${passes} assertions)`);
  };
  return check;
}

export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export interface Proof<S extends { tick: number }> {
  game: FieldGame<S>;
  /** A new scripted player. `seed` differs from match to match, and a match on the same seed must play the same. */
  bot: (seat: 0 | 1, seed: number) => SimBot<S>;
  setup?: FieldSetup;
  /** The server ms the drops and restarts come at (default 12 s in): a match must still be on 30 s after it. */
  at?: number;
}

/** What every finished match must be, whatever happened to it. `told`: the seats still there at the end. */
export function proveMatch<S extends { tick: number }>(check: Checker, name: string, game: FieldGame<S>, setup: FieldSetup, r: SimResult<S>, told: readonly number[] = [0, 1]): void {
  const { done, seed } = r.row;
  if (!done?.record || !done.result) return check(false, `${name}: the match was stored`);
  const replay = replayFieldRecord(game, seed, setup, done.record);
  check(!replay.flagged, `${name}: the record replays as stored (${replay.reason ?? "ok"})`);
  check(same(replay.result, done.result), `${name}: the stored result is the replay's`);
  const scores = [0, 1].map((seat) => game.score(replay.result, seat));
  check(scores.every((s) => Number.isInteger(s) && s >= 0 && s <= 200), `${name}: scores are whole and 0 to 200 (${scores.join()})`);
  for (const seat of told) {
    const phone = r.phones[seat]!;
    check(phone.done?.record === done.record && same(phone.done.result, done.result), `${name}: seat ${seat}'s phone was told the stored record`);
    check(phone.desyncs === 0, `${name}: seat ${seat}'s settled game never differed (${phone.desyncs})`);
    check(r.undone[seat] === 0, `${name}: seat ${seat} never showed a score that was undone (${r.undone[seat]})`);
  }
}

const line = (ms: number, jitter: number): Link => ({ ms, jitter, stallEvery: 150, stallMs: 300 });
const GOOD: [Link, Link] = [line(20, 5), line(30, 5)];

export async function proveFieldGame<S extends { tick: number }>(check: Checker, { game, bot, setup = FIELD_SETUP, at = 12_000 }: Proof<S>): Promise<void> {
  const play = (seed: number, more: Partial<SimMatch<S>> = {}): Promise<SimResult<S>> => playSim({ game, bots: [bot(0, seed), bot(1, seed + 1000)], seed, links: GOOD, setup, ...more });
  const id = `${game.id}@${game.rev}`;

  let most = { in: 0, rows: 0, ms: 0, chars: 0 };
  for (const [rtt, jitter, seed] of [[10, 1, 11], [80, 10, 12], [150, 20, 13], [240, 40, 14]] as const) {
    // One match has one line far worse than the other.
    const links: [Link, Link] = [line(rtt / 2, jitter), seed === 12 ? line(110, 30) : line(rtt / 2, jitter)];
    const r = await play(seed, { links });
    proveMatch(check, `${id} on ${rtt} ms`, game, setup, r);
    if (rtt === 80) check(r.row.done?.record === (await play(seed, { links })).row.done?.record, `${id}: the same players on the same lines store the same record`);
    most = { in: Math.max(most.in, r.counts.in), rows: Math.max(most.rows, r.store.saves + 2 + r.counts.alarms), ms: Math.max(most.ms, r.counts.ms), chars: Math.max(most.chars, r.row.done?.record?.length ?? 0) };
    if (rtt !== 10 || !r.row.done?.record) continue;
    // Whole numbers at every tick, on a real match's inputs.
    const logs = decodeFieldRecord(r.row.done.record, game.seats).logs.map((log) => new Map(log.map((e) => [e.t, e])));
    let s = game.init(seed, setup);
    let whole = true;
    // Ended there, or by either player leaving there: the winner has the higher of the two scores, the loser the lower.
    const wrong: string[] = [];
    const swapped = (result: FieldResult): void => {
      const own = [game.score(result, 0), game.score(result, 1)] as const;
      const got = liveScores(game, result);
      const want = result.winner === null ? [...own] : result.winner === 0 ? [Math.max(...own), Math.min(...own)] : [Math.min(...own), Math.max(...own)];
      if (!same(got, want)) wrong.push(`tick ${result.endTick}, won by ${result.winner}: ${own.join("-")} became ${got.join("-")}`);
    };
    while (!game.isOver(s)) {
      if (s.tick % 60 === 0) for (const left of [[0], [1], []]) swapped(fieldResult(game, s, left));
      s = game.step(s, logs.map((m) => m.get(s.tick + 1) ?? null));
      whole &&= game.sums(s).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    }
    swapped(fieldResult(game, s, []));
    check(wrong.length === 0, `${id}: wherever a match ends, the winner takes the higher score (${wrong[0] ?? "ok"})`);
    check(whole, `${id}: every number that decides play is whole`);
    check(s.tick <= game.runTicks, `${id}: a match ends by its longest time`);
  }

  for (const [name, shift] of [["backdated a second", -60], ["dated a second ahead", 60]] as const) {
    const r = await play(21, { tamper: (seat, msg) => (seat === 0 && msg.m === "in" ? { ...msg, ev: msg.ev.map(([t, ...rest]) => [Math.max(0, t + shift), ...rest]) } : msg) });
    proveMatch(check, `${id}, inputs ${name}`, game, setup, r);
  }
  const wild = await play(22, { tamper: (seat, msg) => (seat === 1 && msg.m === "in" ? { ...msg, ev: msg.ev.map(([t, k, a]) => [t, k, a * 1000 - 500, 999_999, -999_999, 7]) } : msg) });
  proveMatch(check, `${id}, inputs far out of range`, game, setup, wild);

  const drops = await play(31, { watchAt: 5_000, events: [{ at, seat: 1, forMs: 2_500 }, { at: at + 9_000, seat: 0, forMs: 900 }, { at: at + 9_400, seat: 1, forMs: 900 }] });
  proveMatch(check, `${id}, three dropped connections`, game, setup, drops);
  check(drops.counts.joins === 5 && drops.row.done?.result?.left.length === 0, `${id}, three dropped connections: each came back and nobody forfeited`);
  const w = drops.watcher!;
  check(w.done?.record === drops.row.done?.record && w.desyncs === 0 && w.seat === -1, `${id}: someone watching saw the same match (${w.desyncs})`);

  const restart = await play(32, { events: [{ at, forMs: 1_500 }, { at: at + 11_000, forMs: 700 }] });
  proveMatch(check, `${id}, two server restarts`, game, setup, restart);
  check(restart.counts.joins === 6 && restart.row.done?.result?.left.length === 0, `${id}, two server restarts: both came back both times`);

  const gone = await play(33, { events: [{ at, seat: 0, forMs: 500_000 }] });
  proveMatch(check, `${id}, one player gone`, game, setup, gone, [1]);
  check(same(gone.row.done?.result?.left, [0]) && gone.row.done?.result?.winner === 1, `${id}, one player gone: the other wins`);
  check(gone.counts.ms >= at + FIELD_AWAY_MS - 200 && gone.counts.ms <= at + FIELD_AWAY_MS + 1_000, `${id}, one player gone: after ten seconds (${gone.counts.ms - at} ms)`);
  const both = await play(34, { events: [{ at, seat: 0, forMs: 500_000 }, { at: at + 100, seat: 1, forMs: 500_000 }] });
  proveMatch(check, `${id}, both gone`, game, setup, both, []);
  check(same(both.row.done?.result?.left, [0, 1]), `${id}, both gone: the match ends by itself, as it stood`);

  const friendly = await play(35, { absent: 1 });
  check(friendly.row.done?.record === null && friendly.phones[0].done?.record === null, `${id}, a no-show in a friendly match: no match, and the other is told`);
  check(friendly.counts.ms >= FIELD_WAIT_MS && friendly.counts.ms < FIELD_WAIT_MS + 1_000, `${id}, a no-show: after the wait (${friendly.counts.ms} ms)`);
  const ranked = await play(36, { absent: 1, ranked: true });
  proveMatch(check, `${id}, a no-show in a ranked match`, game, setup, ranked, [0]);
  check(ranked.row.done?.result?.winner === 0 && ranked.row.done.result.endTick === 0, `${id}, a no-show in a ranked match: the player who came wins`);

  check.note(`${id}: at most ${most.in} messages in (${Math.ceil(most.in / 20 + 2 + most.ms / 10_000)} billed requests), ${most.rows} rows, ${(most.ms / 1000).toFixed(1)} s, record ${most.chars} characters`);
}
