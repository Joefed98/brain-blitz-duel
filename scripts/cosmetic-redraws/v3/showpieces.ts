/**
 * The showpieces (stage 12 A3, Joe's update of 4 Dec 2026: the art is the shop's engine): Neon Circuit, Gold Circuit
 * and Aurora animated with their own light. Each is a base render (everything unlit) and light layers rendered on the
 * same studio (scripts/identity-art/card_showpieces.py), each layer what one light adds to the base: drawn added
 * over it (plus-lighter, screen where that is unknown), so a layer's opacity is that light turning on and off, with
 * its glow on the board round it.
 *
 *  - Neon Circuit: each colour's tubes flicker on, then hum; a shine runs over the gold bolt.
 *  - Gold Circuit: the live traces breathe, current runs along them (a warm pulse), a shine crosses the chip and bolt.
 *  - Aurora: the curtain drifts through three phases of its folds, cross-faded so its light always sums to one.
 *
 * The shine is masked by the render's own metal (card-art4.<id>.shine.webp), so it lights only the gold. Current
 * pulses stay out of the name's column. Everything sits under the name side's shade, as every card art does. Under
 * prefers-reduced-motion and Battery saver every light is on and still (Aurora's first phase), with no pulse or shine.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { V2Art } from "../v2/compose";
import { SHOP_CARD_ARTS } from "./shop-dec24";

const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;
const ROOT = join(import.meta.dir, "../../..");

type Pt = [number, number];
interface Live {
  tubes?: { colour: string; points: Pt[] }[];
  traces?: { lit: boolean; points: Pt[] }[];
}
const LIVE: Record<string, Live> = JSON.parse(readFileSync(join(ROOT, "docs/art/blender/card-arts/live.json"), "utf8"));

export interface Showpiece {
  /** Short class key, unique to the item. */
  key: string;
  /** The light layers, in order (card-art4.<id>.<layer>.webp). */
  layers: string[];
  /** A shine sweep over the metal (card-art4.<id>.shine.webp). */
  shine?: boolean;
  /** Current pulses along the live traces, their colour. */
  pulse?: string;
  /** How the light layers move (step 2's live arts; the three showpieces keep their own): one motion for the art, or
   *  one per layer. */
  motion?: Motion | Record<string, Motion>;
  /** The motion's period, seconds. */
  period?: number;
  /** Current running along the lit tubes: a bright band crossing the card, masked by each named layer's own light,
   *  so it shows only where that light is. `linear`: an even sweep, every period (the oscilloscope's). */
  run?: { layers: string[]; colour: string; period: number; width: number; linear?: boolean; axis?: "x" | "y" };
  /** Where the strip veil (the nameplate strip's and the mini card's darkening behind the name) has fallen to a
   *  quarter, as a share of the width; 0.92 by default. Earlier for an art whose subject sits at about 0.8, so it
   *  reads on the mini card (Joe, 4 Dec 2026: Neon Pulse's peak and Sunset's sun). */
  veil?: number;
}

/** flicker: on in a stutter, then a hum; breathe: a slow swell; beat: a heartbeat; cycle: phases cross-faded in turn;
 *  blink: a warning lamp, on briefly; steady: always on; chase: lit one after another, each falling to a low glow;
 *  wave: all lit, a swell of light passing from one to the next (the shop art build). */
export type Motion = "flicker" | "breathe" | "beat" | "cycle" | "blink" | "steady" | "twinkle" | "glint" | "chase" | "wave";

export const V3_SHOWPIECES: Record<string, Showpiece> = {
  "card-art.neon-circuit": { key: "nc", layers: ["cyan", "mag"], shine: true },
  "card-art.gold-circuit": { key: "gc", layers: ["lit"], shine: true, pulse: "#FFD27A" },
  "card-art.aurora": { key: "au", layers: ["a", "b", "c"] },
};

