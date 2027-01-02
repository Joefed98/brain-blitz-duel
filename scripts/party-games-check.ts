/**
 * party-games-check (docs/live/party-games.md): every TV party game's rules, and whole rooms of it through the live server's own
 * code on a simulated network. For each game:
 *
 *  1. Its sim is one the server can keep: whole numbers, nothing it is given is changed, and a state put away and read back plays
 *     on the same.
 *  2. A score is its parts, which come to 200 at the most; places follow the scores; the main app stores the same numbers.
 *  3. Rooms of 3, 8 and 16: everybody, and a TV, is told one record that replays, with nothing shown that was not so; through a
 *     line that drops and comes back, one gone long enough to lose its seat and have it again, a phone far too slow, a player who
 *     comes late and a restart of the server.
 *  4. Skill tells: over many matches the best player does better than the worst at every size, and nobody always wins. In the one
 *     game signed as pure luck (Going Up), neither comes out far ahead.
 *  5. A silent phone's player looks after itself and never scores more than a real one would; rubbish on the pad breaks nothing.
 *
 *   bun scripts/party-games-check.ts [game…] [--part=k/n]
 */
import { CROWD_SEATS, decodeCrowdRecord, replayCrowdRecord } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import type { PartyState } from "../src/lib/live/games/party/kit";
import { PARTY_GAMES, PARTY_TYPES, type PartyType } from "../src/lib/party/catalogue";
import { partyPuzzle } from "../src/lib/party/rounds";
import { PartyBot } from "./party/bot";
import { GAMES } from "./party/games";
import { playSim, SETUP } from "./party/play";
import { playCrowd, proveCrowd, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { simRandom } from "./live-field-sim";
import { partOf } from "./party/parts";

const check = checker("party-games-check");
const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith("--"));
if (named.some((t) => !(PARTY_TYPES as string[]).includes(t))) throw new Error(`no such party game: ${named.join(", ")}`);
const games = partOf(named.length ? PARTY_TYPES.filter((t) => named.includes(t)) : [...PARTY_TYPES], args);

const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isSafeInteger(v) : v === null || typeof v === "string" || typeof v === "boolean" ? true : Object.values(v as object).every(whole));
const frozen = <T>(v: T): T => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    Object.freeze(v);
    Object.values(v).forEach(frozen);
  }
  return v;
};

function rules(type: PartyType): void {
  const { game, play, luck = false } = GAMES[type]!;
  // Put away and read back at every tick, frozen: as the server keeps it between two wakes.
  const below = simRandom(5);
  let [a, b] = [game.init(11, SETUP), game.init(11, SETUP)];
  let [ok, clean] = [true, true];
  for (let t = 1; t <= 2_400 && !game.isOver(a); t++) {
    const inputs = Array.from({ length: CROWD_SEATS }, (_, i) => (i < 9 && below(7) === 0 ? { t, k: 1, a: below(33) - 16, b: below(33) - 16, c: below(2), d: below(64) } : null));
    const turn = { inputs, enter: t === 1 ? [0, 1, 2, 3, 4, 5, 6, 7] : t === 300 ? [8] : t === 900 ? [3] : [], leave: t === 600 ? [3] : t === 700 ? [5] : [] };
    a = game.step(frozen(a), turn);
    b = JSON.parse(JSON.stringify(game.step(JSON.parse(JSON.stringify(b)) as PartyState, turn))) as PartyState;
    ok &&= same(game.sums(a), game.sums(b)) && game.sums(a).every(Number.isSafeInteger);
    if (t % 50 === 0) clean &&= whole(a);
  }
  check(ok && same(a, b), `${type}: a state put away and read back plays on the same, with rubbish on every pad`);
  check(clean, `${type}: whole numbers only`);

  const most = game.parts(a, 0).reduce((sum, p) => sum + p.most, 0);
  check(most === 200, `${type}: the parts of a score come to 200 (${most})`);

  for (const seats of [3, 8, 16]) {
    const times = 14;
    let [strong, weak, wins, over, odd, spread] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < times; i++) {
      const skills = Array.from({ length: seats }, (_, k) => (k === i % seats ? 1 : k === (i + 1) % seats ? 0.05 : 0.55));
      const { state } = playSim(game, play, { seats, seed: 400 + i * 131, skills });
      const { points, places } = game.standing(state);
      for (let s = 0; s < seats; s++) {
        const parts = game.parts(state, s);
        if (points[s] !== parts.reduce((sum, p) => sum + p.points, 0) || points[s]! > 200 || parts.some((p) => p.points < 0 || p.points > p.most)) over++;
        if (places[s] !== 1 + points.slice(0, seats).filter((p) => p > points[s]!).length) odd++;
      }
      strong += (places[i % seats]! - 1) / (seats - 1);
      weak += (places[(i + 1) % seats]! - 1) / (seats - 1);
      wins += places[i % seats] === 1 ? 1 : 0;
      spread += Math.max(...points.slice(0, seats)) - Math.min(...points.slice(0, seats));
    }
    check(!over, `${type}, ${seats} players: every score is its parts, and no more than 200 (${over})`);
    check(!odd, `${type}, ${seats} players: places follow the scores (${odd})`);
    if (luck) check(Math.abs(strong - weak) / times < 0.55, `${type}, ${seats} players: luck decides, as signed: how well they play doesn’t (${(strong / times).toFixed(2)} and ${(weak / times).toFixed(2)})`);
    else check(strong / times + 0.1 < weak / times, `${type}, ${seats} players: skill tells (the best at ${(strong / times).toFixed(2)}, the worst at ${(weak / times).toFixed(2)}; 0 is first and 1 last)`);
    check(wins < times, `${type}, ${seats} players: the best doesn't always win (${wins} of ${times})`);
    check.note(`${type}, ${seats} players: the best came ${(strong / times).toFixed(2)} and the worst ${(weak / times).toFixed(2)} (0 first, 1 last); first beat last by ${Math.round(spread / times)} points`);
  }
  // One phone dead from a second in: its player is not stuck, and it is no way to win.
  const idle = [1, 2, 3, 4, 5, 6].map((seed) => game.standing(playSim(game, play, { seats: 8, seed: seed * 53, quiet: [2, 60, 1e9] }).state).places[2]!);
  check(idle.reduce((x, y) => x + y, 0) / idle.length > 4, `${type}: a silent phone is no way to win (places ${idle.join()})`);
}

