/**
 * Prepare to Duel: the walk-on (signed A, 24 Dec 2026, on the hall of round 2, 25 Dec). Every player steps out of the dark into their own light. Two
 * players walk on from each side with their full cards and VS lands between them; three or more take the light one at a
 * time (in pairs from nine), then stand together in the line-up. No card stands in the dark, and each fades out with its light.
 */
import { type Env, type Light, type Scene, type Tick, HUE, clamp, dark, hit, inn, io, mix, out, out5, seg, strike } from "../engine";
import { makePicture } from "../cardPictures";
import { MOST, P, Rank, Stood, T, inWords, sweepOf, type MomentSeat } from "../pieces";
import { Lamps, MARKS, cardLight, lampX, lampY, lineUp, onStage } from "./shared";

export interface PrepareData {
  /** The small line at the top: "Room K7M2", "Rated duel". */
  top: string;
  /** A rated match: a best of `rounds`, which can end early. */
  best?: boolean;
  rounds: number;
  seats: readonly MomentSeat[];
}
const FLOOR = 0.655;
const pairW = (e: Env) => Math.min(174, (e.W - 42) / 2);
const soloW = (e: Env, n: number) => (n <= 8 ? (e.H < 700 ? 184 : 216) : Math.min(166, (e.W - 46) / 2));

/** The pictures its cards need in a room of three or more, most needed first (cardPictures.ts). */
export function preparePictures(e: Env, seats: readonly MomentSeat[], short: boolean): (() => Promise<void>)[] {
  const n = seats.length;
  if (n < 3) return [];
  const R = lineUp(e, n, e.H * FLOOR), big = soloW(e, n);
  return [
    ...(short ? [] : seats.map((s) => () => makePicture(s, "full", big, big * 1.5, n <= 8 ? 432 : 332))),
    ...seats.map((s) => () => makePicture(s, "step", R.w, R.h)),
  ];
}

/** The slam's ring along the floor at its widest, and the flash: layers here, where the front canvas would be a full screen of drawing on the frame everyone lights. */
const ringR = (W: number) => 30 + W * 0.8;
function Slam({ e }: { e: Env }) {
  const r = ringR(e.W), ry = r * 0.14, w = 2 * r + 20, h = 2 * ry + 20;
  return (
    <>
      <P k="ring" w={w} h={h}>
        <svg width={w} height={h} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} fill="none" stroke={HUE.cyan} aria-hidden="true">
          <ellipse rx={r} ry={ry} strokeWidth={18} opacity={0.12} />
          <ellipse rx={r} ry={ry} strokeWidth={7} opacity={0.35} />
          <ellipse rx={r} ry={ry} strokeWidth={2} />
        </svg>
      </P>
      <P k="flash" w={Math.max(e.W, 1400)} h={e.H} style={{ background: HUE.flash }} />
    </>
  );
}

/** Three or more: how many come on together, how often, and when the line-up lights. */
export const walkOns = (n: number) => {
  const group = n <= 8 ? 1 : 2, each = n <= 8 ? 340 : 360, start = 480;
  return { group, each, start, all: start + Math.ceil(n / group) * each + 120 };
};
/** When "Prepare to Duel" lands: with VS nearly there for two, with the line-up for more. */
export const prepareSlamMs = (n: number) => (n === 2 ? 2650 : walkOns(n).all);

/**
 * The line-up's light once everyone is on. All sixteen brighten together, frame after frame: lit one by one that is some
 * fifty elements a frame, so from then on each row has one black and one bright layer, cut to its cards (Lit's pair).
 */
function RowLights({ R, n }: { R: ReturnType<typeof lineUp>; n: number }) {
  return (
    <>
      {Array.from({ length: R.rows }, (_, row) => {
        const cards = Array.from({ length: n }, (_, i) => R.at(i)).filter((c) => c.row === row), left = cards[0]!.x - R.w / 2, w = cards.at(-1)!.x + R.w / 2 - left;
        const cut = cards.map((c) => `M${(c.x - R.w / 2 - left + 6).toFixed(2)} 0h${(R.w - 12).toFixed(2)}a6 6 0 0 1 6 6v${R.h - 12}a6 6 0 0 1 -6 6h${(12 - R.w).toFixed(2)}a6 6 0 0 1 -6 -6v${12 - R.h}a6 6 0 0 1 6 -6z`).join("");
        return ["dk", "lt"].map((kind) => <P key={`${kind}${row}`} k={`${kind}${row}`} w={w} h={R.h} className={`mstage-row-${kind}`} style={{ clipPath: `path("${cut}")` }} />);
      })}
    </>
  );
}

