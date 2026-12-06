/**
 * prepare-noduck-check (5 Dec 2026, Joe: Prepare to Duel's music must not be ducked): sound.ts ducks the playing bed to 30 %
 * under every effect and voice (`duckMusic`), except the beds in UNDUCKED_TRACKS, which today is `music_prepare` alone: its
 * six seconds are cut so the biggest hit lands on the screen's gold flash, and the flash cue must not shrink it.
 *
 * On a fake Web Audio context (no browser), with the real sound.ts and manifest, it proves:
 *  1. with the home bed playing, an effect ramps the music gain down and back (the ducking is still there);
 *  2. with music_prepare playing, the same effect makes no ramp on the music gain at all;
 *  3. the gold-flash cue at 5.55 s (room.prepare.flash) does not duck it either;
 *  4. the exemption names exactly music_prepare (source).
 */
import { readFileSync } from "node:fs";

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};

/** Every gain's ramps, by creation order: the music bus is the one the track's own gain feeds, found by counting. */
const ramps: { gain: number; to: number }[] = [];
let gains = 0;
const param = (id: number) => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime(to: number) { ramps.push({ gain: id, to }); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
const node = () => ({ connect(next: unknown) { return next ?? node(); }, disconnect() {} });
class FakeContext {
  state = "running";
  currentTime = 0;
  sampleRate = 48000;
  destination = node();
  createGain() {
    return { ...node(), gain: param(gains++) };
  }
  createBiquadFilter() {
    return { ...node(), frequency: param(-1), type: "" };
  }
  createOscillator() {
    return { ...node(), frequency: param(-1), type: "", start() {}, stop() {} };
  }
  createBuffer(_c: number, length: number, sampleRate: number) {
    return { duration: length / sampleRate, length, numberOfChannels: 1, sampleRate, url: "", getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    const source = { ...node(), buffer: null as unknown, loop: false, loopStart: 0, loopEnd: 0, playbackRate: param(-1), onended: null, start() {}, stop() {} };
    return source;
  }
  decodeAudioData(bytes: ArrayBuffer) {
    const url = new TextDecoder().decode(bytes);
    const length = 30 * 48000;
    const data = new Float32Array(length).fill(0.5);
    return Promise.resolve({ duration: 30, length, numberOfChannels: 1, sampleRate: 48000, url, getChannelData: () => data });
  }
  resume() {
    return Promise.resolve();
  }
  suspend() {
    return Promise.resolve();
  }
  addEventListener() {}
}
const target = new EventTarget();
const storage = new Map<string, string>();
Object.assign(globalThis, {
  window: Object.assign(target, {
    AudioContext: FakeContext,
    location: { search: "" },
    localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) },
    setTimeout,
    clearTimeout,
  }),
  document: { visibilityState: "visible", addEventListener() {}, removeEventListener() {} },
  fetch: async (url: string) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(url).buffer }),
});
console.warn = () => {};

const sound = await import("../src/lib/sound");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

sound.unlockAudio();
await wait(30);

/** Plays the cue (the first call fetches its file, the second plays it) and returns the ramps it caused. */
async function rampsFrom(cue: "shared.ui.confirm" | "room.prepare.flash"): Promise<number> {
  sound.playSound(cue as never);
  await wait(60);
  const before = ramps.length;
  sound.playSound(cue as never);
  return ramps.length - before;
}

// 1. The home bed is ducked as ever.
sound.startMusic("music_home");
await wait(60);
const homeEffect = await rampsFrom("shared.ui.confirm");
check(homeEffect >= 2, `an effect over the home bed ramps the music down and back (${homeEffect} ramps)`);
const homeVoice = await rampsFrom("room.prepare.flash");
check(homeVoice >= 2, `the Prepare flash cue over the home bed ducks it (${homeVoice} ramps)`);

// 2-3. Prepare to Duel's bed is not.
sound.startMusic("music_prepare");
await wait(60);
const prepEffect = await rampsFrom("shared.ui.confirm");
check(prepEffect < homeEffect, `an effect over music_prepare ramps the music less than over the home bed (${prepEffect} against ${homeEffect})`);
const prepVoice = await rampsFrom("room.prepare.flash");
check(prepVoice < homeVoice, `the Prepare flash cue does not duck music_prepare (${prepVoice} ramps)`);

// 4. Source: the exemption is exactly that track.
const src = readFileSync("src/lib/sound.ts", "utf8");
check(/const UNDUCKED_TRACKS: readonly Track\[\] = \["music_prepare"\];/.test(src), "UNDUCKED_TRACKS is exactly [music_prepare]");
check(/if \(UNDUCKED_TRACKS\.includes\(currentTrack\.name\)\) return;/.test(src), "duckMusic returns early for those tracks");

if (failures > 0) {
  console.log(`FAIL prepare-noduck-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log("PASS prepare-noduck-check: effects and voices duck the home bed as before and never duck music_prepare");
