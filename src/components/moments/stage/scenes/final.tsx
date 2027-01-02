/**
 * The final round: the Captain calls it (signed C, 24 Dec 2026, on the hall of round 2, 25 Dec). The lamps go out one by one, Captain Joulz drops in,
 * takes it in the knees and puts his fist up, and the hall comes back on with it. Then the two players it is between and
 * what is in it, from totals the room has already seen. He is forty pictures on one sheet (captainSheet.ts); a phone that
 * hasn't unpacked them by the first frame plays the whole moment without him.
 */
import { type Scene, HUE, clamp, dark, hit, mix, out, out5, seg, strike, warp } from "../engine";
import { Cat, FitLine, P, Rank, T, type MomentSeat } from "../pieces";
import type { CaptainSheet } from "../captainSheet";
import { Lamps, MARKS, cardLight, lampY, lamps, onStage, toIntro } from "./shared";

export interface FinalData {
  rounds: number;
  type: string;
  category: string;
  /** The category's colour, a hex. */
  c: string;
  /** Left and right, and the two lines under them (finalWords.ts). */
  seats: readonly [MomentSeat, MomentSeat] | null;
  line: string;
  under: string | null;
  captain: CaptainSheet | null;
}
export const FINAL_FALL_MS = 480;
export const FINAL_LAND_MS = 820;
export const FINAL_FIST_MS = 1660;
const LAND_FRAMES = 40;
const capSize = (H: number) => (H < 700 ? 440 : 540);
const cardW = (H: number, captain: boolean) => (captain ? (H < 700 ? 96 : 112) : H < 700 ? 104 : 126);

