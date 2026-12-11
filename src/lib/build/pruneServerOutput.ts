/**
 * Speed fix L1 (Dec 2026, docs/audit-dec-2026/load-and-safety.md section 2): the server build's nitro step writes
 * chunks no import ever reaches (a second graph of the app rooted at `_chunks/router.mjs`, about 21 MB raw with its own
 * copy of the puzzle generator and its banks), and Cloudflare's preset uploads every `.mjs` in the folder (wrangler's
 * `no_bundle` with a `**\/*.mjs` rule), so they shipped in the Worker. Rolldown writes every import as a literal
 * relative path, so a file the entry can't reach through `from "…"`, `import "…"` or `import("…")` can never load:
 * this removes those files (and their source maps) after the build, from nitro's `compiled` hook (vite.config.ts).
 *
 * Build-time only and dependency free (node:fs, node:path): read by vite.config.ts, never by the app.
 */
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const CODE = /\.(?:mjs|js|cjs)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["'`](\.{1,2}\/[^"'`\s]+)["'`]/g;

function codeFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) codeFiles(path, out);
    else if (CODE.test(name)) out.push(resolve(path));
  }
  return out;
}

/** Every code file `entries` reach through relative imports (static, side-effect or dynamic). */
export function reachableFrom(entries: readonly string[]): Set<string> {
  const seen = new Set(entries.map((e) => resolve(e)));
  const queue = [...seen];
  while (queue.length) {
    const file = queue.shift()!;
    if (!existsSync(file)) continue;
    for (const m of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const target = resolve(dirname(file), m[1]!);
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
  return seen;
}

/**
 * Removes the code files under `serverDir` that `entry` (relative to it) can't reach, with their `.map` files. Does
 * nothing, and says why, when the entry isn't there or nothing outside it would be left (a guard against a layout this
 * doesn't know). Returns what it removed.
 */
export function pruneServerOutput(serverDir: string, entry = "index.mjs"): { removed: string[]; bytes: number; skipped?: string } {
  const start = join(serverDir, entry);
  if (!existsSync(start)) return { removed: [], bytes: 0, skipped: `no ${entry} in ${serverDir}` };
  const files = codeFiles(serverDir);
  const reached = reachableFrom([start]);
  if (reached.size < 2) return { removed: [], bytes: 0, skipped: "the entry reaches no other file" };
  const removed: string[] = [];
  let bytes = 0;
  for (const file of files) {
    if (reached.has(file)) continue;
    bytes += statSync(file).size;
    rmSync(file);
    if (existsSync(`${file}.map`)) rmSync(`${file}.map`);
    removed.push(relative(serverDir, file));
  }
  return { removed, bytes };
}
