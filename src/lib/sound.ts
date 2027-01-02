/**
 * Manifest-driven audio with separate effects, music and voice channels.
 * Effects use synthesized placeholders; music remains silent without files.
 *
 * Mobile rules that drive the shape of this file:
 *  - iOS only counts a gesture inside `touchend` / `click` / `pointerup`, so
 *    the context is created *synchronously* in those handlers and immediately
 *    given a one-sample silent buffer to play.
 *  - iOS suspends ("suspended") or interrupts ("interrupted") the context when
 *    the app is backgrounded or a call comes in, so we resume on
 *    visibilitychange, pageshow and every later touch.
 *  - Everything is decoded into AudioBuffers; no <audio>/new Audio() anywhere.
 *
 * Nothing plays and nothing errors before that first gesture, and every
 * failure is swallowed: sound is a nicety, never a failure.
 */

import { isRoomLevelSound, onRoomSoundsOnTv, roomSoundsOnTv } from "@/lib/tv/tvSoundGate";
import { SOUND_MANIFEST, type SoundId } from "./fx/manifest";
import { NEW_GAME_SOUND_REPLACES } from "./fx/newGameSounds";
import { WIRED_SOUND_REPLACES } from "./fx/wiredSoundReplaces";
import { PUZZLE_TYPES, puzzleInfo } from "./duel/catalogue";
import type { PuzzleType } from "./duel/types";
import { SOUND_CUE_EVENT, type SoundCueDetail } from "./fx/soundCues";
import { devDisplayAllowed } from "./devDisplay";
import { onPageVisibility, pageHidden } from "./battery";
import { gaplessBuffer, readMp3Gapless, type GaplessOutcome } from "./mp3Gapless";
import {
  changeChannelMuted,
  changeChannelVolume,
  readSoundSettings,
  writeAnnouncer,
  writeCommentator,
  roundMusicRamp,
  SOUND_SETTINGS_EVENT,
} from "./soundSettings";
import { installUiSounds } from "./sound/uiSounds";
import { loadsFirst, codeLoading, roundLoadsDone } from "./loadLane";
import { finalRoundTrack } from "./sound/finalRound";
import { COMMENTARY_VOICE_IDS, type CommentaryVoiceId } from "./sound/commentaryLines";

const EVENT = SOUND_SETTINGS_EVENT;
export const DEFAULT_MUSIC_VOLUME = 1;
export const DEFAULT_EFFECTS_VOLUME = 1;
/**
 * The screen beds' bus level, independent of the Music slider. 0.5 since 8 Nov 2026 (was 0.35, Joe's phone test:
 * the beds sat under the effects): +3.1 dB, a -18.45 LUFS bed now playing at about -24.5 LUFS (was -27.6) against
 * the effects' -17.2 LUFS median.
 */
const MUSIC_BED_LEVEL = 0.5;
/**
 * The same +3.1 dB lift (0.5 / 0.35) for round music, which plays on its own gain straight into the master bus.
 * roundMusicRamp's levels are unchanged; the lifted gain is capped at 1, so a file never plays above its own level.
 */
const ROUND_MUSIC_LIFT = 0.5 / 0.35;
const FANFARE_GAIN = 0.9 / 0.8;

export type Cue =
  | "player_joined"
  | "round_start"
  | "tick"
  | "correct"
  | "wrong"
  | "lock"
  | "round_won"
  | "podium_fanfare";

export type Track =
  | "lobby_loop"
  | "tension_loop"
  | "standings_loop"
  | "podium_loop"
  | "intro_loop"
  // Screen slots with no file yet (docs/sound-cues/music.md); screenMusic() skips them until they get one.
  | "music_home"
  | "music_practice"
  | "music_prepare"
  | "music_round_title"
  | "music_reveal"
  | "music_winner";

export const SOUND_NAMES = Object.keys(SOUND_MANIFEST) as SoundId[];

/* Sounds when needed (speed fix 5, Nov 2026; docs/audit-nov-2026/performance.md finding 5). Instead of every
   effect and voice file on the first tap:
   - the first tap fetches and decodes the small shared set, `core` (UI, the clock's warnings, `shared.*`);
   - a room loads `room` (its moments: Prepare to Duel, round titles, the winner and podium) and `voice`;
   - a game starting (loadGameSounds, from its intro and its stage) loads `voice`, the shared arcade (`arc_*`)
     or puzzle (`pz_*`) sounds its kind uses, and its own slots (named for it, `<gameId>.<event>` or
     `<gameId>_…`); the games before the last KEPT_GAMES let theirs go (groups stay).
   At most DECODE_CONCURRENCY files decode at once. A slot asked for before its file is here stays silent (or
   plays the shared sound it stands in for) and is fetched then, so it plays from its next moment. Music still
   loads per screen and round. */
const GAME_IDS: ReadonlySet<string> = new Set<string>(PUZZLE_TYPES);
/** The game a slot belongs to, or null for a shared slot. */
export function soundSlotGame(id: string): string | null {
  const prefix = /^([a-z0-9]+)[._]/.exec(id)?.[1];
  return prefix && GAME_IDS.has(prefix) ? prefix : null;
}
function hasEffectFile(id: SoundId): boolean {
  const entry = SOUND_MANIFEST[id];
  return !!entry.url && entry.channel !== "music";
}
/**
 * The celebration and moment slots that can play before a session's first round intro (Joe, 11 Dec 2026) stay in the
 * first tap's core set: sign-up and sign-in (the brand sounds, account), Home and the other tab pages (shop, pass, plus,
 * friends, customise, tournaments, the tab pages' notices, the header logo's charge, Create a room's zap), settings and
 * sheets (ui, menu), first open (onboarding), the notification ask, offline and error screens, the Practice list's
 * challenge moment, the lobby's charge meter, Prepare to Duel's thunder, the rated VS screen, and a Daily, challenge or
 * archive result reopened from Home (daily, results, the Daily grid's stars). By area, so no slot is named twice in src;
 * sound-moments-check scans those screens' sources and fails on any moments slot named there.
 */
const BEFORE_ANY_ROUND =
  /^(brand\.|show\.daily\.|moment\.(ui|menu|account|onboarding|friends|customise|shop|pass|plus|tournament|push|offline|error|practice|daily|results)\.|shared\.momentcard$|shared\.celebrate\.(logoCharge|zap|meterFill|chime|prepareThunder|vs)$)/;
/** True for a slot that can play before a session's first round intro (it stays in the core set). */
export function playsBeforeAnyRound(id: string): boolean {
  return BEFORE_ANY_ROUND.test(id);
}
export type SoundGroup = "core" | "room" | "voice" | "arcade" | "puzzle" | "commentary" | "moments";
/** The shared group a slot (that belongs to no one game) loads with. */
export function soundSlotGroup(id: string): SoundGroup {
  if (/^arc_/.test(id)) return "arcade";
  if (/^pz_/.test(id)) return "puzzle";
  // The commentator's lines (stage 11) are rooms' alone (standings, podium, a duel's end): a room loads them after its
  // own moments and its games' sounds, never every game's start (speed fix F7, Dec 2026: 25 of the voice set's 46 files).
  if (/^voice\.cm\./.test(id)) return "commentary";
  if (/^voice\./.test(id)) return "voice";
  // The celebrations and moments (Joe, 11 Dec 2026, speed fix F7): never at the first tap (but for those that can play before a first round, BEFORE_ANY_ROUND). They come in a moment
  // after it (`MOMENTS_AFTER_CORE_MS`), and at once when a game's intro opens or a room is entered; the intro's Ready
  // waits for them (gameStartSlots), so a session's first reveal, tier sting or celebration is never silent.
  if (BEFORE_ANY_ROUND.test(id)) return "core";
  if (/^(moment|rated|show|brand)\./.test(id) || (/^shared\./.test(id) && !/^shared\.(ui|help|lanes)\b/.test(id))) return "moments";
  if (/^(room\.|round\d|prepareToDuel$|finalRound$|gg$|roundTaken$|roundLost$|winnerIs$|winner_|podium_fanfare$|player_joined$)/.test(id)) return "room";
  return "core";
}
/* The slot lists read the manifest when asked (at the tap, a game's start), as the full preload did, so a
   file set on a slot after this module loaded is still found. */
// Slot ownership is fixed by the id. Build its index once, at first use, so
// each readiness notification needn't classify the entire catalogue per group.
// File availability still comes from the current manifest on every read.
let byGame: Map<string | null, SoundId[]> | undefined;
function slotsFor(owner: string | null): SoundId[] {
  if (!byGame) {
    byGame = new Map();
    for (const id of SOUND_NAMES) {
      const game = soundSlotGame(id);
      const list = byGame.get(game);
      if (list) list.push(id);
      else byGame.set(game, [id]);
    }
  }
  return (byGame.get(owner) ?? []).filter(hasEffectFile);
}
/** Every effect and voice slot with a file that belongs to no one game. */
export function sharedSoundSlots(): SoundId[] {
  return slotsFor(null);
}
export const SOUND_GROUPS: readonly SoundGroup[] = ["core", "room", "voice", "arcade", "puzzle", "commentary", "moments"];
/** A shared group's slots. */
export function groupSoundSlots(group: SoundGroup): SoundId[] {
  return sharedSoundSlots().filter((id) => soundSlotGroup(id) === group);
}
/** A game's own effect slots (with a file); [] for a game without any. */
export function gameSoundSlots(type: string): SoundId[] {
  return slotsFor(type);
}
/** The files the first tap fetches and decodes (each once, however many slots share it); scripts/perf-budget.ts. */
export function firstTapSoundUrls(): string[] {
  return [...new Set(groupSoundSlots("core").map((id) => SOUND_MANIFEST[id].url!))];
}
/** Decodes running at once: a handful, so the first tap and a game's intro never stall the page. */
const DECODE_CONCURRENCY = 5;
/** Games whose sounds stay decoded: the one starting and the one before it. */
const KEPT_GAMES = 2;

const FADE_MS = 400;
/** Effects played through ensureLoop (plus any slot marked `loop` in the manifest). */
const EFFECT_LOOPS = new Set<SoundId>([
  "arc_space_ambience",
  "arc_marble_roll",
  "arc_sea_waves",
  ...SOUND_NAMES.filter((id) => SOUND_MANIFEST[id].loop),
]);

/** A file's own level from the manifest (1 unless the entry sets `volume`). */
function entryVolume(id: SoundId): number {
  const level = SOUND_MANIFEST[id]?.volume;
  return typeof level === "number" ? Math.max(0, Math.min(1, level)) : 1;
}

type AnyContextState = AudioContextState | "interrupted";

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let musicGain: GainNode | null = null;
let effectsGain: GainNode | null = null;
let voiceGain: GainNode | null = null;
let unlocked = false;
let loading: Promise<void> | null = null;
let lifecycleBound = false;
let loggedFailure = false;
const buffers = new Map<string, AudioBuffer>();
const failedFiles = new Set<string>();
const playingEffects = new Map<SoundId, AudioBufferSourceNode>();
let currentTrack: { name: Track; source: AudioBufferSourceNode; gain: GainNode; at?: number; offset?: number } | null = null;
/** What music should be playing, so we can restart it after an interruption. */
let desiredTrack: { name: Track; options: MusicOptions } | null = null;

function warnOnce(message: string, error?: unknown): void {
  if (loggedFailure) return;
  loggedFailure = true;
  console.warn(`[sound] ${message}`, error ?? "");
}

/* ---------------------------------------------------------------- settings */

export function isMuted(): boolean {
  return readSoundSettings().effects.muted;
}
/** The announcer's switch (Settings → Sound): off whenever sound effects are off. */
export function isAnnouncerOn(): boolean {
  return readSoundSettings().announcer && !isMuted();
}
export function setAnnouncerOn(next: boolean): void {
  if (typeof window === "undefined") return;
  writeAnnouncer(next);
  announce();
}
/**
 * The commentator's switch (Settings → Sound, beside the Announcer; on by default): off whenever the Announcer voice is
 * off, as every voice line is.
 */
export function isCommentatorOn(): boolean {
  return readSoundSettings().commentator && isAnnouncerOn();
}
export function setCommentatorOn(next: boolean): void {
  if (typeof window === "undefined") return;
  writeCommentator(next);
  announce();
}
export function isMusicMuted(): boolean {
  return readSoundSettings().music.muted;
}
export function musicVolume(): number {
  return readSoundSettings().music.volume;
}
export function effectsVolume(): number {
  return readSoundSettings().effects.volume;
}
export function setMusicMuted(next: boolean): void {
  if (typeof window === "undefined") return;
  changeChannelMuted("music", next);
  syncMusicPreference();
  if (!next) unlockAudio();
  applySettings();
  announce();
}

// Keep the screen's intent, but no silent loops or downloads. A round
// resumes through its normal late-start gate, never after its deadline.
function syncMusicPreference(): void {
  if (!isMusicMuted()) {
    if (desiredTrack) startMusic(desiredTrack.name, desiredTrack.options);
    applyRoundPlan();
    return;
  }
  for (const id of musicLoads.keys()) releaseMusicBuffer(id);
  if (currentTrack) {
    desiredTrack ??= { name: currentTrack.name, options: {} };
    dropCurrentTrack(0);
  }
  if (roundTrack) {
    haltRoundMusic("muted");
    roundBegan = false;
  }
  stopBeatTrack();
  stopSongTrack();
}

