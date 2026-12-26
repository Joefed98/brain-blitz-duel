/**
 * Mahjong Solitaire's stamps before mahjongRev 6, played by seeded taps, Shuffles, Undos, Resets and hints and summed
 * (FNV-1a over every answer and result): mahjong-bridges-check compares the sum with the one recorded on main before
 * revision 6. Scripts only.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { mahjongCheckpoint, mahjongGameAt, mahjongLayoutOf, mahjongMoves, MAHJONG_CHECKPOINT_INTERVAL, MAHJONG_INPUT_BUTTON, MAHJONG_INPUT_TAP } from "../../src/lib/arcade/mahjong";
import { encodeMahjongRun, replayMahjongRun } from "../../src/lib/duel/mahjong";

export function mahjongOlderStampsSum(): string {
  let h = 0x811c9dc5;
  let x = 0x7654321;
  const rnd = (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
  const cases: [number | null, string | null][] = [[null, null], ...[1, 2, 4, 5].map((r) => [r, null] as [number, null]), ...["easy", "hard", "expert"].flatMap((l) => [2, 3, 4, 5].map((r) => [r, l] as [number, string]))];
  for (const [rev, level] of cases) {
    const game = mahjongGameAt(rev, level);
    for (let i = 0; i < 4; i++) {
      const seed = 5 + i * 17;
      let s = game.init(seed);
      const events: ArcadeInputEvent[] = [];
      const checkpoints: ReturnType<typeof mahjongCheckpoint>[] = [];
      let next = -1;
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        let input = null;
        if (rnd(30) === 0) {
          const moves = mahjongMoves(s.face, mahjongLayoutOf(s.face, s.rev));
          const r = rnd(24);
          let act: [number, number];
          if (r < 4) act = [MAHJONG_INPUT_BUTTON, r];
          else if (r === 4) act = [MAHJONG_INPUT_TAP, rnd(s.face.length)];
          else if (next >= 0) act = [MAHJONG_INPUT_TAP, next];
          else if (moves.length) {
            const m = moves[rnd(moves.length)]!;
            act = [MAHJONG_INPUT_TAP, m[0]];
            next = m[1];
            input = { t, k: act[0], a: act[1], b: 0, c: 0, d: 0 };
          } else act = [MAHJONG_INPUT_BUTTON, 0];
          if (!input) {
            next = -1;
            input = { t, k: act[0], a: act[1], b: 0, c: 0, d: 0 };
          }
        }
        s = game.step(s, input ? recordInput(events, input, game.inputRanges ?? []) : null);
        if (s.tick % MAHJONG_CHECKPOINT_INTERVAL === 0) checkpoints.push(mahjongCheckpoint(s));
      }
      const raw = encodeMahjongRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
      const text = `${raw}|${JSON.stringify(replayMahjongRun(seed, raw, rev, level))};`;
      for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 0x01000193) >>> 0;
    }
  }
  return h.toString(16);
}
if (import.meta.main) console.log(mahjongOlderStampsSum());
