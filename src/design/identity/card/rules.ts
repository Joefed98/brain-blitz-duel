/**
 * The player card's rules (stage 6, approved by Joe on 30 Nov 2026, gallery version 3): the three sizes, which layers
 * each draws, the accent each frame's metal sets, and the focus crop that fits a card art to any window without
 * stretching it. Pure: the components (PlayerCards.tsx), player-card-check and card-art-fit-check all read these.
 */
import { CARD_ART_FOCUS } from "./cardArtFocus.data";
import { FRAME_WINDOWS } from "./frameWindows.data";

/** The card arts are drawn on a 300 × 112 box; the full card is 320 × 480 card units, the mini card 300 × 112. */
export const ART_W = 300;
export const ART_H = 112;
export const FULL_W = 320;
export const FULL_H = 480;
export const MINI_W = 300;
export const MINI_H = 112;

/** The mini card's heights (stage 8 puts it in slots from 40 to 150 px tall). */
export const MINI_MIN_PX = 40;
export const MINI_MAX_PX = 150;
/** The heights the checks and shots draw it at. */
export const MINI_HEIGHTS = [40, 56, 72, 96, 112, 150] as const;
/** The full card's widths: 240 up to 343 (a 375 phone less its 16 px gutters). */
export const FULL_MIN_PX = 240;
export const FULL_MAX_PX = 343;

export interface MiniLayers {
  /** The chosen Title line and the tier pill: 96 px and taller. */
  title: boolean;
  pill: boolean;
  /**
   * The signature (mastery) line, with its crown: 96 px and taller. Below that it can't be read whole beside the name and
   * emblem (a 72 px card leaves about 90 px for text: "Gridlock master" alone needs about 92 px at 12 px), and nothing on
   * the card is cut off (Joe, 30 Nov 2026), the name included (4 Dec 2026: names shrink or take two lines).
   */
  signature: boolean;
  crown: boolean;
  /** The tier emblem: 56 px and taller (below that the name takes its room, so a 16-character name fits on two lines). */
  emblem: boolean;
  /** How many showcase pins: 2 from 112 px, 1 from 96 px, none below (Joe, 30 Nov 2026). */
  pins: 0 | 1 | 2;
}

/** The mini card's text sizes in px at a height (card.css draws exactly these: font sizes, line heights, the pill's box). */
export function miniText(heightPx: number) {
  const u = heightPx / MINI_H;
  const name = Math.max(13, 19 * u);
  const line = Math.max(12, 11.5 * u);
  const pillFont = Math.max(12, 11 * u);
  return {
    u,
    nameLine: name * 1.1,
    line: line * 1.2,
    // The pill: its line, 2 units of padding above and below, a 1 px edge each side, 2 units of margin above.
    pill: pillFont * 1.2 + 4 * u + 2 + 2 * u,
  };
}

/**
 * The layers a mini card draws at a height, in a frame. From the height: the Title line, signature line and pill from
 * 96 px. Then, so nothing is ever cut off (Joe, 30 Nov 2026), lines drop until the stack fits the frame's content box
 * (inside its bars and clear of its plates and tabs): the Title line first, then the pill. A frame with a tall plate
 * (Top 500's crest) shows fewer lines at the same height.
 */
export function miniLayers(heightPx: number, frame = "frame.plain", nameLines: 1 | 2 = 1): MiniLayers {
  const tall = heightPx >= 96;
  const layers: MiniLayers = { title: tall, pill: tall, signature: tall, crown: tall, emblem: heightPx >= 56, pins: heightPx >= 112 ? 2 : tall ? 1 : 0 };
  const [ct, , cb] = frameContent(frame);
  const t = miniText(heightPx);
  const room = heightPx - (ct + cb) * t.u;
  // A name on two lines takes a second line (FitName reports it after the first layout).
  const need = () => t.nameLine * nameLines + (layers.title ? t.line : 0) + (layers.signature ? t.line : 0) + (layers.pill ? t.pill : 0);
  if (need() > room) layers.title = false;
  if (need() > room) layers.pill = false;
  if (need() > room) layers.signature = layers.crown = false;
  return layers;
}

export const miniWidthFor = (heightPx: number): number => Math.round((heightPx * MINI_W) / MINI_H);

/** Which card a box holds (stage 6 PR 9, stage 8's hand-off), and its size in px. */
export type CardFit = { size: "full" | "mini"; width: number; height: number } | { size: "none"; width: 0; height: 0 };

/**
 * The card a box holds: of the full card (portrait, at least FULL_MIN_PX wide, up to FULL_MAX_PX) and the mini card
 * (landscape, 40 px tall at the least, up to MINI_MAX_PX), the one that fits and covers more of the box; none where
 * neither fits (a box under 40 px tall or 107 px wide: a chip or disc belongs there). `unbounded` lifts the screens'
 * upper limits (a share canvas may hold a larger card; paintCard lays it out at the largest screen size, then scales it).
 * `size` asks for one card; it is still refused where that card can't fit.
 */
