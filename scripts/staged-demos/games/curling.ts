import { CU, CURL_AIM, CURL_OPP_SHOW, CURL_OPP_TRAVEL, CURL_TRAVEL, curlCall, curlOnFrost, curlRunOutlook, curlThrowOutlook, type CurlingState } from "../../../src/lib/arcade/curling";
import { CURL_VIEW_AIM, curlProject } from "../../../src/lib/arcade/curling.renderer";
import { PUSH9, push9Weight } from "../../../src/lib/arcade/curlingGuide";
import type { Driver, Play, Pt } from "../lib";

/** The stone in the hand, a place on the ice by the house, and where the thumb holds the ice (clear of the stone). */
const STONE: Pt = [195, 692];
const HOUSE: Pt = [195, 330];
const ICE: Pt = [306, 610];
const state = (d: Driver) => d.state<CurlingState>();
/** On until `test` holds, looking every `by` ticks. */
async function until(d: Driver, test: (s: CurlingState) => boolean, by = 2): Promise<void> {
  for (let i = 0; i < 1400 && !test(await state(d)); i += by) await d.step(by);
}
const aiming = (d: Driver) => until(d, (s) => s.phase === CURL_AIM);

type Ghost = { x: number; y: number };
/** Where the finger goes from HOUSE to put the ghost, from the button, at `g` (it goes three quarters as far as the finger). */
const fingerAt = (g: Ghost): Pt => {
  const [a, b] = [curlProject(0, 0, CURL_VIEW_AIM), curlProject(g.x, g.y, CURL_VIEW_AIM)];
  return [HOUSE[0] + (b.sx - a.sx) / 0.75, HOUSE[1] + (b.sy - a.sy) / 0.75];
};
/** The stone a push `past` the mark would hit first with the ghost at `g` (its index, or -1), by the game's own forecast. */
const hitBy = (s: CurlingState, g: Ghost, past: number): number => {
  const call = curlCall(0, g.x, g.y, 0);
  return curlThrowOutlook(s, 0, call.broomX, 0, push9Weight(PUSH9.call + past, call.weight)!, 0).hit;
};
/** The place nearest `near` where the test holds there and a little to either side. */
function placeFor(near: Ghost, test: (g: Ghost) => boolean): Ghost {
  const all: Ghost[] = [];
  for (let x = -120; x <= 120; x += 6) for (let y = -12; y <= 90; y += 12) all.push({ x, y });
  all.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
  const g = all.find(({ x, y }) => [-6, 0, 6].every((dx) => test({ x: x + dx, y })));
  if (!g) throw new Error("no such aim");
  return g;
}

/** Pushes up to the white mark (or `past` px beyond it), rests there, and lets go. */
async function push(d: Driver, ms: number, rest: number, past = 0): Promise<void> {
  await d.press(STONE);
  await d.wait(160);
  await d.glide([STONE[0], STONE[1] - PUSH9.call - past], ms);
  await d.wait(rest);
  await d.release();
  await d.step(2);
  if ((await state(d)).phase === CURL_AIM) throw new Error("the push threw nothing");
}
/** How far short of the button the running stone would stop as it stands (cm), or null with none running. */
const short = (s: CurlingState): number | null => (s.phase === CURL_TRAVEL && s.live[s.active] ? curlRunOutlook(s).y : null);
/** How far down the ice the stone is to stop (cm from the button). */
let goal = 0;
const mine = (s: CurlingState) => s.thrown - 1;
/** The stone is on frost, or comes to it within `ahead` cm, and needs the broom. */
const needs = (ahead: number) => (s: CurlingState) => {
  const y = short(s);
  return y === null ? s.phase === CURL_AIM : y > goal + 14 && (curlOnFrost(s, mine(s), s.y[s.active]!) || curlOnFrost(s, mine(s), s.y[s.active]! - ahead * CU));
};
/** Holds the ice until the stone would stop on the button, then lets go. */
async function sweep(d: Driver): Promise<void> {
  const from = (await state(d)).tick;
  await d.press(ICE);
  await until(d, (s) => {
    const y = short(s);
    return y === null || y <= goal + 2;
  }, 1);
  await d.release();
  await d.step();
  const s = await state(d);
  d.log(`swept ${from} to ${s.tick}, would stop at ${short(s)}`);
}
const stones = async (d: Driver) => {
  const s = await state(d);
  return s.x.map((x, i) => (s.live[i] ? `${s.team[i] ? "red" : "mine"} ${Math.round(x / CU)},${Math.round(s.y[i]! / CU)}` : "")).filter(Boolean).join(" | ");
};

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

