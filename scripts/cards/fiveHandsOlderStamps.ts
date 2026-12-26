/**
 * Five Hands' stamps before fiveHandsRev 5, played by random taps and summed (FNV-1a over every answer and result):
 * fivehands-draft-check compares the sum with the one recorded on main before the draft. Scripts only.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FH_CHECKPOINT_INTERVAL, FH_INPUT_HINT, FH_INPUT_PICK, FH_INPUT_PLACE, fhCheckpoint, fiveHandsGameAt } from "../../src/lib/arcade/cards/fiveHands";
import { encodeFiveHandsRun, replayFiveHandsRun } from "../../src/lib/duel/cards";

export function fhOlderStampsSum(): string {
  let h = 0x811c9dc5;
  let x = 0x1234567;
  const rnd = (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
  const cases: [number | null, string | null][] = [[null, null], [1, null], [2, null], [3, null], [4, null], ...["easy", "hard", "expert"].flatMap((l) => [[3, l], [4, l]] as [number, string][])];
  for (const [rev, level] of cases) {
    const game = fiveHandsGameAt(rev, level);
    for (let i = 0; i < 12; i++) {
      const seed = 5000 + i * 37;
      let s = game.init(seed);
      const events: ArcadeInputEvent[] = [];
      const checkpoints: ReturnType<typeof fhCheckpoint>[] = [];
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        const r = rnd(30);
        const input = r > 1 ? null : { t, k: s.turn >= 20 ? FH_INPUT_PICK : r === 1 && level && rnd(4) === 0 ? FH_INPUT_HINT : FH_INPUT_PLACE, a: rnd(5), b: 0, c: 0, d: 0 };
        s = game.step(s, input ? recordInput(events, input, game.inputRanges) : null);
        if (s.tick % FH_CHECKPOINT_INTERVAL === 0) checkpoints.push(fhCheckpoint(s));
      }
      const raw = encodeFiveHandsRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
      const out = replayFiveHandsRun(seed, raw, rev, level);
      const text = `${raw}|${out.score}|${out.total}|${out.made}|${out.column}|${out.flagged ? 1 : 0};`;
      for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 0x01000193) >>> 0;
    }
  }
  return h.toString(16);
}
if (import.meta.main) console.log(fhOlderStampsSum());
