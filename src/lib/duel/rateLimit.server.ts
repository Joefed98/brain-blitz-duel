/**
 * Per-user rate limits for the room and chat server functions
 * (docs/security-audit-oct-2026.md). Counters live in
 * public.rate_limit_hits through public.take_rate_limit (migration
 * 20261016120000_rate_limits.sql), which only the service role can call.
 *
 * Fails open: if the migration is not applied yet or the database errors, the
 * call is allowed and a warning logged, so a missing table never blocks play.
 * Never used on a game, answer or scoring path.
 *
 * A limit marked `failClosed` (making rooms and challenges, which build puzzles and draw bank boards) refuses the call
 * on a database error; only a missing counter function (the migration not applied yet) lets it through, so publishing
 * before the migration stays safe. Signed-out paths (practice, the intro-demo key) and the create paths also count per
 * network address (`withinIpRateLimit`), the same count whichever account signs in.
 */

import type { Db } from "@/lib/data/db.server";
import { rateLimitFull, takeRateLimit } from "@/lib/data/limits.server";

export interface RateLimit {
  bucket: string;
  max: number;
  windowSeconds: number;
  /** Refuse on a database error (but not on a missing counter function). */
  failClosed?: boolean;
}

/** Creating rooms: 20 an hour per user. */
export const CREATE_ROOM_LIMIT: RateLimit = { bucket: "create-room", max: 20, windowSeconds: 3600, failClosed: true };
/** Room-code lookups (link preview and join, shared): 60 per 10 minutes, so codes can't be brute-forced. */
export const ROOM_LOOKUP_LIMIT: RateLimit = { bucket: "room-lookup", max: 60, windowSeconds: 600 };
/** Starting a daily (21 Oct 2026): 30 per 10 minutes, far above two dailies' worth of retries. */
export const DAILY_START_LIMIT: RateLimit = { bucket: "daily-start", max: 30, windowSeconds: 600 };
/** Making friend challenges (22 Oct 2026): 10 an hour, on top of the database count (challenge.server.ts). */
export const CHALLENGE_CREATE_LIMIT: RateLimit = { bucket: "challenge-create", max: 10, windowSeconds: 3600, failClosed: true };
/** Asking whether a room types or picks quick phrases (as the players change and the sheet opens): 300 per 10 minutes. */
export const CHAT_MODE_LIMIT: RateLimit = { bucket: "chat-mode", max: 300, windowSeconds: 600 };
/**
 * Wrong room codes from one network (26 Dec 2026): 60 per 10 minutes, whoever asks, so a new guest is not
 * a new start. Right codes never count (roomCodeTries).
 */
export const IP_WRONG_CODE_LIMIT: RateLimit = { bucket: "ip-wrong-code", max: 60, windowSeconds: 600 };
/** Chat reports: 20 per 10 minutes. */
export const REPORT_LIMIT: RateLimit = { bucket: "report", max: 20, windowSeconds: 600 };

/** Account calls (10 Nov 2026: sign-up, rename, deletion, status): 60 per 10 minutes per user. */
export const ACCOUNT_LIMIT: RateLimit = { bucket: "account", max: 60, windowSeconds: 600 };
/** Username availability checks while typing: 120 per 10 minutes per user. */
export const USERNAME_CHECK_LIMIT: RateLimit = { bucket: "username-check", max: 120, windowSeconds: 600 };

/** Safety calls (10 Nov 2026: the status on open, a warning seen, a forced rename): 60 per 10 minutes per user. */
export const SAFETY_LIMIT: RateLimit = { bucket: "safety", max: 60, windowSeconds: 600 };

/** Coins and items (wave 2: the wallet, inventory and loadout reads, equipping, the avatar): 240 per 10 minutes per user. */
export const ECONOMY_LIMIT: RateLimit = { bucket: "economy", max: 240, windowSeconds: 600 };
/** Public cards (another player's look, read by profiles, rooms and friends): 600 per 10 minutes per user. */
/** Practice challenges' list (wave 2 C1b): 120 reads per 10 minutes per user. */
export const CHALLENGES_LIMIT: RateLimit = { bucket: "challenges", max: 120, windowSeconds: 600 };
export const PUBLIC_CARD_LIMIT: RateLimit = { bucket: "public-card", max: 600, windowSeconds: 600 };
/**
 * The room TV (stage 3, 4 Dec 2026): codes made, 20 per 10 minutes per user; views, a poll every 2 s with room to spare
 * (400 per 10 minutes per device, 1,200 per network: a house of TVs and phones), so 6-character codes can't be guessed.
 */
