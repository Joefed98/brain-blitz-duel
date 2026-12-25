/** Game to result (A Blackout, B The take, C Shutters), a lead change (A The light moves, B Overtake), the last round's hidden scores (A Sealed, B Charging). */
import {
  type Env,
  type Scene,
  back,
  clamp,
  dark,
  hit,
  inn,
  io,
  mix,
  out,
  out5,
  seg,
  strike,
} from "./engine";
import { ArtWall, Disc, NameIn, P, Rank, ROUNDS, Stood, T, pcol } from "./parts";
import { PLAYERS, total } from "./players";
import { Shot } from "./s-rounds";
import { ranks } from "./s-prepare";
/** The round being closed: its category colour, its board at the bell, and the first frame of its own reveal. */
const cr = (e: Env) => ROUNDS[e.r - 1]!.c;

/* ------------------------------------------------------------------ the game to its result */
const handRender = (e: Env) => (
  <>
    <Shot e={e} k="bg" name={`r${e.r}-end-last`} />
    <Shot e={e} k="next" name={`r${e.r}-reveal-first`} />
  </>
);
const endT = (put: (k: string, p: object) => void, e: Env, o: number, y = 0.46, s = 1) =>
  put("word", { x: e.W / 2, y: e.H * y, o, s });
const handA: Scene = {
  id: "hand-A",
  name: "Blackout",
  ms: 1100,
  keys: [0, 140, 300, 520, 760, 1000],
  holds: [
    [0, 0],
    [260, 520],
    [700, 1090],
  ],
  short: [
    [0, 0],
    [200, 330],
    [600, 1100],
  ],
  shortName: "Rounds 2 to 5",
  render: (e) => (
    <>
      {handRender(e)}
      <T k="word" size={44} stretch={118}>
        Round over
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.66),
      cx = 23,
      cy = 28,
      shut = inn(seg(t, 60, 360)),
      R = Math.hypot(W, H);
    l.dim = 0.02;
    // The light runs into the clock and goes out; the game's own reveal opens from the middle.
    put("bg", {
      x: W / 2,
      y: H / 2,
      br: 1 + 0.35 * hit(t, 0, 160),
      o: t < 400 ? 1 : 0,
      clip: `circle(${mix(R, 0, shut)}px at ${cx}px ${cy}px)`,
    });
    fx.ring(cx, cy, Math.max(4, mix(R, 6, shut)), {
      i: 0.9 * seg(t, 60, 200) * (1 - seg(t, 360, 440)),
      c: "#FF4D4D",
    });
    fx.dot(cx, cy, 34, hit(t, 350, 220), "#FF4D4D");
    const open = out(seg(t, 660, 1080));
    put("next", {
      x: W / 2,
      y: H / 2,
      o: t > 660 ? 1 : 0,
      clip: `circle(${open * R * 0.62}px at 50% 42%)`,
      br: 1 + 0.4 * hit(t, 680, 360),
    });
    fx.ring(W / 2, H * 0.42, open * R * 0.62, { i: 0.8 * seg(t, 660, 700) * (1 - open), c: cr(e) });
    endT(
      put as never,
      e,
      seg(t, 330, 390) * (1 - seg(t, 660, 760)),
      0.42,
      1 + 0.12 * hit(t, 330, 200),
    );
    return l;
  },
};
const handB: Scene = {
  id: "hand-B",
  name: "The take",
  ms: 1100,
  keys: [0, 180, 360, 520, 740, 1000],
  holds: [
    [0, 0],
    [360, 560],
    [760, 1090],
  ],
  short: [
    [0, 60],
    [600, 1100],
  ],
  shortName: "Rounds 2 to 5",
  render: (e) => (
    <>
      {handRender(e)}
      <T k="word" size={44} stretch={118}>
        Round over
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.66);
    l.dim = 0.12;
    const k = seg(t, 0, 340),
      fold = io(seg(t, 340, 580)),
      open = out(seg(t, 680, 1060)),
      y0 = 58,
      y1 = H - 4,
      x0 = 5,
      x1 = W - 5,
      mid = H * 0.44;
    put("bg", {
      x: W / 2,
      y: mix(H / 2, mid, fold),
      sy: mix(1, 0.004, fold),
      br: 1 - 0.55 * seg(t, 0, 420),
      o: t < 585 ? 1 : 0,
    });
    const per: [number, number][] = [
        [23, 50],
        [x0, y0],
        [x0, y1],
        [x1, y1],
        [x1, y0],
        [40, y0],
      ],
      len = per.slice(1).map((p, i) => Math.hypot(p[0] - per[i]![0], p[1] - per[i]![1])),
      all = len.reduce((a, b) => a + b, 0);
    let left = all * k;
    const cut = [per[0]!];
    len.forEach((d, i) => {
      if (left <= 0) return;
      const u = Math.min(1, left / d);
      cut.push([mix(per[i]![0], per[i + 1]![0], u), mix(per[i]![1], per[i + 1]![1], u)]);
      left -= d;
    });
    const sq = (p: [number, number]): [number, number] => [p[0], mix(p[1], mid, fold)];
    if (t < 680) {
      fx.glowLine(cut.map(sq), { i: 1, w: 2.2, c: cr(e) });
      if (k < 1) fx.dot(...sq(cut[cut.length - 1]!), 26, 1, cr(e));
    }
    put("next", {
      x: W / 2,
      y: H / 2,
      o: t > 680 ? 1 : 0,
      clip: `inset(${mix(mid / H, 0, open) * 100}% 0 ${mix(1 - mid / H, 0, open) * 100}% 0)`,
      br: 1 + 0.4 * hit(t, 690, 340),
    });
    if (t >= 680)
      for (const y of [mix(mid, 0, open), mix(mid, H, open)])
        fx.glowLine(
          [
            [0, y],
            [W, y],
          ],
          { i: 1 - open, w: 2, c: cr(e) },
        );
    endT(put as never, e, seg(t, 520, 590) * (1 - seg(t, 690, 780)), 0.44 - 36 / H);
    return l;
  },
};
const handC: Scene = {
  id: "hand-C",
  name: "Shutters",
  ms: 1100,
  keys: [0, 140, 260, 480, 760, 1000],
  holds: [
    [0, 0],
    [240, 520],
    [740, 1090],
  ],
  short: [
    [0, 40],
    [200, 240],
    [600, 1100],
  ],
  shortName: "Rounds 2 to 5",
  render: (e) => (
    <>
      {handRender(e)}
      {[0, 1].map((i) => (
        <P
          key={i}
          k={`s${i}`}
          w={e.W * 1.6}
          h={e.H}
          style={{
            background: cr(e),
            borderBottom: i ? undefined : "6px solid #EEF2FF",
            borderTop: i ? "6px solid #EEF2FF" : undefined,
          }}
        />
      ))}
      <T k="word" size={46} stretch={118} c="#04060C">
        Round over
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.66),
      shut = inn(seg(t, 0, 220)),
      open = io(seg(t, 640, 1020)),
      d = (1 - shut) * H * 0.68 + open * H * 0.68;
    put("bg", { x: W / 2, y: H / 2, o: t < 400 ? 1 : 0, br: 1 });
    put("next", { x: W / 2, y: H / 2, o: t >= 400 ? 1 : 0 });
    put("s0", { x: W / 2, y: H * 0.42 - H / 2 - d, r: -9 });
    put("s1", { x: W / 2, y: H * 0.42 + H / 2 + d, r: -9, br: 0.86 });
    endT(
      put as never,
      e,
      seg(t, 220, 260) * (1 - seg(t, 620, 700)),
      0.36,
      1 + 0.2 * hit(t, 220, 200),
    );
    put("word", {
      x: W / 2,
      y: H * 0.36,
      r: -9,
      o: seg(t, 210, 240) * (1 - seg(t, 620, 690)),
      s: 1 + 0.16 * hit(t, 220, 200),
    });
    fx.flash(0.3 * hit(t, 220, 120));
    fx.sparks(W * 0.5, H * 0.42, t - 220, { n: 26, speed: 420, c: "#F4FCFF" });
    return l;
  },
};

