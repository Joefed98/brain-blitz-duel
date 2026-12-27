/**
 * The server's own marking code, for the phone (24 Dec 2026; docs/offline-practice.md "The phone's own score"). Node only:
 * imported by vite.config.ts and the checks, never by the app.
 *
 * It fills phoneGradeCode.ts with gradeAnswer.server.ts itself, bundled at build time and not copied by hand, so the phone and
 * the server can never mark by different code:
 *  - a file that is not server-only stays the app's own module (a game's simulation is not on the phone twice);
 *  - a server-only file in RULES (marking rules, no answers) is included;
 *  - every other server-only file (word lists, answer banks, board banks, generators, the database) is replaced by
 *    functions that throw, so its contents never reach the phone. A round whose marking needs one stays "Score pending";
 *  - the functions in SOLVERS (they search for a way out, for puzzles the phone does not mark) are replaced the same way.
 * With the switch off (src/config/offlineScoresConfig.ts), and always on the server, that file stays as written: empty.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { rolldown } from "rolldown";

const STUB = "\0server-only:";
const SRC = fileURLToPath(new URL("../../", import.meta.url));
/** The empty file the marking code takes the place of. */
const CODE = resolve(SRC, "lib/offline/phoneGradeCode.ts");
const GRADE = resolve(SRC, "lib/duel/gradeAnswer.server.ts");
/** How the server holds a queued run's time left to its round (practice.functions.ts gradePracticeRun). */
const CLOCK = resolve(SRC, "lib/duel/practiceReceipt.ts");
const ENTRY = "\0phone-grade-entry";
/** The full registry pulls in every game's screens; the catalogue has the same clock figures (game-catalogue-check). */
const REGISTRY = resolve(SRC, "lib/duel/registry.ts");
const CATALOGUE = resolve(SRC, "lib/duel/catalogue.ts");

/** The server-only files the phone may have: marking rules only. Nothing here holds an answer, a word list or a bank. */
export const RULES: readonly string[] = [
  "gradeAnswer", "commonGround", "roundTrip", "trueColours", "depth200", "numberDepth", "logicDepth", "logic", "pipesSolve", "solverProgress",
  "depth/ascend", "depth/chain", "depth/doubleTake", "depth/labyrinth", "depth/matchmaker", "depth/attentionStretch",
  "depth4/gems", "depth4/grade", "logicDec22/grade",
  "standard/grade", "standard/games", "standard/attention", "standard/ballTrack", "standard/blowFirst", "standard/blueprint", "standard/cups", "standard/grid",
  "standard/logic", "standard/number", "standard/pattern", "standard/snap", "standard/sprint", "standard/trio", "standard/untangle",
  "agreed/grade", "agreed/shell", "agreed/ballTrack", "agreed/flood", "agreed/loopline", "agreed/potions", "agreed/queens", "agreed/regions",
  "agreed/roundTrip", "agreed/tower",
].map((name) => `lib/duel/${name}.server.ts`);

/**
 * Solving code the phone must not have (Joe, 25 Dec 2026): how far a board is from solved, for the puzzles that stay "Score
 * pending". By the file the marking calls them in; the phone's copy throws in their place.
 */
export const SOLVERS: Readonly<Record<string, readonly string[]>> = {
  // Gridlock, Heave; and the retired sliding tiles and Brimful, which the phone does not mark either.
  "lib/duel/puzzleProgress.ts": ["unblockDistances", "pushDistanceFn", "tilesProgress", "measureDistances"],
  // Gridlock's cars in the way, Skid's slides left; the retired Jumbled.
  "lib/duel/standard/pattern.server.ts": ["gridlockChain", "slideDistance", "gradientMinimum"],
  "lib/duel/grade.ts": ["slideDistance"],
  "lib/duel/depth4/gems.server.ts": ["gemRouteLength"],
  // Topsy-Turvy, Labyrinth.
  "lib/duel/solverProgress.server.ts": ["gravityDistance"],
  "lib/duel/standard/attention.server.ts": ["mazeTourSteps"],
};

/** A file with its solvers taken out: declared here or imported, each name becomes a function that throws. */
export function withoutSolvers(file: string, text: string): string {
  let out = text;
  for (const name of SOLVERS[file] ?? []) {
    const declared = new RegExp(`^(export )?function ${name}\\b`, "m");
    const found = declared.exec(out);
    if (!new RegExp(`\\b${name}\\b`).test(out)) throw new Error(`phoneGradePlugin SOLVERS: ${name} is no longer in ${file}`);
    if (found) out = out.replace(declared, `function ${name}LeftOut`);
    else out = out.replace(/^import \{[^}]*\}/gm, (list) => list.replace(new RegExp(`\\b${name}\\b,?`), ""));
    out += `\n${found?.[1] ?? ""}function ${name}(..._: unknown[]): never { throw new Error("not on the phone: ${name}"); }\n`;
  }
  return out;
}

