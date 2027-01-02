/**
 * Codebreaker's finish, played on the cabinet (signed December 2026; 3.7 s won, 3.8 s lost).
 *  - Cracked: the pegs spring out of the winning shelf and lock into brass clasps from left to right, the shelf turns gold
 *    behind them, and the cabinet's lamps and beams flare upwards row by row.
 *  - Out of tries, or out of time: the row counters close one by one, the last row's marks flare, and the rack falls under
 *    a cool pool of light with that row left clear. The code is not shown here; the answer reveal has it.
 * Every part is a CSS animation started from the moment's own clock (looksA/play.tsx useLookFinish); the resting style is
 * the settled last frame. It observes the board and writes nothing.
 */
import type { CSSProperties } from "react";

import { Clasp, CodePeg, CodeRowView, MarkWindow, Marks, pegX, rowMid, rowTop, Shelf, type CodeGeometry, type CodeRow } from "./CodeBoard";

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const anim = (name: string, start: number, length: number, more: Vars = {}): Vars => ({ "--a": name, "--d": `${Math.round(start)}ms`, "--t": `${Math.round(length)}ms`, ...more });

/** A four-point sparkle, `r` to its points. */
const star = (r: number) => `M0 ${-r}L${r * 0.1} ${-r * 0.1}L${r} 0L${r * 0.1} ${r * 0.1}L0 ${r}L${-r * 0.1} ${r * 0.1}L${-r} 0L${-r * 0.1} ${-r * 0.1}Z`;