/** curlRev 9: drag a ghost stone to aim, push up to the white mark and let go, hold the ice to sweep through the frost. */
export default (async (d) => {
  await unpainted(d);
  await aiming(d);
  // The first stone off the clips, wide of the middle and left short by the frost: the game's own opening hint goes with it.
  for (let i = 0; i < 2; i++) {
    await d.press(HOUSE);
    await d.step(6);
    await d.glide([HOUSE[0] - 65, HOUSE[1]], 400);
    await d.step(6);
    await d.release();
    await d.step(12);
  }
  await push(d, 500, 120);
  await aiming(d);
  // Its verdict is read before the next is aimed.
  await d.step(70);
  d.log(await stones(d));

  // The way to the button runs into a stone: the nearest place to it with a clear way is aimed at.
  const sheet = await state(d);
  const clear = placeFor({ x: 0, y: 0 }, (g) => hitBy(sheet, g, 0) < 0);
  goal = clear.y;
  d.log("aims at", clear);
  await d.clip("Drag to aim the ghost stone", async () => {
    await d.wait(450);
    await d.press(HOUSE);
    await d.wait(160);
    const to = fingerAt(clear);
    await d.glide([HOUSE[0] + (to[0] - HOUSE[0]) * 1.5, to[1]], 800);
    await d.wait(260);
    await d.glide(to, 450);
    await d.wait(160);
    await d.release();
    await d.wait(350);
  });
  await d.clip("Push up to the white mark", async () => {
    await d.wait(250);
    await push(d, 1000, 420);
    await d.step(80);
  });
  // On to just before the frost.
  await until(d, needs(70), 1);
  d.log(`frost at tick ${(await state(d)).tick}, ${await stones(d)}`);
  await d.clip("Hold to sweep through the frost", async () => {
    await until(d, needs(8), 1);
    await sweep(d);
    await d.step(30);
  });
  // Any frost still to come, swept unseen.
  for (let i = 0; i < 3 && (await state(d)).phase === CURL_TRAVEL; i++) {
    await until(d, (s) => s.phase !== CURL_TRAVEL || needs(8)(s) || Math.hypot(s.vx[s.active]!, s.vy[s.active]!) < 179 * 110, 1);
    if (!needs(8)(await state(d))) break;
    await sweep(d);
  }
  await until(d, (s) => s.phase !== CURL_TRAVEL || Math.hypot(s.vx[s.active]!, s.vy[s.active]!) < 179 * 110, 1);
  await d.clip("Hold to sweep through the frost", async () => {
    await until(d, (s) => s.phase !== CURL_TRAVEL, 1);
    await d.step(30);
  });
  d.log(await stones(d));
  await until(d, (s) => s.phase === CURL_OPP_SHOW, 1);
  await d.clip("The red ribbon is their throw", async () => {
    await until(d, (s) => s.phase === CURL_OPP_TRAVEL, 1);
  });
  // Its slide starts far down the ice, off the picture: on to where it comes in.
  await until(d, (s) => s.y[s.active]! < 480 * CU, 1);
  await d.clip("The red ribbon is their throw", async () => {
    await aiming(d);
    await d.step(50);
  });
  d.log(await stones(d));
  await d.step(70);

  // A push well past the mark, aimed off the clips so that it strikes the red nearest the middle.
  const now = await state(d);
  const reds = now.x.map((x, i) => ({ x: x / CU, y: now.y[i]! / CU, i })).filter(({ i }) => now.live[i] && now.team[i]);
  const red = reds.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]!;
  const strike = placeFor(red, (g) => hitBy(now, g, 75) === red.i);
  d.log("strikes", red, "aiming at", strike);
  await d.press(HOUSE);
  await d.step(6);
  await d.glide(fingerAt(strike), 500);
  await d.wait(160);
  await d.release();
  await d.step(4);
  await d.clip("Push past the mark to hit a red", async () => {
    await d.wait(250);
    await push(d, 900, 350, 75);
    await d.step(40);
  });
  await until(d, (s) => s.phase === CURL_TRAVEL, 1);
  const hits = (await state(d)).hits;
  await until(d, (s) => s.phase !== CURL_TRAVEL || s.y[s.active]! < 420 * CU, 1);
  await d.clip("Push past the mark to hit a red", async () => {
    await until(d, (s) => s.phase !== CURL_TRAVEL || s.hits > hits, 1);
    await d.step(75);
  });
  const after = await state(d);
  d.log(`hits ${hits} to ${after.hits}`, await stones(d));
  if (after.live[red.i] && Math.hypot(after.x[red.i]! / CU - red.x, after.y[red.i]! / CU - red.y) < 30) throw new Error("the red is where it was");
  d.log(await stones(d));
}) satisfies Play;
