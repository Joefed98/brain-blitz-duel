/**
 * Exact's signed look (December 2026, docs/design/signed-dec-2026/target): a brass-framed target over gold number keys and
 * brushed blue signs, its win, its loss and its performance box. Presentation only: the stage (src/puzzles/targetNumber.tsx)
 * owns every tap and every step, and nothing here is part of an answer.
 */
import type { CSSProperties, ReactNode } from "react";

import { span, useFinishClock } from "@/components/puzzles/number/looks";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import type { Operator, TargetStep } from "@/lib/duel/types";
import "@/polish-number/looks-exact.css";

export const signFace = (op: Operator): string => (op === "-" ? "−" : op);

/* -------------------------------------------------------------------------- */
/*  The running expression                                                     */
/* -------------------------------------------------------------------------- */

interface Made {
  text: string;
  /** 0 a number, 1 a product, 2 a sum. */
  kind: 0 | 1 | 2;
  /** The starting numbers in it, by place on the rack. */
  keys: readonly number[];
}

export interface LineTile {
  id: number;
  value: number;
  active: boolean;
  made?: number;
}

/** Every step's own expression, and each tile's as it stands: read from the steps and the racks before them. */
export function expressions(start: readonly number[], history: readonly { step: TargetStep; before: readonly LineTile[] }[], pool: readonly LineTile[]): { steps: Made[]; tiles: Map<number, Made> } {
  const tiles = new Map<number, Made>(start.map((value, id) => [id, { text: String(value), kind: 0, keys: [id] }]));
  const steps: Made[] = [];
  history.forEach(({ step, before }, i) => {
    const after = history[i + 1]?.before ?? pool;
    const first = after.find((t) => t.active && t.made === i + 1);
    const second = before.find((t) => t.active && !after.find((u) => u.id === t.id)?.active);
    if (!first || !second) return;
    const a = tiles.get(first.id)!;
    const b = tiles.get(second.id)!;
    const sum = step.operator === "+" || step.operator === "-";
    const left = a.kind === 2 && !sum ? `(${a.text})` : a.text;
    const right = (b.kind === 2 && step.operator !== "+") || (b.kind === 1 && step.operator === "÷") ? `(${b.text})` : b.text;
    const made: Made = { text: `${left} ${signFace(step.operator)} ${right}`, kind: sum ? 2 : 1, keys: [...a.keys, ...b.keys] };
    steps.push(made);
    tiles.set(first.id, made);
  });
  return { steps, tiles };
}

/** With a sign waiting, what it will act on: a sum in brackets before a × or a ÷. */
export const waiting = (made: Made, op: Operator | null): string => {
  if (!op) return made.text;
  return `${made.kind === 2 && (op === "×" || op === "÷") ? `(${made.text})` : made.text} ${signFace(op)}`;
};

/* -------------------------------------------------------------------------- */
/*  Places: read off the two signed sizes, a straight line between and past them. */
/* -------------------------------------------------------------------------- */

export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ExactScene {
  left: number;
  width: number;
  height: number;
  plate: Spot;
  /** The line's middle, and the room it has. */
  line: number;
  keys: Spot[];
  signs: Spot[];
  undo: Spot;
  clear: Spot;
  font: { target: number; key: number; sign: number; word: number; line: number; value: number };
}

export function exactScene(width: number, height: number): ExactScene {
  // Under the smaller size everything shrinks with the height; past the taller one the keys take the room.
  const k = Math.min(1, height / 615);
  const t = Math.min(1.25, Math.max(0, (height / k - 615) / 177));
  const past = Math.max(0, height - 792 - 0.25 * 177);
  const at = (short: number, tall: number) => (short + (tall - short) * t) * k;
  const w = Math.min(width, Math.max(390, Math.min(520, height * 0.62)));
  const left = (width - w) / 2;
  const edge = 8;
  const inner = w - edge * 2;
  const row = (n: number, gap: number, y: number, h: number): Spot[] => {
    const each = (inner - gap * (n - 1)) / n;
    return Array.from({ length: n }, (_, i) => ({ x: edge + i * (each + gap), y, w: each, h }));
  };
  const keyH = at(128, 170);
  const lift = past / 2;
  const word = Math.min(128, (w * 124) / 375);
  const btn = { y: at(556, 731) + past, h: at(43, 43) };
  return {
    left, width: w, height,
    plate: { x: edge, y: at(8, 9) + lift * 0.4, w: inner, h: at(122, 160) },
    line: at(162, 213) + lift * 0.8,
    keys: [...row(3, 7, at(196, 258) + lift, keyH), ...row(3, 7, at(334, 441) + lift, keyH)],
    signs: row(4, 6, at(477, 630) + past, at(62, 80)),
    undo: { x: w / 2 - 7 - word, w: word, ...btn },
    clear: { x: w / 2 + 7, w: word, ...btn },
    font: { target: at(71, 74), key: at(49, 52), sign: at(42, 42), word: 17.8 * k, line: at(29, 30), value: at(38, 40) },
  };
}