export function cardForBox(width: number, height: number, opts: { unbounded?: boolean; size?: "full" | "mini" | undefined } = {}): CardFit {
  // Half a pixel of slack: a card drawn at a rounded size (miniWidthFor) still fits the box it was measured for.
  const fullW = Math.floor(Math.min(width, ((height + 0.5) * FULL_W) / FULL_H, opts.unbounded ? Infinity : FULL_MAX_PX));
  const full: CardFit | null = opts.size !== "mini" && fullW >= FULL_MIN_PX ? { size: "full", width: fullW, height: Math.min(Math.floor(height), Math.round((fullW * FULL_H) / FULL_W)) } : null;
  const miniH = Math.floor(Math.min(height, ((width + 0.5) * MINI_H) / MINI_W, opts.unbounded ? Infinity : MINI_MAX_PX));
  const mini: CardFit | null = opts.size !== "full" && miniH >= MINI_MIN_PX ? { size: "mini", width: Math.min(Math.floor(width), Math.round((miniH * MINI_W) / MINI_H)), height: miniH } : null;
  if (full && mini) return full.width * full.height >= mini.width * mini.height ? full : mini;
  return full ?? mini ?? { size: "none", width: 0, height: 0 };
}

/** The tier pill's label while the tier names are under review (Joe, 30 Nov 2026): "Tier 1" … "Tier 7". */
export const TIER_ORDER = ["spark", "charge", "volt", "surge", "storm", "lightning", "top500"] as const;
export function tierLabel(tier: string): string | null {
  const i = (TIER_ORDER as readonly string[]).indexOf(tier);
  return i < 0 ? null : `Tier ${i + 1}`;
}

/** The accent families: one per card, set by its frame's metal. */
export type Tone = "gold" | "steel" | "platinum" | "bronze" | "violet" | "neutral";
export const FRAME_TONE: Record<string, Tone> = {
  "frame.plain": "neutral",
  "frame.bronze": "bronze",
  "frame.silver": "steel",
  "frame.gold": "gold",
  "frame.obsidian": "steel",
  "frame.diamond": "platinum",
  "frame.founding": "gold",
  "frame.top-500": "gold",
  "frame.neon-circuit": "platinum",
  "frame.s1-spark": "bronze",
  "frame.s1-charge": "steel",
  "frame.s1-volt": "gold",
  "frame.s1-surge": "platinum",
  "frame.s1-storm": "violet",
  "frame.s1-lightning": "gold",
  "frame.s1-top-500": "gold",
  "frame.championship": "gold",
  "frame.supporter": "gold",
  "frame.firebird": "bronze",
};
export const toneOf = (frame: string): Tone => FRAME_TONE[frame] ?? "neutral";

/** A frame's inner window in card units (top, right, bottom, left): inside its bars; the card art is clipped to it. Measured by bun scripts/card-frame-windows.ts. */
export function frameWindow(frame: string): readonly [number, number, number, number] {
  return (FRAME_WINDOWS[frame] ?? FRAME_WINDOWS["frame.plain"]!).art;
}

/** Where the mini card's avatar, text and pins may sit: inside the bars and clear of the frame's plates and tabs. */
export function frameContent(frame: string): readonly [number, number, number, number] {
  const [t, r, b, l] = (FRAME_WINDOWS[frame] ?? FRAME_WINDOWS["frame.plain"]!).content;
  return [t + 2, Math.max(18, r + 6), b + 2, Math.max(18, l + 6)];
}

/**
 * The full card's frame window (card units). Until PR 2's portrait renders the full card draws a stand-in rule in the
 * frame's metal, inside this inset.
 */
export const FULL_WINDOW_INSET = 9;

export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
  /** How many times the art is enlarged to fill the window (1 = the art's own scale in card units). */
  scale: number;
}

/**
 * The focus crop: the window's own shape (windowW × windowH, card units) cut out of the 300 × 112 art round the art's
 * focus point, at one scale (never stretched or squashed), moved back inside the art where the focus sits near an edge.
 */
export function cropFor(artId: string, windowW: number, windowH: number): Crop {
  const focus = CARD_ART_FOCUS[artId] ?? { x: 0.5, y: 0.5 };
  const shape = windowW / windowH;
  let w: number, h: number;
  if (shape < ART_W / ART_H) {
    h = ART_H;
    w = ART_H * shape;
  } else {
    w = ART_W;
    h = ART_W / shape;
  }
  const x = Math.min(Math.max(focus.x * ART_W - w / 2, 0), ART_W - w);
  const y = Math.min(Math.max(focus.y * ART_H - h / 2, 0), ART_H - h);
  return { x, y, w, h, scale: windowH / h };
}

/** Whether an art takes the mini card's deeper fade (a bright art; cardArtFocus.data.ts). */
export const deepFade = (artId: string): boolean => Boolean(CARD_ART_FOCUS[artId]?.deep);

/** A game's constellation: three stars (Easy, Normal, Hard) and the Expert crown. */
export type Constellation = readonly [boolean, boolean, boolean, boolean];
