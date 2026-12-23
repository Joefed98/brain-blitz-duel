/**
 * Records the legacy fixture for the comebacks build 2 (18 Dec 2026: Ball Tracker, Turntable, Top Bins and Home Run
 * return on new stamps; docs/mockups/retired-return-dec-2026/). Run on main BEFORE the new stamps (a checkout without
 * them): every stored puzzle-and-answer pair for the four games found in scripts/fixtures (replay runs, earlier legacy
 * fixtures, witnesses), plus fresh deals at every level with an empty answer and, for Turntable, the fairness kit's
 * answers (nothing, spam, four skill levels), each with the grade main gave it. comebacks2-legacy-check regrades every
 * case and requires the same score, verdict and stored parts.
 *
 *   bun scripts/comebacks2-legacy-record.ts [out=scripts/fixtures/comebacks-dec-2026-legacy.json.gz]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { LEVELS as SKILL_LEVELS, SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";

export const COMEBACK_TYPES = ["balltrack", "rings", "freekick", "homerun"] as const satisfies readonly PuzzleType[];

export interface ComebackCase {
  type: PuzzleType;
  source: string;
  puzzle: PuzzleData;
  answer: string;
  ms: number;
  score: number;
  isCorrect: boolean;
  parts: unknown;
}

const WANT = new Set<string>(COMEBACK_TYPES);

/** Every {puzzle, answer} pair for the four games anywhere inside a fixture's JSON. */
function walk(node: unknown, found: { puzzle: PuzzleData; answer: string; ms: number }[], depth = 0): void {
  if (!node || typeof node !== "object" || depth > 12) return;
  if (Array.isArray(node)) {
    for (const x of node) walk(x, found, depth + 1);
    return;
  }
  const o = node as Record<string, unknown>;
  const p = o["puzzle"] as { type?: unknown } | undefined;
  if (p && typeof p === "object" && typeof p.type === "string" && WANT.has(p.type) && typeof o["answer"] === "string") {
    const ms = typeof o["ms"] === "number" ? (o["ms"] as number) : typeof o["msRemaining"] === "number" ? (o["msRemaining"] as number) : 0;
    found.push({ puzzle: p as PuzzleData, answer: o["answer"] as string, ms });
  }
  for (const v of Object.values(o)) walk(v, found, depth + 1);
}

function readFixture(path: string): unknown {
  const raw = readFileSync(path);
  const text = path.endsWith(".gz") ? gunzipSync(raw).toString("utf8") : raw.toString("utf8");
  return JSON.parse(text);
}

if (import.meta.main) {
  const out = process.argv[2] ?? "scripts/fixtures/comebacks-dec-2026-legacy.json.gz";
  const cases: ComebackCase[] = [];
  const seen = new Set<string>();
  const add = (source: string, puzzle: PuzzleData, answer: string, ms: number) => {
    const key = hashText(JSON.stringify(puzzle) + "|" + answer + "|" + ms);
    if (seen.has(String(key))) return;
    seen.add(String(key));
    const g = gradeAnswer(puzzle, answer, ms);
    cases.push({ type: puzzle.type, source, puzzle, answer, ms, score: g.score, isCorrect: g.isCorrect, parts: (g.extra as { parts?: unknown } | null)?.parts ?? null });
  };
  const files: string[] = [];
  const list = (dir: string) => {
    for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ent.isDirectory()) list(`${dir}/${ent.name}`);
      else if (/\.json(\.gz)?$/.test(ent.name) && !ent.name.startsWith("comebacks-")) files.push(`${dir}/${ent.name}`);
    }
  };
  list("scripts/fixtures");
  list("src/lib/duel/bundledDemos");
  for (const path of files) {
    const name = path;
    let data: unknown;
    try {
      data = readFixture(path);
    } catch {
      continue;
    }
    const found: { puzzle: PuzzleData; answer: string; ms: number }[] = [];
    walk(data, found);
    for (const f of found.slice(0, 400)) add(name, f.puzzle, f.answer, f.ms);
  }
  // Fresh deals at every level (as main deals them today), each with an empty answer; Turntable with the kit's answers too.
  for (const type of COMEBACK_TYPES) {
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      for (let s = 0; s < 6; s++) {
        const seed = 9100 + s * 41 + level.length;
        let puzzle: PuzzleData;
        try {
          puzzle = withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, level }));
        } catch {
          continue;
        }
        add(`deal:${level}`, puzzle, "", 0);
        const kit = KITS[type];
        if (!kit) continue;
        const limit = puzzleTimeLimitMs(puzzle);
        add(`kit:${level}:nothing`, puzzle, kit.nothing(puzzle), 0);
        const rng = makeRng(hashText(`comebacks:${type}:${seed}`));
        for (const sp of kit.spam(puzzle, rng, limit).slice(0, 2)) add(`kit:${level}:spam`, puzzle, sp.answer, 0);
        for (const skill of SKILL_LEVELS) {
          let play;
          try {
            play = kit.play(puzzle, makeRng(hashText(`comebacks:${type}:${seed}:${skill}`)), SKILLS[skill], limit);
          } catch {
            continue;
          }
          const steps = play.steps.filter((st) => st.atMs <= limit);
          const last = steps[steps.length - 1];
          if (!last) continue;
          add(`kit:${level}:${skill}`, puzzle, last.answer, Math.max(0, limit - last.atMs));
          const mid = steps[Math.floor(steps.length / 2)]!;
          add(`kit:${level}:${skill}:mid`, puzzle, mid.answer, 0);
        }
      }
    }
  }
  for (const type of COMEBACK_TYPES) {
    const mine = cases.filter((c) => c.type === type);
    const stamps = new Map<string, number>();
    for (const c of mine) {
      const p = c.puzzle as unknown as Record<string, unknown>;
      const k = `${p["btRev"] ?? p["ringsRev"] ?? p["fkRev"] ?? p["freekickRev"] ?? p["homerunRev"] ?? p["hrRev"] ?? "-"}`;
      stamps.set(k, (stamps.get(k) ?? 0) + 1);
    }
    console.log(type, mine.length, "cases; stamps", JSON.stringify(Object.fromEntries(stamps)));
  }
  writeFileSync(out, gzipSync(JSON.stringify(cases)));
  console.log(`${cases.length} cases → ${out}`);
}
