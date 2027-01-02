import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { CIRCUIT_REV_SPLIT, CT_CROSS, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, ctIndex } from "../../../src/lib/arcade/circuit";
import { c3Follow, c3Heads, type C3State } from "../../../src/lib/arcade/circuit3";
import { ctLayout } from "../../../src/lib/arcade/circuit.renderer";
import { circuit3Player, PLAYERS } from "../../circuit3-bots";
import type { Play, Pt } from "../lib";

/**
 * The example's own deal (circuitRev 3). The made-up good player of scripts/circuit3-bots.ts looks at the live board every
 * tick and the finger makes its taps, so what is played follows the board whatever happened before; Overdrive is this
 * script's own, on the one finger.
 */
const OVERDRIVE = '[data-game-controls="overdrive"]';

export default (async (d) => {
  const { seed } = d.puzzle as unknown as { seed: number };
  const act = circuit3Player({ ...PLAYERS.good, slip: 0, miss: 0, od: false }, seed);
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const L = ctLayout(box.width, box.height, CIRCUIT_REV_SPLIT);
  const tile = (x: number, y: number): Pt => [box.x + L.bx + (x + 0.5) * L.cw, box.y + L.by + (y + 0.5) * L.ch];
  const state = () => d.state<C3State>();
  let split: ArcadeInputEvent | null = null;
  /**
   * Plays on until `test` holds (a tap is down for five ticks, the next one never sooner than a thumb's pace), or, with
   * `toSplit`, until the next thing the player would do is tap a crossing: that tap is kept in `split`.
   */
  const play = async (test: (s: C3State) => boolean, toSplit = false, most = 2_400) => {
    let lift = 0;
    for (let n = 0; n < most; n++) {
      const s = await state();
      if (lift && s.tick >= lift) {
        await d.release();
        lift = 0;
      }
      if (test(s) && !lift) return s;
      const ev = lift ? null : act(s);
      if (toSplit && ev && ev.k === CT_INPUT_TURN && s.grid[ctIndex(ev.a, ev.b)] === CT_CROSS) {
        split = ev;
        return s;
      }
      if (ev && ev.k !== CT_INPUT_OVERDRIVE) {
        await d.press(tile(ev.a, ev.b));
        lift = s.tick + 5;
      }
      await d.step();
    }
    throw new Error("the board never came to this stage: record it again");
  };
  const ready = (s: C3State) => c3Follow(s, c3Heads(s)[0]!, 12).cells.length;

  await play((s) => s.tick >= 60);
  await d.clip("Tap a tile to turn it", async () => {
    const at = (await state()).tick;
    await play((s) => s.tick >= at + 300 && s.pulse !== null);
  });
  await play((s) => !s.split && s.pulse !== null && ready(s) >= 4 && s.armed < 0);
  await d.clip("Hold Overdrive on good wire", async () => {
    await d.press(OVERDRIVE);
    await d.skipTo((s: C3State) => ready(s) < 2 || s.pulse === null, 240);
    await d.release();
    await d.wait(500);
  });
  await play(() => false, true);
  await d.clip("Tap a crossing to split", async () => {
    await d.wait(200);
    await d.tap(tile(split!.a, split!.b), { hold: 80, after: 0 });
    await play((s) => s.split !== null && s.split.a.length >= 2);
  });
  await d.clip("Both halves meet: a loop", async () => {
    const s = await play((x) => x.events.some((e) => (e.kind === "loop" || e.kind === "burn") && x.tick - e.t < 3));
    if (!s.events.some((e) => e.kind === "loop" && s.tick - e.t < 3)) throw new Error("a half burnt out: record it again");
    await d.wait(1_900);
  });
  const end = await state();
  d.log(`tick ${end.tick}, loops ${end.loops}, burns ${end.burns}, best ${end.bestLoop}`);
}) satisfies Play;
