/** Rated: match found (A Found you, B Lock on) and a rank change (A The forge, B The climb, and the two small ones). */
import {
  type Env,
  type Scene,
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
import { ArtWall, Disc, MiniPlayerCard, NameIn, P, T, pcol } from "./parts";
import { cardPlayer } from "./players";
import { Img } from "./s-rounds";
const em = (t: string) => `/identity/emblems/${t}.webp`;
const Mini = ({ i, tier }: { i: number; tier?: string }) => (
  <div style={{ width: 300, display: "flex", justifyContent: "center" }}>
    <MiniPlayerCard player={cardPlayer(i, tier) as never} height={120} />
  </div>
);
const search = (e: Env) => (
  <>
    <T k="find" size={25} stretch={114}>
      Finding an opponent
    </T>
    <T k="hit" size={30} stretch={115}>
      Opponent found
    </T>
    <T k="gap" size={16} weight={600} stretch={100} c="#B5C6DD">
      Volt II 1,278 v Volt II 1,291
    </T>
  </>
);
const foundA: Scene = {
  id: "found-A",
  name: "Found you",
  ms: 1500,
  keys: [120, 420, 600, 820, 1150, 1440],
  holds: [
    [0, 200],
    [620, 1150],
    [1420, 1495],
  ],
  short: [
    [0, 420],
    [800, 1500],
  ],
  shortName: "Best of 3, or a rematch",
  render: (e) => (
    <>
      <P k="c0" w={300} h={120}>
        <Mini i={0} />
      </P>
      <P k="c1" w={300} h={120}>
        <Mini i={1} />
      </P>
      {search(e)}
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.8),
      y0 = H * 0.3,
      at = 600,
      k = io(seg(t, at, at + 320)),
      gone = seg(t, 1240, 1480),
      cy = H * 0.42;
    l.dim = mix(0.35, 0.75, k) * (1 - gone);
    // The search's rings go out; one comes back in the other player's colour and lands on them.
    for (let j = 0; j < 3; j++) {
      const p = (t / 1500 + j / 3) % 1;
      fx.ring(W / 2, y0, 60 + p * 260, { i: 0.35 * (1 - p) * (1 - seg(t, 260, 420)), w: 1 });
    }
    const back = inn(seg(t, 260, at));
    fx.ring(W / 2, mix(y0, cy, seg(t, 260, at)), mix(420, 70, back), {
      i: seg(t, 260, 360) * (1 - seg(t, at, at + 80)),
      c: pcol(1),
      w: 2.4,
    });
    put("c0", {
      x: W / 2,
      y: mix(y0, H * 0.3, k) + 6 * hit(t, at, 220),
      br: 1 + 0.3 * hit(t, at, 260),
      o: 1 - gone,
    });
    put("c1", {
      x: W / 2,
      y: H * 0.56,
      z: mix(200, 0, out5(seg(t, at - 20, at + 260))),
      rx: mix(-70, 0, out5(seg(t, at - 20, at + 300))),
      o: seg(t, at - 20, at + 60) * (1 - gone),
      br: 1 + 0.9 * hit(t, at, 380),
    });
    put("find", { x: W / 2, y: H * 0.42, o: 1 - seg(t, 380, 480) });
    put("hit", {
      x: W / 2,
      y: H * 0.43,
      o: seg(t, at + 60, at + 180) * (1 - gone),
      s: mix(1.35, 1, out5(seg(t, at + 60, at + 340))),
    });
    put("gap", { x: W / 2, y: H * 0.69, o: seg(t, at + 260, at + 420) * (1 - gone) });
    l.glows.push(
      { x: W / 2, y: y0, rx: 230, ry: 100, c: pcol(0), i: 0.36 * (1 - gone) },
      {
        x: W / 2,
        y: H * 0.56,
        rx: 230,
        ry: 110,
        c: pcol(1),
        i: (0.45 * seg(t, at, at + 160) + 0.5 * hit(t, at, 500)) * (1 - gone),
      },
    );
    fx.flash(0.3 * hit(t, at, 140));
    fx.sparks(W / 2, H * 0.56, t - at, { n: 36, speed: 380, c: pcol(1) });
    if (t > at + 40 && t < at + 420)
      for (const x of [W * 0.1, W * 0.9])
        fx.arc(x, y0 + 40, x, H * 0.56 - 40, { t, i: 1 - seg(t, at + 200, at + 420), w: 1.6 });
    return l;
  },
};
const foundB: Scene = {
  id: "found-B",
  name: "Lock on",
  ms: 1500,
  keys: [120, 420, 560, 760, 1100, 1440],
  holds: [
    [0, 200],
    [600, 1100],
    [1420, 1495],
  ],
  short: [
    [0, 400],
    [800, 1500],
  ],
  shortName: "Best of 3, or a rematch",
  render: (e) => (
    <>
      {[0, 1].map((i) => (
        <P key={i} k={`w${i}`} w={e.W + 80} h={e.H * 0.68}>
          <ArtWall i={i} w={e.W + 80} h={e.H * 0.68} />
        </P>
      ))}
      {[0, 1].map((i) => (
        <P key={i} k={`e${i}`} w={e.W + 120} h={5} style={{ background: pcol(i) }} />
      ))}
      {[0, 1].map((i) => (
        <P key={i} k={`d${i}`} w={132} h={132}>
          <Disc i={i} size={132} />
        </P>
      ))}
      {[0, 1].map((i) => (
        <P key={i} k={`n${i}`} w={300} h={60} style={{ textAlign: "center" }}>
          <span style={{ filter: "drop-shadow(0 1px 4px #000)" }}>
            <NameIn i={i} size={44} />
          </span>
        </P>
      ))}
      <P k="c0" w={300} h={120}>
        <Mini i={0} />
      </P>
      {search(e)}
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.8),
      at = 560,
      ang = -9,
      tan = Math.tan((ang * Math.PI) / 180),
      sh = H * 0.68,
      mine = out5(seg(t, 260, 480)),
      theirs = out5(seg(t, 400, at + 60)),
      gone = seg(t, 1300, 1480),
      jolt = hit(t, at, 240);
    l.dim = 0.35;
    for (let j = 0; j < 3; j++) {
      const p = (t / 1500 + j / 3) % 1;
      fx.ring(W / 2, H * 0.3, 60 + p * 260, { i: 0.35 * (1 - p) * (1 - seg(t, 200, 320)), w: 1 });
    }
    put("c0", { x: W / 2, y: H * 0.3, o: 1 - seg(t, 280, 400) });
    for (const i of [0, 1]) {
      const k = i ? theirs : mine,
        d = i ? 1 : -1,
        y = i ? H - sh / 2 : sh / 2,
        x = W / 2 + d * (1 - k) * (W + 120),
        m = (yy: number) => ((yy - (y - sh / 2)) / sh) * 100,
        sp = (3 + jolt * 10) * d,
        seam = (xx: number) => H / 2 + (xx - W / 2) * tan + sp;
      put(`w${i}`, {
        x,
        y,
        o: k > 0 ? 1 : 0,
        br: (0.75 + 0.7 * jolt) * (1 - gone),
        clip: i
          ? `polygon(0 ${m(seam(-40))}%,100% ${m(seam(W + 40))}%,100% 100%,0 100%)`
          : `polygon(0 0,100% 0,100% ${m(seam(W + 40))}%,0 ${m(seam(-40))}%)`,
      });
      put(`e${i}`, { x, y: H / 2 + (x - W / 2) * tan + sp, r: ang, o: k > 0 ? 1 - gone : 0 });
      const px = W * (i ? 0.62 : 0.38),
        cy = H * (i ? 0.735 : 0.285);
      put(`d${i}`, { x: px + d * (1 - k) * W * 1.2, y: cy - 34, o: k > 0 ? 1 - gone : 0 });
      put(`n${i}`, { x: px + d * (1 - k) * W * 1.4, y: cy + 66, o: k > 0 ? 1 - gone : 0 });
    }
    put("find", { x: W / 2, y: H * 0.42, o: 1 - seg(t, 260, 360) });
    put("hit", {
      x: W / 2,
      y: H * 0.075,
      o: seg(t, at + 80, at + 180) * (1 - gone),
      s: mix(1.35, 1, out5(seg(t, at + 80, at + 340))),
    });
    put("gap", { x: W / 2, y: H * 0.94, o: seg(t, at + 260, at + 400) * (1 - gone) });
    fx.flash(0.5 * hit(t, at, 150));
    fx.sparks(W / 2, H / 2, t - at, { n: 40, speed: 460, up: 0 });
    return l;
  },
};

