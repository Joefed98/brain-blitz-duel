/**
 * Room settings (31 Oct 2026; room setup only, no game's rules, scoring or stamps changed): the host picks
 * which categories a room deals from (the six puzzle categories and the five arcade groups, arcadeGroups.ts)
 * and how many rounds it plays (3–12), in the lobby only. The server validates and stores them
 * (roomSettings.server.ts) and deals from them (selection.ts `dealRoomRounds`).
 *
 * Stored in the room's existing `duels.selected_categories` jsonb, so no migration: the picks, in
 * ROOM_PICKS order, then one `rounds:N` token. The token marks the new format; a room without it (every
 * room made before this) is a *legacy* room and keeps dealing exactly as before (selection.ts
 * `pickRoundOrder`: 6 rounds, 7 with all seven categories) until its host saves new settings.
 *
 * Legacy picks read as settings for the sheet: each old category stays itself and "arcade" becomes the five
 * arcade groups (all of Arcade).
 *
 * The Strategy split (1 Nov 2026): six games left Action for the new Strategy group. Settings saved since carry a
 * `groups:2` token after `rounds:N`; a settings room without it was saved when Action held all nine, so its
 * Action pick reads as Action and Strategy, and it keeps dealing the games it had. The old "memory" option (`add_memory`) was deleted with the Memory
 * category on 14 Oct 2026 (its games removed, not moved), so it maps to nothing; "Add maths" was Number and
 * "Add arcade" was Arcade (the 23 Sep migration turned those toggles into category lists).
 *
 * The Joulz final round (25 Dec 2026, Joe): Joulz is a switch, never a pick. A room saved since carries `joulz:final`
 * (on, the default: with any arcade group ticked the last round is a Joulz game, and no earlier one is) or `joulz:off`
 * (no Joulz games). A room without the token was saved before it and deals exactly as it did: its Action and Strategy
 * picks still hold the Joulz games (arcadeGroups.ts `roomGroupTypes`). Ranked matches and tournaments never set it.
 *
 * Hit Me, Past Lives, Return to Sender and Flail (2 Jan 2027, Joe) are dealt as any live game. Every room saved since carries
 * `games:2`; one without it, an older room's plain category list included, was saved before and deals without them
 * (`beforeJan2`, dealEra.ts `roomPreJan2Games`) until its host saves new settings.
 */
import { ROOM_SETTINGS_PLUS_ONLY } from "@/config/betaConfig";
import { encodeParty, partyRoomsOn, readParty, type PartySettings } from "@/lib/live/lastRound";
import { isLevel, LEVEL_LABEL, NORMAL, type Level } from "@/lib/levels/levels";

import { typesAlsoIn } from "./alsoIn";
import { CLASSIC, checkFormat, encodeFormat, formatOffered, isClassic, readFormat, validateFormat, type RoomFormat } from "./roomFormats/format";
import { arcadeGroupInfo, arcadeGroupTypes, isJoulzGame, roomGroupOf, roomGroupTypes, type ArcadeGroup, type RoomGroup } from "./arcadeGroups";
import { normaliseCategories } from "./categories";
import { puzzleDef, shownTimeLimitMs } from "./catalogue";
import { beforeEra } from "./dealEra";
import { dealtTypesInCategory, isDealt } from "./dealtNow";
import { roomRoundCount } from "./selection";
import type { PuzzleCategory, PuzzleType } from "./types";

export type PuzzlePick = Exclude<PuzzleCategory, "arcade">;
export type RoomPick = PuzzlePick | RoomGroup;

export const PUZZLE_PICKS: readonly PuzzlePick[] = [
  "word",
  "number",
  "speed",
  "attention",
  "pattern",
  "logic",
];
export const ARCADE_PICKS: readonly RoomGroup[] = ["retro", "sports", "cards", "action", "strategy"];
/** The sheet's chip order (and the stored order). */
export const ROOM_PICKS: readonly RoomPick[] = [...PUZZLE_PICKS, ...ARCADE_PICKS];

