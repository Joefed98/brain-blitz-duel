/**
 * overcharge-sounds-check (Lane D, 29 Nov 2026; docs/sound-cues/overcharge.md): the two placeholder sounds lane C's Overcharge
 * plays, shared.overchargeStart (a rising charge, about 0.6 s) and shared.overchargeEnd (a soft power-down, about 0.5 s), in
 * happy-dom with no audio.
 *
 *  1. The files: both slots in the manifest on the effects channel, in the `core` group, with no tone stand-in (frequency 0,
 *     so a missing file is silence, never a beep); each file a mono 44.1 kHz gapless-tagged MP3 of the manifest's length
 *     (start 0.5–0.8 s, end 0.4–0.85 s), 10.5 KB or less (Joe's picks of 5 Dec 2026), quiet (the slot plays at 70 % or less); the gallery's figures match the files;
 *     overcharge.md and joe-sound-list.md name both.
 *  2. Silent-safe: announcing either cue before audio is unlocked or the file decoded (the root's cue bridge, then
 *     `playCueSlot`) plays nothing, throws nothing and reports no file, and a play cap keeps a double call from stuttering.
 *
 *   bun scripts/overcharge-sounds-check.tsx
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const sound = await import("../src/lib/sound");
const { soundCue } = await import("../src/lib/fx/soundCues");
const { LANE_D_SOUNDS } = await import("../src/lib/sound/laneDSounds");

const manifest = SOUND_MANIFEST as Record<string, { url: string | null; ms: number; channel: string; volume?: number; gapMs?: number; frequency: number; fallback?: string } | undefined>;
const doc = readFileSync("docs/sound-cues/overcharge.md", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
const SLOTS = [
  { slot: "shared.overchargeStart", minMs: 500, maxMs: 800 },
  { slot: "shared.overchargeEnd", minMs: 400, maxMs: 850 },
] as const;

for (const { slot, minMs, maxMs } of SLOTS) {
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(!!entry && entry.channel === "effects", `${slot}: an effects slot`);
  check(entry?.frequency === 0 && !entry?.fallback, `${slot}: no tone or stand-in, so a missing file is silence`);
  check(sound.soundSlotGroup(slot) === "moments", `${slot}: in the moments group (loaded with the first round's intro, never the first tap)`);
  check(entry?.url === `/sounds/${slot}.mp3` && existsSync(file), `${slot}: its file is set and in public/sounds`);
  check((entry?.volume ?? 1) <= 0.7, `${slot}: plays at ${entry?.volume} (quiet: 0.7 or less)`);
  check(!!entry?.gapMs && entry.gapMs >= 300, `${slot}: a play cap so a double call never stutters`);
  if (!entry || !existsSync(file)) continue;
  const bytes = readFileSync(file);
  const tag = readMp3Gapless(bytes);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(!!tag && tag.sampleRate === 44100, `${slot}: a tagged 44.1 kHz MP3`);
  check(bytes[at + 3]! >> 6 === 3, `${slot}: mono`);
  if (tag) {
    const exactMs = ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000;
    check(exactMs >= minMs && exactMs <= maxMs, `${slot}: ${Math.round(exactMs)} ms, outside ${minMs}–${maxMs} ms`);
    check(Math.abs(exactMs - entry.ms) <= 30, `${slot}: manifest ms ${entry.ms} is ${Math.round(exactMs)} ms in the file`);
  }
  check(statSync(file).size <= 10752, `${slot}: ${statSync(file).size} B, over 10.5 KB`);
  const gallery = LANE_D_SOUNDS.find((s) => s.slot === slot);
  check(!!gallery && gallery.ms === entry.ms && gallery.bytes === statSync(file).size && gallery.file === `${slot}.mp3`, `${slot}: the gallery's figures match the file and the manifest`);
  check(doc.includes(`\`${slot}\``), `${slot}: in overcharge.md`);
  check(joeList.includes(`\`${slot}.mp3\``) && joeList.includes(`\`${slot}\``), `${slot}: in joe-sound-list.md`);

  // Silent-safe: no audio unlocked, nothing decoded.
  let threw = false;
  let played = true;
  try {
    sound.installSoundCueBridge();
    soundCue(slot);
    soundCue(slot);
    played = sound.playCueSlot(slot);
  } catch {
    threw = true;
  }
  check(!threw, `${slot}: announcing the cue with no audio throws nothing`);
  check(played === false && sound.cueHasFile(slot) === false, `${slot}: with no audio it plays nothing and reports no file`);
}
check(LANE_D_SOUNDS.filter((s) => s.group === "Overcharge (for lane C)").length === 2, "the gallery lists the two Overcharge sounds");

if (failures.length) {
  console.error(`FAIL overcharge-sounds-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS overcharge-sounds-check (${passes} assertions)`);
process.exit(0);