function applySettings(): void {
  if (!ctx || !masterGain || !musicGain || !effectsGain) return;
  const t = ctx.currentTime;
  masterGain.gain.setValueAtTime(1, t);
  musicGain.gain.setValueAtTime(isMusicMuted() ? 0 : MUSIC_BED_LEVEL * musicVolume(), t);
  effectsGain.gain.setValueAtTime(isMuted() ? 0 : effectsVolume(), t);
  voiceGain?.gain.setValueAtTime(isMuted() ? 0 : effectsVolume(), t);
  applyRoundLevel(0);
  applyBeatTrackLevel();
}

function announce(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(EVENT));
}

export function setMuted(next: boolean): void {
  if (typeof window === "undefined") return;
  changeChannelMuted("effects", next);
  if (!next) unlockAudio();
  applySettings();
  announce();
}
export function setMusicVolume(value: number): void {
  if (typeof window === "undefined") return;
  changeChannelVolume("music", value);
  syncMusicPreference();
  if (value > 0) unlockAudio();
  applySettings();
  announce();
}
export function setEffectsVolume(value: number): void {
  if (typeof window === "undefined") return;
  changeChannelVolume("effects", value);
  if (value > 0) unlockAudio();
  applySettings();
  announce();
}

export function onSoundSettingsChange(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Kept for existing call sites; the mute toggle listens through this. */
export const onMuteChange = onSoundSettingsChange;

/* ------------------------------------------------------------------ unlock */

/** Every URL decoded once: shared by every slot naming it, released when no kept slot names it. */
const urlBuffers = new Map<string, Promise<{ buffer: AudioBuffer; exact: boolean } | null>>();
const requested = new Set<string>();
/** A queue that lets `most()` run at a time: resolves with the turn's own release. */
function turns(most: () => number): () => Promise<() => void> {
  let running = 0;
  const queue: (() => void)[] = [];
  const next = () => {
    while (queue.length > 0 && running < most()) {
      running++;
      queue.shift()!();
    }
  };
  return () =>
    new Promise((resolve) => {
      queue.push(() =>
        resolve(() => {
          running--;
          next();
        }),
      );
      next();
    });
}
const decodeSlot = turns(() => DECODE_CONCURRENCY);
/**
 * Files on the line at once (speed pass, Dec 2026). A game's start sounds are many and small (snake: 89 files, 460 KB) and
 * its intro's Ready waits for them, so once an intro is up they come this many at a time rather than as fast as they
 * decode; the decoding keeps its own limit (memory). Before that, and while the round's code is still on its way
 * (loadLane.ts), sounds keep to DECODE_CONCURRENCY and leave the line to it.
 */
const FETCHES_AT_ONCE = 16;
// A direct game link can unlock audio on the very first move. On HTTP/1.1
// sixteen small requests queued ahead of Enter can occupy all six connections
// until the last batch. Leave room for input and a phase read during play.
// The intro and multiplexed connections retain their existing parallelism.
function soundFetchLimit(): number {
  const limit = keptGames.length > 0 && !codeLoading() ? FETCHES_AT_ONCE : DECODE_CONCURRENCY;
  if (typeof document === "undefined" || typeof performance.getEntriesByType !== "function") return limit;
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.nextHopProtocol !== "http/1.1") return limit;
  return document.querySelector("[data-game-stage]") ? Math.min(limit, 4) : limit;
}
const fetchSlot = turns(soundFetchLimit);
function fetchDecoded(url: string): Promise<{ buffer: AudioBuffer; exact: boolean } | null> {
  let pending = urlBuffers.get(url);
  if (!pending) {
    pending = (async () => {
      let done = await fetchSlot();
      try {
        const response = await fetch(url, { priority: "low" });
        if (!response.ok) throw new Error(`${response.status}`);
        const bytes = await response.arrayBuffer();
        done();
        done = await decodeSlot();
        const context = ctx;
        if (!context) return null;
        return await decodeExact(context, url, bytes);
      } catch (error) {
        warnOnce(`could not load ${url}`, error);
        urlBuffers.delete(url);
        return null;
      } finally {
        done();
      }
    })();
    urlBuffers.set(url, pending);
  }
  return pending;
}

const soundLoadListeners = new Set<() => void>();
/** Called whenever a batch of sound files has finished loading (gameSoundsReady may have changed). */
export function onSoundsLoaded(listener: () => void): () => void {
  soundLoadListeners.add(listener);
  return () => soundLoadListeners.delete(listener);
}

/** The slots a game needs before its first moment: its own, the voices and the shared sounds of its kind. */
function gameStartSlots(type: string): SoundId[] {
  const info = puzzleInfo(type as PuzzleType);
  return [
    ...gameSoundSlots(type),
    ...groupSoundSlots("moments"),
    ...groupSoundSlots("voice"),
    ...(info.category === "arcade" || info.arcadeRun ? groupSoundSlots("arcade") : []),
    ...(info.category !== "arcade" ? groupSoundSlots("puzzle") : []),
  ];
}

/**
 * True once every file the game's first moments can play is decoded (or has failed for good), so its first sound is
 * never silent; also true before the first tap (no sound can play yet). The intro's Ready waits for it.
 */
export function gameSoundsReady(type: string | null | undefined): boolean {
  if (!type || !GAME_IDS.has(type) || !ctx || !unlocked) return true;
  return gameStartSlots(type).every((id) => buffers.has(id) || failedFiles.has(id));
}

/** Fetches and decodes these slots' files (each URL once) unless already here. */
async function loadSlots(names: readonly SoundId[]): Promise<void> {
  if (!ctx) return;
  await loadSlotsNow(names);
  for (const listener of soundLoadListeners) listener();
}
async function loadSlotsNow(names: readonly SoundId[]): Promise<void> {
  await Promise.all(
    names.map(async (name) => {
      const url = SOUND_MANIFEST[name]?.url;
      if (!url || buffers.has(name) || requested.has(name)) return;
      requested.add(name);
      const decoded = await fetchDecoded(url);
      requested.delete(name);
      if (!decoded) {
        failedFiles.add(name);
        return;
      }
      // A game released while its files were on their way: drop them again (the next start fetches them).
      const game = soundSlotGame(name);
      if (game && !keptGames.includes(game)) return;
      buffers.set(name, decoded.buffer);
      if (EFFECT_LOOPS.has(name) && /\.mp3$/i.test(url)) setLoopPoints(name, url, decoded.buffer, decoded.exact);
      failedFiles.delete(name);
    }),
  );
}

/** Shared groups asked for so far (core from the first tap); they stay decoded. */
const wantedGroups = new Set<SoundGroup>(["core"]);

/** First tap: the core set, then any group or game asked for before the tap. */
async function preload(): Promise<void> {
  if (!ctx) return;
  const room = wantedGroups.has("room");
  await Promise.all([
    ...keptGames.map((game) => loadSlots(gameSoundSlots(game))),
    ...[...wantedGroups].filter((group) => group !== "commentary" || !room).map((group) => loadSlots(groupSoundSlots(group))),
  ]);
  // A room's commentary after everything its first moments need (speed fix F7).
  if (room) await loadSlots(groupSoundSlots("commentary"));
  // The celebrations and moments a moment after the tap, unless a game or a room has asked for them already.
  if (!wantedGroups.has("moments")) afterCore(() => loadSoundGroup("moments"));
}

/** How long after the first tap's core set the moments group follows on its own (speed fix F7). */
export const MOMENTS_AFTER_CORE_MS = 1500;
function afterCore(fn: () => void): void {
  const idle = typeof window !== "undefined" ? (window as { requestIdleCallback?: (cb: () => void, o: { timeout: number }) => number }).requestIdleCallback : undefined;
  setTimeout(() => (idle ? idle(fn, { timeout: MOMENTS_AFTER_CORE_MS }) : fn()), MOMENTS_AFTER_CORE_MS);
}

/** Loads a shared group (a room's moments, the voices, the shared arcade or puzzle sounds) and keeps it. */
export function loadSoundGroup(group: SoundGroup): void {
  if (group === "room") loadSoundGroup("moments");
  if (group === "moments" && wantedGroups.has(group)) return;
  wantedGroups.add(group);
  if (ctx && unlocked) void loadSlots(groupSoundSlots(group)).then(() => group === "room" && loadSoundGroup("commentary"));
}

/** Games whose sounds are kept, oldest first (the last is the one starting). */
const keptGames: string[] = [];

/** Drops a game's decoded files, but never one a shared or still-kept slot plays. */
function releaseGameSounds(game: string): void {
  const keptUrls = new Set<string>();
  for (const id of sharedSoundSlots()) keptUrls.add(SOUND_MANIFEST[id].url!);
  for (const other of keptGames) for (const id of gameSoundSlots(other)) keptUrls.add(SOUND_MANIFEST[id].url!);
  for (const id of gameSoundSlots(game)) {
    if (loops.has(id) || playingEffects.has(id)) continue;
    buffers.delete(id);
    const url = SOUND_MANIFEST[id].url!;
    if (!keptUrls.has(url)) urlBuffers.delete(url);
  }
}

/**
 * A game is starting (its intro or its stage): fetch and decode its own sounds now, and let go of the games
 * before the last KEPT_GAMES. Before the first tap it is remembered and loaded with the shared set.
 */
export function loadGameSounds(type: string | null | undefined): void {
  if (!type || !GAME_IDS.has(type)) return;
  loadSoundGroup("moments");
  loadSoundGroup("voice");
  const info = puzzleInfo(type as PuzzleType);
  if (info.category === "arcade" || info.arcadeRun) loadSoundGroup("arcade");
  if (info.category !== "arcade") loadSoundGroup("puzzle");
  const at = keptGames.indexOf(type);
  if (at >= 0) keptGames.splice(at, 1);
  keptGames.push(type);
  while (!keepEverySound && keptGames.length > KEPT_GAMES) releaseGameSounds(keptGames.shift()!);
  if (ctx && unlocked) void loadSlots(gameSoundSlots(type));
  // The files its first moments play hold back any music asked for from here on (loadLane.ts).
  if (gameSoundsReady(type)) return;
  void loadsFirst(
    new Promise<void>((resolve) => {
      const off = onSoundsLoaded(() => {
        if (!gameSoundsReady(type) && keptGames.includes(type)) return;
        off();
        resolve();
      });
    }),
    "sounds",
  );
}

/**
 * Checks only: decode every group and every game's own sounds and keep them all (the first tap's full preload
 * from before speed fix 5), so a check can play any slot right after unlockAudio().
 */
let keepEverySound = false;
export function loadAllSounds(): void {
  keepEverySound = true;
  for (const group of SOUND_GROUPS) wantedGroups.add(group);
  for (const game of GAME_IDS) if (!keptGames.includes(game)) keptGames.push(game);
  if (ctx && unlocked) void preload();
}

/** A slot asked for before its file is here: fetched now, so it plays from its next moment. */
function requestSlot(id: SoundId): void {
  if (!ctx || !unlocked || buffers.has(id) || failedFiles.has(id) || requested.has(id)) return;
  const entry = SOUND_MANIFEST[id];
  if (!entry?.url || entry.channel === "music") return;
  // A game's own slot means that game is playing: its whole set comes in (and it is kept).
  const game = soundSlotGame(id);
  if (game && !keptGames.includes(game)) {
    loadGameSounds(game);
    return;
  }
  void loadSlots([id]);
}

/** One sample of silence: the canonical iOS unlock, must run inside a gesture. */
function playSilentSample(): void {
  if (!ctx) return;
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch (error) {
    warnOnce("silent unlock sample failed", error);
  }
}

function contextState(): AnyContextState | "none" {
  return (ctx?.state as AnyContextState | undefined) ?? "none";
}

/* Battery (31 Oct 2026, sound timing only; nothing is dropped or added). The context is suspended
   - about IDLE_SUSPEND_MS after the last source (an effect, tone, loop or music) stops, and woken by the
     next source's start(): it is scheduled at once and sounds as the context resumes (a few ms);
   - while the app is hidden (visibilitychange, pagehide): the music pauses where it is and carries on
     from there on return. */
export const IDLE_SUSPEND_MS = 5000;
let liveSources = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
/** Suspended by us after silence: the next sound resumes it. */
let idleSuspended = false;
/** Suspended by us while the app was hidden: resumed on return. */
let hiddenSuspended = false;

function armIdle(): void {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  if (liveSources > 0 || !ctx) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (liveSources > 0 || !ctx || pageHidden() || contextState() !== "running") return;
    if (typeof ctx.suspend !== "function") return;
    idleSuspended = true;
    void ctx.suspend().catch(() => undefined);
  }, IDLE_SUSPEND_MS);
}

/** A source is about to start: a context we put to sleep after silence wakes for it. */
function wakeAudio(): void {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  if (!idleSuspended || !ctx || pageHidden()) return;
  idleSuspended = false;
  void ctx.resume().catch((error) => warnOnce("wake failed", error));
}

