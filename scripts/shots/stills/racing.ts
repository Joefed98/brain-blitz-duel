/** Apex's moments for looks-stills.ts: the oracle's own run, stopped where the signed pictures stand. `--level=normal:1` is Normal on circuit 1. */
import {
  racingAltMouth, racingAltOf, racingCheckpoint, racingCircuitOf, racingGameFor, racingLevelOf, RACING_CHECKPOINT_INTERVAL, RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_SEG, RACING_TOTAL, type RacingState,
} from "../../../src/lib/arcade/racing";
import { encodeRacingRun } from "../../../src/lib/duel/racing";
import { RACING_DEAL_V4 } from "../../../src/lib/duel/racingDealV4.server";
import type { RacingPuzzleData } from "../../../src/lib/duel/types";
import { dealAt } from "../../level-tune";
import { racingV6Drive } from "../../racing-oracle";
import type { Still } from "../looks-stills";

const parse = (level: string) => ({ level: level.split(":")[0] as "normal", circuit: Number(level.split(":")[1] ?? 0) });
export const puzzle = (id: string): RacingPuzzleData => {
  const { level, circuit } = parse(id);
  const p = dealAt("racing", level, 0) as RacingPuzzleData;
  const seed = level === "normal" ? RACING_DEAL_V4.find((s) => racingCircuitOf(s) === circuit)! : Array.from({ length: 40 }, (_, i) => (dealAt("racing", level, i) as RacingPuzzleData).seed).find((s) => racingCircuitOf(s) === circuit)!;
  return { ...p, seed };
};
/** Every state of a run, with the driver letting go of the pedals from `quit` segments on. */
function run(id: string, lane: boolean, quit = Infinity): { all: RacingState[]; events: ReturnType<typeof racingV6Drive>["events"] } {
  const p = puzzle(id), lv = racingLevelOf(p.racingLevel), g = racingGameFor(6, lv);
  let { events } = racingV6Drive(p.seed, { lane, pushFrom: 1240 }, lv);
  let s = g.init(p.seed) as RacingState;
  const all = [s], log = new Map(events.map((e) => [e.t, e]));
  while (!g.isOver(s)) {
    let e = log.get(s.tick + 1) ?? null;
    if (s.s > quit * RACING_SEG) {
      e = s.pedal || s.steer ? { t: s.tick + 1, k: RACING_INPUT_STICK, a: 0, b: 0, c: 0, d: 0 } : null;
      events = [...events.filter((q) => q.t <= s.tick), ...(e ? [e] : [])];
    }
    s = g.step(s, e) as RacingState;
    all.push(s);
  }
  return { all, events };
}
export function answer(id: string): string {
  const p = puzzle(id), { all, events } = run(id, true), end = all[all.length - 1]!, g = racingGameFor(6, racingLevelOf(p.racingLevel));
  return encodeRacingRun({ seed: p.seed, claimedScore: g.score(end), events: [...events], endTick: end.tick, checkpoints: all.filter((s) => s.tick && s.tick % RACING_CHECKPOINT_INTERVAL === 0).map(racingCheckpoint) });
}
export function stills(id: string): Record<string, Still> {
  const main = run(id, false).all, lane = run(id, true).all, alt = racingAltOf(main[0]!)!, mouth = racingAltMouth(main[0]!);
  const at = (r: RacingState[], seg: number) => r.find((s) => s.s >= seg * RACING_SEG)!;
  const lap = RACING_LAP_SEGS, last = main[main.length - 1]!, slow = run(id, false, lap + 420).all, out: RacingState = { ...at(main, lap + alt.from - 60), tick: slow[slow.length - 1]!.tick };
  // The signed fork: the mouth of the other road about 40 m ahead, and the push where each picture has it.
  const fork = at(main, lap + alt.from - 24);
  const box = { score: "194", parts: [["Course completed", 150], ["Finish time", 44]] as [string, number][], line: "1st place · 74.62 s" };
  const rival = (s: RacingState, ahead: number) => [{ name: "Maya", colour: "#7fd4f0", s: s.s + ahead, x: -40_000 }]; // design-lint-ignore: a review tool's stand-in name colour
  const bend = main.reduce((b, s) => (s.s < lap * RACING_SEG * 1.9 && Math.abs(s.wheel) > Math.abs(b.wheel) && s.v > 1200 ? s : b), main[400]!);
  return {
    fork: { state: { ...fork, pushAt: 0, push: 0 }, settle: 16 },
    grid: { state: at(main, 0.0001), settle: 16 },
    line: { state: at(main, lap - 16), settle: 16 },
    mouth: { state: at(lane, lap + alt.from + mouth * 0.5), settle: 16 },
    lane: { state: at(lane, lap + (alt.from + alt.to) / 2), settle: 16 },
    out: { state: at(lane, lap + alt.to - mouth), settle: 16 },
    bend: { state: bend, settle: 16 },
    push: { state: at(main, 1262), settle: 16 },
    home: { state: at(main, RACING_TOTAL / RACING_SEG - 14), settle: 16 },
    win: { state: last, end: { result: "win" }, p: 0.14, settle: 16, ghosts: rival(last, -7_000) },
    win2: { state: last, end: { result: "win" }, p: 0.4, settle: 16 },
    winend: { state: last, end: { result: "win" }, p: 1, settle: 16 },
    clock: { state: out, end: { result: "loss", cause: "clock" }, p: 0.3, settle: 16 },
    clockend: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 16 },
    passed: { state: out, end: { result: "loss", cause: "overtaken" }, p: 0.4, settle: 16, ghosts: rival(out, 4_000) },
    passedend: { state: out, end: { result: "loss", cause: "overtaken" }, p: 1, settle: 16, ghosts: rival(out, 4_000) },
    box: { state: last, end: { result: "win" }, p: 1, settle: 16, box },
    boxloss: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 16, box: { score: "128", parts: [["Course completed", 128], ["Finish time", 0]], line: "86% of the race" } },
  };
}
/** A whole lap-and-a-bit of the oracle's race, state by state, for `--film`. */
export const states = (id: string): RacingState[] => run(id, true).all;
