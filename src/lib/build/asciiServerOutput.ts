/**
 * Server cost and size (24 Dec 2026, docs/build-dec-2026/server-cost-size.md): V8 keeps a module's source one byte a
 * character, or two for all of it once a single character is past U+00FF. A few curly quotes, dashes and emoji doubled
 * 20 MB of the Worker's code: 112 MB of an isolate's 128 MB with the puzzle generator loaded, 93 MB once they are
 * written as \uXXXX. An escape in a string, a template or a regular expression is the same character to the program.
 *
 * A file is left exactly as it is where that would not hold: a raw template (String.raw reads the source text itself),
 * or such a character straight after a backslash. Build-time only (vite.config.ts, nitro's `compiled` hook).
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WIDE = /[\u0100-\uffff]/;

/** The same program with every character past U+00FF written as an escape, or null when it is left as it is. */
export function escapeWide(source: string): string | null {
  if (!WIDE.test(source)) return null;
  if (/\bString\s*\.\s*raw\b/.test(source) || /\\[\u0100-\uffff]/.test(source)) return null;
  return source.replace(/[\u0100-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

/** Escapes every server module under `dir`; returns how many changed, their size, and the ones left two bytes wide. */
export function asciiServerOutput(dir: string): { changed: number; chars: number; left: string[] } {
  const done = { changed: 0, chars: 0, left: [] as string[] };
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      const inner = asciiServerOutput(path);
      done.changed += inner.changed;
      done.chars += inner.chars;
      done.left.push(...inner.left);
    } else if (/\.m?js$/.test(name)) {
      const source = readFileSync(path, "utf8");
      const escaped = escapeWide(source);
      if (escaped !== null) {
        writeFileSync(path, escaped);
        done.changed += 1;
        done.chars += escaped.length;
      } else if (WIDE.test(source)) done.left.push(name);
    }
  }
  return done;
}
