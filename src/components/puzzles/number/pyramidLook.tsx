/**
 * Integer Pyramid's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "numpyramid"): sandstone and teal
 * stones at dusk, the two linked pyramids one above the other, each link a colour and a line. Drawing only: pyramidPairs.tsx
 * keeps the log, the taps and the drags.
 */
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import { npIndex } from "@/lib/duel/numberPyramid";
import type { NpPairBoard, NpPairStones, Side } from "@/lib/duel/pyramidPairs";
import { span, type FinishClock } from "./looks";
import "@/polish-number/looks-pyramid.css";

/** The links' colours, first and second. */
const LINK = ["blue", "pink"] as const;

export interface PyramidSpot {
  /** Its box in the scene, and its bricks: width and height with the gaps (`pw`, `ph`) and without. */
  x: number;
  y: number;
  pw: number;
  ph: number;
  w: number;
  h: number;
  font: number;
  rows: number;
}

export interface PyramidTrayRow {
  y: number;
  /** Which tray; null for the one both pyramids share. */
  side: Side | null;
  /** The first row of its tray (it carries the tray's line). */
  first: boolean;
  stones: { stone: number; x: number }[];
}

export interface PyramidScene {
  spots: readonly [PyramidSpot, PyramidSpot];
  tray: { rows: PyramidTrayRow[]; w: number; h: number; pitch: number; left: number; right: number; top: number; bottom: number };
  check: { left: number; top: number; width: number; height: number };
  /** Side by side (a phone on its side). */
  wide: boolean;
}

const GAP_X = 2.4;
const GAP_Y = 2.8;
/** The shrunk pyramid against the enlarged one. */
const SMALL = 0.62;

function spot(cx: number, y: number, rows: number, pw: number, ph: number): PyramidSpot {
  const w = pw - GAP_X;
  const h = ph - GAP_Y;
  return { x: cx - (rows * pw) / 2, y, pw, ph, w, h, rows, font: Math.round(Math.max(12, Math.min(31, w * 0.4, h * 0.52))) };
}

/** Everything's place: A, its gap, B, the trays and Check. `big` is the pyramid enlarged, null for both alike. */
export function pyramidScene(width: number, height: number, rows: readonly [number, number], trays: readonly { side: Side | null; stones: readonly number[] }[], big: Side | null): PyramidScene {
  const wide = width > height * 1.35;
  const short = height < 700;
  const cw = Math.min(width, wide ? 900 : 560);
  const ch = short ? 47 : 49;
  const checkTop = height - ch - 12;
  // The trays: 44 px a stone at least, so eight across a phone.
  const inner = Math.min(cw - 12, wide ? 760 : 480);
  const across = Math.max(1, Math.floor(inner / 45));
  const lines = trays.map((t) => Math.ceil(t.stones.length / across));
  const cols = Math.max(wide ? 1 : 6, ...trays.map((t, i) => Math.ceil(t.stones.length / Math.max(1, lines[i]!))));
  const count = lines.reduce((a, b) => a + b, 0);
  const pitchY = short ? 46.5 : count > 2 ? 52 : 61;
  const pitchX = Math.min(inner / cols, 72);
  const trayTop = checkTop - (short ? (wide ? 4 : 12) : 14) - count * pitchY;
  const rowsOut: PyramidTrayRow[] = [];
  let at = 0;
  trays.forEach((t, i) => {
    const per = Math.ceil(t.stones.length / Math.max(1, lines[i]!));
    for (let r = 0; r < lines[i]!; r++) {
      const line = t.stones.slice(r * per, (r + 1) * per);
      const left = width / 2 - (line.length * pitchX) / 2;
      rowsOut.push({ y: trayTop + at * pitchY, side: t.side, first: r === 0, stones: line.map((stone, k) => ({ stone, x: left + k * pitchX + (pitchX - stoneW(pitchX)) / 2 })) });
      at++;
    }
  });
  const top = wide ? 6 : 10;
  const between = short ? 12 : 19;
  const room = trayTop - (short ? 9 : 17) - top;
  const scale = ([0, 1] as const).map((s) => (big === null || big === s ? 1 : SMALL)) as [number, number];
  let spots: [PyramidSpot, PyramidSpot];
  if (wide) {
    const ph = Math.min(64, room / Math.max(rows[0] * scale[0], rows[1] * scale[1]));
    const pw = Math.min(ph * 1.75, (cw - 40) / (rows[0] * scale[0] + rows[1] * scale[1]));
    const total = pw * (rows[0] * scale[0] + rows[1] * scale[1]) + 40;
    const a = rows[0] * pw * scale[0];
    const b = rows[1] * pw * scale[1];
    spots = [spot(width / 2 - total / 2 + a / 2, top + (room - rows[0] * ph * scale[0]) / 2, rows[0], pw * scale[0], ph * scale[0]), spot(width / 2 + total / 2 - b / 2, top + (room - rows[1] * ph * scale[1]) / 2, rows[1], pw * scale[1], ph * scale[1])];
  } else {
    const ph = Math.min(84, (room - between) / (rows[0] * scale[0] + rows[1] * scale[1]));
    const pw = Math.min(ph * 1.9, (cw - 14) / Math.max(rows[0] * scale[0], rows[1] * scale[1]));
    const used = ph * (rows[0] * scale[0] + rows[1] * scale[1]) + between;
    const y = top + Math.max(0, (room - used) / 2);
    spots = [spot(width / 2, y, rows[0], pw * scale[0], ph * scale[0]), spot(width / 2, y + rows[0] * ph * scale[0] + between, rows[1], pw * scale[1], ph * scale[1])];
  }
  const half = Math.min(width / 2 - 8, (cols * pitchX) / 2 + 4);
  return {
    spots,
    tray: { rows: rowsOut, w: stoneW(pitchX), h: pitchY - (short ? 2.5 : 4), pitch: pitchY, left: width / 2 - half, right: width / 2 + half, top: trayTop, bottom: trayTop + count * pitchY },
    check: { left: Math.round(width / 2 - (short ? 69.5 : 72)), top: checkTop, width: short ? 139 : 144, height: ch },
    wide,
  };
}
const stoneW = (pitch: number) => Math.min(64, pitch - (pitch < 50 ? 1.4 : 4.6));

