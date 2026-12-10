/**
 * Games audit, Dec 2026 (report only; not a check): each live game's sound slots from the manifest (src/lib/fx/manifest.ts
 * with NEW_GAME_SOUNDS applied, as the app reads it). A game's slots are those named "<gameId>.<event>" plus its bed
 * "music_<gameId>". Each slot is counted as one of:
 *   file         its own file in public/sounds (not one of the new-game placeholders);
 *   placeholder  a file from the new-game sounds set (NEW_GAME_SOUND_FILES: the placeholders made for Joe's recordings);
 *   stand-in     no file of its own, but a fallback slot that plays in its place;
 *   silent       no file and no fallback (nothing plays; a beep only where `frequency` is set and the file is missing).
 * Whether the Overcharge window exists: the game's deal stamp at or past its Overcharge stamp (O1–O4 in CLAUDE.md),
 * read from a Normal deal through `ocWindow`'s state field `oc` after init. No claim about how anything sounds.
 *   bun scripts/audit-dec-2026/games-sounds.ts [--out=<json>]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync } from "node:fs";

import { SOUND_MANIFEST } from "../../src/lib/fx/manifest";
import { NEW_GAME_SOUND_FILES } from "../../src/lib/fx/newGameSounds";
import { PUZZLE_CATALOGUE, PUZZLE_TYPES, RETIRED_TYPES } from "../../src/lib/duel/catalogue";
import { roundMusicFor } from "../../src/lib/fx/theme";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
const live = PUZZLE_TYPES.filter((t) => !RETIRED_TYPES.has(t));
const placeholderUrls = new Set(Object.values(NEW_GAME_SOUND_FILES).map((f) => f.url));
const rows = live.map((type) => {
  const slots = Object.entries(SOUND_MANIFEST as Record<string, any>).filter(([k]) => k.startsWith(`${type}.`) || k === `music_${type}`);
  const kind = (e: any) => (e.url ? (placeholderUrls.has(e.url) ? "placeholder" : "file") : e.fallback ? "stand-in" : "silent");
  const count = { file: 0, placeholder: 0, "stand-in": 0, silent: 0 } as Record<string, number>;
  const silent: string[] = [];
  for (const [k, e] of slots) {
    count[kind(e)]!++;
    if (kind(e) === "silent" && !k.startsWith("music_")) silent.push(k);
  }
  // The bed the round really plays (the app's own roundMusicFor): the game's own, a borrowed track or the category's.
  const bedId = roundMusicFor(type, PUZZLE_CATALOGUE[type].category as any);
  const bed = bedId ? (SOUND_MANIFEST as any)[bedId] : null;
  const bedKind = !bedId ? (type === "beat" ? "own track (tick-locked)" : "none") : !bed?.url ? "slot with no file" : bedId === `music_${type}` ? "own" : `shared (${bedId})`;
  return { type, name: PUZZLE_CATALOGUE[type].name, slots: slots.length, ...count, bed: bedKind, bedUrl: bed?.url ?? null, silent };
});
if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
for (const r of rows) console.log(`${r.name.padEnd(22)} slots ${String(r.slots).padStart(3)} file ${String(r.file).padStart(3)} placeholder ${String(r.placeholder).padStart(3)} stand-in ${String(r["stand-in"]).padStart(3)} silent ${String(r.silent.length).padStart(3)} bed ${r.bed}`);