export const place = (s: Spot): CSSProperties => ({ left: s.x, top: s.y, width: s.w, height: s.h });

/** The size a line of text takes to stay on one line in its room (Archivo runs about 0.53 of its size a letter). */
export const lineFont = (text: string, most: number, room: number): number => Math.max(12, Math.min(most, room / Math.max(1, text.length * 0.53)));

/* -------------------------------------------------------------------------- */
/*  The pieces                                                                 */
/* -------------------------------------------------------------------------- */

/** The brass frame and its glass; `gold` 0 to 1 is how far the glass has turned. */
export function TargetPlate({ spot, font, target, par, done, total, gold: landed = 0, closest = null }: {
  spot: Spot; font: number; target: number; par: number | null; done: number; total: number; gold?: number;
  /** The loss: the closest number and how far the gap has drawn (0 to 1). */
  closest?: number | null;
}) {
  const clock = useFinishClock("target", "both", 0.4);
  const gold = clock?.outcome.result === "win" ? Math.max(0, Math.min(1, (clock.p - 0.3) / 0.1)) : landed;
  const gap = clock && closest !== null ? { closest, p: Math.max(0, (clock.p - 0.05) / 0.3) } : null;
  const size = Math.min(font, (spot.w - 150) / (String(target).length * 0.62));
  const both = gap ? Math.min(font * 0.74, (spot.w - 48 - 100) / ((String(target).length + String(gap.closest).length) * 0.64)) : 0;
  const away = gap ? gap.closest - target : 0;
  return (
    <div className="nex-plate" style={place(spot)}>
      <span className="nex-glass" />
      {gold > 0 ? <span className="nex-glass" data-gold="" style={{ opacity: gold }} /> : null}
      {gap ? (
        <div className="nex-gap" style={{ fontSize: both }}>
          <b>{target}</b>
          <span style={{ opacity: span(gap.p, 0, 0.5) }}><em>{away > 0 ? `+${away}` : `−${Math.abs(away)}`}</em><i style={{ transform: `scaleX(${span(gap.p, 0, 1)})` }} /></span>
          <b data-made="" style={{ opacity: span(gap.p, 0.3, 1) }}>{gap.closest}</b>
        </div>
      ) : (
        <>
          <span className="exr-target-number nex-target" data-gold={gold > 0.5 ? "" : undefined} style={{ fontSize: size }}>{target}</span>
          {par !== null ? <span className="nex-par">Par {par}</span> : null}
          {total > 1 ? (
            <span className="nex-dots" role="img" aria-label={`Target ${done + 1} of ${total}`}>
              {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < done ? "" : undefined} data-now={i === done ? "" : undefined} />)}
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  The finishes                                                               */
/* -------------------------------------------------------------------------- */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the used keys are in the win: up out of their places, across the plate's foot, and home again. */
function leap(p: number, i: number, n: number, home: Spot, scene: ExactScene): { x: number; y: number; w: number; h: number; turn: number } {
  const late = i * 0.012;
  const up = span(p, 0.03 + late, 0.34 + late);
  const back = p < 0.46 + late ? 0 : 1 - (1 - Math.min(1, (p - 0.46 - late) / 0.3)) ** 3;
  const out = up * (1 - back);
  const slot = Math.min(127, (scene.width - 16) / n);
  const w = Math.min(86, slot - 8);
  const peak = { x: scene.width / 2 + (i - (n - 1) / 2) * slot, y: scene.plate.y + scene.plate.h + 17 };
  const tilt = (n === 1 ? 0 : (0.5 - i / (n - 1)) * 28) * Math.min(1, p / 0.3);
  const wobble = Math.sin(Math.min(1, p / 0.3) * Math.PI) * (i % 2 ? -9 : 7) + Math.sin(back * Math.PI) * (i % 2 ? 4 : -4);
  const press = Math.sin(Math.PI * span(p, 0.72 + late, 0.81 + late));
  const hh = lerp(home.h, 74, out) - home.h * 0.09 * press;
  return {
    x: lerp(home.x + home.w / 2, peak.x, out) - lerp(home.w, w, out) / 2,
    y: lerp(home.y + home.h / 2, peak.y, out) - hh / 2 + home.h * 0.045 * press,
    w: lerp(home.w, w, out), h: hh,
    turn: tilt * out + wobble * (p > 0.02 && back < 1 ? 1 : 0),
  };
}

const RAYS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * 360 + (i % 3) * 5;
  // Long to the sides, short up toward the number.
  const reach = 0.52 + 0.48 * Math.abs(Math.cos((a * Math.PI) / 180));
  return { a, from: (30 + (i % 4) * 7) * reach, to: (66 + ((i * 37) % 53)) * reach };
});

// Two fixed paths travel with each impact. Their endpoints only depend on the artwork.
function rayLines(long: boolean): string {
  return RAYS.filter((r) => (r.to > 96) === long).map(({ a, from, to }) => {
    const x = Math.cos((a * Math.PI) / 180), y = Math.sin((a * Math.PI) / 180);
    return `M${x * from} ${y * from}L${x * to} ${y * to}`;
  }).join("");
}
const SHORT_RAYS = rayLines(false);
const LONG_RAYS = rayLines(true);

/** The lit frame a used key leaves behind stands a little inside its place. */
const homeOf = (s: Spot): Spot => ({ x: s.x + 2, y: s.y + 4, w: s.w - 4, h: s.h - 3 });

function Star({ x, y, r, o }: { x: number; y: number; r: number; o: number }) {

  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r * 1.8} fill="url(#nex-glow)" opacity={0.6} />
      <path d={`M${x} ${y - r}L${x + 1.4} ${y - 1.2}L${x + r * 1.15} ${y}L${x + 1.4} ${y + 1.2}L${x} ${y + r}L${x - 1.4} ${y + 1.2}L${x - r * 1.15} ${y}L${x - 1.4} ${y - 1.2}Z`} fill="#fffdf0" />
    </g>
  );
}

