/** Slipstream's moments for looks-stills.ts: a ridden race, stopped where the signed pictures stand. `--level=normal:3` is Normal's fourth deal. */
import { SLIPSTREAM_REV_2, SS_CHECKPOINT_INTERVAL, SS_DIST, SS_LAP, SS_M, slipstreamCheckpoint, slipstreamGameFor, slipstreamPlace, type SlipstreamState } from "../../../src/lib/arcade/slipstream";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { slipstreamOpenAttack } from "../../../src/lib/arcade/slipstreamHud.renderer";
import { encodeSlipstreamRun } from "../../../src/lib/duel/slipstream";
import { SLIPSTREAM_DEALS } from "../../../src/lib/duel/slipstreamDeal.server";
import type { Level } from "../../../src/lib/levels/levels";
import { ORACLE_PLANS, slipstreamOracleEvents, slipstreamRideEvents } from "../../slipstream-oracle";
import type { Still } from "../looks-stills";

const parse = (id: string) => ({ level: id.split(":")[0] as Level, n: Number(id.split(":")[1] ?? 0) });
const seedOf = (id: string) => SLIPSTREAM_DEALS[parse(id).level][parse(id).n]!;
const lv = (id: string): Level | null => (parse(id).level === "normal" ? null : parse(id).level);
export const puzzle = (id: string) => ({ type: "slipstream", seed: seedOf(id), slipstreamRev: SLIPSTREAM_REV_2, timeLimitMs: 78_000, ...(lv(id) ? { level: lv(id) } : {}) });
/** Every state of a run from its log. */
function all(id: string, events: readonly ArcadeInputEvent[]): SlipstreamState[] {
  const g = slipstreamGameFor(lv(id), SLIPSTREAM_REV_2), log = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seedOf(id));
  const out = [s];
  while (!g.isOver(s)) out.push((s = g.step(s, log.get(s.tick + 1) ?? null)));
  return out;
}
const kept = new Map<string, ArcadeInputEvent[]>();
/** The oracle's winning ride, and a plain one that comes in behind (a win too: any place is; only a race nobody rode is lost). */
const best = (id: string) => kept.get(id) ?? (kept.set(id, slipstreamOracleEvents(seedOf(id), lv(id), ORACLE_PLANS, SLIPSTREAM_REV_2).events), kept.get(id)!);
const beaten = (id: string) => {
  const rides = [60, 45, 35, 25, 15, 1].map((finalM) => slipstreamRideEvents(seedOf(id), { ...ORACLE_PLANS[0]!, finalM, jumpE: 990, bridgeE: 300, swoop: 0, cover: 0 }, lv(id), SLIPSTREAM_REV_2));
  return (rides.find((r) => r.state.ended === 1 && slipstreamPlace(r.state) === 2) ?? rides.find((r) => r.state.ended === 1 && slipstreamPlace(r.state) > 1) ?? rides[5]!).events;
};
/** A ride that takes it by a third of a metre, a rival on the inside: the box's winning photograph. */
const byAWheel = (id: string) => slipstreamRideEvents(seedOf(id), { ...ORACLE_PLANS[0]!, finalM: 50, jumpE: 600, bridgeE: 300, swoop: 0, cover: 0 }, lv(id), SLIPSTREAM_REV_2).events;
export function answer(id: string): string {
  const events = best(id), run = all(id, events), end = run[run.length - 1]!;
  return encodeSlipstreamRun({ seed: seedOf(id), claimedScore: slipstreamGameFor(lv(id), SLIPSTREAM_REV_2).score(end), events, endTick: end.tick, checkpoints: run.filter((s) => s.tick && s.tick % SS_CHECKPOINT_INTERVAL === 0).map(slipstreamCheckpoint) });
}
export const states = (id: string): SlipstreamState[] => all(id, best(id));
export const losing = (id: string): SlipstreamState[] => all(id, beaten(id));
export function stills(id: string): Record<string, Still> {
  const run = states(id), last = run[run.length - 1]!, unridden = all(id, []), idle = unridden[unridden.length - 1]!;
  const from = (m: number) => run.findIndex((s) => s.pos / SS_M >= m), at = (m: number) => run[from(m)]!;
  const pick = (ok: (s: SlipstreamState) => boolean, m = 0) => run.slice(from(m)).find(ok) ?? at(m + 40);
  const late = run.findLast((s) => s.pos < SS_DIST - 6 * SS_M)!, out: SlipstreamState = { ...late, ended: 2, endTick: late.tick };
  const parts = (a: number, b: number): [string, number][] => [["Race", a], ["Finish time", b]];
  return {
    start: { state: at(8), settle: 16 },
    tow: { state: pick((s) => s.draft >= 0 && s.draftTicks > 60, 30), settle: 24 },
    mid: { state: at((2 * SS_LAP) / SS_M - 11.5), settle: 16 },
    bend: { state: at(100), settle: 16 },
    sprint: { state: pick((s) => s.sprint === 1 && s.draft < 0, 120), settle: 24 },
    climb: { state: pick((s) => s.height > 200, 60), settle: 24 },
    cover: { state: pick((s) => slipstreamOpenAttack(s) !== null, 60), settle: 16 },
    straight: { state: at(275), settle: 16 },
    home: { state: at(SS_DIST / SS_M - 24), settle: 24 },
    win: { state: last, end: { result: "win" }, p: 0.18, settle: 24 },
    winend: { state: last, end: { result: "win" }, p: 1, settle: 24 },
    outsprinted: { state: idle, end: { result: "loss", cause: "outsprinted" }, p: 0.4, settle: 24 },
    outend: { state: idle, end: { result: "loss", cause: "outsprinted" }, p: 1, settle: 24 },
    clock: { state: out, end: { result: "loss", cause: "clock" }, p: 0.4, settle: 24 },
    clockend: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 24 },
    // The box's photo strips are cropped from these three, before the loss dims.
    photowin: { state: all(id, byAWheel(id)).at(-1)!, end: { result: "win" }, p: 0.02, settle: 24 },
    photoout: { state: idle, end: { result: "loss", cause: "outsprinted" }, p: 0.1, settle: 24 },
    photoclock: { state: out, end: { result: "loss", cause: "clock" }, p: 0.1, settle: 24 },
    box: { state: last, end: { result: "win" }, p: 1, settle: 24, box: { score: "190", parts: parts(150, 40), line: "1st in 58.4 s" } },
    boxout: { state: idle, end: { result: "loss", cause: "outsprinted" }, p: 1, settle: 24, box: { score: "0", parts: parts(0, 0), line: "finished" } },
    boxclock: { state: out, end: { result: "loss", cause: "clock" }, p: 1, settle: 24, box: { score: "141", parts: parts(141, 0), line: "Out of time" } },
  };
}
