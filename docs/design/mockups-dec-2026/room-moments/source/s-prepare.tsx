/** Prepare to Duel: A Walk-on, B Live circuit, C The cut. */
import {
  type Env,
  type Glow,
  type Light,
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
import {
  ArtWall,
  Disc,
  MiniPlayerCard,
  NameIn,
  P,
  PlayerBand,
  Rank,
  Stood,
  T,
  pcol,
} from "./parts";
import { cardPlayer } from "./players";
const sweep = (i: number, k: number) =>
  (globalThis as never as { sweep: (i: number, k: number) => void }).sweep(i, k);
const seats = (e: Env) => Array.from({ length: e.n }, (_, i) => i);

/** Where each player stands once they are all on: rows of four (two players: side by side). */
export function ranks(e: Env, floorY: number) {
  const cols = e.n <= 4 ? e.n : 4,
    rows = Math.ceil(e.n / cols),
    gap = 8,
    w = Math.min(108, (e.W - 28 - gap * (cols - 1)) / cols),
    h = rows > 2 ? (e.H < 700 ? 70 : 88) : e.H < 700 ? 96 : 112;
  const top = floorY + 12 - rows * (h + 8);
  return {
    w,
    h,
    at: (i: number) => {
      const row = Math.floor(i / cols),
        inRow = Math.min(cols, e.n - row * cols);
      return {
        x: e.W / 2 + ((i % cols) - (inRow - 1) / 2) * (w + gap),
        y: top + row * (h + 8) + h / 2 + 4,
        row,
      };
    },
  };
}

/* ------------------------------------------------------------------ A */
const A: Scene = {
  id: "prepare-A",
  name: "Walk-on",
  ms: 6000,
  n: [2, 8, 16],
  keys: [450, 760, 1500, 2740, 4200, 5500],
  holds: [
    [0, 480],
    [620, 1100],
    [1250, 1900],
    [2650, 3400],
    [5450, 5950],
  ],
  short: [
    [0, 1180],
    [500, 1700],
    [700, 2650],
    [1500, 3500],
    [1900, 5200],
    [2500, 6000],
  ],
  shortName: "Play again",
  render: (e) => {
    const cw = Math.min(174, (e.W - 42) / 2),
      fy = e.H * 0.655,
      R = ranks(e, fy),
      big = e.n === 2 ? cw : e.n <= 8 ? (e.H < 700 ? 184 : 216) : Math.min(166, (e.W - 46) / 2);
    return (
      <>
        {e.n > 2
          ? seats(e).map((i) => (
              <P key={`r${i}`} k={`r${i}`} w={R.w} h={R.h}>
                <Rank i={i} w={R.w} h={R.h} reflect={R.at(i).row === Math.ceil(e.n / 4) - 1} />
              </P>
            ))
          : null}
        {seats(e).map((i) => (
          <P key={i} k={`c${i}`} w={big} h={big * 1.5}>
            <Stood i={i} w={big} />
          </P>
        ))}
        <T k="room" size={13} weight={600} stretch={100} c="#B5C6DD">
          Room K7MQ
        </T>
        <T k="title" size={e.W < 380 ? 33 : 35} stretch={115}>
          Prepare to Duel
        </T>
        <T k="sub" size={16} weight={700} stretch={105} c="#B5C6DD">
          {e.n === 2 ? "Six rounds. One winner." : `Six rounds. ${e.n} players. One winner.`}
        </T>
        {e.n === 2 ? (
          <T k="vs" size={92}>
            VS
          </T>
        ) : null}
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, n } = e,
      fy = H * 0.655,
      l: Light = dark(fy),
      two = n === 2;
    const group = n <= 8 ? 1 : 2,
      each = n <= 8 ? 340 : 360,
      start = 480,
      onAt = (i: number) => (two ? [600, 1250][i]! : start + Math.floor(i / group) * each);
    const all = two ? 2000 : start + Math.ceil(n / group) * each + 120,
      slam = two ? 2650 : all;
    const offs = [5200, 5420],
      gone = inn(seg(t, 5650, 6000)),
      push = out(seg(t, slam, 5200));
    l.dim = mix(0.1, 0.62, seg(t, 300, 1200)) * (1 - gone) + 0.06 * hit(t, slam, 500);
    l.floor = 1;
    l.wall = seg(t, 200, 900);
    // The floor line runs out from the middle, then drains back: it is the time left.
    const drain = 1 - seg(t, slam + 300, 5500);
    l.line = {
      x: W / 2,
      hw: Math.max(0, (W / 2 + 16) * out(seg(t, 60, 520)) * (t > slam + 300 ? drain : 1)),
      i: (0.55 + 0.6 * hit(t, slam, 700)) * (1 - gone),
      c: two ? pcol(0) : "#22E4FF",
      c2: two ? pcol(1) : "#22E4FF",
    };
    put("room", {
      x: W / 2,
      y: H * 0.055 + 6,
      o: seg(t, 100, 500) * (1 - seg(t, 5200, 5500)) * 0.9,
    });
    const tk = seg(t, all, all + 260),
      gy = two ? H * 0.155 : n <= 8 ? H * 0.16 : H * 0.125;
    put("title", {
      x: W / 2,
      y: gy,
      o: tk * (1 - seg(t, 5300, 5600)),
      s: mix(1.35, 1, out5(tk)),
      track: mix(0.1, -0.005, out(seg(t, all, all + 500))),
    });
    put("sub", {
      x: W / 2,
      y: fy + (H - fy) * (two ? 0.62 : 0.42),
      o: seg(t, slam + 250, slam + 550) * (1 - seg(t, 5200, 5450)),
    });
    const jolt = hit(t, slam, 260);
    if (two) {
      const cw = Math.min(174, (W - 42) / 2),
        h = cw * 1.5;
      for (const i of [0, 1]) {
        const side = i ? 1 : -1,
          walk = out(seg(t, i ? 620 : 120, i ? 1220 : 620)),
          on = strike(t, onAt(i)) * (t > offs[i]! ? 1 - seg(t, offs[i]!, offs[i]! + 70) : 1);
        const x = W / 2 + side * (mix(W * 0.62, cw / 2 + 5, walk) - push * 2 + jolt * 9),
          float = Math.sin(t / 900 + i * 2) * 1.6 * seg(t, 3200, 3800);
        put(`c${i}`, {
          x,
          y: fy + 14 - h / 2 + float,
          z: mix(-260, push * 20, walk),
          ry: -side * mix(-46, 9, walk),
          o: walk > 0 ? 1 : 0,
          br: 0.05 + 0.98 * on + 0.55 * hit(t, onAt(i) + 130, 380) + jolt * 0.35,
        });
        sweep(i, seg(t, onAt(i) + 160, onAt(i) + 760));
        const c = pcol(i),
          sway = Math.sin(t / 1300 + i * 3) * 10 * seg(t, 2700, 3600);
        l.beams.push(
          {
            x: W / 2 + side * W * 0.4,
            y: -60,
            tx: x - side * 8 + sway,
            ty: fy + 20,
            w0: 12,
            w1: 96,
            c: "#DCEBFF",
            i: on * 0.62,
          },
          {
            x: W / 2 + side * W * 0.62,
            y: -40,
            tx: x + side * 40,
            ty: fy + 30,
            w0: 10,
            w1: 70,
            c,
            i: on * 0.5,
          },
        );
        l.glows.push(
          { x, y: fy + 20, rx: cw * 0.86, ry: 30, c, i: on * 0.8 },
          {
            x: x + side * 20,
            y: fy - h * 0.55,
            rx: cw * 0.95,
            ry: h * 0.8,
            c,
            i: on * 0.34 + 0.1 * walk * (1 - on) * (t < 4000 ? 1 : 0),
          },
        );
      }
      const v = seg(t, slam - 110, slam),
        vy = fy + (H < 700 ? 58 : 76);
      put("vs", {
        x: W / 2,
        y: vy,
        z: 60,
        o: v * (1 - seg(t, 5600, 5800)),
        s: mix(3.2, 1, inn(v)) * (1 + 0.1 * hit(t, slam, 300)),
        br: 1,
      });
      l.glows.push({
        x: W / 2,
        y: vy,
        rx: 150,
        ry: 120,
        c: "#BFE9FF",
        i: 0.7 * hit(t, slam, 700) + 0.12 * v,
      });
      if (t >= slam) {
        fx.ring(W / 2, fy + 10, 40 + out(seg(t, slam, slam + 620)) * W * 0.8, {
          i: hit(t, slam, 620),
          squash: 0.16,
          w: 2,
        });
        fx.sparks(W / 2, vy, t - slam, { n: 40, speed: 380, c: "#7FF0FF" });
        fx.flash(0.55 * hit(t, slam, 150));
        const live = t - slam;
        if (live < 460)
          for (const s of [1, 2])
            fx.arc(W / 2, vy - 34, W / 2 + (s === 1 ? -1 : 1) * 26, fy - h * 1.02, {
              t,
              seed: s,
              i: 1 - live / 460,
              w: 1.5,
            });
      }
    } else {
      const R = ranks(e, fy),
        big = n <= 8 ? (H < 700 ? 184 : 216) : Math.min(166, (W - 46) / 2),
        h = big * 1.5;
      let lit = 0;
      for (const i of seats(e)) {
        const a = onAt(i),
          g = i % group,
          spot = R.at(i),
          into = out5(seg(t, a - 150, a + 60)),
          away = io(seg(t, a + each - 60, a + each + 200)),
          last = i >= n - group,
          hold = last ? seg(t, all - 40, all + 220) : away,
          k = last ? io(hold) : away;
        const cx = group === 1 ? W / 2 : W / 2 + (g ? 1 : -1) * (big / 2 + 5),
          cy = fy + 26 - h / 2,
          dir = group === 1 ? (i % 2 ? 1 : -1) : g ? 1 : -1;
        put(`c${i}`, {
          x: mix(cx + dir * W * 0.5 * (1 - into), spot.x, k),
          y: mix(cy, spot.y, k),
          z: mix(40, 0, k) - 60 * (1 - into),
          ry: dir * -34 * (1 - into),
          s: mix(1, R.w / big, k),
          o: into * (1 - seg(k, 0.55, 0.95)),
          br: 0.35 + 0.75 * into + 0.5 * hit(t, a + 30, 260),
        });
        sweep(i, seg(t, a + 20, a + 380));
        const stand = seg(k, 0.5, 1),
          dimmed = t < all ? 0.42 : 0.42 + 0.68 * strike(t, all) + 0.4 * jolt;
        put(`r${i}`, {
          x: spot.x,
          y: spot.y,
          z: 0,
          o: stand,
          br: dimmed * (1 - seg(t, 5150 + spot.row * 130, 5300 + spot.row * 130)),
        });
        const c = pcol(i),
          up = into * (1 - k);
        lit = Math.max(lit, up);
        if (up > 0.02)
          l.glows.push(
            { x: cx, y: cy, rx: big, ry: h * 0.7, c, i: 0.5 * up },
            { x: cx, y: fy + 20, rx: big * 0.9, ry: 26, c, i: 0.75 * up },
          );
        else if (stand > 0 && n <= 8)
          l.glows.push({
            x: spot.x,
            y: spot.y,
            rx: R.w * 0.95,
            ry: R.h * 0.8,
            c,
            i: 0.22 * stand * dimmed * (1 - gone),
          });
      }
      const allOn = strike(t, all) * (1 - seg(t, 5300, 5600));
      l.beams.push({
        x: W / 2,
        y: -70,
        tx: W / 2,
        ty: fy + 20,
        w0: 14,
        w1: group === 1 ? 120 : 190,
        c: "#DCEBFF",
        i: lit * 0.55,
      });
      if (allOn > 0)
        for (let b = 0; b < 4; b++)
          l.beams.push({
            x: W * (0.05 + 0.3 * b),
            y: -60,
            tx: W * (0.14 + 0.24 * b) + Math.sin(t / 1100 + b) * 12,
            ty: fy + 26,
            w0: 10,
            w1: 74,
            c: ["#22E4FF", "#DCEBFF", "#DCEBFF", "#22E4FF"][b]!,
            i: 0.4 * allOn,
          });
      if (t >= all) {
        fx.ring(W / 2, fy + 12, 30 + out(seg(t, all, all + 620)) * W * 0.8, {
          i: hit(t, all, 620),
          squash: 0.14,
        });
        fx.flash(0.4 * hit(t, all, 140));
      }
    }
    return l;
  },
};

/* ------------------------------------------------------------------ B */
const nodes = (e: Env) => {
  const top = e.H * (e.n === 2 ? 0.245 : 0.225),
    bot = e.H * (e.n === 2 ? 0.8 : 0.92),
    rows = e.n === 2 ? 2 : Math.ceil(e.n / 2),
    w = e.n === 2 ? 300 : (e.W - 64) / 2,
    h = e.n === 2 ? 132 : e.n <= 8 ? 60 : 40;
  return {
    w,
    h,
    bot,
    at: (i: number) =>
      e.n === 2
        ? { x: e.W / 2, y: i ? bot - 74 : top + 66, side: i ? 1 : -1 }
        : {
            x: i % 2 ? e.W - 14 - w / 2 : 14 + w / 2,
            y: top + (Math.floor(i / 2) + 0.5) * ((bot - top) / rows),
            side: i % 2 ? 1 : -1,
          },
  };
};
const B: Scene = {
  id: "prepare-B",
  name: "Live circuit",
  ms: 6000,
  n: [2, 8, 16],
  keys: [500, 1100, 1900, 2720, 4000, 5500],
  holds: [
    [0, 200],
    [700, 1900],
    [2600, 3400],
    [5450, 5950],
  ],
  short: [
    [0, 1500],
    [500, 2350],
    [700, 2700],
    [1500, 3500],
    [1900, 5200],
    [2500, 6000],
  ],
  shortName: "Play again",
  render: (e) => {
    const N = nodes(e);
    return (
      <>
        {seats(e).map((i) => (
          <P key={i} k={`c${i}`} w={N.w} h={N.h}>
            {e.n === 2 ? (
              <div style={{ width: N.w, display: "flex", justifyContent: "center" }}>
                <MiniPlayerCard player={cardPlayer(i) as never} height={132} />
              </div>
            ) : (
              <div
                style={{
                  width: N.w,
                  display: "flex",
                  justifyContent: e.n > 8 ? (i % 2 ? "flex-start" : "flex-end") : "stretch",
                }}
              >
                <PlayerBand player={cardPlayer(i) as never} compact={e.n > 8} />
              </div>
            )}
          </P>
        ))}
        <T k="room" size={13} weight={600} stretch={100} c="#B5C6DD">
          Room K7MQ
        </T>
        <T k="title" size={e.W < 380 ? 33 : 35} stretch={115}>
          Prepare to Duel
        </T>
        <T k="sub" size={16} weight={700} stretch={105} c="#B5C6DD">
          {e.n === 2 ? "Six rounds. One winner." : `Six rounds. ${e.n} players. One winner.`}
        </T>
        <T k="vs" size={76}>
          {e.n === 2 ? "VS" : ""}
        </T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, n } = e,
      N = nodes(e),
      l = dark(H * 0.82),
      gone = inn(seg(t, 5600, 6000)),
      slam = 2650,
      cx = W / 2,
      mid = H * 0.52,
      y0 = H * (n === 2 ? 0.93 : 0.96);
    l.dim = mix(0.1, 0.8, seg(t, 0, 900)) * (1 - gone);
    l.floor = 0;
    l.wall = 0;
    const run = seg(t, 150, 2250),
      tip = mix(y0, H * 0.19, run),
      on = (i: number) => {
        const p = N.at(i);
        return 150 + 2100 * ((y0 - p.y) / (y0 - H * 0.205));
      };
    const live = 1 - gone,
      stop = Math.max(tip, n === 2 ? N.at(0).y + 66 : H * 0.205),
      parts: [number, number][] =
        n === 2
          ? [
              [y0 + 60, N.at(1).y + 66],
              [N.at(1).y - 66, t < slam ? N.at(0).y + 66 : N.at(1).y - 66],
            ]
          : [[y0 + 60, H * 0.205]];
    // The bus runs behind the cards: it is drawn only in the gaps between them.
    for (const [from, to] of parts)
      if (stop < from)
        fx.glowLine(
          [
            [cx, from],
            [cx, Math.max(stop, to)],
          ],
          { w: 2.2, i: (t < slam ? 0.85 : 0.55 + 0.2 * Math.sin(t / 90)) * live, c: "#22E4FF" },
        );
    if (run < 1 && run > 0 && (n > 2 || parts.some(([a, b]) => tip < a && tip > b)))
      fx.dot(cx, tip, 26, 1);
    for (const i of seats(e)) {
      const p = N.at(i),
        a = on(i),
        wire = seg(t, a, a + 220),
        lit = strike(t, a + 200) * (1 - seg(t, 5250 + i * 20, 5400 + i * 20)),
        c = pcol(i),
        edge = n === 2 ? cx : p.x - p.side * (n > 8 ? N.w / 2 : N.w / 2);
      put(`c${i}`, {
        x: p.x + p.side * (1 - out(seg(t, a + 60, a + 420))) * (n === 2 ? 0 : 30),
        y: p.y + (n === 2 ? p.side * 14 * (1 - out(seg(t, a, a + 400))) : 0),
        o: 0.16 * seg(t, 0, 400) + 0.84 * clamp(lit),
        br: 0.35 + 0.65 * lit + 0.6 * hit(t, a + 200, 420) + 0.5 * hit(t, slam, 300),
      });
      if (n > 2 && wire > 0)
        fx.glowLine(
          [
            [cx, p.y],
            [mix(cx, edge, wire), p.y],
          ],
          { w: 1.4, i: 0.75 * live, c },
        );
      if (wire >= 1 && t < a + 700)
        fx.sparks(n === 2 ? cx : edge, n === 2 ? p.y - p.side * 66 : p.y, t - a - 200, {
          n: 14,
          speed: 160,
          c,
          seed: i * 31,
          life: 420,
        });
      if (n <= 8)
        l.glows.push({
          x: p.x,
          y: p.y,
          rx: N.w * 0.62,
          ry: n === 2 ? 130 : 62,
          c,
          i: 0.42 * clamp(lit) * live,
        });
      if (n === 2 && t > slam && t < 5300)
        fx.arc(cx + p.side * 4, p.y - p.side * 68, cx, mid + p.side * 44, {
          t: t + i * 30,
          seed: i + 3,
          c,
          i: 0.35 + 0.65 * hit(t, slam, 500) + (Math.sin(t / 170 + i) > 0.7 ? 0.4 : 0),
          w: 1.3,
        });
    }
    const tk = seg(t, 2000, 2260);
    put("room", { x: cx, y: H * 0.055 + 6, o: seg(t, 100, 500) * live * 0.9 });
    put("title", {
      x: cx,
      y: H * 0.13,
      o: tk * (1 - seg(t, 5300, 5600)),
      s: mix(1.35, 1, out5(tk)),
    });
    put("sub", {
      x: cx,
      y: n === 2 ? H * 0.885 : H * 0.176,
      o: seg(t, slam + 250, slam + 550) * (1 - seg(t, 5200, 5450)),
    });
    const v = seg(t, slam - 110, slam);
    put("vs", {
      x: cx,
      y: mid,
      o: n === 2 ? v * (1 - seg(t, 5450, 5650)) : 0,
      s: mix(2.8, 1, inn(v)),
    });
    l.glows.push({
      x: cx,
      y: n === 2 ? mid : H * 0.13,
      rx: 190,
      ry: 130,
      c: "#22E4FF",
      i: (0.75 * hit(t, slam, 700) + 0.12 * v) * live,
    });
    if (t >= slam) {
      fx.flash(0.45 * hit(t, slam, 150));
      fx.sparks(cx, n === 2 ? mid : H * 0.19, t - slam, { n: 40, speed: 360 });
    }
    return l;
  },
};

/* ------------------------------------------------------------------ C */
const C: Scene = {
  id: "prepare-C",
  name: "The cut",
  ms: 6000,
  n: [2, 8, 16],
  keys: [380, 700, 1500, 2700, 4200, 5650],
  holds: [
    [0, 200],
    [450, 1500],
    [2650, 3600],
    [5450, 5950],
  ],
  short: [
    [0, 200],
    [650, 900],
    [900, 2650],
    [1600, 3500],
    [2000, 5400],
    [2500, 6000],
  ],
  shortName: "Play again",
  render: (e) => {
    const cols = e.n > 8 ? 2 : 1,
      rows = e.n / cols,
      sh = e.n === 2 ? e.H * 0.68 : (e.H * 0.8) / rows + 26;
    return (
      <>
        {seats(e).map((i) => (
          <P key={i} k={`w${i}`} w={e.W + 80} h={sh}>
            <ArtWall i={i} w={e.W + 80} h={sh} />
          </P>
        ))}
        {seats(e).map((i) => (
          <P
            key={`d${i}`}
            k={`d${i}`}
            w={e.n === 2 ? 132 : e.n <= 8 ? 58 : 44}
            h={e.n === 2 ? 132 : e.n <= 8 ? 58 : 44}
          >
            <Disc i={i} size={e.n === 2 ? 132 : e.n <= 8 ? 58 : 44} />
          </P>
        ))}
        {seats(e).map((i) => (
          <P
            key={`n${i}`}
            k={`n${i}`}
            w={240}
            h={70}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: e.n === 2 ? "center" : "flex-start",
              filter: "drop-shadow(0 2px 6px #000)",
            }}
          >
            <span
              style={{
                filter: "drop-shadow(0 1px 3px #000) drop-shadow(0 0 10px rgba(4,6,12,.9))",
              }}
            >
              <NameIn i={i} size={e.n === 2 ? 52 : e.n <= 8 ? 30 : 20} />
            </span>
          </P>
        ))}
        {seats(e).map((i) => (
          <P
            key={`e${i}`}
            k={`e${i}`}
            w={e.W + 120}
            h={e.n === 2 ? 5 : 2.5}
            style={{ background: pcol(i) }}
          />
        ))}
        <P k="plate" w={e.W + 60} h={96} style={{ background: "#04060C" }} />
        <T k="vs" size={88}>
          VS
        </T>
        <T k="title" size={e.W < 380 ? 33 : 35} stretch={115}>
          Prepare to Duel
        </T>
        <T k="sub" size={16} weight={700} stretch={105} c="#B5C6DD">
          {e.n === 2 ? "Six rounds. One winner." : `Six rounds. ${e.n} players. One winner.`}
        </T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H, n } = e,
      l = dark(H * 0.66),
      two = n === 2,
      slam = two ? 2650 : 2300;
    l.dim = 0.5 * (1 - seg(t, 5500, 6000));
    const cols = n > 8 ? 2 : 1,
      rows = n / cols,
      ang = two ? -9 : -7,
      tan = Math.tan((ang * Math.PI) / 180),
      open = io(seg(t, 5350, 5900)),
      jolt = hit(t, slam, 260);
    for (const i of seats(e)) {
      const col = i % cols,
        row = Math.floor(i / cols),
        a = two ? 120 + i * 260 : 120 + i * (n > 8 ? 60 : 130),
        k = out5(seg(t, a, a + 420)),
        dir = (two ? i : cols === 2 ? col : row % 2) ? 1 : -1,
        land = a + 200,
        br =
          (0.62 +
            0.5 * hit(t, land, 420) +
            0.5 * jolt +
            0.12 * Math.sin(t / 700 + i) * seg(t, 3000, 3600)) *
          (two ? 1.25 : 1.15);
      if (two) {
        const sh = H * 0.68,
          y = i ? H - sh / 2 : sh / 2,
          x = W / 2 + dir * (1 - k) * (W + 120) + dir * open * (W + 120),
          sep = 3 + jolt * 9,
          m = (yy: number) => ((yy - (y - sh / 2)) / sh) * 100,
          L = -40,
          Rr = W + 40,
          seam = (xx: number) => H / 2 + (xx - W / 2) * tan + (i ? sep : -sep);
        const clip = i
          ? `polygon(0 ${m(seam(L))}%,100% ${m(seam(Rr))}%,100% 100%,0 100%)`
          : `polygon(0 0,100% 0,100% ${m(seam(Rr))}%,0 ${m(seam(L))}%)`;
        put(`w${i}`, { x, y, o: k > 0 ? 1 : 0, clip, br });
        const cy = i ? H * 0.735 : H * 0.285,
          px = W * (i ? 0.62 : 0.38);
        put(`d${i}`, {
          x: px + dir * (1 - out(seg(t, a + 90, a + 600))) * W + dir * open * (W + 60),
          y: cy - 34,
          o: k > 0 ? 1 : 0,
        });
        put(`n${i}`, {
          x: px + dir * (1 - out(seg(t, a + 150, a + 700))) * W + dir * open * (W + 60),
          y: cy + 66,
          o: k > 0 ? 1 : 0,
        });
        put(`e${i}`, {
          x: x,
          y: H / 2 + (x - W / 2) * tan + (i ? sep : -sep),
          r: ang,
          o: k > 0 ? 0.9 : 0,
        });
      } else {
        const top = H * 0.17,
          rh = (H * 0.72) / rows,
          sh = (H * 0.8) / rows + 26,
          cw = W / cols,
          y = top + (row + 0.5) * rh,
          x0 = cols === 2 ? cw * (col + 0.5) : W / 2,
          off = dir * ((1 - k) * (W + 60) + open * (W + 60) * (1 + 0.1 * row)),
          half = rh / 2 - 1.5;
        const m = (yy: number) => 50 + (yy / sh) * 100,
          L0 =
            ((x0 - cw / 2 - (cols === 2 && col ? -1 : 40) - W / 2 + (W + 80) / 2) / (W + 80)) * 100,
          R0 =
            ((x0 + cw / 2 + (cols === 2 && !col ? -1 : 40) - W / 2 + (W + 80) / 2) / (W + 80)) *
            100,
          dy = (u: number) => ((u / 100) * (W + 80) - 40 - x0) * tan;
        put(`w${i}`, {
          x: W / 2 + off,
          y,
          o: k > 0 ? 1 : 0,
          br,
          clip: `polygon(${L0}% ${m(-half + dy(L0))}%,${R0}% ${m(-half + dy(R0))}%,${R0}% ${m(half + dy(R0))}%,${L0}% ${m(half + dy(L0))}%)`,
        });
        const dx = cols === 2 ? x0 - cw / 2 + 34 : col === 0 && row % 2 ? W - 210 : 52,
          disc = n <= 8 ? 58 : 44;
        put(`d${i}`, { x: dx + off * 1.15, y: y + (dx - x0) * tan, o: k > 0 ? 1 : 0 });
        put(`n${i}`, {
          x: dx + disc / 2 + 8 + 120 + off * 1.3,
          y: y + (dx + 60 - x0) * tan,
          o: k > 0 ? 1 : 0,
        });
        put(`e${i}`, { x: W / 2, y: 0, o: 0 });
      }
      l.glows.push({
        x: W / 2,
        y: H / 2,
        rx: W,
        ry: 60,
        c: pcol(i),
        i: two ? 0.3 * hit(t, land, 500) : 0,
      });
    }
    const v = seg(t, slam - 110, slam),
      tk = seg(t, 2000, 2220),
      title = { o: tk * (1 - seg(t, 5300, 5450)), s: mix(1.4, 1, out5(tk)) };
    if (two) {
      put("plate", { x: W / 2, y: H / 2, r: ang, o: 0 });
      put("vs", {
        x: W / 2,
        y: H / 2,
        r: 0,
        o: v * (1 - seg(t, 5350, 5500)),
        s: mix(3.4, 1, inn(v)) * (1 + 0.12 * hit(t, slam, 280)),
      });
      put("title", { x: W / 2, y: H * 0.075, ...title });
      put("sub", {
        x: W / 2,
        y: H * 0.935,
        o: seg(t, slam + 250, slam + 550) * (1 - seg(t, 5300, 5450)),
      });
    } else {
      put("plate", { x: W / 2, y: H * 0.08, o: 0 });
      put("vs", { o: 0 });
      put("title", { x: W / 2, y: H * 0.085, ...title });
      put("sub", {
        x: W / 2,
        y: H * 0.945,
        o: seg(t, slam + 250, slam + 550) * (1 - seg(t, 5300, 5450)),
      });
    }
    if (two && t >= 580 && t < 1100)
      fx.sparks(W / 2, H / 2, t - 590, { n: 30, speed: 420, up: 0, c: "#F4FCFF" });
    if (t >= slam) {
      fx.flash((two ? 0.6 : 0.35) * hit(t, slam, 140));
      if (two) {
        fx.sparks(W / 2, H / 2, t - slam, { n: 44, speed: 460 });
        const s = seg(t, slam, slam + 260);
        if (t < slam + 520)
          for (const d of [-1, 1])
            fx.arc(W / 2, H / 2, W / 2 + d * (W / 2 + 20), H / 2 + (d * W * tan) / 2, {
              t,
              k: s,
              i: 1 - seg(t, slam + 200, slam + 520),
              seed: d + 5,
              w: 2,
            });
      }
    }
    return l;
  },
};
void back;
void ({} as Glow);
export const PREPARE = [A, B, C];