const rowOf = (cell: number) => {
  let r = 0;
  while (npIndex(r + 1, 0) <= cell) r++;
  return { r, c: cell - npIndex(r, 0) };
};
/** A brick's box in the scene. */
export function brickAt(s: PyramidSpot, cell: number) {
  const { r, c } = rowOf(cell);
  return { r, c, x: s.x + ((s.rows - r - 1) * s.pw) / 2 + c * s.pw + GAP_X / 2, y: s.y + r * s.ph, w: s.w, h: s.h };
}

/** Each link's route: out of A's brick, down one side of the screen and into B's. */
function linkRoutes(board: NpPairBoard, scene: PyramidScene, width: number): { routes: string[]; thick: number; right: boolean } {
  const [a, b] = scene.spots;
  const mid = board.links.map((l) => (brickAt(a, l.a).x + brickAt(b, l.b).x) / 2);
  const lefts = board.links.map((_, i) => (board.links.length > 1 ? mid[i]! < mid[1 - i]! || (mid[i] === mid[1 - i] && i === 0) : mid[0]! + a.w / 2 <= width / 2 + 1));
  // Two links under the same course that pass each other take a level each, a little thinner.
  const under = board.links.map((l) => brickAt(a, l.a)).map((at) => at.r === a.rows - 1);
  const cross = !scene.wide && board.links.length > 1 && under[0]! && under[1]! && (brickAt(a, board.links[0]!.a).x < brickAt(a, board.links[1]!.a).x) !== lefts[0]!;
  const tight = a.ph < 50;
  const thick = cross ? (tight ? 5 : 6.6) : tight ? 9 : 10;
  const routes = board.links.map((l, i) => {
    const from = brickAt(a, l.a);
    const to = brickAt(b, l.b);
    if (scene.wide) {
      const y1 = from.y + from.h / 2;
      const y2 = to.y + to.h / 2;
      const x = width / 2 + (i ? 6 : -6) + (a.x + a.pw * a.rows - width / 2 + (b.x - width / 2)) / 2;
      return `M${from.x + from.w / 2} ${y1}H${x}V${y2}H${to.x + to.w / 2}`;
    }
    const left = lefts[i]!;
    const last = from.r === a.rows - 1;
    const reach = Math.min(width / 2 - 7, Math.max(a.rows * a.pw, b.rows * b.pw) / 2 - 1);
    const inset = last ? 17 : 0;
    const x = left ? width / 2 - reach + inset : width / 2 + reach - inset;
    const y2 = to.y + to.h / 2;
    if (last) {
      const y1 = from.y + from.h + (cross ? (tight ? 5.5 : 7) + i * (thick + 1.6) : tight ? 9 : 11);
      return `M${from.x + from.w / 2} ${from.y + from.h - 4}V${y1}H${x}V${y2}H${to.x + to.w / 2}`;
    }
    return `M${from.x + from.w / 2} ${from.y + from.h / 2}H${x}V${y2}H${to.x + to.w / 2}`;
  });
  return { routes, thick, right: !scene.wide && lefts.includes(false) };
}

