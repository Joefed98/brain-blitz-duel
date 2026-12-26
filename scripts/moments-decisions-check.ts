/**
 * moments-decisions-check (Lane D, 6 Dec 2026; docs/sound-cues/moments-decisions.md, docs/sound-picks-dec-2026/moments.md): Joe's
 * answers to the Sound Decisions page, in happy-dom with a stand-in audio engine.
 *
 *  1. The thirteen new slots (src/lib/fx/moments/decisions.ts: N140 N141 N176 N003 N015 N116 N043 N076 N081 N024 N096 N075 N080): each
 *     an effects slot with no tone stand-in, in the core group, its file in public/sounds a mono 44.1 kHz gapless-tagged MP3 whose
 *     exact length is the manifest's `ms` and is the pick's, a row in moments-decisions.md; and the existing slots that play a decision
 *     (time_up N166, warning_tick_final N067, shared.ui.tap and .confirm N143, shared.perfect N169, shared.celebrate.streak and
 *     .streakBig N047): the file is the pick's length, the manifest's `ms` its exact length.
 *  2. Each moment's call site plays its slot (a source assertion at the place the moment is drawn).
 *  3. N003 through the real arcade observer on a live board: the sparkle plays when `ocExtra` rises inside the window, never
 *     outside it, on a first frame, off a live board or in a hushed demo, and a burst of rises is capped to one.
 *  4. N075 / N080: queueEndLine plays the sting and then the voice line (the line waits for the sting), the line alone until the
 *     sting's file has decoded.
 *
 *   bun scripts/moments-decisions-check.ts
 */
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
const { DECISION_MOMENTS } = await import("../src/lib/fx/moments/decisions");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const sound = await import("../src/lib/sound");
const F = await import("../src/lib/feel/overcharge");
const E = await import("../src/lib/feel/edge");
const { forceFeelLive } = await import("../src/lib/feel/live");
const endLines = await import("../src/lib/fx/endLines");

