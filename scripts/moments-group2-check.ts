/**
 * moments-group2-check (Lane D, 5 Dec 2026; docs/sound-cues/moments-group2.md, docs/sound-picks-dec-2026/moments.md): Joe's
 * picks for the room-flow, final-round, winner and podium moments that had no manifest slot (group 2 of the N-numbered
 * moments).
 *
 *  1. Every new slot (src/lib/fx/moments/group2.ts) is in the manifest on an effects-channel file in public/sounds, with no
 *     beep stand-in (frequency 0), and its `ms` is the file's exact gapless length (src/lib/mp3Gapless.ts); the five late
 *     round titles are five entries (a shared object would leave the checks' per-slot test files overwriting each other).
 *  2. The replaced slots (room.round.1 to 6, round_won, time_up) play the new files at their exact lengths, and the three old
 *     round-title files are gone.
 *  3. The strike's sounds: goStrike() sounds GO's one pick (never the zap and the thunder on top), "final" and "vs" their own;
 *     with celebrations off none; the lobby meter's fill has its own kind.
 *  4. Every call site is where the brief says: each cue is dispatched from its component, once, by the cue's own name.
 *
 *   bun scripts/moments-group2-check.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { Window } from "happy-dom";

import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { GROUP2_MOMENTS } from "../src/lib/fx/moments/group2";
import { readMp3Gapless } from "../src/lib/mp3Gapless";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const src = (path: string) => readFileSync(path, "utf8");
const manifest = SOUND_MANIFEST as unknown as Record<string, { channel: string; frequency: number; ms: number; url: string | null; loop?: boolean }>;

function exactMs(url: string): number | null {
  const path = `public${url}`;
  if (!existsSync(path)) return null;
  const g = readMp3Gapless(readFileSync(path));
  return g ? ((g.frames * g.frameSamples - g.delay - g.padding) / g.sampleRate) * 1000 : null;
}
function lengthIs(id: string, newSlot = true): void {
  const e = manifest[id];
  // An old slot keeps its beep stand-in (round_won, time_up); a new one has none.
  check(!!e && !!e.url && e.channel === "effects" && (!newSlot || e.frequency === 0), `${id}: not an effects slot on a file${newSlot ? " with no beep" : ""}`);
  if (!e?.url) return;
  const ms = exactMs(e.url);
  check(ms !== null, `${id}: ${e.url} is missing or has no gapless tag`);
  if (ms !== null) check(Math.abs(ms - e.ms) < 1, `${id}: manifest ms ${e.ms}, the file is ${ms.toFixed(1)} ms`);
}

/* ------------------------------------------------ 1. the new slots */

const NEW_SLOTS = [
  "shared.celebrate.meterFill", "room.playerLeft", "room.settings.open", "room.dropout", "room.round.7", "room.round.8", "room.round.9", "room.round.10",
  "room.round.11", "shared.celebrate.finalGo", "room.ready", "shared.celebrate.go", "room.podium.medals", "room.podium.celebration", "shared.celebrate.vs",
  "moment.rated.handOver", "moment.rated.ratingCount", "moment.rated.placement", "room.scoresAreIn",
];
check(Object.keys(GROUP2_MOMENTS).sort().join() === [...NEW_SLOTS].sort().join(), `group2.ts holds ${Object.keys(GROUP2_MOMENTS).join(",")}`);
for (const id of NEW_SLOTS) {
  check(manifest[id] === (GROUP2_MOMENTS as Record<string, unknown>)[id], `${id}: the manifest's entry is not group2.ts's`);
  lengthIs(id);
}
const late = ["room.round.7", "room.round.8", "room.round.9", "room.round.10", "room.round.11"];
check(new Set(late.map((id) => manifest[id])).size === 5, "the late round titles share one entry object");
check(late.every((id) => manifest[id]!.url === "/sounds/room.round.late.mp3"), "the late round titles do not share Joe's N055 pick");

/* ------------------------------------------------ 2. the replaced slots */

const REPLACED: Record<string, string> = {
  "room.round.1": "/sounds/room.round.early.mp3",
  "room.round.2": "/sounds/room.round.early.mp3",
  "room.round.3": "/sounds/room.round.early.mp3",
  "room.round.4": "/sounds/room.round.mid.mp3",
  "room.round.5": "/sounds/room.round.mid.mp3",
  "room.round.6": "/sounds/room.round.mid.mp3",
  round_won: "/sounds/room.roundWon.mp3",
  time_up: "/sounds/time_up.mp3",
};
for (const [id, url] of Object.entries(REPLACED)) {
  check(manifest[id]?.url === url, `${id}: plays ${manifest[id]?.url}, expected ${url}`);
  lengthIs(id, false);
}
for (const old of ["a", "b", "c"]) check(!existsSync(`public/sounds/room.round.${old}.mp3`), `public/sounds/room.round.${old}.mp3 is still there`);
check(!src("assets-archive/lovable-sounds/sources.json").includes("public/sounds/time_up.mp3") && !existsSync("src/assets/sounds/time_up.mp3.asset.json"), "time_up.mp3 is still pinned as a Lovable download");

/* ------------------------------------------------ 3. the strike's sounds (happy-dom first: the modules read window) */

