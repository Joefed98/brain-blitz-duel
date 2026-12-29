import { SV_ROLE_NEAR, SV_V, svSetup, SWERVE_REV_AUTO, type SvState } from "../../../src/lib/arcade/swerve2";
import { SV_DRAG_GAIN } from "../../../src/lib/arcade/swerveLayout";
import type { Driver, Play, Pt } from "../lib";

/**
 * swerveRev 5: the gun fires by itself, so one thumb steers and the other only ever taps the Lance. The thumb flies the line the
 * field is laid out round (its own waypoints, a second apart), until the last clip, where it drags the ship onto an iron rock
 * with the ring full. Where the kinds of wave come is the same on every deal, so the ticks below hold for any example.
 */
const LANCE = "[data-swerve-lance]";

const till = async (d: Driver, t: number) => {
  while ((await d.tick()) < t) await d.step(Math.max(1, t - 1 - (await d.tick())));
};
/** Drags until the ship is steered to (a, b): it moves the way the thumb moves, from wherever the thumb lands. */
async function steer(d: Driver, a: number, b: number, from: Pt = [130, 610], step = 4.5): Promise<void> {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const s = await d.state<SvState>();
  const by: Pt = [(a - s.tx) / SV_DRAG_GAIN, (s.ty - b) / SV_DRAG_GAIN];
  const n = Math.max(3, Math.round(Math.hypot(...by) / step));
  const at: Pt = [box.x + from[0], box.y + from[1]];
  await d.press(at);
  await d.step(3);
  for (let i = 1; i <= n; i++) {
    await d.move([at[0] + (by[0] * i) / n, at[1] + (by[1] * i) / n]);
    await d.step();
  }
  await d.step(4);
  await d.release();
  await d.step(1);
}

export default (async (d) => {
  const { waves } = svSetup((d.puzzle as { seed: number }).seed, "normal", SWERVE_REV_AUTO);
  const spot = (i: number) => [waves[i]!.x / 256, waves[i]!.y / 256] as const;
  const tickOf = (i: number) => waves[i]!.z / SV_V;
  /** Drags to a wave's place once the wave before it is behind the ship. */
  const fly = async (i: number, step = 4, after = 38) => {
    await till(d, i ? tickOf(i - 1) + after : 58);
    const [a, b] = spot(i);
    const s = await d.state<SvState>();
    if (Math.abs(s.tx - a) + Math.abs(s.ty - b) > 2) await steer(d, a, b, [a < s.tx ? 190 : 130, 600], step);
  };
  const line = async (from: number, to: number) => {
    for (let i = from; i <= to; i++) await fly(i);
  };
  await till(d, 34);
  await d.clip("Just steer: the gun fires itself", async () => {
    await fly(0, 3);
    await fly(1, 3);
    await till(d, 213);
  }, { place: 1 });
  await d.step(); // so that this and the next can be shown apart
  // Two pairs of iron rocks, passed close on either side: four parts of the ring, then the fifth.
  await d.clip("Close passes charge the Lance", async () => {
    await line(2, 4);
    await till(d, 396);
  }, { place: 2 });
  await line(5, 7);
  await till(d, 566);
  // The iron crosses off the line a second in: the six teal rocks behind it light up.
  await d.clip("Full ring? Tap blue to cut a line", async () => {
    await fly(8);
    await fly(9, 4, 21);
    await till(d, 643);
    await d.tap(LANCE, { hold: 120, after: 0 });
    await fly(10);
    await till(d, 744);
  }, { place: 3 });
  await d.step();
  await d.clip("Fly through the shards", async () => {
    await line(11, 12);
    await till(d, 878);
  }, { place: 5 });
  await line(13, 18);
  await till(d, 1174);
  await d.clip("Four or more in one beam pays most", async () => {
    await fly(18);
    await fly(19, 6, 21);
    await till(d, 1254);
    await d.tap(LANCE, { hold: 120, after: 0 });
    await fly(20);
    await till(d, 1344);
  }, { place: 4 });
  await line(21, 25);
  await till(d, 1636);
  await d.clip("Hit a rock, lose shield and charge", async () => {
    await till(d, 1660);
    // The first iron rock of the pair, not the gap between them.
    const s = await d.state<SvState>();
    const rock = s.setup.rocks.find((r) => r.wave === 26 && r.role === SV_ROLE_NEAR)!;
    await steer(d, Math.round(rock.x / 256), Math.round(rock.y / 256), [150, 600], 5);
    await till(d, 1800);
  }, { place: 6 });
}) satisfies Play;