type Entry = { channel: string; frequency: number; ms: number; url: string | null; fallback?: string; gapMs?: number };
const manifest = SOUND_MANIFEST as unknown as Record<string, Entry | undefined>;
const doc = readFileSync("docs/sound-cues/moments-decisions.md", "utf8");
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
// slot -> [N, the pick's exact length in ms, the pick's size in bytes]
const NEW: Record<string, [string, number, number]> = {
  "moment.puzzle.firstMove": ["N140", 479, 6582],
  "moment.menu.switch": ["N141", 250, 3761],
  "moment.arcade.runOver": ["N176", 1000, 12852],
  "moment.overcharge.doubled": ["N003", 648, 8463],
  "moment.reveal.reopened": ["N015", 538, 7209],
  "moment.daily.results": ["N116", 1000, 12852],
  "moment.results.countUp": ["N043", 1480, 18494],
  "moment.podium.countUp": ["N076", 1480, 18494],
  "moment.final.countUp": ["N081", 1464, 18494],
  "moment.round.scoresCount": ["N024", 1109, 14106],
  "moment.rated.between": ["N096", 849, 10971],
  "moment.podium.endLine": ["N075", 988, 12538],
  "moment.final.endLine": ["N080", 1480, 18494],
};
check(Object.keys(DECISION_MOMENTS).sort().join() === Object.keys(NEW).sort().join(), "decisions.ts holds exactly the thirteen new moment slots");
for (const [slot, [n, ms, bytes]] of Object.entries(NEW)) {
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(!!entry && entry.channel === "effects", `${n} ${slot}: an effects slot`);
  check(entry?.frequency === 0 && !entry?.fallback, `${n} ${slot}: no tone or stand-in, so a missing file is silence`);
  check(sound.soundSlotGroup(slot) === (sound.playsBeforeAnyRound(slot) ? "core" : "moments") && sound.soundSlotGame(slot) === null, `${n} ${slot}: a shared slot, in the core group if it can play before a first round's intro, else the moments group (loaded with the first round's intro, never the first tap)`);
  check(entry?.url === `/sounds/${slot}.mp3` && existsSync(file), `${n} ${slot}: its file is set and in public/sounds`);
  check(doc.includes(`| \`${slot}\` |`) && doc.includes(n), `${n} ${slot}: a row in moments-decisions.md`);
  if (!entry || !existsSync(file)) continue;
  const exact = exactMs(file);
  check(exact !== null && Math.abs(exact - entry.ms) < 1, `${n} ${slot}: manifest ms ${entry.ms}, the file is ${exact?.toFixed(1)} ms`);
  check(Math.round(exact ?? -1) === ms && statSync(file).size === bytes, `${n} ${slot}: the file is Joe's pick (${ms} ms, ${bytes} bytes)`);
  check(readMp3Gapless(readFileSync(file))?.sampleRate === 44100 && isMono(file), `${n} ${slot}: a tagged mono 44.1 kHz MP3`);
}
const PICKED: Record<string, [string, string, number, number]> = {
  time_up: ["N166", "time_up.mp3", 1200, 15046],
  warning_tick_final: ["N067", "warning_tick_final.mp3", 250, 3761],
  "shared.ui.tap": ["N143", "shared.ui.tap.mp3", 250, 3761],
  "shared.ui.confirm": ["N143", "shared.ui.confirm.mp3", 250, 3761],
  "shared.perfect": ["N169", "shared.perfect.mp3", 1697, 21002],
  "shared.celebrate.streak": ["N047", "shared.celebrate.streak.mp3", 1476, 18494],
  "shared.celebrate.streakBig": ["N047", "shared.celebrate.streakBig.mp3", 1476, 18494],
};
for (const [slot, [n, name, ms, bytes]] of Object.entries(PICKED)) {
  const entry = manifest[slot];
  const file = `public/sounds/${name}`;
  check(entry?.url === `/sounds/${name}` && existsSync(file), `${n} ${slot}: plays public/sounds/${name}`);
  const exact = existsSync(file) ? exactMs(file) : null;
  check(!!entry && exact !== null && Math.abs(exact - entry.ms) < 1, `${n} ${slot}: manifest ms ${entry?.ms}, the file is ${exact?.toFixed(1)} ms`);
  check(Math.round(exact ?? -1) === ms && existsSync(file) && statSync(file).size === bytes, `${n} ${slot}: the file is Joe's pick (${ms} ms, ${bytes} bytes)`);
  const sharing = Object.keys(manifest).filter((id) => id !== slot && manifest[id]!.url === `/sounds/${name}`);
  check(sharing.length === 0, `${n} ${slot}: no other slot plays its file (${sharing.slice(0, 3).join(", ")})`);
}
check(manifest["warning_tick"]!.url === "/sounds/warning_tick.mp3", "N067: warning_tick (10 to 4) is today's");
check(!existsSync("public/sounds/time_up.mp3.asset.json") && !existsSync("src/assets/sounds/time_up.mp3.asset.json"), "N166: time_up.mp3 is not a Lovable pin");

