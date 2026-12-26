/**
 * game-motifs-check (stage 12, PR 1; presentation only; ~2 s, no browser). Proves:
 *  1. src/design/game-motifs/motifs.data.ts is exactly what docs/design/game-motifs/svg/ gives (scripts/game-motifs-build.ts),
 *     and the SVGs are fills only (every part a <path d>, no stroke or transform).
 *  2. Every active game (main's catalogue less RETIRED_TYPES) has a motif and a family; no motif is for a retired or unknown id.
 *  3. Every motif, drawn with Path2D at 24 px, stays inside 1–23 px, covers a solid share of its box, still shows at 16 px, and
 *     no two motifs are near copies of each other (their 24 px masks overlap less than 85 %, their 16 px coverage under 75 %).
 *  4. The colours: --jz-motif-<family> is the family colour on dark (each at least 3 : 1 on --jz-bg), a deeper ink on light
 *     pages at least 3 : 1 on the light page (#F3F4F8) and on white, and game screens take the bright colour back.
 *  5. GameMotif: decorative, its family colour, the size asked for, one {__html} object per motif (CLAUDE.md working rule 6),
 *     nothing for a game without a motif.
 *  6. The nine placements draw it (the header clock, round title, intro, reveal header, standings, round results, game page, the
 *     Daily strip, Home's featured game); the share card keeps each game's tile picture.
 *
 *   bun scripts/game-motifs-check.tsx
 */
import { readFileSync } from "node:fs";
import { createCanvas, Path2D as NapiPath2D } from "@napi-rs/canvas";
import { renderToStaticMarkup } from "react-dom/server";

import { GameMotif } from "../src/design/components/GameMotif";
import { MOTIF_PARTS } from "../src/design/game-motifs/motifs.data";
import { ACTIVE_PUZZLE_TYPES, PUZZLE_TYPES, isRetired } from "../src/lib/duel/catalogue";
import { MOTIF_FAMILIES, hasMotif, motifFamily } from "../src/lib/gameFrame/motif";
import { buildMotifData, MOTIF_DATA_FILE, MOTIF_SVG_DIR, motifFiles, motifParts } from "./game-motifs-build";