export const MIN_ROUNDS = 3;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;
/** The quick buttons above the slider. */
export const QUICK_ROUNDS = [3, 6, 9, 12] as const;

export interface RoomSettings {
  picks: RoomPick[];
  rounds: number;
  /**
   * Rated play only (never stored): deal only games of this pool, so a game listed also in a pick of the other pool
   * (Pull!, a Speed puzzle also in Sports) never joins an "All arcade" match. Rooms leave it out and deal as before.
   */
  pool?: "puzzles" | "arcade";
  /** Ranked matches only (never stored): deals only the games Ranked deals (catalogue.ts isRanked), each as likely as the next (roomDeal.ts). */
  ranked?: boolean;
  /**
   * The room's level (phase 2 step 4, docs/design/difficulty/README.md): every player's rounds are dealt at it; a game
   * that doesn't offer it plays Normal. Left out (and never stored) at Normal, so every room saved before levels reads
   * as it did. Stored as a `level:<level>` token after the others.
   */
  level?: Level;
  /**
   * The room's format (stage 9; roomFormats/format.ts): Classic or Knockout and the extras. Left out (and never
   * stored) for Classic with no extras, so every room today reads and encodes exactly as before. Stored as
   * `format:` / `extra:` tokens after the level.
   */
  format?: RoomFormat;
  /**
   * The Joulz final round (see the header): true ends a room with any arcade pick on a Joulz game, false deals none.
   * Left out only for a room saved before it, a ranked match or a tournament, which deal as before.
   */
  joulz?: boolean;
  /**
   * A party room (24 Dec 2026; live/lastRound.ts), and whether its last round may be watched. Left out (and never stored) for
   * every other room. Stored as `party:` tokens after the format.
   */
  party?: PartySettings;
  /**
   * The host chose Classic from the three pictures (2 Jan 2027; src/lib/party/kind.ts), so the lobby says so. Nothing else about the
   * room changes. Left out (and never stored) for a room made without them. Stored as `kind:classic` after the party tokens.
   */
  classic?: true;
  /**
   * A stored room from before the four games of 2 Jan 2027 (see the header): only `readRoomSettings` sets it, and everything read
   * from it is worked out without them (`inRoomsEra`). Settings made any other way leave it out.
   */
  beforeJan2?: true;
}

/** Runs `fn` on the games this room deals from: without the four of 2 Jan 2027 for a room saved before them. */
export function inRoomsEra<T>(settings: Pick<RoomSettings, "beforeJan2">, fn: () => T): T {
  return settings.beforeJan2 ? beforeEra("roomPreJan2Games", fn) : fn();
}

export type PresetId = "mixed" | "puzzles" | "arcade";
export const ROOM_PRESETS: readonly { id: PresetId; label: string; picks: readonly RoomPick[] }[] =
  [
    {
      id: "mixed",
      label: "Mixed",
      picks: ["word", "speed", "attention", "pattern", "logic", ...ARCADE_PICKS],
    },
    { id: "puzzles", label: "Puzzles only", picks: PUZZLE_PICKS },
    { id: "arcade", label: "Arcade only", picks: ARCADE_PICKS },
  ];
export const DEFAULT_SETTINGS: RoomSettings = {
  picks: [...ROOM_PRESETS[0]!.picks],
  rounds: DEFAULT_ROUNDS,
  joulz: true,
};

const PICK_LABEL: Record<RoomPick, string> = {
  word: "Word",
  number: "Number",
  speed: "Speed",
  attention: "Attention",
  pattern: "Pattern",
  logic: "Logic",
  retro: "Retro",
  sports: "Sports",
  cards: "Cards & Board",
  action: "Action",
  strategy: "Strategy",
};
export const pickLabel = (pick: RoomPick) => PICK_LABEL[pick];
export const isArcadePick = (pick: RoomPick): pick is RoomGroup =>
  (ARCADE_PICKS as readonly string[]).includes(pick);