/**
 * Step 2's live arts (Joe, 4 Dec 2026: every card art to the Galaxy standard, alive), rendered the same way
 * (scripts/identity-art/card_live.py):
 *  - Neon Wave: each tube flickers on in turn and hums; current runs along each.
 *  - Sunset: the sun's road on the swell shimmers (three phases cross-faded, always summing to one).
 *  - Grid Runner: the grid breathes; current runs along the light-cycle's ribbon towards the sun.
 * (Neon Pulse, Neon City, Static, Frost, Dots, Emerald, Charge and Surge were built again on 24 Dec 2026: shop-dec24.ts.)
 * Batch 2:
 *  - Neon Skyline: the crowns' neon flickers on and hums, light runs along it; the masts' red beacons blink.
 * Batch 3:
 *  - Diamond Plate: two sets of sparkle trade places ("twinkle"), a band travels across the stones, and one stone
 *    flares now and then ("glint").
 *  - Royal: the jewels breathe; a warm glint crosses the gold.
 *  - Joulz Navy: a band of light turns round the dial (three phases cross-faded).
 *  - Top 500: the gold burst and the prism light breathe; a warm glint runs through the burst.
 * Batch 4:
 *  - Bolt Stripes: the gold inlay breathes under its softbox, a glint runs along it; the neon lines flicker on.
 *  - Waves: a teal light rolls along the satin waves (three phases cross-faded).
 *  - Hexes: the lit cells breathe, a warm glint crosses them; a few white-hot cells pulse.
 *  - Sunburst: the sun and its light on the cloud tops breathe; a warm glint crosses the tops.
 *  - Crimson: the follow spot breathes, a glint crosses its pool; the footlights flicker on.
 *  - Spark: the forge's glow breathes; two showers of sparks trade places off the anvil, a warm glint over the forge.
 *  - Volt: the arc between the two chrome spheres jumps through three paths (cross-faded).
 *  - Storm and Lightning: the cloud's glow breathes; now and then the bolt strikes and lights the clouds and ground.
 */
export const V3_LIVE_ARTS: Record<string, Showpiece> = {
  "card-art.neon-wave": { key: "nw", layers: ["cyan", "vio", "mag"], motion: "flicker", run: { layers: ["cyan", "vio", "mag"], colour: "#FFFFFF", period: 4.2, width: 46 } },
  "card-art.sunset": { key: "ss", veil: 0.76, layers: ["a", "b", "c"], motion: "cycle", period: 6 },
  "card-art.grid-runner": { key: "gr", layers: ["grid", "trail"], motion: "breathe", period: 4.8, run: { layers: ["trail"], colour: "#F0FEFF", period: 3, width: 60 } },
  "card-art.neon-skyline": { key: "sk", layers: ["neon", "beacons"], motion: { neon: "flicker", beacons: "blink" }, run: { layers: ["neon"], colour: "#FFFFFF", period: 5, width: 40 } },
  "card-art.diamond-plate": { key: "dp", veil: 0.76, layers: ["a", "b", "glint"], motion: { a: "twinkle", b: "twinkle", glint: "glint" }, period: 3.2, run: { layers: ["a", "b"], colour: "#FFFFFF", period: 7, width: 54 } },
  "card-art.royal": { key: "ry", layers: ["spot", "gems"], motion: { spot: "steady", gems: "breathe" }, period: 3.6, run: { layers: ["spot"], colour: "#FFF4DC", period: 6, width: 50 } },
  "card-art.joulz-navy": { key: "jn", layers: ["a", "b", "c"], motion: "cycle", period: 10 },
  "card-art.tier.top-500": { key: "t5", layers: ["burst", "prism"], motion: { burst: "breathe", prism: "breathe" }, period: 5, run: { layers: ["burst"], colour: "#FFF6E0", period: 5.5, width: 50 } },
  "card-art.bolt-stripes": { key: "bs", layers: ["gold", "charge"], motion: { gold: "breathe", charge: "flicker" }, period: 5, run: { layers: ["gold"], colour: "#FFF4DC", period: 5, width: 50 } },
  "card-art.waves": { key: "wv", layers: ["a", "b", "c"], motion: "cycle", period: 7 },
  "card-art.hexes": { key: "hx", layers: ["cells", "hot"], motion: { cells: "breathe", hot: "blink" }, period: 4.6, run: { layers: ["cells"], colour: "#FFF2D0", period: 5, width: 50 } },
  "card-art.sunburst": { key: "sb", layers: ["sun"], motion: { sun: "breathe" }, period: 6, run: { layers: ["sun"], colour: "#FFF0D0", period: 7, width: 60 } },
  "card-art.crimson": { key: "cr", layers: ["spot", "foot"], motion: { spot: "breathe", foot: "flicker" }, period: 5, run: { layers: ["spot"], colour: "#FFF0E0", period: 6.5, width: 50 } },
  // Step 2 batch 5: the tier arts.
  "card-art.tier.spark": { key: "tsp", layers: ["forge", "a", "b"], motion: { forge: "breathe", a: "twinkle", b: "twinkle" }, period: 2.4, run: { layers: ["forge"], colour: "#FFE2B0", period: 6, width: 50 } },
  "card-art.tier.volt": { key: "tvo", layers: ["a", "b", "c"], motion: "cycle", period: 1.5 },
  "card-art.tier.storm": { key: "tst", layers: ["glow", "flash", "bolt"], motion: { glow: "breathe", flash: "glint", bolt: "glint" }, period: 5 },
  "card-art.tier.lightning": { key: "tli", layers: ["glow", "flash", "bolt"], motion: { glow: "breathe", flash: "glint", bolt: "glint" }, period: 5 },
};

