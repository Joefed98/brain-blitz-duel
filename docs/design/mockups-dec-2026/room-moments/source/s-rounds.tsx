/** Room starting (A House lights, B Plug in), round title (A Follow spot, B The run, C Cut), final round (A Lights out, B Overload, C The Captain calls it). */
import {
  type Env,
  type Light,
  type Scene,
  type Tick,
  clamp,
  dark,
  hit,
  inn,
  io,
  mix,
  out,
  out5,
  rand,
  seg,
  strike,
} from "./engine";
import { Cat, Disc, P, ROUNDS, Rank, T, pcol } from "./parts";
import { PLAYERS, total, SCORES } from "./players";
const Img = ({ src, w, h }: { src: string; w: number; h: number }) => (
  <img
    src={src}
    width={w}
    height={h}
    style={{ display: "block", width: w, height: h, maxWidth: "none" }}
    alt=""
  />
);
export const Shot = ({ e, k, name, n }: { e: Env; k: string; name: string; n?: number }) => (
  <P k={k} w={e.W} h={e.H}>
    <Img src={e.still(name, n)} w={e.W} h={e.H} />
  </P>
);

/* ------------------------------------------------------------------ room starting */
/** The players' own rows, cut out of the lobby's picture so they can leave it. */
const lobbyRows = (e: Env) =>
  e
    .rect("lobby-last")
    .filter((r) => /min-h-11/.test(r.k) && r.y + r.h < e.H - 90)
    .slice(0, e.n)
    .map((r) => {
      const mine = /you/.test(r.l);
      return e.n > 10
        ? { ...r, w: r.w - (mine ? 100 : 0) }
        : { ...r, w: mine ? r.w - 96 : r.w, h: 60 };
    });
const rowsOf = (e: Env) =>
  lobbyRows(e).map((r, i) => (
    <P
      key={i}
      k={`l${i}`}
      w={r.w}
      h={r.h}
      style={{
        backgroundImage: `url(${e.still("lobby-last", e.n)})`,
        backgroundSize: `${e.W}px ${e.H}px`,
        backgroundPosition: `${-r.x}px ${-r.y}px`,
        borderRadius: 10,
      }}
    />
  ));