/** Counts every started source (until it ends), so silence is known without touching each player. */
function watchSources(context: AudioContext): void {
  const counted = <T extends AudioScheduledSourceNode>(make: () => T) => (): T => {
    const node = make();
    const start = node.start.bind(node) as (...args: number[]) => void;
    let live = false;
    node.start = ((...args: number[]) => {
      wakeAudio();
      start(...args);
      if (live || typeof node.addEventListener !== "function") return;
      live = true;
      liveSources++;
      node.addEventListener(
        "ended",
        () => {
          liveSources = Math.max(0, liveSources - 1);
          armIdle();
        },
        { once: true },
      );
    }) as T["start"];
    return node;
  };
  context.createBufferSource = counted(context.createBufferSource.bind(context));
  context.createOscillator = counted(context.createOscillator.bind(context));
}

/** The app went to the background (pause everything) or came back (carry on). */
function onAppHidden(hidden: boolean): void {
  if (!ctx) return;
  if (hidden) {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    if (contextState() === "running" && typeof ctx.suspend === "function") {
      hiddenSuspended = true;
      void ctx.suspend().catch(() => undefined);
    }
  } else {
    resumeContext();
    armIdle();
  }
}

/** Diagnostics for battery-check: the context's state and whether we put it to sleep. */
export function audioPowerState(): { state: AnyContextState | "none"; idle: boolean; hidden: boolean; live: number } {
  return { state: contextState(), idle: idleSuspended, hidden: hiddenSuspended, live: liveSources };
}

/** Resume a suspended/interrupted context and restart the music that was on. */
function resumeContext(): void {
  if (!ctx) return;
  // Never while hidden; after silence it stays asleep until the next sound wakes it.
  if (pageHidden()) return;
  hiddenSuspended = false;
  if (idleSuspended) return;
  const state = contextState();
  if (state !== "suspended" && state !== "interrupted") return;
  try {
    void ctx
      .resume()
      .then(() => {
        if (desiredTrack && !currentTrack) {
          const { name, options } = desiredTrack;
          desiredTrack = null;
          startMusic(name, options);
        }
      })
      .catch((error) => warnOnce("resume failed", error));
  } catch (error) {
    warnOnce("resume threw", error);
  }
}

function bindLifecycle(): void {
  if (lifecycleBound || typeof window === "undefined") return;
  lifecycleBound = true;
  const onVisible = () => {
    if (document.visibilityState === "visible") resumeContext();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pageshow", resumeContext);
  window.addEventListener("focus", resumeContext);
  ctx?.addEventListener?.("statechange", () => {
    const state = contextState();
    if (state === "suspended" || state === "interrupted") resumeContext();
  });
  onPageVisibility(onAppHidden);
}

/** Runs `fn` once the frame after this task has been drawn (a plain next task where there are no frames). */
function afterNextPaint(fn: () => void): void {
  if (typeof requestAnimationFrame === "function" && typeof document !== "undefined" && document.visibilityState !== "hidden") {
    requestAnimationFrame(() => setTimeout(fn, 0));
  } else setTimeout(fn, 0);
}

/** Call from a real user gesture. Safe to call as often as you like. */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      warnOnce("Web Audio is unavailable on this device");
      return;
    }
    if (!ctx) {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      effectsGain = ctx.createGain();
      voiceGain = ctx.createGain();
      musicGain.connect(masterGain);
      effectsGain.connect(masterGain);
      voiceGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      watchSources(ctx);
      applySettings();
      bindLifecycle();
    }
    playSilentSample();
    void ctx.resume().catch((error) => warnOnce("initial resume failed", error));
    resumeContext();
    unlocked = true;
    if (pendingRoundMusic) prepareRoundMusic(pendingRoundMusic);
    if (pendingBeatTrack) prepareBeatTrack(pendingBeatTrack);
    // The first tap's fetches start just after the tap's own task (speed fix F12, Dec 2026): starting 129 fetches
    // inside it held the tap's response (Home's Daily card ≈170 ms at 4×). The context is still unlocked in the gesture.
    loading ??= new Promise<void>((resolve) => afterNextPaint(resolve)).then(preload);
    if (desiredTrack && !currentTrack) startMusic(desiredTrack.name, desiredTrack.options);
  } catch (error) {
    warnOnce("could not create the audio context", error);
  }
}

/**
 * Attaches the first-gesture unlock to the document. iOS only honours
 * touchend/click/pointerup, so all three are listened for and the listeners
 * come off as soon as audio is running.
 */
export function installSoundUnlock(): () => void {
  if (typeof window === "undefined") return () => {};
  const events = ["touchend", "pointerup", "click", "keydown"] as const;
  const handler = () => {
    unlockAudio();
    if (unlocked && ctx && contextState() === "running") detach();
  };
  const detach = () => {
    for (const name of events) document.removeEventListener(name, handler, true);
  };
  for (const name of events) document.addEventListener(name, handler, true);
  bindLifecycle();
  return detach;
}

/** Sound is unlocked and running now (iPhones block it until the first tap); asks nothing to resume. */
export function soundUnlocked(): boolean {
  return unlocked && !!ctx && (contextState() === "running" || (idleSuspended && !pageHidden()));
}

function ready(): boolean {
  if (!unlocked || !ctx) return false;
  const state = contextState();
  // Asleep after silence: wake it and play now (the sound starts as the context resumes).
  if (idleSuspended && !pageHidden()) {
    wakeAudio();
    return true;
  }
  if (state === "suspended" || state === "interrupted") {
    resumeContext();
    return false;
  }
  return true;
}

/* --------------------------------------------------------------- diagnostics */

export interface SoundDiagnostics {
  unlocked: boolean;
  state: AnyContextState | "none";
  muted: boolean;
  musicVolume: number;
  effectsVolume: number;
  currentTrack: Track | null;
  loaded: string[];
  failed: string[];
  pending: string[];
}

export function soundDiagnostics(): SoundDiagnostics {
  return {
    unlocked,
    state: contextState(),
    muted: isMuted(),
    musicVolume: musicVolume(),
    effectsVolume: effectsVolume(),
    currentTrack: currentTrack?.name ?? null,
    loaded: SOUND_NAMES.filter((name) => buffers.has(name)),
    failed: SOUND_NAMES.filter((name) => failedFiles.has(name)),
    // Empty slots (no file yet) are never pending.
    pending: SOUND_NAMES.filter(
      (name) => !!SOUND_MANIFEST[name].url && !buffers.has(name) && !failedFiles.has(name),
    ),
  };
}

/* ----------------------------------------------------------------- effects */

/* Intro demos drive real puzzle screens; they must stay silent. A real tap
   lifts the hush briefly so the player's own Ready/Back sounds still play. */
let demoHush = 0;
let lastRealInput = 0;
export function hushForDemo(on: boolean): void {
  demoHush = Math.max(0, demoHush + (on ? 1 : -1));
}
export function noteRealInput(): void {
  lastRealInput = Date.now();
}
export function demoHushed(): boolean {
  return demoHush > 0 && Date.now() - lastRealInput > 600;
}

/* The UI taps' one-sound-a-moment rule (Lane D, 29 Nov 2026; src/lib/sound/uiSounds.ts): the tap sound of a press is
   dropped when another effect started on the same press (a sheet's own open sound, Ready's `lock`, a game's cue), so a
   tap is never doubled. Every effect or tone that starts stamps the time here, except the UI taps themselves. */
let lastEffectStartedAt = -Infinity;
const effectClock = () => (typeof performance === "undefined" ? Date.now() : performance.now());
export function noteEffectStart(cue: string): void {
  if (cue.startsWith("shared.ui.")) return;
  lastEffectStartedAt = effectClock();
}
/** (Checks stand in for an effect starting through this.) True when an effect (not a UI tap) started at or after `since` (performance.now() ms). */
export function effectStartedSince(since: number): boolean {
  return lastEffectStartedAt >= since;
}
/** The same clock, for callers that note when a press began. */
export const effectNow = effectClock;

/**
 * Plays a one-shot effect. Retriggering a cue restarts it rather than stacking.
 * Returns how long the file plays for (ms), or 0 when nothing recorded played.
 */
export function playSound(cue: SoundId, volume = 1, rate = 1, overlap = false, box?: BoxPlay): number {
  if (demoHushed()) return 0;
  // The room's TV plays the room's own sounds (tvShow.ts): this phone keeps its game's.
  if (tvTakes(cue)) return 0;
  // One sound a moment: a game's own cue just played for this moment (see holdMomentSounds).
  if (momentHeld(cue)) return 0;
  // A game's finish sound is playing: it is the moment's one sound (see finishHolds).
  if (!box && finishHolds(cue)) return 0;
  // A wrong move sounds once: the game's own `wrong` just after the shake's (playRejectWrong) is left out.
  if (cue === "wrong" && momentClock() - lastRejectWrongAt < WRONG_ONCE_MS) return 0;
  if (isMuted() || !ready() || !ctx || !effectsGain) return 0;
  const entry = SOUND_MANIFEST[cue];
  if (entry.channel === "music") return 0;
  // A cue without its own file plays its registered fallback instead.
  if (!entry.url && entry.fallback) return playSound(entry.fallback as SoundId, volume, rate, overlap, box);
  const buffer = buffers.get(cue);
  // Voice lines without a loaded file are skipped silently: never a placeholder beep.
  if (!buffer && entry.channel === "voice") return 0;
  if (!buffer && entry.url && !failedFiles.has(cue)) {
    // Its file is on its way (or this game's sounds were not asked for yet): silent this time, fetched now.
    requestSlot(cue);
    return 0;
  }
  duckMusic(buffer ? buffer.duration * 1000 : entry.ms);
  if (!buffer) {
    if (entry.frequency > 0) playTone(entry.frequency * rate, entry.ms, "sine", 0.18 * volume);
    return 0;
  }
  const previous = overlap ? undefined : playingEffects.get(cue);
  if (previous) {
    try {
      previous.stop();
    } catch {
      /* already finished */
    }
  }
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (rate !== 1) source.playbackRate.setValueAtTime(rate, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(
      (cue === "podium_fanfare" ? FANFARE_GAIN : 1) *
        Math.max(0, Math.min(1, volume)) *
        entryVolume(cue),
      ctx.currentTime,
    );
    source.connect(gain).connect(entry.channel === "voice" && voiceGain ? voiceGain : effectsGain);
    source.onended = () => {
      if (playingEffects.get(cue) === source) playingEffects.delete(cue);
      if (momentStarts.get(cue)?.source === source) momentStarts.delete(cue);
    };
    if (!overlap) playingEffects.set(cue, source);
    if (!box && soundSlotGame(cue)) noteGameVoice(source, gain, (buffer.duration * 1000) / (rate > 0 ? rate : 1));
    if (box) {
      source.start(ctx.currentTime + (box.inMs ?? 0) / 1000, (box.fromMs ?? 0) / 1000);
      boxVoice = { cue, source, gain };
    } else source.start();
    noteEffectStart(cue);
    if (cue === "wrong") lastWrongAt = momentClock();
    if (MOMENT_SHARED.has(cue)) momentStarts.set(cue, { source, gain, at: momentClock() });
    return (buffer.duration * 1000) / (rate > 0 ? rate : 1);
  } catch (error) {
    warnOnce("effect playback failed", error);
    return 0;
  }
}

/* The round end's one voice (docs/sound-cues/round-end.md): the finish, its category's sting, then the performance box's
   sounds, which follow each other a few tenths of a second apart. Each one takes over from the last (a short fade, never a
   click, never two at once), and all of them stop when the screen moves on (stopFinishSound, stopBoxSound). */
type BoxPlay = Pick<SoundCueDetail, "fromMs" | "inMs" | "onScreen">;
const FINISH_CUE = /^([a-z0-9]+)\.(finish|sting)\.(win|loss)$/;
const BOX_CUE = /^(shared\.box\.|[a-z0-9]+\.(box$|(finish|sting)\.(win|loss)$))/;
/** How long the last box sound takes to make way for the next, ms. */
export const BOX_HANDOVER_MS = 40;
let boxVoice: { cue: string; source: AudioBufferSourceNode; gain: GainNode } | null = null;
function playBoxCue(cue: string, at: BoxPlay): void {
  stopBoxSound(BOX_HANDOVER_MS, at.inMs ?? 0);
  if (!slotReady(cue)) return;
  const ms = playSound(cue as SoundId, 1, SOUND_MANIFEST[cue as SoundId].rate ?? 1, true, at);
  const finish = FINISH_CUE.exec(cue);
  if (!finish || !at.onScreen || ms <= 0) return;
  finishHold = { game: finish[1]!, until: momentClock() + ms };
  if (finish[2] === "finish") quietForFinish();
}

/* One sound a finish: while the sound of a finish on screen (or its sting) plays, the game's other effects and the shared solve
   sounds are left out, and a long one already playing (a board-clear chime, a win fanfare from the last move) gives way.
   A short one, the last move's own knock, is let finish. A game with no finish file keeps every sound it had. */