/* ------------------------------------------------------------------ 2. the call sites */
const src = (path: string) => readFileSync(path, "utf8");
const SITES: [string, string, string][] = [
  ["N140", "src/components/duel/FeedbackStage.tsx", 'playMoment("moment.puzzle.firstMove")'],
  ["N141", "src/components/duel/GameMenu.tsx", 'playCueSlot("moment.menu.switch")'],
  ["N141", "src/components/duel/GameMenu.tsx", '"data-no-ui-sound": ""'],
  ["N176", "src/components/duel/TimerBar.tsx", 'playCueSlot("moment.arcade.runOver")'],
  ["N176", "src/routes/practice.tsx", "runOver={runMs !== null && arcadeEndedEarly(runMs)}"],
  ["N176", "src/routes/duel.$code.tsx", "runOver={runMs !== null && arcadeEndedEarly(runMs)}"],
  // Changed 25 Dec 2026 (Joe's standing rule): the async run's length is called playMs there; before: runMs.
  ["N176", "src/components/async/AsyncRun.tsx", "runOver={playMs !== null && arcadeEndedEarly(playMs)}"],
  ["N003", "src/lib/feel/overcharge.ts", 'playCueSlot("moment.overcharge.doubled")'],
  ["N015", "src/components/duel/AnswerReveal.tsx", 'playCueSlot("moment.reveal.reopened")'],
  ["N015", "src/components/duel/AnswerReveal.tsx", '!heroRunAllowed && cueHasFile("moment.reveal.reopened")'],
  ["N116", "src/components/async/AsyncResults.tsx", '"moment.daily.results"'],
  ["N043", "src/components/async/AsyncResults.tsx", '"moment.results.countUp"'],
  ["N116", "src/components/fx/GameFx.tsx", "playCueSlot(cue)"],
  ["N076", "src/components/duel/Podium.tsx", 'countSound={celebrate ? "moment.podium.countUp" : false}'],
  ["N081", "src/components/duel/FinalResult.tsx", 'countSound: "moment.final.countUp"'],
  ["N076", "src/components/duel/AnimatedScore.tsx", "playCueSlot(countSound)"],
  ["N024", "src/components/duel/RoundResultsTable.tsx", 'playCueSlot("moment.round.scoresCount")'],
  ["N024", "src/components/duel/RoundResult.tsx", 'playCueSlot("moment.round.scoresCount")'],
  ["N096", "src/components/rated/RatedBetween.tsx", 'playCueSlot("moment.rated.between")'],
  ["N075", "src/components/duel/Podium.tsx", 'queueEndLine("voice.photoFinish", END_LINE_STING.podium'],
  ["N075", "src/components/duel/Podium.tsx", 'queueEndLine("voice.cleanSweep", END_LINE_STING.podium'],
  ["N075", "src/components/duel/Podium.tsx", 'playEndLine("voice.draw", END_LINE_STING.podium)'],
  ["N080", "src/components/duel/FinalResult.tsx", 'queueEndLine("voice.photoFinish", END_LINE_STING.final'],
  ["N080", "src/components/duel/FinalResult.tsx", 'queueEndLine("voice.cleanSweep", END_LINE_STING.final'],
  ["N075", "src/lib/fx/endLines.ts", '"moment.podium.endLine"'],
  ["N080", "src/lib/fx/endLines.ts", '"moment.final.endLine"'],
];
for (const [n, path, text] of SITES) check(src(path).includes(text), `${n}: ${path} has ${text}`);
check(!/navigator\.vibrate|haptic\(/.test(src("src/lib/fx/endLines.ts") + src("src/components/rated/RatedBetween.tsx") + src("src/lib/feel/overcharge.ts")), "no new haptic call in the files this adds or touches for sound only");
check(src("src/components/duel/PodiumCelebrations.tsx").includes('soundCue("room.podium.celebration")') && !src("src/components/duel/PodiumCelebrations.tsx").includes("moment.podium.celebration"), "the podium celebration strip plays N078's slot only (Joe, 6 Dec 2026), N044 stays unwired");
check(src("src/components/duel/ScoresAreIn.tsx").includes('playCueSlot("moment.room.scoresAreIn")') && src("src/components/duel/RoundIntro.tsx").includes("goStrike") && !src("src/lib/fx/celebrations.ts").includes("moment.go.strike"), "Scores are in (N023) and GO (N061) stay as the stack has them (Joe, 6 Dec 2026)");
// One sound a moment: the podium's and the final's old per-number sounds are not also played when the slot's own file is there.
check(/const ticking = countSound === true \|\| \(typeof countSound === "string" && !own\)/.test(src("src/components/duel/AnimatedScore.tsx")), "N076 / N081: the ticks and ding play only when the slot's file isn't there");
check(/silent: silent \|\| own/.test(src("src/components/fx/GameFx.tsx")), "N116 / N043: the kit's ticks and pop go quiet when the slot plays");
check((src("src/components/duel/GameMenu.tsx").match(/menuSound$/gm) ?? []).length === 2, "N141: exactly the game menu's Sound effects and Music switches take the menu sound");

/* ------------------------------------------------------------------ 3. N003 through the arcade observer */
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
sound.unlockAudio();
sound.loadAllSounds();
await settle();
started.splice(0, started.length);
const DOUBLED = manifest["moment.overcharge.doubled"]!.url!;
const stage = document.createElement("div");
stage.setAttribute("data-game-stage", "");
document.body.appendChild(stage);
const win0 = { from: 1000, to: 1480 };
const fresh = () => {
  F.resetOverchargeForTest();
  started.splice(0, started.length);
  sound.resetPlayCaps();
};
/** One drawn frame at `tick` with `extra` doubled units so far, the doubled sparkles that started. */
const frame = (tick: number, extra: number, over = false): number => {
  clock += 1000 / 60;
  F.overchargeFrame("breaker", { tick, oc: win0, ocExtra: extra }, over);
  return started.splice(0, started.length).filter((s) => s.url === DOUBLED).length;
};
E.edgeHold("gold", "off");
forceFeelLive(true);
fresh();
check(frame(win0.from - 200, 0) === 0 && frame(win0.from - 100, 0) === 0, "N003: nothing before the window");
let plays = 0;
for (let tick = win0.from - 50; tick <= win0.from + 5; tick++) plays += frame(tick, 0);
check(plays === 0, "N003: no sparkle while nothing is doubled");
check(frame(win0.from + 20, 1) === 1, "N003: ocExtra rising inside the window plays the sparkle once");
check(frame(win0.from + 21, 1) === 0, "N003: and not again while ocExtra holds");
clock += 500;
check(frame(win0.from + 60, 4) === 1, "N003: a rise of several units on one frame is still one sparkle");
check(frame(win0.from + 61, 5) === 0, "N003: a second rise inside 120 ms is capped to the one");
clock += 500;
check(frame(win0.to - 100, 6) === 1, "N003: it still plays in the window's ending");
clock += 500;
check(frame(win0.to + 10, 7) === 0, "N003: nothing once the window is over");
fresh();
check(frame(win0.from + 30, 3) === 0, "N003: a game's first frame inside the window plays nothing (no rise seen yet)");
fresh();
forceFeelLive(false);
check(frame(win0.from + 20, 0) + frame(win0.from + 21, 2) === 0, "N003: off a live board (a demo, a replay, a reveal): nothing");
forceFeelLive(true);
fresh();
sound.hushForDemo(true);
check(frame(win0.from + 20, 0) + frame(win0.from + 21, 2) === 0, "N003: an intro demo (hushed): nothing");
sound.hushForDemo(false);
forceFeelLive(null);
E.edgeHold("gold", "off");
F.resetOverchargeForTest();

/* ------------------------------------------------------------------ 4. N075 / N080: a sting, then the line */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
sound.resetPlayCaps();
started.splice(0, started.length);
const STING = manifest["moment.podium.endLine"]!.url!;
const LINE = manifest["voice.photoFinish"]!.url!;
endLines.queueEndLine("voice.photoFinish", "moment.podium.endLine", null);
await wait(700);
const order = started.splice(0, started.length).map((s) => s.url);
check(order.join() === `${STING},${LINE}`, `N075: the sting plays, then the voice line (${order.join()})`);
check(endLines.END_LINE_STING.final === "moment.final.endLine" && endLines.END_LINE_STING.podium === "moment.podium.endLine", "the two screens' stings are N075's and N080's slots");
// Until the sting's file has decoded (a slot with no file), the line plays as it always did.
endLines.queueEndLine("voice.cleanSweep", "moment.nosuch.endLine", null);
await wait(700);
const alone = started.splice(0, started.length).map((s) => s.url);
check(alone.join() === manifest["voice.cleanSweep"]!.url, `N075: with no sting file the line plays alone, as before (${alone.join()})`);

console.warn = warn;
await win.happyDOM.close();

if (failures.length) {
  console.log(`moments-decisions-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS moments-decisions-check (${passes} assertions)`);
process.exit(0);
