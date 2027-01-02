/**
 * Tilt's proved deal on tiltRev 15 (docs/arcade-standard/tilt.md "tiltRev 15"): the seeds a level deals are those whose
 * planned run (scripts/tilt-plates-oracle.ts: a thumb on the pad, no new lean sooner than HUMAN_LIMITS' 0.15 s after the
 * last) the server grades exactly 200, every maze within its par. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { tiltCheckpoint, TILT_CHECKPOINT_INTERVAL, TILT_REV_PLATES, type TiltCheckpoint, type TiltState } from "../src/lib/arcade/tilt";
import { tiltPlateParts, tiltPlatesDealable, tiltPlatesGame } from "../src/lib/arcade/tiltPlates";
import { encodeTiltRun, replayTiltRun } from "../src/lib/duel/tilt";
import { dealMain, type BankLevel, type DealBank } from "./strategy-deal-lib";
import { tiltShortestDecision, TILT_LIMIT_TICKS } from "./tilt-deal-v13";
import { tiltPlatesRun } from "./tilt-plates-oracle";

const levelOf = (level: BankLevel) => (level === "normal" ? undefined : level);

/** The run string the phone sends for these inputs, played to its end. */
export function tiltPlatesRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[], rev: 15 | 16 = 15): string {
  const game = tiltPlatesGame(levelOf(level), rev);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: TiltCheckpoint[] = [];
  let s = game.init(seed) as TiltState;
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null) as TiltState;
    if (s.tick % TILT_CHECKPOINT_INTERVAL === 0) checkpoints.push(tiltCheckpoint(s));
  }
  return encodeTiltRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

export const TILT_PLATES_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/tiltDealPlates.server.ts", import.meta.url),
  witness: new URL("./fixtures/tilt-plates-witness.json.gz", import.meta.url),
  constant: "TILT_DEAL_PLATES",
  about: "Tilt's deals on tiltRev 15 (pressure plates): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    if (!tiltPlatesDealable(seed, levelOf(level))) return null;
    const run = tiltPlatesRun(seed, levelOf(level), TILT_LIMIT_TICKS);
    return tiltPlateParts(run.state).total === 200 ? encodeInputEvents(run.events) : null;
  },
  problem: (seed, level, log) => {
    const raw = tiltPlatesRunString(seed, level, decodeInputEvents(log));
    const r = replayTiltRun(seed, raw, TILT_REV_PLATES, levelOf(level));
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    const p = tiltPlateParts(r.state);
    if (p.mazes !== p.all || p.parsMet !== p.all) return "a part is short";
    const gap = tiltShortestDecision(raw);
    if (gap < TILT_LIMIT_TICKS) return `a decision ${gap} ticks after the last`;
    return null;
  },
};

if (import.meta.main) await dealMain(TILT_PLATES_BANK);
