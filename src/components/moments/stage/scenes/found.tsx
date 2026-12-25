/**
 * Rated: match found (signed A, 24 Dec 2026, on the hall of round 2, 25 Dec). The search's rings go out; one comes back in the other player's colour and
 * lands as their card. Both ranks and ratings, then dark, where Prepare to Duel begins.
 */
import { type Env, type Scene, HUE, dark, hit, inn, io, mix, out5, seg } from "../engine";
import { FitLine, Mini, P, T, type MomentSeat } from "../pieces";
import { cardLight, onStage } from "./shared";

export interface FoundData {
  me: MomentSeat;
  them: MomentSeat;
  /** "Volt II 1,278 v Volt II 1,291", "Placement match 3 of 5", a recorded run's label. */
  line: string | null;
}
const AT = 600;

export const foundScene: Scene<FoundData> = {
  id: "found",
  ms: 1500,
  holds: [[0, 200], [620, 1150], [1420, 1495]],
  short: [[0, 420], [800, 1500]],
  shortHolds: [[0, 420], [148, 1150], [741, 1495]],
  render: (e: Env, d) => (
    <>
      <P k="c0" w={300} h={120}>
        <Mini seat={d.me} />
      </P>
      <P k="c1" w={300} h={120}>
        <Mini seat={d.them} />
      </P>
      <T k="find" size={25} stretch={114}>
        Finding an opponent
      </T>
      <T k="hit" size={30} stretch={115}>
        Opponent found
      </T>
      <T k="gap" size={16} weight={600} stretch={100} tone="quiet" w={e.W}>
        <FitLine text={d.line ?? ""} width={e.W - 24} />
      </T>
    </>
  ),
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, l = dark(H * 0.8), y0 = H * 0.3, k = io(seg(t, AT, AT + 320)), gone = seg(t, 1240, 1480), cy = H * 0.42, c = d.them.c;
    l.dim = mix(0.35, 0.75, k) * (1 - gone);
    for (let j = 0; j < 3; j++) {
      const p = (t / 1500 + j / 3) % 1;
      fx.ring(W / 2, y0, 60 + p * 260, { i: 0.35 * (1 - p) * (1 - seg(t, 260, 420)), w: 1 });
    }
    const back = inn(seg(t, 260, AT));
    fx.ring(W / 2, mix(y0, cy, seg(t, 260, AT)), mix(420, 70, back), { i: seg(t, 260, 360) * (1 - seg(t, AT, AT + 80)), c, w: 2.4 });
    put("c0", { x: W / 2, y: y0 + 6 * hit(t, AT, 220), br: cardLight(1 + 0.3 * hit(t, AT, 260), 1.45), o: 1 - gone });
    put("c1", {
      x: W / 2,
      y: H * 0.56,
      z: mix(200, 0, out5(seg(t, AT - 20, AT + 260))),
      rx: mix(-70, 0, out5(seg(t, AT - 20, AT + 300))),
      o: seg(t, AT - 20, AT + 60) * (1 - gone),
      br: cardLight(1 + 0.9 * hit(t, AT, 380), 1.45),
    });
    put("find", { x: W / 2, y: H * 0.42, o: 1 - seg(t, 380, 480) });
    put("hit", { x: W / 2, y: H * 0.43, o: seg(t, AT + 60, AT + 180) * (1 - gone), s: mix(1.35, 1, out5(seg(t, AT + 60, AT + 340))) });
    put("gap", { x: W / 2, y: H * 0.69, o: seg(t, AT + 260, AT + 420) * (1 - gone) });
    l.glows.push(
      { x: W / 2, y: y0, rx: 230, ry: 100, c: d.me.c, i: 0.36 * (1 - gone) },
      { x: W / 2, y: H * 0.56, rx: 230, ry: 110, c, i: (0.45 * seg(t, AT, AT + 160) + 0.5 * hit(t, AT, 500)) * (1 - gone) },
    );
    fx.flash(0.3 * hit(t, AT, 140));
    fx.sparks(W / 2, H * 0.56, t - AT, { n: 36, speed: 380, c });
    if (t > AT + 40 && t < AT + 420) for (const x of [W * 0.1, W * 0.9]) fx.arc(x, y0 + 40, x, H * 0.56 - 40, { t, i: 1 - seg(t, AT + 200, AT + 420), w: 1.6, c: HUE.cyan });
    onStage(l, { up: 1.32, tone: t < AT ? HUE.cyan : c, toneI: t < AT ? 0.6 : 0.35 + 0.4 * hit(t, AT, 500) });
    l.floor = 1;
    l.line = { x: W / 2, hw: W, c: HUE.cyan, i: 0.45 * l.dim };
    return l;
  },
};
