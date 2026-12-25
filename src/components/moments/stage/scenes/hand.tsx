/**
 * Game to result: the blackout (signed A, 24 Dec 2026; round 2, 25 Dec). The light runs into the round's clock and goes out, "Round over" is
 * said on the hall at low light, then the game's own reveal opens from the middle. Drawn as the dark over the live screen with a round hole in it: the
 * finished board shows through the hole as it closes and the reveal as it opens, and neither is ever clipped or copied.
 */
import { type Scene, HUE, dark, hit, inn, mix, out, seg } from "../engine";
import { P, T } from "../pieces";
import { onStage } from "./shared";

export interface HandData {
  /** The round clock's middle on this screen, CSS px. */
  x: number;
  y: number;
  /** The category's colour, a hex. */
  c: string;
}
/** The board is out of sight from here to the reveal's opening: the page changes screens in the dark. */
export const HAND_SWAP_MS = 400;
export const HAND_SWAP_SHORT_MS = 238;

export const handScene: Scene<HandData> = {
  id: "hand",
  ms: 1100,
  dark: true,
  holds: [[0, 0], [260, 520], [700, 1090]],
  short: [[0, 0], [200, 330], [600, 1100]],
  shortHolds: [[0, 0], [158, 520], [392, 1090]],
  clear: [0, 2],
  render: (e) => (
    <>
      <P k="lift" w={e.W} h={e.H} className="mstage-lift" />
      <T k="word" size={44} stretch={118}>
        Round over
      </T>
    </>
  ),
  tick: (e, d, { t, put, fx, hole }) => {
    const { W, H } = e, R = Math.hypot(W, H), shut = inn(seg(t, 60, 360)), open = out(seg(t, 660, 1080));
    const small = mix(R, 0, shut), wide = open * R * 0.62;
    hole(t < HAND_SWAP_MS ? { x: d.x, y: d.y, r: small } : t > 660 ? { x: W / 2, y: H * 0.42, r: wide } : null);
    // The board, then the reveal, a touch brighter as the light moves.
    put("lift", { x: W / 2, y: H / 2, o: t < HAND_SWAP_MS ? 0.875 * hit(t, 0, 160) * (1 - shut) : hit(t, 680, 360) });
    fx.ring(d.x, d.y, Math.max(4, mix(R, 6, shut)), { i: 0.9 * seg(t, 60, 200) * (1 - seg(t, 360, 440)), c: HUE.red });
    fx.dot(d.x, d.y, 34, hit(t, 350, 220), HUE.red);
    fx.ring(W / 2, H * 0.42, wide, { i: 0.8 * seg(t, 660, 700) * (1 - open), c: d.c });
    put("word", { x: W / 2, y: H * 0.42, o: seg(t, 330, 390) * (1 - seg(t, 660, 760)), s: 1 + 0.12 * hit(t, 330, 200) });
    const l = onStage(dark(H * 0.66), { tone: d.c, toneI: 0.7 });
    l.dim = 0.62 * seg(t, 60, 330);
    l.floor = 1;
    l.line = { x: W / 2, hw: W, c: d.c, i: 0.5 * seg(t, 200, 360) };
    return l;
  },
};