const Glow = () => (
  <defs>
    <radialGradient id="nex-glow"><stop offset="0" stopColor="#ffeaa0" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd860" stopOpacity="0" /></radialGradient>
    <radialGradient id="nex-flash"><stop offset="0" stopColor="#fffdf0" stopOpacity="0.95" /><stop offset="0.5" stopColor="#ffe9a0" stopOpacity="0.45" /><stop offset="1" stopColor="#ffd860" stopOpacity="0" /></radialGradient>
    <linearGradient id="nex-tail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6b8" stopOpacity="0.9" /><stop offset="0.55" stopColor="#fff6c0" stopOpacity="0.85" /><stop offset="1" stopColor="#ffe27a" stopOpacity="0" /></linearGradient>
  </defs>
);

/** The win, over the board: the used keys leap to the plate, strike it, ring it, and land face up. */
export function ExactWin({ scene, keys, values, text }: { scene: ExactScene; keys: readonly number[]; values: readonly number[]; text: string }) {
  const p = useFinishClock("target")?.p ?? 1;
  const used = [...keys].sort((a, b) => (a % 3) - (b % 3) || a - b);
  const strike = p <= 0.3 ? 0 : p < 0.38 ? (p - 0.3) / 0.08 : Math.max(0, 1 - (p - 0.44) / 0.14);
  const rung = Math.max(0, Math.min(1, (p - 0.32) / 0.2));
  const bars = p < 0.5 ? 0 : Math.max(0, Math.min(1, (p - 0.5) / 0.06)) * Math.max(0, 1 - (p - 0.68) / 0.12);
  const low = scene.plate.y + scene.plate.h;
  const cx = scene.width / 2;
  const cy = scene.plate.y + scene.plate.h / 2;
  const board = span(p, 0.02, 0.2);
  const plaque = p > (used.length > 3 ? 0.08 : 0.29) && p < 0.52;
  const line = scene.line;
  return (
    <>
      <div className="nex-warm" style={{ top: low - 90, height: 330, opacity: board * (1 - span(p, 0.72, 0.95)) }} />
      <div className="nex-warm" data-low="" style={{ top: low - 70, height: 210, opacity: span(p, 0.3, 0.4) }} />
      {used.map((key) => (
        <span key={`home-${key}`} className="nex-home" style={{ ...place(homeOf(scene.keys[key]!)), opacity: p < 0.02 ? 0 : 1 - span(p, 0.78, 0.86) }} />
      ))}
      <svg className="nl-layer" width={scene.width} height={scene.height} aria-hidden="true">
        <Glow />
        <ellipse cx={cx} cy={cy + 6} rx={150} ry={62} fill="url(#nex-flash)" opacity={strike * 0.5} />
        {used.map((key, i) => {
          const at = leap(0.4, i, used.length, scene.keys[key]!, scene);
          const x = at.x + at.w / 2;
          return (
            <g key={key} opacity={strike}>
              {[-0.34, -0.23, 0, 0.23, 0.34].map((dx, j) => <path key={dx} d={`M${x + dx * at.w - 3.2} ${at.y + at.h}h6.4l-2.7 ${[128, 108, 160, 108, 128][j]}h-1z`} fill="url(#nex-tail)" />)}
              <ellipse cx={x} cy={low} rx={92} ry={64} fill="url(#nex-glow)" opacity={0.8} />
              <g transform={`translate(${x} ${low})`}>
                <path d={SHORT_RAYS} stroke="#ffeda0" strokeWidth="0.9" opacity="0.6" />
                <path d={LONG_RAYS} stroke="#ffeda0" strokeWidth="1.5" opacity="0.95" />
              </g>
            </g>
          );
        })}
        {[0, 1, 2].map((i) => {
          const g = Math.max(0, rung - i * 0.24) * 1.2;
          return <ellipse key={i} cx={cx} cy={cy} rx={98 + g * 112} ry={50 + g * 48} fill="none" stroke="#fff4b4" strokeWidth={1.5 + i * 0.5} pathLength={100} strokeDasharray="20 9 17 8 15 12 19 0" opacity={g > 0 && rung < 1 ? Math.min(1, (1 - rung) * 2.6) : 0} style={{ filter: "drop-shadow(0 0 3px #ffd860)" }} />;
        })}
        <g opacity={bars}><rect x={cx - 161} y={low + 2} width={322} height={16} fill="#ffe27c" opacity={0.55} style={{ filter: "blur(5px)" }} />{[2.5, 8.5, 14.5].map((dy) => <line key={dy} x1={cx - 161} x2={cx + 161} y1={low + dy} y2={low + dy} stroke="#ffd877" strokeWidth={2} />)}</g>
      </svg>
      {used.map((key, i) => {
        const home = scene.keys[key]!;
        const at = leap(p, i, used.length, home, scene);
        // Keep the key's layout fixed during flight. The number scales uniformly inside it.
        const sx = at.w / home.w, sy = at.h / home.h;
        const dx = at.x - home.x + (at.w - home.w) / 2;
        const dy = at.y - home.y + (at.h - home.h) / 2;
        const font = keyFont(values[key]!, scene.font.key, home.w);
        const fit = Math.min(0.55 + 0.45 * Math.min(1, sy), at.w / (font * String(values[key]).length * 0.66));
        return (
          <span key={key} className="nex-key" data-tone="win" data-loose={p > 0.02 && p < 0.8 ? "" : undefined}
            style={{ ...place(home), transform: `translate(${dx}px, ${dy}px) rotate(${at.turn}deg) scale(${sx}, ${sy})`, fontSize: font }}>
            <span style={{ transform: `scale(${fit / sx}, ${fit / sy})` }}>{values[key]}</span>
          </span>
        );
      })}
      {p > 0.8 ? used.map((key) => { const s = scene.keys[key]!; return <span key={`lit-${key}`} className="nex-lit" style={{ left: s.x + 23, top: s.y + 3, width: s.w - 46, opacity: span(p, 0.8, 0.92) }} />; }) : null}
      <svg className="nl-layer" width={scene.width} height={scene.height} aria-hidden="true">
        <Glow />
        {used.map((key, i) => { const at = leap(0.4, i, used.length, scene.keys[key]!, scene); return <Star key={key} x={at.x + 20} y={at.y + 15} r={17} o={strike} />; })}
        <Star x={scene.plate.x + scene.plate.w - 36} y={scene.plate.y + 7} r={14} o={Math.sin(span(p, 0.56, 0.82) * Math.PI)} />
        <Star x={scene.plate.x + 32} y={low - 5} r={13} o={span(p, 0.82, 0.94)} />
      </svg>
      <p className="nex-line" data-plaque={plaque ? "" : undefined} style={{ top: plaque ? scene.keys[0]!.y + scene.keys[0]!.h * 0.62 : line - 8 * (1 - span(p, 0.7, 0.9)) * board, fontSize: lineFont(text, scene.font.line, plaque ? scene.width - 60 : scene.width - 24) }}>{text}</p>
    </>
  );
}