let failures = 0;
let assertions = 0;
function check(ok: boolean, message: string) {
  assertions++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${message}`);
  }
}

// 1. The data file and the drawings' rules.
check(readFileSync(MOTIF_DATA_FILE, "utf8") === buildMotifData(), `${MOTIF_DATA_FILE} is out of date: run bun scripts/game-motifs-build.ts`);
for (const file of motifFiles()) {
  const source = readFileSync(`${MOTIF_SVG_DIR}/${file}`, "utf8");
  let ok = true;
  try {
    motifParts(file, source);
  } catch (e) {
    ok = false;
    console.log(`  ${(e as Error).message}`);
  }
  check(ok, `${file}: fills only, every part a <path d>`);
  check(!/transform|stroke|<(?:circle|rect|ellipse|line|polyline|polygon|g|text)\b/.test(source), `${file}: no transform, stroke or other element`);
  check(!/#[0-9a-f]{3,8}\b|rgb\(/i.test(source), `${file}: no colour of its own (the family colour comes from CSS)`);
}

// 2. One motif for every active game, none for a retired or unknown one.
const keys = Object.keys(MOTIF_PARTS);
const active = [...ACTIVE_PUZZLE_TYPES];
for (const type of active) {
  check(hasMotif(type), `${type}: an active game has no motif`);
  const family = motifFamily(type);
  check(family !== null && MOTIF_FAMILIES.includes(family), `${type}: no motif family (${family})`);
}
for (const key of keys) {
  check((PUZZLE_TYPES as string[]).includes(key), `${key}: a motif for an id the catalogue lacks`);
  check(!(PUZZLE_TYPES as string[]).includes(key) || !isRetired(key as never), `${key}: a motif for a retired game`);
}
check(keys.length === active.length, `${keys.length} motifs for ${active.length} active games`);
check(!keys.includes("stroop"), "Mixed Signals (retired) has no motif");
const perFamily = new Map<string, number>();
for (const type of active) perFamily.set(motifFamily(type)!, (perFamily.get(motifFamily(type)!) ?? 0) + 1);
for (const family of MOTIF_FAMILIES) check((perFamily.get(family) ?? 0) > 0, `the ${family} family has a game`);

// 3. The drawings, rasterised with Path2D.
function mask(key: string, px: number): Uint8Array {
  const cv = createCanvas(px, px);
  const c = cv.getContext("2d");
  c.scale(px / 24, px / 24);
  c.fillStyle = "#fff";
  for (const [d, evenOdd] of MOTIF_PARTS[key as keyof typeof MOTIF_PARTS]) c.fill(new NapiPath2D(d), evenOdd ? "evenodd" : "nonzero");
  const data = c.getImageData(0, 0, px, px).data;
  const out = new Uint8Array(px * px);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3]! > 127 ? 1 : 0;
  return out;
}
const masks = new Map<string, Uint8Array>();
const S = 96; // 4 px a grid unit
for (const key of keys) {
  const m = mask(key, S);
  masks.set(key, m);
  let ink = 0;
  let minX = S;
  let minY = S;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      if (m[y * S + x]) {
        ink++;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
  const share = ink / (S * S);
  check(minX >= 4 && minY >= 4 && maxX < S - 4 && maxY < S - 4, `${key}: drawn inside 1–23 px of the grid (box ${minX / 4}–${(maxX + 1) / 4}, ${minY / 4}–${(maxY + 1) / 4})`);
  check(share >= 0.12 && share <= 0.72, `${key}: a solid silhouette, ${Math.round(share * 100)} % of its box (12–72 %)`);
  check(maxX - minX >= S * 0.55 || maxY - minY >= S * 0.55, `${key}: fills its box in at least one direction`);
  const small = mask(key, 16);
  check(small.reduce((a, b) => a + b, 0) >= 30, `${key}: still shows at 16 px`);
}
for (let i = 0; i < keys.length; i++)
  for (let j = i + 1; j < keys.length; j++) {
    const a = masks.get(keys[i]!)!;
    const b = masks.get(keys[j]!)!;
    let both = 0;
    let either = 0;
    for (let k = 0; k < a.length; k++) {
      both += a[k]! & b[k]!;
      either += a[k]! | b[k]!;
    }
    check(both / either < 0.85, `${keys[i]} and ${keys[j]}: near copies (${Math.round((100 * both) / either)} % overlap)`);
  }
// At 16 px too (Joe, 4 Dec 2026: none may look like another at 16 px; Double Take and Matchmaker overlapped 88 % there):
// each motif's anti-aliased 16 px coverage shares under 75 % with every other's.
function soft16(key: string): Float32Array {
  const cv = createCanvas(16, 16);
  const c = cv.getContext("2d");
  c.scale(16 / 24, 16 / 24);
  c.fillStyle = "#fff";
  for (const [d, evenOdd] of MOTIF_PARTS[key as keyof typeof MOTIF_PARTS]) c.fill(new NapiPath2D(d), evenOdd ? "evenodd" : "nonzero");
  const data = c.getImageData(0, 0, 16, 16).data;
  const out = new Float32Array(256);
  for (let i = 0; i < 256; i++) out[i] = data[i * 4 + 3]! / 255;
  return out;
}
const soft = new Map(keys.map((key) => [key, soft16(key)] as const));
for (let i = 0; i < keys.length; i++)
  for (let j = i + 1; j < keys.length; j++) {
    const a = soft.get(keys[i]!)!;
    const b = soft.get(keys[j]!)!;
    let low = 0;
    let high = 0;
    for (let k = 0; k < 256; k++) {
      low += Math.min(a[k]!, b[k]!);
      high += Math.max(a[k]!, b[k]!);
    }
    check(low / high < 0.75, `${keys[i]} and ${keys[j]}: alike at 16 px (${Math.round((100 * low) / high)} % shared)`);
  }

// 4. The colours (tokens.css).
const tokens = readFileSync("src/design/tokens.css", "utf8");
function lum(hex: string): number {
  const v = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
  return (y! + 0.05) / (x! + 0.05);
};
const rootBlock = tokens.slice(0, tokens.indexOf(':root[data-theme="light"] {'));
const lightBlock = /:root\[data-theme="light"\] \{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? "";
// Changed with Joe's approval, 6 Dec 2026 (batch: #617's feel callouts take the game screens' light tokens too).
const gameBlock = /:root\[data-theme="light"\] :is\(\.game-screen, \[data-skin-off\], \.pcard(?:, \.feel-callout-host)?\) \{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? "";
const valueOf = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim() ?? null;
const darkBg = valueOf(rootBlock, "--jz-bg") ?? "#04060C";
for (const family of MOTIF_FAMILIES) {
  const source = ["retro", "action", "sports", "cards", "strategy", "joulz"].includes(family) ? `--group-${family}` : `--category-${family}`;
  check(valueOf(rootBlock, `--jz-motif-${family}`) === `var(${source})`, `--jz-motif-${family} is ${source} on dark`);
  check(valueOf(gameBlock, `--jz-motif-${family}`) === `var(${source})`, `--jz-motif-${family} is ${source} again on light-theme game screens`);
  let bright = valueOf(rootBlock, source);
  if (bright?.startsWith("var(")) bright = valueOf(rootBlock, bright.slice(4, -1));
  check(Boolean(bright) && contrast(bright!, darkBg) >= 3, `${family}: the bright colour ${bright} is at least 3 : 1 on ${darkBg}`);
  const ink = valueOf(lightBlock, `--jz-motif-${family}`);
  check(Boolean(ink && /^#[0-9A-F]{6}$/i.test(ink)), `--jz-motif-${family} has a light-page ink`);
  if (ink) {
    check(contrast(ink, "#F3F4F8") >= 3, `${family}: the light ink ${ink} is ${contrast(ink, "#F3F4F8").toFixed(2)} : 1 on #F3F4F8 (3 : 1 at least)`);
    check(contrast(ink, "#FFFFFF") >= 3, `${family}: the light ink ${ink} is ${contrast(ink, "#FFFFFF").toFixed(2)} : 1 on white (3 : 1 at least)`);
  }
}
check(valueOf(lightBlock, "--jz-bg") === "#F3F4F8", "the light page is #F3F4F8 (the contrast this check holds is measured on it)");

