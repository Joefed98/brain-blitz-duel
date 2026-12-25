/**
 * The third pass's frames (stage 12 A2, Joe's approval of 4 Dec 2026): every frame rendered on the studio by
 * scripts/identity-art/frame_build.py (public/cosmetics/redrawn/frame4.<id>.webp), laid over the card in the second
 * pass's box (a 10-unit margin for the shadow and ornaments), each band concentric with the card's own corner. No glow
 * and no sparkle; the second pass's twinkles and glints are gone. Live words stay on the plaques that carry a player's
 * own number or the title (Founding, Championship), drawn on the full card only; Top 500's words are raised gold in its
 * render, with a slow light sweep across its gold, still under prefers-reduced-motion and Battery saver; the shine pass
 * (25 Dec 2026) gives the frames that ask for it (shop-dec24.ts `sweep`) the same light in their own colour.
 *
 * Plain, Gold, Diamond and Neon Circuit draw this art behind their switches (on); the withdrawn frames' switches stay
 * off until A4 brings them back.
 */
import { FRAME_WINDOWS } from "../../../src/design/identity/card/frameWindows.data";
import { STRIP_CSS } from "../v2/compose";
import { SHOP_FRAMES, shopFramePiece } from "./shop-dec24";
import { layerMotionCss, still, type Motion } from "./showpieces";

const CHAMPAGNE = "#F3DDA6";
const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;

export interface V3Frame {
  /** Live words on the frame's plaque, drawn on the full card only: [text, x, y, size, colour]. `{{founder}}` = the player's number. */
  plaque?: readonly [string, number, number, number, string][];
  /** A slow light sweep across the frame's metal (masked to the render): true for Top 500's pale gold, or its colour. */
  sweep?: boolean | string;
  /** Light layers over the render (24 Dec 2026), each with its own motion; still and lit under Reduce Motion. */
  lights?: { key: string; layers: Record<string, Motion>; period: number };
}

export const V3_FRAMES: Record<string, V3Frame> = {
  "frame.plain": {},
  "frame.gold": {},
  "frame.founding": { plaque: [["FOUNDER {{founder}}", 150, 104.5, 6.4, CHAMPAGNE]] },
  "frame.top-500": { sweep: true },
  "frame.championship": { plaque: [["CHAMPION", 150, 103.6, 6.6, "#EEF2FF"]] },
  "frame.s1-spark": {},
  "frame.s1-charge": {},
  "frame.s1-volt": {},
  "frame.s1-surge": {},
  "frame.s1-storm": {},
  "frame.s1-lightning": {},
  "frame.s1-top-500": {},
  // The shop art build, 24 Dec 2026 (shop-dec24.ts); an item above that is listed there keeps its plaque.
};
for (const [id, { key, layers, period, sweep }] of Object.entries(SHOP_FRAMES)) V3_FRAMES[id] = { ...V3_FRAMES[id], lights: { key, layers, period }, ...(sweep ? { sweep } : {}) };

export const v3FramePiece = (id: string) => shopFramePiece(id) ?? `frame4.${id.replace(/^frame\./, "")}`;

/** The light layers' pieces beside a frame's render. */
export const v3FrameLayers = (id: string): string[] => Object.keys(V3_FRAMES[id]?.lights?.layers ?? {}).map((l) => `${v3FramePiece(id)}.${l}`);

export function v3FrameMarkup(id: string, d: V3Frame): string {
  const p = "{{p}}";
  const img = `<image href="${IMG(v3FramePiece(id))}" x="-10" y="-10" width="320" height="132"></image>`;
  const lights = Object.keys(d.lights?.layers ?? {})
    .map((l) => `<image class="sp-${d.lights!.key}-${l}" href="${IMG(`${v3FramePiece(id)}.${l}`)}" x="-10" y="-10" width="320" height="132"></image>`)
    .join("");
  const shine = typeof d.sweep === "string" ? d.sweep : "#FFF6E0";
  const sweep = d.sweep
    ? `<defs><mask id="${p}f3m" style="mask-type: alpha">${img}</mask><linearGradient id="${p}f3s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shine}" stop-opacity="0"></stop><stop offset="0.5" stop-color="${shine}" stop-opacity="0.55"></stop><stop offset="1" stop-color="${shine}" stop-opacity="0"></stop></linearGradient></defs><g mask="url(#${p}f3m)"><g class="rd3-fsweep"><rect x="-60" y="-20" width="44" height="160" fill="url(#${p}f3s)" transform="skewX(-20)"></rect></g></g>`
    : "";
  const plaque = (d.plaque ?? [])
    .map(
      ([t, x, y, size, colour]) =>
        `<text class="pc-full-only" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Archivo, system-ui, sans-serif" font-weight="800" font-size="${size}" letter-spacing="0.08em" fill="${colour}">${t}</text>`,
    )
    .join("");
  return img + lights + sweep + plaque;
}

/** A shop art build frame stands inside the card, so its rails are further in: the card's row starts clear of them. */
function rowInset(id: string): string {
  if (!shopFramePiece(id)) return "";
  const [, r, , l] = (FRAME_WINDOWS[id] ?? FRAME_WINDOWS["frame.plain"]!).art;
  const u = (n: number) => `calc(${Math.max(14, n + 3)} * var(--pc-u))`;
  return `.pcard[data-frame="${id}"] .pcard-row{left:${u(l)};right:${u(r)}}`;
}

export function v3FrameCss(id: string, d: V3Frame): string {
  const l = d.lights;
  const names = Object.keys(l?.layers ?? {});
  return [
    STRIP_CSS,
    rowInset(id),
    ...(l && names.length ? [...layerMotionCss(l.key, l.layers, l.period), still(names.map((n) => `.sp-${l.key}-${n}`), [])] : []),
    d.sweep
      ? `.pcard .rd3-fsweep{animation:pc-rd3FSweep 5.6s ease-in-out infinite}@keyframes pc-rd3FSweep{0%,20%{transform:translateX(0)}70%,100%{transform:translateX(440px)}}@media (prefers-reduced-motion: reduce){.pcard .rd3-fsweep{animation:none;opacity:0}}html[data-battery-saver] .pcard .rd3-fsweep{animation:none;opacity:0}`
      : "",
  ].join("");
}
