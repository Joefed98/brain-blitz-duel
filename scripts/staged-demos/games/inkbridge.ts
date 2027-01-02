import type { InkState } from "../../../src/lib/arcade/inkBridge";
import { PULL_ONE } from "../../../src/lib/arcade/inkPluck";
import { LEAN_PER_PX, pluckReach } from "../../../src/lib/arcade/inkPluckHand";
import { bowLayout } from "../../../src/lib/arcade/inkRainbow.renderer";
import { aimFor, still } from "../../ink-pluck-players";
import type { Play, Pt } from "../lib";

const DROP = '[aria-label="Drop"]';
/** Where the thumb takes hold: an empty part of the sky, under the bridges and clear of them. */
const HOLD_Y = 520;

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const at = bowLayout(box), foot = box.height / at.k;
  const pt = (x: number, y: number): Pt => [box.x + at.x + x * at.k, box.y + y * at.k];
  /** The proved line of the drop being played, drawn by the finger. */
  const draw = async (ms: number, after: number) => {
    const s = await d.state<InkState>(), [l] = s.list[s.level]!.ref as unknown as [[number, number, number, number]];
    await d.drag([pt(l[0], l[1]), pt(l[2], l[3])], ms, { hold: 150, end: 120, after });
  };
  const potted = async (drop: number) => {
    if (!(await d.skipTo((s: InkState) => s.levels > drop || s.fails > 0, 400)) || (await d.state<InkState>()).fails) throw new Error(`inkbridge: drop ${drop + 1} was not potted`);
  };
  /** Takes hold as the coin falls, pulls as far as the pot asks, and lets go on the landing. */
  const pluck = async (x: number, grab: number, ms: number) => {
    await d.tap(DROP, { hold: 100, after: grab });
    await d.skipTo((s: InkState) => Boolean(s.pluck!.next), 60);
    const s = await d.state<InkState>(), lvl = s.list[s.level]!, next = s.pluck!.next!;
    const aim = aimFor(still(lvl), s.pluck!.bridges, next);
    if (!aim) throw new Error("inkbridge: no pull pots it");
    d.log(`pull ${aim.pull}, lean ${aim.lean}, lands in ${next.at - s.tick} ticks`);
    await d.press(pt(x, HOLD_Y));
    await d.glide(pt(x + aim.lean / LEAN_PER_PX, HOLD_Y + (aim.pull / PULL_ONE) * pluckReach(HOLD_Y, foot)), ms);
    await d.skipTo((now: InkState) => now.tick >= next.at - 1, 120);
    await d.release();
    await d.wait(60);
  };
  await d.clip("Draw a bridge under the coin", async () => {
    await d.wait(500);
    await draw(900, 700);
  });
  await d.clip("Tap the gold button to drop it", async () => {
    await d.wait(300);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(0);
    await d.wait(800);
  });
  await d.skipTo((s: InkState) => s.level === 1 && !s.pluck!.cheer, 300);
  await d.clip("Too far to roll: draw a short one", async () => {
    await d.wait(500);
    await draw(900, 800);
  });
  await d.clip("Pull anywhere, let go as it lands", async () => {
    await d.wait(300);
    await pluck(190, 120, 420);
    await potted(1);
    await d.wait(900);
  });
  await d.skipTo((s: InkState) => s.level === 2 && !s.pluck!.cheer, 300);
  await draw(700, 300);
  await d.clip("A further pull throws it higher", async () => {
    await d.wait(500);
    await pluck(250, 120, 420);
    await potted(2);
    await d.wait(900);
  });
}) satisfies Play;