const win = new Window({ url: "https://joulz.uk/" });
const beta = win as unknown as { __DUELZ_BETA_CONFIG__?: Record<string, unknown> };
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "CustomEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  if (value === undefined) continue;
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value: typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "CustomEvent"].includes(key) ? (value as (...a: unknown[]) => unknown).bind(win) : value,
  });
}
beta.__DUELZ_BETA_CONFIG__ = { FX_CELEBRATIONS: true };
const C = await import("../src/lib/fx/celebrations");
const slots = C.CELEBRATION_SOUND_SLOTS as unknown as Record<string, string>;
check(slots.go === "shared.celebrate.go" && slots.finalGo === "shared.celebrate.finalGo" && slots.vs === "shared.celebrate.vs" && slots.meterFill === "shared.celebrate.meterFill", "the celebration sound slots");
C.logCelebrations(true);
const soundsOf = (run: () => void): string => {
  C.celebrationSoundLog().length = 0;
  run();
  return C.celebrationSoundLog().join();
};
check(soundsOf(() => C.goStrike()) === "go", `GO sounds ${soundsOf(() => C.goStrike())}, expected go alone (no zap, no thunder)`);
check(soundsOf(() => C.goStrike("go")) === "go", "goStrike('go')");
check(soundsOf(() => C.goStrike("final")) === "finalGo", "the final round's GO");
check(soundsOf(() => C.goStrike("vs")) === "vs", "the rated VS slam");
check(soundsOf(() => C.celebrationSound("meterFill")) === "meterFill", "the lobby meter's fill");
beta.__DUELZ_BETA_CONFIG__ = { FX_CELEBRATIONS: false };
check(soundsOf(() => C.goStrike("final")) === "", "celebrations off: a strike sounds");
beta.__DUELZ_BETA_CONFIG__ = { FX_CELEBRATIONS: true };

/* ------------------------------------------------ 4. the call sites */

const once = (text: string, needle: string) => text.split(needle).length - 1 === 1;
const SITES: Array<[file: string, needle: string, why: string]> = [
  ["src/components/fx/ChargeMeter.tsx", 'celebrationSound("meterFill")', "N049 the lobby meter fills on a join"],
  ["src/routes/duel.$code.tsx", 'soundCue("room.playerLeft")', "N050 a player leaves or the host changes"],
  ["src/components/duel/RoomSettingsSheet.tsx", 'soundCue("room.settings.open")', "N051 Room settings opens"],
  ["src/components/duel/DropoutBanner.tsx", 'soundCue("room.dropout")', "N052 the dropout banner appears"],
  ["src/components/duel/RoundIntro.tsx", 'goStrike("final")', "N059 the final round's GO"],
  ["src/components/duel/RoundIntro.tsx", 'soundCue("room.ready")', "N060 another player is ready"],
  ["src/components/duel/RoundIntro.tsx", "goStrike();", "N061 GO"],
  ["src/components/duel/Podium.tsx", 'soundCue("room.podium.medals")', "N077 the medals drop"],
  ["src/components/rated/RatedMatchScreens.tsx", 'goStrike("vs")', "N094 the rated VS slam"],
  ["src/components/rated/RatedRoomHandOff.tsx", 'soundCue("moment.rated.handOver")', "N097 the rated hand-over"],
  ["src/components/rated/RatedMatchScreens.tsx", 'playCueSlot("moment.rated.ratingCount")', "N098 the rating counts up"],
  ["src/components/rated/RatedMatchScreens.tsx", 'soundCue("moment.rated.placement")', "N099 the placement reveal"],
];
// Lane D stack, 6 Dec 2026 (temporary until Joe decides, S/stack/collisions.md): N078 and N104 are not wired here: group 1's N044 (moment.podium.celebration) and N023 (moment.room.scoresAreIn) hold those two moments.
check(!src("src/components/duel/PodiumCelebrations.tsx").includes('soundCue("room.podium.celebration")') && src("src/components/duel/PodiumCelebrations.tsx").includes('playCueSlot("moment.podium.celebration")'), "the podium celebration plays group 1's one sound, not N078's too (stack)");
check(!src("src/components/duel/ScoresAreIn.tsx").includes('soundCue("room.scoresAreIn")') && src("src/components/duel/ScoresAreIn.tsx").includes('playCueSlot("moment.room.scoresAreIn")'), "Scores are in plays group 1's one sound, not N104's too (stack)");
for (const [file, needle, why] of SITES) check(once(src(file), needle), `${why}: ${file} does not call ${needle} exactly once`);
// The round titles dispatch room.round.<round> for every non-final round (rounds 7 to 11 now have their slots).
check(src("src/lib/fx/roomMoments.ts").includes("`room.round.${round}`"), "round titles no longer dispatch room.round.<round>");
// One sound a moment: the GO strike no longer sounds the zap or the thunder, and the VS slam no longer plays the room's flash.
check(!/celebrationSound\("(zap|thunder)"\)/.test(src("src/lib/fx/celebrations.ts").split("export function goStrike")[1]!.split("\n}\n")[0]!), "goStrike still sounds the zap or the thunder");
check(!src("src/components/rated/RatedMatchScreens.tsx").includes('playCueSlot("room.prepare.flash")'), "the VS slam still plays the room's flash");
// The rating's count-up goes silent in the kit only while the pick is decoded (until then the kit's own sounds).
check(/silent: own/.test(src("src/components/rated/RatedMatchScreens.tsx")), "the rating count-up is not silenced when the pick plays");
// No haptic or vibrate call was added (haptics-check pins the call sites).
for (const file of new Set(SITES.map((s) => s[0]))) check(!/navigator\.vibrate/.test(src(file)), `${file}: calls navigator.vibrate`);

if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  console.error(`FAIL moments-group2-check: ${failures.length} failure(s), ${passes} passed`);
  process.exit(1);
}
console.log(`PASS moments-group2-check: ${passes} assertions (${NEW_SLOTS.length} new slots, ${Object.keys(REPLACED).length} replaced, the strike's sounds, ${SITES.length} call sites)`);
