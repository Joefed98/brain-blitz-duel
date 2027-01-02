/**
 * The environment a check starts its own `npx vite dev` with (2 Jan 2027), so its server is the local full suite's guarded one
 * (scripts/full-suite-local/vite-guard.cjs): lean, and with the first practice deal already made when it first answers.
 *
 * Why: a cold dev server compiles every generator and bank on its first deal. On the 2 January 2027 batch that took 177 s and
 * 6 GB on a busy 4-core machine, and at the 4 GB most checks allowed it never ended: the heap sat at 3.9 GB while the page waited
 * its 60 or 90 s and the check said the intro, or the board, never showed. Most of that memory is TanStack Start's import
 * protection keeping every file's syntax tree, which the guard leaves out. No check's own wait or assertion changes.
 *
 * Inside the full suite nothing is added: its runner has already chosen the server. JOULZ_VITE_GUARD=off asks for plain vite.
 */
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SHIMS = resolve(dirname(fileURLToPath(import.meta.url)), "full-suite-local");

export function devServerEnv(heapMb?: number): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (heapMb) env["NODE_OPTIONS"] = `${env["NODE_OPTIONS"] ?? ""} --max-old-space-size=${heapMb}`.trim();
  if (env["JOULZ_SHARE"] || env["JOULZ_GUARD"] || env["JOULZ_VITE_GUARD"] === "off") return env;
  // `npx vite dev` becomes the guard; every other npx call is the real one.
  env["PATH"] = `${SHIMS}:${env["PATH"] ?? ""}`;
  // The guard warms the server in a browser of its own: this machine's, where Playwright's own is not the installed one.
  if (!env["PLAYWRIGHT_CHROMIUM"] && existsSync("/opt/pw-browsers/chromium")) env["PLAYWRIGHT_CHROMIUM"] = "/opt/pw-browsers/chromium";
  return env;
}