/** A showpiece or a live art (both drawn and animated here). */
export const liveSpec = (id: string): Showpiece | undefined => SHOP_CARD_ARTS[id]?.live ?? V3_SHOWPIECES[id] ?? V3_LIVE_ARTS[id];

/** The showpieces' pieces beside the base: its layers and its shine mask. */
export const showpiecePieces = (id: string, base: string): string[] => {
  const s = liveSpec(id);
  return s ? [...s.layers.map((l) => `${base}.${l}`), ...(s.shine ? [`${base}.shine`] : [])] : [];
};

/** The name's column (with the title and number under it): no pulse runs here. */
const TEXT_COLUMN = { x: 56, y: 16, w: 130, h: 74 };
/** The shop art build's name side (24 Dec 2026): dark right under a name of any length, clear over the subject. White on
 *  the brightest art still reads 4.5:1 to three fifths of the way across. */
const HOLD = [[0, 0.88], [0.45, 0.78], [0.6, 0.58], [0.68, 0.2], [0.76, 0]]
  .map(([at, o]) => `<stop offset="${at}" stop-color="#06080F" stop-opacity="${o}"></stop>`)
  .join("");
const ADD = "mix-blend-mode:screen;mix-blend-mode:plus-lighter";

const pathOf = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

/** The layers cross-faded in turn (Aurora, Sunset; Grid's three rings): only the first is on at rest. */
const cycled = (s: Showpiece): string[] =>
  s.key === "au" || s.motion === "cycle" ? s.layers : s.motion && typeof s.motion === "object" ? s.layers.filter((l) => (s.motion as Record<string, Motion>)[l] === "cycle") : [];
/** The layers off at rest. */
const resting = (s: Showpiece): string[] => cycled(s).slice(1);