/** Where the enlarge arrows stand: beside the lower pyramid's top, clear of a link that runs down that side. */
export function zoomAt(board: NpPairBoard, scene: PyramidScene, width: number) {
  const b = scene.spots[1];
  if (scene.wide) return { left: width - 50, top: 2 };
  return { left: Math.min(width - 55, width / 2 + 200) - (linkRoutes(board, scene, width).right ? 24 : 0), top: b.y + b.ph * 0.5 - 22 };
}

export type StoneTone = "sand" | "teal" | "clay" | "blue" | "pink" | "socket" | "socket-blue" | "socket-pink";

/** One stone, or the hole it stands in. */
export function Stone({ tone, children, style, ...rest }: { tone: StoneTone; children?: ReactNode; style?: CSSProperties | undefined } & Record<`data-${string}`, string | undefined>) {
  return <div className="nps" data-tone={tone} style={style} {...rest}>{children}</div>;
}

export interface BrickState {
  value: number | null;
  given: boolean;
  link: number;
  /** The colour of the tray a linked brick's stone comes out of. */
  from: Side | null;
  bad: boolean;
  attempt?: number | null;
  mark?: "wrong" | "missed" | "fix" | undefined;
}

export function brickStates(board: NpPairBoard, stones: NpPairStones, side: Side, flags: readonly string[], hide: number | null): BrickState[] {
  const bad = new Set<number>();
  for (const key of flags) {
    const [r, c] = key.split(":").map(Number) as [number, number];
    bad.add(npIndex(r, c));
    bad.add(npIndex(r + 1, c));
    bad.add(npIndex(r + 1, c + 1));
  }
  return board.givens[side].map((g, cell) => {
    const link = board.links.findIndex((l) => (side ? l.b : l.a) === cell);
    const slot = board.slot(side, cell);
    const stone = stones[slot];
    return { value: g ?? (stone === undefined || slot === hide ? null : board.stones[stone]!.value), given: g != null, link, from: link >= 0 ? board.owner(slot) : null, bad: bad.has(cell) };
  });
}

const DUR = 0.2;
/** When a row turns gold, counted from the bottom, so both tops land together. */
const climb = (rows: number, r: number) => 0.05 + (0.4 * (rows - 1 - r)) / (rows - 1);

/** Where a stone stands in the win: turned to gold, tipped as it lands, flat until the last row is up. */
function goldAt(p: number, rows: number, r: number, c: number) {
  const t = climb(rows, r);
  if (p <= t) return null;
  const q = Math.min(1, (p - t) / DUR);
  const rise = span(p, 0.6, 0.7);
  // Let each course take the weight before the next one is set.
  const seat = Math.sin(Math.PI * span(p, t + DUR, t + DUR + 0.055));
  const lift = Math.sin(Math.PI * q) - seat * 0.32;
  const top = r === 0;
  const lean = ((c * 7 + r * 5) % 5) - 2;
  return {
    seat: rise < 1,
    transform: top
      ? `translateY(${(-6 * lift - 5 * (1 - q)).toFixed(1)}px) rotate(${(rows % 2 ? 1 : -1) * 9 * (1 - q)}deg) scale(${(1 + 0.31 * (1 - q)).toFixed(3)}, ${(1 + 0.04 * (1 - q)).toFixed(3)})`
      : `translateY(${(-7 * lift + 5 * (1 - rise)).toFixed(1)}px) rotate(${(lean * (4.5 * (1 - q) + 2.6 * q * (1 - rise))).toFixed(2)}deg) scale(${(0.93 + 0.07 * rise).toFixed(3)}, ${(0.76 + 0.24 * rise).toFixed(3)})`,
  };
}

