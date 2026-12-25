/**
 * How dark the shade behind a tile's stars and name must be (25 Dec 2026, Joe: the picture keeps its colour down to the
 * name). Measured on the finished 208 px tile, for the shade and the ink the card draws (tokens.css --jz-tile-fade,
 * --jz-tile-ink): the least opacity at which, wherever on its rows they fall,
 *
 *  - the name has 5:1 against the brightest spot behind it (WCAG asks 4.5:1; its own soft shadow is not counted);
 *  - the motif, in its family's colour, and a gold star have 3:1 against the brightest star-sized patch behind them;
 *
 * and never under FLOOR, so that a busy picture stays calm behind small letters.
 */
import { readFileSync } from "node:fs";

import { createCanvas, loadImage } from "@napi-rs/canvas";

import { arcadeGroupOf } from "../../../src/lib/duel/arcadeGroups";
import { puzzleDef } from "../../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../../src/lib/duel/types";

import { clearFrom } from "./photoSpecs";

const N = 208;
const SHADE = [4, 6, 12] as const;
const INK = "#F4F6FC";
const FLOOR = 0.36;
const tokens = readFileSync("src/design/tokens.css", "utf8");
const token = (name: string): string => {
  const value = new RegExp(`${name}: ([^;]+);`).exec(tokens)?.[1]?.trim() ?? "";
  const other = /^var\((--[a-z-]+)\)$/.exec(value)?.[1];
  return other ? token(other) : value;
};
const channel = (v: number) => (v <= 10.31 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (rgb: readonly number[]) => 0.2126 * channel(rgb[0]!) + 0.7152 * channel(rgb[1]!) + 0.0722 * channel(rgb[2]!);
const ofHex = (hex: string) => luminance([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** The brightest `size` px square's mean colour in the rows from `top` to `bottom` (shares), between the foot's sides. */
function brightest(data: Uint8ClampedArray, top: number, bottom: number, size: number): number[] {
  let best = [0, 0, 0];
  for (let y = Math.floor(top * N); y + size <= bottom * N; y++)
    for (let x = Math.floor(0.06 * N); x + size <= 0.94 * N; x++) {
      const sum = [0, 0, 0];
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) for (let c = 0; c < 3; c++) sum[c]! += data[((y + j) * N + x + i) * 4 + c]!;
      const mean = sum.map((v) => v / (size * size));
      if (luminance(mean) > luminance(best)) best = mean;
    }
  return best;
}

export async function shadeOf(type: string): Promise<number> {
  const img = await loadImage(readFileSync(`public/tiles/${type}.webp`));
  const canvas = createCanvas(N, N);
  const c = canvas.getContext("2d");
  c.drawImage(img, 0, 0, N, N);
  const data = c.getImageData(0, 0, N, N).data;
  const stars = clearFrom(type) + 0.01;
  const name = stars + 0.1;
  const group = arcadeGroupOf(type as PuzzleType);
  const motif = ofHex(token(`--jz-motif-${group ?? puzzleDef(type as PuzzleType).category}`));
  const wants: [behind: number[], ink: number, ratio: number][] = [
    [brightest(data, name, 0.93, 2), ofHex(INK), 5],
    [brightest(data, name, 0.93, 14), motif, 3],
    [brightest(data, stars, name, 14), ofHex(token("--jz-gold")), 3],
  ];
  for (let a = FLOOR; a < 0.9; a += 0.02)
    if (wants.every(([behind, ink, ratio]) => contrast(ink, luminance(behind.map((v, i) => v * (1 - a) + SHADE[i]! * a))) >= ratio)) return Math.round(a * 100) / 100;
  return 0.9;
}
