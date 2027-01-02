/**
 * guides (2 Jan 2027): builds the intro guides (docs/intro-guides/README.md). A tool, not a check; guides-check proves them.
 *
 *   bun scripts/guides.ts <type ...> | --all      builds public/guides/<type>.json and its line in src/lib/guides/index.data.ts
 *   bun scripts/guides.ts --stale                 the games whose guide was recorded on older stamps than they deal today
 *   bun scripts/guides.ts --record <type ...>     plays scripts/guides/plays/<type>.ts on the app's play screen first
 *                                                 (needs bun scripts/staged-demos-serve.ts running)
 *
 * After a game's stamp changes: record its staged demo again (bun scripts/staged-demos-record.ts <type>), its own guide clips
 * where it has any (--record), then build. A spec names clips by what they show, so it is usually built again as it is.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

import { dealtSignature, playStamps, stampSignature } from "../src/lib/duel/dealSignature";
import type { PuzzleType } from "../src/lib/duel/types";
import { GUIDES } from "../src/lib/guides/index.data";
import { guideMs, partMs, type Guide } from "../src/lib/guides/types";
import { closePages, hash, makeGuide, makePoster } from "./guides/bake";
import { specPath } from "./guides/build";
import type { GuideSpec } from "./guides/lib";

const args = process.argv.slice(2);
const every = readdirSync("scripts/guides/games").map((f) => f.replace(/\.ts$/, "")).sort();
if (args.includes("--stale")) {
  const old = Object.entries(GUIDES).filter(([type, [stamps]]) => playStamps(stamps) !== playStamps(dealtSignature(type)));
  console.log(old.length ? old.map(([type, [stamps]]) => `${type}: recorded on ${stamps}, deals ${dealtSignature(type)}`).join("\n") : "every guide is on its game's own stamps");
  process.exit(0);
}
const types = (args.includes("--all") ? every : args.filter((a) => !a.startsWith("--"))) as PuzzleType[];
if (args.includes("--record")) {
  const res = spawnSync("bun", ["scripts/guides/record.ts", ...args.filter((a) => a !== "--record")], { stdio: "inherit" });
  if (res.status) process.exit(res.status);
}

let failed = 0;
for (const type of types) {
  try {
    if (!existsSync(specPath(type))) throw new Error(`no ${specPath(type)}`);
    const { default: spec } = (await import(`../${specPath(type)}`)) as { default: GuideSpec };
    const guide = await makeGuide(type, spec);
    mkdirSync("public/guides", { recursive: true });
    if (await makePoster(type, guide, spec.poster)) guide.poster = true;
    const text = JSON.stringify(guide);
    writeFileSync(`public/guides/${type}.json`, `${text}\n`);
    console.log(`${type}: ${(guideMs(guide) / 1000).toFixed(1)} s, ${(text.length / 1024).toFixed(0)} KB: ${guide.steps.map((s) => `${s.title}${s.parts.length ? ` (${s.parts.map((p) => `${p.join ?? "cut"} ${(partMs(guide, p) / 1000).toFixed(1)}`).join(", ")})` : ""}`).join(" | ")}`);
  } catch (error) {
    failed++;
    console.log(`FAILED ${type}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
await closePages();
// The index is always made from the files that are there, so two builds at once can't drop each other's games.
const index: Record<string, [string, string]> = {};
for (const file of readdirSync("public/guides").filter((f) => f.endsWith(".json"))) {
  const text = readFileSync(`public/guides/${file}`, "utf8").trimEnd();
  index[file.replace(/\.json$/, "")] = [stampSignature((JSON.parse(text) as Guide).puzzle), hash(text)];
}
const lines = Object.keys(index).sort().map((t) => `  ${/^[a-z]\w*$/.test(t) ? t : JSON.stringify(t)}: ${JSON.stringify(index[t])},`);
writeFileSync(
  "src/lib/guides/index.data.ts",
  `/** Every game's guide: the stamps it was recorded on and its file's hash. Built by scripts/guides.ts; do not edit by hand. */
export const GUIDES: Readonly<Record<string, readonly [stamps: string, hash: string]>> = {${lines.length ? `\n${lines.join("\n")}\n` : ""}};
`,
);
process.exit(failed ? 1 : 0);
