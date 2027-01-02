/**
 * A race out of its stored record, to be looked at again: any moment of it, the way a phone gives the live one (drive.ts
 * `RaceSource`). The record is the whole room's (crowd/record.server.ts), so a replay needs nothing more. Every copy steps the same way, so what
 * it shows is what was scored.
 */
import { crowdTick, decodeCrowdRecord, type CrowdSetup } from "../../crowd/game";
import { crowdFieldOf, ownPuzzle } from "../../crowd/round";
import { liveRulesOf } from "../../match/rules";
import { puzzleLevel } from "@/lib/levels/levels";
import type { PuzzleData } from "@/lib/duel/types";
import type { RaceSource } from "./drive";
import { raceGame, racePlaces, raceTrack, type RaceField, type RaceTrack } from "./field";
import { raceSoloOf } from "./races";
import type { RaceSolo } from "./solo";

/** A state is kept this often, and the ticks between are stepped again when they are wanted. */
const KEEP = 60;

export class RaceTape implements RaceSource {
  readonly phase = "done";
  readonly playing = false;
  readonly seat = -1;
  readonly track: RaceTrack;
  /** How it ended, and each seat's place. */
  readonly settled: RaceField;
  readonly places: number[];
  /** Where it stands, in ticks: whoever plays it moves this. */
  at = 0;
  private readonly kept: RaceField[] = [];
  private window: RaceField[] = [];
  private readonly step: (s: RaceField) => RaceField;

  constructor(solo: RaceSolo, seed: number, setup: CrowdSetup, record: string, seen?: (s: RaceField) => void) {
    const game = raceGame(solo);
    const { logs, moves, endTick } = decodeCrowdRecord(record, solo.runTicks);
    const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
    this.step = (s) => crowdTick(game, s, (seat, tick) => byTick[seat]!.get(tick) ?? null, moves);
    let s = game.init(seed, setup);
    this.track = raceTrack(solo, s);
    for (;;) {
      if (s.tick % KEEP === 0) this.kept.push(s);
      seen?.(s);
      if (s.tick >= Math.min(endTick, solo.runTicks)) break;
      s = this.step(s);
    }
    this.settled = s;
    this.places = racePlaces(this.track, s.lanes);
  }

  get end(): number {
    return this.settled.tick;
  }
  time(): number {
    return this.at;
  }
  input(): void {}
  /** The states about a moment: from the one kept before it, to one past it. */
  frames(): readonly RaceField[] {
    const to = Math.min(this.end, Math.ceil(this.at) + 2);
    const from = Math.floor(Math.max(0, Math.min(to, this.at) - 1) / KEEP);
    if (this.window[0] !== this.kept[from]) this.window = [this.kept[from]!];
    while (this.window[this.window.length - 1]!.tick < to) this.window.push(this.step(this.window[this.window.length - 1]!));
    return this.window;
  }
}

/** A round's race out of its record; null where there is none. */
export function raceTapeOf(puzzle: PuzzleData, record: string | null | undefined, seen?: (s: RaceField) => void): RaceTape | null {
  const own = ownPuzzle(puzzle);
  const solo = raceSoloOf(own.type);
  const dealt = solo?.deal(own);
  if (!solo || !dealt || !record) return null;
  return new RaceTape(solo, dealt.seed, { level: puzzleLevel(own), deal: dealt.deal, ...liveRulesOf(crowdFieldOf(puzzle)) }, record, seen);
}