const FINISH_LETS_RUN_MS = 500;
const FINISH_GIVES_WAY_MS = 120;
let finishHold: { game: string; until: number } | null = null;
const gameVoices = new Map<AudioBufferSourceNode, { gain: GainNode; ends: number }>();
function noteGameVoice(source: AudioBufferSourceNode, gain: GainNode, ms: number): void {
  const now = momentClock();
  for (const [old, { ends }] of gameVoices) if (ends <= now) gameVoices.delete(old);
  gameVoices.set(source, { gain, ends: now + ms });
}
function finishHolds(cue: string): boolean {
  if (!finishHold || momentClock() >= finishHold.until) return false;
  return (SOLVE_SHARED as readonly string[]).includes(cue) || soundSlotGame(cue) === finishHold.game;
}
function quietForFinish(): void {
  holdMomentSounds(SOLVE_SHARED);
  const now = momentClock();
  for (const [source, { gain, ends }] of gameVoices) {
    if (ends - now <= FINISH_LETS_RUN_MS || !ctx) continue;
    gameVoices.delete(source);
    fadeVoice(source, gain, FINISH_GIVES_WAY_MS);
  }
}
function fadeVoice(source: AudioBufferSourceNode, gain: GainNode, fadeMs: number, inMs = 0): void {
  if (!ctx) return;
  try {
    const from = ctx.currentTime + inMs / 1000;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setValueAtTime(gain.gain.value, from);
    gain.gain.linearRampToValueAtTime(0, from + fadeMs / 1000);
    source.stop(from + fadeMs / 1000);
  } catch {
    /* already finished */
  }
}
/** The screen moved on during a finish: its sound goes with it. The box's own sounds are the box's to stop. */
export function stopFinishSound(fadeMs = 90): void {
  if (boxVoice && FINISH_CUE.test(boxVoice.cue)) stopBoxSound(fadeMs);
}
/** Fades out whatever the performance box is playing (nothing at all when it is quiet). */
export function stopBoxSound(fadeMs = BOX_HANDOVER_MS, inMs = 0): void {
  const last = boxVoice;
  boxVoice = null;
  finishHold = null;
  if (last) fadeVoice(last.source, last.gain, fadeMs, inMs);
}

/* Play caps (docs/sound-cues/arcade-gaps-oct-2026.md section 3): a slot may set `gapMs` (a play
   inside the gap after the last one is dropped) and `voices` (how many of its plays may sound at
   once). They are kept per slot, so they hold whether the slot plays its own file or the shared
   sound it stands in for. */
const capLast = new Map<string, number>();
const capEnds = new Map<string, number[]>();
const capClock = () => (typeof performance === "undefined" ? Date.now() : performance.now());
function capOpen(slot: string): boolean {
  const entry = SOUND_MANIFEST[slot as SoundId] as (typeof SOUND_MANIFEST)[SoundId] | undefined;
  if (!entry?.gapMs && !entry?.voices) return true;
  const now = capClock();
  if (entry.gapMs && now - (capLast.get(slot) ?? -Infinity) < entry.gapMs) return false;
  if (entry.voices) {
    const sounding = (capEnds.get(slot) ?? []).filter((end) => end > now);
    capEnds.set(slot, sounding);
    if (sounding.length >= entry.voices) return false;
  }
  return true;
}
function capNote(slot: string, playedMs: number): void {
  const entry = SOUND_MANIFEST[slot as SoundId] as (typeof SOUND_MANIFEST)[SoundId] | undefined;
  if ((!entry?.gapMs && !entry?.voices) || playedMs <= 0) return;
  const now = capClock();
  capLast.set(slot, now);
  if (entry.voices) capEnds.set(slot, [...(capEnds.get(slot) ?? []), now + playedMs]);
}
/** Checks only: forget every slot's last play, as if the page had just loaded. */
export function resetPlayCaps(): void {
  capLast.clear();
  capEnds.clear();
}

const loops = new Map<SoundId, { source: AudioBufferSourceNode; gain: GainNode }>();

/* ----------------------------------------------------------- warning_10 */

/** The single 10 s countdown instance; never retriggered while playing. */
let warning10: AudioBufferSourceNode | null = null;

/**
 * Plays the 10 s round-end countdown. `offsetSeconds` lets a player who
 * joins the last 10 s mid-way (e.g. after a rejoin) start part-way through
 * so the cue still ends exactly at 0. Ducks music like any other effect.
 */
export function startWarning10(offsetSeconds = 0): void {
  if (demoHushed()) return;
  if (isMuted() || !ready() || !ctx || !effectsGain) return;
  if (warning10) return;
  const buffer = buffers.get("warning_10");
  if (!buffer) return;
  const offset = Math.max(0, Math.min(offsetSeconds, buffer.duration - 0.05));
  duckMusic((buffer.duration - offset) * 1000);
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(effectsGain);
    source.onended = () => {
      if (warning10 === source) warning10 = null;
    };
    source.start(0, offset);
    warning10 = source;
  } catch (error) {
    warnOnce("warning playback failed", error);
  }
}

/** Final-seconds ticks; tracked so an early end cuts them with warning_10. */
const warningTicks = new Set<AudioBufferSourceNode>();
export function playWarningTick(id: "warning_tick" | "warning_tick_final"): void {
  if (demoHushed()) return;
  if (isMuted() || !ready() || !ctx || !effectsGain) return;
  const buffer = buffers.get(id);
  if (!buffer) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(effectsGain);
    source.onended = () => warningTicks.delete(source);
    source.start();
    warningTicks.add(source);
  } catch (error) {
    warnOnce("warning tick failed", error);
  }
}

/** Stops the countdown immediately (round ended early: submit, all submitted, game over). */
export function stopWarning10(): void {
  for (const tick of warningTicks) {
    try {
      tick.stop();
    } catch {
      /* already finished */
    }
  }
  warningTicks.clear();
  const current = warning10;
  warning10 = null;
  if (!current) return;
  try {
    current.stop();
  } catch {
    /* already finished */
  }
}

/**
 * Keeps a looping effect running on the effects channel. Call every frame while
 * it should play; it starts once the file is decoded and stops when muted.
 */
export function ensureLoop(id: SoundId, volume = 0.3, fadeInMs = 400): void {
  if (isMuted() || demoHushed() || tvTakes(id)) {
    stopLoop(id, 120);
    return;
  }
  if (loops.has(id) || !ready() || !ctx || !effectsGain) return;
  const buffer = buffers.get(id);
  if (!buffer) {
    requestSlot(id);
    return;
  }
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const points = loopPoints.get(id);
    if (points) {
      source.loopStart = points.start;
      source.loopEnd = points.end;
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      Math.max(0, Math.min(1, volume)) * entryVolume(id),
      ctx.currentTime + fadeInMs / 1000,
    );
    source.connect(gain).connect(effectsGain);
    source.start(0, points?.start ?? 0);
    loops.set(id, { source, gain });
  } catch (error) {
    warnOnce("loop playback failed", error);
  }
}

/** Fades out and stops a looping effect started by ensureLoop. */
export function stopLoop(id: SoundId, fadeMs = 300): void {
  const loop = loops.get(id);
  if (!loop) return;
  loops.delete(id);
  try {
    const now = ctx?.currentTime ?? 0;
    loop.gain.gain.cancelScheduledValues(now);
    loop.gain.gain.setValueAtTime(loop.gain.gain.value, now);
    loop.gain.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
    loop.source.stop(now + fadeMs / 1000 + 0.02);
  } catch {
    /* already stopped */
  }
}

/**
 * Moves a running loop's level (0–1, on top of its manifest level) over `rampMs`: a loop's level steps up or
 * down while it plays. Does nothing for a loop that isn't playing.
 */
export function setLoopLevel(id: SoundId, volume: number, rampMs = 800): void {
  const loop = loops.get(id);
  if (!loop || !ctx) return;
  const now = ctx.currentTime;
  try {
    loop.gain.gain.cancelScheduledValues(now);
    loop.gain.gain.setValueAtTime(Math.max(0.0001, loop.gain.gain.value), now);
    loop.gain.gain.linearRampToValueAtTime(Math.max(0.0001, Math.max(0, Math.min(1, volume)) * entryVolume(id)), now + rampMs / 1000);
  } catch (error) {
    warnOnce("loop level failed", error);
  }
}
/** True while a loop started by ensureLoop is playing (or fading out). */
export function loopPlaying(id: SoundId): boolean {
  return loops.has(id);
}

/** Beds that effects and voices never duck: Prepare to Duel's six seconds are cut so their hit lands on the screen's flash (Joe, 5 Dec 2026). */
const UNDUCKED_TRACKS: readonly Track[] = ["music_prepare"];

function duckMusic(durationMs: number): void {
  if (!ctx || !musicGain || !currentTrack || isMusicMuted()) return;
  if (UNDUCKED_TRACKS.includes(currentTrack.name)) return;
  const time = ctx.currentTime;
  const gain = musicGain.gain;
  gain.cancelScheduledValues(time);
  gain.setValueAtTime(gain.value, time);
  gain.linearRampToValueAtTime(MUSIC_BED_LEVEL * musicVolume() * 0.3, time + 0.03);
  gain.linearRampToValueAtTime(
    MUSIC_BED_LEVEL * musicVolume(),
    time + Math.max(0.25, durationMs / 1000) + 0.2,
  );
}
/** Stops a playing one-shot effect (e.g. the winner drumroll at its cut-off). */
export function stopSound(id: SoundId): void {
  const src = playingEffects.get(id);
  if (!src) return;
  playingEffects.delete(id);
  try {
    src.stop();
  } catch {
    /* finished */
  }
}
/** True once the slot's own file is set and decoded; a missing or failed file is false. */
function slotReady(id: string): boolean {
  if (!(SOUND_MANIFEST as Record<string, { url: string | null } | undefined>)[id]?.url) return false;
  if (buffers.has(id)) return true;
  // Not here yet: the caller plays its shared stand-in this time; the file is fetched for the next.
  requestSlot(id as SoundId);
  return false;
}

/** True once a named cue's own file is set and decoded (the moment will play it, not silence). */
export function cueHasFile(cue: string): boolean {
  return slotReady(cue);
}

/**
 * Plays a named cue's own file (`duelz-sound` cues, docs/sound-cues/README.md).
 * A cue whose slot has no file (or whose file failed to load) plays nothing and
 * returns false, so callers keep whatever they did before. Replay cues such as
 * `<gameId>.final-second` share one `*.<event>` slot unless the game has its own.
 */
export function playCueSlot(cue: string, volume = 1, rate = 1): boolean {
  const dot = cue.indexOf(".");
  const id = slotReady(cue)
    ? cue
    : dot > 0 && slotReady(`*${cue.slice(dot)}`)
      ? `*${cue.slice(dot)}`
      : null;
  if (!id || SOUND_MANIFEST[id as SoundId].channel === "music") return false;
  // A capped slot inside its gap (or with every voice sounding) stays quiet: handled, nothing played.
  if (!capOpen(id)) return true;
  // A slot sharing another recording may set its own `rate` (the march file played lower for a row drop).
  const slotRate = SOUND_MANIFEST[id as SoundId].rate ?? 1;
  capNote(id, playSound(id as SoundId, volume, rate * slotRate, true));
  return true;
}

/** Plays a cue's own file when its slot has a loaded one, else the shared sound it played before. */
export function playSlotOr(
  cue: SoundId,
  fallback: SoundId,
  volume = 1,
  rate = 1,
  overlap = false,
  keepRate = false,
): void {
  if (!capOpen(cue)) return;
  if (slotReady(cue)) capNote(cue, playSound(cue, volume, keepRate ? rate : 1, overlap));
  else capNote(cue, playSound(fallback, volume, rate, overlap));
}

/** A puzzle's own cue at its own level: silent until its file is here, and then in place of the shared sounds it names. */
export function playGameCue(cue: SoundId, volume = 1): void {
  if (demoHushed() || !slotReady(cue)) return;
  playSound(cue, volume);
  holdMomentSounds(ownMomentReplaces(cue));
}

/** Quiet ambient and sustain loops on a named cue's own file (gameSounds `loopCue`); silent without one. */
export const CUE_LOOP_FADE_MS = 500;
export function ensureCueLoop(cue: string, volume = 0.3): void {
  if (slotReady(cue)) ensureLoop(cue as SoundId, volume, CUE_LOOP_FADE_MS);
}
export function stopCueLoop(cue: string, fadeMs = CUE_LOOP_FADE_MS): void {
  if ((SOUND_MANIFEST as Record<string, unknown>)[cue]) stopLoop(cue as SoundId, fadeMs);
}

/**
 * Glides a playing cue loop's playback rate (Racing's engine follows the car's speed); a loop that is not
 * playing is left alone. Presentation only, on the loop ensureCueLoop started.
 */
export function setCueLoopRate(cue: string, rate: number): void {
  const loop = loops.get(cue as SoundId);
  if (!loop || !ctx) return;
  try {
    loop.source.playbackRate.setTargetAtTime(Math.max(0.25, Math.min(4, rate)), ctx.currentTime, 0.06);
  } catch {
    /* stopped */
  }
}