/** One pyramid's bricks. */
export function Bricks({ spot: s, side, bricks, picked, gold, clock, ghost = null, join = false }: { spot: PyramidSpot; side: Side; bricks: readonly BrickState[]; picked: number | null; gold: boolean; clock: FinishClock | null; /** The stone held over a brick: shown in every cell it would stand in. */ ghost?: { value: number; cells: readonly number[] } | null; /** A linked stone's landing shows in both pyramids. */ join?: boolean }) {
  const win = clock?.outcome.result === "win";
  const loss = clock !== null && !win;
  const p = clock?.p ?? 0;
  // The loss: the light climbs the full courses and stops under the first with a hole.
  const oneHole = loss && bricks.filter((b) => b.value === null).length === 1;
  let lit = s.rows;
  while (loss && lit > 0 && Array.from({ length: lit }, (_, c) => bricks[npIndex(lit - 1, c)]!).every((b) => b.value !== null)) lit--;
  return (
    <>
      {bricks.map((b, cell) => {
        const at = brickAt(s, cell);
        const g = win ? goldAt(p, s.rows, at.r, at.c) : null;
        const golden = gold || g !== null;
        const tone: StoneTone = b.value === null ? (b.link >= 0 ? `socket-${LINK[b.link]!}` : "socket") : b.link >= 0 ? LINK[b.link]! : b.given ? "sand" : "teal";
        const shine = loss && at.r >= lit ? span(p, 0.12 + 0.34 * ((s.rows - 1 - at.r) / s.rows), 0.32 + 0.34 * ((s.rows - 1 - at.r) / s.rows)) : 0;
        return (
          <div key={cell} className="nps-at" data-np-pair-brick={`${side}:${cell}`} data-over-dusk={loss && b.link >= 0 && b.value !== null ? "" : undefined} style={{ left: at.x, top: at.y, width: at.w, height: at.h, fontSize: s.font, "--shine": shine } as CSSProperties}>
            {g?.seat ? <i className="nps-seat" /> : null}
            <Stone
              tone={tone}
              data-gold={golden ? "" : undefined}
              data-up={g?.seat ? "" : undefined}
              data-link={golden && b.link >= 0 ? "" : undefined}
              data-bad={b.bad ? "" : undefined}
              data-mark={b.mark}
              data-picked={picked === cell ? "" : undefined}
              data-lit={shine > 0 ? "" : undefined}
              data-long={b.value !== null && b.value >= 100 ? "" : undefined}
              data-join={join && b.link >= 0 && b.value !== null && !golden ? "" : undefined}
              style={g ? { transform: g.transform } : oneHole && b.value === null ? {
                outline: "2px solid var(--jz-gold)", outlineOffset: -2,
                transform: `translateY(${-3 * Math.sin(Math.PI * span(p, 0.32, 0.58))}px)`,
              } : undefined}
            >
              {b.attempt != null ? (
                <span style={{ fontSize: Math.max(10, Math.min(s.font, (at.w - 6) / (String(b.attempt).length + String(b.value).length) / 0.67)) }}>
                  <s>{b.attempt}</s> {b.value}
                </span>
              ) : b.value !== null ? <span>{b.value}</span> : null}
              {ghost?.cells.includes(cell) ? <b className="nps-ghost">{ghost.value}</b> : null}
              {b.link >= 0 && b.from !== null && !golden ? <em data-np-source={b.from} aria-label={`Its stone comes from the ${b.from ? "lower" : "upper"} tray`} /> : null}
            </Stone>
          </div>
        );
      })}
    </>
  );
}