export const TV_CODE_LIMIT: RateLimit = { bucket: "tv-code", max: 20, windowSeconds: 600, failClosed: true };
export const TV_VIEW_LIMIT: RateLimit = { bucket: "tv-view", max: 400, windowSeconds: 600, failClosed: true };
export const IP_TV_VIEW_LIMIT: RateLimit = { bucket: "ip-tv-view", max: 1200, windowSeconds: 600, failClosed: true };
/**
 * The TV's reads with no sign-in (tvViewFn, tvCardsFn, tvReplayFn run without one for a TV browser that can't make a guest):
 * counted per code as well, so a code can't be hammered from many networks. A view every 2 s is 300 per 10 minutes a TV, so
 * 1,500 is five TVs; the cards and the winner's replay are asked far less often.
 */
export const TV_CODE_VIEW_LIMIT: RateLimit = { bucket: "tv-code-view", max: 1500, windowSeconds: 600, failClosed: true };
export const TV_CODE_READ_LIMIT: RateLimit = { bucket: "tv-code-read", max: 600, windowSeconds: 600, failClosed: true };
/**
 * Connect a TV (2 Jan 2027, src/lib/tv/pair/): a waiting TV's own asks, one every 1.5 s at the fastest (400 in 10 minutes); new codes, one
 * every ten minutes a TV, so 60 is a street of them; and claims, few enough that a code on someone else's TV can't be guessed.
 */
export const TV_PAIR_POLL_LIMIT: RateLimit = { bucket: "tv-pair-poll", max: 600, windowSeconds: 600, failClosed: true };
export const IP_TV_PAIR_OPEN_LIMIT: RateLimit = { bucket: "ip-tv-pair-open", max: 60, windowSeconds: 600, failClosed: true };
export const TV_PAIR_CLAIM_LIMIT: RateLimit = { bucket: "tv-pair-claim", max: 15, windowSeconds: 600, failClosed: true };
export const IP_TV_PAIR_CLAIM_LIMIT: RateLimit = { bucket: "ip-tv-pair-claim", max: 60, windowSeconds: 600, failClosed: true };
/** Watching (src/lib/live/look): a look asks again every few seconds while it lasts, and a friend's page with it. */
export const LOOK_ASK_LIMIT: RateLimit = { bucket: "look-ask", max: 800, windowSeconds: 600 };
/** The friends page asking which of the rooms it lists may be watched. */
export const LOOK_ROOMS_LIMIT: RateLimit = { bucket: "look-rooms", max: 60, windowSeconds: 600 };
/** Joulz Plus test purchases (wave 2 E2): 20 per 10 minutes per user. */
export const PLUS_LIMIT: RateLimit = { bucket: "plus", max: 20, windowSeconds: 600, failClosed: true };
/** Practice progress reads and the one-time note (wave 2 C1a), per player. */
export const PRACTICE_PROGRESS_LIMIT: RateLimit = { bucket: "practice-progress", max: 240, windowSeconds: 600 };
/** Reading the brain profile's medians (stage 10 PR 10.6), per player. */
export const BRAIN_PROFILE_LIMIT: RateLimit = { bucket: "brain-profile", max: 120, windowSeconds: 600 };
/** Home's rival line (stage 10 PR 10.7): one read a Home visit; 120 per 10 minutes per user. */
export const RIVAL_LINE_LIMIT: RateLimit = { bucket: "rival-line", max: 120, windowSeconds: 600 };
/** The event feed (25 Dec 2026): one read as Home, Compete or its page opens; 120 per 10 minutes per user. */
export const FEED_READ_LIMIT: RateLimit = { bucket: "event-feed", max: 120, windowSeconds: 600 };
/** The event ticker's switch (25 Dec 2026): one read as a room opens, then at most one every 2 minutes; 60 per 10 minutes per user. */
export const TICKER_SWITCH_LIMIT: RateLimit = { bucket: "event-ticker", max: 60, windowSeconds: 600 };
/** Reading ratings, placement and the tier ladder (wave 3, W3a), per player. */
export const RATINGS_READ_LIMIT: RateLimit = { bucket: "ratings-read", max: 600, windowSeconds: 600 };

