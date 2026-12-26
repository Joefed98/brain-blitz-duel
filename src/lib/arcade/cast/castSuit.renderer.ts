/**
 * The cast's suits on the Captain's own drawings (Dec 2026; display only). Each suit is a picture of the signed armour in one
 * of his poses (scripts/three-art/cast), fetched when first wanted. `dress` lays it on a picture of him that is already
 * drawn: every pixel keeps its opacity and its brightness and takes only the suit's colour, so the outline, the dark edge, the
 * light and the glow stay exactly his. Until a suit has arrived he is drawn as himself.
 */
import { CAST, CAST_GAMES, characterNow, suited, lumaOf, type CharacterId } from "./cast";
import { CAST_SHEETS } from "./castSheets.data";
import { CAST_SUITS } from "./castSuits.data";
import { flatSheet } from "../flatSheet";

export interface Suit {
  who: CharacterId;
  image: CanvasImageSource;
  /** Where the picture lies, in the drawing's own pixels. */
  box: readonly [number, number, number, number];
}
type Row = readonly [string, number, number, number, number];
const suits = new Map<string, Suit | HTMLImageElement | null>();

/** A character's suit for one of the Captain's drawings (its phone and its large one share it), or null until it is here. */
export function suitFor(drawing: string, who: CharacterId | null = characterNow()): Suit | null {
  if (!who) return null;
  const view = drawing.replace(/Large$/, "");
  const key = `${who}/${view}`;
  let s = suits.get(key);
  if (s === undefined) {
    const row = (CAST_SUITS[who] as Readonly<Record<string, Row>>)[view];
    if (!row || typeof Image === "undefined") return null;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => suits.set(key, { who, image, box: [row[1], row[2], row[3], row[4]] });
    image.onerror = () => suits.set(key, null);
    image.src = `/captain/cast/${key}.webp?v=${row[0]}`;
    suits.set(key, (s = image));
  }
  return s && "box" in s ? s : null;
}

/** Asks for the suits a game's drawings need, so he is dressed by the first frame. */
export function loadSuits(game: string, who: CharacterId | null): void {
  if (!who) return;
  for (const view of CAST_GAMES[game] ?? []) suitFor(view, who);
  castSheet(game, who);
}

/** A flat view's own cuts of a 3D game's figure with this character in his place (scripts/shots/flat-cuts.ts --cast), or null until here. */
export function castSheet(game: string, who: CharacterId): HTMLCanvasElement | null {
  const url = (CAST_SHEETS as Readonly<Record<string, Readonly<Partial<Record<CharacterId, string>>>>>)[game]?.[who];
  return url ? flatSheet(url) : null;
}

/** Lays colours (`lay` paints them on a clear canvas the same size) on a finished picture, at the picture's own opacity and brightness. */
export function recolour(picture: CanvasRenderingContext2D, who: CharacterId, lay: (g: CanvasRenderingContext2D) => void): void {
  const { width: w, height: h } = picture.canvas;
  if (!w || !h) return;
  const over = document.createElement("canvas");
  over.width = w;
  over.height = h;
  const g = over.getContext("2d", { willReadFrequently: true });
  if (!g) return;
  g.imageSmoothingQuality = "high";
  lay(g);
  const his = picture.getImageData(0, 0, w, h);
  const [a, s] = [his.data, g.getImageData(0, 0, w, h).data];
  const light = CAST[who].light;
  const suit: [number, number, number] = [0, 0, 0];
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3] || !s[i + 3]) continue;
    [suit[0], suit[1], suit[2]] = [s[i]!, s[i + 1]!, s[i + 2]!];
    suited(lumaOf(a[i]!, a[i + 1]!, a[i + 2]!), suit, light, out);
    [a[i], a[i + 1], a[i + 2]] = out;
  }
  picture.putImageData(his, 0, 0);
}

/**
 * Dresses a picture of one of his drawings: `scale` its pixels to one of the drawing's, whose origin lies at (`ox`, `oy`) of
 * those. The suit's nearest colour carries on past its picture's edge, so the glow round him is all of one light.
 */
export function dress(picture: CanvasRenderingContext2D, suit: Suit, scale: number, ox: number, oy: number): void {
  const [x0, y0, x1, y1] = suit.box;
  recolour(picture, suit.who, (g) => {
    const [r, gr, b] = CAST[suit.who].light;
    g.fillStyle = `rgb(${r},${gr},${b})`;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.drawImage(suit.image, x0 + ox, y0 + oy, x1 - x0, y1 - y0);
  });
}

const sheets = new WeakMap<HTMLCanvasElement, Map<CharacterId, HTMLCanvasElement>>();
/** A baked sheet of him (a flat view's cuts) with a character's own colours of the same cuts laid on it; made once. */
export function dressSheet(his: HTMLCanvasElement, colours: HTMLCanvasElement | null, who: CharacterId): HTMLCanvasElement {
  if (!colours) return his;
  let made = sheets.get(his);
  if (!made) sheets.set(his, (made = new Map()));
  let c = made.get(who);
  if (!c) {
    c = document.createElement("canvas");
    c.width = his.width;
    c.height = his.height;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return his;
    g.drawImage(his, 0, 0);
    recolour(g, who, (q) => q.drawImage(colours, 0, 0, his.width, his.height));
    made.set(who, c);
  }
  return c;
}