export const isRoomPick = (value: unknown): value is RoomPick =>
  typeof value === "string" && (ROOM_PICKS as readonly string[]).includes(value);

/**
 * Duelz Plus switch: false, settings are free for every host. True would keep them for Plus hosts only
 * (`hasDuelzPlus`, false for everyone until Plus exists): the sheet shows read-only and the server refuses.
 */
export function roomSettingsUnlocked(plus = hasDuelzPlus()): boolean {
  return !ROOM_SETTINGS_PLUS_ONLY || plus;
}
/** No one has Duelz Plus yet. */
export function hasDuelzPlus(): boolean {
  return false;
}

/** A game's main pick: its puzzle category, or its arcade group (null for a game in neither). */
export function mainPickOf(type: PuzzleType): RoomPick | null {
  const category = puzzleDef(type).category;
  return category === "arcade" ? roomGroupOf(type) : category;
}

/**
 * A pick's room-eligible games (not retired, not practice only), in registry / group order, then the games listed also in it
 * (alsoIn.ts, 3 Nov 2026) whose main pick is not among `picks` (a room with both counts such a game once, under
 * its main category). `picks` defaults to this pick alone.
 */
export function pickTypes(pick: RoomPick, picksIn?: readonly RoomPick[]): PuzzleType[] {
  // Callers may pass pickTypes straight to map / flatMap (an index arrives here): anything but a list is "this pick alone".
  const picks: readonly RoomPick[] = Array.isArray(picksIn) ? picksIn : [pick];
  const main = isArcadePick(pick) ? roomGroupTypes(pick).filter(isDealt) : dealtTypesInCategory(pick);
  const also = typesAlsoIn(pick).filter((t) => {
    const home = mainPickOf(t);
    return isDealt(t) && home !== null && !picks.includes(home) && !main.includes(t);
  });
  return [...main, ...also];
}

/**
 * A pick's games under a room's Joulz switch: without one (a room saved before it), every game the pick holds; on or
 * off, never a Joulz game (on, the final round alone plays one).
 */
export function roomPickTypes(pick: RoomPick, picks: readonly RoomPick[], joulz: boolean | undefined): PuzzleType[] {
  const types = pickTypes(pick, picks);
  return joulz === undefined ? types : types.filter((t) => !isJoulzGame(t));
}

/** The games a Joulz final round is drawn from. */
export const joulzFinalTypes = (): PuzzleType[] => arcadeGroupTypes("joulz").filter(isDealt);

/** Whether a room with these picks ends on a Joulz game: the switch on and any arcade group ticked. */
export function endsOnJoulz(picks: readonly RoomPick[], joulz: boolean | undefined): boolean {
  return joulz === true && picks.some(isArcadePick) && joulzFinalTypes().length > 0;
}

/** How many different games the picks can deal without a repeat (a Joulz final round adds its one). */
export function eligibleCount(picks: readonly RoomPick[], joulz?: boolean): number {
  return new Set(picks.flatMap((p) => roomPickTypes(p, picks, joulz))).size + (endsOnJoulz(picks, joulz) ? 1 : 0);
}

/** The highest round count these picks allow (3–12, never above their games). */
export function roundCap(picks: readonly RoomPick[], joulz?: boolean): number {
  return Math.min(MAX_ROUNDS, eligibleCount(picks, joulz));
}

/** Picks in the stored order, unknowns and duplicates dropped. */
export function orderPicks(values: readonly unknown[]): RoomPick[] {
  return ROOM_PICKS.filter((pick) => values.includes(pick));
}

const ROUNDS_TOKEN = /^rounds:(\d{1,2})$/;
/** Marks settings saved after the Strategy split (1 Nov 2026); see the header. */
export const GROUPS_TOKEN = "groups:2";
/** The Joulz switch (25 Dec 2026); neither token: a room saved before it. */
export const JOULZ_FINAL_TOKEN = "joulz:final";
export const JOULZ_OFF_TOKEN = "joulz:off";
/** Saved since Hit Me, Past Lives, Return to Sender and Flail were dealt (2 Jan 2027); see the header. */
export const GAMES_TOKEN = "games:2";

