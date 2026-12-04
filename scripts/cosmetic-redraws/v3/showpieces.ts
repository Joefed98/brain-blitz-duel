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
}

export const V3_SHOWPIECES: Record<string, Showpiece> = {
  "card-art.neon-circuit": { key: "nc", layers: ["cyan", "mag"], shine: true },
  "card-art.gold-circuit": { key: "gc", layers: ["lit"], shine: true, pulse: "#FFD27A" },
  "card-art.aurora": { key: "au", layers: ["a", "b", "c"] },
};

/** The showpieces' pieces beside the base: its layers and its shine mask. */
export const showpiecePieces = (id: string, base: string): string[] => {
  const s = V3_SHOWPIECES[id];
  return s ? [...s.layers.map((l) => `${base}.${l}`), ...(s.shine ? [`${base}.shine`] : [])] : [];
};

/** The name's column (with the title and number under it): no pulse runs here. */
const TEXT_COLUMN = { x: 56, y: 16, w: 130, h: 74 };
const ADD = "mix-blend-mode:screen;mix-blend-mode:plus-lighter";

const pathOf = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

export function v3ShowpieceMarkup(id: string, d: V2Art, base: string): string {
  const s = V3_SHOWPIECES[id];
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
    `<linearGradient id="${p}sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06080F" stop-opacity="${shade}"></stop><stop offset="${(to * 0.55).toFixed(2)}" stop-color="#06080F" stop-opacity="${(shade * 0.55).toFixed(2)}"></stop><stop offset="${to}" stop-color="#06080F" stop-opacity="0"></stop></linearGradient>` +
    `<linearGradient id="${p}veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06080F" stop-opacity="0.72"></stop><stop offset="0.72" stop-color="#06080F" stop-opacity="0.66"></stop><stop offset="0.92" stop-color="#06080F" stop-opacity="0.25"></stop><stop offset="1" stop-color="#06080F" stop-opacity="0.1"></stop></linearGradient>` +
    (pulses
      ? `<mask id="${p}tm" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="112"><rect width="300" height="112" fill="#FFFFFF"></rect><rect x="${TEXT_COLUMN.x}" y="${TEXT_COLUMN.y}" width="${TEXT_COLUMN.w}" height="${TEXT_COLUMN.h}" fill="#000000"></rect></mask>`
      : "") +
    (s.shine
      ? `<mask id="${p}shm" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="112"><image href="${IMG(`${base}.shine`)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image></mask>` +
        `<linearGradient id="${p}sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF6E0" stop-opacity="0"></stop><stop offset="0.5" stop-color="#FFF6E0" stop-opacity="0.7"></stop><stop offset="1" stop-color="#FFF6E0" stop-opacity="0"></stop></linearGradient>`
      : "") +
    // Isolated: the light layers add to the art alone, never to the card behind it.
    `</defs><g clip-path="url(#${p}c)" style="isolation:isolate">` +
    `<image href="${IMG(base)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image>` +
    s.layers
      .map((l, i) => `<image class="sp-${k}-${l}" style="${ADD}${k === "au" && i > 0 ? ";opacity:0" : ""}" href="${IMG(`${base}.${l}`)}" x="0" y="0" width="300" height="112" preserveAspectRatio="xMidYMid slice"></image>`)
      .join("") +
    (pulses ? `<g class="sp-${k}-pulses" mask="url(#${p}tm)" style="${ADD}">${pulses}</g>` : "") +
    (s.shine ? `<g mask="url(#${p}shm)" style="${ADD}"><g class="sp-${k}-shine"><rect x="-70" y="-20" width="60" height="160" fill="url(#${p}sw)" transform="skewX(-22)"></rect></g></g>` : "") +
    `<rect width="300" height="112" fill="url(#${p}sh)"></rect>` +
    `<rect class="pc-strip-veil" width="300" height="112" fill="url(#${p}veil)"></rect>` +
    `</g>`
  );
}

/** Still: every light on, nothing moving (Aurora on its first phase), under Reduce Motion and Battery saver. */
const still = (on: string[], off: string[]) => {
  const rules = (pre: string) =>
    `${on.map((x) => pre + x).join(",")}{animation:none;opacity:1}` + (off.length ? `${off.map((x) => pre + x).join(",")}{animation:none;opacity:0}` : "");
  return `@media (prefers-reduced-motion: reduce){${rules("")}}${rules("html[data-battery-saver] ")}`;
};

export function v3ShowpieceCss(id: string): string {
  const { key: k, layers, shine, pulse } = V3_SHOWPIECES[id];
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
  const on = k === "au" ? [sel("a")] : layers.map(sel);
  const off = [
    ...(k === "au" ? layers.slice(1).map(sel) : []),
    ...(pulse ? [`.sp-${k}-pulses`, `.sp-${k}-pulse path`] : []),
    ...(shine ? [`.sp-${k}-shine`] : []),
  ];
  css.push(still(on, off));
  return css.join("");
}