function render(e: Env, d: PrepareData) {
  const n = d.seats.length, two = n === 2, R = lineUp(e, n, e.H * FLOOR), big = two ? pairW(e) : soloW(e, n);
  return (
    <>
      <Lamps W={e.W} count={d.rounds} />
      {two
        ? null
        : d.seats.map((s, i) => (
            <P key={`r${s.slot}`} k={`r${i}`} w={R.w} h={R.h}>
              <Rank seat={s} w={R.w} h={R.h} reflect={R.at(i).row === R.rows - 1} />
            </P>
          ))}
      {two ? null : <RowLights R={R} n={n} />}
      {d.seats.map((s, i) => (
        <P key={s.slot} k={`c${i}`} w={big} h={big * 1.5}>
          <Stood seat={s} w={big} k={`s${i}`} />
        </P>
      ))}
      <T k="room" size={13} weight={600} stretch={100} tone="quiet">
        {d.top}
      </T>
      <T k="title" size={e.W < 380 ? 33 : 35} stretch={115}>
        Prepare to Duel
      </T>
      <T k="sub" size={16} weight={700} stretch={105} tone="quiet">
        {d.best ? `Best of ${inWords(d.rounds).toLowerCase()}. One winner.` : `${inWords(d.rounds)} ${d.rounds === 1 ? "round" : "rounds"}. ${two ? "" : `${n} players. `}One winner.`}
      </T>
      {two ? (
        <T k="vs" size={92}>
          VS
        </T>
      ) : (
        <Slam e={e} />
      )}
    </>
  );
}

/** The round's marks over them, not lit yet, and the room's code at the foot. */
function around(put: Tick["put"], e: Env, rounds: number, marks: number, code: number) {
  for (let i = 0; i < rounds; i++) put(`lamp${i}`, { x: lampX(e.W, i, rounds), y: lampY(e, MARKS), sk: -18, o: 0.24 * marks });
  put("room", { x: e.W / 2, y: e.H * 0.955, o: code * 0.9 });
}

const GROUP_LAMPS = [HUE.cyan, HUE.lamp, HUE.lamp, HUE.cyan];