/** A room's stored Joulz switch: undefined for a room saved before it. */
export function storedJoulz(values: readonly unknown[]): boolean | undefined {
  return values.includes(JOULZ_FINAL_TOKEN) ? true : values.includes(JOULZ_OFF_TOKEN) ? false : undefined;
}

/**
 * The stored form: picks, `rounds:N`, then `groups:2`, then `games:2` (but for a room from before it), then the Joulz switch's token when it is set, then `level:<level>` when the level isn't Normal, then the
 * format's tokens when it isn't Classic with no extras (roomFormats/format.ts), then a party room's.
 */
export function encodeRoomSettings(settings: RoomSettings): string[] {
  const level = settings.level && settings.level !== NORMAL ? [`${LEVEL_TOKEN}${settings.level}`] : [];
  const joulz = settings.joulz === undefined ? [] : [settings.joulz ? JOULZ_FINAL_TOKEN : JOULZ_OFF_TOKEN];
  const games = settings.beforeJan2 ? [] : [GAMES_TOKEN];
  return [...orderPicks(settings.picks), `rounds:${settings.rounds}`, GROUPS_TOKEN, ...games, ...joulz, ...level, ...encodeFormat(settings.format), ...encodeParty(settings.party), ...(settings.classic && !settings.party ? [CLASSIC_KIND_TOKEN] : [])];
}

/** Settings with their format: the same object for Classic with no extras (no field), else `format` set. */
export function withRoomFormat(settings: RoomSettings, format: RoomFormat | undefined): RoomSettings {
  if (!format || isClassic(format)) {
    if (!("format" in settings)) return settings;
    const { format: _f, ...rest } = settings;
    return rest;
  }
  return { ...settings, format };
}

/** Settings with their party choice: the same object for a room that isn't a party room (no field), else `party` set. */
export function withParty(settings: RoomSettings, party: PartySettings | null | undefined): RoomSettings {
  if (party) return { ...settings, party };
  if (!("party" in settings)) return settings;
  const { party: _p, ...rest } = settings;
  return rest;
}

/** The room's format (Classic with no extras unless the settings carry another). */
export function roomFormatOf(settings: RoomSettings): RoomFormat {
  return settings.format ?? CLASSIC;
}

const LEVEL_TOKEN = "level:";
/** The host chose Classic from the three pictures (`classic`, above). */
const CLASSIC_KIND_TOKEN = "kind:classic";

/** Settings with the kind chosen for the room: both left out for a room made without the three pictures. */
export function withKind(settings: RoomSettings, kind: { party?: PartySettings | null | undefined; classic?: boolean | undefined }): RoomSettings {
  const { classic: _c, ...rest } = settings;
  const plain = withParty(rest, kind.party);
  return kind.classic && !kind.party ? { ...plain, classic: true } : plain;
}

/** A room's stored level (no token, or one that isn't a level: Normal). */
export function storedRoomLevel(values: readonly unknown[]): Level {
  const token = values.find((v): v is string => typeof v === "string" && v.startsWith(LEVEL_TOKEN));
  const level = token?.slice(LEVEL_TOKEN.length);
  return isLevel(level) ? level : NORMAL;
}

/** Settings with their level: the same object at Normal (no field), else `level` set. */
export function withRoomLevel(settings: RoomSettings, level: Level): RoomSettings {
  if (level === NORMAL) {
    if (!("level" in settings)) return settings;
    const { level: _l, ...rest } = settings;
    return rest;
  }
  return { ...settings, level };
}

/** The room's level (Normal unless the settings carry another). */
export function roomLevelOf(settings: RoomSettings): Level {
  return settings.level ?? NORMAL;
}

