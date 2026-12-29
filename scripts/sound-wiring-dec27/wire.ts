/**
 * Sound wiring, 27 Dec 2026: points every manifest slot Joe picked a sound for (picks.json, from the review pages of
 * 25 and 26 Dec 2026, docs/sound-cues/gaps-wired-dec27.md) at its file, with `ms` the file's exact length. A pick is a take
 * (kept as public/sounds/<slot>.mp3) or a file the app already has (`reuses`). The slots themselves are written by hand.
 *
 *   bun scripts/sound-wiring-dec27/wire.ts [--check]
 *
 * --check changes nothing and fails if the manifest is not as this script writes it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { NEW_GAME_SOUND_FILES } from "../../src/lib/fx/newGameSounds";
import { exactMs } from "../sound-wiring-nov18/wire";

const MANIFEST = "src/lib/fx/manifest.ts";
interface Pick {
  slot: string;
  /** The take on the review branch (docs/sound-cues/review-gaps/). */
  take?: string;
  /** A file already in public/sounds/. */
  reuses?: string;
}
const picks = JSON.parse(readFileSync(new URL("./picks.json", import.meta.url), "utf8")) as Pick[];
const before = readFileSync(MANIFEST, "utf8");
let text = before;
for (const p of picks) {
  // A recording the NEW_GAME_SOUNDS switch sets (src/lib/fx/newGameSounds.data.ts) is left to it.
  if (NEW_GAME_SOUND_FILES[p.slot]) continue;
  const file = p.reuses ?? `${p.slot}.mp3`;
  const line = new RegExp(`^(  "${p.slot.replaceAll(".", "\\.")}": \\{.*?ms: )\\d+(, url: )(?:null|"[^"]*")(.*)$`, "m");
  if (!line.test(text)) throw new Error(`${p.slot}: no manifest line`);
  text = text.replace(line, `$1${exactMs(`public/sounds/${file}`)}$2"/sounds/${file}"$3`);
}
if (process.argv.includes("--check")) {
  if (text !== before) {
    console.log("sound-wiring-dec27: the manifest is not as wire.ts writes it");
    process.exit(1);
  }
} else writeFileSync(MANIFEST, text);
console.log(`sound-wiring-dec27: ${picks.length} slots (${picks.filter((p) => p.reuses).length} on a file the app already had)`);