/* ------------------------------------------------------------------ a lead change */
/** Round 3: who led after round 2, and who leads now. Both totals are already public from the round's results. */
export const turn = (e: Env) => {
  const lead = (r: number) =>
    PLAYERS.slice(0, e.n)
      .map((_, i) => i)
      .sort((a, b) => total(b, r) - total(a, r))[0]!;
  const was = lead(2),
    now = lead(3);
  return { was, now, w0: total(was, 2), w1: total(was, 3), n0: total(now, 2), n1: total(now, 3) };
};
const leadA: Scene = {
  id: "lead-A",
  name: "The light moves",
  ms: 2000,
  n: [2, 8],
  keys: [220, 640, 920, 1080, 1500, 1920],
  holds: [
    [0, 500],
    [980, 1500],
    [1840, 1995],
  ],
  short: [
    [0, 560],
    [420, 1080],
    [720, 1600],
    [900, 2000],
  ],
  shortName: "Later lead changes",
  render: (e) => {
    const q = turn(e),
      w = Math.min(150, e.W * 0.38);
    return (
      <>
        {[q.was, q.now].map((i, s) => (
          <P
            key={s}
            k={`b${s}`}
            w={w}
            h={400}
            style={{
              background: `linear-gradient(180deg, color-mix(in srgb, ${pcol(i)} 26%, #1B2440), #0E1424 60%)`,
              borderTop: `4px solid ${pcol(i)}`,
            }}
          />
        ))}
        {[q.was, q.now].map((i, s) => (
          <P key={s} k={`c${s}`} w={w - 14} h={w - 8}>
            <Rank i={i} w={w - 14} h={w - 8} />
          </P>
        ))}
        {[0, 1].map((s) => (
          <T key={s} k={`t${s}`} size={34} stretch={120}>
            0
          </T>
        ))}
        <T
          k="head"
          size={e.W < 380 ? 27 : 29}
          stretch={114}
        >{`${PLAYERS[q.now]!.name} takes the lead`}</T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      q = turn(e),
      fy = H * 0.74,
      l = dark(fy),
      w = Math.min(150, W * 0.38),
      run = io(seg(t, 520, 980)),
      at = 960,
      sw = io(seg(t, 900, 1100)),
      gone = seg(t, 1650, 1950),
      lo = Math.min(q.n0, q.w0),
      hi = Math.max(q.n1, q.w1),
      hgt = (v: number) => 96 + Math.sqrt(clamp((v - lo) / (hi - lo))) * H * 0.13;
    // Round three's points go on; the blocks rise by them. A small gap still shows: the leader's block always stands 14 px higher.
    const a = mix(q.w0, q.w1, run),
      b = mix(q.n0, q.n1, run),
      th = clamp((b - a) / 4, -1, 1),
      ha = hgt(a) - 7 * th,
      hb = hgt(b) + 7 * th;
    l.dim = mix(mix(0.12, 0.7, seg(t, 0, 350)), 1, gone);
    l.floor = 1 - gone;
    l.wall = 1 - gone;
    [
      [-1, ha, a, q.was, 1 - 0.5 * sw],
      [1, hb, b, q.now, 0.5 + 0.55 * sw],
    ].forEach(([d, h, v, i, br], s) => {
      const x = W / 2 + d! * (w / 2 + 8),
        o = seg(t, 0, 260) * (1 - gone);
      put(`b${s}`, { x, y: fy - h! + 200, br, o, clip: `inset(0 0 ${400 - h! - 2}px 0)` });
      put(`c${s}`, {
        x,
        y: fy - h! - (w - 8) / 2 - 2,
        br: br! + (s ? 0.6 * hit(t, at, 420) : 0),
        o,
      });
      put(`t${s}`, { x, y: fy - 40, text: String(Math.round(v!)), o, br });
      l.glows.push({
        x,
        y: fy - h! - w * 0.4,
        rx: w * 0.95,
        ry: w,
        c: pcol(i!),
        i: (s ? sw : 1 - sw) * 0.5 * o + (s ? 0.5 * hit(t, at + 60, 500) : 0),
      });
    });
    const tx = mix(W / 2 - w / 2 - 8, W / 2 + w / 2 + 8, sw),
      ty = fy - mix(ha, hb, sw);
    l.beams.push({
      x: mix(W * 0.4, W * 0.6, sw),
      y: -80,
      tx,
      ty,
      w0: 14,
      w1: 88,
      c: "#E6F1FF",
      i: 0.85 * strike(t, 120) * (1 - gone),
    });
    l.line = {
      x: W / 2,
      hw: (W / 2 + 10) * seg(t, 0, 300),
      i: 0.8 * (1 - gone),
      c: sw > 0.5 ? pcol(q.now) : pcol(q.was),
    };
    const k = out5(seg(t, at + 80, at + 340));
    put("head", {
      x: W / 2,
      y: H * 0.17,
      s: mix(1.14, 1, k),
      o: seg(t, at + 80, at + 160) * (1 - gone),
    });
    fx.ring(W / 2 + w / 2 + 8, ty - w * 0.5, 40 + 200 * out(seg(t, at + 60, at + 520)), {
      i: hit(t, at + 60, 460),
      c: pcol(q.now),
    });
    fx.sparks(W / 2 + w / 2 + 8, ty, t - at - 60, { n: 26, speed: 280, c: pcol(q.now) });
    return l;
  },
};
const leadB: Scene = {
  id: "lead-B",
  name: "Overtake",
  ms: 1700,
  n: [2, 8],
  keys: [160, 420, 640, 800, 1200, 1620],
  holds: [
    [0, 200],
    [720, 1200],
    [1550, 1695],
  ],
  short: [
    [0, 340],
    [480, 800],
    [700, 1300],
    [900, 1700],
  ],
  shortName: "Later lead changes",
  render: (e) => {
    const q = turn(e),
      h = 122;
    return (
      <>
        {[q.was, q.now].map((i, s) => (
          <P
            key={s}
            k={`b${s}`}
            w={e.W * 1.6}
            h={h}
            style={{ borderRight: `8px solid ${pcol(i)}`, overflow: "hidden" }}
          >
            <ArtWall i={i} w={e.W * 1.6} h={h} />
          </P>
        ))}
        {[q.was, q.now].map((i, s) => (
          <P
            key={s}
            k={`n${s}`}
            w={230}
            h={80}
            style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "flex-end" }}
          >
            <span style={{ filter: "drop-shadow(0 1px 4px #000)" }}>
              <NameIn i={i} size={32} />
            </span>
            <Disc i={i} size={62} />
          </P>
        ))}
        {[0, 1].map((s) => (
          <T key={s} k={`t${s}`} size={30} stretch={120} w={110}>
            0
          </T>
        ))}
        <T
          k="head"
          size={e.W < 380 ? 27 : 29}
          stretch={114}
        >{`${PLAYERS[q.now]!.name} takes the lead`}</T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      q = turn(e),
      l = dark(H * 0.7),
      run = io(seg(t, 180, 700)),
      at = 660,
      gone = io(seg(t, 1350, 1680)),
      sk = -14;
    l.dim = mix(mix(0.12, 0.8, seg(t, 0, 300)), 1, gone);
    const nose = [mix(W * 0.8, W * 0.76, run), mix(W * 0.58, W * 0.95, run)],
      v = [mix(q.w0, q.w1, run), mix(q.n0, q.n1, run)];
    [q.was, q.now].forEach((i, s) => {
      const y = H * (s ? 0.56 : 0.4),
        into = out(seg(t, 0, 240)),
        x = nose[s]! - (1 - into) * W + gone * W * (s ? 1.6 : -1.6),
        br = s ? 0.75 + 0.45 * run + 0.6 * hit(t, at, 360) : 1.1 - 0.55 * run;
      put(`b${s}`, { x: x - W * 0.8, y, sk, br });
      put(`n${s}`, { x: x - 143, y, br: Math.min(1.2, br) });
      put(`t${s}`, {
        x: x - 72,
        y: y + (s ? 84 : -84),
        text: String(Math.round(v[s]!)),
        o: into * (1 - gone),
        br: clamp(br, 0.6, 1),
      });
      l.glows.push({
        x,
        y,
        rx: 170,
        ry: 90,
        c: pcol(i),
        i: (s ? 0.25 + 0.5 * run : 0.5 - 0.35 * run) * (1 - gone),
      });
      const sp = Math.sin(Math.PI * seg(t, 180, 760));
      if (s && sp > 0)
        for (let j = 0; j < 9; j++) {
          const yy = y - 54 + j * 13.5,
            xx = x - 40 - ((t * (1.1 + (j % 3) * 0.4) + j * 97) % 330);
          fx.glowLine(
            [
              [xx, yy],
              [xx - 60, yy],
            ],
            { i: 0.5 * sp, w: 0.9, c: pcol(i) },
          );
        }
    });
    fx.sparks(nose[1]!, H * 0.56, t - at, { n: 34, speed: 360, c: pcol(q.now) });
    fx.flash(0.25 * hit(t, at, 130));
    const k = out5(seg(t, at + 40, at + 300));
    put("head", {
      x: W / 2,
      y: H * 0.24,
      s: mix(1.14, 1, k),
      o: seg(t, at + 40, at + 120) * (1 - gone),
    });
    return l;
  },
};