/**
 * A settings room's stored picks. One saved before the Strategy split (no `groups:2`) chose Action when it held
 * Strategy's games too, so its Action reads as both groups: the same games as when it was saved.
 */
export function storedPicks(values: readonly unknown[]): RoomPick[] {
  const picks = orderPicks(values);
  if (values.includes(GROUPS_TOKEN) || !picks.includes("action")) return picks;
  return orderPicks([...picks, "strategy"]);
}

/** True for a room saved with settings (it carries the `rounds:N` token). */
export function isSettingsRoom(stored: unknown): boolean {
  return Array.isArray(stored) && stored.some((v) => typeof v === "string" && ROUNDS_TOKEN.test(v));
}

/** The old category list as picks: Arcade is all five groups; deleted names ("memory") drop out. */
export function picksFromCategories(categories: readonly PuzzleCategory[]): RoomPick[] {
  const out = categories.flatMap((c): RoomPick[] => (c === "arcade" ? [...ARCADE_PICKS] : [c]));
  return orderPicks(out);
}

/** The categories a settings room plays (Arcade for any group), for places that list categories (challenges). */
export function categoriesOfPicks(picks: readonly RoomPick[]): PuzzleCategory[] {
  const out: PuzzleCategory[] = picks.filter((p): p is PuzzlePick => !isArcadePick(p));
  if (picks.some(isArcadePick)) out.push("arcade");
  return normaliseCategories(out);
}

export interface StoredSettings {
  settings: RoomSettings;
  /** A room from before settings: it deals with the old rule (pickRoundOrder) until the host saves. */
  legacy: boolean;
  /** For a legacy room, its categories as stored (normalised). */
  categories: PuzzleCategory[];
}

/** Reads a room's `selected_categories` as settings (a room from before 2 Jan 2027 as it read then). */
export function readRoomSettings(stored: unknown): StoredSettings {
  const values = Array.isArray(stored) ? stored : [];
  if (values.includes(GAMES_TOKEN)) return readStored(values);
  const read = beforeEra("roomPreJan2Games", () => readStored(values));
  return { ...read, settings: { ...read.settings, beforeJan2: true } };
}

function readStored(values: readonly unknown[]): StoredSettings {
  if (isSettingsRoom(values)) {
    const token = values.find((v): v is string => typeof v === "string" && ROUNDS_TOKEN.test(v))!;
    const rounds = Number(ROUNDS_TOKEN.exec(token)![1]);
    const picks = storedPicks(values).filter((p) => pickTypes(p).length > 0);
    const joulz = storedJoulz(values);
    const settings = { picks: picks.length ? picks : [...DEFAULT_SETTINGS.picks], rounds, ...(joulz === undefined ? {} : { joulz }) };
    return {
      settings: withKind(
        withRoomFormat(
          withRoomLevel({ ...settings, rounds: clampRounds(settings.rounds, settings.picks, joulz, readParty(values)) }, storedRoomLevel(values)),
          readFormat(values),
        ),
        { party: readParty(values), classic: values.includes(CLASSIC_KIND_TOKEN) },
      ),
      legacy: false,
      categories: categoriesOfPicks(settings.picks),
    };
  }
  const categories = normaliseCategories(values);
  const picks = picksFromCategories(categories).filter((p) => pickTypes(p).length > 0);
  const safe = picks.length ? picks : [...DEFAULT_SETTINGS.picks];
  return {
    settings: { picks: safe, rounds: clampRounds(roomRoundCount(categories), safe) },
    legacy: true,
    categories,
  };
}

/**
 * The highest round count a room of this kind allows: a Party room's rounds aren't from the picks at all, and only half of a Mixed
 * room's are (docs/rooms-tv-jan2.md). Every other room: roundCap.
 */
