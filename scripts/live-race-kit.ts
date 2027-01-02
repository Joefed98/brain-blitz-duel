/** What the live race checks share: each game's recorded races (live-race-runs.ts), and a phone that plays one. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";
import { puzzleLevel } from "../src/lib/levels/levels";
import { replayCrowdRecord, type CrowdSetup } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { RaceField } from "../src/lib/live/games/race/field";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { scoresInOrder } from "../src/lib/live/crowd/scores";
import { RACE_APP } from "../src/lib/live/games/race/app.server";
import { liveRulesOf } from "../src/lib/live/match/rules";
import { RACES, raceGameOf } from "../src/lib/live/games/race/races";
import type { RaceSolo } from "../src/lib/live/games/race/solo";
import type { CrowdBot } from "./live-crowd-sim";

export interface RaceFixture {
  solo: RaceSolo;
  puzzle: PuzzleData;
  seed: number;
  setup: CrowdSetup;
  /** Sixteen races on it, the quickest first. */
  runs: ArcadeInputEvent[][];
}
export function raceFixture(type: string): RaceFixture {
  const solo = RACES.find((r) => r.type === type)!;
  const raw = JSON.parse(readFileSync(join(import.meta.dir, "fixtures/live-races", `${type}.json`), "utf8")) as { puzzle: PuzzleData; runs: string[] };
  const dealt = solo.deal(raw.puzzle);
  if (!dealt) throw new Error(`${type}: its recorded course can't be raced; run scripts/live-race-runs.ts ${type}`);
  return { solo, puzzle: raw.puzzle, seed: dealt.seed, setup: { level: puzzleLevel(raw.puzzle), deal: dealt.deal }, runs: raw.runs.map((log) => decodeInputEvents(log)) };
}

/** The rows a finished race is stored as (crowd/settle.server.ts, which live-race-check runs in full), for a page with no database. */
export function raceRowsOf(puzzle: PuzzleData, record: string): object[] {
  const stamp = crowdFieldOf(puzzle)!;
  const app = RACE_APP.find((a) => a.game.id === stamp.id && a.game.rev === stamp.rev)!;
  const dealt = app.deal(puzzle)!;
  const replay = replayCrowdRecord(app.game, dealt.seed, { level: puzzleLevel(puzzle), deal: dealt.deal, ...liveRulesOf(stamp) }, record);
  if (replay.flagged) throw new Error(`the record does not replay: ${replay.reason}`);
  const { seats, places, points, endTick } = replay.result;
  const graded = seats.map((seat) => app.grade(puzzle, replay, seat));
  const scores = scoresInOrder(graded.map((g) => g.score), seats.map((seat) => places[seat]!));
  return graded.map((g, i) => {
    const seat = seats[i]!;
    return { id: `race-${seat}`, duel_id: "duel-theme", player_slot: seat + 1, round_number: 1, answer: g.answer, is_correct: g.isCorrect, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, score: scores[i], submitted_at: new Date().toISOString(), extra: { ...g.extra, crowd: { id: stamp.id, rev: stamp.rev, place: places[seat], own: g.score, points: points[seat], seats: seats.length, endTick } } };
  });
}

/** Plays a recorded race on a phone: each input on the very tick it was made on, as a stage does (drive.ts). */
export class RaceBot implements CrowdBot<RaceField> {
  readonly phone: CrowdPhone<RaceField>;
  /** Inputs that were given. */
  presses = 0;
  private next = 0;
  constructor(
    solo: RaceSolo,
    private readonly log: readonly ArcadeInputEvent[],
    /** Thumbs taken off from this tick on. */
    private readonly until = Infinity,
  ) {
    this.phone = new CrowdPhone(raceGameOf(solo));
  }
  frame(now: number): void {
    const { phone, log } = this;
    if (phone.phase !== "playing" || !phone.playing) return;
    const target = Math.ceil(phone.time(now));
    for (let e = log[this.next]; e && e.t <= target; e = log[++this.next]) {
      if (e.t > this.until) continue;
      if (e.t <= phone.settled!.tick) continue;
      // A moment inside the tick before, which dates it to its own.
      phone.input(e.k, [e.a, e.b, e.c, e.d], now + ((e.t - 0.5 - phone.time(now)) * 1000) / 60);
      this.presses++;
    }
  }
}
