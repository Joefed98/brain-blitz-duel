/**
 * What one player leaves on a phone (26 Dec 2026; docs/accounts/README.md "Signing out"). Signing out
 * takes it all out of reach before a guest is shown: the player's own records (rooms, bests, Daily days) are put away
 * under their id and come back when they sign in here again; what names them or waits to be sent is dropped. The phone's
 * own settings (sound, look, controls) and the age refusal (ageGate.ts) stay: they belong to the phone, not the player.
 *
 * Settings' "Clear this phone" drops every player's records, the put-away ones too.
 */

/** Put away, and brought back for the same player. */
const RECORDS = [
  "duelz-room-history:v1",
  "duelz-last-room:v1",
  "duelz-challenges:v1",
  "duelz.dailyRecord.v1",
  "duelz-practice-days:v1",
  "duelz-practice-ended:v1",
  "duelz-practice-goals:v1",
  "duelz-practice-recent:v1",
  "duelz-practice-view:v1",
  "duelz_player_look",
  "duelz_muted_players",
  "duelz-rated-pick:v1",
  "duelz-play-format:v1",
  "duelz-tier-moment:v1",
  "duelz-trophy-seen:v1",
  "duelz-shop-seen:v1",
  "duelz-challenge-moments:v1",
  "duelz-left-guests:v1",
  "duelz-hill-shown:v1",
  "duelz-games-met:v1",
];
const RECORD_PREFIXES = ["duelz-practice-best:", "duelz-arcade-room-best:", "duelz_downhill_best_"];

/** Dropped: names, balances, waiting events and invitations, and the places in a room or a sign-up. */
const DROPPED = [
  "duelz-account:v1",
  "duelz_display_name",
  "duelz-pass:v1",
  "duelz-coins:v1",
  "duelz-shop-tester:v1",
  "duelz-tournaments-open:v1",
  "duelz-analytics-queue:v1",
  "duelz-friend-invite:v1",
  "duelz-challenge-friend:v1",
  "duelz-share-arrival:v1",
  "duelz-signup-draft:v1",
  "duelz-tournament-room:v1",
];
const DROPPED_PREFIXES = ["duelz-rated-room:v1:", "duelz-rated-room-format:v1:", "duelz.roomDraft.v1:", "duelz.roomStage.v1:", "duelz.timeline.v1:", "duelz-run-lease:v1:"];

const PUT_AWAY = "duelz-put-away:v1:";
/** Players whose records one phone keeps put away; the oldest goes first. */
const KEEP_PLAYERS = 3;

const isRecord = (key: string) => RECORDS.includes(key) || RECORD_PREFIXES.some((p) => key.startsWith(p));
const isDropped = (key: string) => DROPPED.includes(key) || DROPPED_PREFIXES.some((p) => key.startsWith(p));

function stores(): Storage[] {
  const out: Storage[] = [];
  for (const which of ["localStorage", "sessionStorage"] as const) {
    try {
      if (typeof window !== "undefined" && window[which]) out.push(window[which]);
    } catch {
      /* storage blocked */
    }
  }
  return out;
}

function keysOf(store: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key) keys.push(key);
  }
  return keys;
}

const forgetters = new Set<() => void>();
/** A module that keeps a player's record in memory gives how to forget it (read again from the phone next time). */
export function onPlayerChange(forget: () => void): void {
  forgetters.add(forget);
}
const changed = () => forgetters.forEach((forget) => forget());

/** Puts one player's kept records on the phone under their id; past KEEP_PLAYERS the oldest goes, never a kept guest's. */
function keepUnder(local: Storage, userId: string, kept: Record<string, string>): void {
  try {
    local.setItem(PUT_AWAY + userId, JSON.stringify({ at: Date.now(), kept }));
    const guest = keptGuestId(local);
    const old = keysOf(local)
      .filter((k) => k.startsWith(PUT_AWAY) && k !== PUT_AWAY + guest)
      .map((k) => ({ k, at: atOf(local.getItem(k)) }))
      .sort((a, b) => b.at - a.at);
    for (const { k } of old.slice(KEEP_PLAYERS)) local.removeItem(k);
  } catch {
    /* no room: the records go, never the sign-out */
  }
}

/** The guest this phone keeps for after a sign-out (keptGuest.ts's key, read by name). */
function keptGuestId(local: Storage): string | null {
  try {
    const id = (JSON.parse(local.getItem("duelz-kept-guest:v1") ?? "null") as { id?: unknown } | null)?.id;
    return typeof id === "string" ? id : null;
  } catch {
    return null;
  }
}

/**
 * A guest's records out of the way of the account that has just signed in over them (keptGuest.ts): kept under the guest's id
 * and brought back when the phone is that guest again. With no room to keep them they stay where they are.
 */
export function setAsidePlayer(userId: string): void {
  const [local] = stores();
  if (!local) return;
  const kept: Record<string, string> = {};
  for (const key of keysOf(local)) {
    const value = isRecord(key) && key !== "duelz-left-guests:v1" ? local.getItem(key) : null;
    if (value !== null) kept[key] = value;
  }
  if (Object.keys(kept).length === 0) return;
  keepUnder(local, userId, kept);
  if (local.getItem(PUT_AWAY + userId) === null) return;
  for (const store of stores()) for (const key of Object.keys(kept)) store.removeItem(key);
  changed();
}

/** Takes everything of the signed-in player's out of reach; their records are kept under their id when it is known. */
export function putAwayPlayer(userId: string | null): void {
  const kept: Record<string, string> = {};
  for (const store of stores()) {
    for (const key of keysOf(store)) {
      if (!isRecord(key) && !isDropped(key)) continue;
      const value = store.getItem(key);
      if (isRecord(key) && value !== null && !(key in kept)) kept[key] = value;
      store.removeItem(key);
    }
  }
  const [local] = stores();
  if (local && userId && Object.keys(kept).length > 0) keepUnder(local, userId, kept);
  changed();
}

function atOf(raw: string | null): number {
  try {
    return Number((JSON.parse(raw ?? "") as { at?: unknown }).at) || 0;
  } catch {
    return 0;
  }
}

/** A player signing in where their records were put away: theirs come back, in place of what a guest left meanwhile. */
export function bringBackPlayer(userId: string): void {
  const [local] = stores();
  const raw = local?.getItem(PUT_AWAY + userId);
  if (!local || !raw) return;
  try {
    const { kept } = JSON.parse(raw) as { kept?: Record<string, unknown> };
    for (const key of keysOf(local)) if (isRecord(key)) local.removeItem(key);
    for (const [key, value] of Object.entries(kept ?? {})) if (isRecord(key) && typeof value === "string") local.setItem(key, value);
  } catch {
    /* unreadable or no room: they start afresh */
  }
  local.removeItem(PUT_AWAY + userId);
  changed();
}

/** Every player's records gone from this phone, the put-away ones too (Settings, "Clear this phone"). */
export function dropEveryPlayer(): void {
  putAwayPlayer(null);
  for (const store of stores()) for (const key of keysOf(store)) if (key.startsWith(PUT_AWAY)) store.removeItem(key);
}