export function kindRoundCap(picks: readonly RoomPick[], joulz: boolean | undefined, party: PartySettings | null | undefined): number {
  if (!party) return roundCap(picks, joulz);
  return party.mixed ? Math.min(MAX_ROUNDS, eligibleCount(picks, false) * 2) : MAX_ROUNDS;
}

/** A round count held to 3…cap (a stored count above a later, smaller cap deals the cap). */
export function clampRounds(rounds: number, picks: readonly RoomPick[], joulz?: boolean, party?: PartySettings | null): number {
  const cap = kindRoundCap(picks, joulz, party);
  return Math.max(Math.min(MIN_ROUNDS, cap), Math.min(cap, Math.round(rounds)));
}

/**
 * Server-side validation of a host's input; a message for anything it refuses. `joulzNow` is the room's stored Joulz
 * switch, kept when the phone doesn't send one (an older build); a room without either takes it on.
 */
export function validateRoomSettings(
  input: unknown,
  joulzNow?: boolean,
): { ok: true; settings: RoomSettings } | { ok: false; message: string } {
  const value = input as { picks?: unknown; rounds?: unknown; level?: unknown; format?: unknown; joulz?: unknown; party?: unknown; classic?: unknown } | null;
  if (!value || !Array.isArray(value.picks) || value.picks.length === 0)
    return { ok: false, message: "Pick at least one category." };
  if (
    value.picks.length > ROOM_PICKS.length ||
    !value.picks.every(isRoomPick) ||
    new Set(value.picks).size !== value.picks.length
  )
    return { ok: false, message: "Some of those categories don’t exist." };
  const picks = orderPicks(value.picks);
  if (picks.some((p) => pickTypes(p).length === 0))
    return { ok: false, message: "A category you picked has no games yet." };
  const rounds = value.rounds;
  if (
    typeof rounds !== "number" ||
    !Number.isInteger(rounds) ||
    rounds < MIN_ROUNDS ||
    rounds > MAX_ROUNDS
  )
    return { ok: false, message: `Choose ${MIN_ROUNDS} to ${MAX_ROUNDS} rounds.` };
  if (value.joulz !== undefined && typeof value.joulz !== "boolean")
    return { ok: false, message: "Turn the Joulz final round on or off." };
  const joulz = value.joulz ?? joulzNow ?? true;
  const party = value.party as { showLastRound?: unknown; mixed?: unknown } | null | undefined;
  const cap = kindRoundCap(picks, joulz, party ? { showLastRound: true, ...(party.mixed === true ? { mixed: true as const } : {}) } : null);
  if (rounds > cap) return { ok: false, message: `Only ${cap} games in your picks.` };
  // The level (optional: a phone that doesn't send it keeps Normal).
  if (value.level !== undefined && !isLevel(value.level))
    return { ok: false, message: "Choose Easy, Normal, Hard or Expert." };
  // The format (optional: a phone that doesn't send it keeps Classic). Refused while formats are off (the flows
  // arrive in stage 9's PRs 2–5), so no room stores one before they exist.
  const format = validateFormat(value.format);
  if (!format.ok) return format;
  if (!isClassic(format.format)) {
    if (!formatOffered(format.format)) return { ok: false, message: "Room formats aren’t available yet." };
    // A format room deals no Joulz game yet (roomFormats/deal.ts).
    const fits = checkFormat(format.format, rounds, eligibleCount(picks, false));
    if (!fits.ok) return fits;
  }
  // A party room (optional: a phone that doesn't send it makes an ordinary room). Its last round is shown unless the host says not.
  if (party && !partyRoomsOn()) return { ok: false, message: "Party rooms aren’t available yet." };
  return {
    ok: true,
    settings: withKind(
      withRoomFormat(withRoomLevel({ picks, rounds, joulz }, isLevel(value.level) ? value.level : NORMAL), format.format),
      {
        party: party ? { showLastRound: party.showLastRound !== false, ...(party.mixed === true ? { mixed: true as const } : {}) } : undefined,
        classic: value.classic === true,
      },
    ),
  };
}