export function v3ShowpieceMarkup(id: string, d: V2Art, base: string): string {
  const s = liveSpec(id)!;
  const p = "{{p}}";
  const k = s.key;
  const shade = d.shade ?? 0.55;
  const to = d.shadeTo ?? 0.62;
  const live = LIVE[id] ?? {};
  const pulses = s.pulse
    ? (live.traces ?? [])
        .filter((t) => t.lit)
        .map(
          (t, i) =>
            `<g class="sp-${k}-pulse" style="animation-delay:${(i * 0.83).toFixed(2)}s"><path d="${pathOf(t.points)}" pathLength="100" fill="none" stroke="${s.pulse}" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round" stroke-dasharray="9 191" stroke-dashoffset="9"></path><path d="${pathOf(t.points)}" pathLength="100" fill="none" stroke="#FFF4DC" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="5 195" stroke-dashoffset="7"></path></g>`,
        )
        .join("")
    : "";
  return (
    `<defs><clipPath id="${p}c"><rect width="300" height="112" rx="10"></rect></clipPath>` +
    `<linearGradient id="${p}sh" x1="0" y1="0" x2="1" y2="0">${d.hold ? HOLD : `<stop offset="0" stop-color="#06080F" stop-opacity="${shade}"></stop><stop offset="${(to * 0.55).toFixed(2)}" stop-color="#06080F" stop-opacity="${(shade * 0.55).toFixed(2)}"></stop><stop offset="${to}" stop-color="#06080F" stop-opacity="0"></stop>`}</linearGradient>` +
    (s.veil
      ? `<linearGradient id="${p}veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06080F" stop-opacity="0.72"></stop><stop offset="${(s.veil - 0.2).toFixed(2)}" stop-color="#06080F" stop-opacity="0.66"></stop><stop offset="${s.veil.toFixed(2)}" stop-color="#06080F" stop-opacity="0.25"></stop><stop offset="${Math.min(1, s.veil + 0.08).toFixed(2)}" stop-color="#06080F" stop-opacity="0.1"></stop></linearGradient>`
      : `<linearGradient id="${p}veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06080F" stop-opacity="0.72"></stop><stop offset="0.72" stop-color="#06080F" stop-opacity="0.66"></stop><stop offset="0.92" stop-color="#06080F" stop-opacity="0.25"></stop><stop offset="1" stop-color="#06080F" stop-opacity="0.1"></stop></linearGradient>`) +
    (pulses
      ? `<mask id="${p}tm" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="112"><rect width="300" height="112" fill="#FFFFFF"></rect><rect x="${TEXT_COLUMN.x}" y="${TEXT_COLUMN.y}" width="${TEXT_COLUMN.w}" height="${TEXT_COLUMN.h}" fill="#000000"></rect></mask>`
      : "") +
    (s.shine
      ? `<mask id="${p}shm" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="112"><image href="${IMG(`${base}.shine`)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image></mask>` +
        `<linearGradient id="${p}sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF6E0" stop-opacity="0"></stop><stop offset="0.5" stop-color="#FFF6E0" stop-opacity="0.7"></stop><stop offset="1" stop-color="#FFF6E0" stop-opacity="0"></stop></linearGradient>`
      : "") +
    (s.run
      ? s.run.layers.map((l) => `<mask id="${p}rm${l}" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="112"><image href="${IMG(`${base}.${l}`)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image></mask>`).join("") +
        `<linearGradient id="${p}rw" x1="0" y1="0" x2="${s.run.axis === "y" ? 0 : 1}" y2="${s.run.axis === "y" ? 1 : 0}"><stop offset="0" stop-color="${s.run.colour}" stop-opacity="0"></stop><stop offset="0.5" stop-color="${s.run.colour}" stop-opacity="1"></stop><stop offset="1" stop-color="${s.run.colour}" stop-opacity="0"></stop></linearGradient>`
      : "") +
    // Isolated: the light layers add to the art alone, never to the card behind it.
    `</defs><g clip-path="url(#${p}c)" style="isolation:isolate">` +
    `<image href="${IMG(base)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image>` +
    s.layers
      .map((l) => `<image class="sp-${k}-${l}" style="${ADD}${resting(s).includes(l) ? ";opacity:0" : ""}" href="${IMG(`${base}.${l}`)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image>`)
      .join("") +
    (pulses ? `<g class="sp-${k}-pulses" mask="url(#${p}tm)" style="${ADD}">${pulses}</g>` : "") +
    // The current: a band of light crossing the card, seen only through each lit layer's own light.
    (s.run
      ? s.run.layers
          .map(
            (l, i) =>
              `<g mask="url(#${p}rm${l})" style="${ADD}"><g class="sp-${k}-run" style="animation-delay:${(i * 0.7).toFixed(1)}s">` +
              (s.run!.axis === "y"
                ? `<rect x="-20" y="${-s.run!.width}" width="340" height="${s.run!.width}" fill="url(#${p}rw)"></rect>`
                : `<rect x="${-s.run!.width}" y="-20" width="${s.run!.width}" height="160" fill="url(#${p}rw)" transform="skewX(-14)"></rect>`) +
              `</g></g>`,
          )
          .join("")
      : "") +
    (s.shine ? `<g mask="url(#${p}shm)" style="${ADD}"><g class="sp-${k}-shine"><rect x="-70" y="-20" width="60" height="160" fill="url(#${p}sw)" transform="skewX(-22)"></rect></g></g>` : "") +
    `<rect width="300" height="112" fill="url(#${p}sh)"></rect>` +
    `<rect class="pc-strip-veil" width="300" height="112" fill="url(#${p}veil)"></rect>` +
    // The art's outermost edge dark: it sits under the frame, so a bright art never shows past the frame's edge.
    `<rect x="0.75" y="0.75" width="298.5" height="110.5" rx="9.5" fill="none" stroke="#06080F" stroke-width="1.5"></rect>` +
    `</g>`
  );
}

