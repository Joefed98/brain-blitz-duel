/**
 * The signed sheets' own evening (docs/live/tv-show.md): the same sixteen players, colours, cards and scores, as a room in the
 * database would hold them, turned into what the TV is sent by the server's own builder. For the compare sheets and
 * scripts/tv-show-screens-check.ts.
 */
import { SHOW_FAR_MAX } from "../../src/lib/live/show/protocol";
import type { Crowd } from "../../src/lib/tv/show/model";
import { buildTvView } from "../../src/lib/tv/tv.server";
import type { TvView } from "../../src/lib/tv/tv";
import { tvShowPart } from "../../src/lib/tv/show/facts.server";
import { LOBBY_READY } from "../../src/lib/duel/roomFlow";
import { nextPieces } from "../../src/lib/live/show/pieces";
import type { ShowPiece } from "../../src/lib/live/show/protocol";
import type { ScoringMode } from "../../src/lib/duel/scoringMode";
import { puzzleFor } from "../arcade-viewport-lib";
import { logAt, storedRun } from "./runs";

export const ROOM = "d0000000-0000-4000-8000-0000000000a1";
interface Seat {
  name: string;
  colour: number;
  art?: string;
  avatar?: string;
  tier?: string;
  /** Totals after rounds 3, 5 and 6, what round 5 paid, and its live score early and late. */
  t3: number;
  t5: number;
  t6: number;
  g5: number;
  live: number;
  late: number;
  /** How far through the puzzle of round 4. */
  far: number;
}
const seat = (name: string, colour: number, card: [string, string, string] | null, t3: number, t5: number, t6: number, g5: number, live: number, late: number, far: number): Seat => ({ name, colour, ...(card ? { art: card[0], avatar: card[1], tier: card[2] } : {}), t3, t5, t6, g5, live, late, far });
/** In the order they came in. */
const ALL: Record<string, Seat> = {
  priya: seat("Priya", 3, ["sunset", "meteor", "storm"], 503, 792, 943, 118, 118, 118, 1),
  sam: seat("Sam", 26, ["aurora", "orbit", "surge"], 481, 781, 967, 142, 126, 139, 0.78),
  tamsin: seat("MidnightFalcon42", 18, ["crimson", "gemstone", "surge"], 470, 760, 895, 150, 101, 128, 0.7),
  ali: seat("Ali", 4, ["neon-pulse", "hover", "volt"], 396, 743, 919, 181, 148, 170, 0.9),
  freya: seat("NorthernLights77", 14, ["frost", "coral-pop", "charge"], 458, 731, 902, 133, 90, 117, 1),
  hana: seat("Hana", 6, ["neon-wave", "cue-ball", "volt"], 441, 705, 871, 120, 84, 103, 1),
  dev: seat("CinnamonRocket88", 5, ["static", "tempo", "charge"], 420, 690, 850, 111, 77, 98, 0.85),
  kit: seat("Kit", 16, ["galaxy", "wavefront", "charge"], 365, 648, 812, 163, 131, 152, 0.42),
  jo: seat("Jo", 24, ["neon-skyline", "pinball", "volt"], 377, 624, 813, 96, 84, 91, 0.66),
  bilal: seat("Bilal", 13, ["hexes", "breaker", "charge"], 388, 611, 798, 104, 70, 88, 0.33),
  nkechi: seat("Nkechi", 1, ["grid-runner", "apex", "surge"], 435, 597, 792, 74, 62, 74, 0.28),
  bart: seat("Bartholomew_Smit", 8, ["circuit", "hanoi", "spark"], 366, 580, 726, 88, 58, 74, 0.6),
  rowan: seat("MountainRunner82", 25, ["emerald", "rainbow-bridge", "spark"], 350, 561, 741, 69, 47, 60, 0.2),
  lu: seat("Lu", 20, null, 310, 540, 703, 92, 61, 78, 0.46),
  oskar: seat("ElectricMarmot99", 27, ["lava", "fission", "spark"], 322, 522, 688, 61, 39, 52, 0.38),
  marcus: seat("Marcus", 15, null, 301, 498, 671, 57, 41, 50, 0.15),
};
const WHO: Record<Crowd, string[]> = {
  4: ["priya", "sam", "ali", "kit"],
  8: ["priya", "sam", "tamsin", "ali", "freya", "kit", "jo", "nkechi"],
  16: Object.keys(ALL),
};
export const castOf = (players: number): string[] => (players <= 4 ? WHO[4] : players <= 8 ? WHO[8] : WHO[16]).slice(0, players);
export const seatOf = (id: string): Seat => ALL[id]!;
export const slotOf = (players: number, id: string): number => castOf(players).indexOf(id) + 1;

