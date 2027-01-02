/**
 * Somebody brilliant (signed: the "moment" sheet): a five-second look at a climb or a new leader, as places, since on a true
 * scale the points themselves lie almost flat. The climber's own line is thick and their name white.
 */
import { useId, useState } from "react";
import type { CardPlayer } from "@/design/identity/card";
import { mixHex } from "@/lib/tv/show/mix";
import { SLATE, WHITE } from "@/lib/tv/show/colours.data";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { chartRows, TRAIL_MS, type Cut } from "@/lib/tv/show/watch";
import { at, Coin, Fit, paintOf } from "./parts";

const TOP = 196;
/** A change of place is a short slope, not a step. */
const SLOPE_MS = 900;

export function Brilliant({ cut, since, nameOf, player, colourOf, picture }: { cut: Cut; since: number; nameOf: (slot: number) => string; player: (slot: number, name: string) => CardPlayer; colourOf: (slot: number) => number; /** Their game stands at the left (TvShow.tsx Pictures). */ picture: boolean }) {
  const clip = `tvs${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [came] = useState(since);
  const end = cut.trail.at(-1)!.order;
  const { first, rows } = chartRows(end.length, end.indexOf(cut.slot) + 1);
  const step = rows > 8 ? 78 : 88;
  // As it was when the look began: the chart doesn't move if the game stops coming.
  const [left] = useState(picture ? 536 : 52);
  const x0 = left + 64;
  const x1 = 1360;
  const begin = Math.max(cut.trail[0]!.t, cut.at - TRAIL_MS);
  const span = Math.max(1, cut.at - begin);
  const x = (t: number) => x0 + (Math.max(0, Math.min(span, t - begin)) / span) * (x1 - x0);
  const y = (place: number) => TOP + (Math.max(-1, Math.min(rows, place - first))) * step;
  const shown = end.slice(first - 1, first - 1 + rows);
  const line = (slot: number): string => {
    let d = "";
    let was = 0;
    cut.trail.forEach(({ t, order }, i) => {
      const place = order.indexOf(slot) + 1;
      if (!i) d = `M${x(begin)} ${y(place)}`;
      else if (place !== was) {
        const to = x(Math.min(t, cut.at));
        const from = Math.max(x0, to - (SLOPE_MS / span) * (x1 - x0));
        const mid = (from + to) / 2;
        d += `L${from} ${y(was)}C${mid} ${y(was)} ${mid} ${y(place)} ${to} ${y(place)}`;
      }
      was = place;
    });
    return `${d}L${x1} ${y(was)}`;
  };
  const wait = (ms: number) => `${Math.round(ms - came)}ms`;
  return (
    <section data-tv-moment="brilliant" data-tv-cut={cut.slot}>
      <svg width={1920} height={1080} style={at(0, 0)} aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <rect className="tvs-draw" x={left} y={100} width={x1 - left + 16} height={820} style={{ transformOrigin: `${left}px 0`, animationDelay: wait(0) }} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
          {shown.filter((slot) => slot !== cut.slot).map((slot) => (
            <path key={slot} d={line(slot)} strokeWidth={8} stroke={mixHex(PLAYER_COLOURS[colourOf(slot)]!.hex, SLATE, 0.35)} />
          ))}
          <path d={line(cut.slot)} strokeWidth={8} stroke={paintOf(colourOf(cut.slot)).hot} />
          <path className="tvs-thick" d={line(cut.slot)} strokeWidth={18} stroke={paintOf(colourOf(cut.slot)).hot} style={{ animationDelay: wait(900) }} />
        </g>
      </svg>
      {shown.map((slot, i) => {
        const his = slot === cut.slot;
        const paint = paintOf(colourOf(slot));
        const cy = y(first + i);
        return (
          <div key={slot} data-tv-player={slot}>
            <b className="tvs-num tvs-chart-place" style={at(left - 8, cy - 22, 56)}>
              {first + i}
            </b>
            <div style={at(x1 + 22, cy - 36)}>
              <Coin player={player(slot, nameOf(slot))} paint={paint} size={72} />
            </div>
            <div style={at(x1 + 118, cy - 26, 400, 52, { display: "flex", alignItems: "center" })}>
              <Fit text={nameOf(slot)} width={390} size={his ? 44 : 36} style={{ color: his ? WHITE : paint.ink }} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
