import { CU, CURL_AIM, CURL_OPP_SHOW, CURL_OPP_TRAVEL, CURL_SLIDE, CURL_TRAVEL, pushForWeight, type CurlingState } from "../../../src/lib/arcade/curling";
import { CURL_VIEW_AIM, curlProject, curlStateView } from "../../../src/lib/arcade/curling.renderer";
import type { Driver, Play, Pt } from "../lib";

/** The rink's top on the recording screen. */
const TOP = 52;
const at = (x: number, y: number): Pt => {
  const p = curlProject(x, y, CURL_VIEW_AIM);
  return [p.sx, p.sy + TOP];
};
/** The stone in the hand. */
const STONE: Pt = [195, 692];
const TEE = at(0, 0);
const state = (d: Driver) => d.state<CurlingState>();
/** On until `test` holds, looking every `by` ticks. */
async function until(d: Driver, test: (s: CurlingState) => boolean, by = 4): Promise<void> {
  for (let i = 0; i < 1200 && !test(await state(d)); i += by) await d.step(by);
}
const aiming = (d: Driver) => until(d, (s) => s.phase === CURL_AIM, 2);

/** Pushes the stone up the ice at the speed that throws `weight`; `hook`: the last six ticks turn this many degrees right. */
async function push(d: Driver, weight: number, hook = 0, hold = 14): Promise<void> {
  const v = pushForWeight(weight) / 60;
  const n = hook ? 16 : 13;
  let [x, y] = STONE;
  await d.press([x, y]);
  await d.step(hold);
  for (let i = 1; i <= n; i++) {
    const a = i > n - 6 ? (hook * Math.PI) / 180 : 0;
    x += Math.sin(a) * v;
    y -= Math.cos(a) * v;
    await d.move([x, y]);
    if (i < n) await d.step();
  }
  await d.release();
  await d.step(2);
  const s = await state(d);
  if (s.phase !== CURL_SLIDE) throw new Error("the push threw nothing");
  d.log(`push for ${weight}: ${s.held![2]! >> 1}, turn ${s.held![2]! & 1}`);
}
const stones = async (d: Driver) => {
  const s = await state(d);
  return s.x.map((x, i) => (s.live[i] ? `${s.team[i] ? "red" : "mine"} ${Math.round(x / CU)},${Math.round(s.y[i]! / CU)}` : "")).filter(Boolean).join(" | ");
};
/** On until `ticks` before the stone in play stops (its speed falls by the same amount each tick, 179 of 4096ths). */
const nearRest = (d: Driver, ticks: number) => until(d, (s) => s.phase === CURL_TRAVEL && Math.hypot(s.vx[s.active]!, s.vy[s.active]!) < 179 * ticks);

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

export default (async (d) => {
  await unpainted(d);
  await aiming(d);
  await d.clip("Push up and let go", async () => {
    await d.step(26);
    await push(d, 300);
    await d.step(100);
  });
  await nearRest(d, 130);
  await d.clip("Push up and let go", async () => {
    await aiming(d);
    await d.step(38);
  });
  d.log(await stones(d));

  await d.step(4);
  await d.clip("Drag to aim, slide to start", async () => {
    await d.wait(300);
    for (const [home, away] of [
      [TEE, -84],
      [STONE, 84],
    ] as [Pt, number][]) {
      const there: Pt = [home[0] + away, home[1]];
      await d.press(home);
      await d.wait(160);
      await d.glide(there, 480);
      await d.wait(80);
      await d.release();
      // Left there a moment, off the thumb, then put back where it was.
      await d.wait(420);
      await d.press(there);
      await d.wait(100);
      await d.glide(home, 380);
      await d.wait(80);
      await d.release();
      await d.wait(220);
    }
  });

  // A stone left in the way of the red team's first throw, aimed off the clips; then the target goes back to the middle.
  const left = at(-155, 0);
  await d.press(TEE);
  await d.glide(left, 400);
  await d.release();
  await d.step(4);
  await push(d, 260);
  await until(d, (s) => s.phase === CURL_OPP_SHOW, 2);
  d.log(await stones(d));
  await d.clip(
    "The red ribbon is their throw",
    async () => {
      await until(d, (s) => s.phase === CURL_OPP_TRAVEL, 1);
    },
    { place: 7 },
  );
  // Its slide starts far down the ice, off the picture: on to where it comes in.
  await until(d, (s) => s.y[s.active]! < 480 * CU, 1);
  await d.clip(
    "The red ribbon is their throw",
    async () => {
      await aiming(d);
      await d.step(62);
    },
    { place: 8 },
  );
  d.log(await stones(d));
  await d.press(left);
  await d.glide(TEE, 400);
  await d.release();
  await d.step(4);

  await d.clip(
    "Hook the push to curl it",
    async () => {
      await d.step(24);
      await push(d, 460, 45);
      await d.step(90);
    },
    { place: 4 },
  );
  await nearRest(d, 135);
  await d.clip(
    "Hook the push to curl it",
    async () => {
      await aiming(d);
      await d.step(38);
    },
    { place: 5 },
  );
  d.log(await stones(d));

  await push(d, 228);
  await until(d, (s) => s.phase === CURL_TRAVEL && s.travelTicks >= 175);
  await d.clip(
    "Swipe ahead to carry it on",
    async () => {
      await d.step(20);
      let s = await state(d);
      const ahead = (): Pt => {
        const p = curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, curlStateView(s));
        return [p.sx, p.sy + TOP - 58];
      };
      const [x0, y0] = ahead();
      await d.press([x0 - 44, y0]);
      // Back and forth across the ice in front of it, a stroke every 9 ticks.
      for (let i = 1; s.travelTicks < 395 && s.phase === CURL_TRAVEL; i++) {
        await d.step();
        s = await state(d);
        if (s.phase !== CURL_TRAVEL) break;
        const [x, y] = ahead();
        await d.move([x - 44 * Math.cos((Math.PI * i) / 9), y]);
      }
      await d.release();
      await until(d, (x) => x.phase !== CURL_TRAVEL, 2);
      await d.step(38);
    },
    { place: 6 },
  );
  d.log(await stones(d));
}) satisfies Play;