/** Three or more players. `short`: everyone already stands in the line-up, in the dark. */
function group(e: Env, d: PrepareData, { t, put }: Tick, short: boolean): Light {
  const { W, H } = e, n = d.seats.length, fy = H * FLOOR, l = dark(fy), R = lineUp(e, n, fy);
  const w = walkOns(n), all = short ? 500 : w.all;
  const off = short ? 1900 : 5150, black = short ? [2250, 2500] : [5650, 6000];
  const gone = inn(seg(t, black[0]!, black[1]!)), end = black[1]!;
  l.dim = mix(0.1, 0.62, short ? 1 : seg(t, 300, 1200)) * (1 - gone) + 0.06 * hit(t, all, 500);
  if (short) l.dim *= mix(0.45, 1, seg(t, all, all + 200));
  l.floor = 1;
  l.wall = short ? 1 : seg(t, 200, 900);
  const drainTo = end - 500;
  l.line = {
    x: W / 2,
    hw: Math.max(0, (W / 2 + 16) * (short ? 1 : out(seg(t, 60, 520))) * (t > all + 300 ? 1 - seg(t, all + 300, drainTo) : 1)),
    i: (0.55 + 0.6 * hit(t, all, 700)) * (1 - gone),
    c: HUE.cyan,
  };
  const here = short ? 1 : seg(t, 100, 500);
  around(put, e, d.rounds, here * (1 - seg(t, end - 700, end - 400)), here * (1 - seg(t, off, off + 300)));
  const tk = seg(t, all, all + 260);
  put("title", {
    x: W / 2,
    y: Math.max(H * (n <= 8 ? 0.16 : 0.125), e.top + 44),
    o: tk * (1 - seg(t, end - 700, end - 400)),
    s: mix(1.35, 1, out5(tk)),
    track: mix(0.1, -0.005, out(seg(t, all, all + 500))),
  });
  put("sub", { x: W / 2, y: fy + (H - fy) * 0.42, o: seg(t, all + 250, all + 550) * (1 - seg(t, off + 50, off + 300)) });
  const jolt = hit(t, all, 260), big = soloW(e, n), h = big * 1.5;
  let lit = 0;
  d.seats.forEach((seat, i) => {
    const spot = R.at(i), c = seat.c;
    const a = w.start + Math.floor(i / w.group) * w.each, g = i % w.group;
    const into = short ? 1 : out5(seg(t, a - 150, a + 60)), last = i >= n - w.group;
    const k = short ? 1 : io(last ? seg(t, w.all - 40, w.all + 220) : seg(t, a + w.each - 60, a + w.each + 200));
    const cx = w.group === 1 ? W / 2 : W / 2 + (g ? 1 : -1) * (big / 2 + 5), cy = fy + 26 - h / 2;
    const dir = w.group === 1 ? (i % 2 ? 1 : -1) : g ? 1 : -1;
    const seen = into * (1 - seg(k, 0.55, 0.95));
    put(`c${i}`, {
      x: mix(cx + dir * W * 0.5 * (1 - into), spot.x, k),
      y: mix(cy, spot.y, k),
      z: mix(40, 0, k) - 60 * (1 - into),
      ry: dir * -34 * (1 - into),
      s: mix(1, R.w / big, k),
      o: seen,
      br: cardLight(0.35 + 0.75 * into + 0.5 * hit(t, a + 30, 260), 1.45),
    });
    if (seen > 0) put(`s${i}`, sweepOf(big, seg(t, a + 20, a + 380)));
    const stand = seg(k, 0.5, 1), dimmed = t < all ? (short ? 0.12 : 0.42) : (short ? 0.12 : 0.42) + (short ? 0.98 : 0.68) * strike(t, all) + 0.4 * jolt;
    const rowOff = off + spot.row * 130, on = cardLight(dimmed, 1.4, 0.86), stay = 1 - seg(t, rowOff, rowOff + 180);
    // On its own while it waits; with its row from the moment the line-up lights (RowLights).
    put(`r${i}`, { x: spot.x, y: spot.y, o: stand * stay, br: t < all ? on : 1, under: on });
    if (i === n - 1 || R.at(i + 1).row !== spot.row) {
      const x = (R.at(i - (i % 4)).x + spot.x) / 2, lights = t >= all;
      put(`dk${spot.row}`, { x, y: spot.y, o: lights ? clamp(1 - on) * stay : 0 });
      put(`lt${spot.row}`, { x, y: spot.y, o: lights ? clamp((on - 1) / (MOST.card - 1)) * stay : 0 });
    }
    const up = into * (1 - k);
    lit = Math.max(lit, up);
    if (up > 0.02) {
      l.glows.push({ x: cx, y: cy, rx: big, ry: h * 0.7, c, i: 0.5 * up }, { x: cx, y: fy + 20, rx: big * 0.9, ry: 26, c, i: 0.75 * up });
    } else if (stand > 0 && n <= 8) l.glows.push({ x: spot.x, y: spot.y, rx: R.w * 0.95, ry: R.h * 0.8, c, i: 0.22 * stand * dimmed * (1 - gone) });
  });
  const allOn = strike(t, all) * (1 - seg(t, end - 700, end - 400));
  if (lit > 0) l.beams.push({ x: W / 2, y: -70, tx: W / 2, ty: fy + 20, w0: 14, w1: w.group === 1 ? 120 : 190, c: HUE.lamp, i: lit * 0.55 });
  if (allOn > 0)
    for (let b = 0; b < 4; b++)
      l.beams.push({ x: W * (0.05 + 0.3 * b), y: -60, tx: W * (0.14 + 0.24 * b) + Math.sin(t / 1100 + b) * 12, ty: fy + 26, w0: 10, w1: 74, c: GROUP_LAMPS[b]!, i: 0.4 * allOn });
  if (t >= all) {
    put("ring", { x: W / 2, y: fy + 12, s: (30 + out(seg(t, all, all + 620)) * W * 0.8) / ringR(W), o: hit(t, all, 620) });
    put("flash", { x: W / 2, y: H / 2, o: 0.4 * hit(t, all, 140) });
  }
  return onStage(l, { up: 1.62, soft: 0.55 });
}