const Pips = ({ k }: { k: string }) => (
  <P k={k} w={150} h={6} style={{ display: "flex", gap: 6 }}>
    {ROUNDS.map((_, i) => (
      <i
        key={i}
        data-k={`${k}${i}`}
        style={{
          flex: 1,
          height: 5,
          borderRadius: 1,
          transform: "skewX(-18deg)",
          background: "#22E4FF",
          opacity: 0,
        }}
      />
    ))}
  </P>
);
const pips = (put: Tick["put"], o: number, x: number, y: number, n: number) => {
  put("pip", { x, y, o });
  for (let i = 0; i < 6; i++) put(`pip${i}`, { sk: -18, o: i < n ? 1 : 0.2 });
};
const startA: Scene = {
  id: "start-A",
  name: "House lights down",
  ms: 1600,
  n: [2, 8, 16],
  keys: [0, 260, 520, 800, 1150, 1550],
  holds: [
    [0, 0],
    [500, 1100],
    [1450, 1590],
  ],
  short: [
    [0, 0],
    [300, 520],
    [600, 1600],
  ],
  shortName: "Play again",
  render: (e) => (
    <>
      <Shot e={e} k="bg" name="lobby-last" n={e.n} />
      {rowsOf(e)}
      <T k="deal" size={20} weight={800} stretch={112}>
        Dealing six rounds
      </T>
      <Pips k="pip" />
    </>
  ),
  tick: (e, { t, put }) => {
    const { W, H } = e,
      fy = H * 0.655,
      l = dark(fy),
      rows = lobbyRows(e),
      down = io(seg(t, 40, 520)),
      gone = seg(t, 1350, 1600);
    // The lobby's light goes from the bottom up; the players' own cards are the last things lit.
    put("bg", {
      x: W / 2,
      y: H / 2,
      o: 1 - seg(t, 380, 620),
      br: 1 - 0.8 * down,
      clip: `inset(0 0 ${down * 86}% 0)`,
    });
    rows.forEach((r, i) => {
      const a = 300 + i * Math.min(50, 260 / rows.length),
        k = io(seg(t, a, a + 560)),
        N = rows.length,
        tx = W / 2 + (i - (N - 1) / 2) * Math.min(60, (W - 60) / N);
      put(`l${i}`, {
        x: mix(r.x + r.w / 2, tx, k),
        y: mix(r.y + r.h / 2, fy - 8, k),
        s: mix(1, 0.2, k),
        sy: 1,
        ry: 0,
        br: 1 + 0.35 * hit(t, 180, 400) - 0.4 * k,
        o: 1 - seg(t, a + 420, a + 600),
      });
      l.glows.push({
        x: mix(r.x + 140, tx, k),
        y: mix(r.y + 30, fy, k),
        rx: mix(170, 34, k),
        ry: mix(48, 18, k),
        c: pcol(i),
        i: 0.4 * seg(t, 120, 400) * (1 - gone),
      });
    });
    l.dim = 0.1 + 0.3 * seg(t, 400, 900) * (1 - gone);
    l.floor = 1;
    l.wall = seg(t, 400, 900);
    l.line = {
      x: W / 2,
      hw: (W / 2 + 16) * out(seg(t, 560, 1100)),
      i: 0.7 * (1 - gone),
      c: "#22E4FF",
    };
    l.beams.push({
      x: W / 2,
      y: -80,
      tx: W / 2,
      ty: fy + 20,
      w0: 20,
      w1: 150,
      c: "#DCEBFF",
      i: 0.22 * seg(t, 700, 1000) * (1 - gone),
    });
    const o = seg(t, 640, 820) * (1 - seg(t, 1350, 1520));
    put("deal", { x: W / 2, y: H * 0.4, o });
    pips(put, o, W / 2, H * 0.4 + 30, Math.floor(seg(t, 720, 1300) * 6.2));
    return l;
  },
};
const startB: Scene = {
  id: "start-B",
  name: "Plug in",
  ms: 1600,
  n: [2, 8, 16],
  keys: [0, 200, 480, 800, 1150, 1550],
  holds: [
    [0, 0],
    [450, 1000],
    [1450, 1590],
  ],
  short: [
    [0, 0],
    [300, 760],
    [600, 1600],
  ],
  shortName: "Play again",
  render: startA.render,
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.7),
      rows = lobbyRows(e),
      btn = e.rect("lobby-last").find((r) => r.l === "Start game") ?? {
        x: 80,
        y: H - 92,
        w: 290,
        h: 52,
      },
      bx = 12,
      by = btn.y + btn.h / 2,
      top = Math.min(...rows.map((r) => r.y), H * 0.4);
    const run = seg(t, 60, 620),
      y = mix(by, top, run),
      pull = io(seg(t, 700, 1150)),
      cy = H * 0.42,
      gone = seg(t, 1350, 1600);
    put("bg", { x: W / 2, y: H / 2, br: 1 - 0.75 * seg(t, 60, 600), o: 1 - seg(t, 640, 900) });
    const live = 1 - seg(t, 1080, 1250);
    if (t > 40)
      fx.glowLine(
        [
          [btn.x + 10, by],
          [bx, by],
          [bx, mix(y, cy, pull)],
        ],
        { i: live * (1 - pull), w: 2.2 },
      );
    if (run > 0 && run < 1) fx.dot(bx, y, 24, 1);
    rows.forEach((r, i) => {
      const a = 60 + 560 * ((by - r.y - r.h / 2) / (by - top)),
        on = strike(t, a),
        k = inn(seg(t, 700, 1120));
      if (t > a)
        fx.glowLine(
          [
            [bx, r.y + r.h / 2],
            [r.x, r.y + r.h / 2],
          ],
          { i: on * (1 - pull), w: 1.6, c: pcol(i) },
        );
      put(`l${i}`, {
        x: mix(r.x + r.w / 2, W / 2, k),
        y: mix(r.y + r.h / 2, cy, k),
        s: mix(1, 0.06, k),
        br: mix(1, 0.4 + 0.75 * on, seg(t, 0, 90)) + 0.8 * hit(t, a, 260),
        o: 1 - seg(k, 0.86, 1),
      });
      l.glows.push({
        x: r.x + r.w / 2,
        y: r.y + r.h / 2,
        rx: 190,
        ry: 46,
        c: pcol(i),
        i: 0.4 * on * (1 - k),
      });
    });
    const spark = seg(t, 1000, 1130) * (1 - gone);
    fx.dot(W / 2, cy, 70 + 10 * Math.sin(t / 40), spark);
    fx.sparks(W / 2, cy, t - 1120, { n: 34, speed: 330 });
    fx.ring(W / 2, cy, 20 + 260 * out(seg(t, 1120, 1560)), { i: hit(t, 1120, 440) });
    l.glows.push({ x: W / 2, y: cy, rx: 200, ry: 170, c: "#22E4FF", i: 0.5 * spark });
    l.dim = 0.4 * (1 - gone);
    const o = seg(t, 1000, 1120) * (1 - seg(t, 1400, 1540));
    put("deal", { x: W / 2, y: H * 0.56, o });
    pips(put, o, W / 2, H * 0.56 + 30, Math.floor(seg(t, 1020, 1400) * 6.2));
    return l;
  },
};

