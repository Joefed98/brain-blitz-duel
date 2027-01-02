/**
 * Outpost's proved deal on outpostRev 3 (docs/arcade-standard/outpost.md "outpostRev 3"): the seeds a level deals are those
 * the practised player in scripts/outpost-valleys-player.ts takes to exactly 200 through the server's replay, at a person's
 * pace: 24 ticks between touches (HUMAN_LIMITS: 0.25 s to react, 0.15 s to move), 34 before a build or an upgrade. It sees
 * only what a player sees. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { vyAdvance, vyCheckpoint, vyDeal, vyQuietly, vyScore, vyStart, VY_BUILD, VY_UPGRADE, type VyCheckpoint, type VyLevel } from "../src/lib/arcade/outpostValleys";
import { encodeValleysRun, replayValleysRun, VY_CHECKPOINT_INTERVAL } from "../src/lib/duel/outpostValleys";
import { playRound, type Style } from "./outpost-valleys-player";
import { dealMain, type DealBank } from "./strategy-deal-lib";

/** The run string the phone sends for these inputs, played to its end. */
export function valleysRunString(seed: number, level: VyLevel, events: readonly ArcadeInputEvent[]): string {
  const deal = vyDeal(seed, level), at = new Map(events.map((e) => [e.t, e])), checkpoints: VyCheckpoint[] = [];
  const s = vyStart(deal);
  vyQuietly(() => {
    while (!s.ended) {
      vyAdvance(deal, s, at.get(s.tick + 1) ?? null);
      if (s.tick % VY_CHECKPOINT_INTERVAL === 0) checkpoints.push(vyCheckpoint(s));
    }
  });
  return encodeValleysRun({ seed, claimedScore: vyScore(s), events: [...events], endTick: s.tick, checkpoints });
}
/** The shortest gap between two touches, over what a person needs for the later one (0 or more: legal). */
export function valleysPace(events: readonly ArcadeInputEvent[]): number {
  let spare = Infinity, last = 0;
  for (const e of events) {
    spare = Math.min(spare, e.t - last - (e.a === VY_BUILD || e.a === VY_UPGRADE ? 34 : 24));
    last = e.t;
  }
  return spare;
}
/** The players tried on a deal. */
const STYLES: readonly Style[] = [{}, { salt: 1 }, { salt: 2, nerve: 30 }, { salt: 3, later: 0.25 }, { salt: 4, nerve: 40 }, { salt: 5, later: 0.8 }, { salt: 6 }, { salt: 7, later: 0.3, nerve: 30 }];

export const OUTPOST_VALLEYS_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/outpostDealValleys.server.ts", import.meta.url),
  witness: new URL("./fixtures/outpost-valleys-witness.json.gz", import.meta.url),
  constant: "OUTPOST_DEAL_VALLEYS",
  about: "Outpost's deals on outpostRev 3 (the valleys): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    for (const style of STYLES) {
      const run = playRound(seed, level, "practised", style, true);
      if (run.total === 200 && valleysPace(run.events!) >= 0) return encodeInputEvents(run.events!);
      // Far short: a deal it does not know how to hold.
      if (run.total < 170) return null;
    }
    return null;
  },
  problem: (seed, level, log) => {
    const events = decodeInputEvents(log);
    const r = replayValleysRun(seed, valleysRunString(seed, level, events), level);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if (r.parts.reduce((n, p) => n + p.points, 0) !== 200) return "its parts do not sum to 200";
    if (r.state.rejects) return `${r.state.rejects} actions refused`;
    if (valleysPace(events) < 0) return "two touches closer than a person's pace";
    return null;
  },
};

if (import.meta.main) await dealMain(OUTPOST_VALLEYS_BANK);