/** Two players: they walk on from each side, then VS. */
function pair(e: Env, d: PrepareData, { t, put, fx }: Tick): Light {
  const { W, H } = e, fy = H * FLOOR, l = dark(fy), all = 2000, slam = 2650, offs = [5200, 5420], onAt = [600, 1250];
  const gone = inn(seg(t, 5650, 6000)), push = out(seg(t, slam, 5200)), jolt = hit(t, slam, 260);
  l.dim = mix(0.1, 0.62, seg(t, 300, 1200)) * (1 - gone) + 0.06 * hit(t, slam, 500);
  l.floor = 1;
  l.wall = seg(t, 200, 900);
  // The floor line runs out from the middle, then drains back: it is the time left.
  l.line = {
    x: W / 2,
    hw: Math.max(0, (W / 2 + 16) * out(seg(t, 60, 520)) * (t > slam + 300 ? 1 - seg(t, slam + 300, 5500) : 1)),
    i: (0.55 + 0.6 * hit(t, slam, 700)) * (1 - gone),
    c: d.seats[0]!.c,
    c2: d.seats[1]!.c,
  };
  around(put, e, d.rounds, seg(t, 100, 500) * (1 - seg(t, 5300, 5600)), seg(t, 100, 500) * (1 - seg(t, 5200, 5500)));
  const tk = seg(t, all, all + 260);
  put("title", { x: W / 2, y: Math.max(H * 0.155, e.top + 44), o: tk * (1 - seg(t, 5300, 5600)), s: mix(1.35, 1, out5(tk)), track: mix(0.1, -0.005, out(seg(t, all, all + 500))) });
  put("sub", { x: W / 2, y: fy + (H - fy) * 0.62, o: seg(t, slam + 250, slam + 550) * (1 - seg(t, 5200, 5450)) });
  const cw = pairW(e), h = cw * 1.5;
  d.seats.forEach((seat, i) => {
    const side = i ? 1 : -1, lamp = onAt[i]!, off = offs[i]!, c = seat.c;
    const walk = out(seg(t, i ? 620 : 120, i ? 1220 : 620)), on = strike(t, lamp) * (t > off ? 1 - seg(t, off, off + 70) : 1);
    const x = W / 2 + side * (mix(W * 0.62, cw / 2 + 5, walk) - push * 2 + jolt * 9);
    const float = Math.sin(t / 900 + i * 2) * 1.6 * seg(t, 3200, 3800);
    put(`c${i}`, { x, y: fy + 14 - h / 2 + float, z: mix(-260, push * 20, walk), ry: -side * mix(-46, 9, walk), o: walk > 0 ? 1 - seg(t, off, off + 200) : 0, br: t < lamp ? 0.62 : cardLight(0.05 + 0.98 * on + 0.55 * hit(t, lamp + 130, 380) + jolt * 0.35, 1.5) });
    put(`s${i}`, sweepOf(cw, seg(t, lamp + 160, lamp + 760)));
    const sway = Math.sin(t / 1300 + i * 3) * 10 * seg(t, 2700, 3600);
    l.beams.push(
      { x: W / 2 + side * W * 0.4, y: -60, tx: x - side * 8 + sway, ty: fy + 20, w0: 12, w1: 96, c: HUE.lamp, i: on * 0.62 },
      { x: W / 2 + side * W * 0.62, y: -40, tx: x + side * 40, ty: fy + 30, w0: 10, w1: 70, c, i: on * 0.5 },
    );
    l.glows.push(
      { x, y: fy + 20, rx: cw * 0.86, ry: 30, c, i: on * 0.8 },
      { x: x + side * 20, y: fy - h * 0.55, rx: cw * 0.95, ry: h * 0.8, c, i: on * 0.34 + 0.1 * walk * (1 - on) * (t < 4000 ? 1 : 0) },
    );
  });
  const v = seg(t, slam - 110, slam), vy = fy + (H < 700 ? 58 : 76);
  put("vs", { x: W / 2, y: vy, z: 60, o: v * (1 - seg(t, 5600, 5800)), s: mix(3.2, 1, inn(v)) * (1 + 0.1 * hit(t, slam, 300)) });
  l.glows.push({ x: W / 2, y: vy, rx: 150, ry: 120, c: HUE.ice, i: 0.7 * hit(t, slam, 700) + 0.12 * v });
  if (t >= slam) {
    fx.ring(W / 2, fy + 10, 40 + out(seg(t, slam, slam + 620)) * W * 0.8, { i: hit(t, slam, 620), squash: 0.16, w: 2 });
    fx.sparks(W / 2, vy, t - slam, { n: 40, speed: 380, c: HUE.spark });
    fx.flash(0.55 * hit(t, slam, 150));
    const live = t - slam;
    if (live < 460) for (const s of [1, 2]) fx.arc(W / 2, vy - 34, W / 2 + (s === 1 ? -1 : 1) * 26, fy - h * 1.02, { t, seed: s, i: 1 - live / 460, w: 1.5 });
  }
  return onStage(l, { up: 1.62, soft: 0.55 });
}

export const preparePair: Scene<PrepareData> = {
  id: "prepare",
  ms: 6000,
  holds: [[0, 480], [620, 1100], [1250, 1900], [2650, 3400], [5450, 5950]],
  short: [[0, 1180], [500, 1700], [700, 2650], [1500, 3500], [1900, 5200], [2500, 6000]],
  shortHolds: [[0, 1900], [700, 3400], [2088, 5950]],
  render,
  tick: pair,
};
/** The line-up's scenes, one a room size (its own times), made once. */
const groups = new Map<string, Scene<PrepareData>>();
export function prepareGroup(n: number, short: boolean): Scene<PrepareData> {
  const key = `${n}|${short}`;
  let scene = groups.get(key);
  if (!scene) {
    const { all } = walkOns(n);
    scene = {
      id: "prepare",
      ms: short ? 2500 : 6000,
      holds: short ? [[0, 300], [500, 1400], [2088, 2495]] : [[0, 300], [all, all + 900], [5450, 5950]],
      render,
      tick: (e, d, k) => group(e, d, k, short),
    };
    groups.set(key, scene);
  }
  return scene;
}
