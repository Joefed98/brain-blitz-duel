/**
 * The round's title: the follow spot (signed A, 24 Dec 2026; round 2, 25 Dec: the number). One lamp for each round along the top; this round's
 * strikes in the category's colour, the only strong beam in the hall, lights a giant number, and the colour floods in. The hall is a little brighter and the floor line a
 * share longer every round.
 */
import { type Scene, HUE, dark, hit, inn, mix, out, out5, seg, strike, warp } from "../engine";
import { Cat, P, T } from "../pieces";
import { Lamps, MARKS, lampX, lampY, lamps, onStage, toIntro } from "./shared";

export interface TitleData {
  round: number;
  rounds: number;
  /** The game's id (its motif only: a title never names the game). */
  type: string;
  category: string;
  /** The category's colour, a hex. */
  c: string;
  /** "2 players knocked out this round". */
  note?: string | null;
}
const numeral = (H: number) => (H < 700 ? 250 : 320);

export const titleScene: Scene<TitleData> = {
  id: "title",
  ms: 3000,
  holds: [[0, 240], [240, 1500], [2700, 2990]],
  short: [[0, 200], [420, 900], [800, 1500], [1200, 3000]],
  shortHolds: [[0, 1500], [1120, 2990]],
  render: (e, d) => {
    const size = numeral(e.H) * (d.round > 9 ? 0.72 : 1);
    return (
      <>
        <Lamps W={e.W} count={d.rounds} />
        <P k="num" w={380} h={numeral(e.H) * 0.7} style={{ ["--mstage-c" as string]: d.c }}>
          <div className="mstage-num" style={{ fontSize: size, lineHeight: `${numeral(e.H) * 0.7}px`, height: numeral(e.H) * 0.7 }}>
            {d.round}
          </div>
          <div className="mstage-num mstage-num-under" style={{ fontSize: size, lineHeight: `${numeral(e.H) * 0.7}px`, height: numeral(e.H) * 0.7 }}>
            {d.round}
          </div>
        </P>
        <T k="lab" size={e.H < 700 ? 27 : 30} stretch={115}>{`Round ${d.round} of ${d.rounds}`}</T>
        <T k="cat" size={22} style={{ ["--mstage-c" as string]: d.c }}>
          <Cat type={d.type} name={d.category} />
        </T>
        {d.note ? (
          <T k="note" size={15} weight={600} stretch={100} tone="quiet">
            {d.note}
          </T>
        ) : null}
      </>
    );
  },
  tick: (e, d, { t, put, fx }) => {
    const { W, H } = e, r = d.round, fy = H * 0.6, l = dark(fy), size = numeral(H), c = d.c;
    const on = strike(t, 260), flood = out(seg(t, 740, 1150)), gone = seg(t, 2450, 2950), live = 1 - gone;
    // Round 1 to the one before the final, spread evenly.
    const heat = d.rounds > 2 ? (r - 1) / (d.rounds - 2) : 0;
    const ly = lampY(e, 0.07);
    lamps(put, W, lampY(e, MARKS), d.rounds, (i) => (i < r - 1 ? 0.75 * seg(t, 30, 160) : i === r - 1 ? on : 0) * live, live);
    l.dim = 0.1 + (0.34 + 0.12 * heat) * on * live;
    l.floor = 1;
    l.wall = seg(t, 0, 500) * live;
    for (let i = Math.max(0, r - 10); i < r; i++) {
      const me = i === r - 1, x = lampX(W, i, d.rounds);
      l.beams.push({ x, y: ly - H * 0.02, tx: me ? W / 2 : x + (W / 2 - x) * 0.45, ty: fy + 20, w0: 12, w1: me ? 112 : 52, c: me ? c : HUE.lampOld, i: (me ? 0.903 * on : 0.096 * seg(t, 30, 200)) * live });
    }
    l.line = { x: W / 2, hw: ((W / 2 + 10) * (r - 1 + out(seg(t, 260, 900)))) / d.rounds, i: (0.7 + 0.6 * hit(t, 300, 500)) * live, c };
    l.glows.push(
      { x: W / 2, y: fy + 18, rx: 190, ry: 38, c, i: 0.8 * flood * live },
      { x: W / 2, y: fy - size * 0.36, rx: 210, ry: size * 0.6, c, i: (0.32 + 0.12 * heat) * flood * live },
    );
    toIntro(l, e, seg(t, 2350, 3000), c);
    const k = out5(seg(t, 230, 760));
    // The number is type, so its light is how much of it shows.
    const lit = Math.min(1, (0.06 + 0.98 * on + 0.35 * hit(t, 390, 300)) / 1.04);
    put("num", { x: W / 2, y: fy - size * 0.35 + 8, s: mix(1.16, 1, k) + 0.02 * seg(t, 800, 2500) + 0.5 * inn(gone), o: (t < 230 ? 0 : lit) * (1 - seg(t, 2500, 2850)) });
    put("lab", { x: W / 2, y: fy + (H < 700 ? 62 : 84), o: seg(t, 420, 620) * (1 - seg(t, 2400, 2650)) });
    const co = seg(t, 760, 960) * (1 - seg(t, 2550, 2850)), cy = fy + (H < 700 ? 98 : 126);
    put("cat", { x: W / 2, y: cy, o: co });
    if (d.note) put("note", { x: W / 2, y: cy + 32, o: co });
    fx.ring(W / 2, fy + 10, 60 + 240 * out(seg(t, 390, 900)), { i: 0.7 * hit(t, 390, 520), squash: 0.14, c });
    return onStage(l, { up: 1.9, tone: c, toneI: 0.35 + 1.05 * seg(t, 740, 1150) });
  },
};