/** The css of a map of layer motions (a live art's or a frame's), each layer's class `.sp-<key>-<layer>`. */
export function layerMotionCss(k: string, motion: Record<string, Motion>, period: number, layers = Object.keys(motion)): string[] {
  const css: string[] = [];
  const sel = (l: string) => `.sp-${k}-${l}`;
  // A motion per layer.
  const flickers = layers.filter((l) => motion[l] === "flicker");
  if (flickers.length)
    css.push(
      `@keyframes pc-sp-${k}-on{0%{opacity:0}6%{opacity:.85}10%{opacity:.08}18%{opacity:1}23%{opacity:.3}30%,100%{opacity:1}}`,
      `@keyframes pc-sp-${k}-hum{0%,100%{opacity:1}45%{opacity:.86}71%{opacity:.97}72%{opacity:.62}73.5%{opacity:.96}}`,
      ...flickers.map((l, i) => `${sel(l)}{opacity:0;animation:pc-sp-${k}-on 1.4s linear ${(0.2 + i * 0.45).toFixed(2)}s both,pc-sp-${k}-hum ${(6.2 + i * 0.85).toFixed(2)}s ease-in-out ${(1.6 + i * 0.45).toFixed(2)}s infinite}`),
    );
  layers.forEach((l, i) => {
    if (motion[l] === "breathe") css.push(`@keyframes pc-sp-${k}-breathe{0%,100%{opacity:.7}50%{opacity:1}}`, `${sel(l)}{animation:pc-sp-${k}-breathe ${period}s ease-in-out ${(i * 0.9).toFixed(1)}s infinite}`);
    // A warning lamp: on for a moment, a soft fall, then dark until the next.
    if (motion[l] === "blink") css.push(`@keyframes pc-sp-${k}-blink{0%{opacity:.08}4%,12%{opacity:1}24%,100%{opacity:.08}}`, `${sel(l)}{animation:pc-sp-${k}-blink 2.2s linear infinite}`);
    // Sparkle: the twinkling layers trade places, half a period apart, so the fire moves from facet to facet.
    if (motion[l] === "twinkle") {
      const tw = layers.filter((x) => motion[x] === "twinkle");
      const j = tw.indexOf(l);
      css.push(`@keyframes pc-sp-${k}-tw{0%,100%{opacity:1}50%{opacity:.12}}`, `${sel(l)}{animation:pc-sp-${k}-tw ${period}s ease-in-out ${(-(j * period) / tw.length).toFixed(2)}s infinite}`);
    }
    // One bright glint now and then: dark, a quick flare, a soft fall.
    if (motion[l] === "glint") css.push(`@keyframes pc-sp-${k}-gl{0%,82%{opacity:0}86%{opacity:1}92%{opacity:.35}97%,100%{opacity:0}}`, `${sel(l)}{animation:pc-sp-${k}-gl 6.5s ease-out 1.4s infinite both}`);
  });
  // Phases cross-faded in turn (they always sum to one), beside layers that hold steady.
  const turns = layers.filter((l) => motion[l] === "cycle");
  if (turns.length) css.push(...cycleCss(k, turns, period));
  // Light running outwards: each layer flares a third of a beat after the one before it and falls to a low glow.
  const chase = layers.filter((l) => motion[l] === "chase");
  if (chase.length)
    css.push(
      `@keyframes pc-sp-${k}-chase{0%{opacity:.22}9%{opacity:1}26%{opacity:.8}62%,100%{opacity:.22}}`,
      ...chase.map((l, i) => `${sel(l)}{opacity:.22;animation:pc-sp-${k}-chase ${period}s ease-in-out ${((i * period * 0.2) / Math.max(1, chase.length - 2)).toFixed(2)}s infinite}`),
    );
  // All lit, and a swell passing through them in turn: at rest, and at every moment, the whole art shows.
  const wave = layers.filter((l) => motion[l] === "wave");
  if (wave.length)
    css.push(
      `@keyframes pc-sp-${k}-wave{0%,100%{opacity:.4}28%{opacity:1}64%{opacity:.7}}`,
      ...wave.map((l, i) => `${sel(l)}{animation:pc-sp-${k}-wave ${period}s ease-in-out ${(((i - wave.length) * period) / wave.length).toFixed(2)}s infinite}`),
    );
  return css;
}

