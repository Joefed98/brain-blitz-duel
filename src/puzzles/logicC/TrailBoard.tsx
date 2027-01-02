import { Fragment, type CSSProperties, type ReactNode } from "react";

import type { TrailRules } from "@/lib/duel/trail";
import "@/polish-logic/trail-dec24.css";

/**
 * Trail's board, the December 2026 look: matte region tiles, cream number stones, and one gold path that passes over itself
 * where it crosses. Drawn in the board's own units (BOARD across, any number of squares), so every size is the same picture.
 * Used by the play screen, the intro and the answer reveal. Look and finishes: src/polish-logic/trail-dec24.css.
 */
const BOARD = 382;
const STAR = "M10 0 11.6 8.4 20 10 11.6 11.6 10 20 8.4 11.6 0 10 8.4 8.4Z";

/** A square's tone: bare, a fixed number, on the path, or (reveal) a step off the solution. */
type Tone = "bare" | "given" | "lit" | "wrong";

export interface GridProps {
  size: number;
  givens: readonly (number | null)[];
  /** The square at each step from 1; -1 where a step is empty. */
  path: readonly number[];
  /** A fixed size (the reveal, the intro, the tile): a square and its gap in px. Left out, the board fills its container. */
  cell?: number | undefined;
  gap?: number;
  /** Reveal: the solution's square at each step. */
  marks?: readonly number[] | undefined;
  /** Reveal: the solution's path; squares the player's path did not reach show its number faintly. */
  ghosts?: readonly number[] | undefined;
  endCell?: number | undefined;
  /** The new last step draws itself in. */
  animate?: boolean;
  /** The path is whole: it whitens before the finish starts. */
  glow?: boolean;
  end?: "win" | "loss" | null | undefined;
  /** trailRev 1: the regions' colours, a dashed line between them and a white dot at each crossing. */
  rules?: TrailRules | undefined;
}