function rays(x: number, y: number, r: number, n: number, from: number, to: number) {
  return Array.from({ length: n }, (_, k) => {
    const a = (k * 2 * Math.PI) / n + 0.09 * (((k * 5) % 7) / 3 - 1);
    const len = r * (0.5 + 0.8 * (((k * 11) % 7) / 6));
    const at = (s: number) => `${(x + Math.cos(a) * (30 + (len - 30) * s)).toFixed(1)} ${(y + Math.sin(a) * (24 + (len * 0.86 - 24) * s)).toFixed(1)}`;
    return `M${at(from)}L${at(to)}`;
  }).join("");
}

function Burst({ x, y, r, n, opacity }: { x: number; y: number; r: number; n: number; opacity: number }) {
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.15} fill="url(#nps-glow)" opacity={0.8} />
      <circle cx={x} cy={y} r={r * 0.62} fill="url(#nps-glow)" />
      <path d={rays(x, y, r, n, 0, 1)} stroke="#e9c866" strokeWidth={1.3} opacity={0.75} />
      <path d={rays(x, y, r, n, 0.35, 0.8)} stroke="#fff3bd" strokeWidth={1.3} opacity={0.85} />
      <path d={`M${x - r * 1.05} ${y}H${x + r * 1.05}`} stroke="#fbe79a" strokeWidth={1.8} />
      <path d={`M${x - r * 0.85} ${y}H${x + r * 0.85}`} stroke="#fffbe2" strokeWidth={1.6} />
    </g>
  );
}
const star = (x: number, y: number, r: number) => `M${x - r} ${y}L${x - r * 0.12} ${y - r * 0.12}L${x} ${y - r}L${x + r * 0.12} ${y - r * 0.12}L${x + r} ${y}L${x + r * 0.12} ${y + r * 0.12}L${x} ${y + r}L${x - r * 0.12} ${y + r * 0.12}Z`;

/** How strong the light behind the two tops is. */
const boomAt = (p: number) => Math.min(1, 1.9 * Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.42) / 0.46))));

/** The loss: how bright the light is that runs along the link. */
const sparkAt = (p: number) => span(p, 0.14, 0.36) * (1 - span(p, 0.56, 0.8));

/** The two corners of a link where its light gathers. */
function linkEnds(d: string): [number, number][] {
  const n = [...d.matchAll(/([MVH])([\d.-]+)(?: ([\d.-]+))?/g)].map((m) => ({ c: m[1], a: Number(m[2]), b: Number(m[3]) }));
  const vs = n.filter((q) => q.c === "V");
  const x = n.find((q) => q.c === "H")!.a;
  return vs.length > 1 ? [[n[0]!.a, vs[0]!.a], [x, vs[1]!.a]] : [[x, n[0]!.b], [x, vs[0]!.a]];
}

