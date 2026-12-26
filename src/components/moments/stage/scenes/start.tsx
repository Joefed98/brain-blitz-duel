/**
 * Room starting: the house lights go down (signed A, 24 Dec 2026, on the hall of round 2, 25 Dec). The lobby darkens from the bottom up; the players' own
 * cards are the last things lit, lift out of the list and sink into the floor line while the rounds are dealt. The lobby
 * itself stays on the page underneath; copies of its cards do the moving.
 */
import { useLayoutEffect, useRef } from "react";

import { type Env, type Scene, HUE, dark, hit, io, mix, out, seg } from "../engine";
import { P, T, inWords } from "../pieces";
import { onStage } from "./shared";

export interface StartRow {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The player's room colour (a hex). */
  c: string;
  /** Their card in the lobby, copied. */
  from: HTMLElement;
}
export interface StartData {
  rounds: number;
  rows: readonly StartRow[];
}
/** Where it waits when the deal is slow: on the words, the pips full. */
export const START_HOLD_MS = 1_300;
export const START_AGAIN_HOLD_MS = 517;

function Copy({ row }: { row: StartRow }) {
  const at = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const copy = row.from.cloneNode(true) as HTMLElement;
    copy.style.width = `${row.w}px`;
    copy.style.height = `${row.h}px`;
    at.current?.replaceChildren(copy);
  }, [row]);
  return <div ref={at} />;
}

export const startScene: Scene<StartData> = {
  id: "start",
  ms: 1600,
  holds: [[0, 0], [500, 1100], [1450, 1590]],
  short: [[0, 0], [300, 520], [600, 1600]],
  shortHolds: [[0, 0], [288, 1100], [558, 1590]],
  clear: [0],
  render: (_, d) => (
    <>
      {d.rows.map((r, i) => (
        <P key={i} k={`l${i}`} w={r.w} h={r.h} lit={10}>
          <Copy row={r} />
        </P>
      ))}
      <T k="deal" size={20} weight={800} stretch={112}>
        {`Dealing ${inWords(d.rounds).toLowerCase()} rounds`}
      </T>
      <P k="pip" w={150} h={6} className="mstage-pips">
        {Array.from({ length: d.rounds }, (_, i) => (
          <i key={i} data-k={`pip${i}`} />
        ))}
      </P>
    </>
  ),
  tick: (e: Env, d, { t, put, cover, held }) => {
    const { W, H } = e, fy = H * 0.655, l = dark(fy), N = d.rows.length;
    const down = io(seg(t, 40, 520)), gone = seg(t, 1350, 1600);
    // The live lobby still shows above the line, darker and darker, then not at all.
    const left = 1 - seg(t, 380, 620);
    cover({ y: H * (1 - down * 0.86), alpha: 1 - left * (1 - 0.8 * down), light: 1 - left });
    d.rows.forEach((r, i) => {
      const a = 300 + i * Math.min(50, 260 / N), k = io(seg(t, a, a + 560));
      const tx = W / 2 + (i - (N - 1) / 2) * Math.min(60, (W - 60) / N);
      put(`l${i}`, {
        x: mix(r.x + r.w / 2, tx, k),
        y: mix(r.y + r.h / 2, fy - 8, k),
        s: mix(1, 0.2, k),
        // Bright all the way down.
        br: Math.max(1.3, 1 + 0.35 * hit(t, 180, 400) - 0.4 * k),
        o: t <= 40 ? 0 : 1 - seg(t, a + 420, a + 600),
      });
      if (i < 20)
        l.glows.push({
          x: mix(r.x + 140, tx, k),
          y: mix(r.y + r.h / 2, fy, k),
          rx: mix(170, 34, k),
          ry: mix(48, 18, k),
          c: r.c,
          i: 0.4 * seg(t, 120, 400) * (1 - gone),
        });
    });
    l.dim = 0.1 + 0.3 * seg(t, 400, 900) * (1 - gone);
    l.floor = 1;
    l.wall = seg(t, 400, 900);
    // Waiting for a slow deal: only the floor line breathes.
    const breath = held ? 0.16 * Math.sin((held / 1400) * Math.PI * 2) : 0;
    l.line = { x: W / 2, hw: (W / 2 + 16) * out(seg(t, 560, 1100)), i: (0.7 + breath) * (1 - gone), c: HUE.cyan };
    l.beams.push({ x: W / 2, y: -80, tx: W / 2, ty: fy + 20, w0: 20, w1: 150, c: HUE.lamp, i: 0.22 * seg(t, 700, 1000) * (1 - gone) });
    const o = seg(t, 640, 820) * (1 - seg(t, 1350, 1520));
    put("deal", { x: W / 2, y: H * 0.4, o });
    put("pip", { x: W / 2, y: H * 0.4 + 30, o });
    const full = Math.floor(seg(t, 720, 1300) * (d.rounds + 0.2));
    for (let i = 0; i < d.rounds; i++) put(`pip${i}`, { sk: -18, o: i < full ? 1 : 0.2 });
    return onStage(l, { up: 2.4, soft: 0.6 });
  },
};
