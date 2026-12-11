/**
 * sound-moments-check (speed fix F7, Joe's decision of 11 Dec 2026). The celebrations and moments (the `moments`
 * group in src/lib/sound.ts: every `moment.*`, `rated.*`, `show.*`, `brand.*` and `shared.*` slot but the shared UI,
 * help and lane sounds) left the first tap on one condition: they are loaded while the first round's intro is on
 * screen, so a session's first reveal, tier sting or celebration is never silent. On src/lib/sound.ts with a stubbed
 * Web Audio context and sound-on-demand-check's slow network (1.6 Mbit/s, one shared pipe, 300 ms a request, decoding
 * at 2 KB a millisecond, all on a fake clock), each scenario in a fresh process, it proves:
 *  1. the first tap fetches no moments file; they follow on their own MOMENTS_AFTER_CORE_MS after the core set;
 *  2. the worst case, a cold phone whose first tap opens a round: every moments file is asked for as the intro
 *     opens, the intro's Ready is held until they are decoded, and they are all decoded before the intro's 3-2-1
 *     begins, for the biggest arcade and puzzle sets and a new phone's first game (Ascend);
 *  3. entering a room asks for them at once;
 *  4. once decoded, every moments slot plays its own file the first time it is asked for (none silent, no tone).
 *  5. no moments slot is named by a screen a player can reach before a first round's intro, and exactly the 36 pinned
 *     pre-round slots stay in the first tap's core set.
 */
import { readFileSync, statSync } from "node:fs";

import { SOUND_MANIFEST, type SoundId } from "../src/lib/fx/manifest";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo, typeTimeLimitMs, usesArcadeClock, ARCADE_PHASE_SLACK_MS } from "../src/lib/duel/catalogue";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleType } from "../src/lib/duel/types";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* A fake clock: sound.ts's timers and the simulated network both follow it. */
let now = 0;
let timerId = 0;
const timers = new Map<number, { at: number; fn: () => void }>();
const realSetTimeout = globalThis.setTimeout;
Object.assign(globalThis, {
  setTimeout: (fn: () => void, ms = 0) => {
    timers.set(++timerId, { at: now + ms, fn });
    return timerId;
  },
  clearTimeout: (id: number) => void timers.delete(id),
});
const flush = () => new Promise<void>((resolve) => realSetTimeout(resolve, 0));
async function advance(ms: number): Promise<void> {
  const end = now + ms;
  for (;;) {
    for (let i = 0; i < 4; i++) await flush();
    const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
    if (!due) break;
    timers.delete(due[0]);
    now = due[1].at;
    due[1].fn();
  }
  now = end;
  for (let i = 0; i < 4; i++) await flush();
}
/** Advances until `done()` or `limit` ms, returning the ms it took (Infinity if never). */
async function until(done: () => boolean, limit: number, step = 50): Promise<number> {
  const start = now;
  for (;;) {
    if (done()) return now - start;
    if (now - start >= limit) return Infinity;
    await advance(step);
  }
}

/* The simulated network: one 1.6 Mbit/s pipe (200 bytes a ms), 300 ms a request; decode 2 KB a ms. */
const BYTES_PER_MS = 200;
const REQUEST_MS = 300;
const DECODE_BYTES_PER_MS = 2048;
let pipeFreeAt = 0;
const fetched: string[] = [];
const sizeOf = (url: string) => {
  try {
    return statSync(`public${url}`).size;
  } catch {
    return 1000;
  }
};
function slowFetch(url: string): Promise<{ ok: boolean; status: number; arrayBuffer: () => Promise<ArrayBuffer> }> {
  fetched.push(url);
  const start = Math.max(now, pipeFreeAt);
  pipeFreeAt = start + sizeOf(url) / BYTES_PER_MS;
  const at = pipeFreeAt + REQUEST_MS;
  return new Promise((resolve) => {
    globalThis.setTimeout(() => resolve({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(url).buffer }), at - now);
  });
}