/** Starting a room (dealing every round): 30 an hour per user. */
export const START_ROOM_LIMIT: RateLimit = { bucket: "start-room", max: 30, windowSeconds: 3600, failClosed: true };
/** Starting a challenge attempt: 30 per 10 minutes per user. */
export const CHALLENGE_START_LIMIT: RateLimit = { bucket: "challenge-start", max: 30, windowSeconds: 600, failClosed: true };
/** Profile's challenge list: 60 per 10 minutes per user. */
export const CHALLENGE_LIST_LIMIT: RateLimit = { bucket: "challenge-list", max: 60, windowSeconds: 600 };
/** A room round's live word and move checks: 1,500 per 10 minutes per user (as practice's per address). */
export const ROOM_CHECK_LIMIT: RateLimit = { bucket: "room-check", max: 1500, windowSeconds: 600 };
/**
 * A round's play sent while it runs (fairPlay.functions.ts; matches dealt with fairRev): 1,500 per 10 minutes per user. A
 * phone sends about one every 2.5 s, two a second in a round's last 10 s.
 */
export const PLAY_COMMIT_LIMIT: RateLimit = { bucket: "play-commit", max: 1500, windowSeconds: 600 };
/** Lobby colour and icon changes: 60 per 10 minutes per user. */
export const PLAYER_LOOK_LIMIT: RateLimit = { bucket: "player-look", max: 60, windowSeconds: 600 };
/**
 * Chat: the room's gap and per-room cap as atomic buckets beside the read-then-insert checks: one message per gap
 * window, and the room's cap per room (a week's window outlives any room).
 */
export function chatGapLimit(gapMs: number): RateLimit {
  return { bucket: "chat-gap", max: 1, windowSeconds: Math.max(1, Math.ceil(gapMs / 1000)) };
}
export function chatRoomLimit(roomId: string, max: number): RateLimit {
  return { bucket: `chat-room:${String(roomId).slice(0, 64)}`, max, windowSeconds: 7 * 24 * 3600 };
}
/** Share and terms beta events: 60 per 10 minutes per user. */
export const BETA_EVENT_LIMIT: RateLimit = { bucket: "beta-event", max: 60, windowSeconds: 600 };
/**
 * Account emails (the sign-up screens): every sign-in lookup or sign-up code request counts once per network (so
 * nobody can test many addresses to find who plays) and once per email address (so nobody can flood an inbox).
 */
export const IP_ACCOUNT_EMAIL_LIMIT: RateLimit = { bucket: "ip-account-email", max: 10, windowSeconds: 600, failClosed: true };
export const EMAIL_CODE_LIMIT: RateLimit = { bucket: "email-code", max: 5, windowSeconds: 3600, failClosed: true };
/**
 * The day's ceilings on those emails (26 Dec 2026; the numbers are Joe's): 1,000 for the whole app, so an
 * attack from many networks has a known cost, and 100 a network, so one network can't spend everyone's.
 */