/** The looping counterpart of playSlotOr: the slot's own loop once its file is loaded. */
export function ensureSlotLoop(cue: SoundId, fallback: SoundId, volume = 0.3): void {
  if (slotReady(cue)) {
    stopLoop(fallback, 120);
    ensureLoop(cue, volume);
  } else ensureLoop(fallback, volume);
}
export function stopSlotLoop(cue: SoundId, fallback: SoundId, fadeMs = 300): void {
  stopLoop(cue, fadeMs);
  stopLoop(fallback, fadeMs);
}

/* Puzzle replays (the results screen's time-lapse and the podium's) are silent (18 Oct 2026): the
   game's own Reveal board announces its moves as cues named for the game, so while a time-lapse is
   on screen those are not played. Shared, room and UI cues, voice lines and every direct sound
   still play; replay-sound-check proves it. */
let replayQuiet = 0;
export function quietForReplay(on: boolean): void {
  replayQuiet = Math.max(0, replayQuiet + (on ? 1 : -1));
}
/** Whether a puzzle replay (time-lapse) is on screen: haptics stay off under it (lib/haptics.ts). */
export function replayOnScreen(): boolean {
  return replayQuiet > 0;
}
/** Whether a named cue is silenced because a puzzle replay is on screen. */
export function replayQuieted(cue: string): boolean {
  return replayQuiet > 0 && !/^(shared|room|ui)\./.test(cue);
}

/* One sound a moment (the November game reviews, docs/sound-cues/review-nov-2026.md). Most puzzles played the generic
   `correct` / `lock` / `complete` and their own solve sound in the same frame, and a named move cue with its own file
   played over FeedbackStage's `move` tick. When a game's own cue plays from its file through the bridge, the shared
   sounds that moment plays (ownMomentReplaces) are left out for MOMENT_MS after it, and one that started up to
   MOMENT_MS before it is faded out at once (same task: before a sample of it is heard). A cue with no file (or one
   not yet decoded) holds nothing, so that moment keeps its generic sound. Presentation only. */
export const MOMENT_MS = 150;
/** The generic sounds a game's own solve (or finish) sound stands in for. */
export const SOLVE_SHARED = ["correct", "lock", "complete"] as const;
const MOMENT_SHARED = new Set<string>([
  ...SOLVE_SHARED,
  ...Object.values(NEW_GAME_SOUND_REPLACES).flat(),
  ...Object.values(WIRED_SOUND_REPLACES).flat(),
]);
const momentClock = () => (typeof performance === "undefined" ? Date.now() : performance.now());
const momentUntil = new Map<string, number>();
const momentStarts = new Map<string, { source: AudioBufferSourceNode; gain: GainNode; at: number }>();
function momentHeld(cue: string): boolean {
  const until = momentUntil.get(cue);
  return until !== undefined && momentClock() < until;
}
/** A puzzle's own solve or finish cue (`<gameId>.solve`, `<gameId>.finish`; never an arcade game's). */
export function isOwnSolveCue(cue: string): boolean {
  const m = /^([a-z0-9]+)\.(solve|finish)$/.exec(cue);
  if (!m || !GAME_IDS.has(m[1]!)) return false;
  return puzzleInfo(m[1] as PuzzleType).category !== "arcade";
}
/** The shared sounds a game's own cue stands in for when it plays from its file (none for most cues). */
export function ownMomentReplaces(cue: string): readonly string[] {
  return NEW_GAME_SOUND_REPLACES[cue] ?? WIRED_SOUND_REPLACES[cue] ?? (isOwnSolveCue(cue) ? SOLVE_SHARED : []);
}
function holdMomentSounds(ids: readonly string[]): void {
  const now = momentClock();
  for (const id of ids) {
    momentUntil.set(id, now + MOMENT_MS);
    const started = momentStarts.get(id);
    if (!started || now - started.at > MOMENT_MS) continue;
    momentStarts.delete(id);
    try {
      if (ctx) {
        started.gain.gain.cancelScheduledValues(ctx.currentTime);
        started.gain.gain.setValueAtTime(started.gain.gain.value, ctx.currentTime);
        started.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.008);
        started.source.stop(ctx.currentTime + 0.01);
      } else started.source.stop();
    } catch {
      /* already finished */
    }
    if (playingEffects.get(id as SoundId) === started.source) playingEffects.delete(id as SoundId);
  }
}
/** Checks only: forget the moment holds and the last wrong, as if the page had just loaded. */
export function resetMomentHolds(): void {
  momentUntil.clear();
  momentStarts.clear();
  lastWrongAt = -Infinity;
  lastRejectWrongAt = -Infinity;
}

/* A wrong-move shake sounds the quiet `wrong`, once (the November game reviews): Shikaku's, Tents', Trail's and the
   other shakes the shared rejection paint (puzzleReject) were silent, and Forage's or Brimful's played `wrong` and
   `shared.reject` together. puzzleReject now calls playRejectWrong, which plays `wrong` at REJECT_WRONG_VOLUME
   unless one already started inside WRONG_ONCE_MS; a game's own `wrong` inside that window after the shake's is left
   out (playSound), so a move never sounds twice. Two of a game's own `wrong`s are never touched. */
export const WRONG_ONCE_MS = 150;
export const REJECT_WRONG_VOLUME = 0.6;
let lastWrongAt = -Infinity;
let lastRejectWrongAt = -Infinity;
export function playRejectWrong(): void {
  if (demoHushed()) return;
  if (momentClock() - lastWrongAt < WRONG_ONCE_MS) return;
  if (playSound("wrong", REJECT_WRONG_VOLUME) > 0) lastRejectWrongAt = momentClock();
}

/**
 * /dev-design's Sounds (development only): plays one file from public/sounds as it is, on the effects channel,
 * whatever its slot or NEW_GAME_SOUNDS say. Unlocks audio first (call it from a tap).
 */
export async function previewSoundFile(url: string): Promise<void> {
  unlockAudio();
  const decoded = await fetchDecoded(url);
  if (!decoded || !ctx || !effectsGain) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = decoded.buffer;
    source.connect(effectsGain);
    source.start();
  } catch (error) {
    warnOnce("preview playback failed", error);
  }
}

let cueBridge = false;
/**
 * Listens for every named cue and plays the file in its manifest slot, if any.
 * Installed once from the root; cues without a file stay silent as before.
 */
export function installSoundCueBridge(): void {
  if (cueBridge || typeof window === "undefined") return;
  cueBridge = true;
  // The UI tap sounds (Lane D, src/lib/sound/uiSounds.ts) listen from the same place, so the root needs no new line.
  installUiSounds();
  window.addEventListener(SOUND_CUE_EVENT, (event) => {
    const detail = (event as CustomEvent<SoundCueDetail>).detail;
    const cue = detail?.cue;
    if (typeof cue !== "string" || replayQuieted(cue)) return;
    if (BOX_CUE.test(cue)) return playBoxCue(cue, detail);
    // The game's own file played: the shared sounds this moment also plays are left out (holdMomentSounds).
    const replaces = ownMomentReplaces(cue);
    if (playCueSlot(cue, 1, detail?.rate ?? 1) && replaces.length && slotReady(cue)) holdMomentSounds(replaces);
  });
}

export function playCue(cue: Cue, volume = 1): void {
  if (demoHushed()) return;
  playSound(cue, volume);
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent("duelz-cue", { detail: cue }));
}
export type VoiceId =
  | "prepareToDuel"
  | "winnerIs"
  | "finalRound"
  | "gg"
  | "roundTaken"
  | "roundLost"
  | "round1"
  | "round2"
  | "round3"
  | "round4"
  | "round5"
  | "round6"
  | "round7"
  // Rooms of up to 12 rounds (3 Nov 2026): rounds 8–11 announced; round 12 is always "Final round".
  | "round8"
  | "round9"
  | "round10"
  | "round11"
  // Sound batch 2's voice lines (18 Oct 2026).
  | "voice.timesUp"
  | "voice.perfect"
  | "voice.great"
  | "voice.brilliant"
  | "voice.superb"
  | "voice.amazing"
  | "voice.outstanding"
  | "voice.incredible"
  | "voice.sensational"
  | "voice.unbelievable"
  | "voice.phenomenal"
  | "voice.legendary"
  | "voice.flawless"
  | "voice.tie"
  | "voice.youWin"
  | "voice.rematch"
  // The room's moment lines (3 Nov 2026, docs/sound-cues/voice-lines-nov-2026.csv): roomVoices.ts.
  | "voice.newBest"
  | "voice.photoFinish"
  | "voice.newLeader"
  | "voice.cleanSweep"
  | "voice.draw"
  // The commentator's lines (Lane D, 29 Nov 2026): text and moments in src/lib/sound/commentaryLines.ts, silent until recorded.
  | CommentaryVoiceId;
const VOICE_IDS: VoiceId[] = [
  "prepareToDuel",
  "winnerIs",
  "finalRound",
  "gg",
  "roundTaken",
  "roundLost",
  "round1",
  "round2",
  "round3",
  "round4",
  "round5",
  "round6",
  "round7",
  "round8",
  "round9",
  "round10",
  "round11",
  "voice.timesUp",
  "voice.perfect",
  "voice.great",
  "voice.brilliant",
  "voice.superb",
  "voice.amazing",
  "voice.outstanding",
  "voice.incredible",
  "voice.sensational",
  "voice.unbelievable",
  "voice.phenomenal",
  "voice.legendary",
  "voice.flawless",
  "voice.tie",
  "voice.youWin",
  "voice.rematch",
  "voice.newBest",
  "voice.photoFinish",
  "voice.newLeader",
  "voice.cleanSweep",
  "voice.draw",
  ...COMMENTARY_VOICE_IDS,
];
let voiceTimer: number | undefined;
/** When the current (or pending) voice line ends, on Date.now()'s clock: queueVoice waits for it. */
let voiceBusyUntil = 0;
/** One voice line at a time: a new line (or a pending delayed one) replaces the current line. */
export function playVoice(id: VoiceId, delayMs = 0): void {
  if (typeof window === "undefined") return;
  if (voiceTimer !== undefined) {
    window.clearTimeout(voiceTimer);
    voiceTimer = undefined;
  }
  voiceBusyUntil = Math.max(voiceBusyUntil, Date.now() + delayMs + voiceDurationMs(id));
  const run = () => {
    voiceTimer = undefined;
    voiceBusyUntil = Date.now() + voiceDurationMs(id);
    for (const other of VOICE_IDS) {
      const src = playingEffects.get(other);
      if (src) {
        try {
          src.stop();
        } catch {
          /* finished */
        }
        playingEffects.delete(other);
      }
    }
    playSound(id);
  };
  if (delayMs > 0) voiceTimer = window.setTimeout(run, delayMs);
  else run();
}
/**
 * A moment's voice line that never talks over another (3 Nov 2026): it plays once the current or
 * pending voice line has finished (plus a short breath), at least `delayMs` from now. If another
 * line has started by then, it waits for that one too (at most a few tries, then it is dropped).
 */
export function queueVoice(id: VoiceId, delayMs = 0): void {
  if (typeof window === "undefined") return;
  let tries = 0;
  const attempt = (wait: number) => {
    window.setTimeout(() => {
      const busy = voiceBusyUntil - Date.now();
      if (busy > 0) {
        if (++tries < 4) attempt(busy + VOICE_GAP_MS);
        return;
      }
      voiceBusyUntil = Date.now() + voiceDurationMs(id);
      playSound(id);
    }, wait);
  };
  const busy = voiceBusyUntil - Date.now();
  attempt(Math.max(delayMs, busy > 0 ? busy + VOICE_GAP_MS : 0));
}
const VOICE_GAP_MS = 250;
/** Whether a voice line is playing or about to. */
export const voiceBusy = (): boolean => voiceBusyUntil > Date.now();
/** Length of a voice line in ms: decoded file when loaded, else the manifest figure. */
export function voiceDurationMs(id: VoiceId): number {
  const buffer = buffers.get(id);
  return buffer ? buffer.duration * 1000 : SOUND_MANIFEST[id].ms;
}
/** Length of an effect cue in ms (decoded file when loaded). */
export function cueDurationMs(id: SoundId): number {
  const buffer = buffers.get(id);
  return buffer ? buffer.duration * 1000 : SOUND_MANIFEST[id].ms;
}

/** A short synthesised tone (e.g. rising chain-link pitch); silent when audio is off. */
export function playTone(
  frequency: number,
  durationMs = 120,
  type: OscillatorType = "sine",
  volume = 0.25,
  endFrequency?: number,
  voice = false,
): void {
  if (demoHushed()) return;
  if (isMuted() || !ready() || !ctx || !effectsGain) return;
  try {
    const now = ctx.currentTime;
    const end = now + durationMs / 1000;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, end);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(voice && voiceGain ? voiceGain : effectsGain);
    osc.start(now);
    osc.stop(end + 0.02);
    noteEffectStart("tone");
  } catch (error) {
    warnOnce("tone playback failed", error);
  }
}

/**
 * The effects channel's own audio clock, for sounds that have to land on a moment to come rather than now (Charge & Bank's beat,
 * src/lib/fx/chargebankBeat.ts): null while nothing may sound. `lag` is what the speaker adds (seconds), so a sound sent that
 * much early is heard on time.
 */
