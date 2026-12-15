/**
 * Game screenshot audit, Dec 2026 (report only): contact sheets from the raw frames in .shots/game-audit-dec-2026.
 *   - one sheet per arcade group (Retro, Sports, Cards & Board, Action, Strategy): each game's start, mid and end frame;
 *   - one sheet per puzzle category: each game's four levels at 390x844 over its four levels at 375x667, every frame
 *     labelled with game, level and size and, under it, the board's share of the screen's height and its smallest cell.
 *     A frame the report flags has a red edge and its flags printed (docs/game-audit-dec-2026/report.md has the figures).
 *
 *   bun scripts/audit-dec-2026/sheets.ts [--in=.shots/game-audit-dec-2026] [--out=screenshots/game-audit-dec-2026]
 *       [--arcade-scale=0.42] [--puzzle-scale=0.36] [--quality=84]
 *
 * JPEG sheets, each kept under about 3 MB (the tool lowers the quality in steps until it is).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";

import { ARCADE_GROUPS } from "../../src/lib/duel/arcadeGroups";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { puzzleDef } from "../../src/lib/duel/registry";
import type { PuzzleType } from "../../src/lib/duel/types";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { ARCADE_GAMES } from "./arcade-capture";
import { allFlags, gridCell, type PuzzleRow } from "./flags";
import { PUZZLE_GAMES } from "./puzzle-capture";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const IN = opt("in") ?? ".shots/game-audit-dec-2026";
const OUT = opt("out") ?? "screenshots/game-audit-dec-2026";
const ARCADE_SCALE = Number(opt("arcade-scale") ?? 0.6);
const PUZZLE_SCALE = Number(opt("puzzle-scale") ?? 0.36);
const MAX_BYTES = 3_000_000;
GlobalFonts.registerFromPath("public/fonts/archivo-var-latin.woff2", "Archivo");
const FONT = "Archivo, sans-serif";

const BG = "#0b0b10";
const INK = "#f1f1f4";
const DIM = "#9a9aa8";
const RED = "#ff5a5a";

function encode(canvas: ReturnType<typeof createCanvas>): Buffer {
  let q = Number(opt("quality") ?? 84);
  for (;;) {
    const buf = canvas.toBuffer("image/jpeg", q);
    if (buf.length <= MAX_BYTES || q <= 40) return buf;
    q -= 8;
  }
}

function text(g: SKRSContext2D, s: string, x: number, y: number, font: string, colour: string, align: CanvasTextAlign = "left") {
  g.font = font;
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(s, x, y);
}

async function img(path: string) {
  return existsSync(path) ? loadImage(readFileSync(path)) : null;
}

async function arcadeSheet(group: { id: string; label?: string; name?: string; games: string[] }) {
  const games = ARCADE_GAMES.filter((g) => group.games.includes(g));
  const title = (group as { label?: string; name?: string }).label ?? (group as { name?: string }).name ?? group.id;
  const fw = Math.round(390 * ARCADE_SCALE);
  const fh = Math.round(844 * ARCADE_SCALE);
  const gap = 6;
  const pad = 16;
  const blockW = fw * 3 + gap * 2;
  const cols = 2;
  const labelH = 34;
  const rows = Math.ceil(games.length / cols);
  const W = pad + cols * (blockW + pad);
  const H = 56 + rows * (labelH + fh + pad);
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  g.fillStyle = BG;
  g.fillRect(0, 0, W, H);
  text(g, `${title} · arcade · Normal · 390×844 @2x · start, mid-play (busiest), end`, pad, 34, `700 20px ${FONT}`, INK);
  const report = existsSync(join(IN, "arcade-report.json")) ? JSON.parse(readFileSync(join(IN, "arcade-report.json"), "utf8")) : {};
  for (let i = 0; i < games.length; i++) {
    const game = games[i]!;
    const x0 = pad + (i % cols) * (blockW + pad);
    const y0 = 56 + Math.floor(i / cols) * (labelH + fh + pad);
    const r = report[game] as { input?: string; score?: string | null; error?: string } | undefined;
    text(g, gameDisplayName(game as PuzzleType), x0, y0 + 16, `700 16px ${FONT}`, INK);
    text(g, `${game}${r?.score ? ` · bot run ${r.score}` : ""}${r?.input?.startsWith("scripted") ? " · scripted input" : ""}${r?.error ? ` · ERROR ${r.error.slice(0, 40)}` : ""}`, x0, y0 + 30, `11px ${FONT}`, r?.error ? RED : DIM);
    for (const [k, phase] of (["start", "mid", "end"] as const).entries()) {
      const im = await img(join(IN, "arcade", group.id, `${game}-${phase}.png`));
      const x = x0 + k * (fw + gap);
      if (im) g.drawImage(im, x, y0 + labelH, fw, fh);
      else {
        g.strokeStyle = RED;
        g.strokeRect(x, y0 + labelH, fw, fh);
        text(g, "missing", x + fw / 2, y0 + labelH + fh / 2, `12px ${FONT}`, RED, "center");
      }
      text(g, phase, x + 4, y0 + labelH + fh - 5, `700 10px ${FONT}`, "#ffffffcc");
    }
  }
  return { name: `sheet-arcade-${group.id}.jpg`, canvas: c };
}

async function puzzleSheet(category: string, rows: Record<string, PuzzleRow>) {
  const games = PUZZLE_GAMES.filter((g) => puzzleDef(g).category === category);
  const flagged = allFlags(rows);
  const f1 = { w: Math.round(390 * PUZZLE_SCALE), h: Math.round(844 * PUZZLE_SCALE) };
  const f2 = { w: Math.round(375 * PUZZLE_SCALE), h: Math.round(667 * PUZZLE_SCALE) };
  const gap = 5;
  const pad = 16;
  const cellW = Math.max(f1.w, f2.w);
  const blockW = cellW * 4 + gap * 3;
  const cols = 2;
  const labelH = 30;
  const capH = 26; // two label lines under each frame
  const blockH = labelH + f1.h + capH + f2.h + capH + pad;
  const nrows = Math.ceil(games.length / cols);
  const W = pad + cols * (blockW + pad);
  const H = 56 + nrows * blockH;
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  g.fillStyle = BG;
  g.fillRect(0, 0, W, H);
  text(g, `${category[0]!.toUpperCase()}${category.slice(1)} puzzles · every level · 390×844 (top row) and 375×667 (bottom row) @2x · board untouched, round as dealt`, pad, 34, `700 18px ${FONT}`, INK);
  for (let i = 0; i < games.length; i++) {
    const game = games[i]!;
    const x0 = pad + (i % cols) * (blockW + pad);
    const y0 = 56 + Math.floor(i / cols) * blockH;
    text(g, gameDisplayName(game), x0, y0 + 16, `700 16px ${FONT}`, INK);
    text(g, game, x0 + 4 + g.measureText(gameDisplayName(game)).width + 6, y0 + 16, `11px ${FONT}`, DIM);
    const levels = levelsOf(game);
    for (const [row, size] of (["390x844", "375x667"] as const).entries()) {
      const fr = row === 0 ? f1 : f2;
      const y = y0 + labelH + (row === 0 ? 0 : f1.h + capH);
      for (const [k, level] of levels.entries()) {
        const x = x0 + k * (cellW + gap);
        const im = await img(join(IN, "puzzles", category, `${game}-${level}-${size}.png`));
        const key = `${game}|${level}|${size}`;
        const r = rows[key];
        const flags = flagged[key] ?? [];
        if (im) g.drawImage(im, x, y, fr.w, fr.h);
        else {
          g.strokeStyle = RED;
          g.strokeRect(x, y, fr.w, fr.h);
          text(g, "missing", x + fr.w / 2, y + fr.h / 2, `11px ${FONT}`, RED, "center");
        }
        if (flags.length) {
          g.strokeStyle = RED;
          g.lineWidth = 2;
          g.strokeRect(x + 1, y + 1, fr.w - 2, fr.h - 2);
          g.lineWidth = 1;
        }
        const f = r?.ok ? r.figures : null;
        text(g, `${level} · ${size}`, x + 1, y + fr.h + 11, `700 10px ${FONT}`, INK);
        text(g, f ? `board ${Math.round((f.boardHShare ?? 0) * 100)}% · cell ${gridCell(game, f) == null ? "–" : `${Math.round(f.cell!)}px`}` : "no figures", x + 1, y + fr.h + 22, `10px ${FONT}`, flags.length ? RED : DIM);
      }
    }
  }
  return { name: `sheet-puzzles-${category}.jpg`, canvas: c };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const only = args.filter((a) => !a.startsWith("--"));
  const out: { name: string; canvas: ReturnType<typeof createCanvas> }[] = [];
  if (!only.length || only.includes("arcade"))
    for (const group of ARCADE_GROUPS) out.push(await arcadeSheet(group as never));
  if (!only.length || only.includes("puzzles")) {
    const reportPath = join(IN, "puzzle-report.json");
    const rows = existsSync(reportPath) ? (JSON.parse(readFileSync(reportPath, "utf8")) as Record<string, PuzzleRow>) : {};
    for (const category of ["word", "number", "speed", "attention", "pattern", "logic"]) out.push(await puzzleSheet(category, rows));
  }
  for (const { name, canvas } of out) {
    const buf = encode(canvas);
    writeFileSync(join(OUT, name), buf);
    console.log(`${name}: ${canvas.width}x${canvas.height}, ${(buf.length / 1e6).toFixed(2)} MB`);
  }
}

if (import.meta.main) await main();