/** Phases cross-faded in turn; at every moment they sum to one. */
function cycleCss(k: string, layers: readonly string[], period: number): string[] {
  const n = layers.length;
  const at = (j: number) => ((j * 100) / n).toFixed(3);
  return layers.flatMap((l, i) => {
    const frames =
      i === 0
        ? `0%,100%{opacity:1}${at(1)}%,${at(n - 1)}%{opacity:0}`
        : `${i === 1 ? "0%" : `0%,${at(i - 1)}%`}{opacity:0}${at(i)}%{opacity:1}${i + 1 < n ? `${at(i + 1)}%,100%` : "100%"}{opacity:0}`;
    return [`@keyframes pc-sp-${k}-${l}{${frames}}`, `.sp-${k}-${l}{animation:pc-sp-${k}-${l} ${period}s linear infinite}`];
  });
}

/** Still: every light on, nothing moving (Aurora on its first phase), under Reduce Motion and Battery saver. */
export const still = (on: string[], off: string[]) => {
  const rules = (pre: string) =>
    `${on.map((x) => pre + x).join(",")}{animation:none;opacity:1}` + (off.length ? `${off.map((x) => pre + x).join(",")}{animation:none;opacity:0}` : "");
  return `@media (prefers-reduced-motion: reduce){${rules("")}}${rules("html[data-battery-saver] ")}`;
};

