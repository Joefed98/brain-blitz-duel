/**
 * Captain Joulz's run cycle from the stage 12 A1 rig (stage 12 N3, 5 Dec 2026; display only): the eight frames of
 * `public/identity/captain-rig/run.webp` (120 × 160 each, rendered by scripts/identity-art/captain_rig.py), which
 * Roofbound's runner draws inside its collision box on the live revisions (flipArt.renderer.ts).
 *
 * Asked for the first time a renderer wants it and drawn once it has arrived: until then `captainRunSheet` answers null
 * and the renderer draws its own code figure. Where there is no `Image` (a check in Bun, a worker) it is always null, so
 * the code figure is what is drawn there and pixel digests recorded before this are unchanged. Nothing here is read by a
 * sim, a grader or the server.
 */

/** The sheet's content hash (sha256, first 10), so a re-render reaches phones past their cache. */
const RUN_SHEET_HASH = "99eb77be68";
export const CAPTAIN_RUN_FRAMES = 8;
export const CAPTAIN_RUN_FRAME_W = 120;
export const CAPTAIN_RUN_FRAME_H = 160;
/**
 * The figure's box over all eight frames (cape, every faint edge pixel and the stride's bob included), in frame px:
 * x 9–100, y 35–158, the lowest sole at 158 (art-check measures the sheet against it).
 */
export const CAPTAIN_RUN_BOX = { x0: 9, y0: 35, x1: 100, y1: 158 } as const;

/**
 * Where a frame of the run is drawn in a runner box (half-width `half`, height `h`) centred on (0, 0), feet on the box's
 * floor: the figure's box scaled uniformly to the largest size inside the box, so nothing is drawn outside it
 * (art-check proves it on the live box). `sx…sh` is the source rectangle in the sheet.
 */
export function captainRunPlacement(frame: number, half: number, h: number): { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number } {
  const b = CAPTAIN_RUN_BOX;
  const sw = b.x1 - b.x0;
  const sh = b.y1 - b.y0;
  const scale = Math.min((half * 2) / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const f = ((frame % CAPTAIN_RUN_FRAMES) + CAPTAIN_RUN_FRAMES) % CAPTAIN_RUN_FRAMES;
  return { sx: f * CAPTAIN_RUN_FRAME_W + b.x0, sy: b.y0, sw, sh, dx: -dw / 2, dy: h / 2 - dh, dw, dh };
}

let sheet: HTMLImageElement | null | undefined;

/** The run sheet once loaded, else null (and its load is started). */
export function captainRunSheet(): HTMLImageElement | null {
  if (sheet === undefined) {
    if (typeof Image === "undefined") {
      sheet = null;
      return null;
    }
    const img = new Image();
    img.decoding = "async";
    img.onerror = () => {
      sheet = null;
    };
    img.src = `/identity/captain-rig/run.webp?v=${RUN_SHEET_HASH}`;
    sheet = img;
    return null;
  }
  return sheet && sheet.complete && sheet.naturalWidth > 0 ? sheet : null;
}

/** Scripts only (shots in Bun): hand the sheet in directly. The app never calls this. */
export function setCaptainRunSheetForShots(img: { width: number; height: number }): void {
  const el = img as unknown as HTMLImageElement;
  if (el.naturalWidth === undefined) Object.defineProperty(el, "naturalWidth", { value: img.width });
  if (el.complete === undefined) Object.defineProperty(el, "complete", { value: true });
  sheet = el;
}
