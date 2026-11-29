/**
 * crowd-beds-check (Lane D, 29 Nov 2026; docs/sound-cues/crowd.md): the crowd beds, their files and their rules, in
 * happy-dom with the sound engine stood in for.
 *
 *  1. The files: crowd.murmur and crowd.big (loops) and crowd.swell in the manifest on the effects channel, the loops
 *     marked `loop`, all three in the `room` group (a room loads them; never the first tap); each a mono 44.1 kHz
 *     gapless-tagged MP3 of the manifest's length and under its size limit (loops 70 KB, the swell 25 KB); the loops
 *     repeat with no audible join (decoded with ffmpeg: the seam step is no bigger than a typical step between neighbouring
 *     samples, and the loop's two ends are as loud as its middle); the gallery's figures match; the docs name every slot.
 *  2. The levels: the murmur 35 % and the big layer 30 % of their files, halved in a live puzzle phase; nothing when the
 *     room isn't on or the sound isn't audible (the ambience rule: muted effects, or music muted or at zero, silences it).
 *  3. The hook: off stops both beds; on starts the murmur; big adds the big layer; live halves both; a settings change
 *     re-checks (muting stops, unmuting starts again); leaving fades both out. (A file arriving after the bed was asked
 *     for starts it through the engine's own load listener; that wiring is read, not played, here.)
 *  4. The swell: on the final round's cue and the podium's fanfare, once each, only while the bed is on and audible.
 *  5. It never reads scores: crowd.ts and useCrowdBed.ts import nothing of results, standings or scores; the room route
 *     mounts it from the room's phase and format only.
 *
 *   bun scripts/crowd-beds-check.tsx
 */
import { execFileSync } from "node:child_process";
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
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const { soundSlotGroup } = await import("../src/lib/sound");
const settings = await import("../src/lib/soundSettings");
const { SOUND_CUE_EVENT } = await import("../src/lib/fx/soundCues");
const crowd = await import("../src/lib/sound/crowd");
const { useCrowdBed } = await import("../src/lib/sound/useCrowdBed");
const { LANE_D_SOUNDS } = await import("../src/lib/sound/laneDSounds");

/* ------------------------------------------------------------------ 1. the files */
const manifest = SOUND_MANIFEST as Record<string, { url: string | null; ms: number; channel: string; loop?: boolean; gapMs?: number } | undefined>;
const doc = readFileSync("docs/sound-cues/crowd.md", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
const FILES = [
  { slot: "crowd.murmur", loop: true, bytes: 70000 },
  { slot: "crowd.big", loop: true, bytes: 70000 },
  { slot: "crowd.swell", loop: false, bytes: 25600 },
] as const;
for (const { slot, loop, bytes: limit } of FILES) {
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(!!entry && entry.channel === "effects", `${slot}: an effects slot`);
  check(!!entry && !!entry.loop === loop, `${slot}: ${loop ? "marked loop" : "not a loop"}`);
  check(soundSlotGroup(slot) === "room", `${slot}: in the room group (loaded with a room, never the first tap)`);
  check(entry?.url === `/sounds/${slot}.mp3` && existsSync(file), `${slot}: its file is set and in public/sounds`);
  if (!entry || !existsSync(file)) continue;
  const bytes = readFileSync(file);
  const tag = readMp3Gapless(bytes);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(!!tag && tag.sampleRate === 44100, `${slot}: a tagged 44.1 kHz MP3`);
  check(bytes[at + 3]! >> 6 === 3, `${slot}: mono`);
  if (tag) {
    const exactMs = ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000;
    check(Math.abs(exactMs - entry.ms) <= 30, `${slot}: manifest ms ${entry.ms} is ${Math.round(exactMs)} ms in the file`);
  }
  check(statSync(file).size <= limit, `${slot}: ${statSync(file).size} B, over ${limit} B`);
  const gallery = LANE_D_SOUNDS.find((s) => s.slot === slot);
  check(!!gallery && gallery.group === "Crowd beds" && gallery.ms === entry.ms && gallery.bytes === statSync(file).size && gallery.file === `${slot}.mp3`, `${slot}: the gallery's figures match the file and the manifest`);
  check(doc.includes(`\`${slot}\``), `${slot}: in crowd.md`);
  check(joeList.includes(`\`${slot}.mp3\``) && joeList.includes(`\`${slot}\``), `${slot}: in joe-sound-list.md`);

  // A loop repeats with no audible join: decode it and compare the step across the seam with the usual step.
  if (loop) {
    const pcm = execFileSync("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", "44100", "-"], { maxBuffer: 1 << 28 });
    const x = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 4));
    let diff = 0;
    let energy = 0;
    for (let i = 1; i < x.length; i++) {
      diff += (x[i]! - x[i - 1]!) ** 2;
      energy += x[i]! ** 2;
    }
    const typicalStep = Math.sqrt(diff / (x.length - 1));
    const seam = Math.abs(x[0]! - x[x.length - 1]!);
    check(seam <= 5 * typicalStep, `${slot}: the loop's seam step ${seam.toFixed(4)} is over 5 × a typical step ${typicalStep.toFixed(4)}`);
    const rms = (from: number, to: number) => {
      let s = 0;
      for (let i = from; i < to; i++) s += x[i]! ** 2;
      return Math.sqrt(s / Math.max(1, to - from));
    };
    const whole = Math.sqrt(energy / x.length);
    const edge = Math.round(0.5 * 44100);
    check(rms(0, edge) >= 0.6 * whole && rms(x.length - edge, x.length) >= 0.6 * whole, `${slot}: the loop's two ends are as loud as its middle (no fade at the join)`);
  }
}
check(LANE_D_SOUNDS.filter((s) => s.group === "Crowd beds").length === 3, "the gallery lists the three crowd sounds");
check(manifest["crowd.swell"]?.gapMs !== undefined && manifest["crowd.swell"]!.gapMs! >= 3000, "crowd.swell: a play cap so cheers never pile up");