/** Behind the stones: the seats' lines, the links and the finish's light. */
export function SceneUnder({ board, scene, width, height, clock, gold }: { board: NpPairBoard; scene: PyramidScene; width: number; height: number; clock: FinishClock | null; gold: boolean }) {
  const win = clock?.outcome.result === "win";
  const p = clock?.p ?? 0;
  const heat = clock ? span(p, 0, 0.16) : gold ? 1 : 0;
  const light = clock && !win ? span(p, 0, 0.3) : 0;
  const boom = win ? boomAt(p) : 0;
  // The loss: the light runs along the link, white, then stays as a thin gold line.
  const spark = clock && !win ? sparkAt(p) : 0;
  const { routes, thick } = linkRoutes(board, scene, width);
  return (
    <svg className="nl-layer" width={width} height={height} aria-hidden="true">
      <defs>
        <radialGradient id="nps-glow"><stop offset="0" stopColor="#ffe278" stopOpacity="0.95" /><stop offset="0.45" stopColor="#f6bb3e" stopOpacity="0.45" /><stop offset="1" stopColor="#f6bb3e" stopOpacity="0" /></radialGradient>
      </defs>
      {boom > 0 ? scene.spots.map((s, i) => <Burst key={i} x={s.x + (s.rows * s.pw) / 2} y={s.y + s.h / 2} r={150 * (0.6 + 0.4 * boom)} n={34} opacity={boom} />) : null}
      {clock && !win ? <circle cx={scene.spots[0].x + (scene.spots[0].rows * scene.spots[0].pw) / 2} cy={scene.spots[0].y + 20} r={120} fill="url(#nps-glow)" opacity={0.45 * span(p, 0.4, 0.65)} /> : null}
      {scene.spots.map((s, i) => {
        const y = s.y + s.rows * s.ph - 1;
        return <path key={i} data-np-seat={i} d={`M${s.x - 1} ${y}H${s.x + s.rows * s.pw + 1}`} stroke={i ? "#f39a80" : "#35cfe4"} strokeWidth={3} strokeLinecap="round" />;
      })}
      {routes.map((d, i) => {
        const pink = i === 1;
        const hot = Math.max(heat, 0);
        return (
          <g key={i} data-np-link-line={i} fill="none" strokeLinejoin="round">
            <path d={d} stroke={pink ? "#4b1846" : "#14365f"} strokeWidth={thick + 1.6} opacity={0.5} />
            <path d={d} stroke={pink ? "#ff6cbd" : "#5cb4ff"} strokeWidth={thick + 5} opacity={0.3} className="nps-soft" />
            <path d={d} stroke={pink ? "#ff6cbd" : "#5cb4ff"} strokeWidth={thick} />
            <path d={d} stroke={pink ? "#ff97cf" : "#8fcfff"} strokeWidth={thick * 0.34} />
            {hot > 0 ? (
              <g opacity={hot}>
                <path className="nps-soft" d={d} stroke="#ffcf55" strokeWidth={20} opacity={0.2 + 0.16 * (win ? 1 - span(p, 0.2, 0.6) : 0)} />
                <path className="nps-soft" d={d} stroke="#ffd976" strokeWidth={thick + 5} opacity={0.4} />
                {light > 0 ? <><path d={d} stroke="#ffde84" strokeWidth={2.6} />{spark > 0 ? <path d={d} stroke="#fffbea" strokeWidth={4.4} opacity={spark} /> : null}</> : <><path d={d} stroke="#e8b444" strokeWidth={thick} /><path d={d} stroke="#fff7c9" strokeWidth={thick * 0.54} /></>}
              </g>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** The empty cells of a pyramid's lowest course that has any: where the loss's light stops. */
export function firstHoles(bricks: readonly BrickState[], rows: number): number[] {
  for (let r = rows - 1; r >= 0; r--) {
    const row = Array.from({ length: r + 1 }, (_, c) => npIndex(r, c)).filter((cell) => bricks[cell]!.value === null);
    if (row.length) return row;
  }
  return [];
}

/** Over the stones: the win's stars, and the loss's lines under the holes with the dusk on the lower pyramid. */
export function SceneOver({ board, scene, width, height, clock, bricks, wanted }: { board: NpPairBoard; scene: PyramidScene; width: number; height: number; clock: FinishClock; bricks: readonly [readonly BrickState[], readonly BrickState[]]; /** The tray stones the holes were waiting for, where the answers are here (never in a room). */ wanted: ReadonlySet<number> }) {
  const win = clock.outcome.result === "win";
  const p = clock.p;
  if (win) {
    const at = span(p, 0.42, 0.5);
    if (!at) return null;
    const r = 15 - 4 * span(p, 0.6, 1);
    return (
      <svg className="nl-layer" style={{ zIndex: 5 }} width={width} height={height} aria-hidden="true">
        <defs><radialGradient id="nps-star"><stop offset="0" stopColor="#ffe27a" stopOpacity="0.7" /><stop offset="1" stopColor="#ffd050" stopOpacity="0" /></radialGradient></defs>
        {boomAt(p) > 0 ? scene.spots.map((s, i) => { const t = brickAt(s, 0); return <path key={`r${i}`} d={rays(t.x + t.w / 2, t.y + t.h * 1.5, 120, 26, 0.15, 0.7)} stroke="#fff6c8" strokeWidth={1.1} opacity={0.42 * boomAt(p)} />; }) : null}
        {scene.spots.map((s, i) => { const t = brickAt(s, 0); return <g key={i} opacity={at}><circle cx={t.x + t.w + 2} cy={t.y + 15} r={19} fill="url(#nps-star)" /><path d={star(t.x + t.w - 3, t.y + 14, r)} fill="#fffbe0" /></g>; })}
      </svg>
    );
  }
  const holes = scene.spots.flatMap((s, i) => firstHoles(bricks[i as Side], s.rows).map((cell) => brickAt(s, cell)));
  // The stones that belong there, warm in the tray: bright as the light stops, then half as bright.
  const warm = scene.tray.rows.flatMap((row) => row.stones.filter((t) => wanted.has(t.stone)).map((t) => ({ x: t.x + scene.tray.w / 2, y: row.y + scene.tray.pitch / 2 })));
  const heat = span(p, 0.4, 0.55) * (1 - 0.5 * span(p, 0.6, 0.8));
  const at = span(p, 0.4, 0.52);
  const spark = sparkAt(p);
  const top = brickAt(scene.spots[0], 0);
  const dusk = span(p, 0.05, 0.5);
  const b = scene.spots[1];
  return (
    <>
      <div className="nps-dusk" style={{ top: scene.wide ? 0 : b.y - 10, height: scene.tray.bottom - (scene.wide ? 0 : b.y - 10), left: scene.wide ? b.x - 20 : 0, opacity: dusk }} />
      <div className="nps-foot" style={{ top: scene.tray.bottom + 7, opacity: dusk }} />
      {warm.map((w, i) => <i key={i} className="nps-warm" style={{ left: w.x, top: w.y, opacity: heat }} />)}
      {spark > 0 ? (
        <svg className="nl-layer" style={{ zIndex: 5 }} width={width} height={height} aria-hidden="true">
          {linkRoutes(board, scene, width).routes.flatMap((d, i) => linkEnds(d).map(([x, y], k) => (
            <g key={`${i}${k}`} opacity={spark}>
              <circle cx={x} cy={y} r={34} fill="url(#nps-glow)" />
              <path d={`M${x - 27} ${y}H${x + 27}M${x} ${y - 11}V${y + 11}`} stroke="#fff6d2" strokeWidth={2.4} />
            </g>
          )))}
          {bricks[0].every((b) => b.value !== null) ? <path d={`M${top.x - 9} ${top.y + 1}H${top.x + top.w + 9}`} stroke="#fff6d2" strokeWidth={2.4} opacity={spark * span(p, 0.36, 0.48)} /> : null}
        </svg>
      ) : null}
      <svg className="nl-layer" style={{ zIndex: 5 }} width={width} height={height} aria-hidden="true" opacity={at}>
        <defs>
          <radialGradient id="nps-mint"><stop offset="0" stopColor="#7cffdf" stopOpacity="0.5" /><stop offset="1" stopColor="#62ffdc" stopOpacity="0" /></radialGradient>
          <radialGradient id="nps-seen"><stop offset="0" stopColor="#c6d8f0" stopOpacity="0.4" /><stop offset="1" stopColor="#b9cfe8" stopOpacity="0" /></radialGradient>
        </defs>
        {holes.map((h, i) => (
          <g key={i}>
            <ellipse cx={h.x + h.w / 2} cy={h.y + h.h + 1} rx={h.w * 0.78} ry={12} fill="url(#nps-mint)" />
            <ellipse cx={h.x + h.w / 2} cy={h.y + h.h * 0.68} rx={h.w * 0.42} ry={11} fill="url(#nps-seen)" />
            <path d={`M${h.x - h.w * 0.42} ${h.y + h.h + 1.6}H${h.x + h.w * 1.42}`} stroke="#6effdc" strokeWidth={2.8} />
            <path d={`M${h.x + h.w * 0.17} ${h.y + h.h * 0.68}H${h.x + h.w * 0.83}`} stroke="#c6d8f0" strokeWidth={2.2} />
          </g>
        ))}
      </svg>
    </>
  );
}

/** The trays: a stone where it was dealt, a hole where one has left (in its link's colour once it stands on the link). */
export function Trays({ board, scene, stones, picked, dragged, onDown }: { board: NpPairBoard; scene: PyramidScene; stones: NpPairStones; picked: number | null; dragged: number | null; onDown: (event: ReactPointerEvent, stone: number) => void }) {
  const { tray } = scene;
  const slotOf = new Map(Object.entries(stones).map(([slot, stone]) => [stone, Number(slot)]));
  return (
    <div data-np-tray="" className="npt" style={{ left: tray.left, width: tray.right - tray.left, top: tray.top - 2, height: tray.bottom - tray.top + 4 }}>
      {tray.rows.map((row, i) => (
        <div key={i} className="npt-row" role="group" aria-label={row.side === null ? "Tray for both pyramids" : `Tray ${row.side ? "B" : "A"}`} data-side={row.side ?? "both"} data-first={row.first ? "" : undefined} style={{ top: row.y - tray.top + 2, height: tray.pitch }}>
          {row.stones.map(({ stone, x }) => {
            const slot = slotOf.get(stone);
            const link = slot === undefined ? -1 : board.links.findIndex((l) => board.slot(0, l.a) === slot);
            const value = board.stones[stone]!.value;
            const style = { left: x - tray.left, width: tray.w, height: tray.h, fontSize: Math.min(tray.h * 0.52, tray.w * (value >= 100 ? 0.4 : 0.43), 24) };
            return slot !== undefined ? (
              <div key={stone} className="nps-at" aria-hidden="true" style={style}><Stone tone={link >= 0 ? `socket-${LINK[link]!}` : "socket"} /></div>
            ) : (
              <div key={stone} className="nps-at" data-np-stone={stone} style={{ ...style, opacity: dragged === stone ? 0.3 : undefined }} onPointerDown={(e) => onDown(e, stone)}>
                <Stone tone={row.side === 1 ? "clay" : "teal"} data-tray="" data-picked={picked === stone ? "" : undefined}><span>{value}</span></Stone>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** The two pyramids of a pair on their own (the reveal), fitted to a box. */
export function PairPicture({ board, width, height, bricks, gold }: { board: NpPairBoard; width: number; height: number; bricks: readonly [readonly BrickState[], readonly BrickState[]]; gold: boolean }) {
  const wide = width > height * 1.35;
  const [ra, rb] = board.rows;
  const between = wide ? 34 : 16;
  const ph = Math.min(58, wide ? (height - 8) / Math.max(ra, rb) : (height - between - 6) / (ra + rb));
  const pw = Math.min(ph * 1.75, wide ? (width - between - 16) / (ra + rb) : (width - 14) / Math.max(ra, rb));
  const spots: [PyramidSpot, PyramidSpot] = wide
    ? [spot((width - between - rb * pw) / 2, (height - ra * ph) / 2, ra, pw, ph), spot((width + between + ra * pw) / 2, (height - rb * ph) / 2, rb, pw, ph)]
    : [spot(width / 2, (height - between - (ra + rb) * ph) / 2, ra, pw, ph), spot(width / 2, (height - between - (ra + rb) * ph) / 2 + ra * ph + between, rb, pw, ph)];
  const scene: PyramidScene = { spots, wide, tray: { rows: [], w: 0, h: 0, pitch: 0, left: 0, right: 0, top: 0, bottom: height }, check: { left: 0, top: 0, width: 0, height: 0 } };
  return (
    <div className="np-look np-look-still" style={{ width, height }}>
      <SceneUnder board={board} scene={scene} width={width} height={height} clock={null} gold={gold} />
      {([0, 1] as const).map((side) => <Bricks key={side} spot={spots[side]} side={side} bricks={bricks[side]} picked={null} gold={gold} clock={null} />)}
    </div>
  );
}

/** The performance box: a capstone over its courses. */
export function PyramidBox() {
  const box = usePerformanceBox();
  return (
    <div className="npb" data-still={box.still ? "" : undefined}>
      <div className="npb-cap"><b data-long={scoreLength(box.score)}>{box.score.text}</b></div>
      <ul>
        {box.parts.map((part, i) => {
          // Each course is wider than the one above; the last always meets the line's.
          const k = Math.max(0, 3 - box.parts.length) + i;
          // A fact in words ("90 s of 90") takes room from its name's stone.
          const more = part.text.length > 3 ? 32 : 0;
          return <li key={part.name} style={{ "--i": i } as CSSProperties}><span style={{ width: 159 + 13 * Math.min(2, k) - more }}>{part.name}</span><b style={{ width: 62 + 13 * Math.min(2, k) + more }}>{part.text}</b></li>;
        })}
      </ul>
      <p data-long={lineLength(box.line)}>{box.line}</p>
      <div className="npb-base"><i /><button type="button" onClick={box.button.onPress}>{box.button.label}</button><i /></div>
    </div>
  );
}