async function rooms(type: PartyType): Promise<void> {
  const { game } = GAMES[type]!;
  const app = crowdAppGameFor(game.id, game.rev)!;
  check(!!app, `${type}: the main app knows ${game.id}@${game.rev}`);
  for (const [k, seats] of [3, 8, 16].entries()) {
    const puzzle = dealtCrowd(partyPuzzle(type, 900 + k) as never, game as never, 1);
    const dealt = app.deal(puzzle)!;
    const slow = seats - 1;
    const late = seats === 16 ? 14 : -1;
    const bots = Array.from({ length: seats }, (_, i) => new PartyBot(type, i, 40 + k, 0.3 + ((i * 7) % 8) / 12, i === slow ? 420 : 0));
    const m: SimCrowd<PartyState> = {
      game, setup: { ...SETUP, deal: dealt.deal }, seed: dealt.seed, bots,
      links: bots.map((_, i) => (i === slow ? { ms: 190, jitter: 160 } : { ms: 20 + i * 4, jitter: 12 })),
      tvAt: 2_500,
      ...(late >= 0 ? { arrive: bots.map((_, i) => (i === late ? 34_000 : i * 90)), newcomers: [late] } : {}),
      events: [
        { at: 21_000, seat: 1, forMs: 3_500 },
        ...(seats > 3 ? [{ at: 30_000, seat: 2, forMs: 15_000 }, { at: 52_000, forMs: 1_200 }, { at: 60_000, tv: true, forMs: 2_000 }] : []),
      ],
    };
    const r = await playCrowd(m);
    proveCrowd(check, `${type}, ${seats} players`, m, r);
    const { done } = r.row;
    if (!done?.record) continue;
    const replay = replayCrowdRecord(game, dealt.seed, m.setup, done.record);
    const logs = decodeCrowdRecord(done.record, game.runTicks).logs;
    check(done.result!.seats.length === seats, `${type}, ${seats} players: all of them are in the result (${done.result!.seats.length})`);
    check(logs[slow]!.length > 20, `${type}, ${seats} players: the slow phone's pad counted (${logs[slow]!.length} times)`);
    check((replay.state as PartyState).seats[1]!.here === 1 && logs[1]!.some((e) => e.t > 2_200), `${type}, ${seats} players: whoever dropped was back with the controls`);
    const graded = done.result!.seats.map((seat) => app.grade(puzzle, replay as never, seat));
    check(graded.every((g, i) => g.score === replay.result.points[done.result!.seats[i]!] && g.score <= 200 && g.answer === "party"), `${type}, ${seats} players: the main app stores the match's own scores`);
    check.note(`${type}, ${seats} players and a TV: ${(r.counts.ms / 1000).toFixed(0)} s, ${Math.round(r.counts.in / (r.counts.ms / 1000))} messages a second in, ${Math.round(r.counts.out / (r.counts.ms / 1000))} out, ${(r.counts.outChars / 1024 / (seats + 1) / (r.counts.ms / 1000)).toFixed(2)} KiB a second a screen, the record ${(done.record.length / 1024).toFixed(1)} KiB, the widest row kept ${(r.store.chars / 1024).toFixed(1)} KiB, a start ${(r.counts.worstStart / 1024).toFixed(1)} KiB, the longest tick ${r.counts.worstTick.toFixed(1)} ms`);
  }
}

for (const type of games) {
  check(!!GAMES[type] && PARTY_GAMES[type].live.id === GAMES[type]!.game.id && PARTY_GAMES[type].live.rev === GAMES[type]!.game.rev, `${type}: the list names the sim that is played`);
  rules(type);
  await rooms(type);
}
check(games.length > 0, "there is a game to check");
check.report();