/* ------------------------------------------------------------------ 2. the levels */
const L = crowd.CROWD_LEVELS;
check(L.murmur === 0.35 && L.big === 0.3 && crowd.LIVE_FACTOR === 0.5, "the placeholder levels are 35 % and 30 %, halved when live");
const S = (on: boolean, big: boolean, live: boolean) => ({ on, big, live });
check(crowd.crowdLevel("murmur", S(true, false, false), true) === L.murmur, "the murmur plays at its level");
check(crowd.crowdLevel("murmur", S(true, false, true), true) === L.murmur * 0.5, "the murmur halves in a live puzzle phase");
check(crowd.crowdLevel("big", S(true, false, false), true) === 0, "the big layer is off unless it is a big moment");
check(crowd.crowdLevel("big", S(true, true, false), true) === L.big, "the big layer plays at its level on a big moment");
check(crowd.crowdLevel("big", S(true, true, true), true) === L.big * 0.5, "and halves when live");
check(crowd.crowdLevel("murmur", S(false, false, false), true) === 0, "nothing when the room isn't on");
check(crowd.crowdLevel("murmur", S(true, true, false), false) === 0 && crowd.crowdLevel("big", S(true, true, false), false) === 0, "nothing when the sound isn't audible");
check(L.murmur + L.big <= 0.7, "both beds together stay low in the mix");

// The real audibility rule: effects on and music on and above zero.
check(crowd.crowdAudible() === true, "audible with the default settings");
settings.changeChannelMuted("music", true);
check(crowd.crowdAudible() === false, "silent with the music muted (the ambience rule)");
settings.changeChannelMuted("music", false);
settings.changeChannelVolume("music", 0);
check(crowd.crowdAudible() === false, "silent with the music at zero");
settings.changeChannelVolume("music", 0.8);
settings.changeChannelMuted("effects", true);
check(crowd.crowdAudible() === false, "silent with the sound effects muted");
settings.changeChannelMuted("effects", false);
check(crowd.crowdAudible() === true, "audible again once both are back on");

/* ------------------------------------------------------------------ 3–4. the hook */
type Call = string;
let calls: Call[] = [];
let audible = true;
const playing = new Set<string>();
crowd.setCrowdDriver({
  audible: () => audible,
  start: (slot, level, fade) => {
    calls.push(`start ${slot} ${level.toFixed(3)} ${fade}`);
    playing.add(slot);
  },
  level: (slot, level) => calls.push(`level ${slot} ${level.toFixed(3)}`),
  stop: (slot) => {
    calls.push(`stop ${slot}`);
    playing.delete(slot);
  },
  swell: () => calls.push("swell"),
});

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const docEl = (globalThis as unknown as { document: Document }).document;
function Probe(props: { on: boolean; big: boolean; live: boolean }) {
  useCrowdBed(props);
  return null;
}
const host = docEl.createElement("div");
docEl.body.appendChild(host);
const root = createRoot(host);
const render = (props: { on: boolean; big: boolean; live: boolean }) => React.act(async () => root.render(React.createElement(Probe, props)));
const fire = (event: Event) => React.act(async () => void window.dispatchEvent(event));
const CE = (globalThis as unknown as { CustomEvent: typeof CustomEvent }).CustomEvent;
const has = (prefix: string) => calls.some((c) => c.startsWith(prefix));
const reset = () => (calls = []);

await render({ on: false, big: false, live: false });
check(has("stop crowd.murmur") && has("stop crowd.big") && !has("start"), "not on: both beds stopped, none started");