export const MAIL_DAY_LIMIT: RateLimit = { bucket: "mail-day", max: 1000, windowSeconds: 86_400, failClosed: true };
export const IP_MAIL_DAY_LIMIT: RateLimit = { bucket: "ip-mail-day", max: 100, windowSeconds: 86_400, failClosed: true };
/** The one key every email of the app counts under. */
const APP_KEY = "00000000-0000-4000-8000-0000000000a1";
/** One more email today, for its network and for the whole app; false when either has had its day's. */
export async function withinMailDay(client: Db): Promise<boolean> {
  return (await withinIpRateLimit(IP_MAIL_DAY_LIMIT, client)) && (await withinRateLimit(client, APP_KEY, MAIL_DAY_LIMIT));
}
/** The save-your-progress prompt's three events (saveProgress.functions.ts): a handful a game at most. */
export const SAVE_PROGRESS_LIMIT: RateLimit = { bucket: "save-progress", max: 20, windowSeconds: 600, failClosed: true };
/** The identity screens' three events (identityEvents.functions.ts): a profile view, Customise, a refused equip. */
export const IDENTITY_EVENT_LIMIT: RateLimit = { bucket: "identity-events", max: 40, windowSeconds: 600, failClosed: true };
/** The rated screens' five events (src/lib/rated/ratedEvents.functions.ts): a few a match at most. */
export const RATED_EVENT_LIMIT: RateLimit = { bucket: "rated-events", max: 60, windowSeconds: 600, failClosed: true };
/** Phone notifications (push.functions.ts): saving or removing a device, the switches, the ask, an open. */
export const PUSH_LIMIT: RateLimit = { bucket: "push", max: 40, windowSeconds: 600, failClosed: true };
/** Analytics events from the phone (recordClientEventsFn): 30 calls of up to 20 events per 10 minutes a device. */
export const ANALYTICS_CLIENT_LIMIT: RateLimit = { bucket: "analytics-client", max: 30, windowSeconds: 600, failClosed: true };

/* Per network address: generous, since a school or a household shares one address. */
/** Making rooms from one address: 60 an hour. */
export const IP_CREATE_ROOM_LIMIT: RateLimit = { bucket: "ip-create-room", max: 60, windowSeconds: 3600, failClosed: true };
/** Making challenges from one address: 30 an hour. */
export const IP_CHALLENGE_CREATE_LIMIT: RateLimit = { bucket: "ip-challenge-create", max: 30, windowSeconds: 3600, failClosed: true };
/** Practice deals (signed out): 400 per 10 minutes. */
export const IP_PRACTICE_DEAL_LIMIT: RateLimit = { bucket: "ip-practice-deal", max: 400, windowSeconds: 600 };
/**
 * Practice packs (each up to 60 deals): 100 an hour (20 until 11 Nov 2026, Joe's decision in session C1a: a new
 * phone's first top-up takes 16 calls and its next visit as many again, so 20 held back a second visit in the hour).
 */
export const IP_PRACTICE_PACK_LIMIT: RateLimit = { bucket: "ip-practice-pack", max: 100, windowSeconds: 3600 };
/** Practice grades, live and queued: 600 per 10 minutes. */
export const IP_PRACTICE_GRADE_LIMIT: RateLimit = { bucket: "ip-practice-grade", max: 600, windowSeconds: 600 };
/** Practice word and move checks: 1,500 per 10 minutes. */
export const IP_PRACTICE_CHECK_LIMIT: RateLimit = { bucket: "ip-practice-check", max: 1500, windowSeconds: 600 };
/**
 * New guests from one address (safety, 10 Nov 2026; docs/moderation.md): 200 an hour (Supabase Auth's own anonymous
 * limit was 30). Guests are made by Supabase Auth, so the count runs in the database, in Auth's Before User Created
 * hook (`public.before_user_created_guest_limit`, supabase/migrations/20261110150200_new_guest_limit.sql), on the same
 * `take_rate_limit` and the same `addressKey` hash; moderation-check proves the numbers and the hash match.
 * `withinNewGuestLimit` is the same count from server code.
 */
export const NEW_GUEST_LIMIT: RateLimit = { bucket: "new-guest", max: 200, windowSeconds: 3600 };
/**
 * Reads that need no sign-in and touch the database (L11, Dec 2026: dailyStatusFn, challengeStatusFn, getCatalogue,
 * getAvatarOptions, getIntroDemoFn, earlyAccessFn): 3,000 per 10 minutes per network, five a second. Generous because a
 * mobile carrier or a school can put thousands of phones behind one address; a script calling as fast as the Worker
 * answers is far above it. Fails open (they are reads; the limit must never close the app). The three that read nothing
 * (appVersionFn, serverTimeFn, ratedMultiSizesFn) and dailyPlayedTodayFn's cached answer aren't counted: a counter would
 * add the very database write it guards against; Cloudflare's rate-limit rule covers them (docs/runbook/outage.md).
 */