// 5. The component.
for (const type of ["sudoku", "breaker", "pool"]) {
  const html = renderToStaticMarkup(<GameMotif type={type} size={16} />);
  check(/aria-hidden="true"/.test(html), `GameMotif ${type}: decorative`);
  check(html.includes(`data-game-motif="${type}"`), `GameMotif ${type}: marked`);
  check(html.includes(`var(--jz-motif-${motifFamily(type)})`), `GameMotif ${type}: its family colour`);
  check(/width:16px;height:16px/.test(html), `GameMotif ${type}: the size asked for`);
  check(!/stroke/.test(html), `GameMotif ${type}: fills only`);
}
check(renderToStaticMarkup(<GameMotif type="sudoku" tone="inherit" />).includes("color") === false, "tone inherit takes the text colour");
check(renderToStaticMarkup(<GameMotif type="stroop" />) === "", "a game without a motif draws nothing");
check(renderToStaticMarkup(<GameMotif type={undefined} />) === "", "no game draws nothing");
const a = GameMotif({ type: "tilt" }) as { props: { dangerouslySetInnerHTML: object } };
const b = GameMotif({ type: "tilt" }) as { props: { dangerouslySetInnerHTML: object } };
check(a.props.dangerouslySetInnerHTML === b.props.dangerouslySetInnerHTML, "one {__html} object per motif (no rewrite on each render)");

// 6. The nine placements (the share card keeps each game's tile picture).
const PLACEMENTS: [string, string, RegExp][] = [
  // Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): the header's motif moved from the label into the clock ring.
  ["header clock", "src/components/duel/PhoneShell.tsx", /<GameMotif[^>]*data-frame-motif/],
  ["round title", "src/components/duel/RoundTitle.tsx", /<GameMotif[^>]*data-round-title-motif/],
  ["intro", "src/components/duel/RoundIntro.tsx", /<GameMotif[^>]*data-intro-motif/],
  ["reveal header", "src/components/duel/AnswerReveal.tsx", /<GameMotif[^>]*data-reveal-motif/],
  ["standings", "src/components/duel/Standings.tsx", /<GameMotif[^>]*data-standings-motif/],
  ["round results (table)", "src/components/duel/RoundResultsTable.tsx", /<GameMotif[^>]*data-round-motif/],
  ["round results (two players)", "src/components/duel/RoundResult.tsx", /<GameMotif[^>]*data-round-motif/],
  ["game page", "src/components/games/GamePage.tsx", /<GameMotif[^>]*data-game-page-motif/],
  ["the Daily strip", "src/components/async/AsyncResults.tsx", /<GameMotif[^>]*data-daily-motif/],
  ["Home's featured game", "src/components/home/PlayerBanner.tsx", /<GameMotif[^>]*data-hp-motif/],
];
for (const [name, file, pattern] of PLACEMENTS) check(pattern.test(readFileSync(file, "utf8")), `${name} draws the motif (${file})`);
check(/gameType=\{puzzle\?\.type\}/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")), "the room passes the round's game to the results table");
// Each placement sits inside its line: none grows a box (sizes 12–20 here, the line heights they sit in are larger).
// Changed for Joe's review of #760 (18 Dec 2026, Hybrid A and reveal option B): the header clock and the reveal head each draw
// one 28 px motif inside their 46 px ring; every other placement stays at 20 px or less.
const RING_PLACEMENTS = new Set(["header clock", "reveal header"]);
for (const [name, file] of PLACEMENTS) {
  const sizes = [...readFileSync(file, "utf8").matchAll(/<GameMotif[^>]*size=\{(\d+)\}/g)].map((m) => Number(m[1]));
  if (RING_PLACEMENTS.has(name)) check(sizes.length === 1 && sizes[0] === 28, `${file}: one 28 px motif, in the 46 px ring`);
  else if (name === "game page") check(sizes.length === 1 && sizes[0] === 40, `${file}: one 40 px motif, on the poster's name plate`);
  else for (const size of sizes) check(size <= 20, `${file}: a ${size} px motif stays within its line`);
}
check(/width:\s*46px;\s*height:\s*46px;/.test(readFileSync("src/components/frame/timer.css", "utf8")) && /\.reveal-head-ring\s*\{[^}]*width:\s*46px;\s*height:\s*46px;/.test(readFileSync("src/components/results/reveal-strip.css", "utf8")), "the two 28 px motifs sit in 46 px rings");

console.log(`game-motifs-check: ${keys.length} motifs, ${MOTIF_FAMILIES.length} families, ${PLACEMENTS.length} placement checks; ${assertions} assertions.`);
if (failures) {
  console.log(`FAIL game-motifs-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log("PASS game-motifs-check");
