/**
 * The score stacks (signed 25 Dec 2026): one for every player, rising from one floor at one scale, from the first live point to
 * the standings. Each is the same stack all the way through a round, so what happens to it is seen to happen. Only `transform`
 * and `opacity` ever move: a stack is a tall bar behind a window whose sill is the floor, pushed up by its points.
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { CardPlayer } from "@/design/identity/card";
import { slotAt, type Board, type Column } from "@/lib/tv/show/model";
import { Coin, Count, Fit, paintOf, Tick } from "./parts";

/** Cut out of the round's block, so the scale stays true. */
const GAP = 5;
const vars = (v: Record<string, string>): CSSProperties => v as CSSProperties;

export function Stacks({ board, player, colourOf }: { board: Board; player: (slot: number, name: string) => CardPlayer; colourOf: (slot: number) => number }) {
  const { place, columns, scale } = board;
  return (
    <div className="tvs-stacks" data-tv-stacks={columns.length}>
      <i className="tvs-floor" style={{ transform: `translate(${place.x0}px, ${place.floor}px) scaleX(${(place.x1 - place.x0) / 1000})` }} />
      {/* In seat order, so a stack that changes places is moved and never made again. */}
      {[...columns.keys()].sort((a, b) => columns[a]!.slot - columns[b]!.slot).map((i) => {
        const col = columns[i]!;
        return <Stack key={col.slot} col={col} i={i} board={board} scale={scale} player={player(col.slot, col.name)} colour={colourOf(col.slot)} />;
      })}
    </div>
  );
}

