/**
 * server-task-check (speed fix L1, Dec 2026; docs/audit-dec-2026/load-and-safety.md section 2): nitro builds every Cron
 * Trigger task's imports into its own chunks, so a task that reaches the puzzle generator put a second copy of it and
 * its banks (about 19 MB raw) into the Worker. Proves:
 *   1. no task handler in vite.config.ts reaches the generator, the puzzle bank, the dictionary or the registry through
 *      any import, static or dynamic;
 *   2. the tournaments tick hands its work to the app bundle (src/lib/serverTask.ts) and the app answers it
 *      (src/server.ts, serverTaskAnswer.ts) for every task it may hand over;
 *   3. only the exact Request a task made starts a task: a copy, a clone or a request from outside with the same URL,
 *      method and headers starts nothing;
 *   4. the build's prune (src/lib/build/pruneServerOutput.ts, nitro's compiled hook) removes exactly the code files the
 *      entry can't reach through static, side-effect or dynamic relative imports, with their maps, keeps everything
 *      reached and anything under node_modules, and does nothing without its entry.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

import { pruneServerOutput } from "../src/lib/build/pruneServerOutput";
import { SERVER_TASKS, serverTaskOf, taskRequest } from "../src/lib/serverTask";

const ROOT = resolve(import.meta.dir, "..");
let failed = 0;
let passed = 0;
function ok(cond: unknown, what: string) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`FAIL ${what}`);
  }
}

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, "src", spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")])
    if (existsSync(c) && !c.endsWith("/")) {
      try {
        readFileSync(c);
        return c;
      } catch {
        /* a directory */
      }
    }
  return null;
}

/** Every module `entry` reaches through static and dynamic imports, with the importer of each. */
function reach(entry: string): Map<string, string> {
  const parent = new Map<string, string>([[entry, ""]]);
  const queue = [entry];
  while (queue.length) {
    const file = queue.shift()!;
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g)) {
      if (/^\s*import\s+type\b/m.test(text.slice(Math.max(0, m.index! - 200), m.index! + 1).split("\n").pop() ?? "")) continue;
      const target = resolveImport(file, m[1]!);
      if (target && !parent.has(target)) {
        parent.set(target, file);
        queue.push(target);
      }
    }
  }
  return parent;
}

// 1. The task handlers.
const config = readFileSync(join(ROOT, "vite.config.ts"), "utf8");
const handlers = [...config.matchAll(/handler:\s*fileURLToPath\(new URL\("\.\/([^"]+)"/g)].map((m) => join(ROOT, m[1]!));
ok(handlers.length >= 7, `vite.config.ts lists the Cron Trigger tasks (found ${handlers.length})`);
const HEAVY = ["src/lib/duel/generate.server.ts", "src/lib/duel/puzzleBank.server.ts", "src/lib/duel/dictionary.server.ts", "src/lib/duel/registry.ts"];
for (const handler of handlers) {
  ok(existsSync(handler), `${relative(ROOT, handler)} exists`);
  if (!existsSync(handler)) continue;
  const seen = reach(handler);
  for (const heavy of HEAVY) {
    const hit = join(ROOT, heavy);
    if (!seen.has(hit)) {
      passed++;
      continue;
    }
    const chain: string[] = [];
    for (let f: string | undefined = hit; f; f = seen.get(f) || undefined) chain.push(relative(ROOT, f));
    ok(false, `${relative(ROOT, handler)} reaches ${heavy}: ${chain.join(" <- ")}`);
  }
}

// 2. The hand-over.
const tick = readFileSync(join(ROOT, "src/lib/tournaments/tasks/tournamentsTick.task.ts"), "utf8");
ok(/runInAppBundle\("tournaments:tick"\)/.test(tick), "the tournaments tick task runs in the app bundle");
const server = readFileSync(join(ROOT, "src/server.ts"), "utf8");
ok(/serverTaskOf\(request\)/.test(server) && /answerServerTask\(task\)/.test(server), "src/server.ts answers a task call");
const answer = readFileSync(join(ROOT, "src/lib/serverTaskAnswer.ts"), "utf8");
for (const name of SERVER_TASKS) ok(answer.includes(`case "${name}"`), `serverTaskAnswer.ts runs ${name}`);
ok(!reach(join(ROOT, "src/lib/serverTask.ts")).has(join(ROOT, "src/lib/serverTaskAnswer.ts")), "serverTask.ts never reaches the app's side");

// 3. Only the task's own Request.
for (const name of SERVER_TASKS) {
  const own = taskRequest(name);
  ok(serverTaskOf(own) === name, `${name}: the task's own request names it`);
  ok(serverTaskOf(new Request(own.url, { method: "POST" })) === null, `${name}: a request from outside with the same URL starts nothing`);
  ok(serverTaskOf(own.clone()) === null, `${name}: a clone starts nothing`);
  ok(serverTaskOf(new Request(own)) === null, `${name}: a copy starts nothing`);
}
ok(serverTaskOf(new Request("http://joulz.internal/__joulz-task/tournaments%3Atick")) === null, "a request from outside on the task path starts nothing");
ok(serverTaskOf(new Request("https://joulz.uk/")) === null, "an ordinary request starts nothing");

// 4. The build's prune.
{
  const dir = mkdtempSync(join(tmpdir(), "prune-"));
  const put = (path: string, text: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  put("index.mjs", 'import{a}from"./_chunks/a.mjs";import"./_side.mjs";const t=()=>import(`./_tasks/t.mjs`);');
  put("_chunks/a.mjs", 'export const a=1;const b=()=>import("../_ssr/b.mjs");');
  put("_ssr/b.mjs", "export default 2;");
  put("_side.mjs", "globalThis.x=1;");
  put("_tasks/t.mjs", 'import{a}from"../_chunks/a.mjs";');
  put("_chunks/router.mjs", 'import"./gen.mjs";');
  put("_chunks/gen.mjs", "export const big=1;");
  put("_chunks/gen.mjs.map", "{}");
  put("node_modules/dep/index.mjs", "export {};");
  const pruned = pruneServerOutput(dir);
  ok(pruned.removed.sort().join(",") === "_chunks/gen.mjs,_chunks/router.mjs", `the prune removes exactly the unreachable files (${pruned.removed.join(", ")})`);
  for (const kept of ["index.mjs", "_chunks/a.mjs", "_ssr/b.mjs", "_side.mjs", "_tasks/t.mjs", "node_modules/dep/index.mjs"]) ok(existsSync(join(dir, kept)), `the prune keeps ${kept}`);
  ok(!existsSync(join(dir, "_chunks/gen.mjs.map")), "the prune removes a removed file's source map");
  rmSync(join(dir, "index.mjs"));
  const none = pruneServerOutput(dir);
  ok(none.removed.length === 0 && !!none.skipped && existsSync(join(dir, "_chunks/a.mjs")), "without its entry the prune removes nothing");
  rmSync(dir, { recursive: true, force: true });
}
const viteConfig = readFileSync(join(ROOT, "vite.config.ts"), "utf8");
ok(/hook\(\s*"compiled"\s*,[\s\S]{0,200}pruneServerOutput\(nitro\.options\.output\.serverDir\)/.test(viteConfig), "vite.config.ts prunes the server output from a nitro module's compiled hook");
ok(!/hooks:\s*\{\s*(?:async\s+)?["']?compiled["']?\s*[(:]/.test(viteConfig), "vite.config.ts sets no compiled hook among the nitro options (it would replace the Cloudflare preset's own, which writes .wrangler/deploy/config.json)");

if (failed) {
  console.error(`FAIL server-task-check: ${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`PASS server-task-check: ${passed} passed`);
