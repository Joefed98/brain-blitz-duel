/**
 * Captain Joulz's landing pictures for the final round, kept off the page until they are wanted: downloaded at low
 * priority in the round before the final, unpacked on that round's results, let go once the final's title has gone. Whether
 * he appears is decided once, when the title begins (`captainNow`); nothing waits for him and nothing retries in a match.
 */
import { canvasRatio } from "@/lib/battery";

import { CAPTAIN_LANDING, CAPTAIN_SIZE, CAPTAIN_STILLS, type CaptainArt } from "./captainSheet.data";

export interface CaptainSheet {
  /** Picture `f` in a square of `size` CSS px, lit by `br` (1: as it is). */
  draw(c: HTMLCanvasElement, f: number, size: number, br: number): void;
}

let art: CaptainArt = CAPTAIN_LANDING;
let bytes: Promise<Blob> | null = null;
let sheet: ImageBitmap | HTMLImageElement | null = null;
let unpacking: Promise<void> | null = null;

/** Downloads the sheet (still packed); `stills`: only the three pictures Reduce Motion shows. */
export function fetchCaptain(stills = false): Promise<Blob> {
  if (!bytes) art = stills ? CAPTAIN_STILLS : CAPTAIN_LANDING;
  bytes ??= fetch(art.url, { priority: "low" } as RequestInit).then((r) => {
    if (!r.ok) throw new Error(`captain ${r.status}`);
    return r.blob();
  });
  return bytes;
}
/** Unpacks it, ready to draw. Rejects when it couldn't be had. */
export function unpackCaptain(stills = false): Promise<void> {
  unpacking ??= fetchCaptain(stills).then(async (blob) => {
    if (typeof createImageBitmap === "function") sheet = await createImageBitmap(blob);
    else {
      const img = new Image();
      img.src = URL.createObjectURL(blob);
      await img.decode();
      sheet = img;
    }
  });
  return unpacking;
}
export function dropCaptain(): void {
  if (sheet && "close" in sheet) sheet.close();
  sheet = null;
  unpacking = null;
  bytes = null;
}

const drawer: CaptainSheet = {
  draw(c, f, size, br) {
    const at = art.frames[f];
    const px = Math.round(size * Math.min(canvasRatio(), CAPTAIN_SIZE / size));
    if (c.width !== px) c.width = c.height = px;
    const g = c.getContext("2d")!;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, px, px);
    if (!sheet || !at || !at[2]) return;
    const k = px / CAPTAIN_SIZE, [sx, sy, w, h, dx, dy] = at;
    g.drawImage(sheet, sx, sy, w, h, dx * k, dy * k, w * k, h * k);
    if (Math.abs(br - 1) < 0.01) return;
    // Lit less: black over him. Lit more: his own picture added to itself.
    if (br < 1) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(0,0,0,${1 - br})`;
      g.fillRect(0, 0, px, px);
    } else {
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = Math.min(1, br - 1);
      g.drawImage(sheet, sx, sy, w, h, dx * k, dy * k, w * k, h * k);
      g.globalAlpha = 1;
    }
  },
};
/** The Captain, if he is ready this instant. */
export const captainNow = (): CaptainSheet | null => (sheet ? drawer : null);