export function effectsClock(): { ctx: AudioContext; out: AudioNode; lag: number } | null {
  if (demoHushed()) return null;
  if (isMuted() || !ready() || !ctx || !effectsGain) return null;
  const lag = ctx.outputLatency || ctx.baseLatency || 0;
  return { ctx, out: effectsGain, lag: Number.isFinite(lag) ? Math.max(0, Math.min(0.25, lag)) : 0 };
}

export const playTick = (volume = 1) => playCue("tick", volume);
export const playCorrect = () => playCue("correct");
export const playWrong = () => playCue("wrong");
export const playLock = () => playCue("lock");
/** Incoming chat message: a short blip on the effects channel. */
export const playBlip = () => playCue("lock");
export const playPlayerJoined = () => playCue("player_joined");
export const playRoundStart = () => playCue("round_start");
export const playRoundWon = () => playCue("round_won");
export const playFanfare = () => playCue("podium_fanfare");

/* ------------------------------------------------------------- beat loop */

/** Bass roots per bar of the 4-bar loop (Hz): A, F, C, G. */
const BEAT_BASS = [55, 43.65, 65.41, 49];

/**
 * One eighth-note step of Beat's synthesised 120 BPM loop: a closed hat on
 * every eighth, a plucked bass on beats 1 and 3 (and the "and" of 4), over a
 * four-bar A–F–C–G progression. `step` counts eighths from the first beat.
 */
export function playBeatStep(step: number): void {
  if (isMuted()) return;
  if (demoHushed()) return;
  if (!ready() || !ctx || !effectsGain) return;
  try {
    const t = ctx.currentTime;
    const inBar = ((step % 8) + 8) % 8;
    const bar = Math.floor(step / 8) % 4;
    // Hat: a short burst of high-passed noise, accented on the off-beat.
    const length = Math.floor(ctx.sampleRate * 0.04);
    const noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const hat = ctx.createBufferSource();
    hat.buffer = noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const hatGain = ctx.createGain();
    hatGain.gain.value = inBar % 2 === 1 ? 0.22 : 0.12;
    hat.connect(hp).connect(hatGain).connect(effectsGain);
    hat.start(t);
    if (inBar === 0 || inBar === 4 || inBar === 7) {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = (BEAT_BASS[bar] ?? 55) * (inBar === 7 ? 2 : 1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g).connect(effectsGain);
      osc.start(t);
      osc.stop(t + 0.4);
    }
  } catch (error) {
    warnOnce("beat loop failed", error);
  }
}

/* ---------------------------------------------------------- Tempo's track */

/*
 * Tempo's recorded bed (`music_beat`, sound batch 4) is locked to the chart's own clock, not the
 * round's: the chart's first beat is tick 120 and it runs at exactly 120 BPM.
 *
 * Phone notes (27 Oct 2026, presentation only): the file opens with an 8 s quiet intro (about 14 dB
 * under the groove, RMS measured with ffmpeg) and the stage only fetched it on its first frame, so on
 * a phone the music seemed to "kick in" 5–10 s into the run. Now:
 *  - the file is fetched and decoded while the intro shows (`prepareBeatTrack`, from RoundIntro,
 *    RoundTitle and DuelStart), so it is usually ready on the stage's first frame;
 *  - only the full groove plays, looped: file seconds [8, 56) after its first audible sample (24 bars,
 *    each loop point a downbeat). The chart's first beat (tick 120) lands on the groove's first
 *    downbeat, and from tick 0 the track plays the groove's last bar as the lead-in, so the music is
 *    there from the very first frame and covers beatRev 9+'s 75 s song without the synth taking over;
 *  - it is louder: level 0.9 rising to 1.0 over the last 15 s (was the arcade round ramp, 0.5 → 0.9).
 * It is still tick-locked: the file position is `grooveStart + ((tick − 120) / 60 mod 48)` s, jumped
 * back into place whenever it drifts more than 40 ms from that (a stalled frame, the tab hidden and
 * shown). It fades out over 300 ms when the run ends or the player locks in. A file too short for the
 * groove (the check's stand-ins) plays as before: from its start at tick 120, not looped. Until the
 * file has decoded, or if it fails, Tempo plays the synthesised beat (playBeatStep), from tick 0.
 * The chart, judging, input log and score never read any of this.
 */
const BEAT_TRACK: SoundId = "music_beat";
/** The file's first downbeat after its first audible sample (s), measured at the wire-in. */
const BEAT_TRACK_DOWNBEAT_S = 0;
/** The full groove (s after the first audible sample): from the end of the quiet intro to the fade. */
export const BEAT_TRACK_GROOVE_FROM_S = 8;
export const BEAT_TRACK_GROOVE_TO_S = 56;
const BEAT_TRACK_DRIFT_S = 0.04;
/** Tempo's track level: this floor, rising with the arcade round ramp to 1 (was the ramp itself, 0.5 → 0.9). */
export const BEAT_TRACK_LEVEL_FLOOR = 0.9;
/**
 * Louder again (Joe's phone notes, 28 Oct 2026): the track's own gain on top of the level, about +4 dB, with its
 * manifest volume 0.8 → 1 (+2 dB). The file peaks at -7.6 dBFS, so the full-volume peak stays under -1.5 dBFS.
 */
export const BEAT_TRACK_BOOST = 1.6;
const BEAT_TRACK_FADE_MS = 300;
let beatTrack: { source: AudioBufferSourceNode; gain: GainNode; at: number; offset: number; loop: { from: number; period: number } | null } | null = null;
let beatLevel = 0;
let pendingBeatTrack: SoundId | null = null;

/** True once Tempo's own track is decoded and can play: the synthesised beat then stays quiet. */
export function beatTrackReady(): boolean {
  return !!SOUND_MANIFEST[BEAT_TRACK]?.url && musicBuffers.has(BEAT_TRACK) && ready() && !demoHushed();
}

/** The groove loop in a decoded file (s), or null when the file is too short to hold it. */
function beatTrackLoop(buffer: AudioBuffer): { from: number; to: number } | null {
  const start = (loopPoints.get(BEAT_TRACK)?.start ?? 0) + BEAT_TRACK_DOWNBEAT_S;
  const from = start + BEAT_TRACK_GROOVE_FROM_S;
  const to = start + BEAT_TRACK_GROOVE_TO_S;
  return buffer.duration >= to ? { from, to } : null;
}

/** True while Tempo's track can play the whole run (the groove loops), so the synth never takes over. */
export function beatTrackLoops(): boolean {
  const buffer = musicBuffers.get(BEAT_TRACK);
  return !!buffer && beatTrackReady() && !!beatTrackLoop(buffer);
}

/** Starts fetching and decoding Tempo's track (its intro, title or Prepare to Duel): a no-op once loaded. A beatRev 16 round names its own. */
export function prepareBeatTrack(id: SoundId = BEAT_TRACK): void {
  if (!SOUND_MANIFEST[id]?.url) return;
  if (!ctx) {
    pendingBeatTrack = id;
    return;
  }
  pendingBeatTrack = null;
  if (!musicBuffers.has(id) && !musicLoads.has(id)) void loadMusicBuffer(id);
}

/** Tempo's level for the time left: BEAT_TRACK_LEVEL_FLOOR, rising with the arcade ramp to 1. */
export function beatTrackLevel(remainingMs: number): number {
  return Math.min(1, roundMusicRamp(true, remainingMs) + (BEAT_TRACK_LEVEL_FLOOR - roundMusicRamp(true, Infinity)));
}

function beatTrackGain(): number {
  return isMusicMuted() ? 0 : beatLevel * musicVolume() * entryVolume(BEAT_TRACK) * BEAT_TRACK_BOOST;
}

function applyBeatTrackLevel(): void {
  if (!ctx || !beatTrack) return;
  try {
    beatTrack.gain.gain.setValueAtTime(beatTrackGain(), ctx.currentTime);
  } catch {
    /* closed */
  }
}

/**
 * Called every frame by Tempo's stage: `beatSeconds` is the sim's time since the chart's first beat
 * ((tick - 120) / 60; negative before it), or null once the run is over or locked in (the track
 * fades out). `remainingMs` sets the level.
 */
export function syncBeatTrack(beatSeconds: number | null, remainingMs: number): void {
  if (!SOUND_MANIFEST[BEAT_TRACK]?.url) return;
  // Intro demos and muted games never fetch or run the track.
  if (isMusicMuted() || demoHushed()) {
    stopBeatTrack();
    return;
  }
  if (ctx && !musicBuffers.has(BEAT_TRACK) && !musicLoads.has(BEAT_TRACK)) void loadMusicBuffer(BEAT_TRACK);
  if (beatSeconds === null || !beatTrackReady() || !ctx || !masterGain) {
    stopBeatTrack(false, beatSeconds === null ? BEAT_TRACK_FADE_MS : 0);
    return;
  }
  const buffer = musicBuffers.get(BEAT_TRACK)!;
  const groove = beatTrackLoop(buffer);
  // A file without the groove plays from its start at the first beat (sound batch 4's behaviour).
  if (!groove && beatSeconds < 0) {
    stopBeatTrack();
    return;
  }
  const level = beatTrackLevel(remainingMs);
  if (Math.abs(level - beatLevel) >= 0.002) {
    beatLevel = level;
    applyBeatTrackLevel();
  }
  const period = groove ? groove.to - groove.from : 0;
  const want = groove
    ? groove.from + (((beatSeconds % period) + period) % period)
    : (loopPoints.get(BEAT_TRACK)?.start ?? 0) + BEAT_TRACK_DOWNBEAT_S + beatSeconds;
  if (beatTrack) {
    const elapsed = beatTrack.offset + (ctx.currentTime - beatTrack.at);
    const loop = beatTrack.loop;
    const at = loop ? loop.from + ((((elapsed - loop.from) % loop.period) + loop.period) % loop.period) : elapsed;
    const gap = Math.abs(at - want);
    if (Math.min(gap, loop ? loop.period - gap : gap) <= BEAT_TRACK_DRIFT_S) return;
    stopBeatTrack();
  }
  if (want >= buffer.duration) return;
  beatLevel = level;
  // A screen bed still up from the intro gives way, as it does for a round track.
  if (currentTrack) {
    dropCurrentTrack(150);
  }
  desiredTrack = null;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (groove) {
      source.loop = true;
      source.loopStart = groove.from;
      source.loopEnd = groove.to;
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(beatTrackGain(), ctx.currentTime);
    source.connect(gain).connect(masterGain);
    source.start(ctx.currentTime, want);
    beatTrack = { source, gain, at: ctx.currentTime, offset: want, loop: groove ? { from: groove.from, period } : null };
  } catch (error) {
    warnOnce("beat track failed", error);
  }
}

/**
 * Stops Tempo's track, over `fadeMs` (the run's end) or at once (a re-sync); `release` also drops its
 * decoded file (the stage went away).
 */
export function stopBeatTrack(release = false, fadeMs = 0): void {
  const track = beatTrack;
  beatTrack = null;
  if (track) {
    if (fadeMs > 0 && ctx) fadeOut(track, fadeMs);
    else
      try {
        track.source.stop();
        track.source.disconnect();
      } catch {
        /* already stopped */
      }
  }
  if (release) releaseMusicBuffer(BEAT_TRACK);
}

/* ------------------------------------------- Tempo's own tracks (beatRev 16) */

/*
 * beatRev 16 plays a whole track from the run's first tick (scripts/tempo-tracks/render.ts: the file's first sample is
 * tick 0 and a tick is a whole number of samples), so its place in the file is the sim's tick, put right whenever the two
 * are more than 40 ms apart, as Tempo's bed is above. The file holds two layers, the band on the left channel and the
 * lead on the right: both play in the middle, the lead at the level the stage asks for. The chart, judging, input log and
 * score never read any of this.
 */
let songTrack: { id: SoundId; source: AudioBufferSourceNode; gain: GainNode; lead: GainNode; at: number; offset: number } | null = null;

/** True once a track is decoded and can play: the synthesised beat then stays quiet. */
export function songTrackReady(id: SoundId): boolean {
  return !!SOUND_MANIFEST[id]?.url && musicBuffers.has(id) && ready() && !demoHushed();
}