function Win({ id, g, rows, at }: { id: string; g: CodeGeometry; rows: readonly CodeRow[]; at: number }) {
  const won = rows[at]!;
  const above = rows.slice(0, at);
  const y0 = rowTop(g, at);
  const y = rowMid(g, at);
  const n = won.pegs.length;
  // The winning shelf grows up by about a row; the rows above squeeze to let it (never by more than a quarter or so).
  const grow = Math.min(g.pitch * 0.94, (y0 - g.top) * 0.34);
  const pop = Math.max(grow, Math.min(g.pitch * 0.6, 30));
  const step = 1_000 / n;
  const lockAt = (i: number) => 200 + i * step + 760;
  const small = g.d / 57;
  return (
    <>
      {rows.slice(at + 1).map((row, k) => (
        <CodeRowView key={k} id={id} g={g} r={at + 1 + k} row={row} />
      ))}
      <g className="la-fin" style={anim("cbx-squash", 0, 2_900, { "--k": at ? 1 - grow / (y0 - g.top) : 1, transformOrigin: `0 ${g.top}px` })}>
        {above.map((row, r) => (
          <CodeRowView key={r} id={id} g={g} r={r} row={row} />
        ))}
        {above.map((_, r) => {
          const t = 1_150 + (at - 1 - r) * Math.min(240, 1_100 / at);
          const top = rowTop(g, r);
          return (
            <g key={r} className="la-fin" style={anim("la-in", t, 180)}>
              <rect className="la-fin" style={anim("cbx-line", t, 1_900)} x={g.x + 11} y={top - 0.4} width={g.rw - 26} height="2" fill="#ffe9a0" fillOpacity="0.45" />{/* design-lint-ignore: game art (a shelf's gold line) */}
              {[15.5, g.w - 16.5].map((x) => (
                <g key={x} transform={`translate(${x} ${rowMid(g, r)})`}>
                  <ellipse rx={Math.min(26, g.pitch * 0.42)} ry={g.pitch * 0.42} fill={`url(#${id}-lamp)`} />
                  <rect x="-2.8" y={-g.row / 2 + 6} width="5.6" height={g.row - 13} rx="1.4" fill="#ffd45e" />{/* design-lint-ignore: game art (a lit lamp) */}
                  <rect x="-1.6" y={-g.row / 2 + 7} width="2.2" height={g.row - 15} rx="1" fill="#fff3bf" />{/* design-lint-ignore: game art (a lit lamp) */}
                  <path className="la-fin" style={anim("cbx-flash", t, 900, { opacity: 0 })} d={star(Math.min(17, g.pitch * 0.3))} fill="#fff6cf" />{/* design-lint-ignore: game art (a sparkle) */}
                </g>
              ))}
            </g>
          );
        })}
        {at
          ? won.pegs.map((_, i) => {
              const x = pegX(g, i);
              const hi = Math.min(g.col * 0.33, 27);
              return <path key={i} className="la-fin" style={anim("cbx-beam", 1_000 + i * 60, 900, { transformOrigin: `0 ${y0}px` })} d={`M${x - 7 * small} ${y0}L${x - hi} ${g.top}H${x + hi}L${x + 7 * small} ${y0}Z`} fill={`url(#${id}-beam)`} />;
            })
          : null}
      </g>
      <g className="la-fin" style={anim("cbx-grow", 0, 2_900, { "--k": (g.row + grow) / g.row, transformOrigin: `0 ${y0 + g.row}px` })}>
        <Shelf id={id} g={g} y={y0} fill={at % 2 ? "a" : "b"} lit="#a4c0d4" />{/* design-lint-ignore: game art (a shelf's lit edge) */}
        <g className="la-fin" style={anim("cbx-sweep", 150, 1_350, { transformOrigin: `${g.x}px 0` })}>
          <rect x={g.x} y={y0} width={g.rw} height={g.row} rx="5" fill={`url(#${id}-won)`} stroke="#fff3bf" strokeWidth="1" />{/* design-lint-ignore: game art (the winning shelf) */}
        </g>
      </g>
      <text className="cbx-num" x={28} y={y} fontSize="15" fill="#14161c">{/* design-lint-ignore: game art (a shelf's number) */}
        {won.label}
      </text>
      <MarkWindow g={g} y={y} plain>{won.marks ? <Marks marks={won.marks} /> : null}</MarkWindow>
      {won.pegs.map((c, i) => {
        const t = 200 + i * step;
        const lock = lockAt(i);
        const r = g.d / 2;
        return (
          <g key={i} transform={`translate(${pegX(g, i)} ${y})`}>
            <g className="la-fin" style={anim("cbx-empty", t, 800, { opacity: 0 })}>
              <circle r={r * 0.86} fill="#34455f" stroke="#fff0b8" strokeWidth={2.4 * small} />{/* design-lint-ignore: game art (an open socket) */}
              <circle r={r * 0.96} fill="none" stroke="#8a4b12" strokeWidth={2 * small} />{/* design-lint-ignore: game art (an open socket) */}
              <path d={`M${-r * 0.96} 0V${-pop}M${r * 0.96} 0V${-pop}`} stroke="#fff0b8" strokeWidth={1.8 * small} />{/* design-lint-ignore: game art (a socket's rails) */}
              <g className="la-fin" style={anim("cbx-spring", t, 760, { transform: "scaleY(0)" })}>
                {Array.from({ length: 5 }, (_, k) => (
                  <rect key={k} x={-r * 0.62} y={5 * small - ((k + 1) * (pop + 5 * small)) / 5} width={r * 1.24} height={(pop + 5 * small) / 5 - 0.8} rx={3 * small} fill={`url(#${id}-coil)`} />
                ))}
              </g>
            </g>
            <g className="la-fin" style={anim("la-in", lock, 120)}>
              <Clasp d={g.d} />
            </g>
            <g className="la-fin" style={anim("cbx-pop", t, 820, { "--p": `${-pop}px`, transform: "scale(0.88)" })}>
              <g className="la-fin" style={anim("la-out", lock - 120, 120, { opacity: 0 })}>
                <circle r={r} fill={`url(#${id}-rim)`} stroke="#fff0b8" strokeWidth={1.4 * small} />{/* design-lint-ignore: game art (a peg's brass rim) */}
              </g>
              <CodePeg id={id} c={c ?? 0} d={g.d} bare />
            </g>
            <path className="la-fin" style={anim("cbx-star", lock, i === n - 1 ? 820 : 520)} transform={`translate(${-r * 0.62} ${-r * 0.66})`} d={star(Math.max(9, r * 0.52))} fill="#fff8d6" />{/* design-lint-ignore: game art (a sparkle) */}
            <path className="la-fin" style={anim("cbx-flash", 1_950 + i * 40, 900, { opacity: 0 })} transform={`translate(0 ${-g.row / 2})`} d={star(Math.max(10, r * 0.62))} fill="#fff8d6" />{/* design-lint-ignore: game art (a sparkle) */}
          </g>
        );
      })}
    </>
  );
}