function Stack({ col, i, board, scale, player, colour }: { col: Column; i: number; board: Board; scale: number; player: CardPlayer; colour: number }) {
  const { place, columns } = board;
  const n = columns.length;
  const paint = paintOf(colour);
  const { cx, w, pitch } = slotAt(place, n, i);
  const dark = place.floor !== 766;
  // In the dark everyone stands at one height, which says nothing.
  const low = dark ? 210 : col.base * scale;
  const high = dark ? 0 : (col.gain ?? 0) * scale;
  const gained = col.gain !== null;
  // What they could still lose stands over the block as its outline, with the badge on top of it.
  const risk = dark ? 0 : col.risk * scale;
  const moves = vars({ "--rise": `${col.rise}ms`, "--wait": `${col.delay}ms`, "--how": col.steady ? "linear" : "var(--tvs-ease)" });
  const gainLine = Math.round(place.gain * 1.14);
  const placeSize = Math.max(28, place.total * 0.86);
  // What stands on top of the stack, from its top edge up.
  const coinUp = place.coin + (gained ? 3 + gainLine + 3 : 14);
  const size = place.coin;
  const ring = size / 2 + 9;
  const round = 2 * Math.PI * ring;
  const room = pitch * place.rows - 14;
  const nameTop = place.floor + 16 + (dark ? 0 : place.total * 1.1) + (i % place.rows) * place.name * (place.rows >= 3 ? 1.14 : 1.2);
  const faint = col.dim > 0.4;
  return (
    <div
      className="tvs-stack"
      data-tv-player={col.slot}
      data-finished={col.home ? "" : undefined}
      data-tv-base={Math.round(col.base)}
      data-tv-gain={col.gain ?? undefined}
      data-tv-up={Math.round(low + high)}
      data-tv-place={col.place ?? undefined}
      style={{ transform: `translateX(${cx}px)`, ...moves }}
    >
      <Wide w={w}>
        {gained ? <i className="tvs-glow" style={{ top: place.floor - 100, height: 100, backgroundColor: paint.hot, boxShadow: `0 0 34px 8px ${paint.hot}`, transform: `translateY(${-(low + GAP)}px) scaleY(${Math.max(0, high - GAP) / 100})`, opacity: high > GAP ? 0.26 * (1 - col.dim) : 0 }} /> : null}
        <div className="tvs-sill" style={{ height: place.floor, opacity: 1 - col.dim }}>
          <i className="tvs-bar" style={{ top: place.floor, transform: `translateY(${-low}px)`, backgroundColor: paint.foot, backgroundImage: `linear-gradient(180deg, ${paint.top} 0, ${paint.foot} ${Math.max(1, low)}px)` }} />
        </div>
        {/* The round's own points, on top: behind a second sill that rides on the stack. */}
        <div className="tvs-sill tvs-sill-up" data-gone={gained ? undefined : ""} style={{ height: place.floor, transform: `translateY(${-(low + GAP)}px)`, opacity: gained ? 1 - col.dim : 0 }}>
          <i className="tvs-bar" style={{ top: place.floor, transform: `translateY(${-Math.max(0, high - GAP)}px)`, backgroundColor: paint.to, backgroundImage: `linear-gradient(135deg, ${paint.from} 0, ${paint.to} ${Math.max(40, (w + high) * 0.7)}px)` }}>
            <Flare on={col.home} />
          </i>
        </div>
        {risk > 0 ? <i className="tvs-risk" data-tv-risk={col.slot} style={{ top: place.floor - risk, height: risk, borderColor: paint.hot, transform: `translateY(${-(low + high)}px)` }} /> : null}
        {col.line !== null ? <i className="tvs-line" style={{ top: place.floor, transform: `translateY(${-(col.base - col.line) * scale}px)` }} /> : null}
      </Wide>
      <div className="tvs-top" style={{ top: place.floor, transform: `translateY(${-(low + high + risk)}px)` }}>
        {gained ? (
          <b className="tvs-gain tvs-num" data-thin={n > 8 ? "" : undefined} style={{ top: -(gainLine + 3), fontSize: place.gain, lineHeight: `${gainLine}px`, color: paint.gain, opacity: faint ? 0.6 : 1 }}>
            <Count before="+" value={Math.round(col.gain!)} ms={col.rise} delay={col.delay} steady={col.steady} />
          </b>
        ) : null}
        <div className="tvs-badge" style={{ transform: `translateY(${-coinUp}px)` }}>
          <div style={{ position: "absolute", left: -size / 2, top: 0 }}>
            <Coin player={player} paint={paint} size={size} dim={col.dim > 0.7 || col.away} />
          </div>
          {col.ring !== null ? (
            <svg className="tvs-ring" width={ring * 2 + 16} height={ring * 2 + 16} style={{ left: -(ring + 8), top: size / 2 - ring - 8 }} aria-hidden="true">
              <g transform={`translate(${ring + 8} ${ring + 8}) rotate(-90)`} fill="none" strokeWidth={12}>
                <circle r={ring} className="tvs-ring-track" />
                <circle r={ring} className="tvs-ring-far" stroke={col.ring >= 1 ? "var(--jz-live-you-ink)" : paint.hot} style={{ strokeDasharray: round, strokeDashoffset: round * (1 - col.ring) }} />
              </g>
            </svg>
          ) : null}
          {col.home ? (
            <span className="tvs-home" data-tv-home="" style={{ left: size * 0.2, top: size * 0.62, width: size / 2, height: size / 2 }}>
              <Tick size={size * 0.36} />
            </span>
          ) : null}
          {col.place !== null ? (
            <b className="tvs-place tvs-num" data-first={col.place === 1 ? "" : undefined} style={{ top: -(placeSize * 1.24 + 4), fontSize: placeSize, animationDelay: `${(n - 1 - i) * (n > 8 ? 40 : 60)}ms` }}>
              {col.place}
              {col.climb > 0 ? (
                <span className="tvs-climb" style={{ color: paint.ink, fontSize: Math.max(28, placeSize * 0.72), marginLeft: placeSize * 0.22 }}>
                  <svg width={Math.max(18, placeSize * 0.5)} height={Math.max(18, placeSize * 0.5)} viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M10 4l8 12H2z" fill="currentColor" />
                  </svg>
                  {col.climb}
                </span>
              ) : null}
            </b>
          ) : null}
        </div>
      </div>
      {col.total !== null && !dark ? (
        <b className="tvs-total tvs-num" data-thin={n > 8 ? "" : undefined} data-faint={faint ? "" : undefined} style={{ top: place.floor + 12, fontSize: place.total, lineHeight: `${Math.round(place.total * 1.1)}px` }}>
          <Count value={Math.round(col.total)} ms={col.rise} delay={col.delay} steady={col.steady} />
        </b>
      ) : null}
      <div className="tvs-name" style={{ transform: `translateY(${nameTop}px)`, opacity: faint ? 0.72 : 1 }}>
        <Fit text={col.name} width={room} size={place.name} keep={{ centre: cx, lo: place.x0 - (place.reach?.[0] ?? 8), hi: place.x1 + (place.reach?.[1] ?? (place.x1 > 1800 ? 14 : 26)) }} style={{ color: paint.ink, lineHeight: 1.18 }} />
      </div>
    </div>
  );
}

/** A stack that gets wider or narrower as the floor changes is stretched there, not laid out again on every frame. */
function Wide({ w, children }: { w: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(w);
  useLayoutEffect(() => {
    const from = was.current;
    was.current = w;
    if (Math.abs(from - w) < 0.5 || typeof ref.current?.animate !== "function") return;
    ref.current.animate([{ transform: `scaleX(${from / w})` }, { transform: "scaleX(1)" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [w]);
  return (
    <div ref={ref} className="tvs-wide" style={{ left: -w / 2, width: w }}>
      {children}
    </div>
  );
}

/** The block flashes as its player finishes; not for a TV that arrives to find them home. */
function Flare({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current) ref.current?.animate?.([{ opacity: 0 }, { opacity: 0.5, offset: 0.17 }, { opacity: 0 }], { duration: 720, easing: "ease-out" });
    was.current = on;
  }, [on]);
  return <em ref={ref} className="tvs-flare" />;
}
