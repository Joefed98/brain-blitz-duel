/**
 * live-bundle-check (Wave 0 PR 2): the live Worker (workers/live/) stays small and self-contained.
 *
 *  1. Its import graph, from workers/live/src/index.ts, reaches only the judge (src/lib/live/match/) and the pure game
 *     code under it: never React, Supabase, a `*.server` file, the app's components, routes or integrations, or a
 *     renderer.
 *  2. It type-checks on its own tsconfig (`tsc -p workers/live/tsconfig.json`).
 *  3. Wrangler bundles it (`bunx wrangler@4.153.0 deploy --dry-run`: bundled to a local folder, nothing uploaded, no
 *     account used) under the size budget, with its one Durable Object binding.
 *
 *   bun scripts/live-bundle-check.ts
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = resolve(import.meta.dir, "..");
const WORKER = join(ROOT, "workers", "live");
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};

/* 1. The import graph */
const transpiler = new Bun.Transpiler({ loader: "ts" });
const seen = new Set<string>();
const external = new Set<string>();
function resolveFile(base: string): string | null {
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}
function walk(file: string): void {
  if (seen.has(file)) return;
  seen.add(file);
  const source = readFileSync(file, "utf8");
  for (const imp of transpiler.scanImports(source)) {
    const spec = imp.path;
    let target: string | null = null;
    if (spec.startsWith("@/")) target = resolveFile(join(ROOT, "src", spec.slice(2)));
    else if (spec.startsWith(".")) target = resolveFile(resolve(dirname(file), spec));
    else {
      external.add(spec);
      continue;
    }
    if (!target) {
      failures.push(`cannot resolve ${spec} from ${relative(ROOT, file)}`);
      continue;
    }
    walk(target);
  }
}
walk(join(WORKER, "src", "index.ts"));
const files = [...seen].map((f) => relative(ROOT, f));
const forbidden = files.filter((f) => /\.server\.|^src\/(components|routes|integrations|puzzles)\/|\.renderer\.|\/data\//.test(f));
check(forbidden.length === 0, `the Worker reaches no server-only, UI or renderer file (${forbidden.join(", ")})`);
const outside = files.filter((f) => !f.startsWith("workers/live/") && !f.startsWith("src/lib/"));
check(outside.length === 0, `everything it imports is the Worker's own or src/lib (${outside.join(", ")})`);
check(files.some((f) => f.startsWith("src/lib/live/match/")), "it is built on PR 1's judge");
const packages = [...external].filter((p) => p !== "cloudflare:workers");
check(packages.length === 0, `no npm package is bundled (${packages.join(", ")})`);
check(files.length < 100, `${files.length} source files in its graph (budget 100)`);

/* 2. Its own type-check */
const tsc = spawnSync("bunx", ["tsc", "--noEmit", "-p", "workers/live/tsconfig.json"], { cwd: ROOT, encoding: "utf8" });
check(tsc.status === 0, `tsc -p workers/live/tsconfig.json passes\n${(tsc.stdout ?? "") + (tsc.stderr ?? "")}`.trim());

/* 3. Wrangler's bundle (local only) */
let sizeNote = "";
const out = mkdtempSync(join(tmpdir(), "live-bundle-"));
try {
  const build = spawnSync("bunx", ["wrangler@4.153.0", "deploy", "--dry-run", "--outdir", out, "--config", "wrangler.jsonc"], {
    cwd: WORKER,
    encoding: "utf8",
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1", NO_COLOR: "1", CLOUDFLARE_API_TOKEN: "", CLOUDFLARE_ACCOUNT_ID: "" },
  });
  const log = `${build.stdout ?? ""}${build.stderr ?? ""}`;
  check(build.status === 0, `wrangler bundles the Worker\n${log.slice(-2000)}`);
  check(/--dry-run: exiting now/.test(log), "it stops at the dry run (nothing uploaded)");
  check(/env\.LIVE_ROOM\s*\(LiveRoomObject\)/.test(log), "the LIVE_ROOM Durable Object binding is in the bundle");
  const js = readdirSync(out).filter((f) => f.endsWith(".js"));
  check(js.length >= 1, `a bundle was written (${readdirSync(out).join(", ")})`);
  const bytes = js.reduce((n, f) => n + readFileSync(join(out, f)).length, 0);
  const gz = js.reduce((n, f) => n + gzipSync(readFileSync(join(out, f))).length, 0);
  check(bytes > 10_000 && gz < 200 * 1024, `the bundle is ${(bytes / 1024).toFixed(1)} KiB, ${(gz / 1024).toFixed(1)} KiB gzipped (budget 200 KiB gzipped)`);
  sizeNote = `, bundle ${(bytes / 1024).toFixed(1)} KiB / ${(gz / 1024).toFixed(1)} KiB gzipped`;
  const bundle = js.map((f) => readFileSync(join(out, f), "utf8")).join("\n");
  check(!/supabase|react-dom|createServerFn/.test(bundle), "no Supabase, React or server-function code in the bundle");
  check(!/setInterval\(|setTimeout\(/.test(bundle), "no timers in the bundle (a timer stops a Durable Object hibernating)");
} finally {
  rmSync(out, { recursive: true, force: true });
}

if (failures.length) {
  console.log(`live-bundle-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`live-bundle-check: OK (${passes} checks, ${files.length} source files${sizeNote})`);
