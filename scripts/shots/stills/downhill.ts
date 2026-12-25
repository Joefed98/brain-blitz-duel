/** Downhill's moments for looks-stills.ts: the oracle's own run, stopped where the signed pictures stand. `--level=normal:3` is Normal's fourth deal. */
import { DH_CHECKPOINT_INTERVAL, downhillCheckpoint, downhillGameFor, type DownhillState } from "../../../src/lib/arcade/downhill";
import { encodeDownhillRun } from "../../../src/lib/duel/downhill";
import { DOWNHILL3_DEAL } from "../../../src/lib/duel/downhillDealV3.server";
import { downhillOracleEvents } from "../../downhill-oracle";
import type { Still } from "../looks-stills";

const parse = (id: string) => ({ level: id.split(":")[0] as "normal", n: Number(id.split(":")[1] ?? 0) });
const seedOf = (id: string) => DOWNHILL3_DEAL[parse(id).level][parse(id).n]!;
export const puzzle = (id: string) => ({ type: "downhill", seed: seedOf(id), downhillRev: 3, timeLimitMs: 123_000, ...(parse(id).level === "normal" ? {} : { level: parse(id).level }) });
/** Every state of the oracle's run, with some gates left out on purpose and its log cut at a tick (he then runs straight). */
function run(id: string, skip: (gate: number) => boolean = () => false, cut = Infinity) {
  const { level } = parse(id), seed = seedOf(id);
  const events = downhillOracleEvents(seed, level, 2, undefined, 3, skip).events.filter((e) => e.t <= cut);
  const g = downhillGameFor(level, 3), log = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed) as DownhillState;
  const all = [s];
  while (!g.isOver(s)) all.push((s = g.step(s, log.get(s.tick + 1) ?? null) as DownhillState));
  return { all, events };
}
export function answer(id: string): string {
  const { all, events } = run(id, (g) => g === 12), end = all[all.length - 1]!;
  return encodeDownhillRun({ seed: seedOf(id), claimedScore: downhillGameFor(parse(id).level, 3).score(end), events, endTick: end.tick, checkpoints: all.filter((s) => s.tick && s.tick % DH_CHECKPOINT_INTERVAL === 0).map(downhillCheckpoint) });
}
export const states = (id: string): DownhillState[] => run(id).all;
export function stills(id: string): Record<string, Still> {
  const { all } = run(id), gates = all[0]!.plan.gates, last = all[all.length - 1]!;
  const gate = (i: number, before = 0) => all.find((s) => s.py / 256 >= gates[i]!.y - before)!;
  /** The hardest turn round a gate on each side, from gate `from` on. */
  const turn = (side: number, from: number) => all.filter((s) => s.next > from && s.next < from + 14).reduce((b, s) => (Math.abs((s.py / 256 - (gates[s.next - 1]?.y ?? 0))) < 24 && s.vx * side > b.vx * side ? s : b));
  const tuck = [...all].reverse().find((s) => s.tuck && s.py / 256 < s.plan.finish - 900) ?? gate(gates.length - 3);
  const missed = run(id, (g) => g === gates.length - 2).all, miss = missed[missed.length - 1]!;
  const mid = turn(1, 14), out: DownhillState = { ...mid, ended: 2 };
  const parts = (a: number, b: number): [string, number][] => [["Finish", a], ["Time", b]];
  return {
    start: { state: all[2]!, settle: 16 },
    turn1: { state: turn(-1, 3), settle: 16 },
    turn2: { state: turn(1, 3), settle: 16 },
    split: { state: gate(Math.floor(gates.length / 3) - 1, -40), settle: 16 },
    straight: { state: gate(9, 160), settle: 16 },
    tuck: { state: tuck, settle: 24 },
    home: { state: all.find((s) => s.py / 256 > s.plan.finish - 260)!, settle: 24 },
    win: { state: last, end: { result: "win" }, p: 0.2, settle: 24 },
    win2: { state: last, end: { result: "win" }, p: 0.45, settle: 24 },
    winend: { state: last, end: { result: "win" }, p: 1, settle: 24 },
    clock: { state: out, end: { result: "loss", cause: "clock" }, p: 0.35, settle: 24 },
    clockend: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 24 },
    penalty: { state: miss, end: { result: "loss", cause: "penalty" }, p: 0.4, settle: 24 },
    slower: { state: miss, end: { result: "loss", cause: "slower" }, p: 0.4, settle: 24 },
    box: { state: last, end: { result: "win" }, p: 1, settle: 24, box: { score: "192", parts: parts(150, 42), line: "Finished in 1:31.28" } },
    boxloss: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 24, box: { score: "119", parts: parts(119, 0), line: "Out of time" } },
  };
}