export function Grid({ size, givens, path, cell, gap = 3, marks, ghosts, endCell, animate = true, glow = false, end = null, rules }: GridProps) {
  const pitch = BOARD / size;
  const tile = pitch - 4.6;
  const stone = Math.min(tile - 4.5, 38 + tile * 0.2);
  const at = (c: number) => [((c % size) + 0.5) * pitch, (Math.floor(c / size) + 0.5) * pitch] as const;
  const xy = (c: number) => at(c).map((v) => Math.round(v * 10) / 10).join(" ");
  const line = (cells: readonly number[]) => cells.map((c, i) => `${i ? "L" : "M"}${xy(c)}`).join("");

  const stepOf = new Map<number, number>();
  path.forEach((c, i) => { if (c >= 0) stepOf.set(c, i + 1); });
  const ghostOf = new Map<number, number>();
  ghosts?.forEach((c, i) => ghostOf.set(c, i + 1));
  // The path from 1, unbroken. Anything placed past a gap (old answers) is drawn faint; two fixed numbers side by side are not.
  let reach = 0;
  while (reach < path.length && path[reach]! >= 0) reach++;
  const walk = path.slice(0, reach);
  const loose: number[][] = [];
  for (let i = Math.max(1, reach); i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    if (a >= 0 && b >= 0 && (givens[a] == null || givens[b] == null)) loose.push([a, b]);
  }
  const last = endCell ?? walk[walk.length - 1];
  const grown = animate && !end && walk.length > 1 ? walk.length - 1 : walk.length;
  const settled = line(walk.slice(0, grown));
  const fresh = grown < walk.length ? line(walk.slice(grown - 1)) : null;
  const freshKey = `${walk[grown]}:${grown}`;

  const steps = walk.slice(1).map((c, i) => ({ from: walk[i]!, to: c }));
  const crossed = rules ? steps.filter((s) => rules.regions[s.from] !== rules.regions[s.to]) : [];
  // Where a slanted step passes over an earlier one: a short bridge on top.
  const over: { x: number; y: number; turn: number }[] = [];
  const slants = new Set<string>();
  for (const s of steps) {
    const [ax, ay] = at(s.from);
    const [bx, by] = at(s.to);
    if (ax === bx || ay === by) continue;
    const key = `${Math.round(ax + bx)}:${Math.round(ay + by)}`;
    if (slants.has(key)) over.push({ x: (ax + bx) / 2, y: (ay + by) / 2, turn: (bx - ax) * (by - ay) > 0 ? 45 : -45 });
    slants.add(key);
  }
  const borders = rules
    ? givens.flatMap((_, c) => {
        const [x, y] = [(c % size) * pitch, Math.floor(c / size) * pitch];
        const right = c % size < size - 1 && rules.regions[c] !== rules.regions[c + 1] ? [`M${x + pitch} ${y}v${pitch}`] : [];
        const below = c + size < givens.length && rules.regions[c] !== rules.regions[c + size] ? [`M${x} ${y + pitch}h${pitch}`] : [];
        return [...right, ...below];
      })
    : [];
  const toneOf = (c: number): Tone => {
    if (givens[c] != null) return "given";
    const step = stepOf.get(c);
    if (step === undefined) return "bare";
    return marks !== undefined && marks[step - 1] !== c ? "wrong" : "lit";
  };
  const onWalk = new Set(walk);
  /** When the pulse, running back from the last number, reaches a step (0 at the end of the path, 1 at its start). */
  const back = (c: number) => (walk.length > 1 ? 1 - (Math.max(1, stepOf.get(c) ?? 1) - 1) / (walk.length - 1) : 0);
  const strokes = (className: string) => (
    <g className={className}>
      <path d={settled} />
      {fresh ? <path key={freshKey} d={fresh} pathLength={1} className="trb-fresh" /> : null}
    </g>
  );
  return (
    <div
      className={`trb${glow ? " tr-lit" : ""}`}
      data-logic2="trail"
      data-trail-look=""
      data-trail-finish={end ?? undefined}
      data-last-step={end === "loss" && reach === size * size - 1 ? "" : undefined}
      data-regions={rules ? "" : undefined}
      style={{ "--side": size, "--stone": stone, ...(cell ? { "--b": `${size * (cell + gap)}px` } : null) } as CSSProperties}
    >
      <div aria-hidden="true" className="trb-layer">
        {givens.map((_, c) => (
          <span key={c} className="trb-tile" data-trail-stone={c} data-trail-region={rules?.regions[c]} />
        ))}
      </div>
      <svg aria-hidden="true" className="trb-lines" viewBox={`0 0 ${BOARD} ${BOARD}`}>
        {borders.length ? (
          <g className="trb-borders">
            <path className="trb-border-bed" d={borders.join("")} />
            <path className="trb-border" d={borders.join("")} />
          </g>
        ) : null}
        {end ? (
          <>
            <defs>
              <radialGradient id="trb-halo">
                <stop offset="0.35" stopColor="currentColor" stopOpacity="0.72" />
                <stop offset="0.7" stopColor="currentColor" stopOpacity="0.24" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g className="trb-halos">
              {givens.map((g, c) => (g != null && onWalk.has(c) ? <circle key={c} cx={at(c)[0]} cy={at(c)[1]} r={stone * 0.95} fill="url(#trb-halo)" style={{ "--back": back(c) } as CSSProperties} /> : null))}
            </g>
          </>
        ) : null}
        {loose.length ? <path className="trb-loose" d={loose.map(line).join("")} /> : null}
        {walk.length > 1 ? (
          <g className="trb-walk">
            {/* The glow: six thin coats, wide to narrow (a blur filter would be worked out again on every step). */}
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Fragment key={n}>{strokes("trb-glow")}</Fragment>
            ))}
            {strokes("trb-rim")}
            {strokes("trb-amber")}
            {strokes("trb-gold")}
            {strokes("trb-core")}
            {end === "win" ? <path className="trb-pulse" d={line([...walk].reverse())} pathLength={100} /> : null}
          </g>
        ) : null}
        {over.map((o) => (
          <g key={`${o.x}:${o.y}`} className="trb-bridge" transform={`translate(${o.x} ${o.y}) rotate(${o.turn})`}>
            <path className="trb-bridge-edge" d="M-17.5 0H17.5" />
            <path className="trb-bridge-rim" d="M-17.5 0H17.5" />
            <path className="trb-bridge-amber" d="M-17.5 0H17.5" />
            <path className="trb-bridge-gold" d="M-17.5 0H17.5" />
            <path className="trb-bridge-core" d="M-17.5 0H17.5" />
          </g>
        ))}
        {crossed.map((s) => {
          const [a, b] = [at(s.from), at(s.to)];
          return <circle key={`${s.from}:${s.to}`} className="trb-dot" data-trail-crossing="" cx={(a[0] + b[0]) / 2} cy={(a[1] + b[1]) / 2} r={5.1} />;
        })}
      </svg>
      <div className="trb-layer">
        {givens.map((g, c) => {
          const step = stepOf.get(c);
          const tone = toneOf(c);
          const isEnd = c === last && marks === undefined && end !== "win";
          const lit = onWalk.has(c);
          let shown: ReactNode = null;
          if (g != null) {
            shown = (
              <span className="trb-stone" data-end={isEnd && !end ? "" : undefined}>
                <b>{g}</b>
                {end === "win" && lit ? (
                  <svg aria-hidden="true" className="trb-spark" viewBox="0 0 20 20" preserveAspectRatio="none">
                    <path d={STAR} />
                  </svg>
                ) : null}
              </span>
            );
          } else if (isEnd && step !== undefined) shown = <span className="trb-disc"><b>{step}</b></span>;
          else if (tone === "wrong") shown = <span className="trb-off"><b>{step}</b></span>;
          else if (step === undefined && ghostOf.has(c)) shown = <span className="trb-ghost" data-missed=""><b>{ghostOf.get(c)}</b></span>;
          return (
            <div
              key={c}
              className="trb-num"
              data-trail-cell={c}
              data-tone={tone}
              data-lit={lit ? "" : undefined}
              data-last={end === "win" && c === walk[walk.length - 1] ? "" : undefined}
              style={end === "win" && lit ? ({ "--back": back(c) } as CSSProperties) : undefined}
            >
              {end === "win" && c === walk[walk.length - 1] ? (
                <svg aria-hidden="true" className="trb-rays" viewBox="-70 -70 140 140">
                  <circle r="86" fill="url(#trb-halo)" />
                  {Array.from({ length: 14 }, (_, i) => (
                    <path key={i} d={`M-1.7-26 0 -${i % 2 ? 58 : 76} 1.7-26Z`} transform={`rotate(${(i * 360) / 14 + 6})`} />
                  ))}
                </svg>
              ) : null}
              {shown}
            </div>
          );
        })}
      </div>
    </div>
  );
}
