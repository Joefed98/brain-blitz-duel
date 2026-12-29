import { poolShot2, type PoolBall } from "../../../src/lib/arcade/pool";
import { simShot } from "../../pool-oracle";
import type { Driver, Play, Pt } from "../lib";

/** Seen from behind the white, the view the game opens with: the cue stands straight up from the foot of the screen. */
const CUE_X = 195;
const GRIP_Y = 640;
const DEG = 180 / Math.PI;
/** The game's own aim (radians) for the shot in hand; `to` sets it (between clips only: in a clip the finger turns it). */
const aim = (d: Driver, to?: number): Promise<number> =>
  d.page.evaluate((set) => {
    const el = document.querySelector("[data-game-region] [data-game-arena]") as unknown as Record<string, unknown>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let f = el[Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!] as any;
    for (; f; f = f.return)
      for (let h = f.memoizedState; h && typeof h === "object" && "next" in h; h = h.next) {
        const ref = h.memoizedState;
        const v = ref && typeof ref === "object" && "current" in ref ? ref.current : null;
        if (v && typeof v === "object" && "shots" in v && "angle" in v && !("tick" in v)) {
          if (set !== null) ref.current = { shots: v.shots, angle: set };
          return ref.current.angle as number;
        }
      }
    throw new Error("no aim");
  }, to ?? null);

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });
const still = async (d: Driver) => {
  for (let i = 0; i < 160 && (await d.state()).phase !== 0; i++) await d.step(5);
};
/** Takes the cue, pulls it back `px`, holds, pushes it through. */
async function shoot(d: Driver, px: number, pullMs = 600, hold = 280): Promise<void> {
  await d.press([CUE_X, GRIP_Y]);
  await d.wait(130);
  await d.glide([CUE_X, GRIP_Y + px], pullMs);
  await d.wait(hold);
  for (let i = 1; i <= 6; i++) {
    await d.move([CUE_X, GRIP_Y + px - ((px + 8) * i) / 6]);
    await d.step();
  }
  await d.release();
}
/** Drags across until the cue points at `angle`. */
async function turn(d: Driver, angle: number, from: Pt): Promise<void> {
  await d.press(from);
  await d.wait(250);
  let x = from[0];
  for (let i = 0; i < 260; i++) {
    const off = angle - (await aim(d));
    const left = Math.atan2(Math.sin(off), Math.cos(off)) * DEG;
    if (Math.abs(left) < 0.07) break;
    const size = Math.abs(left);
    x += Math.sign(left) * (size > 3 ? 2.8 : size > 1 ? 2 : 1.2);
    await d.move([x, from[1]]);
    await d.step();
  }
  await d.wait(200);
  await d.release();
}

/** The pull (px) of the shot that hits one of theirs first. */
const FOUL_PULL = 30;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The way to one of theirs (9 to 15) with nothing before it, a little either side too, pots nothing: the least turn over 8 degrees. */
export function theirs(balls: readonly PoolBall[], from: number): number {
  const cue = balls.find((b) => b.id === 0)!;
  const ways = balls
    .filter((b) => !b.down && b.id > 8)
    .map((b) => ({ b, a: Math.atan2(b.y - cue.y, b.x - cue.x) }))
    .filter(({ b, a }) =>
      [-0.6, 0, 0.6].every((off) => {
        const to = a + off / DEG;
        const end = simShot(balls as PoolBall[], { a: Math.round(Math.cos(to) * 4096), b: Math.round(Math.sin(to) * 4096), ...poolShot2(Math.round((FOUL_PULL / 90) * 1000), 0, 0) }, 9);
        return end.firstHit === b.id && !end.dropped.length;
      }),
    )
    .map(({ a }) => ({ a, by: Math.abs(wrap(a - from)) * DEG }))
    .filter((w) => w.by > 8)
    .sort((x, y) => x.by - y.by);
  if (!ways.length) throw new Error("none of theirs is in a clear line");
  return ways[0]!.a;
}

export default (async (d) => {
  /** Shots that only set the table for a clip. */
  const setup = async (angle: number, px: number) => {
    await aim(d, angle);
    await shoot(d, px, 200, 50);
    await d.wait(100);
    await still(d);
    await d.wait(650);
  };
  await unpainted(d);
  await d.wait(300);
  await setup(-1.9848, 70);
  await setup(-1.1085, 66);
  await d.clip("Pull back, push through", async () => {
    await d.wait(600);
    await shoot(d, 30, 700);
    await d.wait(100);
    await still(d);
    await d.wait(850);
  });
  await d.clip("Drag to aim", async () => {
    await d.wait(350);
    await turn(d, -2.2783, [85, 655]);
    await d.wait(500);
  });
  await d.clip("Leave a clear next pot", async () => {
    await d.wait(400);
    await shoot(d, 38);
    await d.wait(100);
    await still(d);
    await d.wait(1250);
  });
  await d.clip("Red dot low: it comes back", async () => {
    const [x, y] = await d.pt("[data-pool-tip]");
    await d.wait(500);
    await d.press([x, y + 6]);
    await d.wait(200);
    await d.glide([x, y + 31], 450);
    await d.wait(250);
    await d.release();
    await d.wait(500);
    await shoot(d, 54, 500, 200);
    // On until the view is back behind the white: the next clip starts from there.
    await d.wait(100);
    await still(d);
    await d.wait(500);
  });
  await setup(1.309, 20);
  // It touches no ball, a foul: on until its red words are gone.
  await d.wait(1700);
  await d.clip("Hit your own balls first", async () => {
    await d.wait(400);
    const s = await d.state();
    await turn(d, theirs(s.balls, await aim(d)), [130, 655]);
    await d.wait(350);
    await shoot(d, FOUL_PULL, 450, 200);
    await d.wait(100);
    await still(d);
    if ((await d.state()).fouls !== s.fouls + 1) throw new Error("no foul");
    await d.wait(1000);
  });
}) satisfies Play;