export const IP_PUBLIC_READ_LIMIT: RateLimit = { bucket: "ip-public-read", max: 3000, windowSeconds: 600 };
/**
 * Reports and friend requests per network (L11, Dec 2026), beside each account's own limit: a fresh guest costs nothing,
 * so a per-user limit alone is "per user, times 200 new guests an hour". Room for a busy household or a school.
 */
export const IP_REPORT_LIMIT: RateLimit = { bucket: "ip-report", max: 100, windowSeconds: 600 };
export const IP_FRIEND_REQUEST_LIMIT: RateLimit = { bucket: "ip-friend-request", max: 100, windowSeconds: 3600, failClosed: true };
/** Intro-demo key tries: 20 an hour. */
export const IP_DEMO_KEY_LIMIT: RateLimit = { bucket: "ip-demo-key", max: 20, windowSeconds: 3600 };

/** A counter function that isn't there yet (the migration not applied): PostgREST's PGRST202, Postgres' 42883. */
export function missingCounter(error: { code?: unknown; message?: unknown } | null | undefined): boolean {
  if (!error) return false;
  const code = String(error.code ?? "");
  const message = String(error.message ?? "");
  if (code === "PGRST202" || code === "42883" || code === "42P01") return true;
  return /take_rate_limit|rate_limit_hits/.test(message) && /not find|does not exist/i.test(message);
}

/** True when the caller is still within the limit (this call counted). */
export async function withinRateLimit(client: Db, userId: string, limit: RateLimit): Promise<boolean> {
  try {
    const { data, error } = await takeRateLimit(client, userId, limit.bucket, limit.max, limit.windowSeconds);
    if (error) {
      const allow = !limit.failClosed || missingCounter(error);
      console.warn(`[rate-limit] ${limit.bucket}: ${error.message} (${allow ? "allowed" : "refused"})`);
      return allow;
    }
    return data !== false;
  } catch (err) {
    const allow = !limit.failClosed;
    console.warn(`[rate-limit] ${limit.bucket}: ${err instanceof Error ? err.message : String(err)} (${allow ? "allowed" : "refused"})`);
    return allow;
  }
}

/**
 * The caller's network address, as the edge reports it (Cloudflare's cf-connecting-ip first, then the proxy's
 * forwarded address); null where there is no request (checks) or no address.
 */
export async function callerAddress(): Promise<string | null> {
  try {
    const { getRequest, getRequestIP } = await import("@tanstack/react-start/server");
    const headers = getRequest()?.headers;
    const cf = headers?.get("cf-connecting-ip")?.trim();
    if (cf) return cf;
    return getRequestIP({ xForwardedFor: true }) ?? null;
  } catch {
    return null;
  }
}

/**
 * The network an address belongs to, as the limits count it (L11, Dec 2026): an IPv6 address by its /64, which one home
 * or host normally holds whole ("2001:0db8:0001:0002::/64", four zero-padded lower-case groups), an IPv4 address (or an
 * IPv4 address written as IPv6, "::ffff:1.2.3.4") as itself. Anything that doesn't read as either is kept as it came.
 * public.network_key does exactly the same in SQL (20261211130100_network_key_v6.sql; network-key-check proves it).
 */
export function networkOf(address: string): string {
  const raw = address.trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(raw)) return raw;
  if (!raw.includes(":") || !/^[0-9a-f:.]+$/.test(raw)) return address;
  const halves = raw.split("::");
  if (halves.length > 2) return address;
  const words = (part: string) => (part === "" ? [] : part.split(":"));
  let head = words(halves[0]!);
  let tail = halves.length === 2 ? words(halves[1]!) : [];
  // An IPv4 tail ("64:ff9b::1.2.3.4") is two groups.
  const last = (halves.length === 2 ? tail : head).at(-1);
  if (last && last.includes(".")) {
    const parts = last.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n > 255)) return address;
    const groups = [((parts[0]! << 8) | parts[1]!).toString(16), ((parts[2]! << 8) | parts[3]!).toString(16)];
    if (halves.length === 2) tail = [...tail.slice(0, -1), ...groups];
    else head = [...head.slice(0, -1), ...groups];
  }
  const fill = 8 - head.length - tail.length;
  if ((halves.length === 2 ? fill < 1 : fill !== 0) || [...head, ...tail].some((w) => !/^[0-9a-f]{1,4}$/.test(w))) return address;
  const all = [...head, ...Array<string>(fill).fill("0"), ...tail].map((w) => parseInt(w, 16));
  // An IPv4 address written as IPv6 (::ffff:a.b.c.d) is that IPv4 address.
  if (all.slice(0, 5).every((w) => w === 0) && all[5] === 0xffff)
    return [all[6]! >> 8, all[6]! & 255, all[7]! >> 8, all[7]! & 255].join(".");
  return `${all.slice(0, 4).map((w) => w.toString(16).padStart(4, "0")).join(":")}::/64`;
}