function Loss({ id, g, rows, last }: { id: string; g: CodeGeometry; rows: readonly CodeRow[]; last: number }) {
  const { w, h } = g;
  const tried = rows.flatMap((row, r) => (row.kind === "try" ? [r] : []));
  const step = Math.min(170, 1_200 / Math.max(1, tried.length));
  const flare = 250 + tried.length * step;
  const pool = flare + 500;
  const at = Math.max(0, last);
  // The row still being filled when time ran out goes dark with the rest.
  const dark = (row: CodeRow): CodeRow => (row.kind === "now" ? { ...row, kind: "blank" } : row);
  const counter = (r: number, k: number) => (
    <g key={r} className="la-fin" style={anim("cbx-close", 250 + k * step, 260, { transformOrigin: `28px ${rowMid(g, r)}px` })}>
      <circle cx="28" cy={rowMid(g, r)} r={Math.min(11, g.row / 2 - 3)} fill="#cfc7a8" fillOpacity="0.2" stroke="#ffe39a" strokeWidth="1.7" />{/* design-lint-ignore: game art (a closed counter) */}
    </g>
  );
  const top = rowTop(g, at);
  const foot = top + g.pitch - 1;
  return (
    <>
      {rows.map((row, r) => (
        <g key={r}>
          <CodeRowView id={id} g={g} r={r} row={dark(row)} />
          {row.kind === "now" ? (
            <g className="la-fin" style={anim("la-out", 0, 500, { opacity: 0 })}>
              <CodeRowView id={id} g={g} r={r} row={row} />
            </g>
          ) : null}
        </g>
      ))}
      <g className="la-fin" style={anim("la-in", pool, 1_000)} fill="#06162b" fillOpacity="0.3">{/* design-lint-ignore: game art (the rack falls dark) */}
        <rect x="2.6" y="2" width={w - 5.2} height={last >= 0 ? top - 2 : h - 5} />
        {last >= 0 && foot < h - 8 ? <rect x="2.6" y={foot} width={w - 5.2} height={h - 3 - foot} /> : null}
      </g>
      <g opacity="0.8">{tried.map((r, k) => (r === last ? null : counter(r, k)))}</g>
      {rows[at]!.pegs.map((_, i) => {
        const x = pegX(g, i);
        const wide = g.col * 0.5;
        return <path key={i} className="la-fin" style={anim("cbx-pool", pool + 150 + i * 90, 1_000, { transformOrigin: "0 0" })} d={`M${x - g.col * 0.07} 0L${x - wide} ${h - 9}H${x + wide}L${x + g.col * 0.07} 0Z`} fill={`url(#${id}-cool)`} />;
      })}
      {last >= 0 ? (
        <g className="la-fin" style={anim("la-in", pool, 1_000)} opacity={rows[last]?.marks?.[0] === rows[last]!.pegs.length - 1 ? 0.86 : 0.52}>
          <CodeRowView id={id} g={g} r={last} row={rows[last]!} />
        </g>
      ) : null}
      {last >= 0 && tried.includes(last) ? counter(last, tried.length - 1) : null}
      {last >= 0 ? <circle className="la-fin" style={anim("cbx-flare", flare, 1_500, { transformOrigin: `${g.mx}px ${rowMid(g, last)}px` })} cx={g.mx} cy={rowMid(g, last)} r={Math.min(38, g.pitch * 0.62)} fill={`url(#${id}-flare)`} /> : null}
    </>
  );
}

export function CodeFinish({ id, g, rows, win }: { id: string; g: CodeGeometry; rows: readonly CodeRow[]; win: boolean }) {
  // The last shelf with an answer on it: the winning row, or the row the round was lost on (never the free one alone).
  let last = -1;
  rows.forEach((row, r) => {
    if (row.kind === "try" && (row.marks || win)) last = r;
  });
  return (
    <>
      <radialGradient id={`${id}-lamp`}>
        <stop offset="0" stopColor="#ffcf5a" stopOpacity="0.75" />{/* design-lint-ignore: game art (a lamp's glow) */}
        <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />{/* design-lint-ignore: game art (a lamp's glow) */}
      </radialGradient>
      <radialGradient id={`${id}-flare`}>
        <stop offset="0" stopColor="#ffdc6a" stopOpacity="0.42" />{/* design-lint-ignore: game art (the marks' flare) */}
        <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />{/* design-lint-ignore: game art (the marks' flare) */}
      </radialGradient>
      <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#fff2c4" stopOpacity="0.6" />{/* design-lint-ignore: game art (a beam) */}
        <stop offset="0.4" stopColor="#dfe6e4" stopOpacity="0.24" />{/* design-lint-ignore: game art (a beam) */}
        <stop offset="1" stopColor="#dfe6e4" stopOpacity="0" />{/* design-lint-ignore: game art (a beam) */}
      </linearGradient>
      <linearGradient id={`${id}-cool`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8fe0ea" stopOpacity="0.46" />{/* design-lint-ignore: game art (the cool light) */}
        <stop offset="0.35" stopColor="#8fcbe0" stopOpacity="0.28" />{/* design-lint-ignore: game art (the cool light) */}
        <stop offset="1" stopColor="#7fb6d6" stopOpacity="0.08" />{/* design-lint-ignore: game art (the cool light) */}
      </linearGradient>
      <linearGradient id={`${id}-coil`}>
        <stop offset="0" stopColor="#b86a12" />{/* design-lint-ignore: game art (a spring) */}
        <stop offset="0.35" stopColor="#ffe08a" />{/* design-lint-ignore: game art (a spring) */}
        <stop offset="0.65" stopColor="#f7bd4a" />{/* design-lint-ignore: game art (a spring) */}
        <stop offset="1" stopColor="#8f4c0a" />{/* design-lint-ignore: game art (a spring) */}
      </linearGradient>
      {win && last >= 0 ? <Win id={id} g={g} rows={rows} at={last} /> : <Loss id={id} g={g} rows={rows} last={last} />}
    </>
  );
}
