/**
 * Regions' performance box: the region block (signed December 2026). Coloured regions rise from the grid and fit together
 * round the mint score tile: a tile a part, the result on a long lilac one, Continue on the gold one in the last row. The
 * same block for a win and a loss. Every figure is the stored one from usePerformanceBox(). Look: fillomino.css.
 */
import type { CSSProperties, ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, factOf } from "@/components/puzzles/looksA/box";

const W = 292;
const H = 282;

/** One region of the block, arriving from (dx, dy). */
function Piece({ tone, x, y, w, h, dx, dy, children }: { tone: string; x: number; y: number; w: number; h: number; dx: number; dy: number; children?: ReactNode }) {
  return (
    <div className="rgn-piece" data-piece={tone} style={{ left: x, top: y, width: w, height: h, "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties}>
      {children}
    </div>
  );
}

const TONES = ["coral", "gold", "blue", "lilac"];

export function RegionBlock() {
  const box = usePerformanceBox();
  // An unfinished round stores one part: it takes the whole second row and the coral tile stays plain, so no gap shows.
  const parts = box.parts.slice(0, 5);
  const first = parts.length > 1 ? parts[0] : undefined;
  const rest = parts.length > 1 ? parts.slice(1) : parts;
  // The second row: the parts left, the first a narrow tile and the last the widest, as signed.
  const gap = 6;
  const widths = rest.length === 2 ? [103, 183] : rest.map(() => (W - gap * (rest.length - 1)) / rest.length);
  let x = 0;
  const row = rest.map((part, i) => {
    const at = { part, x, w: widths[i]!, tone: TONES[1 + (i % 3)]! };
    x += widths[i]! + gap;
    return at;
  });
  return (
    <section className="la-box rgn-block" data-still={box.still || undefined} style={{ width: W, height: H }} aria-label="Round score">
      <div className="rgn-piece rgn-score-piece" style={{ left: 0, top: 0, width: 178, height: 94, "--dx": "0px", "--dy": "-17px" } as CSSProperties}>
        <svg width="178" height="94" viewBox="0 0 178 94" aria-hidden="true">
          <defs>
            <linearGradient id="rgn-mint" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a5f8e6" />{/* design-lint-ignore: game art (the mint region) */}
              <stop offset="0.45" stopColor="#74dcca" />{/* design-lint-ignore: game art (the mint region) */}
              <stop offset="1" stopColor="#58c4b2" />{/* design-lint-ignore: game art (the mint region) */}
            </linearGradient>
          </defs>
          <path d="M0 45H44V4H178V94H0Z" className="rgn-score-foot" />
          <path d="M1 42H45V1H177V89H1Z" fill="url(#rgn-mint)" className="rgn-score-face" />
          <path d="M44.5 42V89M88.5 2V89M132.5 2V89M45 42H176" className="rgn-score-lines" />
        </svg>
        <BoxAt x={110} y={19.5} className="rgn-word">
          Round score
        </BoxAt>
        <BoxAt x={91} y={58} className={`rgn-total${box.score.pending ? " rgn-wait" : ""}`}>
          {box.score.text}
        </BoxAt>
      </div>
      {first ? (
        <Piece tone="coral" x={183} y={1} w={109} h={91} dx={0} dy={0}>
          <span className="rgn-part">{first.name}</span>
          <b data-fact={factOf(first)}>{first.text}</b>
        </Piece>
      ) : (
        <Piece tone="coral" x={183} y={1} w={109} h={91} dx={0} dy={0}>
          <i />
          <i />
        </Piece>
      )}
      {row.length === 0 ? <Piece tone="gold" x={0} y={99} w={W} h={82} dx={0} dy={7} /> : null}
      {row.map(({ part, x: left, w, tone }, i) => (
        <Piece key={part.name} tone={tone} x={left} y={99} w={w} h={82} dx={0} dy={7 + i}>
          <span className="rgn-part">{part.name}</span>
          <b data-fact={factOf(part)}>{part.text}</b>
        </Piece>
      ))}
      <Piece tone="pink" x={0} y={187} w={45} h={44} dx={0} dy={17}>
        <i />
      </Piece>
      <Piece tone="lilac" x={51} y={187} w={241} h={44} dx={-29} dy={17}>
        <span className="rgn-line">{box.line}</span>
      </Piece>
      <Piece tone="blue" x={0} y={237} w={94} h={44} dx={34} dy={17}>
        <i />
        <i />
      </Piece>
      <button type="button" className="rgn-piece rgn-go" data-piece="gold" style={{ left: 100, top: 237, width: 152, height: 44, "--dx": "34px", "--dy": "17px" } as CSSProperties} onClick={box.button.onPress}>
        {box.button.label}
      </button>
      <Piece tone="coral" x={258} y={237} w={34} h={44} dx={34} dy={17}>
        <i />
      </Piece>
    </section>
  );
}