/* ------------------------------------------------------------------ the round's title */
export const lampX = (W: number, i: number) => W * (0.105 + 0.158 * i);
export const Lamps = ({ W }: { W: number }) => (
  <>
    {ROUNDS.map((_, i) => (
      <P
        key={i}
        k={`lamp${i}`}
        w={W * 0.105}
        h={7}
        style={{ background: "#EEF7FF", borderRadius: 2 }}
      />
    ))}
  </>
);
const lamps = (put: Tick["put"], W: number, y: number, lit: (i: number) => number, o = 1) => {
  for (let i = 0; i < 6; i++)
    put(`lamp${i}`, { x: lampX(W, i), y, sk: -18, o: o * (0.12 + 0.88 * clamp(lit(i))) });
};
const winnerOf = (r: number, n: number) => {
  let b = 0;
  for (let i = 1; i < n; i++) if (SCORES[i]![r - 1]! > SCORES[b]![r - 1]!) b = i;
  return b;
};
const Num = ({ k, n, size }: { k: string; n: number; size: number }) => {
  const s = {
    fontFamily: "Archivo",
    fontWeight: 900,
    fontStretch: "125%",
    fontSize: size,
    lineHeight: `${size * 0.7}px`,
    height: size * 0.7,
    textAlign: "center" as const,
    color: "#EEF2FF",
  };
  return (
    <P k={k} w={380} h={size * 0.7}>
      <div style={{ ...s, paddingTop: size * 0.0 }}>{n}</div>
      <div
        style={{
          ...s,
          transform: "scaleY(-1)",
          marginTop: 6,
          opacity: 0.2,
          WebkitMaskImage: "linear-gradient(0deg,#000,transparent 34%)",
        }}
      >
        {n}
      </div>
    </P>
  );
};
/** The intro opens on black with its category's colour at the top and bottom edges: every title ends there. */
const toIntro = (l: Light, e: Env, k: number, c: string) => {
  l.glows.push(
    { x: e.W / 2, y: -10, rx: e.W * 0.95, ry: e.H * 0.2, c, i: 0.34 * k },
    { x: e.W / 2, y: e.H + 10, rx: e.W * 0.95, ry: e.H * 0.2, c, i: 0.34 * k },
  );
};
const SHORT_TITLE: [number, number][] = [
  [0, 200],
  [420, 900],
  [800, 1500],
  [1200, 3000],
];
const titleA: Scene = {
  id: "title-A",
  name: "Follow spot",
  ms: 3000,
  keys: [120, 300, 700, 1400, 2300, 2850],
  holds: [
    [0, 240],
    [240, 1500],
    [2700, 2990],
  ],
  short: SHORT_TITLE,
  shortName: "Rounds 2 to 5",
  render: (e) => (
    <>
      <Lamps W={e.W} />
      <Num k="num" n={e.r} size={e.H < 700 ? 250 : 320} />
      <T k="lab" size={e.H < 700 ? 27 : 30} stretch={115}>{`Round ${e.r} of 6`}</T>
      <T k="cat" size={22}>
        <Cat r={e.r} />
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H, r } = e,
      fy = H * 0.6,
      l = dark(fy),
      on = strike(t, 260),
      c = ROUNDS[r - 1]!.c,
      flood = out(seg(t, 740, 1150)),
      gone = seg(t, 2450, 2950),
      live = 1 - gone,
      size = H < 700 ? 250 : 320,
      heat = (r - 1) / 4;
    lamps(
      put,
      W,
      H * 0.07,
      (i) => (i < r - 1 ? 0.75 * seg(t, 30, 160) : i === r - 1 ? on : 0) * live,
      live,
    );
    l.dim = 0.1 + (0.34 + 0.12 * heat) * on * live;
    l.floor = 1;
    l.wall = seg(t, 0, 500) * live;
    // One lamp a round: the hall is brighter every time, and the floor line is a sixth longer.
    for (let i = 0; i < r; i++) {
      const me = i === r - 1,
        x = lampX(W, i);
      l.beams.push({
        x,
        y: H * 0.05,
        tx: me ? W / 2 : x + (W / 2 - x) * 0.45,
        ty: fy + 20,
        w0: 12,
        w1: me ? 128 : 52,
        c: me ? "#E6F1FF" : "#9FC4FF",
        i: (me ? 0.86 * on : 0.32 * seg(t, 30, 200)) * live,
      });
    }
    l.line = {
      x: W / 2,
      hw: ((W / 2 + 10) * (r - 1 + out(seg(t, 260, 900)))) / 6,
      i: (0.7 + 0.6 * hit(t, 300, 500)) * live,
      c,
    };
    l.glows.push(
      { x: W / 2, y: fy + 18, rx: 190, ry: 38, c, i: 0.8 * flood * live },
      {
        x: W / 2,
        y: fy - size * 0.36,
        rx: 210,
        ry: size * 0.6,
        c,
        i: (0.32 + 0.12 * heat) * flood * live,
      },
    );
    toIntro(l, e, seg(t, 2350, 3000), c);
    const k = out5(seg(t, 230, 760));
    put("num", {
      x: W / 2,
      y: fy - size * 0.35 + 8,
      s: mix(1.16, 1, k) + 0.02 * seg(t, 800, 2500) + 0.5 * inn(gone),
      o: (t < 230 ? 0 : 1) * (1 - seg(t, 2500, 2850)),
      br: 0.06 + 0.98 * on + 0.35 * hit(t, 390, 300),
    });
    put("lab", {
      x: W / 2,
      y: fy + (H < 700 ? 62 : 84),
      o: seg(t, 420, 620) * (1 - seg(t, 2400, 2650)),
    });
    put("cat", {
      x: W / 2,
      y: fy + (H < 700 ? 98 : 126),
      o: seg(t, 760, 960) * (1 - seg(t, 2550, 2850)),
    });
    fx.ring(W / 2, fy + 10, 60 + 240 * out(seg(t, 390, 900)), {
      i: 0.7 * hit(t, 390, 520),
      squash: 0.14,
      c,
    });
    return l;
  },
};
const titleB: Scene = {
  id: "title-B",
  name: "The run",
  ms: 3000,
  keys: [150, 520, 860, 1000, 1800, 2760],
  holds: [
    [0, 280],
    [280, 1600],
    [2700, 2990],
  ],
  short: SHORT_TITLE,
  shortName: "Rounds 2 to 5",
  render: (e) => (
    <>
      {ROUNDS.map((c, i) => (
        <P
          key={i}
          k={`nd${i}`}
          w={84}
          h={84}
          style={{
            borderRadius: 99,
            border: `3px solid ${i + 1 < e.r ? pcol(winnerOf(i + 1, e.n)) : i + 1 === e.r ? c.c : "#3A4A78"}`,
            background: "#0B1020",
            display: "grid",
            placeItems: "center",
            font: "900 40px Archivo",
            fontStretch: "120%",
            color: i + 1 <= e.r ? "#EEF2FF" : "#7886AE",
            overflow: "hidden",
          }}
        >
          {i + 1 < e.r ? <Disc i={winnerOf(i + 1, e.n)} size={78} /> : i + 1}
        </P>
      ))}
      <T k="lab" size={30} stretch={115}>{`Round ${e.r} of 6`}</T>
      <T k="cat" size={22}>
        <Cat r={e.r} />
      </T>
      <T k="fin" size={13} weight={700} stretch={100} c="#B5C6DD">
        Final
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H, r } = e,
      l = dark(H * 0.9),
      c = ROUNDS[r - 1]!.c,
      go = io(seg(t, 260, 880)),
      cam = r - 2 + go,
      at = 900,
      zoom = inn(seg(t, 2380, 2900)),
      gone = seg(t, 2450, 2950),
      dy = H * 0.26,
      live = 1 - gone;
    const pos = (i: number): [number, number] => [
      W / 2 +
        (i % 2 ? 1 : -1) * W * 0.17 * (1 - 0.0) * (1 - clamp(1 - Math.abs(i - (r - 1)), 0, 1) * go),
      H * 0.42 - (i - cam) * dy,
    ];
    l.dim = mix(0.15, 0.75, seg(t, 0, 300)) * live;
    l.floor = 0;
    const hue = (i: number) => (i < r - 1 ? "#22E4FF" : c);
    for (let i = 0; i < 6; i++) {
      const [x, y] = pos(i),
        me = i === r - 1,
        s = me
          ? mix(0.8, 1.9, out5(seg(t, at, at + 320))) + 0.2 * hit(t, at, 300) + zoom * 9
          : i === 5
            ? 1.05
            : 0.8;
      const o =
        seg(t, 0, 260) *
        (y < -80 || y > H + 80 ? 0 : 1) *
        (me ? 1 - seg(t, 2650, 2900) : 1 - seg(t, 2380, 2650));
      put(`nd${i}`, {
        x,
        y,
        s,
        o,
        br: me ? mix(0.6, 1, seg(t, at, at + 80)) + 0.6 * hit(t, at, 300) : 0.9,
      });
      if (i < 5) {
        const [x2, y2] = pos(i + 1),
          full = i < r - 2 ? 1 : i === r - 2 ? go : 0,
          mid = (y + y2) / 2,
          pts: [number, number][] = [
            [x, y - (me ? 40 * 1.9 : 40)],
            [x, mid],
            [x2, mid],
            [x2, y2 + (i + 1 === r - 1 ? 34 * 1.9 : 34)],
          ];
        fx.c.globalAlpha = 0.5 * live;
        fx.c.strokeStyle = "#3A4A78";
        fx.c.lineWidth = 3;
        fx.c.beginPath();
        pts.forEach(([a, b], q) => (q ? fx.c.lineTo(a, b) : fx.c.moveTo(a, b)));
        fx.c.stroke();
        if (full > 0) {
          const L = pts
            .slice(1)
            .reduce((s0, p, q) => s0 + Math.hypot(p[0] - pts[q]![0], p[1] - pts[q]![1]), 0);
          let left = L * full;
          const cut: [number, number][] = [pts[0]!];
          for (let q = 1; q < 4 && left > 0; q++) {
            const [a, b] = pts[q - 1]!,
              [a2, b2] = pts[q]!,
              d = Math.hypot(a2 - a, b2 - b),
              u = Math.min(1, left / (d || 1));
            cut.push([mix(a, a2, u), mix(b, b2, u)]);
            left -= d;
          }
          fx.glowLine(cut, {
            i: 0.85 * live * (i === r - 2 ? 1 - seg(t, at, at + 160) : 1),
            w: 2,
            c: hue(i),
          });
          if (full < 1) fx.dot(...cut[cut.length - 1]!, 24, 1, c);
        }
      }
    }
    const [mx, my] = pos(r - 1);
    l.glows.push({
      x: mx,
      y: my,
      rx: 200,
      ry: 170,
      c,
      i: (0.8 * hit(t, at, 600) + 0.36 * seg(t, at, at + 200)) * live,
    });
    toIntro(l, e, seg(t, 2350, 3000), c);
    fx.sparks(mx, my, t - at, { n: 34, speed: 330, c });
    fx.ring(mx, my, 80 + 200 * out(seg(t, at, at + 460)), { i: hit(t, at, 460), c });
    put("lab", { x: W / 2, y: my + 118, o: seg(t, at, at + 180) * (1 - seg(t, 2380, 2560)) });
    put("cat", { x: W / 2, y: my + 156, o: seg(t, at + 160, at + 340) * (1 - seg(t, 2380, 2560)) });
    const [fx0, fy0] = pos(5);
    put("fin", {
      x: fx0,
      y: fy0 - 58,
      o: fy0 > 40 && fy0 < H ? (1 - seg(t, 2380, 2560)) * seg(t, 0, 260) : 0,
    });
    return l;
  },
};
const titleC: Scene = {
  id: "title-C",
  name: "Category cut",
  ms: 3000,
  keys: [130, 260, 560, 1100, 2000, 2700],
  holds: [
    [0, 160],
    [160, 1500],
    [2700, 2990],
  ],
  short: [
    [0, 60],
    [300, 420],
    [800, 1300],
    [1200, 3000],
  ],
  shortName: "Rounds 2 to 5",
  render: (e) => {
    const c = ROUNDS[e.r - 1]!;
    return (
      <>
        <P k="slab" w={e.W * 1.7} h={e.H * 1.5} style={{ background: c.c, overflow: "hidden" }}>
          <T k="num" size={e.H * 0.66} c="#04060C" w={700}>
            {e.r}
          </T>
        </P>
        <P k="edge" w={14} h={e.H * 1.5} style={{ background: "#EEF2FF" }} />
        <T k="lab" size={e.W < 380 ? 34 : 36} stretch={118} c="#04060C">{`Round ${e.r} of 6`}</T>
        <T k="cat" size={26}>
          <Cat r={e.r} size={26} />
        </T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, r } = e,
      l = dark(H * 0.7),
      c = ROUNDS[r - 1]!.c,
      inK = out(seg(t, 40, 260)),
      split = io(seg(t, 520, 860)),
      gone = io(seg(t, 2420, 2780));
    l.dim = 0.7 * (1 - gone);
    const x = mix(-W * 1.3, W * 0.5, inK),
      sk = -14,
      sx = mix(x, W * 0.62 - W * 0.85, split) - gone * W * 1.1;
    put("slab", { x: sx, y: H / 2, sk, br: 1 + 0.25 * hit(t, 250, 260) });
    put("edge", { x: sx + W * 0.85 + 7, y: H / 2, sk, o: 1 - seg(gone, 0.9, 1) });
    // The numeral is cut out of the slab: it moves with it and never leaves it.
    const nx =
      mix(W * 0.5 - (1 - out5(seg(t, 90, 420))) * W * 0.7, W * 0.24, split) - gone * W * 1.1;
    put("num", { x: nx - sx + W * 0.85, y: H * 0.77, sk: -sk, s: mix(1, 0.86, split), o: 1 });
    put("lab", {
      x: mix(W * -0.3, W * 0.42, out5(seg(t, 640, 960))) - gone * W,
      y: H * 0.115,
      o: seg(t, 640, 760),
    });
    put("cat", {
      x: W * 0.76 + (1 - out5(seg(t, 700, 1060))) * W * 0.5,
      y: H * 0.87,
      o: seg(t, 700, 860) * (1 - seg(t, 2420, 2600)),
    });
    l.glows.push({ x: W * 0.8, y: H * 0.7, rx: 200, ry: H * 0.4, c, i: 0.3 * split * (1 - gone) });
    toIntro(l, e, seg(t, 2450, 3000), c);
    fx.flash(0.35 * hit(t, 250, 120));
    fx.sparks(W * 0.95, H / 2, t - 250, { n: 26, speed: 380, c: "#F4FCFF" });
    return l;
  },
};

