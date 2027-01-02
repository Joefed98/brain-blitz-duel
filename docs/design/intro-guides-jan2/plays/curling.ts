import { CU, CURL_AIM, CURL_SLIDE, CURL_TRAVEL, curlCall, curlGoal, curlRunOutlook, curlThrowOutlook, type CurlingState } from "../../../../src/lib/arcade/curling";
import { CURL_VIEW_AIM, curlProject, curlStateView } from "../../../../src/lib/arcade/curling.renderer";
import type { Driver, Pt } from "../../../../scripts/staged-demos/lib";
import type { GuidePlay } from "../tools/record";
import { msAt, type Box } from "./kit";

/** curlRev 9's hand: drag the ghost, push up to the white mark, hold to sweep. One stone is the whole lesson. */
const TOP = 52;
const STONE: Pt = [195, 692];
const state = (d: Driver) => d.state<CurlingState>();
const r1 = (v: number) => Math.round(v * 10) / 10;
const round = (x: number, y: number, r: number): Box => [r1(x - r), r1(y - r), r * 2, r * 2];
const until = async (d: Driver, test: (s: CurlingState) => boolean, by = 2) => {
  for (let i = 0; i < 1500 && !test(await state(d)); i += by) await d.step(by);
};
/** Only touches and inputs are kept, so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

export default (async (d, notes) => {
  await unpainted(d);
  await until(d, (s) => s.phase === CURL_AIM);
  const s0 = await state(d);
  const on = (x: number, y: number) => curlProject(x, y, CURL_VIEW_AIM);
  const stones = (s: CurlingState) => s.x.map((x, i) => (s.live[i] ? `${s.team[i] ? "red" : "mine"} ${Math.round(x / CU)},${Math.round(s.y[i]! / CU)}` : "")).filter(Boolean).join(" | ");
  d.log(stones(s0), JSON.stringify(curlGoal(s0)));
  notes.tee = round(on(0, 0).sx, on(0, 0).sy, 30);
  notes.reds = s0.x.flatMap((x, i) => (s0.live[i] && s0.team[i] ? [round(on(x / CU, s0.y[i]! / CU).sx, on(x / CU, s0.y[i]! / CU).sy, 17)] : []));
  notes.stone = round(STONE[0], STONE[1] - TOP, 40);

  // Where to stop: as near the middle as the way is clear, with a hand's width to spare on every side of the aim.
  const clear = (x: number, y: number) => {
    const call = curlCall(0, x, y, 0);
    const o = curlThrowOutlook(s0, 0, call.broomX, 0, call.weight, 0);
    return o.live && o.hit < 0;
  };
  let spot = { x: 0, y: 0, far: 1e9 };
  for (let x = -70; x <= 70; x += 2)
    for (let y = -60; y <= 50; y += 2) {
      const far = Math.hypot(x, y);
      if (far < spot.far && [-4, 0, 4].every((a) => [-6, 0, 6].every((b) => clear(x + a, y + b)))) spot = { x, y, far };
    }
  const goal = curlGoal(s0);
  const red = Math.hypot(s0.x[goal.red]! / CU, s0.y[goal.red]! / CU);
  d.log(`stop at ${spot.x},${spot.y}: ${Math.round(spot.far)} cm, the red is ${Math.round(red)} cm`);
  if (spot.far > red - 15) throw new Error("no clear way inside the red");
  const ghost = on(spot.x, spot.y);
  notes.ghost = round(ghost.sx, ghost.sy, 22);
  notes.cm = { mine: Math.round(spot.far), red: Math.round(red) };

  const tee = on(0, 0);
  const GAIN = 0.75;
  const hand: Pt = [235, 420 + TOP];
  const end: Pt = [hand[0] + (ghost.sx - tee.sx) / GAIN, hand[1] + (ghost.sy - tee.sy) / GAIN];
  await d.clip("aim", async () => {
    await d.step(20);
    await d.press(hand);
    await d.step(8);
    await d.glide([hand[0] - 105, hand[1] - 30], 620);
    await d.step(8);
    await d.glide(end, 760);
    await d.step(16);
    await d.release();
    await d.step(20);
  });
  await d.step(2);
  const from = await d.tick();
  await d.clip("push", async () => {
    await d.step(14);
    await d.press(STONE);
    await d.step(10);
    await d.glide([STONE[0], STONE[1] - 150], 900);
    notes.mark = { at: msAt(await d.tick(), from) };
    await d.step(20);
    await d.release();
    await d.step(2);
    const s = await state(d);
    if (s.phase !== CURL_SLIDE) throw new Error("the push threw nothing");
    await d.step(64);
  });
  // The run: the broom goes down as the stone sets off and comes up as the ring meets the gold.
  await until(d, (s) => s.phase === CURL_TRAVEL, 1);
  const look = async () => {
    const s = await state(d);
    if (s.phase !== CURL_TRAVEL) return null;
    const o = curlRunOutlook(s);
    const v = curlStateView(s);
    return { s, short: o.y - spot.y, ring: curlProject(o.x, o.y, v), gold: curlProject(spot.x, spot.y, v), me: curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, v) };
  };
  const track: number[][] = [];
  const row = (l: NonNullable<Awaited<ReturnType<typeof look>>>, t0: number) => track.push([msAt(l.s.tick, t0), Math.round(l.short), r1(l.me.sx), r1(l.me.sy), r1(l.ring.sx), r1(l.ring.sy), r1(l.gold.sx), r1(l.gold.sy), r1(l.gold.k * 100)]);
  const slow = (s: CurlingState) => Math.hypot(s.vx[s.active]!, s.vy[s.active]!) < 179 * 100;
  let up = 0;
  await d.clip("sweep", async () => {
    const t0 = await d.tick();
    let down = false;
    for (let i = 0; i < 700; i++) {
      const l = await look();
      if (!l) throw new Error("it stopped before it was shown");
      if (i % 3 === 0) row(l, t0);
      if (!down && !up && l.s.travelTicks >= 34) {
        down = true;
        notes.down = msAt(l.s.tick, t0);
        await d.press([195, TOP + 590]);
      }
      if (down && l.short <= 4) {
        down = false;
        up = msAt(l.s.tick, t0);
        notes.up = up;
        await d.release();
      }
      if (up && slow(l.s)) break;
      await d.step();
    }
  });
  notes.sweep = track;
  d.log(`swept ${String(notes.down)} to ${String(notes.up)}; ${track.map((t) => `${t[0]}:${t[1]}`).join(" ")}`);
  const rest = await d.tick();
  await d.clip("rest", async () => {
    await until(d, (s) => s.phase !== CURL_TRAVEL, 1);
    notes.rest = { stopped: msAt(await d.tick(), rest) };
    await d.step(80);
  });
  const s1 = await state(d);
  const v = curlStateView(s1);
  const p = (x: number, y: number) => curlProject(x, y, v);
  notes["rest.tee"] = round(p(0, 0).sx, p(0, 0).sy, 30);
  notes["rest.all"] = s1.x.flatMap((x, i) => (s1.live[i] ? [{ red: Boolean(s1.team[i]), box: round(p(x / CU, s1.y[i]! / CU).sx, p(x / CU, s1.y[i]! / CU).sy, 20) }] : []));
  d.log(stones(s1));
}) satisfies GuidePlay;