/** A uuid-shaped key for a network address (the counter table is keyed by uuid; the address itself is never stored). */
export async function addressKey(address: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`duelz-ip:${networkOf(address)}`)));
  const hex = Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** withinRateLimit keyed on the caller's network address; allowed when there is no address or no database. */
export async function withinIpRateLimit(limit: RateLimit, client?: Db): Promise<boolean> {
  const address = await callerAddress();
  if (!address) return true;
  let db = client;
  if (!db) {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return true;
    const { adminDb } = await import("@/lib/data/db.server");
    db = await adminDb();
  }
  return withinRateLimit(db, await addressKey(address), limit);
}

/**
 * The caller's network's wrong room codes: whether it has had too many (asked before a code is looked up, so a right
 * guess opens nothing after that either), and one more to count. Without an address: as before.
 */
export async function roomCodeTries(client: Db): Promise<{ spent: boolean; wrong: () => Promise<void> }> {
  const address = await callerAddress();
  if (!address) return { spent: false, wrong: async () => undefined };
  const key = await addressKey(address);
  const { data, error } = await rateLimitFull(client, key, IP_WRONG_CODE_LIMIT.bucket, IP_WRONG_CODE_LIMIT.max, IP_WRONG_CODE_LIMIT.windowSeconds);
  // Unread, no code is tried: only a counter that isn't there yet (its migration not applied) lets it through.
  const unread = !!error && !missingCounter(error);
  if (error) console.warn(`[rate-limit] ${IP_WRONG_CODE_LIMIT.bucket}: ${error.message} (${unread ? "refused" : "allowed"})`);
  return { spent: unread || data === true, wrong: async () => void (await withinRateLimit(client, key, IP_WRONG_CODE_LIMIT)) };
}

/** One new guest from `address` counted against NEW_GUEST_LIMIT (the hook's count, from server code and the checks). */
export async function withinNewGuestLimit(client: Db, address: string): Promise<boolean> {
  return withinRateLimit(client, await addressKey(address), NEW_GUEST_LIMIT);
}

/** A uuid-shaped key for a TV code (the counter table is keyed by uuid; the code itself is never stored in it). */
export async function tvCodeKey(code: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`duelz-tv-code:${code}`)));
  const hex = Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** A uuid-shaped key for an email address (lower-cased; the address itself is never stored in the counter table). */
export async function emailKey(email: string): Promise<string> {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`duelz-email:${email.trim().toLowerCase()}`)),
  );
  const hex = Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** withinRateLimit keyed on an email address (EMAIL_CODE_LIMIT). */
export async function withinEmailRateLimit(client: Db, email: string, limit: RateLimit): Promise<boolean> {
  return withinRateLimit(client, await emailKey(email), limit);
}

/** What a no-sign-in read over IP_PUBLIC_READ_LIMIT says, where it says anything (retryable, never final). */
export const PUBLIC_READ_BUSY = "Too many requests from your network. Give it a minute and try again.";

/** A no-sign-in read within IP_PUBLIC_READ_LIMIT (always true with no address or no database: it fails open). */
export async function publicReadAllowed(): Promise<boolean> {
  return withinIpRateLimit(IP_PUBLIC_READ_LIMIT);
}

/** The caller's own limit and their network's (L11): both counted, both must allow. */
export async function withinUserAndNetwork(client: Db, userId: string, limit: RateLimit, networkLimit: RateLimit): Promise<boolean> {
  const [mine, network] = await Promise.all([withinRateLimit(client, userId, limit), withinIpRateLimit(networkLimit, client)]);
  return mine && network;
}