export const finalScene: Scene<FinalData> = {
  id: "final",
  ms: 4000,
  holds: [[0, 250], [800, 1100], [1650, 3200], [3600, 3990]],
  render: (e, d) => {
    const s = capSize(e.H), w = cardW(e.H, !!d.captain);
    return (
      <>
        <Lamps W={e.W} count={d.rounds} />
        {d.seats?.map((seat, i) => (
          <P key={seat.slot} k={`f${i}`} w={w} h={w * 1.12}>
            <Rank seat={seat} w={w} h={w * 1.12} reflect />
          </P>
        ))}
        <T k="gap" size={22} stretch={112} weight={800} w={e.W}>
          <FitLine text={d.line} width={e.W - 24} />
        </T>
        <T k="alive" size={15} weight={600} stretch={100} tone="quiet">
          {d.under}
        </T>
        {d.captain ? (
          <>
            <P k="cap" w={s} h={s}>
              <canvas className="mstage-img" style={{ width: s, height: s }} />
            </P>
            <P k="ref" w={s} h={s} className="mstage-cap-under">
              <canvas className="mstage-img" style={{ width: s, height: s }} />
            </P>
          </>
        ) : null}
        <T k="w1" size={e.W * 0.122}>
          Final round
        </T>
        <T k="cat" size={22} style={{ ["--mstage-c" as string]: d.c }}>
          <Cat type={d.type} name={d.category} />
        </T>
      </>
    );
  },
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, fy = H * 0.735, l = dark(fy), land = FINAL_LAND_MS, up = FINAL_FIST_MS, s = capSize(H), cap = d.captain;
    const live = 1 - seg(t, 3480, 3950), on = strike(t, land), full = seg(t, up - 60, up + 60);
    // The lamps go out inside the signed 275 ms whatever the round count.
    const each = 275 / Math.max(1, d.rounds - 1);
    lamps(put, W, lampY(e, MARKS), d.rounds, (i) => (t < 90 + i * each ? 1 : full ? 1 : 0), live);
    const left = 1 - seg(t, 60, 380);
    l.dim = (0.05 + 0.34 * left + 0.12 * on + 0.36 * full) * live;
    l.floor = 1;
    l.wall = (t < land ? left : 1) * live;
    const capY = fy + 14 - (s / 2) * (1.22 / 1.63);
    if (cap) {
      const f = clamp(Math.floor(((t - FINAL_FALL_MS) / 1000) * 30), 0, LAND_FRAMES - 1);
      const lit = Math.round((0.2 + 0.45 * on + 0.45 * full + 0.3 * hit(t, up, 300)) * 25) / 25;
      put("cap", { x: W / 2 + hit(t, land, 160) * Math.sin(f * 7) * 2, y: capY, o: t >= FINAL_FALL_MS ? live : 0, paint: { key: `${f}|${lit}`, draw: (c) => cap.draw(c, f, s, lit) } });
      put("ref", { x: W / 2, y: fy * 2 + 20 - capY, sy: -1, o: 0.18 * full * live, paint: { key: "count", draw: (c) => cap.draw(c, LAND_FRAMES, s, 1) } });
    }
    l.beams.push(
      { x: W / 2, y: -90, tx: W / 2, ty: fy + 20, w0: 30, w1: 130, c: HUE.lampWhite, i: 0.504 * on * live },
      { x: -40, y: -40, tx: W * 0.6, ty: fy + 20, w0: 16, w1: 90, c: HUE.cyan, i: 0.279 * full * live },
      { x: W + 40, y: -40, tx: W * 0.4, ty: fy + 20, w0: 16, w1: 90, c: HUE.cyan, i: 0.279 * full * live },
    );
    l.line = {
      x: W / 2,
      hw: t < land ? W * 0.5 * left : (W / 2 + 16) * out(seg(t, land, land + 420)),
      i: (0.7 + hit(t, land, 500)) * live * (t < land ? left : 1),
      c: HUE.ice,
    };
    l.glows.push(
      { x: W / 2, y: fy + 12, rx: 170, ry: 34, c: HUE.cyan, i: (0.9 * hit(t, land, 800) + 0.3 * on) * live },
      { x: W / 2, y: H * 0.42, rx: 200, ry: 230, c: HUE.haze, i: 0.24 * full * live },
    );
    fx.ring(W / 2, fy + 10, 30 + W * out(seg(t, land, land + 620)), { i: 1.2 * hit(t, land, 640), squash: 0.15, w: 2.6 });
    fx.sparks(W / 2, fy + 6, t - land, { n: 44, speed: 400, up: 0.8 });
    fx.flash(0.3 * hit(t, land, 130) + 0.6 * hit(t, up, 180));
    if (cap && t > up && t < up + 420) fx.arc(W / 2 - s * 0.075, capY - s * 0.36, W / 2 - 60, -10, { t, i: 1 - seg(t, up + 150, up + 420), w: 2 });
    const k = out5(seg(t, up, up + 300)), o = seg(t, up, up + 60) * (1 - seg(t, 3480, 3700)), wy = Math.max(H * 0.155, e.top + 58);
    put("w1", { x: W / 2, y: wy, s: mix(1.6, 1, k), o });
    put("cat", { x: W / 2, y: wy + 50, o: seg(t, up + 350, up + 550) * (1 - seg(t, 3480, 3700)) });
    // The two it is between, wide of him, or closer in without him.
    const at = up + 420, w = cardW(H, !!cap), wide = cap ? 0.335 : 0.27, end = 3480, foot = fy + (cap ? 24 : 0);
    d.seats?.forEach((seat, i) => {
      const side = i ? 1 : -1, from = at + i * 120, kk = out5(seg(t, from, from + 420));
      const oo = seg(t, from, from + 200) * (1 - seg(t, end - 60, end + 160)), x = W / 2 + side * W * wide;
      put(`f${i}`, { x: x + side * ((1 - kk) * 160 - 9), y: foot + 3 - w * 0.56, s: 1.15, o: oo, ry: -side * 10, br: cardLight(1 + 0.5 * hit(t, from + 260, 300), 1.45, 1.06) });
      l.glows.push({ x, y: foot + 14, rx: w * 0.9, ry: 26, c: seat.c, i: 0.75 * oo }, { x, y: foot - w * 0.5, rx: w, ry: w, c: seat.c, i: 0.26 * oo });
    });
    const go = seg(t, at + 420, at + 620) * (1 - seg(t, end - 60, end + 160)), gy = foot + (H - foot) * 0.52;
    put("gap", { x: W / 2, y: gy, o: go });
    put("alive", { x: W / 2, y: gy + 28, o: d.under ? go : 0 });
    toIntro(l, e, seg(t, 3400, 4000), d.c);
    return onStage(l, { up: 1.75, toneI: 0.5 + 0.7 * seg(t, 1600, 1720) });
  },
};

/** Where the 5 s final title (a room with the pace between rounds, 30 Dec 2026) stands in the 4 s one: the seats and the gap are held a second longer. */
const LONG: Scene<never>["short"] = [[0, 0], [2_800, 2_800], [4_300, 3_300], [5_000, 4_000]];
export const finalLongScene: Scene<FinalData> = {
  ...finalScene,
  ms: 5_000,
  holds: [[0, 250], [800, 1100], [1650, 3200], [4600, 4990]],
  tick: (e, d, k) => finalScene.tick(e, d, { ...k, t: warp(LONG, k.t) }),
};
