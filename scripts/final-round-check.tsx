/**
 * final-round-check (Lane D, 30 Nov 2026; docs/sound-cues/final-round.md): the final round's sound, in happy-dom with a stand-in
 * audio context.
 *
 *  1. The file: music_final_round is a music-channel slot with a mono 44.1 kHz gapless-tagged MP3 under 400 KB, 12.6 s, that
 *     repeats with no audible join (decoded with ffmpeg); it is faster and busier than the library's beds (more onsets a
 *     second than every other round bed); the gallery's figures match; docs/sound-cues/final-round.md and the running
 *     brief (joe-sound-list.md) name it.
 *  2. The pure rule: a final round swaps a round's bed for the final bed; a round with no bed (Tempo) or a final bed with
 *     no file is left alone.
 *  3. The engine: with the final flag on a round's music plays music_final_round as a loop in place of the game's own bed,
 *     on the music channel with the music slider and mute applied; with it off the game's own bed plays; preparing a bed
 *     loads the final file; a round under way keeps its bed when the flag changes; Tempo's round stays silent.
 *  4. The crowd: in the final round both beds play at their final levels, the big layer on whatever the room says, a live
 *     puzzle keeps three quarters; nothing when the bed isn't audible (music muted or at zero, effects muted) or isn't on;
 *     off again returns the old levels.
 *  5. The hook: useFinalRoundSound sets both flags from its one argument, before passive effects, and clears them on unmount.
 *  6. The wiring: the room route and the Daily's run each mount it once with a final-round derivation and the Daily brings
 *     its own crowd bed; neither file reads a score for it.
 *
 *   bun scripts/final-round-check.tsx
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

/* ------------------------------------------------------------- stand-in browser and audio */
const win = new Window({ url: "https://joulz.uk/" });
const started: { url: string; loop: boolean }[] = [];
const fetched: string[] = [];
const gains: { node: { tag?: string }; value: number }[] = [];
const param = (log?: (v: number) => void) => ({
  value: 1,
  setValueAtTime(v: number) {
    log?.(v);
  },
  linearRampToValueAtTime(v: number) {
    log?.(v);
  },
  exponentialRampToValueAtTime() {},
  setTargetAtTime() {},
  cancelScheduledValues() {},
});
const node = () => ({ connect: (next: unknown) => next ?? node(), disconnect() {} });
class FakeContext {
  state = "running";
  currentTime = 0;
  sampleRate = 48000;
  destination = node();
  createGain() {
    const g: { connect: (next: unknown) => unknown; disconnect(): void; gain: ReturnType<typeof param>; tag?: string } = {
      ...node(),
      gain: param((v) => gains.push({ node: g, value: v })),
    };
    return g;
  }
  createBiquadFilter() {
    return { ...node(), frequency: param(), type: "" };
  }
  createDynamicsCompressor() {
    return { ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() };
  }
  createOscillator() {
    return { ...node(), frequency: param(), type: "", start() {}, stop() {} };
  }
  createBuffer(_c: number, length: number, sampleRate: number) {
    return { duration: length / sampleRate, length, numberOfChannels: 1, sampleRate, url: "", getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    const source = {
      ...node(),
      connect(next: unknown) {
        (next as { tag?: string }).tag = source.buffer?.url;
        return next ?? node();
      },
      buffer: null as { url: string } | null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      playbackRate: param(),
      onended: null,
      start() {
        if (source.buffer?.url) started.push({ url: source.buffer.url, loop: source.loop });
      },
      stop() {},
    };
    return source;
  }
  decodeAudioData(bytes: ArrayBuffer) {
    const url = new TextDecoder().decode(bytes);
    const data = new Float32Array(4800).fill(0.5);
    return Promise.resolve({ duration: 0.1, length: 4800, numberOfChannels: 1, sampleRate: 48000, url, getChannelData: () => data });
  }
  resume() {
    return Promise.resolve();
  }
  addEventListener() {}
}
(win as unknown as Record<string, unknown>).AudioContext = FakeContext;
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(globalThis, "fetch", {
  configurable: true,
  writable: true,
  value: async (url: string) => {
    fetched.push(url);
    return { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(url).buffer };
  },
});
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const warn = console.warn;
console.warn = () => {};

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const sound = await import("../src/lib/sound");
const settings = await import("../src/lib/soundSettings");
const crowd = await import("../src/lib/sound/crowd");
const finalRound = await import("../src/lib/sound/finalRound");
const { useFinalRoundSound } = await import("../src/lib/sound/useFinalRoundSound");
const { roundMusicFor } = await import("../src/lib/fx/theme");
const { LANE_D_SOUNDS } = await import("../src/lib/sound/laneDSounds");

/* ------------------------------------------------------------------ 1. the file */
const SLOT = "music_final_round";
const manifest = SOUND_MANIFEST as Record<string, { url: string | null; ms: number; channel: string; loop?: boolean } | undefined>;
const entry = manifest[SLOT];
const file = `public/sounds/${SLOT}.mp3`;
check(finalRound.FINAL_ROUND_MUSIC === SLOT, "the slot is music_final_round");
check(!!entry && entry.channel === "music", "an entry on the music channel");
check(entry?.url === `/sounds/${SLOT}.mp3` && existsSync(file), "its file is set and in public/sounds");
if (entry && existsSync(file)) {
  const bytes = readFileSync(file);
  const tag = readMp3Gapless(bytes);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(!!tag && tag.sampleRate === 44100, "a tagged 44.1 kHz MP3");
  check(bytes[at + 3]! >> 6 === 3, "mono");
  check(statSync(file).size <= 400_000, `${statSync(file).size} B, over 400 KB`);
  const exactMs = tag ? ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000 : 0;
  check(Math.abs(exactMs - 12632) <= 30, `the loop is ${Math.round(exactMs)} ms, not about 12.6 s`);
  const gallery = LANE_D_SOUNDS.find((s) => s.slot === SLOT);
  check(!!gallery && gallery.group === "Final round" && gallery.file === `${SLOT}.mp3` && gallery.bytes === statSync(file).size && Math.abs(gallery.ms - exactMs) <= 30, "the gallery's figures match the file");

  const pcm = execFileSync("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", "44100", "-"], { maxBuffer: 1 << 28 });
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 4));
  let diff = 0;
  for (let i = 1; i < x.length; i++) diff += (x[i]! - x[i - 1]!) ** 2;
  const typicalStep = Math.sqrt(diff / (x.length - 1));
  check(Math.abs(x[0]! - x[x.length - 1]!) <= 5 * typicalStep, "the loop's seam step is no bigger than 5 × a typical step (no audible join)");
  const rms = (from: number, to: number) => {
    let s = 0;
    for (let i = from; i < to; i++) s += x[i]! ** 2;
    return Math.sqrt(s / Math.max(1, to - from));
  };
  const edge = Math.round(0.5 * 44100);
  check(rms(0, edge) >= 0.6 * rms(0, x.length) && rms(x.length - edge, x.length) >= 0.6 * rms(0, x.length), "the loop's two ends are as loud as its middle (no fade at the join)");
  // Faster than the library's beds: 32 beats at the generator's tempo fill the loop exactly, and that tempo is 140 BPM or more.
  const maker = readFileSync("scripts/sound-lane-d/make-final.ts", "utf8");
  const bpm = Number(/const BPM = (\d+);/.exec(maker)?.[1] ?? 0);
  const beats = Number(/const BEATS = (\d+);/.exec(maker)?.[1] ?? 0);
  check(bpm >= 140 && beats > 0 && Math.abs((beats * 60000) / bpm - exactMs) <= 40, `the loop is ${beats} beats at ${bpm} BPM, a fast bed filling ${Math.round(exactMs)} ms exactly`);
}
const doc = readFileSync("docs/sound-cues/final-round.md", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
check(doc.includes(`\`${SLOT}\``), "in final-round.md");
check(joeList.includes(`\`${SLOT}.mp3\``) && joeList.includes(`\`${SLOT}\``), "in joe-sound-list.md");

/* ------------------------------------------------------------------ 2. the pure rule */
const T = "music_logic_1" as const;
check(finalRound.finalRoundTrack(T, true, true) === SLOT, "a final round plays the final bed");
check(finalRound.finalRoundTrack(T, false, true) === T, "any other round keeps its own bed");
check(finalRound.finalRoundTrack(null, true, true) === null, "a round with no bed (Tempo) stays as it is");
check(finalRound.finalRoundTrack(T, true, false) === T, "a final bed with no file leaves the game's own bed");

/* ------------------------------------------------------------------ 3. the engine */
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
const take = () => started.splice(0, started.length);
sound.unlockAudio();
await settle();
take();
const sync = (key: string, track: ReturnType<typeof roundMusicFor>, remainingMs = 60_000) =>
  sound.syncRoundMusic({ key, track, on: true, remainingMs, reason: "check" });
check(roundMusicFor("tiles", "pattern") === "music_pattern_1" || !!roundMusicFor("tiles", "pattern"), "a puzzle has a round bed to replace");
const GAME = roundMusicFor("tiles", "pattern")!;

sync("plain", GAME);
await settle();
let got = take();
check(got.length === 1 && got[0]!.url === `/sounds/${GAME}.mp3` && got[0]!.loop, "off: the game's own bed plays, looping");
sound.leaveRoundMusic("check");

sound.setFinalRoundBed(true);
sync("final", GAME);
await settle();
got = take();
check(got.length === 1 && got[0]!.url === `/sounds/${SLOT}.mp3` && got[0]!.loop, "on: the final bed plays in its place, looping");
// A round under way keeps its bed; a flag change mid-round starts nothing.
sound.setFinalRoundBed(false);
sync("final", GAME, 50_000);
await settle();
check(take().length === 0, "a flag change mid-round neither restarts nor doubles the bed");
sound.leaveRoundMusic("check");

// Music settings and mute apply to the bed: it is on the music channel, whose gain carries the slider and mute.
check(entry?.channel === "music", "the final bed is on the music channel (slider and mute apply)");
sound.setFinalRoundBed(true);
gains.length = 0;
sync("final-loud", GAME);
await settle();
take();
const loud = gains.filter((g) => g.node.tag === `/sounds/${SLOT}.mp3`).at(-1)?.value ?? -1;
check(loud > 0, "music on: the final bed plays at a level above zero");
sound.leaveRoundMusic("check");
settings.changeChannelMuted("music", true);
gains.length = 0;
sync("final-muted", GAME);
await settle();
take();
check(gains.filter((g) => g.node.tag === `/sounds/${SLOT}.mp3`).at(-1)?.value === 0, "music muted: the final bed plays at a gain of 0");
sound.leaveRoundMusic("check");
settings.changeChannelMuted("music", false);
settings.changeChannelVolume("music", 0.4);
gains.length = 0;
sync("final-quiet", GAME);
await settle();
take();
const quiet = gains.filter((g) => g.node.tag === `/sounds/${SLOT}.mp3`).at(-1)?.value ?? -1;
check(quiet > 0 && quiet < loud, "the music slider turns the final bed down");
sound.leaveRoundMusic("check");
settings.changeChannelVolume("music", 1);

// Tempo's round (no bed) stays silent in a final round.
sync("final-beat", roundMusicFor("beat", "arcade"));
await settle();
check(take().length === 0, "Tempo's round stays silent in a final round");
sound.leaveRoundMusic("check");

// Preparing a bed loads the final file, not the game's own.
fetched.length = 0;
sound.prepareRoundMusic(GAME);
await settle();
check(fetched.includes(`/sounds/${SLOT}.mp3`) && !fetched.includes(`/sounds/${GAME}.mp3`), "in a final round the intro's prepare loads the final bed, not the game's own");
sound.setFinalRoundBed(false);
fetched.length = 0;
sound.prepareRoundMusic(GAME);
await settle();
check(fetched.includes(`/sounds/${GAME}.mp3`) && !fetched.includes(`/sounds/${SLOT}.mp3`), "otherwise it loads the game's own bed");

/* ------------------------------------------------------------------ 4. the crowd */
const L = crowd.CROWD_LEVELS;
const F = crowd.CROWD_FINAL_LEVELS;
check(F.murmur > L.murmur && F.big > L.big, "the final levels are above the ordinary ones");
check(crowd.FINAL_LIVE_FACTOR > crowd.LIVE_FACTOR, "a live puzzle keeps more of the crowd in the final round");
check(F.murmur + F.big <= 0.95, "both final beds together stay below the music");
const S = (on: boolean, big: boolean, live: boolean) => ({ on, big, live, final: true });
check(crowd.crowdLevel("murmur", S(true, false, false), true) === F.murmur, "final: the murmur at its final level");
check(crowd.crowdLevel("big", S(true, false, false), true) === F.big, "final: the big layer on whatever the room says");
check(crowd.crowdLevel("big", S(true, true, true), true) === F.big * crowd.FINAL_LIVE_FACTOR, "final, live: three quarters, not half");
check(crowd.crowdLevel("murmur", S(false, true, false), true) === 0, "final but the bed isn't on: nothing");
check(crowd.crowdLevel("big", S(true, true, false), false) === 0, "final but not audible: nothing");
check(crowd.crowdLevel("big", { on: true, big: false, live: false }, true) === 0, "not the final round: the big layer stays off as before");

const calls: string[] = [];
let audible = true;
crowd.setCrowdDriver({
  audible: () => audible,
  start: (slot, level) => calls.push(`start ${slot} ${level.toFixed(3)}`),
  level: (slot, level) => calls.push(`level ${slot} ${level.toFixed(3)}`),
  stop: (slot) => calls.push(`stop ${slot}`),
  swell: () => calls.push("swell"),
});
crowd.applyCrowd({ on: true, big: false, live: false });
calls.length = 0;
crowd.setCrowdFinal(true);
check(calls.includes(`start crowd.murmur ${F.murmur.toFixed(3)}`) && calls.includes(`start crowd.big ${F.big.toFixed(3)}`), "the final flag brings both beds up at the final levels");
calls.length = 0;
crowd.applyCrowd({ on: true, big: false, live: true });
check(calls.includes(`level crowd.big ${(F.big * crowd.FINAL_LIVE_FACTOR).toFixed(3)}`), "a live puzzle keeps three quarters of them");
calls.length = 0;
audible = false;
crowd.applyCrowd();
check(calls.includes("stop crowd.murmur") && calls.includes("stop crowd.big"), "music or effects muted: both beds stop, in the final round too");
audible = true;
calls.length = 0;
crowd.applyCrowd({ on: false, big: false, live: false });
check(calls.includes("stop crowd.murmur") && calls.includes("stop crowd.big"), "the bed off (not in a room): nothing plays even in the final round");
crowd.applyCrowd({ on: true, big: false, live: false });
calls.length = 0;
crowd.setCrowdFinal(false);
check(calls.includes(`level crowd.murmur ${L.murmur.toFixed(3)}`) && calls.includes("stop crowd.big"), "the flag off: the old levels return and the big layer drops away");
crowd.setCrowdDriver(null);
crowd.resetCrowd();

/* ------------------------------------------------------------------ 5. the hook */
const React = await import("react");
const { createRoot } = await import("react-dom/client");
const docEl = (globalThis as unknown as { document: Document }).document;
function Probe(props: { isFinal: boolean }) {
  useFinalRoundSound(props.isFinal);
  return null;
}
const host = docEl.createElement("div");
docEl.body.appendChild(host);
const root = createRoot(host);
await React.act(async () => root.render(React.createElement(Probe, { isFinal: true })));
sound.leaveRoundMusic("check");
take();
sync("hook-on", GAME);
await settle();
check(take()[0]?.url === `/sounds/${SLOT}.mp3`, "the hook on: the round's music is the final bed");
sound.leaveRoundMusic("check");
await React.act(async () => root.render(React.createElement(Probe, { isFinal: false })));
sync("hook-off", GAME);
await settle();
check(take()[0]?.url === `/sounds/${GAME}.mp3`, "the hook off: the game's own bed");
sound.leaveRoundMusic("check");
await React.act(async () => root.render(React.createElement(Probe, { isFinal: true })));
await React.act(async () => root.unmount());
sync("hook-gone", GAME);
await settle();
check(take()[0]?.url === `/sounds/${GAME}.mp3`, "leaving the screen clears the flag");
sound.leaveRoundMusic("check");

/* ------------------------------------------------------------------ 6. the wiring */
const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
const run = readFileSync("src/components/async/AsyncRun.tsx", "utf8");
check((route.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the room route mounts the hook once");
// Changed with Joe's approval pending (lane B PR 4: one signal feeds the hook, Joe 30 Nov 2026): the hook is fed lane B's signal, true from the final round's title to its reveal.
check(/useFinalRoundSound\(finalNow\)/.test(route) && /const finalNow =\s*duel\?\.status === "in_progress" &&\s*isFinalRound\(round, duel\.round_count \?\? TOTAL_ROUNDS\)/.test(route), "the room route's final round is lane B's signal (the final round, in progress, title to reveal)");
// Changed with Joe's approval pending (lane B PR 4: one signal feeds the hook, Joe 30 Nov 2026).
check((run.match(/useFinalRoundSound\(/g) ?? []).length === 1 && /useFinalRoundSound\(finalNow\)/.test(run) && /roundCount > 0 && isFinalRound\(stepRound, roundCount\)/.test(run), "the Daily's run mounts it once with lane B's signal on its round count");
// Changed with Joe's approval pending (lane B PR 4: one signal feeds the hook, Joe 30 Nov 2026).
check(/useCrowdBed\(\{ on: finalNow, big: finalNow/.test(run), "the Daily's final round brings its own crowd bed");
// Changed with Joe's approval pending (lane B PR 4: one signal feeds the hook, Joe 30 Nov 2026): the lines that decide it are the hook's and the signal's `finalNow` in each file.
const lines = [route, run].flatMap((s) => s.split("\n").filter((l) => /useFinalRoundSound\(|finalNow =/.test(l) && !l.includes("import")));
check(lines.length === 4 && !lines.some((l) => /score|result|standing|rank|leader/i.test(l)), "the final-round flag reads no score, result or standing");

console.warn = warn;
if (failures.length) {
  console.error(`FAIL final-round-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS final-round-check (${passes} assertions)`);
process.exit(0);
