/**
 * Whole live matches played by scripted players against a live server at an address: `wrangler dev` here, or the real one
 * (docs/live/go-live.md). They are at real sockets in real time, one of them losing its line on the way, and afterwards
 * everything that must agree is compared. A tool: scripts/live-rehearse.ts runs it by hand, live-rehearse-check.ts locally.
 */
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { replayCrowdRecord, type AnyCrowdGame, type CrowdSetup } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { signCrowdTicket } from "../src/lib/live/crowd/protocol";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { scoresInOrder } from "../src/lib/live/crowd/scores";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import type { FieldPhone } from "../src/lib/live/field/phone";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { liveScores } from "../src/lib/live/field/round";
import { raceGameOf } from "../src/lib/live/games/race/races";
import { sprintLiveGame } from "../src/lib/live/games/sprint/race";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import { TradeBot } from "./live-blockzone-trade-bot";
import { BOT_STEADY } from "./live-blockzone-bot";
import { CUE_SKILLS, CueBallSimBot } from "./live-cueball-bots";
import { Curl2SimBot, CURL2_SKILLS } from "./live-curlchamp-v2-bots";
import { DivideLiveBot } from "./live-divide-bot";
import type { SimBot } from "./live-field-sim";
import { PuckRushBot } from "./live-puck-rush-bot";
import { RallyBot } from "./live-rally-bot";
import { RaceBot, raceFixture } from "./live-race-kit";
import { CircuitLiveBot } from "./live-circuit-bot";
import { CommonLiveBot } from "./live-common-bot";
import { TrioLiveBot } from "./live-trio-bot";
import { ThiefLiveBot } from "./live-thief-bot";
import { RealScreen, type AnyPhone } from "./live-real";
import { until } from "./live-rooms-harness";
import { sprintField } from "./live-sprint-bot";
import { StormBot } from "./live-storm-bot";
import { COMMON_HAND, COMMON_PACE, PartyBot, partySkills, TRIO_HAND, TRIO_PACE, type PartyHand } from "./live-party-bot";
import { withLiveSeed } from "../src/lib/live/match/deal.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBot = SimBot<any>;
/** The two-seat games: what they are called here, their id and rev in the ticket (the rev rooms are dealt), and a scripted player for a seat. */
export const TWO_SEAT = {
  rally: { name: "Rally", id: "rallylive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new RallyBot(seed, { speed: 9, error: 55 }) },
  "puck-rush": { name: "Puck Rush", id: "puckrushlive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new PuckRushBot(seed) },
  blockzone: { name: "Blockzone versus", id: "blockzonelive", rev: 2, bot: (_: 0 | 1, seed: number): AnyBot => new TradeBot(seed, BOT_STEADY) },
  "cue-ball": { name: "Cue Ball", id: "cueball", rev: 1, bot: (seat: 0 | 1, seed: number): AnyBot => new CueBallSimBot(seat, seed, CUE_SKILLS.club) },
  "curl-champ": { name: "Curl Champ", id: "curlchamp", rev: 2, bot: (seat: 0 | 1, seed: number): AnyBot => new Curl2SimBot(seat, seed, CURL2_SKILLS.club) },
  storm: { name: "The Storm", id: "stormlive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new StormBot(seed, "good") },
  divide: { name: "The Divide", id: "dividelive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new DivideLiveBot(seed) },
  circuit: { name: "Circuit Duel", id: "circuitlive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new CircuitLiveBot(seed) },
  commonground: { name: "Common Ground", id: "commonlive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new CommonLiveBot(seed) },
  trio: { name: "Trio", id: "triolive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new TrioLiveBot(seed) },
  wordthief: { name: "Word Thief", id: "thieflive", rev: 1, bot: (_: 0 | 1, seed: number): AnyBot => new ThiefLiveBot(seed) },
} as const;
export type TwoSeat = keyof typeof TWO_SEAT;
export const twoSeatGame = (key: TwoSeat): AnyFieldGame => {
  const { id, rev } = TWO_SEAT[key];
  const game = fieldGameFor(id, rev);
  if (!game) throw new Error(`${id}@${rev} is not in the live server's list`);
  return game;
};

export interface Place {
  room: string;
  gi: number;
  round: number;
}
/** A room nobody is in: the main app has never heard of it, so it can store nothing for it. */
export const madeUpRoom = (): Place => ({ room: crypto.randomUUID(), gi: 0, round: 1 });
export const newSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! % 2 ** 31;
/** A rehearsal's tickets stop working after this: longer than any match. */
const TICKET_MS = 10 * 60_000;

export const fieldTickets = (key: TwoSeat, place: Place, seed: number, secret: string, now = Date.now()): Promise<string[]> => {
  const { id, rev } = twoSeatGame(key);
  return Promise.all([1, 2].map((seat) => signLiveTicket({ ...place, seat, role: "player", type: id, seed, rev, level: "normal", t0: now, dark: false, quiet: 1000, exp: now + TICKET_MS, field: { decider: false, ranked: false, slots: [1, 2], rules: LIVE_RULES } }, secret)));
};

/** A race's puzzle, as a room would be dealt it. */
export const racePuzzle = (seed: number): PuzzleData => dealtCrowd(generateSprintLive(seed) as unknown as PuzzleData, sprintLiveGame as unknown as AnyCrowdGame, LIVE_RULES);
const raceTerms = (puzzle: PuzzleData, { id, rev }: Pick<AnyCrowdGame, "id" | "rev"> = sprintLiveGame): { seed: number; setup: CrowdSetup } => {
  const { seed, deal } = crowdAppGameFor(id, rev)!.deal(puzzle)!;
  return { seed, setup: { level: "normal", deal, rules: LIVE_RULES } };
};
/** One ticket a runner, and the TV's last. */
export function crowdTickets(n: number, place: Place, puzzle: PuzzleData, secret: string, now = Date.now(), game: Pick<AnyCrowdGame, "id" | "rev"> = sprintLiveGame): Promise<string[]> {
  const slots = Array.from({ length: n }, (_, i) => i + 1);
  const { seed, setup } = raceTerms(puzzle, game);
  return Promise.all([...slots, 0].map((slot) => signCrowdTicket({ kind: "crowd", ...place, game: game.id, rev: game.rev, seed, ...setup, t0: now, role: slot ? "player" : "tv", slot, slots, dark: false, exp: now + TICKET_MS }, secret)));
}

export interface Rehearsed {
  name: string;
  /** What didn't agree. Empty: everything did. */
  wrong: string[];
  /** Points seat by seat, and how long the match ran. */
  points: number[];
  /** What each seat is stored with. */
  scores: number[];
  seconds: number;
  /** Each screen's quickest recent round trip, ms. */
  rtts: number[];
  /** The main app's word on it. */
  kept: string;
  record: string | null;
}

const socketUrl = (base: string, kind: "field" | "crowd", { room, gi, round }: Place): string => `${base.replace(/^http/, "ws")}/${kind}/ws?room=${room}&gi=${gi}&round=${round}`;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Plays it out, one screen losing its line on the way, and compares what they were told. */
async function play(name: string, screens: RealScreen[], limitMs: number, dropAt: number, read: (record: string) => { flagged: boolean; reason?: string | null; result: { points: readonly number[]; endTick: number }; scores: number[]; wrong?: string[] }): Promise<Rehearsed> {
  const out: Rehearsed = { name, wrong: [], points: [], scores: [], seconds: 0, rtts: [], kept: "nothing", record: null };
  const phones = screens.map((s) => s.phone);
  try {
    // Two players or more come at once, and the last a little after the first: nobody starts alone.
    if (!(await until(() => phones.some((p) => p.phase === "refused") || phones.every((p) => p.phase === "playing"), 30_000))) out.wrong.push(`it never began (${phones.map((p) => p.phase).join(", ")})`);
    if (!out.wrong.length) {
      await until(() => (phones[1]!.settled?.tick ?? 0) > dropAt || phones[1]!.done !== null, limitMs);
      screens[1]!.drop();
      if (!(await until(() => screens.every((s) => s.over), limitMs))) out.wrong.push(`it never ended for everybody (${phones.map((p) => (p.done ? `done, ${p.done.kept}` : p.phase)).join(", ")})`);
    }
    out.rtts = phones.map((p) => Math.round(p.rtt));
    const refused = phones.filter((p) => p.phase === "refused").map((p) => p.refusal);
    if (refused.length) out.wrong.push(`refused: ${refused.join(", ")}`);
    if (screens[1]!.joins < 2 && !out.wrong.length) out.wrong.push("the player who lost their line never came back");
    if (phones.some((p) => p.desyncs)) out.wrong.push(`a screen's copy differed from the server's (${phones.map((p) => p.desyncs).join(", ")} times)`);
    const told = phones.map((p) => p.done);
    out.kept = told[0]?.kept ?? "nothing";
    if (!told.every((d) => d && d.record === told[0]!.record && same(d.result, told[0]!.result) && d.kept === out.kept)) out.wrong.push("the screens were told different things");
    const record = (out.record = told[0]?.record ?? null);
    if (record === null) {
      out.wrong.push("no result: the match was void");
      return out;
    }
    const mine = read(record);
    if (mine.flagged) out.wrong.push(`the record does not replay: ${mine.reason ?? "changed"}`);
    else if (!same(mine.result, told[0]!.result)) out.wrong.push("the app's own replay of it gives another result");
    if (mine.scores.some((s) => !Number.isInteger(s) || s < 0 || s > 200)) out.wrong.push(`a score that isn't 0 to 200 (${mine.scores.join(", ")})`);
    out.wrong.push(...(mine.wrong ?? []));
    out.points = [...mine.result.points];
    out.scores = mine.scores;
    out.seconds = Math.round(mine.result.endTick / 6) / 10;
  } finally {
    screens.forEach((s) => s.stop());
  }
  return out;
}

/** Two scripted players through a whole match, and the app's replay of it. `watch`: a ticket for a third who only looks on. */
export function rehearseField(base: string, key: TwoSeat, place: Place, seed: number, tickets: readonly string[], botSeed = newSeed()): Promise<Rehearsed> {
  const { name, bot } = TWO_SEAT[key];
  const game = twoSeatGame(key);
  const url = socketUrl(base, "field", place);
  const screens = tickets.map((ticket, seat) => {
    const player = bot(seat as 0 | 1, (botSeed + seat) % 1_000_000);
    return new RealScreen(url, ticket, player.phone as unknown as AnyPhone, (now, dt) => player.frame(now, dt));
  });
  return play(name, screens, (game.runTicks * 1000) / 60 + 60_000, 300, (record) => {
    const setup = (screens[0]!.phone as unknown as FieldPhone<{ tick: number }>).setup;
    const { flagged, reason, result } = replayFieldRecord(game, seed, setup, record);
    return { flagged, reason, result, scores: liveScores(game, result) };
  });
}

/** `n` runners and a TV through a race; each run is graded as today's Hundred Metres grades one, and the scores go out in finishing order. */
export function rehearseRace(base: string, n: number, place: Place, puzzle: PuzzleData, tickets: readonly string[], botSeed = newSeed() % 1000): Promise<Rehearsed> {
  const bots = sprintField(n, botSeed);
  return rehearseCrowd(base, "Hundred Metres", sprintLiveGame as unknown as AnyCrowdGame, bots, 200, place, puzzle, tickets);
}

/** A live race's own course (the recorded one: fixtures/live-races), as a room would be dealt it. */
export const livePuzzle = (type: string): PuzzleData => dealtCrowd(raceFixture(type).puzzle, raceGame(type), LIVE_RULES);
const raceGame = (type: string): AnyCrowdGame => raceGameOf(raceFixture(type).solo) as unknown as AnyCrowdGame;
export const liveRaceTickets = (type: string, n: number, place: Place, secret: string): Promise<string[]> => crowdTickets(n, place, livePuzzle(type), secret, Date.now(), raceGame(type));
/** `n` racers and a TV through a live race (docs/live/races.md), each playing one of that course's recorded runs by hand. */
export function rehearseLiveRace(base: string, type: string, n: number, place: Place, tickets: readonly string[], first = newSeed() % 16): Promise<Rehearsed> {
  const { solo, runs } = raceFixture(type);
  const bots = Array.from({ length: n }, (_, i) => new RaceBot(solo, runs[(first + i * 5) % runs.length]!));
  return rehearseCrowd(base, LIVE_RACE_NAMES[type] ?? type, raceGame(type), bots, solo.go + 400, place, livePuzzle(type), tickets);
}
/** What the live races are called here, by game. */
export const LIVE_RACE_NAMES: Record<string, string> = { hover: "Hover", downhill: "Downhill", vertigo: "Vertigo", swerve: "Swerve", slipstream: "Slipstream", racing: "Apex", ricochet: "Moon Climb", orbit: "Orbit" };

function rehearseCrowd(base: string, name: string, game: AnyCrowdGame, bots: readonly { phone: object; frame(now: number): void }[], dropAt: number, place: Place, puzzle: PuzzleData, tickets: readonly string[]): Promise<Rehearsed> {
  const n = bots.length;
  const { seed, setup } = raceTerms(puzzle, game);
  const app = crowdAppGameFor(game.id, game.rev)!;
  const url = socketUrl(base, "crowd", place);
  const screens = tickets.map((ticket, i) => new RealScreen(url, ticket, (bots[i]?.phone ?? new CrowdPhone(game)) as unknown as AnyPhone, bots[i] && ((now) => bots[i]!.frame(now))));
  return play(`${name}, ${n} players and a TV`, screens, (game.runTicks * 1000) / 60 + 60_000, dropAt, (record) => {
    const replay = replayCrowdRecord(app.game, seed, setup, record);
    const wrong: string[] = [];
    if (replay.result.seats.length !== n) wrong.push(`${replay.result.seats.length} of ${n} ran`);
    if (screens[n]!.phone.seat !== -1) wrong.push("the TV had a seat");
    const own = replay.result.seats.map((seat) => app.grade(puzzle, replay, seat).score);
    const scores = scoresInOrder(own, replay.result.seats.map((seat) => replay.result.places[seat]!));
    return { flagged: replay.flagged, reason: replay.reason, result: replay.result, scores, wrong };
  });
}

/** The games a whole room plays at one table (docs/live/versus/room.md). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ROOM_GAMES: Record<"common-room" | "trio-room", { name: string; type: "commonground" | "trio"; hand: PartyHand<any>; pace: readonly [number, number] }> = {
  "common-room": { name: "Common Ground", type: "commonground", hand: COMMON_HAND, pace: COMMON_PACE },
  "trio-room": { name: "Trio", type: "trio", hand: TRIO_HAND, pace: TRIO_PACE },
};
export type RoomGame = keyof typeof ROOM_GAMES;
/** Its puzzle, as a room of three or more would be dealt it. */
export const partyPuzzleOf = (key: RoomGame, seed: number): PuzzleData => {
  const { type, hand } = ROOM_GAMES[key];
  return dealtCrowd(withLiveSeed(withSeededRandom(seed, () => generatePuzzle(type as never, { bankSeed: seed })) as PuzzleData), hand.game as unknown as AnyCrowdGame, LIVE_RULES);
};
/** One ticket a player, and the TV's last. */
export function partyTickets(key: RoomGame, n: number, place: Place, puzzle: PuzzleData, secret: string, now = Date.now()): Promise<string[]> {
  const { game } = ROOM_GAMES[key].hand;
  const slots = Array.from({ length: n }, (_, i) => i + 1);
  const { seed } = puzzle as unknown as { seed: number };
  return Promise.all([...slots, 0].map((slot) => signCrowdTicket({ kind: "crowd", ...place, game: game.id, rev: game.rev, seed, level: "normal", deal: [], rules: LIVE_RULES, t0: now, role: slot ? "player" : "tv", slot, slots, dark: false, exp: now + TICKET_MS }, secret)));
}
/** `n` people at one table and a TV, one of them losing their line on the way; each is graded by the app from the record. */
export function rehearseParty(base: string, key: RoomGame, n: number, place: Place, puzzle: PuzzleData, tickets: readonly string[], botSeed = newSeed() % 1000): Promise<Rehearsed> {
  const { name, hand, pace } = ROOM_GAMES[key];
  const app = crowdAppGameFor(hand.game.id, hand.game.rev)!;
  const { seed, deal } = app.deal(puzzle)!;
  const bots = partySkills(n, pace).map((skill, i) => new PartyBot(botSeed * 20 + i, hand, skill));
  const url = socketUrl(base, "crowd", place);
  const screens = tickets.map((ticket, i) => new RealScreen(url, ticket, (bots[i]?.phone ?? new CrowdPhone(hand.game)) as unknown as AnyPhone, bots[i] && ((now) => bots[i]!.frame(now))));
  return play(`${name}, ${n} players and a TV`, screens, (hand.game.runTicks * 1000) / 60 + 60_000, 900, (record) => {
    const replay = replayCrowdRecord(app.game, seed, { level: "normal", deal, rules: LIVE_RULES }, record);
    const wrong: string[] = [];
    if (replay.result.seats.length !== n) wrong.push(`${replay.result.seats.length} of ${n} were in it`);
    if (screens[n]!.phone.seat !== -1) wrong.push("the TV had a seat");
    const own = replay.result.seats.map((seat) => app.grade(puzzle, replay, seat).score);
    return { flagged: replay.flagged, reason: replay.reason, result: replay.result, scores: scoresInOrder(own, replay.result.seats.map((seat) => replay.result.places[seat]!)), wrong };
  });
}
