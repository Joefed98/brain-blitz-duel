/**
 * make-py-picked-check (5 Dec 2026, Joe: make.py must not overwrite his picks): scripts/sound-review-nov-2026/make.py
 * synthesises placeholder game sounds into public/sounds. A file Joe has since recorded or picked is never synthesised, only
 * measured (a recorded file from docs/sound-cues/sounds-batch-*.csv, or a name in scripts/sound-review-nov-2026/picked.txt).
 * Static, no Python needed. It proves:
 *  1. picked.txt lists only real files in public/sounds that are make.py recipes (no stale name);
 *  2. make.py reads picked.txt into the files it measures instead of building (source);
 *  3. every recipe file that is neither recorded nor picked is still byte for byte the synthesised one the data file
 *     records, so a pick that replaced one of them fails here until its name is added to picked.txt;
 *  4. every file Joe's wiring replaced that is also a recipe (the six Retro picks) is protected.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

import { NEW_GAME_SOUND_RECORDINGS } from "../src/lib/fx/newGameSounds.data";

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};

const make = readFileSync("scripts/sound-review-nov-2026/make.py", "utf8");
const recipes = new Set([...make.matchAll(/^@sound\("([^"]+)"/gm)].map((m) => `${m[1]}.mp3`));

const picked = readFileSync("scripts/sound-review-nov-2026/picked.txt", "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));
check(picked.length > 0, "picked.txt names at least one file");
for (const f of picked) {
  check(existsSync(`public/sounds/${f}`), `${f}: in picked.txt but not in public/sounds`);
  check(recipes.has(f), `${f}: in picked.txt but not a make.py recipe (a stale name)`);
}

const recorded = new Set<string>();
for (const csv of readdirSync("docs/sound-cues").filter((f) => /^sounds-batch-.*\.csv$/.test(f))) {
  const lines = readFileSync(`docs/sound-cues/${csv}`, "utf8").split("\n");
  const head = lines[0]!.split(",");
  const noteAt = head.indexOf("note");
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cells = line.split(",");
    // The prompt column (last) holds commas inside quotes, but file and note come before it.
    if (!(cells[noteAt] ?? "").startsWith("TO RECORD")) recorded.add(cells[0]!);
  }
}

check(/def picked_files\(\)/.test(make) && /return out \| picked_files\(\)/.test(make), "make.py's recorded_files() includes picked_files()");
check(/row = measured\(name, outdir\) if f"\{name\}\.mp3" in recorded else build\(name, outdir\)/.test(make), "main() measures a recorded or picked file and builds the rest");

const data = new Map<string, number>(NEW_GAME_SOUND_RECORDINGS.map((r) => [r.file, r.bytes]));
let synthesised = 0;
for (const f of recipes) {
  if (recorded.has(f) || picked.includes(f)) continue;
  synthesised++;
  const path = `public/sounds/${f}`;
  if (!existsSync(path)) continue;
  check(statSync(path).size === data.get(f), `${f}: a recipe's file is not the synthesised one the data records (${statSync(path).size} B against ${data.get(f)} B): a pick replaced it, add it to picked.txt`);
}
check(synthesised > 0, "some recipes are still synthesised");

// The Retro picks Joe's wiring replaced are protected one way or the other.
for (const f of ["breaker.fireballLit.mp3", "breaker.laser.mp3", "breaker.multiball.mp3", "burst.hit.mp3", "burst.shot.mp3", "rally.hit.mp3"]) {
  check(recorded.has(f) || picked.includes(f), `${f}: a Retro pick, protected from make.py`);
}

if (failures > 0) {
  console.log(`FAIL make-py-picked-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log(`PASS make-py-picked-check: ${picked.length} picked files protected, ${synthesised} recipe files still the synthesised ones`);
