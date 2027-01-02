/**
 * moments-group1-check (Lane D, 5 Dec 2026; docs/sound-cues/moments-group1.md, docs/sound-picks-dec-2026/moments.md): Joe's picks
 * for the group 1 moments (reveals, tiers and scores counting up), in happy-dom with a stand-in audio engine.
 *
 *  1. The new slots (src/lib/fx/moments/group1.ts, N001 N002 N004 N006 N014 N016 N017 N019 N020 N023 N044): each an effects
 *     slot with no tone stand-in, in the core group, its file in public/sounds a mono 44.1 kHz gapless-tagged MP3 whose exact
 *     length is the manifest's `ms`, a row in moments-group1.md; and the replaced slots (N013 N018 N025 N026 N027 N029 N046):
 *     the manifest's `ms` is their file's exact length, and a replaced slot's old shared file is not read by another slot.
 *  2. Each moment's call site plays its slot (a source assertion at the place the moment is drawn).
 *  3. Overcharge's moments through the real arcade observer on a live board on a fake clock: the build-up plays
 *     moment.overcharge.build once, the window's start sound plays as before, the header line's seconds tick (five, none as
 *     the window opens, none in its ending), the ending plays moment.overcharge.ending once, the end sound plays as before;
 *     nothing at all off a live board (a demo, a replay, a reveal).
 *
 *   bun scripts/moments-group1-check.ts
 */
import { existsSync, readFileSync } from "node:fs";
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
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = () => ({ connect: (next: unknown) => next ?? node(), disconnect() {} });
class FakeContext {
  state = "running";
  currentTime = 0;
  sampleRate = 48000;
  destination = node();
  createGain() {
    return { ...node(), gain: param() };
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
  value: async (url: string) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(url).buffer }),
});
const matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
Object.defineProperty(win, "matchMedia", { configurable: true, writable: true, value: matchMedia });
Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: matchMedia });
Object.defineProperty(navigator, "vibrate", { configurable: true, writable: true, value: () => true });
// A fake clock for the slots' play caps (sound.ts reads performance.now).
let clock = 1_000_000;
Object.defineProperty(globalThis.performance, "now", { configurable: true, writable: true, value: () => clock });
const warn = console.warn;
console.warn = () => {};

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { GROUP1_MOMENTS } = await import("../src/lib/fx/moments/group1");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const sound = await import("../src/lib/sound");
const F = await import("../src/lib/feel/overcharge");
const E = await import("../src/lib/feel/edge");
const { forceFeelLive } = await import("../src/lib/feel/live");

type Entry = { channel: string; frequency: number; ms: number; url: string | null; fallback?: string; gapMs?: number };
const manifest = SOUND_MANIFEST as unknown as Record<string, Entry | undefined>;
const doc = readFileSync("docs/sound-cues/moments-group1.md", "utf8");
const exactMs = (file: string): number | null => {
  const tag = readMp3Gapless(readFileSync(file));
  return tag ? ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000 : null;
};
const isMono = (file: string): boolean => {
  const bytes = readFileSync(file);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  return bytes[at + 3]! >> 6 === 3;
};

/* ------------------------------------------------------------------ 1. the files */
const NEW: Record<string, string> = {
  "moment.overcharge.build": "N001",
  "moment.overcharge.tick": "N002",
  "moment.overcharge.ending": "N004",
  "moment.overcharge.breakdown": "N006",
  "moment.reveal.shimmer": "N014",
  "moment.arcade.headline": "N016",
  "moment.practice.challengeDone": "N017",
  "moment.room.finishedPing": "N019",
  "moment.challenge.rivalPing": "N020",
  "moment.room.scoresAreIn": "N023",
  "moment.podium.celebration": "N044",
};
check(Object.keys(GROUP1_MOMENTS).sort().join() === Object.keys(NEW).sort().join(), "group1.ts holds exactly the eleven new moment slots");
for (const [slot, n] of Object.entries(NEW)) {
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(!!entry && entry.channel === "effects", `${n} ${slot}: an effects slot`);
  check(entry?.frequency === 0 && !entry?.fallback, `${n} ${slot}: no tone or stand-in, so a missing file is silence`);
  check(sound.soundSlotGroup(slot) === (sound.playsBeforeAnyRound(slot) ? "core" : "moments") && sound.soundSlotGame(slot) === null, `${n} ${slot}: a shared slot, in the core group if it can play before a first round's intro, else the moments group (loaded with the first round's intro, never the first tap)`);
  check(entry?.url === `/sounds/${slot}.mp3` && existsSync(file), `${n} ${slot}: its file is set and in public/sounds`);
  check(!!entry?.gapMs && entry.gapMs >= 500, `${n} ${slot}: a play cap so a burst never stutters`);
  check(doc.includes(`| \`${slot}\` |`) && doc.includes(n), `${n} ${slot}: a row in moments-group1.md`);
  if (!entry || !existsSync(file)) continue;
  const ms = exactMs(file);
  check(ms !== null && Math.abs(ms - entry.ms) < 1, `${n} ${slot}: manifest ms ${entry.ms}, the file is ${ms?.toFixed(1)} ms`);
  check(readMp3Gapless(readFileSync(file))?.sampleRate === 44100 && isMono(file), `${n} ${slot}: a tagged mono 44.1 kHz MP3`);
}