/** Called every frame by Tempo's stage: the run's seconds (null once it is over), the time left and the lead's level. */
export function syncSongTrack(id: SoundId, seconds: number | null, remainingMs: number, lead: number): void {
  if (!SOUND_MANIFEST[id]?.url) return;
  // Intro demos and muted games never fetch or run the track.
  if (isMusicMuted() || demoHushed()) {
    stopSongTrack();
    return;
  }
  prepareBeatTrack(id);
  if (seconds === null || !songTrackReady(id) || !ctx || !masterGain) {
    stopSongTrack(null, seconds === null ? BEAT_TRACK_FADE_MS : 0);
    return;
  }
  const buffer = musicBuffers.get(id)!;
  const want = (loopPoints.get(id)?.start ?? 0) + seconds;
  const level = isMusicMuted() ? 0 : beatTrackLevel(remainingMs) * musicVolume() * entryVolume(id);
  if (songTrack && (songTrack.id !== id || Math.abs(songTrack.offset + (ctx.currentTime - songTrack.at) - want) > BEAT_TRACK_DRIFT_S)) stopSongTrack();
  try {
    if (!songTrack) {
      if (want >= buffer.duration) return;
      // A screen bed still up from the intro gives way, as it does for a round track.
      if (currentTrack) dropCurrentTrack(150);
      desiredTrack = null;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      const leadGain = ctx.createGain();
      const layers = ctx.createChannelSplitter(2);
      source.connect(layers);
      layers.connect(gain, 0);
      layers.connect(leadGain, 1);
      leadGain.connect(gain);
      gain.connect(masterGain);
      source.start(ctx.currentTime, want);
      songTrack = { id, source, gain, lead: leadGain, at: ctx.currentTime, offset: want };
    }
    songTrack.gain.gain.setValueAtTime(level, ctx.currentTime);
    songTrack.lead.gain.setValueAtTime(lead, ctx.currentTime);
  } catch (error) {
    warnOnce("song track failed", error);
  }
}

/** Stops Tempo's track, over `fadeMs` or at once; `release` also drops that track's decoded file (the stage went away). */
export function stopSongTrack(release: SoundId | null = null, fadeMs = 0): void {
  const track = songTrack;
  songTrack = null;
  if (track) {
    if (fadeMs > 0 && ctx) fadeOut(track, fadeMs);
    else
      try {
        track.source.stop();
        track.source.disconnect();
      } catch {
        /* already stopped */
      }
  }
  if (release) releaseMusicBuffer(release);
}

/* ------------------------------------------------------------------- music */

function fadeOut(track: { source: AudioBufferSourceNode; gain: GainNode }, ms: number): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  try {
    track.gain.gain.cancelScheduledValues(t);
    track.gain.gain.setValueAtTime(track.gain.gain.value, t);
    track.gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
    track.source.stop(t + ms / 1000 + 0.02);
  } catch {
    /* already stopped */
  }
}

interface MusicOptions {
  /** Starting playback rate. */
  rate?: number;
  /** Ramp the rate to this value over rampMs. */
  rampToRate?: number;
  rampMs?: number;
  fadeMs?: number;
}

/**
 * Starts a looping music bed, cross-fading out whatever was playing. Only ever
 * one track at a time. Re-calling with the track already playing does nothing.
 */
export function startMusic(name: Track, options: MusicOptions = {}): void {
  if (name === "tension_loop") return;
  // A room with its TV's sound on: the music is the TV's (tvShow.ts).
  if (roomSoundsOnTv()) return;
  if (currentTrack?.name === name) return;
  // Remembered so an interruption (call, app switch) can restart it on resume.
  desiredTrack = { name, options };
  if (isMusicMuted() || !ready() || !ctx || !musicGain) return;
  const buffer = musicBuffers.get(name);
  if (!buffer) {
    // Loaded the first time a screen needs it; starts once decoded if still wanted.
    // A file that failed to load is not retried here (the screen stays silent).
    void loadMusicBuffer(name).then(() => {
      // Still wanted (nothing started or stopped since): it starts, crossfading out whatever bed is on (the home bed
      // while the lobby's bed was loading).
      if (musicBuffers.has(name) && desiredTrack?.name === name && currentTrack?.name !== name)
        startMusic(name, desiredTrack.options);
    });
    return;
  }
  // The home bed is app-wide: never released with a room's beds.
  if (name !== HOME_BED) bedBuffers.add(name);
  const fade = options.fadeMs ?? FADE_MS;
  if (currentTrack) dropCurrentTrack(fade);
  try {
    const source = loopingSource(name, buffer);
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(entryVolume(name), t + fade / 1000);
    if (options.rate) source.playbackRate.setValueAtTime(options.rate, t);
    if (options.rampToRate && options.rampMs) {
      source.playbackRate.linearRampToValueAtTime(options.rampToRate, t + options.rampMs / 1000);
    }
    source.connect(gain).connect(musicGain);
    // The home bed carries on from where it was left (a game took over, the app came back); every other bed starts at its top.
    const offset = name === HOME_BED ? homeBedResumeAt(source, buffer) : source.loopStart;
    source.start(0, offset);
    currentTrack = { name, source, gain, at: t, offset };
    desiredTrack = null;
  } catch (error) {
    warnOnce("music playback failed", error);
  }
}

export function stopMusic(fadeMs: number = FADE_MS): void {
  desiredTrack = null;
  if (!currentTrack) return;
  dropCurrentTrack(fadeMs);
}

/* -------------------------------------------------------------- home bed */

/**
 * The app-wide home bed (1 Nov 2026, Joe: it restarted on every page change). One player for the Play,
 * Practice, Tournaments and Profile tabs and the settings sheet: each screen holds it (`holdHomeBed`, through
 * `useHomeBed`), and moving from one holder to the next never stops or restarts it. It stops only when nothing has
 * held it for HOME_BED_GRACE_MS or when another bed takes over (the lobby's `lobby_loop`, a round intro, a game's
 * music, the room's own screens), and it carries on from where it was when it comes back.
 * Mute, the music slider, pausing while hidden and the idle sleep apply exactly as to any other bed.
 */
export const HOME_BED: Track = "music_home";
/** A page change unmounts one holder and mounts the next within a frame or two; this covers it with room to spare. */
export const HOME_BED_GRACE_MS = 400;
let homeBedHolders = 0;
let homeBedRelease: ReturnType<typeof setTimeout> | null = null;
/** Seconds into the home bed's file where it was left (null: from its loop start). */
let homeBedOffset: number | null = null;

/** Fades the current bed out and forgets it; the home bed's place in its loop is remembered. */
function dropCurrentTrack(fadeMs: number): void {
  const track = currentTrack;
  if (!track) return;
  if (track.name === HOME_BED && ctx && track.at !== undefined && track.offset !== undefined) {
    const start = track.source.loopStart;
    const end = track.source.loopEnd > start ? track.source.loopEnd : (track.source.buffer?.duration ?? 0);
    const played = track.offset + (ctx.currentTime - track.at);
    const period = end - start;
    homeBedOffset = period > 0 && played >= end ? start + ((played - start) % period) : played;
  }
  fadeOut(track, fadeMs);
  currentTrack = null;
}

function homeBedResumeAt(source: AudioBufferSourceNode, buffer: AudioBuffer): number {
  const at = homeBedOffset;
  if (at === null || !(at >= 0) || at >= buffer.duration) return source.loopStart;
  return at;
}

/**
 * A screen wants the home bed: starts it unless it is already playing. Returns the release. `screen` is the screen's own
 * slot (`screenMusic(...)`): while it has no file, or the home bed's file, the screen holds the home bed; given a file of
 * its own, the screen plays that instead (and stops it on release), as before the home bed.
 */
export function holdHomeBed(screen: Track | null = null): () => void {
  const homeUrl = SOUND_MANIFEST[HOME_BED]?.url ?? null;
  const ownUrl = screen ? (SOUND_MANIFEST[screen]?.url ?? null) : null;
  if (screen && ownUrl && ownUrl !== homeUrl) {
    startMusic(screen);
    return () => stopMusicIf(screen, 300);
  }
  homeBedHolders++;
  if (homeBedRelease) clearTimeout(homeBedRelease);
  homeBedRelease = null;
  if (screenMusic("music_home")) startMusic(HOME_BED);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    homeBedHolders = Math.max(0, homeBedHolders - 1);
    if (homeBedHolders > 0) return;
    if (homeBedRelease) clearTimeout(homeBedRelease);
    homeBedRelease = setTimeout(() => {
      homeBedRelease = null;
      if (homeBedHolders === 0) stopMusicIf(HOME_BED, 300);
    }, HOME_BED_GRACE_MS);
  };
}

/** Diagnostics for home-music-check. */
export function homeBedState(): { holders: number; playing: boolean; offset: number | null } {
  return { holders: homeBedHolders, playing: currentTrack?.name === HOME_BED, offset: homeBedOffset };
}

/** Stops whatever bed is on unless it is (or is about to be) `name`. */
export function stopMusicExcept(name: Track, fadeMs: number = FADE_MS): void {
  if (currentTrack?.name === name || desiredTrack?.name === name) return;
  stopMusic(fadeMs);
}

/** A screen's bed if its slot has a file, else null (the screen stays as it is today). */
export function screenMusic(name: Track): Track | null {
  return SOUND_MANIFEST[name]?.url ? name : null;
}

/** Stops the bed only if it is (or is about to be) `name`; other beds are untouched. */
export function stopMusicIf(name: Track, fadeMs: number = FADE_MS): void {
  if (currentTrack?.name === name || desiredTrack?.name === name) stopMusic(fadeMs);
}

/** Loads a bed now and holds it with the room/practice beds until releaseRoomMusic. */
export function holdMusicBed(name: Track): void {
  if (!ctx) return;
  bedBuffers.add(name);
  void loadMusicBuffer(name);
}

export function isMusicPlaying(name: Track): boolean {
  return currentTrack?.name === name;
}

/* ------------------------------------------------------- music buffers */

/** Decoded music, loaded on demand (never in the first-tap preload). */
const musicBuffers = new Map<SoundId, AudioBuffer>();
const musicLoads = new Map<SoundId, Promise<void>>();
const musicTokens = new Map<SoundId, AbortController>();
/** Lobby/standings/podium beds held for the room. */
const bedBuffers = new Set<SoundId>();
/** Detected audible start/end (seconds) for MP3 loops; WAV loops play whole. */
const loopPoints = new Map<SoundId, { start: number; end: number }>();
/** -60 dB: anything quieter at the edges is encoder padding/silence. */
const LOOP_THRESHOLD = 0.001;

function detectLoopPoints(buffer: AudioBuffer): { start: number; end: number } {
  let first = buffer.length;
  let last = -1;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < first; i++)
      if (Math.abs(data[i] ?? 0) > LOOP_THRESHOLD) {
        first = i;
        break;
      }
    for (let i = data.length - 1; i > last; i--)
      if (Math.abs(data[i] ?? 0) > LOOP_THRESHOLD) {
        last = i;
        break;
      }
  }
  if (last <= first) return { start: 0, end: buffer.duration };
  return { start: first / buffer.sampleRate, end: (last + 1) / buffer.sampleRate };
}

/** What this browser's decoder did with the MP3 gapless tag, logged once each with ?dev=1 (mp3Gapless.ts). */
const gaplessSeen = new Set<GaplessOutcome>();

/**
 * Decode a file; an MP3 with a LAME/Lavc tag comes back as exactly its sound whether or not the browser reads the tag
 * (audio audit fix 1, src/lib/mp3Gapless.ts). The tag is read before decoding, which detaches the bytes. `exact`:
 * the buffer is the file's exact sound.
 */
async function decodeExact(context: AudioContext, url: string, bytes: ArrayBuffer): Promise<{ buffer: AudioBuffer; exact: boolean }> {
  const info = /\.mp3$/i.test(url) ? readMp3Gapless(bytes) : null;
  const decoded = await context.decodeAudioData(bytes);
  const { buffer, outcome } = gaplessBuffer(context, decoded, info);
  if (info && !gaplessSeen.has(outcome)) {
    gaplessSeen.add(outcome);
    if (devDisplayAllowed()) console.info(`[sound] MP3 gapless tag: ${outcome} (${url})`);
  }
  return { buffer, exact: outcome !== "unknown" };
}

/**
 * Loop points. One of our own files (public/sounds) decoded to its exact sound loops whole: its join was cut to loop
 * there, and the -60 dB edge trim would eat a quiet first few ms (music_bastion, music_cross, music_ricochet lost
 * 7–8 ms a pass). Anything else (the hosted library, a decode we couldn't place) keeps the edge trim, which also
 * removes MP3 padding a decoder left in.
 */
function setLoopPoints(id: SoundId, url: string, buffer: AudioBuffer, exact: boolean): void {
  if (exact && url.startsWith("/sounds/")) loopPoints.delete(id);
  else loopPoints.set(id, detectLoopPoints(buffer));
}

function loadMusicBuffer(id: SoundId): Promise<void> {
  if (isMusicMuted()) return Promise.resolve();
  if (musicBuffers.has(id) || failedFiles.has(id)) return Promise.resolve();
  const existing = musicLoads.get(id);
  if (existing) return existing;
  const url = SOUND_MANIFEST[id]?.url;
  const context = ctx;
  if (!url || !context) return Promise.resolve();
  const token = new AbortController();
  musicTokens.set(id, token);
  const load = (async () => {
    try {
      // Behind whatever a round is waiting for (loadLane.ts), and at a low priority on the line after that.
      // A screen that asks for both in one go may ask for its music first: looked at once every ask is in.
      await null;
      const wait = roundLoadsDone();
      if (wait) {
        await wait;
        if (musicTokens.get(id) !== token) return;
      }
      if (token.signal.aborted || isMusicMuted()) return;
      const response = await fetch(url, { priority: "low", signal: token.signal });
      if (!response.ok) throw new Error(`${response.status}`);
      const { buffer: decoded, exact } = await decodeExact(context, url, await response.arrayBuffer());
      // Released while decoding (round moved on): drop it.
      if (musicTokens.get(id) !== token) return;
      if (/\.mp3$/i.test(url)) setLoopPoints(id, url, decoded, exact);
      musicBuffers.set(id, decoded);
    } catch (error) {
      if (token.signal.aborted) return;
      // Remembered so a missing bed is not fetched again and again; a new round retries once.
      failedFiles.add(id);
      warnOnce(`could not load ${url}`, error);
    } finally {
      if (musicTokens.get(id) === token) musicLoads.delete(id);
    }
  })();
  musicLoads.set(id, load);
  return load;
}