/** The loss, over the board: the light runs along the used keys and stops, a cool reflection crosses, and the light goes. */
export function ExactLoss({ scene, keys, near }: { near: boolean; scene: ExactScene; keys: readonly number[] }) {
  const p = useFinishClock("target")?.p ?? 1;
  const [top, foot] = [[0, 1, 2], [3, 4, 5]].map((row) => row.filter((k) => keys.includes(k)));
  const run = span(p, 0.08, 0.5);
  // A close run catches a second reflection and leaves its route lit.
  const echo = near ? Math.sin(Math.PI * span(p, 0.55, 0.76)) : 0;
  const lights = 1 - (near ? 0.45 : 1) * span(p, 0.68, 0.86);
  const beam = p < 0.18 ? 0 : p < 0.5 ? span(p, 0.18, 0.5) : 1 - 0.88 * span(p, 0.6, 0.9);
  const rail = (row: number[], y: number, dim: number) => {
    if (!row.length) return null;
    const mid = (k: number) => scene.keys[k]!.x + scene.keys[k]!.w / 2;
    const from = mid(row[0]!);
    // The top row's light runs on to the plate's edge and stops short of the target; the second only joins its own keys.
    const to = dim < 1 ? mid(row[row.length - 1]!) : scene.keys[2]!.x + scene.keys[2]!.w - 24;
    const now = from + (to - from) * run;
    return (
      <g opacity={dim}>
        <g opacity={lights} style={{ filter: "drop-shadow(0 0 4px #4fe9c4) drop-shadow(0 0 11px #4fe9c4)" }}>
          <path d={`M${from} ${y + (dim === 1 ? 13 : 9)}V${y}H${now}`} fill="none" stroke="#6ff5d3" strokeWidth={2.4} />
          {row.slice(1).map((k) => (mid(k) <= now ? <path key={k} d={`M${mid(k)} ${y}v9`} stroke="#6ff5d3" strokeWidth={2.4} /> : null))}
        </g>
        {dim === 1 && lights > 0 ? <g opacity={lights}><ellipse cx={now} cy={y - 6} rx={34 + echo * 10} ry={38 + echo * 10} fill="url(#nex-glow)" opacity={0.75} /><path d={`M${now} ${y - 13}v-15`} stroke="#9ef5b8" strokeWidth={2.6} /><path d={`M${now} ${y - 13}v24M${now - 31} ${y}h60`} stroke="#fff8e0" strokeWidth={1.8} /></g> : null}
      </g>
    );
  };
  const marks = keys.map((k) => ({ k, s: scene.keys[k]!, o: (k < 3 ? 1 : 0.42) * span(p, 0.1, 0.25) }));
  return (
    <>
      <div className="nex-dusk" style={{ top: scene.keys[0]!.y, height: scene.signs[0]!.y - 5 - scene.keys[0]!.y, opacity: span(p, 0.1, 0.45) }} />
      <div className="nex-night" style={{ top: scene.signs[0]!.y - 5, opacity: span(p, 0.1, 0.45) }} />
      <div className="nex-beam" style={{ top: scene.line, opacity: beam }} />
      <svg className="nl-layer" width={scene.width} height={scene.height} aria-hidden="true">
        <Glow />
        {rail(foot!, scene.keys[3]!.y - 3, 0.5)}
        {rail(top!, scene.keys[0]!.y - 11, 1)}
        {marks.map(({ k, s, o }) => <rect key={k} x={s.x + s.w / 2 - 34.5} y={s.y + (k < 3 ? 14 : 11)} width={69} height={4} fill="#6ff5d3" opacity={o} style={{ filter: "drop-shadow(0 0 5px #4fe9c4)" }} />)}
      </svg>
    </>
  );
}