const REPLACED: Record<string, { n: string; file: string }> = {
  "shared.celebrate.heroGrand": { n: "N013", file: "shared.celebrate.heroGrand.mp3" },
  time_up: { n: "N166", file: "time_up.mp3" },
  "shared.slowmo": { n: "N025", file: "shared.slowmo.mp3" },
  "shared.highlight.end": { n: "N027", file: "shared.highlight.end.mp3" },
  "shared.replay.open": { n: "N029", file: "shared.replay.open.mp3" },
  "shared.playofthegame": { n: "N046", file: "shared.playofthegame.mp3" },
};
for (const [slot, { n, file }] of Object.entries(REPLACED)) {
  const entry = manifest[slot];
  check(entry?.url === `/sounds/${file}` && existsSync(`public/sounds/${file}`), `${n} ${slot}: plays public/sounds/${file}`);
  const ms = existsSync(`public/sounds/${file}`) ? exactMs(`public/sounds/${file}`) : null;
  check(!!entry && ms !== null && Math.abs(ms - entry.ms) < 1, `${n} ${slot}: manifest ms ${entry?.ms}, the file is ${ms?.toFixed(1)} ms`);
  const sharing = Object.keys(manifest).filter((id) => id !== slot && manifest[id]!.url === `/sounds/${file}`);
  check(sharing.length === 0, `${n} ${slot}: no other slot plays its file (${sharing.slice(0, 3).join(", ")})`);
}
// N026: every slot that played replay.moment.mp3 plays the pick, whose length is theirs.
{
  const slots = Object.keys(manifest).filter((id) => manifest[id]!.url === "/sounds/replay.moment.mp3");
  const ms = exactMs("public/sounds/replay.moment.mp3");
  // 167 → 170 with Puck Rush's three moments (18 Dec 2026).
  // 170 → 173 with Vertigo's three moments (18 Dec 2026), 173 → 177 with Ringer, Swish, Flightpath and Swerve's moments (comebacks build 1; 177 → 179 with Touchdown's two; counted once in the new-games batch).
  // 179 → 182 with Outpost's three moments (19 Dec 2026), counted once in the new-games batch.
  // 182 → 188 with Fragile's and Bring It Down's three moments each (27 Dec 2026), then 195 with Stampede's three, and Past Lives' and Return to Sender's two each, then 201 with Swallow the Sun's and Flail's three each.
  // 206 since 31 Dec 2026: the five moments of Swerve's race (swerveRev 6). Was 201.
  // 215 since 2 Jan 2027: the four moments of Grappler's forest race (swingRev 24), and Return to Sender's full house (senderRev 3), which the batch had not counted. Was 210.
  // 210 since 1 Jan 2027: the four moments of Roofbound's lava sprint (flipRev 19). Was 206.
  check(slots.length === 215, `N026: 215 slots play replay.moment.mp3 (${slots.length})`);
  check(ms !== null && slots.every((id) => Math.abs(manifest[id]!.ms - ms) < 1), `N026: each of them has ms ${ms?.toFixed(1)}`);
}
check(!existsSync("public/sounds/sfx_streak_flourish_big.mp3") && !Object.values(manifest).some((e) => e?.url === "/sounds/sfx_streak_flourish_big.mp3"), "N013: the old flourish file left with its only slot");

