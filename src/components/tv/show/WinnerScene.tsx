/** The winner (signed: the "win" sheets): the top three carry their cards, everyone stands at one scale, and the names come last. */
import { useState } from "react";
import type { CardPlayer } from "@/design/identity/card";
import { crowdOf, placeFor, stageLeft, winnerPlan, winsLine, type Board, type Crowd, type Now, type ShowView } from "@/lib/tv/show/model";
import { at, Count, Enter, Fit, paintOf, ShowCard } from "./parts";
import { Stacks } from "./Stacks";

const FLOOR = 766;
/** The winner's stack, px: the sheet's 967 points at a third of a pixel each. */
const TALL = 319;
const WIDTHS = { 4: [270, 250, 250], 8: [230, 215, 215], 16: [164, 150, 150] } as const;
const GAPS = { 4: 52, 8: 36, 16: 20 } as const;

export function WinnerScene({ view, now, player, colourOf }: { view: ShowView; now: Now; player: (slot: number, name: string) => CardPlayer; colourOf: (slot: number) => number }) {
  const table = view.standings;
  const crowd = crowdOf(table.length);
  const plan = winnerPlan(view);
  const done = now.beat === "final";
  const t = done ? Infinity : now.since;
  const most = Math.max(1, table[0]?.total ?? 1);
  const scale = TALL / most;
  const top = table.slice(0, 3);
  const rest = table.slice(3);
  const nameOf = (s: (typeof table)[number]) => (s.left ? `${s.name}, left` : s.name);
  // Everyone below third: the last of them together, then one at a time (showTimings.ts).
  const steps = plan.rowSteps;
  const shownFrom = (i: number) => (rest.length <= steps ? plan.rows + (rest.length - 1 - i) * 450 : i >= steps - 1 ? plan.rows : plan.rows + (steps - 1 - i) * 450);
  let x: number = stageLeft(table.length) + (crowd === 4 ? 10 : 0);
  const cards = top.map((s, i) => {
    const w = WIDTHS[crowd][i]!;
    const left = x;
    x += w + GAPS[crowd];
    const from = i === 2 ? plan.third : plan.podiums;
    const named = i === 2 ? plan.third : i === 1 ? plan.secondName : plan.winnerName;
    const counted = i === 2 ? plan.third : plan.count;
    const length = i === 2 ? 600 : i === 1 ? plan.secondStop - plan.count : plan.goldStop - plan.count;
    const open = t >= named;
    const up = t >= counted ? s.total * scale : 0;
    const paint = paintOf(colourOf(s.slot));
    const high = i === 0 ? w : Math.round(w * 0.92);
    const first = s.position === 1;
    const disc = Math.round(w * 0.62);
    const late = t - counted > length;
    const rise = `${late ? 1 : length}ms`;
    return (
      <div key={s.slot} data-tv-winner={s.position} data-named={open ? "" : undefined} {...(open ? { "data-tv-player": s.slot } : {})} style={{ opacity: t >= from ? 1 : 0, transition: "opacity 300ms ease" }}>
        <div className="tvs-sill" style={{ left, width: w, height: FLOOR }}>
          <i className="tvs-bar" style={{ top: FLOOR, transform: `translateY(${-up}px)`, transition: `transform ${rise} cubic-bezier(.3,.1,.3,1)`, backgroundColor: open ? paint.foot : "var(--jz-show-panel)", backgroundImage: open ? `linear-gradient(180deg, ${paint.top} 0, ${paint.foot} ${Math.max(1, up)}px)` : "none" }} />
        </div>
        <div className="tvs-top" style={{ left, top: FLOOR, transform: `translateY(${-up}px)`, transition: `transform ${rise} cubic-bezier(.3,.1,.3,1)` }}>
          <div style={at(0, -high - 12)}>
            <ShowCard player={player(s.slot, s.name)} paint={paint} width={w} height={high} disc={disc} frame={i === 0 ? 8 : 5} first={first && open} blank={!open} />
          </div>
          {open ? (
            <b className="tvs-place tvs-num" data-first={first ? "" : undefined} style={{ left: w / 2 - 200, top: -high - 12 - 68, fontSize: 48 }}>
              {s.position}
            </b>
          ) : null}
        </div>
        {t >= counted ? (
          <b className="tvs-total tvs-num" data-tv-total={s.total} style={{ left: left + w / 2 - 200, top: FLOOR + 12, fontSize: i ? 50 : 66, lineHeight: `${Math.round((i ? 50 : 66) * 1.1)}px` }}>
            <Count value={s.total} ms={length} {...(late ? {} : { start: 0 })} />
          </b>
        ) : null}
        {open ? (
          <Enter ms={0} since={done ? 9_999 : t - named} how="drop" style={at(left + w / 2 - 700, FLOOR + 82, 1400, undefined, { textAlign: "center" })}>
            <Fit text={nameOf(s)} width={w + GAPS[crowd] - 12} size={i ? 34 : 42} style={{ color: paint.ink, lineHeight: 1.18 }} />
          </Enter>
        ) : null}
        <i className="tvs-floor" style={{ transform: `translate(${left}px, ${FLOOR}px) scaleX(${w / 1000})` }} />
      </div>
    );
  });
  const from = x + { 4: 20, 8: 6, 16: 52 }[crowd];
  const small: Board = {
    scale,
    place: { ...placeFor(table.length, "stage"), ...placeSizes(crowd), x0: from, x1: 1868, ...(crowd === 16 && rest.some((s) => s.name.length > ROOMY) ? { rows: 4, reach: [44, 24] as [number, number] } : {}) },
    columns: rest.map((s, i) => {
      const on = t >= shownFrom(i);
      return { slot: s.slot, name: nameOf(s), base: on ? s.total : 0, gain: null, total: on ? s.total : null, line: null, place: on ? s.position : null, climb: 0, risk: 0, dim: s.left ? 0.5 : 0, home: false, ring: null, away: false, delay: 0, rise: 400, steady: false };
    }),
  };
  const big = crowd === 4 ? 96 : 108;
  // Beside three wide cards there is less room for it than beside two, or than beside narrower ones.
  const headline = crowd === 4 ? Math.min(800, 1868 - x + 20) : 800;
  return (
    <div data-tv-moment="winner" data-tv-settled={done || t >= plan.end ? "" : undefined}>
      {t >= plan.winnerName ? <Confetti colour={colourOf(table[0]?.slot ?? 1)} crowd={crowd} since={done ? 9_999 : t - plan.winnerName} /> : null}
      {cards}
      {rest.length ? <Stacks board={small} player={player} colourOf={colourOf} /> : null}
      {t >= plan.winnerName ? (
        <Enter ms={0} since={done ? 9_999 : t - plan.winnerName} how="drop" length={400} style={at(1868 - headline, 140, headline, 112, { textAlign: "right" })}>
          <Fit text={winsLine(view)} width={headline} size={big} wide={115} className="tvs-big" style={{ lineHeight: "112px", transformOrigin: "100% 50%" }} />
        </Enter>
      ) : null}
    </div>
  );
}