export function v3ShowpieceCss(id: string): string {
  const spec = liveSpec(id)!;
  const { key: k, layers, shine, pulse, motion, run } = spec;
  const period = spec.period ?? 6;
  const css: string[] = [];
  // Unscoped (the class names are the showpiece's own): the stage 6 cards (jzcard) carry this CSS without a .pcard.
  const sel = (l: string) => `.sp-${k}-${l}`;
  if (k === "nc") {
    // Each colour flickers on (a stutter, then full), then hums; the second colour a beat later.
    css.push(
      `@keyframes pc-sp-nc-on{0%{opacity:0}6%{opacity:.85}10%{opacity:.08}18%{opacity:1}23%{opacity:.3}30%,100%{opacity:1}}`,
      `@keyframes pc-sp-nc-hum{0%,100%{opacity:1}45%{opacity:.86}71%{opacity:.97}72%{opacity:.62}73.5%{opacity:.96}}`,
      `${sel("cyan")}{opacity:0;animation:pc-sp-nc-on 1.4s linear .2s both,pc-sp-nc-hum 6.2s ease-in-out 1.6s infinite}`,
      `${sel("mag")}{opacity:0;animation:pc-sp-nc-on 1.4s linear .75s both,pc-sp-nc-hum 7.9s ease-in-out 2.15s infinite}`,
    );
  }
  if (k === "gc") {
    css.push(
      `@keyframes pc-sp-gc-breathe{0%,100%{opacity:.62}50%{opacity:1}}`,
      `${sel("lit")}{animation:pc-sp-gc-breathe 5.2s ease-in-out infinite}`,
    );
  }
  if (k === "au") {
    // Three phases, each at full in turn; the three always sum to one (the light added, never doubled or lost).
    css.push(
      `@keyframes pc-sp-au-a{0%,100%{opacity:1}33.333%{opacity:0}66.667%{opacity:0}}`,
      `@keyframes pc-sp-au-b{0%{opacity:0}33.333%{opacity:1}66.667%,100%{opacity:0}}`,
      `@keyframes pc-sp-au-c{0%,33.333%{opacity:0}66.667%{opacity:1}100%{opacity:0}}`,
      ...layers.map((l) => `${sel(l)}{animation:pc-sp-au-${l} 18s linear infinite}`),
    );
  }
  if (motion === "flicker") {
    // Each tube flickers on in turn (a stutter, then full), then hums.
    css.push(
      `@keyframes pc-sp-${k}-on{0%{opacity:0}6%{opacity:.85}10%{opacity:.08}18%{opacity:1}23%{opacity:.3}30%,100%{opacity:1}}`,
      `@keyframes pc-sp-${k}-hum{0%,100%{opacity:1}45%{opacity:.86}71%{opacity:.97}72%{opacity:.62}73.5%{opacity:.96}}`,
      ...layers.map((l, i) => `${sel(l)}{opacity:0;animation:pc-sp-${k}-on 1.4s linear ${(0.2 + i * 0.45).toFixed(2)}s both,pc-sp-${k}-hum ${(6.2 + i * 0.85).toFixed(2)}s ease-in-out ${(1.6 + i * 0.45).toFixed(2)}s infinite}`),
    );
  }
  if (motion === "breathe") {
    // The first layer breathes; the rest hold steady.
    css.push(`@keyframes pc-sp-${k}-breathe{0%,100%{opacity:.7}50%{opacity:1}}`, `${sel(layers[0]!)}{animation:pc-sp-${k}-breathe ${period}s ease-in-out infinite}`);
  }
  if (motion === "beat") {
    // A heartbeat, in time with the sweep crossing the peak (52 % of the way): lub, dub, rest.
    css.push(
      `@keyframes pc-sp-${k}-beat{0%,46%{opacity:.55}52%{opacity:1}57%{opacity:.7}62%{opacity:1}74%,100%{opacity:.55}}`,
      ...layers.map((l) => `${sel(l)}{animation:pc-sp-${k}-beat ${period}s linear infinite}`),
    );
  }
  if (motion === "cycle" && k !== "au") css.push(...cycleCss(k, layers, period));
  if (motion && typeof motion === "object") css.push(...layerMotionCss(k, motion, period, layers));
  if (run) {
    const y = run.axis === "y";
    const travel = (y ? 112 : 300) + 2 * run.width + 40;
    const t = y ? "translateY" : "translateX";
    css.push(
      run.linear
        ? `@keyframes pc-sp-${k}-sweep{0%{transform:${t}(0)}100%{transform:${t}(${travel}px)}}`
        : `@keyframes pc-sp-${k}-sweep{0%{transform:${t}(0)}60%,100%{transform:${t}(${travel}px)}}`,
      `.sp-${k}-run{animation:pc-sp-${k}-sweep ${run.period}s ${run.linear ? "linear" : "ease-in-out"} infinite}`,
    );
  }
  if (pulse) {
    css.push(
      `@keyframes pc-sp-${k}-run{0%{stroke-dashoffset:9}70%,100%{stroke-dashoffset:-100}}`,
      `.sp-${k}-pulse path{animation:pc-sp-${k}-run 3.3s cubic-bezier(.45,0,.55,1) infinite;animation-delay:inherit}`,
    );
  }
  if (shine) {
    css.push(
      `@keyframes pc-sp-${k}-shine{0%{transform:translateX(0)}55%,100%{transform:translateX(${k === "nc" ? 420 : 430}px)}}`,
      `.sp-${k}-shine{animation:pc-sp-${k}-shine ${k === "nc" ? 5.5 : 4.6}s ease-in-out 1.2s infinite}`,
    );
  }
  const rest = resting(spec);
  const on = layers.filter((l) => !rest.includes(l)).map(sel);
  const off = [
    ...rest.map(sel),
    ...(run ? [`.sp-${k}-run`] : []),
    ...(pulse ? [`.sp-${k}-pulses`, `.sp-${k}-pulse path`] : []),
    ...(shine ? [`.sp-${k}-shine`] : []),
  ];
  css.push(still(on, off));
  return css.join("");
}
