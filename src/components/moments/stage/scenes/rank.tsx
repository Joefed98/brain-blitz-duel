/**
 * A rated rank change: the forge (signed A, 24 Dec 2026, on the hall of round 2, 25 Dec), and the two small ones at the top of the result page. Light
 * opens along cracks in the old emblem, which shakes harder as the tier's sound builds, until it bursts on the sound's
 * hit (promotion.ts); the new one lands with weight and settles, and the hall takes its colour.
 */
import type { TierId } from "@/lib/data/ratings";

import { type Env, type Scene, HUE, dark, hit, io, mix, out, out5, rand, seg } from "../engine";
import { FitLine, LitPicture, Mini, P, T, type MomentSeat } from "../pieces";
import { CRACKS, CRACK_FROM, CRACK_OPENS, crackStep, promotionTimes } from "../promotion";
import { onStage } from "./shared";

export interface ForgeData {
  /** The emblems' pictures, and each tier's colour (a hex). */
  oldEmblem: string;
  newEmblem: string;
  oldC: string;
  newC: string;
  tier: string;
  line: string;
  /** The player's own card before and after. */
  before: MomentSeat;
  after: MomentSeat;
}
const emblem = (e: Env) => (e.H < 700 ? 180 : 220);
/** How far down the new emblem has come, `k` ms after the burst: it drops, lands at LAND, sinks a little and settles. */
const LAND = 130;
export const landing = (k: number) => (k < LAND ? 1.5 - 0.5 * (k / LAND) ** 2 : 1 - 0.07 * Math.exp((LAND - k) / 130) * Math.sin(((k - LAND) / 420) * 2 * Math.PI));
/** How hard the old emblem shakes, 0 to 1: a tremble as the cracks open, then harder and harder with the sound. */
export function pressure(t: number, sound: number, at: number): number {
  if (t <= CRACK_FROM || t >= at) return 0;
  const heat = seg(t, CRACK_FROM, at);
  return 0.3 * heat * heat + 0.7 * Math.min(heat ** 3, seg(t, Math.min(sound, at - 300), at) ** 2);
}

const scenes = new Map<TierId | undefined, Scene<ForgeData>>();
/** The forge for a tier, always the same object: its burst is on that tier's sound. */
export function forgeSceneFor(tier: TierId | undefined): Scene<ForgeData> {
  let scene = scenes.get(tier);
  if (!scene) scenes.set(tier, (scene = makeForge(tier)));
  return scene;
}
const makeForge = (tier: TierId | undefined): Scene<ForgeData> => {
  const { burst: AT, sound, end } = promotionTimes(tier, false), quick = promotionTimes(tier, true), step = crackStep(AT);
  return {
  id: "forge",
  ms: end,
  holds: [[0, 350], [AT, end - 100]],
  short: [[0, AT - (430 * quick.burst) / 450], [quick.burst, AT], [quick.burst + 450, AT + 570], [quick.end, end]],
  shortHolds: [[0, 350], [quick.burst, end - 100]],
  stillOnSaver: true,
  render: (e, d) => {
    const s = emblem(e);
    return (
      <>
        <P k="old" w={s} h={s}>
          <LitPicture src={d.oldEmblem} size={s} />
        </P>
        <P k="new" w={s} h={s}>
          <LitPicture src={d.newEmblem} size={s} />
        </P>
        <P k="ref" w={s} h={s} className="mstage-emblem-under">
          <img src={d.newEmblem} width={s} height={s} alt="" className="mstage-img" />
        </P>
        <P k="m0" w={300} h={120}>
          <Mini seat={d.before} />
        </P>
        <P k="m1" w={300} h={120}>
          <Mini seat={d.after} />
        </P>
        <T k="kick" size={17} weight={700} stretch={104} tone="quiet">
          Promoted
        </T>
        <T k="tier" size={58} w={e.W}>
          <FitLine text={d.tier} width={e.W - 24} />
        </T>
        <T k="sub" size={16} weight={700} stretch={104} tone="quiet" w={e.W}>
          <FitLine text={d.line} width={e.W - 24} />
        </T>
      </>
    );
  },
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, s = emblem(e), fy = H * 0.5, l = dark(fy), heat = seg(t, CRACK_FROM, AT), y = fy - s * 0.42, c = d.newC;
    const after = seg(t, AT, AT + 60), rise = out(seg(t, AT, AT + 700));
    l.dim = mix(0.14, 0.3, seg(t, 0, 400)) + 0.45 * rise;
    l.floor = 1;
    l.wall = 1;
    const shake = pressure(t, sound, AT), beat = Math.floor(t / 33), j = shake * s * 0.075;
    put("old", { x: W / 2 + (rand(beat) - 0.5) * j, y: y + (rand(beat + 5) - 0.5) * j, r: (rand(beat + 11) - 0.5) * 7 * shake, s: 1 + 0.06 * heat, br: 0.9 + 0.7 * heat * heat, o: seg(t, 0, 300) * (1 - after) });
    // Light opens along the old emblem's cracks before it goes.
    if (t > CRACK_FROM && t < AT)
      for (let q = 0; q < CRACKS; q++) {
        const from = CRACK_FROM + q * step, g = seg(t, from, from + CRACK_OPENS);
        if (g <= 0) continue;
        const a = (q / CRACKS) * 6.283 + 0.5, pts: [number, number][] = [];
        for (let u = 0; u <= 5; u++) {
          const r = (u / 5) * g * s * 0.27, w = (rand(q * 9 + u) - 0.5) * 0.7;
          pts.push([W / 2 + Math.cos(a + w) * r, y + Math.sin(a + w) * r]);
        }
        fx.glowLine(pts, { i: 0.95, w: 1.4, c });
      }
    put("new", { x: W / 2, y, s: t < AT ? 1 : landing(t - AT), o: after, br: 1 + 1.4 * hit(t, AT, 420) });
    put("ref", { x: W / 2, y: fy * 2 - y - s * 0.16, sy: -1, o: 0.22 * after });
    fx.flash(0.75 * hit(t, AT, 220));
    fx.sparks(W / 2, y, t - AT, { n: 70, speed: 520, c, life: 900 });
    fx.sparks(W / 2, y, t - AT, { n: 26, speed: 300, c: d.oldC, life: 700, seed: 40 });
    fx.ring(W / 2, y, 60 + 380 * out(seg(t, AT, AT + 620)), { i: hit(t, AT, 620), c, w: 2.6 });
    for (let b = 0; b < 5; b++) {
      const q = b - 2, from = AT + 40 + Math.abs(q) * 90;
      l.beams.push({ x: W / 2 + q * W * 0.24, y: -70, tx: W / 2 + q * W * 0.1 + Math.sin(t / 900 + b) * 8, ty: fy + 16, w0: 12, w1: 60, c: b % 2 ? HUE.lampWarm : c, i: 0.42 * out(seg(t, from, from + 220)) });
    }
    l.glows.push(
      { x: W / 2, y, rx: 210, ry: 190, c: t < AT ? d.oldC : c, i: t < AT ? 0.18 * seg(t, 0, 300) + 0.35 * heat : 0.42 + 0.5 * hit(t, AT, 700) },
      { x: W / 2, y: fy + 16, rx: 180, ry: 30, c: t < AT ? d.oldC : c, i: 0.3 * seg(t, 100, 400) + 0.5 * after },
    );
    l.line = { x: W / 2, hw: (W / 2 + 10) * (t < AT ? 0.5 : out(seg(t, AT, AT + 500)) * 0.5 + 0.5) * seg(t, 60, 400), i: 0.6 + 0.6 * hit(t, AT, 500) + 0.5 * hit(t, AT + LAND, 420), c: t < AT ? d.oldC : c };
    put("kick", { x: W / 2, y: Math.max(H * 0.13, e.top + 16), o: seg(t, AT + 200, AT + 380) });
    put("tier", { x: W / 2, y: fy + (H < 700 ? 62 : 84), s: mix(1.4, 1, out5(seg(t, AT + 120, AT + 420))), o: seg(t, AT + 120, AT + 200) });
    put("sub", { x: W / 2, y: fy + (H < 700 ? 102 : 128), o: seg(t, AT + 420, AT + 600) });
    const my = H * 0.8;
    put("m0", { x: W / 2, y: my, o: seg(t, 100, 400) * (1 - after), br: 1 });
    put("m1", { x: W / 2, y: my, o: after, br: 1 + 0.6 * hit(t, AT + 150, 500) });
    l.glows.push({ x: W / 2, y: my, rx: 210, ry: 70, c, i: 0.3 * rise });
    return onStage(l, { up: 1.35, soft: 0.72, tone: t < AT ? d.oldC : c, toneI: t < AT ? 0.18 + 0.3 * heat : 0.9 });
  },
  };
};

