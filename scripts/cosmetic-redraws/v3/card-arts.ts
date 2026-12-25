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
 * Neon Circuit, Gold Circuit and Aurora are the showpieces: their own light animated (v3/showpieces.ts).
 *
 * The flat arts (Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse, Neon Circuit, Circuit)
 * draw these renders behind their switches; the withdrawn ones' switches stay off until A4 brings them back.
 */
import { STRIP_CSS, type V2Art } from "../v2/compose";
import { SHOP_CARD_ARTS, shopArtPiece, shopNamePiece } from "./shop-dec24";

const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;
const u = (n: number) => `calc(${n} * var(--pc-u))`;

export const V3_CARD_ARTS: Record<string, V2Art> = {
  "card-art.diamond-plate": { shade: 0.8, shadeTo: 0.7, sweep: true },
  "card-art.joulz-navy": { shade: 0.5 },
  "card-art.neon-skyline": { shade: 0.6 },
  "card-art.royal": { shade: 0.6 },
  "card-art.tier.top-500": { shade: 0.75, shadeTo: 0.7, sweep: true },
  "card-art.sunset": { shade: 0.6 },
  "card-art.gold-circuit": { shade: 0.5 },
  "card-art.aurora": { shade: 0.5 },
  "card-art.neon-wave": { shade: 0.5 },
  "card-art.grid-runner": { shade: 0.6 },
  "card-art.neon-circuit": { shade: 0.5 },
  // Step 2 batch 4: the second pass's arts redone as live arts (scripts/identity-art/card_live.py).
  "card-art.bolt-stripes": { shade: 0.55 },
  "card-art.waves": { shade: 0.55 },
  "card-art.hexes": { shade: 0.55 },
  "card-art.sunburst": { shade: 0.6 },
  "card-art.crimson": { shade: 0.6 },
  // Step 2 batch 5: the tier arts, live (card_live.py).
  "card-art.tier.spark": { shade: 0.6 },
  "card-art.tier.volt": { shade: 0.6 },
  "card-art.tier.storm": { shade: 0.6 },
  "card-art.tier.lightning": { shade: 0.6 },
  // The shop art build, 24 Dec 2026 (shop-dec24.ts).
  ...Object.fromEntries(Object.keys(SHOP_CARD_ARTS).map((id) => [id, { shade: 0, hold: true }])),
};

export const v3ArtPiece = (id: string) => shopArtPiece(id) ?? `card-art4.${id.replace(/^card-art\./, "")}`;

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
};

export const v3NamePiece = (id: string) => shopNamePiece(id) ?? `nc4.${id.replace(/^name-colour\./, "")}`;