const TYPES = ["orbit", "freekick", "puckrush", "queens", "vertigo", "downhill"];
/** The round being played on the sheets is one there is a run of. */
const PUZZLES = TYPES.map((t) => (t === "vertigo" ? storedRun(t).puzzle : puzzleFor(t)));
const iso = (ms: number) => new Date(ms).toISOString();

export interface Shot {
  players: number;
  status?: "waiting" | "in_progress" | "finished";
  phase?: string;
  round?: number;
  /** ms into the phase. */
  at?: number;
  /** Who has finished this round (by id); in a phase after the play, everybody. */
  done?: string[];
  /** The signed evening's figures, or the ones given: what each player has had in each round. */
  scores?: (id: string, round: number) => number;
  names?: (id: string, i: number) => string;
  /** Who has missed rounds in a row, and whose phone has gone quiet by the end. */
  away?: string[];
  left?: string[];
  mode?: ScoringMode;
  match?: boolean;
  categories?: string[];
  rounds?: number;
  /** In the lobby, who has said they are ready. */
  ready?: string[];
  /** How many games the room has finished before. */
  games?: number;
  /** ms left of the round, in place of `at`. */
  leaves?: number;
}

/** A player's score in a round of the signed evening: three rounds to T3, the fourth to where round 5 began. */
export function scoreIn(id: string, round: number): number {
  const s = ALL[id]!;
  const upTo = (total: number, parts: number, i: number) => Math.floor(total / parts) + (i < total % parts ? 1 : 0);
  if (round <= 3) return upTo(s.t3, 3, round - 1);
  return round === 4 ? Math.max(0, s.t5 - s.g5 - s.t3) : round === 5 ? s.g5 : s.t6 - s.t5;
}

export function shotView(shot: Shot, now = Date.now()): TvView {
  const ids = castOf(shot.players);
  const round = shot.round ?? (shot.status === "waiting" ? 0 : 5);
  const phase = shot.phase ?? "puzzle";
  const over = !["puzzle", "starting", "round_title", "intro"].includes(phase) && shot.status !== "waiting";
  const done = over ? ids : (shot.done ?? []);
  const score = shot.scores ?? scoreIn;
  const rounds = shot.rounds ?? 6;
  const build = (startedAt: number) => {
    const players = ids.map((id, i) => ({
      id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: shot.names?.(id, i) ?? ALL[id]!.name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: shot.ready?.includes(id) ? LOBBY_READY : round, intro_ready_round: round,
      muted_by_host: false, last_reaction_at: null, last_seen_at: iso(shot.left?.includes(id) ? now - 600_000 : now), status: shot.away?.includes(id) ? "inactive" : "active", joined_at: iso(now - 600_000 + i * 1000),
      colour: ALL[id]!.colour, icon: null, submitted_round: done.includes(id) ? round : round - 1,
    }));
    const results = ids.flatMap((id, i) =>
      Array.from({ length: round }, (_, r) => r + 1)
        .filter((r) => r < round || done.includes(id))
        .map((r) => ({ id: `q${i}-${r}`, duel_id: ROOM, player_slot: i + 1, round_number: r, score: score(id, r), is_correct: true, ms_remaining: 9_000, extra: null, answer: "", submitted_at: iso(now) })),
    );
    const duel = {
      id: ROOM, room_code: "ZK4P", status: shot.status ?? "in_progress", current_round: round, phase, phase_started_at: iso(startedAt), round_count: rounds, disbanded_at: null, host_user_id: "u1",
      round_order: TYPES.slice(0, rounds), puzzles_public: PUZZLES.slice(0, rounds), selected_categories: shot.categories ?? ["pace:1", "moments:1"], tournament_history: Array.from({ length: shot.games ?? 0 }, () => ({ winner: "Ali", date: iso(now - 900_000) })),
    };
    const match = shot.match ?? false;
    const mode = shot.mode ?? "total";
    const view = buildTvView(duel as never, players as never, results as never, now, match, mode);
    return { ...view, show: tvShowPart(duel as never, players as never, results as never, view, match, mode) };
  };
  const first = build(now - (shot.at ?? 0));
  return shot.leaves === undefined || first.timeLimitMs === null ? first : build(now - (first.timeLimitMs - shot.leaves));
}