/** The preset these picks match exactly, if any. */
export function presetOf(picks: readonly RoomPick[]): PresetId | null {
  const set = new Set(picks);
  return (
    ROOM_PRESETS.find((p) => p.picks.length === set.size && p.picks.every((x) => set.has(x)))?.id ??
    null
  );
}

/**
 * Seconds a round takes beyond its own clock: the intro (most rooms are ready in ~15 s of its 30), the
 * last finish and the answer reveal (~20 s), the round results and standings (13 s) and the next round's title (5 s): the pace
 * between rounds, 30 Dec 2026 (momentTimings.ts; 43 before it).
 */
export const ROUND_OVERHEAD_S = 53;
/** Prepare to Duel at the start and the winner reveal and podium at the end. */
export const ROOM_OVERHEAD_S = 40;
/** Most players finish before the clock: a round is about this share of its limit. */
export const PLAYED_SHARE = 0.8;

function averageLimitS(types: readonly PuzzleType[]): number {
  if (!types.length) return 0;
  return (
    // The clock each game is actually dealt (DEALT_CLOCK_MS; 15 Nov 2026, Joe).
    types.reduce((sum, t) => sum + shownTimeLimitMs(t), 0) / types.length / 1000
  );
}

/** The room's estimated length in whole minutes (at least 1), from the chosen games' round lengths. */
export function estimateRoomMinutes(settings: RoomSettings): number {
  return inRoomsEra(settings, () => estimate(settings));
}

function estimate(settings: RoomSettings): number {
  const picks = settings.picks.filter((p) => pickTypes(p).length > 0);
  if (!picks.length || settings.rounds <= 0) return 0;
  // Fair shares: every pick plays rounds ÷ picks of the rounds, on average.
  const perRound = picks.reduce((sum, p) => sum + averageLimitS(roomPickTypes(p, picks, settings.joulz)), 0) / picks.length;
  // A Joulz final round takes its own games' length.
  const final = endsOnJoulz(picks, settings.joulz) ? averageLimitS(joulzFinalTypes()) - perRound : 0;
  const seconds = settings.rounds * (perRound * PLAYED_SHARE + ROUND_OVERHEAD_S) + final * PLAYED_SHARE + ROOM_OVERHEAD_S;
  return Math.max(1, Math.round(seconds / 60));
}

/** "Logic, Pattern, Retro, Sports" (or the preset's name when it's one). */
export function picksLine(picks: readonly RoomPick[]): string {
  const preset = presetOf(picks);
  if (preset) return ROOM_PRESETS.find((p) => p.id === preset)!.label;
  return orderPicks(picks).map(pickLabel).join(", ");
}

/** The lobby's summary facts, shown as chips: "9 rounds", "Logic, Pattern, Retro, Sports", "about 15 min". */
export function settingsFacts(settings: RoomSettings): [string, string, string] {
  const n = settings.rounds;
  return [`${n} ${n === 1 ? "round" : "rounds"}`, picksLine(settings.picks), `about ${estimateRoomMinutes(settings)} min`];
}

/** The room's level as the lobby says it: null at Normal (nothing extra shown), else "Hard". */
export function levelFact(settings: RoomSettings): string | null {
  return settings.level && settings.level !== NORMAL ? LEVEL_LABEL[settings.level] : null;
}

/** The same facts in one line with commas: "6 rounds, Mixed, about 11 min" (the chips' accessible name reads the same). */
export function settingsSummary(settings: RoomSettings): string {
  return settingsFacts(settings).join(", ");
}

/** The colour token behind a pick's chip (the theme's `--category-*` and `--group-*`). */
export function pickColourVar(pick: RoomPick): string {
  return isArcadePick(pick) ? `--group-${pick}` : `--category-${pick}`;
}
/** A group's hex (arcadeGroups.ts), for places that need the literal. */
export function pickGroupHex(pick: ArcadeGroup): string {
  return arcadeGroupInfo(pick).colour;
}