/* ------------------------------------------------------------------ the last round's hidden scores */
const Bolt = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24">
    <path d="M13.8 2 5 13.4h5.4L8.6 22 19 9.9h-6z" fill="#EEF2FF" />
  </svg>
);
const Plate = ({ w, h }: { w: number; h: number }) => (
  <div
    style={{
      width: w,
      height: h,
      clipPath: "polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)",
      background: "#EEF2FF22",
      padding: 1.5,
    }}
  >
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "linear-gradient(170deg,#2A3350,#0C1122 55%,#1A2340)",
        display: "grid",
        placeItems: "center",
        clipPath: "polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)",
      }}
    >
      <Bolt s={h * 0.62} />
    </div>
  </div>
);
const seats = (e: Env) => Array.from({ length: e.n }, (_, i) => i);
const spots = (e: Env) => {
  if (e.n > 2) return ranks(e, e.H * 0.72);
  const w = Math.min(160, (e.W - 48) / 2),
    h = w * 1.5;
  return {
    w,
    h,
    at: (i: number) => ({
      x: e.W / 2 + (i ? 1 : -1) * (w / 2 + 6),
      y: e.H * 0.72 + 14 - h / 2,
      row: 0,
    }),
  };
};
const sealA: Scene = {
  id: "seal-A",
  name: "Sealed",
  ms: 3500,
  n: [2, 8, 16],
  keys: [250, 700, 1150, 1900, 2800, 3400],
  holds: [
    [0, 300],
    [1100, 2000],
    [3300, 3495],
  ],
  render: (e) => {
    const S = spots(e),
      pw = S.w * (e.n > 2 ? 0.94 : 0.86),
      ph = e.n > 2 ? 26 : 62;
    return (
      <>
        {seats(e).map((i) => (
          <P key={i} k={`c${i}`} w={S.w} h={S.h}>
            {e.n > 2 ? (
              <Rank i={i} w={S.w} h={S.h} reflect={S.at(i).row === Math.ceil(e.n / 4) - 1} />
            ) : (
              <Stood i={i} w={S.w} />
            )}
          </P>
        ))}
        {seats(e).map((i) => (
          <P key={i} k={`p${i}`} w={pw} h={ph}>
            <Plate w={pw} h={ph} />
          </P>
        ))}
        <T k="head" size={34} stretch={115}>
          Scores are in
        </T>
        <T k="sub" size={16} weight={600} stretch={100} c="#B5C6DD">
          Sealed until the winner
        </T>
        <Shot e={e} k="next" name="winner-first" n={e.n} />
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, n } = e,
      fy = H * 0.72,
      l = dark(fy),
      S = spots(e),
      gap = n === 2 ? 260 : n <= 8 ? 90 : 46,
      last = 520 + (n - 1) * gap,
      down = seg(t, 2300, 3000),
      gone = seg(t, 2950, 3400),
      narrow = io(down);
    l.dim = mix(mix(0.12, 0.6, seg(t, 0, 420)) * (1 - 0.6 * down), 1, gone);
    l.floor = 1 - gone;
    l.wall = 1 - gone;
    for (const i of seats(e)) {
      const p = S.at(i),
        a = 520 + i * gap,
        drop = inn(seg(t, a - 170, a)),
        hold = seg(t, 0, 350);
      put(`c${i}`, {
        x: p.x,
        y: p.y + 2.5 * hit(t, a, 160),
        o: hold * (1 - gone),
        br: (0.9 - 0.3 * seg(t, a, a + 120) + 0.4 * hit(t, a, 220)) * (1 - 0.72 * down),
      });
      const py = n > 2 ? p.y + S.h / 2 - 36 : p.y + S.h * 0.3;
      put(`p${i}`, {
        x: p.x,
        y: py - (1 - drop) * 150,
        z: (1 - drop) * 160,
        o: seg(t, a - 170, a - 90) * (1 - gone),
        br: 1 + 0.8 * hit(t, a, 260) - 0.6 * down,
      });
      l.glows.push({
        x: p.x,
        y: p.y,
        rx: S.w,
        ry: S.h * 0.7,
        c: pcol(i),
        i: (n === 2 ? 0.36 : n <= 8 ? 0.2 : 0.07) * hold * (1 - down),
      });
      if (n <= 8)
        fx.sparks(p.x, py + 14, t - a, { n: 8, speed: 170, life: 300, seed: i * 13, c: "#F4FCFF" });
    }
    // The hall goes down to one narrow light where the trophy will stand.
    for (const d of [-1, 0, 1])
      l.beams.push({
        x: W / 2 + d * W * 0.36,
        y: -70,
        tx: mix(W / 2 + d * W * 0.3, W / 2, narrow),
        ty: mix(fy + 16, H * 0.31, narrow),
        w0: 12,
        w1: mix(84, 46, narrow),
        c: "#DCEBFF",
        i: (d ? 0.4 * (1 - down) : 0.45 + 0.1 * down) * seg(t, 100, 400) * (1 - gone),
      });
    l.line = { x: W / 2, hw: (W / 2 + 10) * (1 - narrow), i: 0.7 * (1 - gone), c: "#22E4FF" };
    const k = out5(seg(t, last + 60, last + 320));
    put("head", {
      x: W / 2,
      y: H * (n > 8 ? 0.13 : 0.16),
      s: mix(1.3, 1, k),
      o: seg(t, last + 60, last + 160) * (1 - seg(t, 2350, 2650)),
    });
    put("sub", {
      x: W / 2,
      y: H * (n > 8 ? 0.13 : 0.16) + 34,
      o: seg(t, last + 320, last + 500) * (1 - seg(t, 2350, 2650)),
    });
    put("next", { x: W / 2, y: H / 2, o: gone });
    return l;
  },
};
const sealB: Scene = {
  id: "seal-B",
  name: "Charging",
  ms: 3500,
  n: [2, 8, 16],
  keys: [250, 900, 1600, 2150, 2700, 3400],
  holds: [
    [0, 300],
    [1900, 2100],
    [3300, 3495],
  ],
  render: (e) => {
    const N = e.n,
      w = N === 2 ? 92 : N <= 8 ? 36 : 36;
    return (
      <>
        {seats(e).map((i) => (
          <P
            key={i}
            k={`t${i}`}
            w={w}
            h={tube(e)}
            style={{
              borderRadius: w / 2,
              border: "2px solid #8FA0C855",
              background: "#080C18",
              overflow: "hidden",
            }}
          >
            <i
              data-k={`f${i}`}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: tube(e),
                background: `linear-gradient(180deg,#EEF2FF 0 5px,${pcol(i)} 6px,color-mix(in srgb,${pcol(i)} 38%,#0B1020))`,
              }}
            />
          </P>
        ))}
        {seats(e).map((i) => (
          <P key={i} k={`d${i}`} w={w} h={w}>
            <Disc i={i} size={w} />
          </P>
        ))}
        {N === 2
          ? seats(e).map((i) => (
              <P key={i} k={`n${i}`} w={180} h={40} style={{ textAlign: "center" }}>
                <NameIn i={i} size={28} />
              </P>
            ))
          : null}
        <T k="head" size={34} stretch={115}>
          Scores are in
        </T>
        <T k="sub" size={16} weight={600} stretch={100} c="#B5C6DD">
          Hidden until the winner
        </T>
        <Shot e={e} k="next" name="winner-first" n={N} />
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, n } = e,
      l = dark(H * 0.9),
      h = tube(e),
      rows = n > 8 ? 2 : 1,
      cols = n / rows,
      step = n === 2 ? 150 : (W - 30) / cols,
      gone = seg(t, 2950, 3400),
      draw = io(seg(t, 2200, 2750)),
      top = H * 0.2;
    l.dim = mix(mix(0.12, 0.7, seg(t, 0, 400)), 1, gone);
    // Every capsule holds the same charge at every moment: it says a score is in, never how big.
    const lev = 0.92 * io(seg(t, 350, 1900)) * (1 - draw) + 0.0,
      shake = n === 2 ? 2 : 1;
    for (const i of seats(e)) {
      const row = Math.floor(i / cols),
        x =
          W / 2 +
          ((i % cols) - (cols - 1) / 2) * step +
          seg(t, 1500, 1900) * (1 - draw) * Math.sin(t / 17 + i) * shake,
        base = rows === 1 ? H * 0.72 : row ? H * 0.8 : H * 0.51,
        o = seg(t, 0, 300) * (1 - gone);
      put(`t${i}`, { x, y: base - h / 2, o });
      put(`f${i}`, {
        y: h * (1 - lev),
        o: 1,
        br: 1 + 0.3 * Math.sin(t / 90 + i) * seg(t, 1200, 1900),
      });
      put(`d${i}`, { x, y: base + (n === 2 ? 58 : 26), o });
      if (n === 2) put(`n${i}`, { x, y: base + 126, o });
      l.glows.push({
        x,
        y: base - h * lev * 0.6,
        rx: n === 2 ? 110 : 34,
        ry: h * 0.7,
        c: pcol(i),
        i: (n === 2 ? 0.5 : 0.16) * lev * o,
      });
      if (draw > 0 && draw < 1 && (n <= 8 || i % 2 === 0))
        fx.glowLine(
          [
            [x, base - h - 6],
            [mix(x, W / 2, draw), mix(base - h - 6, top, draw)],
          ],
          { i: Math.sin(draw * Math.PI), w: 1.5, c: pcol(i) },
        );
    }
    fx.dot(W / 2, top, 60 * draw, draw * (1 - seg(t, 2800, 3050)));
    l.glows.push({ x: W / 2, y: top, rx: 160, ry: 140, c: "#22E4FF", i: 0.5 * draw * (1 - gone) });
    fx.ring(W / 2, top, 20 + 240 * out(seg(t, 2780, 3200)), { i: hit(t, 2780, 420) });
    const k = seg(t, 500, 700);
    put("head", {
      x: W / 2,
      y: H * 0.15,
      o: k * (1 - seg(t, 2150, 2350)),
      s: mix(1.25, 1, back(k)),
    });
    put("sub", { x: W / 2, y: H * 0.15 + 34, o: seg(t, 760, 940) * (1 - seg(t, 2150, 2350)) });
    put("next", { x: W / 2, y: H / 2, o: gone });
    return l;
  },
};
function tube(e: Env) {
  return e.n === 2 ? e.H * 0.34 : e.n <= 8 ? e.H * 0.34 : e.H * 0.19;
}
export const RESULT_SCENES = [handA, handB, handC, leadA, leadB, sealA, sealB];
