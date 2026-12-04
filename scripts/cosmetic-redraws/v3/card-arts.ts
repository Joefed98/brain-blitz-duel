/**
 * The third pass's card arts and name colours (stage 12 A3): each a render on the studio by
 * scripts/identity-art/card_arts.py (public/cosmetics/redrawn/card-art4.<id>.webp and nc4.<id>.webp), placed by the
 * second pass's composer (v2/compose.ts: the whole scene across the card, the name side darkened by `shade`, the
 * strip's veil). No sparkle, glint or star; the second pass's flashes are gone. Two Legendaries keep a slow drift of
 * light across their metal (Top 500 and Diamond Plate), still under prefers-reduced-motion and Battery saver.
 *
 * A name colour fills the name's letters with its rendered bar (Chrome's method): the neons a lit glass tube (pale
 * core, the colour at its edges) with the dark edge every name keeps and the tube's own light round the letters;
 * Electric Orange anodised aluminium in its pixel face, on one crisp step of burnt orange.
 *
 * Circuit is rendered (its master in docs/art/blender/card-arts/) but not placed yet: cosmetic-redraws-check names it
 * as the one card art with no redraw, so it waits for Joe's answer on that line.
 *
 * The flat arts (Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse, Neon Circuit)
 * draw these renders behind their switches; the withdrawn ones' switches stay off until A4 brings them back.
 */
import { STRIP_CSS, type V2Art } from "../v2/compose";

const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;
const u = (n: number) => `calc(${n} * var(--pc-u))`;

export const V3_CARD_ARTS: Record<string, V2Art> = {
  "card-art.diamond-plate": { shade: 0.8, shadeTo: 0.7, sweep: true },
  "card-art.frost": { shade: 0.6 },
  "card-art.joulz-navy": { shade: 0.5 },
  "card-art.neon-skyline": { shade: 0.6 },
  "card-art.royal": { shade: 0.6 },
  "card-art.static": { shade: 0.6 },
  "card-art.tier.top-500": { shade: 0.75, shadeTo: 0.7, sweep: true },
  "card-art.sunset": { shade: 0.6 },
  "card-art.neon-city": { shade: 0.6 },
  "card-art.gold-circuit": { shade: 0.5 },
  "card-art.aurora": { shade: 0.5 },
  "card-art.neon-wave": { shade: 0.5 },
  "card-art.grid-runner": { shade: 0.6 },
  "card-art.neon-pulse": { shade: 0.5 },
  "card-art.neon-circuit": { shade: 0.5 },
};

export const v3ArtPiece = (id: string) => `card-art4.${id.replace(/^card-art\./, "")}`;

/** The second pass's art css, with Battery saver stopping the drift too. */
export function v3ArtCss(d: V2Art): string {
  return [
    STRIP_CSS,
    d.sweep
      ? `.pcard .rd2-sweep{animation:pc-rd2Sweep 6s ease-in-out infinite}@keyframes pc-rd2Sweep{0%{transform:translateX(-60px)}60%,100%{transform:translateX(480px)}}@media (prefers-reduced-motion: reduce){.pcard .rd2-sweep{animation:none;opacity:0}}html[data-battery-saver] .pcard .rd2-sweep{animation:none;opacity:0}`
      : "",
  ].join("");
}

const NEON: Record<string, string> = {
  "name-colour.neon-pink": "rgba(255,60,190,0.7)",
  "name-colour.neon-cyan": "rgba(20,196,240,0.7)",
  "name-colour.neon-red": "rgba(255,40,60,0.7)",
};

export const v3NamePiece = (id: string) => `nc4.${id.replace(/^name-colour\./, "")}`;

const bar = (id: string) => ({
  backgroundImage: `url(${IMG(v3NamePiece(id))})`,
  backgroundSize: "100% 100%",
  backgroundPosition: "center",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

export const V3_NAME_COLOURS: Record<string, { className: string; style: Record<string, string> }> = {
  ...Object.fromEntries(
    Object.entries(NEON).map(([id, light]) => [
      id,
      {
        className: "rd2-nc",
        style: {
          fontWeight: "800",
          fontSize: u(19),
          ...bar(id),
          // The dark edge every name keeps, then the tube's own light, close.
          filter: `drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(3)} ${light})`,
        },
      },
    ]),
  ),
  "name-colour.electric-orange": {
    className: "rd2-nc",
    style: {
      fontFamily: "Silkscreen, Archivo, monospace",
      fontWeight: "700",
      fontSize: u(17),
      ...bar("name-colour.electric-orange"),
      filter: `drop-shadow(${u(1.5)} ${u(1.5)} 0 #C24E00) drop-shadow(${u(1)} ${u(1)} 0 #06080F)`,
    },
  },
};