export const keyFont = (value: number, most: number, width: number): number => Math.min(most, (width - 14) / (String(value).length * 0.62));

/* -------------------------------------------------------------------------- */
/*  The answer reveal                                                          */
/* -------------------------------------------------------------------------- */

/** The reveal's target and the player's number, on the same brass and glass. */
export function RevealPlates({ target, yours, note, hit }: { target: number; yours: number | null; note: string; hit: boolean }) {
  const face = (label: string, value: ReactNode, long: number, extra: ReactNode, gold: boolean) => (
    <div className="nex-plate nex-rv-plate">
      <span className="nex-glass" data-gold={gold ? "" : undefined} />
      <span className="nex-rv-label">{label}</span>
      <b style={{ fontSize: Math.min(40, 190 / Math.max(3, long)) }} data-gold={gold ? "" : undefined}>{value}</b>
      {extra}
    </div>
  );
  return (
    <div className="nex-rv">
      {face("Target", target, String(target).length, null, hit)}
      {face("Your number", yours ?? "–", String(yours ?? "").length, <span className="nex-rv-note">{note}</span>, hit)}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  The performance box: struck brass                                          */
/* -------------------------------------------------------------------------- */

const BODY = "M77 2H225L241 16V56L252 67H286L300 82V265L284 279H16L0 265V82L14 67H48L60 56V16Z";
const LINE = "M81 9H221L233 19V60L249 74H280L291 85V260L279 270H21L9 260V85L20 74H51L67 60V19Z";

/** A brass plate rises from the keys and the press stamps each line into it. */
export function ExactBox() {
  const box = usePerformanceBox();
  return (
    <div className="neb" data-still={box.still ? "" : undefined}>
      <svg viewBox="0 0 300 284" width={300} height={284} aria-hidden="true">
        <defs>
          <linearGradient id="neb-face" x1="0" x2="1" y2="0.12"><stop offset="0" stopColor="#efc870" /><stop offset="0.14" stopColor="#e5b558" /><stop offset="0.36" stopColor="#f4cb74" /><stop offset="0.56" stopColor="#f7d690" /><stop offset="0.76" stopColor="#d99f42" /><stop offset="0.88" stopColor="#e2ae54" /><stop offset="1" stopColor="#efc26a" /></linearGradient>
          <linearGradient id="neb-side"><stop offset="0" stopColor="#a8712c" /><stop offset="0.22" stopColor="#c5832f" /><stop offset="0.6" stopColor="#6b4210" /><stop offset="1" stopColor="#9a6424" /></linearGradient>
          <radialGradient id="neb-screw" cx="0.38" cy="0.32"><stop offset="0" stopColor="#f3c98a" /><stop offset="1" stopColor="#b5773a" /></radialGradient>
          <linearGradient id="neb-edge" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9ad" /><stop offset="0.45" stopColor="#c8903a" /><stop offset="0.6" stopColor="#8b5a1a" /><stop offset="0.8" stopColor="#d39a42" /><stop offset="1" stopColor="#7c4d14" /></linearGradient>
          <pattern id="neb-grain" width="60" height="2.6" patternUnits="userSpaceOnUse"><rect width="60" height="0.8" fill="#fff3c8" opacity="0.13" /></pattern>
        </defs>
        <path d={BODY} transform="translate(0 6)" fill="url(#neb-side)" />
        <path d={BODY} fill="url(#neb-edge)" />
        <path d={BODY} fill="none" stroke="#fff0bd" strokeWidth={1.2} transform="translate(150 140) scale(0.994) translate(-150 -140)" />
        <path d={BODY} fill="#8a5420" transform="translate(150 140) scale(0.98 0.978) translate(-150 -140)" />
        <path d={BODY} fill="url(#neb-face)" transform="translate(150 140) scale(0.968 0.965) translate(-150 -140)" />
        <path d={BODY} fill="url(#neb-grain)" />
        <path d={LINE} fill="none" stroke="#a87432" strokeWidth={1.3} />
        <path d={LINE} fill="none" stroke="#ffeab2" strokeWidth={1} transform="translate(0 1.2)" opacity={0.75} />
        {[[17, 87], [283, 87], [17, 262], [283, 262]].map(([x, y]) => (
          <g key={`${x}-${y}`}><circle cx={x} cy={y} r={5} fill="url(#neb-screw)" stroke="#6f4a26" strokeWidth={1.2} /><path d={`M${x! - 3.4} ${y! + 2.2}L${x! + 3.4} ${y! - 2.2}`} stroke="#5b330c" strokeWidth={1.4} /></g>
        ))}
        {[73, 217].map((x) => [49.5, 54, 58.5].map((y) => <path key={`${x}-${y}`} d={`M${x} ${y}h11`} stroke="#9c6a22" strokeWidth={1.3} />))}
      </svg>
      <span className="neb-label">Round score</span>
      <b className="neb-score" data-long={scoreLength(box.score)}>{box.score.text}</b>
      <ul data-count={box.parts.length}>
        {box.parts.map((part, i) => <li key={part.name} style={{ "--i": i } as CSSProperties}><span>{part.name}</span><b>{part.text}</b></li>)}
      </ul>
      <p data-long={lineLength(box.line)}>{box.line}</p>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}