/** The long title's number is down. */
export const TITLE_LAND_MS = 760;
/** Where the long title stands in the full one: the lamp and the colour as they were, then the number is held far longer. */
const LONG: Scene<never>["short"] = [[0, 0], [260, 230], [TITLE_LAND_MS, 390], [1_180, 740], [1_700, 1_200], [4_250, 2_350], [5_000, 3_000]];
const DROP_FROM_MS = 300;

/**
 * The round's title in a room with the pace between rounds (Joe, 30 Dec 2026): 5 s of its own, and the number arrives. It
 * falls into the lamp from above and in front, lands, gives under its own weight and settles; the floor rings where it lands.
 */
export const titleLongScene: Scene<TitleData> = {
  ...titleScene,
  ms: 5_000,
  holds: [[0, 240], [240, 2_600], [4_700, 4_990]],
  tick: (e, d, k) => {
    const w = k.t;
    const fall = inn(seg(w, DROP_FROM_MS, TITLE_LAND_MS)), since = w - TITLE_LAND_MS;
    const give = since > 0 ? -0.09 * Math.exp(-since / 130) * Math.cos(since / 62) : 0;
    if (since > 0) k.fx.ring(e.W / 2, e.H * 0.6 + 10, 40 + 300 * out(seg(since, 0, 620)), { i: 0.9 * hit(w, TITLE_LAND_MS, 620), squash: 0.14, c: d.c });
    return titleScene.tick(e, d, {
      ...k,
      t: warp(LONG, w),
      put: (key, p) => {
        if (key !== "num" || w > 4_000) return k.put(key, p);
        const o = seg(w, DROP_FROM_MS, DROP_FROM_MS + 160);
        k.put(key, since < 0
          ? { ...p, s: mix(2.4, 1, fall), y: (p.y ?? 0) - (1 - fall) * e.H * 0.3, o: o * mix(0.55, 1, fall) }
          : { ...p, s: (p.s ?? 1) * (1 + give), o: Math.max(p.o ?? 1, 1 - seg(since, 0, 400)) });
      },
    });
  },
};