const IMPORTS = /^\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?from\s*)?["']([^"']+)["']/gm;
const serverOnly = (file: string) => /\.server\.tsx?$/.test(file);
const inSrc = (file: string) => file.slice(SRC.length).replaceAll("\\", "/");

function resolveSrc(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? resolve(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : spec.startsWith(SRC) ? spec : null;
  if (!base) return null;
  for (const end of ["", ".ts", ".tsx", "/index.ts", ".json"]) if (existsSync(base + end) && statSync(base + end).isFile()) return base + end;
  return null;
}

/** The names a file exports (its functions and constants; types vanish). */
function exportedNames(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const names = new Set([...text.matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)/gm)].map((m) => m[1]!));
  for (const m of text.matchAll(/^export\s*\{([^}]*)\}/gm))
    for (const part of m[1]!.split(",").map((s) => s.trim()).filter((s) => s && !s.startsWith("type "))) names.add(part.split(/\s+as\s+/).pop()!);
  return [...names];
}

export interface PhoneGradeBundle {
  code: string;
  /** Server-only files included, and those replaced by throwing stand-ins (paths under src/). */
  included: string[];
  left: string[];
  /** Every file read, for the dev server's watcher. */
  files: string[];
}

/** The marking code as one module. `external`: what the app's own modules are imported as (their paths by default). */
export async function phoneGradeBundle(): Promise<PhoneGradeBundle> {
  const deps = new Map<string, string[]>();
  const walk = (file: string): void => {
    if (deps.has(file)) return;
    const out: string[] = [];
    deps.set(file, out);
    if (file === REGISTRY || !/\.tsx?$/.test(file)) return;
    for (const m of readFileSync(file, "utf8").matchAll(IMPORTS)) {
      const to = resolveSrc(file, m[1]!);
      if (to) out.push(to);
    }
    out.forEach(walk);
  };
  walk(GRADE);
  walk(CLOCK);
  // A file that reaches a server-only file can't be the app's own module: it is bundled too.
  const mine = new Set([...deps.keys()].filter(serverOnly));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [file, to] of deps)
      if (!mine.has(file) && to.some((d) => mine.has(d))) {
        mine.add(file);
        grew = true;
      }
  }
  const included = new Set<string>();
  const left = new Set<string>();
  const bundle = await rolldown({
    input: ENTRY,
    platform: "browser",
    treeshake: { moduleSideEffects: false },
    // The app's own modules keep their full paths, for the build to find.
    makeAbsoluteExternalsRelative: false,
    plugins: [
      {
        name: "joulz-phone-grade-files",
        resolveId(spec: string, from: string | undefined) {
          if (spec === ENTRY) return spec;
          if (!from) return null;
          const file = resolveSrc(from, spec);
          if (!file) return { id: spec, external: true };
          if (file === REGISTRY) return { id: CATALOGUE, external: true };
          if (!mine.has(file)) return { id: file, external: true };
          if (!serverOnly(file)) return file;
          if (RULES.includes(inSrc(file))) {
            included.add(inSrc(file));
            return file;
          }
          left.add(inSrc(file));
          return STUB + file;
        },
        load(id: string) {
          if (id === ENTRY) return `export { gradeAnswer } from ${JSON.stringify(GRADE)};\nexport { practiceTrustedMs } from ${JSON.stringify(CLOCK)};`;
          if (SOLVERS[inSrc(id)]) return { code: withoutSolvers(inSrc(id), readFileSync(id, "utf8")), moduleType: "ts" };
          if (!id.startsWith(STUB)) return null;
          const file = id.slice(STUB.length);
          return exportedNames(file)
            .map((n) => `export const ${n} = () => { throw new Error("not on the phone: ${n}"); };`)
            .join("\n");
        },
      },
    ],
  });
  try {
    const { output } = await bundle.generate({ format: "esm", codeSplitting: false });
    return { code: output[0].code, included: [...included].sort(), left: [...left].sort(), files: [...mine] };
  } finally {
    await bundle.close();
  }
}

interface PluginLike {
  name: string;
  enforce: "pre";
  load(this: { environment?: { name?: string }; addWatchFile(file: string): void }, id: string): Promise<string | null> | string | null;
}

export function phoneGradePlugin(on: boolean): PluginLike {
  return {
    name: "joulz-phone-grade",
    enforce: "pre",
    async load(id) {
      if (!on || this.environment?.name !== "client" || resolve(id.split("?")[0]!) !== CODE) return null;
      const built = await phoneGradeBundle();
      built.files.forEach((f) => this.addWatchFile(f));
      return built.code;
    },
  };
}
