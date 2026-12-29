/**
 * Summit's stamps before tripeaksRev 8, played by seeded taps, stock turns, undos and hints and summed (FNV-1a over every
 * answer and result): summit-park-check compares the sum with the one recorded on main before revision 8. Scripts only.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { TP_CARDS, TP_CHECKPOINT_INTERVAL, TP_INPUT_HINT, TP_INPUT_TAP, TP_INPUT_UNDO, TP_STOCK_PILE, tpCheckpoint, tpPlayable, tripeaksGameAt } from "../../src/lib/arcade/cards/tripeaks";
import { encodeTripeaksRun, replayTripeaksRun } from "../../src/lib/duel/cards";

export function summitOlderStampsSum(): string {
  let h = 0x811c9dc5;
  let x = 0x1234567;
  const rnd = (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
  const cases: [number | null, string | null][] = [[null, null], ...[1, 2, 3, 4, 5, 6, 7].map((r) => [r, null] as [number, null]), ...["easy", "hard", "expert"].flatMap((l) => [3, 4, 5, 6, 7].map((r) => [r, l] as [number, string]))];
  for (const [rev, level] of cases) {
    const game = tripeaksGameAt(rev, level);
    for (let i = 0; i < 5; i++) {
      const seed = i * 13;
      let s = game.init(seed);
      const events: ArcadeInputEvent[] = [];
      const checkpoints: ReturnType<typeof tpCheckpoint>[] = [];
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        let input = null;
        if (rnd(40) === 0) {
          const plays = Array.from({ length: TP_CARDS }, (_, c) => c).filter((c) => tpPlayable(s, c));
          const r = rnd(20);
          const act = r === 0 ? [TP_INPUT_TAP, rnd(29)] : r === 1 && level ? [TP_INPUT_UNDO, 0] : r === 2 && level ? [TP_INPUT_HINT, 0] : plays.length ? [TP_INPUT_TAP, plays[rnd(plays.length)]!] : [TP_INPUT_TAP, TP_STOCK_PILE];
          input = { t, k: act[0]!, a: act[1]!, b: 0, c: 0, d: 0 };
        }
        s = game.step(s, input ? recordInput(events, input, game.inputRanges ?? []) : null);
        if (s.tick % TP_CHECKPOINT_INTERVAL === 0) checkpoints.push(tpCheckpoint(s));
      }
      const raw = encodeTripeaksRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
      const { state, ...out } = replayTripeaksRun(seed, raw, rev, level);
      const text = `${raw}|${JSON.stringify(out)}|${JSON.stringify(state)};`;
      for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 0x01000193) >>> 0;
    }
  }
  return h.toString(16);
}
if (import.meta.main) console.log(summitOlderStampsSum());