const bar = (id: string) => ({
  backgroundImage: `url(${IMG(v3NamePiece(id))})`,
  backgroundSize: "100% 100%",
  backgroundPosition: "center",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

// The dense dark edge (stage 12 A3, Prism onwards): three close dark drops that keep the art's light from showing
// through the letters' edge, so a name's ring stays under 0.02 relative luminance on every card art.
const DENSE_EDGE = `drop-shadow(0 0 ${u(0.6)} #06080F) drop-shadow(0 0 ${u(0.6)} #06080F) drop-shadow(0 0 ${u(1.2)} #06080F)`;
const slidingBar = (id: string) => ({ ...bar(id), backgroundSize: "200% 100%", backgroundPosition: "0 0" });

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
  // Neon Red (25 Dec 2026): the dense dark edge between the letters and the tube's own red light, which now spills wider.
  "name-colour.neon-red": {
    className: "rd2-nc",
    style: {
      fontWeight: "800",
      fontSize: u(19),
      ...bar("name-colour.neon-red"),
      filter: `${DENSE_EDGE} drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(9)} rgba(255,24,48,0.95))`,
    },
  },
  // Electric Orange as solid lettering: a tangerine tube lit from within, a lemon light along its top, on a deep burnt
  // edge (24 Dec 2026; it had been a pixel face, the one name that didn't look like the rest of the shop).
  "name-colour.electric-orange": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.electric-orange"),
      filter: `${DENSE_EDGE} drop-shadow(${u(1.2)} ${u(1.4)} 0 #7A2400) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(9)} rgba(255,120,0,0.85))`,
    },
  },
  // Chrome (24 Dec 2026): a turned bar with a hard horizon, sky above and ground below, so the letters read as metal.
  "name-colour.chrome": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.chrome"),
      filter: `${DENSE_EDGE} drop-shadow(${u(1)} ${u(1.4)} 0 #1B2438) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(8)} rgba(150,190,255,0.5))`,
    },
  },
  // A cut amethyst rod, graded through the stone's own stops (NAME_GEMS in card_arts.py) so its darkest paint stays
  // bright; a close dark edge and a violet glow outside it. At least 4.86:1 on every card art, dark and light
  // (scripts/shots/name-colour-measure.tsx).
  "name-colour.amethyst": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.amethyst"),
      filter: `${DENSE_EDGE} drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(9)} rgba(150,60,255,0.9))`,
    },
  },
  // Gold leaf laid over a round rod in small beaten squares, graded through gold stops (NAME_GEMS in card_arts.py) so
  // its darkest paint is still a rich gold; Amethyst's close dark edge and a soft warm glow (Joe, 5 Dec 2026).
  "name-colour.gold-leaf": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.gold-leaf"),
      filter: `drop-shadow(0 0 ${u(1.2)} #06080F) drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2)} #06080F) drop-shadow(0 0 ${u(8)} rgba(255,180,50,0.45))`,
    },
  },
  // A cut emerald lit from within (Amethyst's gem rod in green, mint inclusions), graded through emerald stops
  // (NAME_GEMS in card_arts.py): solid bold emerald with a mint shine; the close dark edge and a green glow (Joe, 5 Dec 2026).
  "name-colour.emerald-glow": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.emerald-glow"),
      filter: `drop-shadow(0 0 ${u(1.2)} #06080F) drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2)} #06080F) drop-shadow(0 0 ${u(8)} rgba(31,209,122,0.55))`,
    },
  },  // A cut sapphire (the gem rod in blue, pale blue inclusions), graded through sapphire stops (NAME_GEMS in
  // card_arts.py) at the deepest blue 4.5:1 allows; the dense dark edge with a navy drop and a blue glow (Joe, 5 Dec 2026).
  "name-colour.sapphire": {
    className: "rd2-nc",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...bar("name-colour.sapphire"),
      filter: `${DENSE_EDGE} drop-shadow(${u(1.5)} ${u(1.5)} 0 #0A1550) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(9)} rgba(40,120,255,0.85))`,
    },
  },
  // Dichroic glass (Joe's B, 5 Dec 2026): teal, blue, violet, rose and gold film on a faceted glass rod, the bar twice
  // the name's width and sliding along it (V3_NAME_CSS); the dense dark edge keeps every name at 5.3:1 or more at any
  // point in the slide.
  "name-colour.prism": {
    className: "rd-prism",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...slidingBar("name-colour.prism"),
      filter: `${DENSE_EDGE} drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(9)} rgba(170,150,255,0.4))`,
    },
  },  // A lit neon tube, its gas held cyan then magenta along the bar and crossing through blue and violet, a thin
  // white-hot core (Joe, 5 Dec 2026: the cyan end clearly cyan at card size); sliding as Prism, humming in place of
  // today's flicker (which animated the glow round the text and would paint over the fill). Today's two glows.
  "name-colour.neon-flux": {
    className: "rd-flux",
    style: {
      fontWeight: "900",
      fontSize: u(20),
      ...slidingBar("name-colour.neon-flux"),
      filter: `${DENSE_EDGE} drop-shadow(0 ${u(1)} 0 #06080F) drop-shadow(0 0 ${u(2.5)} #06080F) drop-shadow(0 0 ${u(6)} rgba(34,228,255,0.45)) drop-shadow(0 0 ${u(12)} rgba(255,61,203,0.35))`,
    },
  },
};

/** The slide for the name colours whose bar is twice the name's width (Prism, Neon Flux): one full length, then again;
 * still under Reduce Motion and Battery saver. */
export const V3_NAME_CSS: Record<string, string> = {
  "name-colour.prism": [
    ".pcard .rd-prism{animation:rd-ncSlide 3.5s linear infinite}",
    "@keyframes rd-ncSlide{to{background-position:200% 0}}",
    "@media (prefers-reduced-motion: reduce){.pcard .rd-prism{animation:none}}",
    "html[data-battery-saver] .pcard .rd-prism{animation:none}",
  ].join("\n"),
  // The slide (5 s, today's pace) and a small hum: twice every 3 s the tube dips to 0.96 (opacity dims the dark edge
  // too, so the dip stays small: at least 4.66:1 at its dimmest).
  "name-colour.neon-flux": [
    ".pcard .rd-flux{animation:rd-ncSlide 5s linear infinite,rd-fluxHum 3s linear infinite}",
    "@keyframes rd-ncSlide{to{background-position:200% 0}}",
    "@keyframes rd-fluxHum{0%,7%,11%,52%,57%,100%{opacity:1}8%{opacity:.96}10%{opacity:.98}54%{opacity:.97}}",
    "@media (prefers-reduced-motion: reduce){.pcard .rd-flux{animation:none}}",
    "html[data-battery-saver] .pcard .rd-flux{animation:none}",
  ].join("\n"),
};