/** The two small ones, at the top of the result page: division up lands with a little light, a demotion is told plainly. */
export interface StepData {
  emblem: string;
  c: string;
  /** Divisions held in this tier, of three, once it has landed. */
  bars: number;
  title: string;
  line: string;
}
const stepScene = (up: boolean): Scene<StepData> => ({
  id: up ? "rank-up" : "rank-down",
  ms: up ? 1300 : 900,
  holds: up ? [[0, 300], [520, 1290]] : [[0, 200], [350, 890]],
  render: (e, d) => (
    <>
      <P k="em" w={150} h={150}>
        <LitPicture src={d.emblem} size={150} />
      </P>
      {[0, 1, 2].map((i) => (
        <P key={i} k={`p${i}`} w={46} h={9} className="mstage-bar">
          <i data-k={`q${i}`} />
        </P>
      ))}
      <T k="ti" size={30} stretch={114} w={e.W}>
        <FitLine text={d.title} width={e.W - 24} />
      </T>
      <T k="su" size={16} weight={600} stretch={100} tone="quiet" w={e.W}>
        <FitLine text={d.line} width={e.W - 24} />
      </T>
    </>
  ),
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, l = dark(H * 2), y = H / 2 - 62, at = 500;
    l.dim = mix(0.3, 0.75, seg(t, 0, 300));
    put("em", { x: W / 2, y, o: seg(t, 0, 200), br: up ? 1 + 0.9 * hit(t, at, 400) : 0.92, s: up ? 1 + 0.08 * hit(t, at, 300) : 1 });
    for (let i = 0; i < 3; i++) {
      put(`p${i}`, { x: W / 2 + (i - 1) * 54, y: y + 104, sk: -18, o: seg(t, 0, 200) });
      const v = i < d.bars - 1 ? 1 : i < d.bars ? (up ? io(seg(t, 300, at)) : 1) : 0;
      put(`q${i}`, { sx: v, o: v > 0 ? 1 : 0 });
    }
    l.glows.push({ x: W / 2, y, rx: 170, ry: 150, c: d.c, i: up ? 0.16 + 0.4 * hit(t, at, 600) : 0.12 });
    if (up) fx.sparks(W / 2 + (d.bars - 2) * 54 + 26, y + 104, t - at, { n: 22, speed: 240, c: HUE.white });
    const k = seg(t, up ? at + 60 : 180, up ? at + 200 : 380);
    put("ti", { x: W / 2, y: y + 160, o: k, s: up ? mix(1.2, 1, out5(k)) : 1 });
    put("su", { x: W / 2, y: y + 194, o: k });
    return l;
  },
});
export const divisionUpScene = stepScene(true);
export const demotionScene = stepScene(false);