reset();
await render({ on: true, big: false, live: false });
check(calls.includes(`start crowd.murmur ${L.murmur.toFixed(3)} ${crowd.CROWD_FADE_MS}`), "on: the murmur starts at its level with a fade");
check(has("stop crowd.big") && !has("start crowd.big"), "on, not big: the big layer stays off");

reset();
await render({ on: true, big: true, live: false });
check(calls.includes(`start crowd.big ${L.big.toFixed(3)} ${crowd.CROWD_FADE_MS}`), "big: the big layer starts over the murmur");
check(playing.has("crowd.murmur") && playing.has("crowd.big"), "both beds playing on a big moment");

reset();
await render({ on: true, big: true, live: true });
check(calls.includes(`level crowd.murmur ${(L.murmur * 0.5).toFixed(3)}`) && calls.includes(`level crowd.big ${(L.big * 0.5).toFixed(3)}`), "live: both beds drop to half");

reset();
await render({ on: true, big: false, live: false });
check(has("stop crowd.big"), "no longer big: the big layer fades out");

// Settings changes re-check what may sound.
reset();
audible = false;
await fire(new CE(settings.SOUND_SETTINGS_EVENT));
check(has("stop crowd.murmur") && !playing.has("crowd.murmur"), "music muted or effects off (settings change): the murmur stops");
reset();
audible = true;
await fire(new CE(settings.SOUND_SETTINGS_EVENT));
check(has("start crowd.murmur"), "back on: the murmur starts again");

// 4. the swell.
reset();
await fire(new CE(SOUND_CUE_EVENT, { detail: { cue: "room.finalRound" } }));
check(calls.filter((c) => c === "swell").length === 1, "the final round's cue swells the crowd once");
reset();
await fire(new CE("duelz-cue", { detail: "podium_fanfare" }));
check(calls.filter((c) => c === "swell").length === 1, "the podium's fanfare swells the crowd once");
reset();
for (const cue of ["room.prepare", "room.winner", "round_won", "correct"]) {
  await fire(new CE(SOUND_CUE_EVENT, { detail: { cue } }));
  await fire(new CE("duelz-cue", { detail: cue }));
}
check(!has("swell"), "no other cue swells the crowd");
reset();
audible = false;
await fire(new CE(SOUND_CUE_EVENT, { detail: { cue: "room.finalRound" } }));
check(!has("swell"), "no swell while the bed isn't audible");
audible = true;

// Off: the swell listeners are gone with the bed.
await render({ on: false, big: false, live: false });
reset();
await fire(new CE(SOUND_CUE_EVENT, { detail: { cue: "room.finalRound" } }));
check(!has("swell"), "off: no swell (the listeners are gone with the bed)");

// Leaving the room fades everything out.
await render({ on: true, big: true, live: false });
reset();
await React.act(async () => root.unmount());
check(has("stop crowd.murmur") && has("stop crowd.big"), "leaving the room fades both beds out");

/* ------------------------------------------------------------------ 5. never scores; the route's mount */
const crowdSrc = readFileSync("src/lib/sound/crowd.ts", "utf8") + readFileSync("src/lib/sound/useCrowdBed.ts", "utf8");
check(!/import[^;]*(result|standing|score|ranking|podium)/i.test(crowdSrc.replace(/podium_fanfare|podium's/g, "")), "crowd.ts and useCrowdBed.ts import nothing of results, standings or scores");
const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
const mount = /useCrowdBed\(\{([\s\S]*?)\}\);/.exec(route)?.[1] ?? "";
check(mount.length > 0, "the room route mounts useCrowdBed");
const hookSrc = readFileSync("src/lib/sound/useCrowdBed.ts", "utf8");
check(/onSoundsLoaded\(\(\) => applyCrowd\(\)\)/.test(hookSrc) && /onSoundSettingsChange\(\(\) => applyCrowd\(\)\)/.test(hookSrc), "the hook re-checks when a file is decoded and when the settings change");
check(/on: !!duel && \(duel\.status === "in_progress" \|\| duel\.status === "finished"\)/.test(mount), "on: only while the room is under way or finished");
check(/ratedMatchId/.test(mount) && /finished/.test(mount) && /round_count/.test(mount), "big: a rated match, the finish or the final round");
check(/live: puzzlePhase/.test(mount), "live: during a puzzle phase");
check(!/score|result|standing|rank|leader/i.test(mount), "the mount reads no score, result or standing");

crowd.setCrowdDriver(null);
crowd.resetCrowd();
if (failures.length) {
  console.error(`FAIL crowd-beds-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS crowd-beds-check (${passes} assertions)`);
process.exit(0);
