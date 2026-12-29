/** Parts more than one moment draws: the line-up, a round's lamps, the fade to the round's intro. */
import { type Env, type Light, type Tick, clamp } from "../engine";
import { P } from "../pieces";

/** Where each player stands once they are all on: rows of four, on the floor line. */
export function lineUp(e: Env, n: number, floorY: number) {
  const cols = n <= 4 ? n : 4, rows = Math.ceil(n / cols), gap = 8;
  const w = Math.min(108, (e.W - 28 - gap * (cols - 1)) / cols);
  const h = rows > 2 ? (e.H < 700 ? 70 : 88) : e.H < 700 ? 96 : 112;
  const top = floorY + 12 - rows * (h + 8);
  return {
    w,
    h,
    rows,
    at: (i: number) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      return { x: e.W / 2 + ((i % cols) - (inRow - 1) / 2) * (w + gap), y: top + row * (h + 8) + h / 2 + 4, row };
    },
  };
}

/** One lamp a round along the top, whatever the count (3 to 12). */
export const lampX = (W: number, i: number, count: number) => W * (0.105 + (count > 1 ? (0.79 / (count - 1)) * i : 0.395));
const lampW = (W: number, count: number) => (W * 0.79 * 0.665) / Math.max(1, count - 1);
export const Lamps = ({ W, count }: { W: number; count: number }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <P key={i} k={`lamp${i}`} w={Math.min(W * 0.2, lampW(W, count))} h={7} className="mstage-lamp" />
    ))}
  </>
);
export const lamps = (put: Tick["put"], W: number, y: number, count: number, lit: (i: number) => number, o = 1) => {
  for (let i = 0; i < count; i++) put(`lamp${i}`, { x: lampX(W, i, count), y, sk: -18, o: o * (0.12 + 0.88 * clamp(lit(i))) });
};
/** Where the round's marks hang on every screen that has them: one place, so the room feels like one place. */
export const MARKS = 0.055;
/** Where the lamps hang: the signed height, or just under a phone's notch. */
export const lampY = (e: Env, at: number) => Math.max(e.H * at, e.top + 12);

/**
 * The hall every moment stands on (signed round 2, 25 Dec 2026): `up` how much brighter than the scene's own light,
 * `soft` how much of its beams is left, `tone` the colour pooled on the wall. The air is nearly clear.
 */
export function onStage(l: Light, { up = 1, soft = 1, tone, toneI, stage = 1 }: { up?: number; soft?: number; tone?: string; toneI?: number; stage?: number }): Light {
  l.stage = stage;
  l.haze = 0.25;
  l.dim = Math.min(1, l.dim * up);
  for (const b of l.beams) b.i *= soft;
  if (tone) l.tone = tone;
  if (toneI !== undefined) l.toneI = toneI;
  return l;
}
/** How lit a card stands: never in the dark, never washed out. */
export const cardLight = (br: number, most: number, least = 1): number => clamp(br, least, most);

/** The intro opens on black with its category's colour at the top and bottom edges: every title ends there. */
export const toIntro = (l: Light, e: Env, k: number, c: string) => {
  l.glows.push(
    { x: e.W / 2, y: -10, rx: e.W * 0.95, ry: e.H * 0.2, c, i: 0.34 * k },
    { x: e.W / 2, y: e.H + 10, rx: e.W * 0.95, ry: e.H * 0.2, c, i: 0.34 * k },
  );
};
