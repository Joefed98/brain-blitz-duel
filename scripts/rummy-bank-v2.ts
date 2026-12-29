/**
 * Rummy Rush's rummyRev 2 deals (22 Dec 2026, docs/gameplay/games/rummy.md): writes src/lib/arcade/cards/rummyDealsV2.data.ts
 * and the proof lines scripts/fixtures/rummy-solutions-v2.json.
 *
 * Every candidate shuffle is played by the no-peek panel (rummy-panel.ts: sixteen careful styles that never see the
 * stock). A deal's turn par is the RUMMY_PAR_RANK-th fewest turns any of them takes, so par is a figure play without
 * hidden cards has met; its proof line is the panel's quickest run. A level keeps the deals inside its row of RULES:
 * what the opening hand holds, its par, how many opening cards a set and a run both want (competing uses), and how far
 * the panel's middle style runs past par (rebuilding: how often a sensible plan has to be given up).
 *
 *   bun scripts/rummy-bank-v2.ts            # rebuild (~90 s)
 *   bun scripts/rummy-bank-v2.ts --check    # rebuild in memory and compare byte for byte
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rummyArrange, rummyDealCards, rummyInitFrom } from "../src/lib/arcade/cards/rummy";
import { RUMMY_PANEL, rummyCompeting, rummyPanelLine, type RummyLine } from "./rummy-panel";

/** Trial values, for Joe's tuning. */
export const RUMMY_PAR_RANK = 4;
export const RUMMY_V2_DEALS_A_LEVEL = 200;
const MAX_TURNS = 40;
const RULES = {
  easy: { melded: 3, parMin: 3, parMax: 10, competingMin: 0, extraMin: 0, extraMax: 2 },
  normal: { melded: 0, parMin: 6, parMax: 12, competingMin: 0, extraMin: 0, extraMax: 4 },
  hard: { melded: 0, parMin: 8, parMax: 13, competingMin: 1, extraMin: 5, extraMax: 9 },
  expert: { melded: 0, parMin: 8, parMax: 13, competingMin: 1, extraMin: 10, extraMax: 40 },
} as const;
type Level = keyof typeof RULES;
const LEVELS = Object.keys(RULES) as Level[];

function candidateSeed(i: number): number {
  return (Math.imul(i + 1, 0x9e3779b1) ^ 0x2c1b3c6d) >>> 0;
}

const kept: Record<Level, { seed: number; par: number; line: RummyLine }[]> = { easy: [], normal: [], hard: [], expert: [] };
let i = 0;
for (; LEVELS.some((l) => kept[l].length < RUMMY_V2_DEALS_A_LEVEL); i++) {
  if (i > 200_000) throw new Error(`too few deals: ${LEVELS.map((l) => `${l} ${kept[l].length}`).join(", ")}`);
  const seed = candidateSeed(i);
  const hand = rummyDealCards(seed).hand;
  const melded = rummyArrange(hand).melded;
  const competing = rummyCompeting(hand);
  const open = LEVELS.filter((l) => kept[l].length < RUMMY_V2_DEALS_A_LEVEL && RULES[l].melded === melded && competing >= RULES[l].competingMin);
  if (!open.length) continue;
  const start = rummyInitFrom(seed, 0);
  const lines = RUMMY_PANEL.map((style) => rummyPanelLine(start, style, MAX_TURNS));
  const turns = lines.map((l) => l?.length ?? MAX_TURNS).sort((a, b) => a - b);
  const par = turns[RUMMY_PAR_RANK - 1]!;
  const extra = turns[RUMMY_PANEL.length / 2]! - par;
  const level = open.find((l) => par >= RULES[l].parMin && par <= RULES[l].parMax && extra >= RULES[l].extraMin && extra <= RULES[l].extraMax);
  if (!level) continue;
  kept[level].push({ seed, par, line: lines.filter((l) => l !== null).sort((a, b) => a.length - b.length)[0]! });
}

const data = `/**
 * Rummy Rush's rummyRev 2 deals: written by scripts/rummy-bank-v2.ts, do not edit. Each entry is [shuffle seed, turn par].
 * Par is a figure careful play without sight of the stock has met. The proof lines are
 * scripts/fixtures/rummy-solutions-v2.json (never shipped).
 */
export const RUMMY_DEALS_V2: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly [number, number])[]>> = {
${LEVELS.map((l) => `  ${l}: [\n${kept[l].map((d) => `    [${d.seed}, ${d.par}],`).join("\n")}\n  ],`).join("\n")}
};
`;
const fixture = `${JSON.stringify(Object.fromEntries(LEVELS.map((l) => [l, kept[l].map((d) => ({ seed: d.seed, par: d.par, line: d.line }))])))}\n`;
const root = join(import.meta.dir, "..");
const dataPath = join(root, "src/lib/arcade/cards/rummyDealsV2.data.ts");
const fixturePath = join(root, "scripts/fixtures/rummy-solutions-v2.json");
if (process.argv.includes("--check")) {
  const same = readFileSync(dataPath, "utf8") === data && readFileSync(fixturePath, "utf8") === fixture;
  console.log(`${same ? "PASS" : "FAIL"} rummyRev 2's deals rebuilt byte for byte (${i} candidates)`);
  process.exit(same ? 0 : 1);
}
writeFileSync(dataPath, data);
writeFileSync(fixturePath, fixture);
const mean = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);
console.log(`${i} candidates; ${LEVELS.map((l) => `${l}: ${kept[l].length} deals, mean par ${mean(kept[l].map((d) => d.par))}, quickest ${mean(kept[l].map((d) => d.line.length))}`).join("; ")}`);
