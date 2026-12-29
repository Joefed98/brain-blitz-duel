/**
 * Players' cards as pictures (BUILD-NOTES 6): a live card is some eighty elements, and sixteen of them walking on with
 * their reflections is more than a slow phone can lay out in a frame. In a room of three or more each card is painted
 * once, in the lobby, one at a time while the phone has nothing else to do; the moments then only move the pictures.
 * They are painted as the stage lights them (`lit`), so the lift costs nothing while they move.
 * A card whose picture isn't ready when its moment opens is drawn live, as it always was.
 */
import { paintCard, paintStep, type CardPlayer } from "@/design/identity/card";
import { canvasRatio } from "@/lib/battery";

import type { MomentSeat } from "./pieces";

export interface CardPicture {
  src: string;
  /** Its reflection, faded as the floor fades it: only the part that shows. */
  under: string;
  underH: number;
}
/** How much of a card its floor shows, and how far down it has gone (stage.css's masks for the live ones). */
const UNDER = { full: 0.42, step: 0.55 } as const;
export type PictureKind = keyof typeof UNDER;

const pictures = new Map<string, CardPicture | null>();
const kept: HTMLImageElement[] = [];
const keyOf = (seat: MomentSeat, kind: PictureKind, w: number, h: number) => JSON.stringify([kind, Math.round(w * 10), Math.round(h * 10), kind === "step" || seat.card.kind !== "card" ? seat.c : "", seat.card]);

/** The picture of this card at this size, if it is ready. */
export const pictureOf = (seat: MomentSeat, kind: PictureKind, w: number, h: number): CardPicture | null => (pictures.size ? (pictures.get(keyOf(seat, kind, w, h)) ?? null) : null);

/** A guest's chosen icon is drawn by its own component: that card stays live (it has no art, so it is light). */
const paintable = (card: CardPlayer) => !(card.kind === "guest" && card.guestIcon);

async function urlOf(c: HTMLCanvasElement): Promise<string> {
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/webp", 0.92));
  if (!blob) throw new Error("no picture");
  const url = URL.createObjectURL(blob), img = new Image();
  img.src = url;
  await img.decode();
  // Held, so it stays decoded.
  kept.push(img);
  return url;
}

export async function makePicture(seat: MomentSeat, kind: PictureKind, w: number, h: number, maxPx = 1e4): Promise<void> {
  const key = keyOf(seat, kind, w, h);
  if (pictures.has(key) || !paintable(seat.card)) return;
  pictures.set(key, null);
  try {
    const k = Math.min(canvasRatio(), maxPx / w), c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    if (kind === "full") {
      // paintCard has no full card under 240 px wide: on a low-density screen it is laid out at 240 and drawn smaller.
      const up = Math.max(1, 241 / c.width);
      ctx.scale(1 / up, 1 / up);
      await paintCard(ctx, seat.card, { x: 0, y: 0, w: c.width * up, h: c.height * up }, { size: "full", ref: 240, lit: seat.c });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    else await paintStep(ctx, seat.card, w, h, seat.c, c.width / w);
    const r = document.createElement("canvas"), part = UNDER[kind], g = r.getContext("2d")!;
    r.width = c.width;
    r.height = Math.round(c.height * part);
    g.translate(0, c.height);
    g.scale(1, -1);
    g.drawImage(c, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const fall = g.createLinearGradient(0, 0, 0, r.height);
    fall.addColorStop(0, "#000");
    fall.addColorStop(1, "transparent");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = fall;
    g.fillRect(0, 0, r.width, r.height);
    pictures.set(key, { src: await urlOf(c), under: await urlOf(r), underH: h * part });
  } catch {
    // Drawn live instead; not tried again for this card.
  }
}

/** The room is over with them. */
export function dropPictures(): void {
  for (const p of pictures.values())
    if (p) {
      URL.revokeObjectURL(p.src);
      URL.revokeObjectURL(p.under);
    }
  pictures.clear();
  kept.length = 0;
}