/* ------------------------------------------------------------------ a rank change */
const TC: Record<string, string> = {
  spark: "#E08A5A",
  charge: "#9CB0D6",
  volt: "#E2C07A",
  surge: "#5FE6F5",
  storm: "#C9D3E6",
};
const forge: Scene = {
  id: "rank-A",
  name: "The forge",
  ms: 3600,
  keys: [300, 900, 1280, 1400, 2100, 3400],
  holds: [
    [0, 350],
    [1330, 3500],
  ],
  short: [
    [0, 900],
    [450, 1330],
    [900, 1900],
    [1600, 3600],
  ],
  shortName: "A tier won again this season",
  render: (e) => {
    const s = e.H < 700 ? 180 : 220;
    return (
      <>
        <P k="old" w={s} h={s}>
          <Img src={em("volt")} w={s} h={s} />
        </P>
        <P k="new" w={s} h={s}>
          <Img src={em("surge")} w={s} h={s} />
        </P>
        <P
          k="ref"
          w={s}
          h={s}
          style={{
            WebkitMaskImage: "linear-gradient(180deg,transparent 60%,#000)",
            filter: "blur(1.5px)",
          }}
        >
          <Img src={em("surge")} w={s} h={s} />
        </P>
        <P k="m0" w={300} h={120}>
          <Mini i={0} tier="volt" />
        </P>
        <P k="m1" w={300} h={120}>
          <Mini i={0} tier="surge" />
        </P>
        <T k="kick" size={17} weight={700} stretch={104} c="#B5C6DD">
          Promoted
        </T>
        <T k="tier" size={58}>
          Surge
        </T>
        <T k="sub" size={16} weight={700} stretch={104} c="#B5C6DD">
          Surge III, Joulz Rating 1,512
        </T>
      </>
    );
  },
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      s = H < 700 ? 180 : 220,
      fy = H * 0.5,
      l = dark(fy),
      at = 1330,
      heat = seg(t, 420, at),
      y = fy - s * 0.42,
      c = TC.surge!,
      after = seg(t, at, at + 60),
      rise = out(seg(t, at, at + 700));
    l.dim = mix(0.14, 0.3, seg(t, 0, 400)) + 0.45 * rise;
    l.floor = 1;
    l.wall = 1;
    const j = heat * heat * 5 * (1 - after);
    put("old", {
      x: W / 2 + (rand(Math.floor(t / 33)) - 0.5) * j,
      y: y + (rand(Math.floor(t / 33) + 5) - 0.5) * j,
      s: 1 + 0.06 * heat,
      br: 0.9 + 0.7 * heat * heat,
      o: seg(t, 0, 300) * (1 - after),
    });
    // Light opens along the old emblem's cracks before it goes.
    if (t > 420 && t < at)
      for (let q = 0; q < 7; q++) {
        const g = seg(t, 420 + q * 110, 700 + q * 110);
        if (g <= 0) continue;
        const a = (q / 7) * 6.283 + 0.5,
          pts: [number, number][] = [];
        for (let u = 0; u <= 5; u++) {
          const d = (u / 5) * g * s * 0.27,
            w = (rand(q * 9 + u) - 0.5) * 0.7;
          pts.push([W / 2 + Math.cos(a + w) * d, y + Math.sin(a + w) * d]);
        }
        fx.glowLine(pts, { i: 0.95, w: 1.4, c });
      }
    const pop = seg(t, at, at + 340);
    put("new", {
      x: W / 2,
      y,
      s: t < at ? 1 : 1 + 0.5 * (1 - out5(pop)),
      o: after,
      br: 1 + 1.4 * hit(t, at, 420),
    });
    put("ref", { x: W / 2, y: fy * 2 - y - s * 0.16, sy: -1, o: 0.22 * after });
    fx.flash(0.75 * hit(t, at, 220));
    fx.sparks(W / 2, y, t - at, { n: 70, speed: 520, c, life: 900 });
    fx.sparks(W / 2, y, t - at, { n: 26, speed: 300, c: TC.volt!, life: 700, seed: 40 });
    fx.ring(W / 2, y, 60 + 380 * out(seg(t, at, at + 620)), { i: hit(t, at, 620), c, w: 2.6 });
    for (let b = 0; b < 5; b++) {
      const d = b - 2;
      l.beams.push({
        x: W / 2 + d * W * 0.24,
        y: -70,
        tx: W / 2 + d * W * 0.1 + Math.sin(t / 900 + b) * 8,
        ty: fy + 16,
        w0: 12,
        w1: 60,
        c: b % 2 ? "#E6F1FF" : c,
        i: 0.42 * out(seg(t, at + 40 + Math.abs(d) * 90, at + 260 + Math.abs(d) * 90)),
      });
    }
    l.glows.push(
      {
        x: W / 2,
        y,
        rx: 210,
        ry: 190,
        c: t < at ? "#E2C07A" : c,
        i: t < at ? 0.18 * seg(t, 0, 300) + 0.35 * heat : 0.42 + 0.5 * hit(t, at, 700),
      },
      {
        x: W / 2,
        y: fy + 16,
        rx: 180,
        ry: 30,
        c: t < at ? TC.volt! : c,
        i: 0.3 * seg(t, 100, 400) + 0.5 * after,
      },
    );
    l.line = {
      x: W / 2,
      hw: (W / 2 + 10) * (t < at ? 0.5 : out(seg(t, at, at + 500)) * 0.5 + 0.5) * seg(t, 60, 400),
      i: 0.6 + 0.6 * hit(t, at, 500),
      c: t < at ? TC.volt! : c,
    };
    put("kick", { x: W / 2, y: H * 0.13, o: seg(t, at + 200, at + 380) });
    const k = out5(seg(t, at + 120, at + 420));
    put("tier", {
      x: W / 2,
      y: fy + (H < 700 ? 62 : 84),
      s: mix(1.4, 1, k),
      o: seg(t, at + 120, at + 200),
    });
    put("sub", { x: W / 2, y: fy + (H < 700 ? 102 : 128), o: seg(t, at + 420, at + 600) });
    const my = H * 0.8;
    put("m0", { x: W / 2, y: my, o: seg(t, 100, 400) * (1 - after), br: 0.7 });
    put("m1", { x: W / 2, y: my, o: after, br: 1 + 0.6 * hit(t, at + 150, 500) });
    l.glows.push({ x: W / 2, y: my, rx: 210, ry: 70, c, i: 0.3 * rise });
    return l;
  },
};
const RUNG = ["spark", "charge", "volt", "surge", "storm"];
const climb: Scene = {
  id: "rank-B",
  name: "The climb",
  ms: 3000,
  keys: [300, 760, 1150, 1500, 1800, 2800],
  holds: [
    [0, 350],
    [1450, 2900],
  ],
  short: [
    [0, 700],
    [600, 1450],
    [1000, 1900],
    [1500, 3000],
  ],
  shortName: "A tier won again this season",
  render: (e) => (
    <>
      {RUNG.map((r, i) => (
        <P key={r} k={`r${i}`} w={190} h={190}>
          <Img src={em(r)} w={190} h={190} />
        </P>
      ))}
      {RUNG.map((r, i) => (
        <T key={r} k={`l${i}`} size={15} weight={700} stretch={104} c="#8F9BBF">
          {["Spark", "Charge", "Volt", "Surge", "Storm"][i]}
        </T>
      ))}
      <P k="disc" w={52} h={52}>
        <Disc i={0} size={52} />
      </P>
      <T k="kick" size={17} weight={700} stretch={104} c="#B5C6DD">
        Promoted
      </T>
      <T k="tier" size={58}>
        Surge
      </T>
      <T k="sub" size={16} weight={700} stretch={104} c="#B5C6DD">
        Surge III, Joulz Rating 1,512
      </T>
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.9),
      go = io(seg(t, 450, 1400)),
      cam = 2 + go,
      at = 1420,
      dy = H * 0.3,
      cy = H * 0.4,
      c = TC.surge!,
      x = W * 0.5;
    l.dim = mix(0.15, 0.7, seg(t, 0, 350));
    const rail = W * 0.12;
    fx.c.globalAlpha = 0.5;
    fx.c.strokeStyle = "#3A4A78";
    fx.c.lineWidth = 3;
    fx.c.beginPath();
    fx.c.moveTo(rail, 0);
    fx.c.lineTo(rail, H);
    fx.c.stroke();
    fx.glowLine(
      [
        [rail, H],
        [rail, cy],
      ],
      { i: 0.8, w: 2, c: go < 1 ? TC.volt! : c },
    );
    RUNG.forEach((r, i) => {
      const y = cy - (i - cam) * dy,
        near = clamp(1 - Math.abs(i - cam)),
        me = i === 3;
      put(`r${i}`, {
        x,
        y,
        s: 0.42 + 0.72 * near + (me ? 0.12 * hit(t, at, 400) : 0),
        o:
          seg(t, 0, 300) *
          (me && t > at ? 1 : 0.25 + 0.75 * near) *
          (me ? 1 : 1 - seg(t, at - 60, at + 120)),
        br: me ? mix(0.35, 1, seg(t, at - 60, at)) + 1.2 * hit(t, at, 420) : 0.55 + 0.45 * near,
      });
      put(`l${i}`, {
        x,
        y: y + 66,
        o: seg(t, 0, 300) * (1 - near) * 0.8 * (t > at - 200 ? 1 - seg(t, at - 200, at) : 1),
      });
      fx.dot(rail, y, i <= cam + 0.02 ? 16 : 0, 0.8, TC[r]!);
    });
    put("disc", { x: rail + 4, y: cy, o: seg(t, 100, 350), s: 1 + 0.25 * hit(t, at, 300) });
    fx.flash(0.5 * hit(t, at, 180));
    fx.sparks(x, cy, t - at, { n: 60, speed: 480, c, life: 800 });
    fx.ring(x, cy, 70 + 320 * out(seg(t, at, at + 560)), { i: hit(t, at, 560), c, w: 2.4 });
    l.glows.push({
      x,
      y: cy,
      rx: 220,
      ry: 200,
      c: t < at ? TC.volt! : c,
      i: t < at ? 0.25 * (1 - go) : 0.45 + 0.5 * hit(t, at, 600),
    });
    const k = out5(seg(t, at + 120, at + 420));
    put("kick", { x: W / 2, y: H * 0.13, o: seg(t, at + 200, at + 380) });
    put("tier", { x: W / 2, y: H * 0.61, s: mix(1.4, 1, k), o: seg(t, at + 120, at + 200) });
    put("sub", { x: W / 2, y: H * 0.61 + 46, o: seg(t, at + 420, at + 600) });
    return l;
  },
};
const small = (id: string, name: string, up: boolean): Scene => ({
  id,
  name,
  ms: up ? 1300 : 900,
  keys: up ? [200, 480, 620, 1200] : [200, 500, 850],
  holds: up
    ? [
        [0, 300],
        [520, 1290],
      ]
    : [
        [0, 200],
        [350, 890],
      ],
  render: (e) => (
    <>
      <P k="em" w={150} h={150}>
        <Img src={em("volt")} w={150} h={150} />
      </P>
      {[0, 1, 2].map((i) => (
        <P key={i} k={`p${i}`} w={46} h={9} style={{ background: "#26376B" }}>
          <i
            data-k={`q${i}`}
            style={{
              position: "absolute",
              inset: 0,
              background: "#EEF2FF",
              transformOrigin: "0 50%",
            }}
          />
        </P>
      ))}
      <T k="ti" size={30} stretch={114}>
        {up ? "Up to Volt I" : "You’re in Volt I"}
      </T>
      <T k="su" size={16} weight={600} stretch={100} c="#B5C6DD">
        {up ? "98 to Surge III" : "12 points from Surge again"}
      </T>
      {e.W ? null : null}
    </>
  ),
  tick: (e, { t, put, fx }) => {
    const { W, H } = e,
      l = dark(H * 0.7),
      y = H * 0.36,
      at = 500;
    l.dim = mix(0.3, 0.75, seg(t, 0, 300));
    const f = up ? io(seg(t, 300, at)) : 1;
    put("em", {
      x: W / 2,
      y,
      o: seg(t, 0, 200),
      br: up ? 1 + 0.9 * hit(t, at, 400) : 0.92,
      s: up ? 1 + 0.08 * hit(t, at, 300) : 1,
    });
    for (let i = 0; i < 3; i++) {
      put(`p${i}`, { x: W / 2 + (i - 1) * 54, y: y + 104, sk: -18, o: seg(t, 0, 200) });
      const v = i < 2 ? 1 : f;
      put(`q${i}`, { sx: up ? v : 1, o: v > 0 ? 1 : 0 });
    }
    l.glows.push({
      x: W / 2,
      y,
      rx: 170,
      ry: 150,
      c: TC.volt!,
      i: up ? 0.16 + 0.4 * hit(t, at, 600) : 0.12,
    });
    if (up) fx.sparks(W / 2 + 80, y + 104, t - at, { n: 22, speed: 240, c: "#FFFFFF" });
    const k = seg(t, up ? at + 60 : 180, up ? at + 200 : 380);
    put("ti", { x: W / 2, y: y + 160, o: k, s: up ? mix(1.2, 1, out5(k)) : 1 });
    put("su", { x: W / 2, y: y + 194, o: k });
    return l;
  },
});
void inn;
void strike;
export const RATED_SCENES = [
  foundA,
  foundB,
  forge,
  climb,
  small("rank-up", "Division up", true),
  small("rank-down", "Demotion", false),
];
