/**
 * A lead change: the light moves (signed A, 24 Dec 2026). Two blocks, two cards, one lamp: the round's points go on, the
 * blocks rise by them, and the light leaves one player for the other. When one player draws level with the leader the
 * light widens over both. Every total is already public from the round's results.
 */
import { type Scene, HUE, clamp, dark, hit, io, mix, out, out5, seg, strike } from "../engine";
import { FitLine, P, Rank, T, type MomentSeat } from "../pieces";

export interface LeadSide {
  seat: MomentSeat;
  /** The total before this round, and now. */
  from: number;
  to: number;
}
export interface LeadData {
  was: LeadSide;
  now: LeadSide;
  /** They are level: the light is on both. */
  level: boolean;
  headline: string;
}
const boxW = (W: number) => Math.min(150, W * 0.38);
const AT = 960;

export const leadScene: Scene<LeadData> = {
  id: "lead",
  ms: 2000,
  holds: [[0, 500], [980, 1500], [1840, 1995]],
  short: [[0, 560], [420, 1080], [720, 1600], [900, 2000]],
  shortHolds: [[0, 1500], [828, 1995]],
  render: (e, d) => {
    const w = boxW(e.W), sides = [d.was, d.now];
    return (
      <>
        {sides.map((s, i) => (
          <P key={i} k={`b${i}`} w={w} h={400} lit={0} className="mstage-block" style={{ ["--mstage-c" as string]: s.seat.c }} />
        ))}
        {sides.map((s, i) => (
          <P key={i} k={`c${i}`} w={w - 14} h={w - 8}>
            <Rank seat={s.seat} w={w - 14} h={w - 8} />
          </P>
        ))}
        {sides.map((s, i) => (
          <T key={i} k={`t${i}`} size={34} stretch={120} w={w}>
            {String(s.to)}
          </T>
        ))}
        <T k="head" size={e.W < 380 ? 27 : 29} stretch={114} w={e.W}>
          <FitLine text={d.headline} width={e.W - 24} />
        </T>
      </>
    );
  },
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, fy = H * 0.74, l = dark(fy), w = boxW(W), { was, now } = d;
    const run = io(seg(t, 520, 980)), sw = io(seg(t, 900, 1100)), gone = seg(t, 1650, 1950);
    const lo = Math.min(now.from, was.from), hi = Math.max(now.to, was.to);
    const hgt = (v: number) => 96 + Math.sqrt(clamp((v - lo) / Math.max(1, hi - lo))) * H * 0.13;
    // The blocks rise by the round's points. A small gap still shows: the leader's block always stands 14 px higher.
    const a = mix(was.from, was.to, run), b = mix(now.from, now.to, run), th = clamp((b - a) / 4, -1, 1), ha = hgt(a) - 7 * th, hb = hgt(b) + 7 * th;
    l.dim = mix(mix(0.12, 0.7, seg(t, 0, 350)), 1, gone);
    l.floor = 1 - gone;
    l.wall = 1 - gone;
    const o = seg(t, 0, 260) * (1 - gone);
    const side = (i: 0 | 1, h: number, v: number, s: LeadSide, br: number, lit: number) => {
      const x = W / 2 + (i ? 1 : -1) * (w / 2 + 8);
      put(`b${i}`, { x, y: fy - h + 200, br, o, clip: `inset(0 0 ${(400 - h - 2).toFixed(1)}px 0)` });
      put(`c${i}`, { x, y: fy - h - (w - 8) / 2 - 2, br: br + (i ? 0.6 * hit(t, AT, 420) : 0), o });
      put(`t${i}`, { x, y: fy - 40, text: String(Math.round(v)), o: o * Math.min(1, br) });
      l.glows.push({ x, y: fy - h - w * 0.4, rx: w * 0.95, ry: w, c: s.seat.c, i: lit * 0.5 * o + (i ? 0.5 * hit(t, AT + 60, 500) * (1 - gone) : 0) });
    };
    side(0, ha, a, was, d.level ? 1 : 1 - 0.5 * sw, d.level ? 1 : 1 - sw);
    side(1, hb, b, now, 0.5 + 0.55 * sw, sw);
    const x0 = W / 2 - w / 2 - 8, x1 = W / 2 + w / 2 + 8, ty = fy - mix(ha, hb, sw);
    l.beams.push(
      d.level
        ? { x: mix(W * 0.4, W * 0.5, sw), y: -80, tx: mix(x0, W / 2, sw), ty, w0: 14, w1: mix(88, 190, sw), c: HUE.lampWarm, i: 0.85 * strike(t, 120) * (1 - gone) }
        : { x: mix(W * 0.4, W * 0.6, sw), y: -80, tx: mix(x0, x1, sw), ty, w0: 14, w1: 88, c: HUE.lampWarm, i: 0.85 * strike(t, 120) * (1 - gone) },
    );
    l.line = { x: W / 2, hw: (W / 2 + 10) * seg(t, 0, 300), i: 0.8 * (1 - gone), c: d.level && sw > 0.5 ? was.seat.c : sw > 0.5 ? now.seat.c : was.seat.c, ...(d.level && sw > 0.5 ? { c2: now.seat.c } : {}) };
    const k = out5(seg(t, AT + 80, AT + 340));
    put("head", { x: W / 2, y: Math.max(H * 0.17, e.top + 40), s: mix(1.14, 1, k), o: seg(t, AT + 80, AT + 160) * (1 - gone) });
    fx.ring(x1, ty - w * 0.5, 40 + 200 * out(seg(t, AT + 60, AT + 520)), { i: hit(t, AT + 60, 460), c: now.seat.c });
    fx.sparks(x1, ty, t - AT - 60, { n: 26, speed: 280, c: now.seat.c });
    return l;
  },
};
