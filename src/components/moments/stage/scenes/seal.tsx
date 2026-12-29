/**
 * The last round's hidden scores: sealed (signed A, 24 Dec 2026; round 2, 25 Dec). A steel plate slams across each player's card in seat
 * order, every plate the same whatever the result, then the cards fade
 * out together and the hall goes down to one light where the trophy will stand and
 * the moment fades off the winner reveal's own first frame, already still behind it.
 */
import { useLayoutEffect, useRef } from "react";

import { type Env, type Scene, HUE, dark, hit, inn, io, mix, out5, seg } from "../engine";
import { P, Rank, Stood, T, type MomentSeat } from "../pieces";
import { cardLight, lineUp, onStage } from "./shared";

export interface SealData {
  seats: readonly MomentSeat[];
}
export const SEAL_FIRST_MS = 520;
export const sealGap = (n: number) => (n <= 2 ? 260 : n <= 8 ? 90 : 46);
export const sealLastMs = (n: number) => SEAL_FIRST_MS + (n - 1) * sealGap(n);

const spots = (e: Env, n: number) => {
  if (n > 2) return lineUp(e, n, e.H * 0.72);
  const w = Math.min(160, (e.W - 48) / 2), h = w * 1.5;
  return { w, h, rows: 1, at: (i: number) => ({ x: e.W / 2 + (n === 1 ? 0 : (i ? 1 : -1) * (w / 2 + 6)), y: e.H * 0.72 + 14 - h / 2, row: 0 }) };
};
/** `over`: the card's own piece. A name that took two lines there lifts its plate clear of the first. */
function Plate({ h, over }: { h: number; over: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let live = true;
    const read = () => {
      const card = ref.current?.closest(".mstage-pieces")?.querySelector(`[data-k="${over}"]`);
      if (live) ref.current?.toggleAttribute("data-lifted", !!card?.querySelector("[data-name-lines='2']"));
    };
    read();
    // The name is fitted again once its font is in.
    void document.fonts?.ready.then(() => requestAnimationFrame(read));
    return () => void (live = false);
  }, [over]);
  return (
    <div ref={ref} className="mstage-plate">
      <div className="mstage-plate-in">
        <svg width={h * 0.62} height={h * 0.62} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.8 2 5 13.4h5.4L8.6 22 19 9.9h-6z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}

function make(n: number): Scene<SealData> {
  const last = sealLastMs(n), two = n <= 2;
  return {
    id: "seal",
    ms: 3500,
    holds: [[0, 300], [two ? 1100 : 1530, 2000], [3300, 3495]],
    clear: [2],
    render: (e, d) => {
      const S = spots(e, n), pw = S.w * (two ? 0.86 : 0.94), ph = two ? 62 : 26;
      return (
        <>
          {d.seats.map((s, i) => (
            <P key={s.slot} k={`c${i}`} w={S.w} h={S.h}>
              {two ? <Stood seat={s} w={S.w} k={`s${i}`} /> : <Rank seat={s} w={S.w} h={S.h} reflect={S.at(i).row === S.rows - 1} />}
              {s.left ? <span className="mstage-left">Left</span> : null}
            </P>
          ))}
          {d.seats.map((s, i) => (
            <P key={s.slot} k={`p${i}`} w={pw} h={ph} lit={0} flare>
              <Plate h={ph} over={two ? "" : `c${i}`} />
            </P>
          ))}
          <T k="head" size={34} stretch={115}>
            Scores are in
          </T>
          <T k="sub" size={16} weight={600} stretch={100} tone="quiet">
            Sealed until the winner
          </T>
        </>
      );
    },
    tick: (e, d, { t, put, fx, fade }) => {
      const { W, H } = e, fy = H * 0.72, l = dark(fy), S = spots(e, n), gap = sealGap(n);
      const down = seg(t, 2300, 3000), gone = seg(t, 2950, 3400), narrow = io(down), hold = seg(t, 0, 350);
      fade(1 - gone);
      l.dim = mix(0.12, 0.6, seg(t, 0, 420)) * (1 - 0.6 * down);
      l.floor = 1;
      l.wall = 1;
      // The cards keep their light until the hall narrows, then go: they are never left standing in the dark.
      const stay = 1 - seg(t, 2300, 2900);
      d.seats.forEach((s, i) => {
        const p = S.at(i), a = SEAL_FIRST_MS + i * gap, drop = inn(seg(t, a - 170, a));
        put(`c${i}`, { x: p.x, y: p.y + 2.5 * hit(t, a, 160), o: hold * stay, br: cardLight(0.9 - 0.3 * seg(t, a, a + 120) + 0.4 * hit(t, a, 220), 1.35) });
        const py = two ? p.y + S.h * 0.3 : p.y + S.h / 2 - 36;
        put(`p${i}`, { x: p.x, y: py - (1 - drop) * 150, z: (1 - drop) * 160, o: seg(t, a - 170, a - 90) * stay, br: Math.max(1.05, 1 + 0.8 * hit(t, a, 260) - 0.6 * down) });
        l.glows.push({ x: p.x, y: p.y, rx: S.w, ry: S.h * 0.7, c: s.c, i: (two ? 0.36 : n <= 8 ? 0.2 : 0.07) * hold * (1 - down) });
        if (n <= 8) fx.sparks(p.x, py + 14, t - a, { n: 8, speed: 170, life: 300, seed: i * 13, c: HUE.white });
      });
      // The hall goes down to one narrow light where the trophy will stand.
      for (const side of [-1, 0, 1])
        l.beams.push({ x: W / 2 + side * W * 0.36, y: -70, tx: mix(W / 2 + side * W * 0.3, W / 2, narrow), ty: mix(fy + 16, H * 0.31, narrow), w0: 12, w1: mix(84, 46, narrow), c: HUE.lamp, i: (side ? 0.4 * (1 - down) : 0.45 + 0.1 * down) * seg(t, 100, 400) });
      l.line = { x: W / 2, hw: (W / 2 + 10) * (1 - narrow), i: 0.7, c: HUE.cyan };
      const k = out5(seg(t, last + 60, last + 320)), y = Math.max(H * (n > 8 ? 0.13 : 0.16), e.top + 34);
      put("head", { x: W / 2, y, s: mix(1.3, 1, k), o: seg(t, last + 60, last + 160) * (1 - seg(t, 2350, 2650)) });
      put("sub", { x: W / 2, y: y + 34, o: seg(t, last + 320, last + 500) * (1 - seg(t, 2350, 2650)) });
      onStage(l, { soft: 0.62, stage: 1 - gone });
      l.dim = mix(Math.min(1, l.dim * 1.65), 1, gone);
      return l;
    },
  };
}
const scenes = new Map<number, Scene<SealData>>();
/** The scene for a room of `n` (its plates' times), made once. */
export function sealScene(n: number): Scene<SealData> {
  let s = scenes.get(n);
  if (!s) scenes.set(n, (s = make(n)));
  return s;
}