function releaseMusicBuffer(id: SoundId): void {
  // Released beds may be fetched again later (a file that failed gets one more try).
  failedFiles.delete(id);
  musicBuffers.delete(id);
  musicLoads.delete(id);
  musicTokens.get(id)?.abort();
  musicTokens.delete(id);
  loopPoints.delete(id);
}

function loopingSource(id: SoundId, buffer: AudioBuffer): AudioBufferSourceNode {
  if (!ctx) throw new Error("no audio context");
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const points = loopPoints.get(id);
  if (points) {
    source.loopStart = points.start;
    source.loopEnd = points.end;
  }
  return source;
}

/** Leaving the room: stop and release the lobby/standings/podium beds. */
export function releaseRoomMusic(): void {
  // The home bed is app-wide: a page that held it (Practice) leaving keeps it playing (its holders decide). The lobby's
  // bed crossfades out over FADE_MS as the tab page's home bed comes back in; any other bed stops at once, as before.
  if (currentTrack?.name !== HOME_BED && desiredTrack?.name !== HOME_BED) stopMusic(currentTrack?.name === "lobby_loop" ? FADE_MS : 0);
  for (const id of bedBuffers) releaseMusicBuffer(id);
  bedBuffers.clear();
}

/* ------------------------------------------------------------- round music */

/* In-round beds have independent ramp × music-slider gain.
   Track selection is remembered even when muted; at most two are held and released on stop. */
let roundTrack: { id: SoundId; source: AudioBufferSourceNode; gain: GainNode } | null = null;
let roundLevel = 0.2;
/** A game whose own beat is the music (Charge & Bank, bankRev 4) turns the bed down while it is played; 1 otherwise. */
let roundBed = 1;
let roundArcade = false;
/** Round tracks decoded or decoding, oldest first; never more than two. */
const roundBuffers: SoundId[] = [];
let pendingRoundMusic: SoundId | null = null;

/** The share of the round's bed that plays under a game keeping its own beat (0 none, 1 all of it). Set it back to 1 as the run ends. */
export function setRoundBed(share: number): void {
  const next = Math.max(0, Math.min(1, share));
  if (next === roundBed) return;
  roundBed = next;
  applyRoundLevel(0.5);
}

function applyRoundLevel(rampSeconds: number): void {
  if (!ctx || !roundTrack) return;
  const target = isMusicMuted() ? 0 : Math.min(1, roundLevel * musicVolume() * ROUND_MUSIC_LIFT) * entryVolume(roundTrack.id) * roundBed;
  const g = roundTrack.gain.gain;
  const t = ctx.currentTime;
  try {
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    if (rampSeconds > 0) g.linearRampToValueAtTime(target, t + rampSeconds);
    else g.setValueAtTime(target, t);
  } catch {
    /* closed */
  }
}

function releaseRoundBuffer(id: SoundId): void {
  const i = roundBuffers.indexOf(id);
  if (i >= 0) roundBuffers.splice(i, 1);
  releaseMusicBuffer(id);
}

/** Rooms prepare in starting/title; practice prepares in intro. The loader honours mute. */
export function prepareRoundMusic(wanted: SoundId | null | undefined): void {
  const id = roundBedFor(wanted ?? null);
  pendingRoundMusic = id;
  if (!id || SOUND_MANIFEST[id]?.channel !== "music" || !ctx) return;
  pendingRoundMusic = null;
  if (!roundBuffers.includes(id)) {
    // Keep only the playing track (if any) alongside the new one.
    for (const other of [...roundBuffers]) if (other !== roundTrack?.id) releaseRoundBuffer(other);
    while (roundBuffers.length >= 2) {
      const oldest = roundBuffers[0];
      if (oldest) releaseRoundBuffer(oldest);
    }
    roundBuffers.push(id);
  }
  if (!musicBuffers.has(id) && !musicLoads.has(id)) {
    const log = logFor(id);
    log.loadStart = stamp();
    void loadMusicBuffer(id).then(() => {
      if (musicBuffers.has(id)) logFor(id).loadEnd = stamp();
    });
  } else void loadMusicBuffer(id);
}

/* Dev audio log (accepted key only): one line per round track. */
interface RoundLog {
  id: SoundId;
  loadStart: number | null;
  loadEnd: number | null;
  start: number | null;
  stop: number | null;
  reason: string | null;
}
const roundLogs = new Map<SoundId, RoundLog>();
function logFor(id: SoundId): RoundLog {
  let log = roundLogs.get(id);
  if (!log)
    roundLogs.set(
      id,
      (log = { id, loadStart: null, loadEnd: null, start: null, stop: null, reason: null }),
    );
  return log;
}
function stamp(): number {
  return Math.round(performance.now());
}
function flushRoundLog(id: SoundId, reason: string): void {
  const log = roundLogs.get(id);
  roundLogs.delete(id);
  if (!log || !devDisplayAllowed()) return;
  log.stop = stamp();
  log.reason = reason;
  const f = (n: number | null) => (n === null ? "-" : `${n}ms`);
  console.info(
    `[audio] round ${log.id} load ${f(log.loadStart)}→${f(log.loadEnd)} start ${f(log.start)} stop ${f(log.stop)} reason=${reason}`,
  );
}

/*
 * Round music has ONE owner: the room's / practice's round-phase state, fed in
 * through syncRoundMusic (via useRoundMusic) and leaveRoundMusic. No screen
 * component (intro, countdown, timer bar, game frame, arena) starts or stops it.
 * Per round key the track starts at most once and stops at most once, so
 * mounting, unmounting or re-rendering can never start, stop or restart it.
 */
export interface RoundMusicPlan {
  /** Round identity; a new key ends whatever the previous round left playing. */
  key: string;
  track: SoundId | null;
  /** True from the start of the 3-2-1 until the round ends. */
  on: boolean;
  /** Round clock reading (ms remaining) once the round runs; null before. */
  remainingMs: number | null;
  /** Logged stop reason used when `on` turns false. */
  reason: string;
}

const LATE_START_MIN_MS = 10_000;
let plan: RoundMusicPlan = { key: "", track: null, on: false, remainingMs: null, reason: "" };
/** The track was started (or skipped) for this key: never started again. */
let roundBegan = false;
/** This key's music has stopped or been skipped: nothing more happens. */
let roundDone = false;
/** Wanted but not decoded/ready yet; started on arrival with >10 s left. */
let wantedRound: SoundId | null = null;
const awaitingLoad = new Set<SoundId>();

/** The final round (a room's or the Daily's): its bed replaces the game's own (src/lib/sound/finalRound.ts). */
let finalRoundBed = false;
export function setFinalRoundBed(on: boolean): void {
  finalRoundBed = on;
}
function roundBedFor(track: SoundId | null): SoundId | null {
  return finalRoundTrack(track, finalRoundBed, !!SOUND_MANIFEST.music_final_round?.url);
}

export function syncRoundMusic(request: RoundMusicPlan): void {
  const next = { ...request, track: roundBedFor(request.track) };
  if (next.key !== plan.key) {
    haltRoundMusic("next-round");
    roundBegan = false;
    roundDone = false;
    if (next.track) failedFiles.delete(next.track);
  }
  if (next.track && next.track !== plan.track) {
    roundArcade = !/^music_(word|number|speed|attention|pattern|logic)_/.test(next.track);
  }
  plan = next;
  applyRoundPlan();
}

/** The room or practice screen itself went away (left room, left practice). */
export function leaveRoundMusic(reason: string): void {
  haltRoundMusic(reason);
  plan = { key: "", track: null, on: false, remainingMs: null, reason: "" };
  roundBegan = false;
  roundDone = false;
}

function applyRoundPlan(): void {
  const { track, on, remainingMs, reason } = plan;
  if (remainingMs !== null) setRoundMusicLevel(roundMusicRamp(roundArcade, remainingMs));
  if (roundDone || !track) return;
  if (!on) {
    if (roundTrack || wantedRound) {
      roundDone = true;
      haltRoundMusic(reason);
    }
    return;
  }
  if (roundTrack || roundBegan || isMusicMuted()) return;
  // Not playing yet with 10 s or less left: skip it for this round.
  if (remainingMs !== null && remainingMs <= LATE_START_MIN_MS) {
    roundDone = true;
    if (wantedRound) flushRoundLog(wantedRound, "skipped-late");
    wantedRound = null;
    return;
  }
  startRoundTrack(track);
}

/** How long a round track that arrives mid-round takes to come in. */
export const ROUND_LATE_FADE_S = 1.2;

function startRoundTrack(id: SoundId): void {
  if (SOUND_MANIFEST[id]?.channel !== "music") return;
  if (roomSoundsOnTv()) return;
  if (!ctx || !masterGain) {
    // No audio yet (before the first tap): remember it for when audio unlocks.
    pendingRoundMusic = id;
    return;
  }
  if (!roundBuffers.includes(id)) prepareRoundMusic(id);
  const buffer = musicBuffers.get(id);
  if (!buffer || !ready()) {
    wantedRound = id;
    if (!buffer) {
      if (!musicLoads.has(id)) void loadMusicBuffer(id);
      const load = musicLoads.get(id);
      if (load && !awaitingLoad.has(id)) {
        awaitingLoad.add(id);
        void load.then(() => {
          awaitingLoad.delete(id);
          // The moment it is ready: same rules (still wanted, >10 s left). A failed load waits.
          if (musicBuffers.has(id) && wantedRound === id && plan.track === id) applyRoundPlan();
        });
      }
    }
    return;
  }
  // Its file arrived after the round began: it comes in over ROUND_LATE_FADE_S, never all at once mid-play.
  const late = wantedRound === id;
  wantedRound = null;
  roundBegan = true;
  const level = roundMusicRamp(roundArcade, plan.remainingMs ?? Infinity);
  roundLevel = level;
  // Only the intro bed is faded; the round track has its own node and gain.
  if (currentTrack) {
    dropCurrentTrack(150);
  }
  desiredTrack = null;
  try {
    const source = loopingSource(id, buffer);
    const gain = ctx.createGain();
    const target = isMusicMuted() ? 0 : Math.min(1, roundLevel * musicVolume() * ROUND_MUSIC_LIFT) * entryVolume(id) * roundBed;
    gain.gain.setValueAtTime(late ? 0 : target, ctx.currentTime);
    if (late) gain.gain.linearRampToValueAtTime(target, ctx.currentTime + ROUND_LATE_FADE_S);
    source.connect(gain).connect(masterGain);
    source.start(0, source.loopStart);
    roundTrack = { id, source, gain };
    logFor(id).start = stamp();
  } catch (error) {
    warnOnce("round music failed", error);
  }
}

/** Normalized level before the device music slider. */
function setRoundMusicLevel(level: number): void {
  const next = Math.max(0, Math.min(1, level));
  if (Math.abs(next - roundLevel) < 0.002) return;
  roundLevel = next;
  applyRoundLevel(0.12);
}

/** Stops round music dead (no fade) and releases its decoded buffer. Internal only. */
function haltRoundMusic(reason: string): void {
  if (wantedRound) {
    flushRoundLog(wantedRound, `${reason}-before-ready`);
    wantedRound = null;
  }
  const track = roundTrack;
  roundTrack = null;
  if (!track) return;
  try {
    track.source.stop();
    track.source.disconnect();
  } catch {
    /* already stopped */
  }
  track.source.buffer = null;
  flushRoundLog(track.id, reason);
  releaseRoundBuffer(track.id);
}

/* ------------------------------------------------------------ the room TV */

/**
 * The TV as the show (5 Dec 2026, src/lib/tv/tvShow.ts): while this phone's room has a TV attached with its sound on, the
 * room's own sounds (music, voice lines, the crowd, room moments' stings, the tier stings) play from the TV, and this
 * phone keeps only its own game's sounds. When the TV takes over, whatever room sound is playing here fades out.
 */
function tvTakes(id: string): boolean {
  return roomSoundsOnTv() && isRoomLevelSound(id, (SOUND_MANIFEST[id as SoundId] as { channel?: string } | undefined)?.channel);
}
onRoomSoundsOnTv((on) => {
  if (!on) return;
  stopMusic();
  haltRoundMusic("tv");
  for (const id of [...loops.keys()]) if (tvTakes(id)) stopLoop(id as SoundId, 300);
  for (const [id, source] of [...playingEffects]) {
    if (!tvTakes(id)) continue;
    try {
      source.stop();
    } catch {
      /* finished */
    }
    playingEffects.delete(id);
  }
});
