/**
 * Free Cell's stamps before freecellRev 8, played by random moves, undos, resets and hints and summed (FNV-1a over every
 * answer and result): freecell-costs-check compares the sum with the one recorded on main before revision 8. Scripts only.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FC_CHECKPOINT_INTERVAL, FC_INPUT_HINT, FC_INPUT_MOVE, FC_INPUT_RESET, FC_INPUT_TAP, FC_INPUT_UNDO, fcCheckpoint, freecellGameAt } from "../../src/lib/arcade/cards/freecell";
import { encodeFreecellRun, replayFreecellRun } from "../../src/lib/duel/cards";

export function fcOlderStampsSum(): string {
  let h = 0x811c9dc5;
  let x = 0x7654321;
  const rnd = (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
  const cases: [number | null, string | null][] = [[null, null], ...[1, 2, 3, 4, 5, 6, 7].map((r) => [r, null] as [number, null]), ...["easy", "hard", "expert"].flatMap((l) => [5, 6, 7].map((r) => [r, l] as [number, string]))];
  for (const [rev, level] of cases) {
    const game = freecellGameAt(rev, level);
    for (let i = 0; i < 4; i++) {
      const seed = i * 29;
      let s = game.init(seed);
      const events: ArcadeInputEvent[] = [];
      const checkpoints: ReturnType<typeof fcCheckpoint>[] = [];
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        const r = rnd(30);
        const kinds = [FC_INPUT_TAP, FC_INPUT_TAP, FC_INPUT_TAP, FC_INPUT_MOVE, FC_INPUT_MOVE, FC_INPUT_UNDO, rnd(6) === 0 ? FC_INPUT_RESET : FC_INPUT_TAP, level && rnd(5) === 0 ? FC_INPUT_HINT : FC_INPUT_TAP];
        const col = rnd(8);
        const input = r > 0 ? null : { t, k: kinds[rnd(8)]!, a: col, b: Math.max(0, s.cols[col]!.length - 1 - rnd(2)), c: rnd(13), d: 0 };
        s = game.step(s, input ? recordInput(events, input, game.inputRanges ?? []) : null);
        if (s.tick % FC_CHECKPOINT_INTERVAL === 0) checkpoints.push(fcCheckpoint(s));
      }
      const raw = encodeFreecellRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
      const out = replayFreecellRun(seed, raw, rev, level);
      const text = `${raw}|${out.score}|${out.home}|${out.sorted}|${out.moves}|${out.undos}|${out.resets}|${out.hints}|${out.flagged ? 1 : 0};`;
      for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 0x01000193) >>> 0;
    }
  }
  return h.toString(16);
}
if (import.meta.main) console.log(fcOlderStampsSum());
