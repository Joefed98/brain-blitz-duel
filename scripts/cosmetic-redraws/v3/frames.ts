/**
 * The third pass's frames (stage 12 A2, Joe's approval of 4 Dec 2026): every frame rendered on the studio by
 * scripts/identity-art/frame_build.py (public/cosmetics/redrawn/frame4.<id>.webp), laid over the card in the second
 * pass's box (a 10-unit margin for the shadow and ornaments), each band concentric with the card's own corner. No glow
 * and no sparkle; the second pass's twinkles and glints are gone. Live words stay on the plaques that carry a player's
 * own number or the title (Founding, Championship), drawn on the full card only; Top 500's words are raised gold in its
 * render, and it alone has a slow light sweep across its gold (Joe: rare and extremely special), still under
 * prefers-reduced-motion and Battery saver.
 *
 * Plain, Gold, Diamond and Neon Circuit draw this art behind their switches (on); the withdrawn frames' switches stay
 * off until A4 brings them back.
 */
import { STRIP_CSS } from "../v2/compose";

const CHAMPAGNE = "#F3DDA6";
const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;

export interface V3Frame {
  /** Live words on the frame's plaque, drawn on the full card only: [text, x, y, size, colour]. `{{founder}}` = the player's number. */
  plaque?: readonly [string, number, number, number, string][];
  /** A slow light sweep across the frame's metal (masked to the render). */
  sweep?: boolean;
}

export const V3_FRAMES: Record<string, V3Frame> = {
  "frame.plain": {},
  "frame.gold": {},
  "frame.diamond": {},
  "frame.neon-circuit": {},
  "frame.founding": { plaque: [["FOUNDER {{founder}}", 150, 104.5, 6.4, CHAMPAGNE]] },
  "frame.top-500": { sweep: true },
  "frame.championship": { plaque: [["CHAMPION", 150, 105, 6.6, "#EEF2FF"]] },
  "frame.s1-spark": {},
  "frame.s1-charge": {},
  "frame.s1-volt": {},
  "frame.s1-surge": {},
  "frame.s1-storm": {},
  "frame.s1-lightning": {},
  "frame.s1-top-500": {},
};

export const v3FramePiece = (id: string) => `frame4.${id.replace(/^frame\./, "")}`;

export function v3FrameMarkup(id: string, d: V3Frame): string {
  const p = "{{p}}";
  const img = `<image href="${IMG(v3FramePiece(id))}" x="-10" y="-10" width="320" height="132"></image>`;
  const sweep = d.sweep
    ? `<defs><mask id="${p}f3m" style="mask-type: alpha">${img}</mask><linearGradient id="${p}f3s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF6E0" stop-opacity="0"></stop><stop offset="0.5" stop-color="#FFF6E0" stop-opacity="0.55"></stop><stop offset="1" stop-color="#FFF6E0" stop-opacity="0"></stop></linearGradient></defs><g mask="url(#${p}f3m)"><g class="rd3-fsweep"><rect x="-60" y="-20" width="44" height="160" fill="url(#${p}f3s)" transform="skewX(-20)"></rect></g></g>`
    : "";
  const plaque = (d.plaque ?? [])
    .map(
      ([t, x, y, size, colour]) =>
        `<text class="pc-full-only" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Archivo, system-ui, sans-serif" font-weight="800" font-size="${size}" letter-spacing="0.08em" fill="${colour}">${t}</text>`,
    )
    .join("");
  return img + sweep + plaque;
}

export function v3FrameCss(d: V3Frame): string {
  return [
    STRIP_CSS,
    d.sweep
      ? `.pcard .rd3-fsweep{animation:pc-rd3FSweep 5.6s ease-in-out infinite}@keyframes pc-rd3FSweep{0%,20%{transform:translateX(0)}70%,100%{transform:translateX(440px)}}@media (prefers-reduced-motion: reduce){.pcard .rd3-fsweep{animation:none;opacity:0}}html[data-battery-saver] .pcard .rd3-fsweep{animation:none;opacity:0}`
      : "",
  ].join("");
}