/* ------------------------------------------------------------------ 2. the call sites */
const src = (path: string) => readFileSync(path, "utf8");
const SITES: [string, string, string][] = [
  ["N001", "src/lib/feel/overcharge.ts", 'playCueSlot("moment.overcharge.build")'],
  ["N002", "src/lib/feel/overcharge.ts", 'playCueSlot("moment.overcharge.tick")'],
  ["N004", "src/lib/feel/overcharge.ts", 'playCueSlot("moment.overcharge.ending")'],
  ["N006", "src/components/duel/RevealBreakdown.tsx", 'playCueSlot("moment.overcharge.breakdown")'],
  ["N014", "src/components/puzzles/useSolveFlourish.ts", 'playCueSlot("moment.reveal.shimmer")'],
  ["N016", "src/components/duel/ArcadeCelebration.tsx", 'playCueSlot("moment.arcade.headline")'],
  ["N017", "src/components/app/PracticeChallenges.tsx", 'playCueSlot("moment.practice.challengeDone")'],
  ["N019", "src/components/duel/FinishedPings.tsx", "playCueSlot(cue)"],
  ["N019", "src/components/duel/FinishedPings.tsx", 'cue = "moment.room.finishedPing"'],
  ["N020", "src/components/async/rivals.tsx", '"moment.challenge.rivalPing"'],
  ["N023", "src/components/duel/ScoresAreIn.tsx", 'playCueSlot("moment.room.scoresAreIn")'],
  // Joe, 6 Dec 2026: the podium celebration plays group 2's N078 (room.podium.celebration), so N044's slot and file stay defined and unwired.
];
for (const [n, path, text] of SITES) check(src(path).includes(text), `${n}: ${path} has ${text}`);
check(/quiet=\{practice && celebration !== "full"\}/.test(src("src/components/duel/ArcadeReveal.tsx")), "N016: practice's New best keeps its own chime (the headline is quiet there)");
check(/if \(!quiet\) playCueSlot\("moment.arcade.headline"\)/.test(src("src/components/duel/ArcadeCelebration.tsx")), "N016: the headline's sound waits for quiet");
check(!/navigator\.vibrate|haptic\(/.test(src("src/lib/feel/overcharge.ts")), "no new haptic call in overcharge.ts (haptics-check's call sites)");

/* ------------------------------------------------------------------ 3. Overcharge through the arcade observer */
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
sound.unlockAudio();
sound.loadAllSounds();
await settle();
started.splice(0, started.length);
const urlOf = (id: string) => manifest[id]!.url!;
const BUILD = urlOf("moment.overcharge.build");
const TICK = urlOf("moment.overcharge.tick");
const ENDING = urlOf("moment.overcharge.ending");
const START = urlOf("shared.overchargeStart");
const END = urlOf("shared.overchargeEnd");
const stage = document.createElement("div");
stage.setAttribute("data-game-stage", "");
document.body.appendChild(stage);
const win0 = { from: 1000, to: 1480 };
const fresh = () => {
  F.resetOverchargeForTest();
  started.splice(0, started.length);
  sound.resetPlayCaps();
};
/** One drawn frame a tick of a run (the clock moves 1/60 s a tick), the sounds that started on it. */
const runTicks = (a: number, b: number): string[] => {
  const log: string[] = [];
  for (let tick = a; tick <= b; tick++) {
    clock += 1000 / 60;
    F.overchargeFrame("breaker", { tick, oc: win0 }, false);
    for (const s of started.splice(0, started.length)) log.push(`${tick}:${s.url}`);
  }
  return log;
};
E.edgeHold("gold", "off");
forceFeelLive(true);
fresh();
const log = runTicks(win0.from - 160, win0.to + 20);
const at = (url: string) => log.filter((l) => l.endsWith(`:${url}`)).map((l) => Number(l.split(":")[0]));
check(at(BUILD).join() === `${win0.from - F.OC_WARN_TICKS + 1}`, `the build-up sound plays once as the build-up starts (${at(BUILD).join()})`);
check(at(START).join() === `${win0.from + 1}`, `the start sound is unchanged: once as the window opens (${at(START).join()})`);
check(at(ENDING).join() === `${win0.to - F.OC_END_TICKS + 1}`, `the ending's sound plays once as the pulses begin (${at(ENDING).join()})`);
check(at(END).join() === `${win0.to + 1}`, `the end sound is unchanged: once as the window closes (${at(END).join()})`);
const ticks = at(TICK);
check(ticks.length === 5 && ticks.every((t) => t > win0.from + 1 && t <= win0.to - F.OC_END_TICKS), `the header line's seconds tick: 5 ticks inside the window, none as it opens or in its ending (${ticks.join()})`);
check(ticks.every((t, i) => i === 0 || t - ticks[i - 1]! === 60), "one tick a second, 60 ticks apart");
check(log.length === 1 + 1 + 5 + 1 + 1, `nothing else played (${log.length} sounds in all)`);
fresh();
forceFeelLive(false);
check(runTicks(win0.from - 160, win0.to + 20).length === 0, "off a live board (a demo, a replay, a reveal): none of the sounds");
forceFeelLive(true);
fresh();
sound.hushForDemo(true);
check(runTicks(win0.from - 160, win0.to + 20).length === 0, "an intro demo (hushed): none of the sounds");
sound.hushForDemo(false);
forceFeelLive(null);
E.edgeHold("gold", "off");
console.warn = warn;
await win.happyDOM.close();

if (failures.length) {
  console.log(`moments-group1-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS moments-group1-check (${passes} assertions)`);
process.exit(0);