/** The sheet's own pieces, in gold, white and the winner's colour: they come down once and stop, and never over a name or a stack. */
const PIECES = 70;
function Confetti({ colour, crowd, since }: { colour: number; crowd: Crowd; since: number }) {
  const [from] = useState(since);
  const own = paintOf(colour);
  const paints = ["var(--jz-gold)", "var(--jz-show-place)", "var(--jz-white)", own.top, own.ink];
  const clear = [[0, 0, 860, 120], [380, 60, 1540, crowd === 4 ? 330 : 520], ...(crowd === 4 ? [] : [[900, 60, 1020, 800]])] as const;
  let seed = 11;
  const next = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const [x, y, w, h, turn, paint, wait] = [20 + next() * 1880, next() * 700, 8 + next() * 14, 16 + next() * 26, next() * 360, Math.floor(next() * paints.length), next() * 900] as const;
    return clear.some(([a, b, c, d]) => x > a - 30 && x < a + c && y > b - 50 && y < b + d) ? null : (
      <g key={i} style={{ animationDelay: `${Math.round(wait - from)}ms` }}>
        <path d={`M0 0q${w} ${h * 0.3} 0 ${h * 0.6}t0 ${h * 0.6}h${w * 0.7}q${-w} ${-h * 0.3} 0 ${-h * 0.6}t0 ${-h * 0.6}z`} transform={`translate(${x} ${y}) rotate(${turn})`} fill={paints[paint]} opacity={0.85} />
      </g>
    );
  });
  return (
    <svg className="tvs-confetti" width={1920} height={1080} aria-hidden="true">
      {pieces}
    </svg>
  );
}

/** Longer names than this take a fourth step beside the cards, so that all of them stay 28 px. */
const ROOMY = 12;
const placeSizes = (crowd: 4 | 8 | 16) => (crowd === 4 ? { coin: 104 } : crowd === 8 ? { coin: 88, name: 30 } : { coin: 48, total: 28, share: 0.82 });