interface FakeSource {
  url: string;
  started: boolean;
}
const sources: FakeSource[] = [];
let tones = 0;
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
const node = () => ({ connect: (next: unknown) => next ?? node(), disconnect() {} });
class FakeAudioContext {
  state = "running";
  get currentTime() {
    return now / 1000;
  }
  sampleRate = 44100;
  destination = node();
  createGain() {
    return { ...node(), gain: param() };
  }
  createBiquadFilter() {
    return { ...node(), frequency: param(), type: "" };
  }
  createOscillator() {
    tones++;
    return { ...node(), frequency: param(), type: "", start() {}, stop() {}, addEventListener() {} };
  }
  createBuffer(_c: number, length: number, sampleRate: number) {
    return { duration: length / sampleRate, length, numberOfChannels: 1, sampleRate, getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    const ended: (() => void)[] = [];
    const record: FakeSource = { url: "", started: false };
    const source = {
      ...node(),
      buffer: null as { url: string } | null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      playbackRate: param(),
      onended: null,
      addEventListener: (type: string, fn: () => void) => void (type === "ended" && ended.push(fn)),
      start() {
        record.url = source.buffer?.url ?? "";
        record.started = true;
        sources.push(record);
        if (!source.loop) void Promise.resolve().then(() => ended.forEach((fn) => fn()));
      },
      stop() {
        void Promise.resolve().then(() => ended.forEach((fn) => fn()));
      },
    };
    return source;
  }
  decodeAudioData(bytes: ArrayBuffer) {
    const url = new TextDecoder().decode(bytes);
    const length = 44100;
    const data = new Float32Array(length).fill(0.5);
    return new Promise((resolve) =>
      globalThis.setTimeout(() => resolve({ duration: 1, length, numberOfChannels: 1, sampleRate: 44100, url, getChannelData: () => data }), Math.ceil(sizeOf(url) / DECODE_BYTES_PER_MS)),
    );
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  addEventListener() {}
}
const store = new Map<string, string>();
const fakeWin = Object.assign(new EventTarget(), {
  AudioContext: FakeAudioContext,
  location: { search: "" },
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
  setTimeout: (fn: () => void, ms?: number) => (globalThis.setTimeout as (f: () => void, m?: number) => number)(fn, ms),
  clearTimeout: (id: number) => globalThis.clearTimeout(id),
  devicePixelRatio: 2,
});
Object.assign(globalThis, {
  window: fakeWin,
  document: { visibilityState: "visible", addEventListener() {}, removeEventListener() {} },
  fetch: slowFetch,
});

const sound = await import("../src/lib/sound");
const loaded = () => new Set(sound.soundDiagnostics().loaded);
const moments = sound.groupSoundSlots("moments");
// Files a core slot also plays come with the first tap; the rest are the moments' own.
const coreUrls = new Set(sound.firstTapSoundUrls());
const momentUrls = new Set(moments.map((id) => SOUND_MANIFEST[id].url!).filter((url) => !coreUrls.has(url)));
const allIn = () => {
  const have = loaded();
  return moments.every((id) => have.has(id));
};

const scenario = process.env.MOMENTS_SCENARIO;
const report = (data: unknown) => console.log(`RESULT ${JSON.stringify({ data, passes, failures })}`);
const introWindow = INTRO_MS - INTRO_COUNTDOWN_MS;

if (scenario === "tap") {
  sound.unlockAudio();
  const core = sound.groupSoundSlots("core");
  const coreMs = await until(() => core.every((id) => loaded().has(id)), 60_000, 2);
  check(Number.isFinite(coreMs), "the first tap decodes the core set");
  check(!fetched.some((url) => momentUrls.has(url)), `the first tap fetches no moments file (${fetched.filter((u) => momentUrls.has(u)).slice(0, 4).join(", ")})`);
  check(new Set(fetched).size === sound.firstTapSoundUrls().length, `the first tap fetches the core files alone (${new Set(fetched).size} of ${sound.firstTapSoundUrls().length})`);
  const coreDoneAt = now;
  const askedMs = await until(() => fetched.some((url) => momentUrls.has(url)), 60_000, 10);
  check(askedMs >= sound.MOMENTS_AFTER_CORE_MS - 5 && askedMs <= sound.MOMENTS_AFTER_CORE_MS + 100, `with nothing else asked for, the moments follow ${sound.MOMENTS_AFTER_CORE_MS} ms after the core set (${askedMs} ms)`);
  const allMs = await until(allIn, 60_000);
  check(Number.isFinite(allMs), "and are all decoded then");
  report({ coreMs, after: now - coreDoneAt });
} else if (scenario === "quick" || scenario === "intro" || scenario === "room") {
  const type = process.env.MOMENTS_TYPE as PuzzleType;
  sound.unlockAudio();
  if (scenario === "room") sound.loadSoundGroup("room");
  else sound.loadGameSounds(type); // the intro (or the stage) opens with the first tap
  if (scenario !== "room") check(!sound.gameSoundsReady(type), `${type}: the intro's Ready is held while the moments are on their way`);
  // Asked for as the intro opens: the moments files queue with the core set (five fetches at a time), never waiting
  // for the follow-up MOMENTS_AFTER_CORE_MS after it.
  const core = sound.groupSoundSlots("core");
  await until(() => core.every((id) => loaded().has(id)), 60_000, 10);
  const coreDoneAt = now;
  check(fetched.some((url) => momentUrls.has(url)), `${scenario} ${type ?? ""}: the moments files are on their way before the core set is in`);
  await until(() => [...momentUrls].every((url) => fetched.includes(url)), 60_000, 10);
  check(now - coreDoneAt < sound.MOMENTS_AFTER_CORE_MS, `${scenario} ${type ?? ""}: every moments file is asked for at once (the last ${now - coreDoneAt} ms after the core set)`);
  if (scenario === "room") {
    report({});
  } else {
    let early = false;
    await until(() => {
      if (sound.gameSoundsReady(type) && !allIn()) early = true;
      return sound.gameSoundsReady(type);
    }, introWindow + 1, 10);
    check(!early && allIn(), `${type}: Ready only once every moments file is decoded`);
    const ms = now;
    check(ms <= introWindow, `${type}: cold, the moments decode inside the intro before its 3-2-1 (${ms} ms of ${introWindow})`);
    report({ ms });
  }
} else if (scenario === "play") {
  sound.unlockAudio();
  sound.loadSoundGroup("moments");
  await until(allIn, 120_000);
  const playable = moments.filter((id) => SOUND_MANIFEST[id].channel === "effects" && !SOUND_MANIFEST[id].loop);
  for (const id of playable) {
    const before = sources.length;
    const tonesBefore = tones;
    sound.playSound(id, 1, 1, true);
    const started = sources.slice(before).some((s) => s.url === SOUND_MANIFEST[id].url);
    check(started && tones === tonesBefore, `${id}: plays its own file the first time it is asked for`);
  }
  report({ played: playable.length });
} else {
  /* The driver: one fresh process a scenario (sound.ts keeps its state for the page's life). */
  const run = (env: Record<string, string>) => {
    const out = Bun.spawnSync([process.execPath, import.meta.path], { env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
    const line = out.stdout.toString().split("\n").find((l) => l.startsWith("RESULT "));
    if (!line) {
      failures.push(`${JSON.stringify(env)}: no result (${out.stderr.toString().slice(-400)})`);
      return null;
    }
    const result = JSON.parse(line.slice(7)) as { data: Record<string, number>; passes: number; failures: string[] };
    passes += result.passes;
    failures.push(...result.failures);
    return result.data;
  };
  // Every moments slot is a shared slot, none a game's, and none is in the first tap's core set.
  check(moments.length > 0 && moments.every((id) => sound.soundSlotGame(id) === null), "the moments group belongs to no one game");
  check(momentUrls.size > 0, `the moments have files of their own (${momentUrls.size})`);
  // Nothing in the moments group plays before a session's first round intro (Joe, 11 Dec 2026): every slot that the
  // screens a player can reach before it name (sign-up and sign-in, Home and the tab pages, settings, the lobby, Prepare
  // to Duel, a Daily or challenge result reopened from Home) is in the first tap's core set, with playsBeforeAnyRound.
  {
    const { readdirSync } = await import("node:fs");
    const { CELEBRATION_SOUND_SLOTS } = await import("../src/lib/fx/celebrations");
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    const PRE_ROUND_DIRS = ["account", "app", "badges", "brand", "compete", "cosmetics", "daily", "friends", "games", "home", "identity", "leaderboards", "nav", "offline", "pass", "plus", "profile", "push", "safety", "seasons", "settings", "shop", "share", "you"];
    const PRE_ROUND_ROUTES = ["__root", "account", "badges", "card", "challenges", "customise", "daily-board", "friends", "index", "leaderboards", "more", "play", "profile", "rooms", "settings", "shop", "terms", "tiers", "tournament-rules", "tournaments"];
    const PRE_ROUND_FILES = [
      "src/components/duel/RoomLobby.tsx",
      "src/components/duel/DuelStart.tsx",
      "src/components/duel/PrepareLightning.tsx",
      "src/components/fx/ChargeMeter.tsx",
      "src/components/moments/show/ShowPrepare.tsx",
      "src/components/async/AsyncResults.tsx",
      "src/components/async/DailyGrid.tsx",
      "src/design/components/Sheet.tsx",
      "src/lib/sound/brand.ts",
      "src/lib/offline/install.ts",
    ];
    const files = [
      ...PRE_ROUND_DIRS.flatMap((d) => walk(`src/components/${d}`)),
      ...PRE_ROUND_ROUTES.map((r) => `src/routes/${r}.tsx`),
      ...PRE_ROUND_FILES,
    ].filter((f) => { try { return statSync(f).isFile(); } catch { return false; } });
    check(files.length > 100, `the pre-round screens' sources are found (${files.length} files)`);
    const celebration = CELEBRATION_SOUND_SLOTS as unknown as Record<string, string | readonly string[]>;
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/"((?:moment|rated|show|brand|shared)\.[\w.]+)"/g)) if (moments.includes(m[1] as SoundId)) offenders.push(`${file}: ${m[1]}`);
      for (const m of text.matchAll(/celebrationSound\("(\w+)"/g)) {
        const slots = [celebration[m[1]!] ?? []].flat();
        for (const slot of slots) if (moments.includes(slot as SoundId)) offenders.push(`${file}: celebrationSound("${m[1]}") → ${slot}`);
      }
    }
    // The rated VS screen (in RatedMatchScreens, beside the after-match screens) and the header logo's charge (Home).
    for (const slot of ["shared.celebrate.vs", "shared.celebrate.logoCharge", "shared.momentcard"]) if (moments.includes(slot as SoundId)) offenders.push(`${slot}: plays before a round (the VS screen, Home's header, the tab pages' notices)`);
    check(offenders.length === 0, `no moments slot plays on a screen before a first round's intro (${offenders.slice(0, 6).join("; ")})`);
    check(sound.sharedSoundSlots().every((id) => !sound.playsBeforeAnyRound(id) || sound.soundSlotGroup(id) === "core"), "every slot that plays before a first round is in the core group");
    // The pre-round core slots, pinned (Joe, 11 Dec 2026): playsBeforeAnyRound may not quietly move another celebration or
    // moment back to the first tap. A new slot on a pre-round screen changes this list on purpose, with Joe's approval.
    const PRE_ROUND_CORE = [
      "brand.chime",
      "brand.logo",
      "moment.account.codeSent",
      "moment.account.savePrompt",
      "moment.customise.refused",
      "moment.customise.saved",
      "moment.customise.title",
      "moment.daily.results",
      "moment.error.screen",
      "moment.friends.notice",
      "moment.menu.slider",
      "moment.menu.switch",
      "moment.offline.change",
      "moment.onboarding.swipe",
      "moment.pass.joules",
      "moment.pass.premium",
      "moment.plus.perk",
      "moment.practice.challengeDone",
      "moment.push.ask",
      "moment.results.countUp",
      "moment.shop.backInShop",
      "moment.shop.bundleBought",
      "moment.shop.coinPack",
      "moment.shop.itemBought",
      "moment.tournament.entered",
      "moment.ui.copied",
      "moment.ui.error",
      "moment.ui.sheet",
      "shared.celebrate.chime",
      "shared.celebrate.logoCharge",
      "shared.celebrate.meterFill",
      "shared.celebrate.prepareThunder",
      "shared.celebrate.vs",
      "shared.celebrate.zap",
      "shared.momentcard",
      "show.daily.star",
    ];
    const kept = sound
      .sharedSoundSlots()
      .filter((id) => (/^(moment|rated|show|brand)\./.test(id) || (/^shared\./.test(id) && !/^shared\.(ui|help|lanes)\b/.test(id))) && sound.playsBeforeAnyRound(id))
      .sort();
    const extraCore = kept.filter((id) => !PRE_ROUND_CORE.includes(id));
    const missing = PRE_ROUND_CORE.filter((id) => !kept.includes(id as SoundId));
    check(PRE_ROUND_CORE.length === 36 && extraCore.length === 0 && missing.length === 0, `exactly the 36 pinned pre-round slots stay in core (extra: ${extraCore.join(", ") || "none"}; missing: ${missing.join(", ") || "none"})`);
    check(PRE_ROUND_CORE.every((id) => id in SOUND_MANIFEST && sound.soundSlotGroup(id) === "core"), "each pinned pre-round slot is a manifest slot in the core group");
  }
  const tap = run({ MOMENTS_SCENARIO: "tap" });
  // The biggest cold sets of each kind: the game's own sounds with the voices and its kind's shared sounds.
  const bytes = (ids: readonly SoundId[]) => [...new Set(ids.map((id) => SOUND_MANIFEST[id].url!))].reduce((n, url) => n + sizeOf(url), 0);
  const games = ACTIVE_PUZZLE_TYPES.filter((t) => sound.gameSoundSlots(t).length > 0);
  const biggest = (arcade: boolean) =>
    games.filter((t) => (puzzleInfo(t).category === "arcade") === arcade).sort((a, b) => bytes(sound.gameSoundSlots(b)) - bytes(sound.gameSoundSlots(a)))[0]!;
  const cold: Record<string, number> = {};
  for (const type of [biggest(true), biggest(false), "numhunt" as PuzzleType]) cold[type] = run({ MOMENTS_SCENARIO: "intro", MOMENTS_TYPE: type })?.ms ?? Infinity;
  run({ MOMENTS_SCENARIO: "room" });
  const play = run({ MOMENTS_SCENARIO: "play" });
  if (failures.length) {
    for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
    console.log(`FAIL sound-moments-check: ${failures.length} failure(s), ${passes} passes`);
    process.exit(1);
  }
  console.log(
    `PASS sound-moments-check: ${passes} checks; ${moments.length} moments slots (${momentUrls.size} files) out of the first tap, ` +
      `following ${sound.MOMENTS_AFTER_CORE_MS} ms after its core set (in ${tap?.after} ms); cold first intro ${Object.entries(cold).map(([t, ms]) => `${t} ${ms} ms`).join(", ")} of ${introWindow}; ${play?.played} slots play`,
  );
}