export const cardsOf = (players: number): Record<string, unknown> =>
  Object.fromEntries(
    castOf(players).flatMap((id, i) => {
      const s = ALL[id]!;
      return s.art ? [[String(i + 1), { card: { avatarId: s.avatar, colour: s.colour, gem: null, cardArt: `card-art.${s.art}`, frame: "frame.plain", nameColour: null, badges: [], title: "rookie" }, playerNumber: 100 + i, tier: s.tier }]] : [];
    }),
  );

/** What the line says of the round's live scores, and of how far through a puzzle everyone is. */
export const liveOf = (players: number, late = false): [number, number][] => castOf(players).map((id, i) => [i + 1, late ? ALL[id]!.late : ALL[id]!.live]);
export const farOf = (players: number): [number, number][] => castOf(players).map((id, i) => [i + 1, Math.round(ALL[id]!.far * SHOW_FAR_MAX)]);

/** Somebody climbs: what the line says, step by step, until Kit has passed two others. */
export function climbOf(players: number): [number, number][][] {
  const ids = castOf(players);
  const base = (id: string) => ALL[id]!.t5 - ALL[id]!.g5;
  const live = new Map(ids.map((id) => [id, id === "kit" ? 20 : ALL[id]!.live]));
  const total = (id: string) => base(id) + live.get(id)!;
  const say = (): [number, number][] => ids.map((id, i) => [i + 1, live.get(id)!]);
  const steps = [say()];
  for (let i = 0; i < 2; i++) {
    const next = ids.filter((id) => total(id) > total("kit")).sort((a, b) => total(a) - total(b))[0]!;
    live.set("kit", total(next) + 1 - base("kit"));
    steps.push(say());
  }
  return steps;
}

/** What the server lets go of everybody's run up to `tick`, a few ticks apart; `from`: what it has let go already. */
export function picsOf(players: number, tick: number, from: Map<number, number>): [number, Omit<ShowPiece, "at">][] {
  const run = storedRun("vertigo");
  return castOf(players).flatMap((_, i) => {
    const out: [number, Omit<ShowPiece, "at">][] = [];
    const log = logAt(run, Math.max(0, tick - i * 47));
    for (let n = from.get(i + 1) ?? 0; ; ) {
      const { pieces, next } = nextPieces(log, n, null);
      out.push(...pieces.map((p): [number, ShowPiece] => [i + 1, p]));
      from.set(i + 1, next);
      if (next >= log.events.length) return out;
      n = next;
    }
  });
}

/** Every round of the evening that has a stored run, for the interval. */
export const replaysOf = (players: number): unknown[] => TYPES.flatMap((type, i) => (type === "queens" ? [] : [replayOf(players, type, i + 1)]));

/** A stored run of the round's game for the board's replay, under the winner's name. */
export function replayOf(players: number, type = "vertigo", round = 5): unknown {
  const run = storedRun(type);
  return { round, puzzle: run.puzzle, winner: { slot: slotOf(players, "ali"), name: "Ali", score: 181, isCorrect: true, answer: run.answer, extra: null, reactionAvgMs: null, msRemaining: 0, look: null }, runnerUp: 163, answered: players };
}