/* ------------------------------------------------------------------ the final round */
/** Who is in it: totals are already public from the standings, and 200 is the most a round can pay. */
const race = (e: Env) => {
  const o = PLAYERS.slice(0, e.n)
    .map((_, i) => ({ i, t: total(i, 5) }))
    .sort((a, b) => b.t - a.t);
  return {
    a: o[0]!,
    b: o[1]!,
    gap: o[0]!.t - o[1]!.t,
    alive: o.filter((p) => o[0]!.t - p.t < 200).length,
  };
};
const words = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const Finalists = ({ e, w }: { e: Env; w: number }) => {
  const q = race(e);
  return (
    <>
      {[q.a, q.b].map((p, s) => (
        <P key={s} k={`f${s}`} w={w} h={w * 1.12}>
          <Rank i={p.i} w={w} h={w * 1.12} reflect />
        </P>
      ))}
      <T k="gap" size={22} stretch={112} weight={800}>
        {q.gap === 1 ? "1 point in it" : `${q.gap} points in it`}
      </T>
      <T k="alive" size={15} weight={600} stretch={100} c="#B5C6DD">
        {e.n > 2
          ? `${q.alive === e.n ? `All ${e.n}` : (words[q.alive] ?? q.alive)} can still win`
          : "Anyone’s"}
      </T>
    </>
  );
};
const finalists = (
  e: Env,
  put: Tick["put"],
  l: Light,
  t: number,
  at: number,
  fy: number,
  w: number,
  end: number,
  wide = 0.27,
) => {
  const q = race(e);
  [q.a, q.b].forEach((p, s) => {
    const d = s ? 1 : -1,
      k = out5(seg(t, at + s * 120, at + s * 120 + 420)),
      o = seg(t, at + s * 120, at + s * 120 + 200) * (1 - seg(t, end - 60, end + 160));
    put(`f${s}`, {
      x: e.W / 2 + d * (e.W * wide + (1 - k) * 160),
      y: fy + 12 - w * 0.56,
      o,
      ry: -d * 10,
      br: 1 + 0.5 * hit(t, at + 260 + s * 120, 300),
    });
    l.glows.push(
      { x: e.W / 2 + d * e.W * wide, y: fy + 14, rx: w * 0.9, ry: 26, c: pcol(p.i), i: 0.75 * o },
      { x: e.W / 2 + d * e.W * wide, y: fy - w * 0.5, rx: w, ry: w, c: pcol(p.i), i: 0.26 * o },
    );
  });
  const o = seg(t, at + 420, at + 620) * (1 - seg(t, end - 60, end + 160));
  const gy = fy + (e.H - fy) * 0.52;
  put("gap", { x: e.W / 2, y: gy, o });
  put("alive", { x: e.W / 2, y: gy + 28, o });
};
const FIN_C = ROUNDS[5]!.c;
const finalA: Scene = {
  id: "final-A",
  name: "Lights out",
  ms: 4000,
  n: [2, 8],
  keys: [60, 560, 1050, 1320, 2500, 3700],
  holds: [
    [0, 0],
    [700, 1100],
    [1250, 3200],
    [3600, 3990],
  ],
  render: (e) => (
    <>
      <Lamps W={e.W} />
      <T k="w1" size={e.W < 380 ? 92 : 98}>
        Final
      </T>
      <T k="w2" size={e.W < 380 ? 78 : 82}>
        round
      </T>
      <T k="cat" size={22}>
        <Cat r={6} />
      </T>
      <Finalists e={e} w={e.H < 700 ? 104 : 126} />
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      fy = H * 0.7,
      l = dark(fy),
      offAt = [160, 340, 500, 640, 760],
      slam = 1250,
      on = strike(t, slam),
      gone = seg(t, 3480, 3950),
      live = 1 - gone;
    lamps(
      put,
      W,
      H * 0.07,
      (i) => (i < 5 ? (t < offAt[i]! ? 1 : 0) : on * live),
      1 - 0.0 * gone - gone,
    );
    const left = offAt.filter((a) => t < a).length / 5;
    l.dim = 0.04 + 0.42 * left + 0.34 * on * live;
    l.floor = 1;
    l.wall = 1 * live * (t < slam ? left : 1);
    for (let i = 0; i < 5; i++)
      if (t < offAt[i]!)
        l.beams.push({
          x: lampX(W, i),
          y: H * 0.05,
          tx: lampX(W, i) + (W / 2 - lampX(W, i)) * 0.45,
          ty: fy + 10,
          w0: 12,
          w1: 60,
          c: "#BCD6FF",
          i: 0.5,
        });
    l.beams.push({
      x: W / 2,
      y: -90,
      tx: W / 2,
      ty: fy + 20,
      w0: 40,
      w1: 190,
      c: "#F2F8FF",
      i: 0.95 * on * live,
    });
    l.line = {
      x: W / 2,
      hw: t < slam ? (((W / 2 + 10) * 5) / 6) * left : (W / 2 + 16) * out(seg(t, slam, slam + 260)),
      i: (t < slam ? 0.8 : 1.1) * live,
      c: t < slam ? "#22E4FF" : "#F2F8FF",
    };
    l.glows.push({
      x: W / 2,
      y: H * 0.3,
      rx: 240,
      ry: 160,
      c: "#BFD9FF",
      i: (0.5 * hit(t, slam, 900) + 0.14) * on * live,
    });
    const k = out5(seg(t, slam - 20, slam + 300)),
      o = (t >= slam ? 1 : 0) * (1 - seg(t, 3480, 3700)),
      y = H * 0.27,
      br = 0.2 + 0.9 * on;
    put("w1", { x: W / 2, y, s: mix(1.5, 1, k), o, br });
    put("w2", { x: W / 2, y: y + (W < 380 ? 80 : 86), s: mix(1.5, 1, k), o, br });
    put("cat", {
      x: W / 2,
      y: H * 0.17,
      o: seg(t, slam + 500, slam + 700) * (1 - seg(t, 3480, 3700)),
    });
    finalists(e, put, l, t, 1950, fy, H < 700 ? 104 : 126, 3480);
    fx.flash(0.75 * hit(t, slam, 190));
    fx.ring(W / 2, fy + 10, 60 + W * out(seg(t, slam, slam + 700)), {
      i: hit(t, slam, 700),
      squash: 0.13,
      c: "#DCEBFF",
      w: 2.4,
    });
    fx.sparks(W / 2, fy, t - slam, { n: 50, speed: 460, up: 0.9, c: "#FFFFFF" });
    toIntro(l, e, seg(t, 3400, 4000), FIN_C);
    return l;
  },
};
const finalB: Scene = {
  id: "final-B",
  name: "Overload",
  ms: 4000,
  n: [2, 8],
  keys: [300, 800, 1200, 1420, 2500, 3700],
  holds: [
    [0, 250],
    [400, 1000],
    [1350, 3200],
    [3600, 3990],
  ],
  render: (e) => (
    <>
      <P
        k="node"
        w={150}
        h={150}
        style={{
          borderRadius: 99,
          border: "4px solid #EEF2FF",
          background: "#0B1020",
          display: "grid",
          placeItems: "center",
          font: "900 78px Archivo",
          fontStretch: "120%",
        }}
      >
        6
      </P>
      <T k="w1" size={e.W < 380 ? 92 : 98}>
        Final
      </T>
      <T k="w2" size={e.W < 380 ? 78 : 82}>
        round
      </T>
      <T k="cat" size={22}>
        <Cat r={6} />
      </T>
      <Finalists e={e} w={e.H < 700 ? 104 : 126} />
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      fy = H * 0.7,
      l = dark(fy),
      at = 1350,
      build = seg(t, 200, at),
      cy = H * 0.36,
      live = 1 - seg(t, 3480, 3950),
      after = t >= at ? 1 : 0;
    l.dim = (0.12 + 0.3 * build + 0.3 * after) * live;
    l.floor = after;
    l.wall = 0;
    put("node", {
      x: W / 2 + (rand(Math.floor(t / 33)) - 0.5) * 9 * build * (1 - after),
      y: cy + (rand(Math.floor(t / 33) + 9) - 0.5) * 9 * build,
      s: 0.9 + 0.25 * build + 3 * out(seg(t, at, at + 200)),
      o: seg(t, 60, 260) * (1 - seg(t, at, at + 160)),
      br: 0.7 + 0.8 * build,
    });
    const N = 1 + Math.floor(build * 7);
    if (!after && t > 200)
      for (let i = 0; i < N; i++) {
        const a = (i / 8) * 6.283 + 0.4 + (i % 3) * 0.3,
          x = W / 2 + Math.cos(a) * W * 0.75,
          y = cy + Math.sin(a) * H * 0.52;
        fx.arc(
          clamp(x, -4, W + 4),
          clamp(y, -4, H + 4),
          W / 2 + Math.cos(a) * 84,
          cy + Math.sin(a) * 84,
          {
            t: t + i * 23,
            seed: i + 1,
            i: 0.35 + 0.6 * build,
            w: 1 + build,
            c: i % 2 ? "#22E4FF" : "#8FD0FF",
          },
        );
      }
    fx.flash(0.8 * hit(t, at, 200));
    fx.sparks(W / 2, cy, t - at, { n: 70, speed: 560 });
    fx.ring(W / 2, cy, 70 + 420 * out(seg(t, at, at + 560)), { i: hit(t, at, 560), w: 3 });
    const k = out5(seg(t, at, at + 320)),
      o = after * (1 - seg(t, 3480, 3700));
    put("w1", { x: W / 2, y: H * 0.27, s: mix(1.5, 1, k), o });
    put("w2", { x: W / 2, y: H * 0.27 + (W < 380 ? 80 : 86), s: mix(1.5, 1, k), o });
    put("cat", { x: W / 2, y: H * 0.17, o: seg(t, at + 450, at + 650) * (1 - seg(t, 3480, 3700)) });
    if (after && t < 3400 && Math.sin(t / 210) > 0.55)
      fx.arc(W * 0.1, H * 0.27, W * 0.9, H * 0.3, { t, i: 0.5, w: 1 });
    l.glows.push({
      x: W / 2,
      y: cy,
      rx: 200 + 60 * build,
      ry: 180 + 60 * build,
      c: "#22E4FF",
      i: (0.65 * build * (1 - after) + 0.8 * hit(t, at, 700) + 0.22 * after) * live,
    });
    l.line = { x: W / 2, hw: after * W, i: 0.8 * live, c: "#22E4FF" };
    finalists(e, put, l, t, 2000, fy, H < 700 ? 104 : 126, 3480);
    toIntro(l, e, seg(t, 3400, 4000), FIN_C);
    return l;
  },
};
const finalC: Scene = {
  id: "final-C",
  name: "The Captain calls it",
  ms: 4000,
  n: [2, 8],
  keys: [600, 780, 900, 1500, 2700, 3700],
  holds: [
    [0, 250],
    [800, 1100],
    [1650, 3200],
    [3600, 3990],
  ],
  render: (e) => {
    const s = e.H < 700 ? 440 : 540;
    return (
      <>
        <Lamps W={e.W} />
        <Finalists e={e} w={e.H < 700 ? 96 : 112} />
        {Array.from({ length: 40 }, (_, i) => (
          <P key={i} k={`cap${i}`} w={s} h={s}>
            <Img src={e.cap(`land-${String(i).padStart(2, "0")}`)} w={s} h={s} />
          </P>
        ))}
        <P
          k="ref"
          w={s}
          h={s}
          style={{
            WebkitMaskImage: "linear-gradient(0deg,transparent 0,#000 14%,transparent 46%)",
            filter: "blur(2px)",
          }}
        >
          <Img src={e.cap("count")} w={s} h={s} />
        </P>
        <T k="w1" size={e.W * 0.122}>
          Final round
        </T>
        <T k="cat" size={22}>
          <Cat r={6} />
        </T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      fy = H * 0.735,
      l = dark(fy),
      t0 = 480,
      land = t0 + 340,
      up = t0 + 1180,
      s = H < 700 ? 440 : 540,
      live = 1 - seg(t, 3480, 3950),
      on = strike(t, land),
      full = seg(t, up - 60, up + 60),
      f = clamp(Math.floor(((t - t0) / 1000) * 30), 0, 39);
    lamps(put, W, H * 0.055, (i) => (t < 90 + i * 55 ? 1 : full ? 1 : 0), live);
    const left = 1 - seg(t, 60, 380);
    l.dim = (0.05 + 0.34 * left + 0.12 * on + 0.36 * full) * live;
    l.floor = 1;
    l.wall = (t < land ? left : 1) * live;
    const capY = fy + 14 - (s / 2) * (1.22 / 1.63);
    for (let i = 0; i < 40; i++)
      put(`cap${i}`, {
        x: W / 2 + hit(t, land, 160) * (rand(i) - 0.5) * 4,
        y: capY,
        o: t >= t0 && i === f ? live : 0,
        br: 0.2 + 0.45 * on + 0.45 * full + 0.3 * hit(t, up, 300),
      });
    put("ref", { x: W / 2, y: fy * 2 + 20 - capY, sy: -1, o: 0.2 * full * live });
    l.beams.push(
      {
        x: W / 2,
        y: -90,
        tx: W / 2,
        ty: fy + 20,
        w0: 30,
        w1: 130,
        c: "#F2F8FF",
        i: 0.7 * on * live,
      },
      {
        x: -40,
        y: -40,
        tx: W * 0.6,
        ty: fy + 20,
        w0: 16,
        w1: 90,
        c: "#22E4FF",
        i: 0.45 * full * live,
      },
      {
        x: W + 40,
        y: -40,
        tx: W * 0.4,
        ty: fy + 20,
        w0: 16,
        w1: 90,
        c: "#22E4FF",
        i: 0.45 * full * live,
      },
    );
    l.line = {
      x: W / 2,
      hw: t < land ? W * 0.5 * left : (W / 2 + 16) * out(seg(t, land, land + 420)),
      i: (0.7 + hit(t, land, 500)) * live * (t < land ? left : 1),
      c: "#BFE9FF",
    };
    l.glows.push(
      {
        x: W / 2,
        y: fy + 12,
        rx: 170,
        ry: 34,
        c: "#22E4FF",
        i: (0.9 * hit(t, land, 800) + 0.3 * on) * live,
      },
      { x: W / 2, y: H * 0.42, rx: 200, ry: 230, c: "#7FB8FF", i: 0.24 * full * live },
    );
    fx.ring(W / 2, fy + 10, 30 + W * out(seg(t, land, land + 620)), {
      i: 1.2 * hit(t, land, 640),
      squash: 0.15,
      w: 2.6,
    });
    fx.sparks(W / 2, fy + 6, t - land, { n: 44, speed: 400, up: 0.8 });
    fx.flash(0.3 * hit(t, land, 130) + 0.6 * hit(t, up, 180));
    if (t > up && t < up + 420)
      fx.arc(W / 2 - s * 0.075, capY - s * 0.36, W / 2 - 60, -10, {
        t,
        i: 1 - seg(t, up + 150, up + 420),
        w: 2,
      });
    const k = out5(seg(t, up, up + 300)),
      o = seg(t, up, up + 60) * (1 - seg(t, 3480, 3700));
    put("w1", { x: W / 2, y: H * 0.155, s: mix(1.6, 1, k), o });
    put("cat", {
      x: W / 2,
      y: H * 0.155 + 50,
      o: seg(t, up + 350, up + 550) * (1 - seg(t, 3480, 3700)),
    });
    finalists(e, put, l, t, up + 420, fy + 24, H < 700 ? 96 : 112, 3480, 0.335);
    toIntro(l, e, seg(t, 3400, 4000), FIN_C);
    return l;
  },
};
export { toIntro, Img };
export const ROUNDS_SCENES = [startA, startB, titleA, titleB, titleC, finalA, finalB, finalC];
