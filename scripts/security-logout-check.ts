/**
 * Signing out of a shared phone (security fixes, 26 Dec 2026; audit finding 4), with the real Supabase client on a
 * made-up project whose server and network this check plays, one browser profile and two made-up accounts:
 *  1. No guest is shown until the stored session is gone, online, offline, or offline with an expired session.
 *  2. A sign-out that can't be finished says so and still shows the account; nothing half-done.
 *  3. The next person finds none of the last one's name, coins, rooms, records or waiting events; the phone's own
 *     settings (sound, the age refusal) stay, and the same player finds their records back when they sign in again.
 *  4. Notifications that couldn't be stopped are tried again at each open, and never handed to the next account.
 *  5. The other tabs are told; an answer asked for before the sign-out never brings the account back.
 *  6. A lost connection never turns a signed-in phone into a guest, nor makes a new one over it.
 *
 * Run: bun scripts/security-logout-check.ts
 */
import { plugin } from "bun";
import { resolve } from "node:path";

let pass = 0;
let fail = 0;
const check = (ok: unknown, what: string) => {
  if (ok) pass++;
  else {
    fail++;
    console.log(`  FAIL ${what}`);
  }
};
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const g = globalThis as Any;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ the phone */
class Store {
  m = new Map<string, string>();
  stuck = false;
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { if (!(this.stuck && k.startsWith("sb-"))) this.m.delete(k); }
}
const local = new Store();
const session = new Store();
const events = new Map<string, ((e: Any) => void)[]>();
let reloads = 0;
let subscribed = true;
let unsubscribeWorks = true;
const subscription = { endpoint: "https://push.example.test/one", toJSON: () => ({ endpoint: "https://push.example.test/one", keys: { p256dh: "a", auth: "b" } }), unsubscribe: async () => { if (!unsubscribeWorks) throw new Error("push service unreachable"); subscribed = false; return true; } };
const nav = {
  userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/130",
  onLine: true,
  serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => (subscribed ? subscription : null) } }), ready: new Promise(() => {}) },
};
const loc = { hostname: "joulz.test", origin: "https://joulz.test", href: "https://joulz.test/settings", pathname: "/settings", search: "", hash: "", reload: () => void reloads++, replace: () => void reloads++ };
g.localStorage = local;
g.sessionStorage = session;
g.location = loc;
g.window = {
  localStorage: local, sessionStorage: session, location: loc, navigator: nav, PushManager: function PushManager() {}, Notification: { permission: "granted" },
  __DUELZ_PUSH_PUBLIC_KEY__: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  addEventListener: (n: string, f: (e: Any) => void) => events.set(n, [...(events.get(n) ?? []), f]),
  removeEventListener: () => {},
};
g.window.parent = g.window;
g.Notification = g.window.Notification;
const tell = (n: string, e: Any = {}) => (events.get(n) ?? []).forEach((f) => f(e));

/* ------------------------------------------------------------------ the made-up server */
// Both names of each: Bun reads the repo's .env, and nothing here may name the real project.
for (const name of ["SUPABASE_URL", "VITE_SUPABASE_URL"]) process.env[name] = "https://made-up.supabase.test";
for (const name of ["SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY"]) process.env[name] = "sb_publishable_made_up";
let online = true;
let guests = 0;
g.fetch = async (input: Any) => {
  if (!online) throw new TypeError("Failed to fetch");
  const url = String(input?.url ?? input);
  if (url.includes("/logout")) return new Response(null, { status: 204 });
  if (url.includes("/signup")) {
    guests++;
    return Response.json(sessionFor(`00000000-0000-4000-8000-00000000090${guests}`, 3600, true));
  }
  return Response.json({ message: "down" }, { status: 503 });
};
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sessionFor = (id: string, seconds: number, anonymous = false) => {
  const exp = Math.floor(Date.now() / 1000) + seconds;
  return { access_token: `${b64({ alg: "HS256" })}.${b64({ sub: id, exp })}.made-up`, refresh_token: `refresh-${id}`, token_type: "bearer", expires_in: seconds, expires_at: exp, user: { id, is_anonymous: anonymous, email: anonymous ? null : `${id.slice(-3)}@example.test`, app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "" } };
};
const SESSION_KEY = "sb-made-up-auth-token";
const [AMY, BEN] = ["00000000-0000-4000-8000-0000000000a1", "00000000-0000-4000-8000-0000000000b2"];
const viewOf = (id: string) => ({ kind: "account", userId: id, username: id === AMY ? "Amy" : "Ben", colour: 1, playerNumber: id === AMY ? 1 : 2, founding: false, country: null });
let statusAnswer: () => Promise<unknown> = async () => ({ ok: false, message: "down" });
let removals = 0;
let saved = 0;
const stub = (file: string, exports: Record<string, unknown>) => [resolve(file), exports] as const;
await plugin({
  name: "made-up-server-functions",
  setup(build) {
    for (const [path, exports] of [
      stub("src/lib/account/account.functions.ts", { accountStatusFn: () => statusAnswer(), noteSignOutFn: async () => { if (!online) throw new Error("offline"); } }),
      stub("src/lib/push/push.functions.ts", { removePushSubscriptionFn: async () => { if (!online) throw new Error("offline"); removals++; }, savePushSubscriptionFn: async () => { saved++; return { ok: true }; }, notePushOpenedFn: async () => ({}) }),
    ])
      build.module(path, () => ({ exports, loader: "object" }));
  },
});

const api = (await import("../src/lib/account/accountApi")) as Any;
const { supabase } = await import("../src/integrations/supabase/client");
const { ensureSession, getStoredName } = await import("../src/lib/duel/session");
const { readRoomHistory } = await import("../src/lib/duel/deviceHistory");
const push = await import("../src/lib/push/pushClient");

const PERSON: Record<string, string> = {
  "duelz-room-history:v1": JSON.stringify([{ key: "r1", code: "ABCD", at: 1, players: 3, points: 200, place: 1 }]),
  "duelz-last-room:v1": JSON.stringify({ code: "ABCD", at: Date.now() }),
  "duelz-coins:v1": "420",
  "duelz-pass:v1": "1",
  "duelz-challenges:v1": JSON.stringify({ mine: ["WXYZ"] }),
  "duelz.dailyRecord.v1": JSON.stringify({ days: ["2026-12-25"] }),
  "duelz-practice-best:v3:sudoku:x": "180",
  "duelz_muted_players": JSON.stringify(["someone"]),
  "duelz-analytics-queue:v1": JSON.stringify([{ event: "offline_game_played" }]),
  "duelz-friend-invite:v1": "invite-code",
  "duelz-left-guests:v1": JSON.stringify([{ id: "g", at: 1 }]),
};
const PHONE: Record<string, string> = { "duelz-age-refused:v1": "1", duelz_muted: "1", "duelz-appearance:v1": "light" };
const PRIVATE = /ABCD|WXYZ|\b420\b|invite-code|2026-12-25|offline_game_played|Amy/;

/** Signs a made-up account in on this phone, with everything a player leaves on one. */
async function signedIn(id: string, seconds = 3600, withRecords = true): Promise<void> {
  online = true;
  if (withRecords) for (const [k, v] of Object.entries({ ...PERSON, ...PHONE })) local.setItem(k, v);
  const s = sessionFor(id, 3600);
  await supabase.auth.setSession(s as Any).catch(() => undefined);
  local.setItem(SESSION_KEY, JSON.stringify(sessionFor(id, seconds)));
  api.setAccount(viewOf(id), `${id.slice(-3)}@example.test`);
}
/** Watches the phone's account state: whether a guest was ever shown while a session was still stored. */
function watch() {
  const real = local.removeItem.bind(local);
  let early = false;
  let done = false;
  void (async () => {
    while (!done) {
      if (api.accountNow().kind === "guest" && local.getItem(SESSION_KEY)) early = true;
      await wait(1);
    }
  })();
  return () => ((done = true), (local.removeItem = real), early || (api.accountNow().kind === "guest" && !!local.getItem(SESSION_KEY)));
}
/** What the next person could find: every value the phone's screens read, the put-away copies aside. */
const found = () => [...local.m, ...session.m].filter(([k]) => !k.startsWith("duelz-put-away:")).filter(([, v]) => PRIVATE.test(v)).map(([k]) => k);

/* 1 and 3: online */
{
  await signedIn(AMY);
  session.setItem("duelz-signup-draft:v1", JSON.stringify({ email: "Amy@example.test" }));
  readRoomHistory();
  const early = watch();
  const ok = await api.signOutAccount();
  check(!early() && local.getItem(SESSION_KEY) === null && api.accountNow().kind === "guest", "online: the session goes, then the guest shows");
  check(ok === true, "online: and it says it is done");
  check(found().length === 0, `the next person finds nothing of the last one's (${found().join(", ")})`);
  check(getStoredName() === "" && readRoomHistory().length === 0, "nor in what the app holds in memory");
  check(Object.entries(PHONE).every(([k, v]) => local.getItem(k) === v), "the phone's own settings and the age refusal stay");
  check(removals === 1 && !subscribed, "the phone's notifications are stopped, on the server and in the browser");
  check([...local.m.keys()].some((k) => /signed-out/.test(k)), "the other tabs are told");
}
/* 3: the next account, then the first one again */
{
  await signedIn(BEN, 3600, false);
  check(readRoomHistory().length === 0 && found().length === 0, "the next account to sign in finds none of it either");
  await api.signOutAccount();
  await signedIn(AMY, 3600, false);
  check(readRoomHistory()[0]?.code === "ABCD" && local.getItem("duelz-practice-best:v3:sudoku:x") === "180" && !!local.getItem("duelz.dailyRecord.v1"), "the first player signs in again: their own rooms, bests and Daily days are back");
  check(local.getItem("duelz-analytics-queue:v1") === null && local.getItem("duelz-friend-invite:v1") === null, "but no waiting event or invitation");
  await api.signOutAccount();
}
/* 1: offline, and offline with an expired session */
for (const [what, seconds] of [["offline", 3600], ["offline with an expired session", -60]] as const) {
  await signedIn(AMY, seconds);
  online = false;
  const early = watch();
  const started = Date.now();
  await api.signOutAccount();
  check(!early(), `${what}: no guest is shown over a stored session`);
  check(local.getItem(SESSION_KEY) === null, `${what}: the session is gone from the phone`);
  check(Date.now() - started < 15_000, `${what}: in good time`);
  online = true;
  const { data } = await supabase.auth.getSession();
  check(data.session === null, `${what}: and doesn't come back with the connection`);
  check((await api.refreshAccount()).kind === "guest", `${what}: a reload finds a guest`);
}
/* 2: a session that can't be removed */
{
  await signedIn(AMY);
  local.stuck = true;
  const ok = await api.signOutAccount();
  check(ok === false && api.accountNow().kind === "account", `a session that can't be removed: no guest is shown, and it says so (${api.accountNow().kind})`);
  check(readRoomHistory().length === 1, "with the player's own records still in place");
  local.stuck = false;
  check((await api.signOutAccount()) === true && api.accountNow().kind === "guest", "trying again finishes it");
}
/* 4: notifications that couldn't be stopped */
{
  await signedIn(AMY);
  subscribed = true;
  unsubscribeWorks = false;
  online = false;
  await api.signOutAccount();
  online = true;
  check(subscribed, "(the browser kept its subscription)");
  await push.syncPushOnOpen(2);
  check(saved === 0, "the next account to open the app isn't given it");
  unsubscribeWorks = true;
  await push.syncPushOnOpen(null);
  check(!subscribed, "and it is stopped at the next open that can");
  check(!/token|refresh|endpoint|push\.example/.test(local.getItem("duelz-push:v1") ?? ""), "the note to try again holds no token or address");
}
/* 5: an answer from before, and the other tabs */
{
  await signedIn(AMY);
  let answer: (v: unknown) => void = () => {};
  statusAnswer = () => new Promise((r) => (answer = r));
  const asked = api.refreshAccount();
  await wait(5);
  await api.signOutAccount();
  answer(viewOf(AMY));
  await asked;
  check(api.accountNow().kind === "guest" && local.getItem("duelz-account:v1") === null, "an answer asked for before the sign-out doesn't bring the account back");
  statusAnswer = async () => ({ ok: false, message: "down" });
  const before = reloads;
  tell("storage", { key: "duelz-signed-out:v1", newValue: String(Date.now()) });
  check(reloads === before + 1, "a tab told of a sign-out starts again");
  const [a, b] = [await ensureSession(), await (await supabase.auth.signOut({ scope: "local" }), ensureSession())];
  check(a !== b && guests === 2, "after a sign-out the phone is a new guest, never the last one's id");
  await supabase.auth.signOut({ scope: "local" });
}
/* "Clear this phone": every player's records, the put-away ones too */
{
  await signedIn(AMY);
  await api.signOutAccount();
  await signedIn(BEN);
  const ok = await api.clearThisPhone();
  const left = [...local.m, ...session.m].filter(([, v]) => PRIVATE.test(v)).map(([k]) => k);
  check(ok === true && left.length === 0 && ![...local.m.keys()].some((k) => k.startsWith("duelz-put-away:")), `cleared: nothing of any player is left (${left.join(", ")})`);
  check(Object.entries(PHONE).every(([k, v]) => local.getItem(k) === v), "cleared: the phone's settings and the age refusal stay");
}
/* 6: a lost connection */
{
  await signedIn(AMY, -60);
  online = false;
  const made = guests;
  api.resetAccountForChecks?.();
  const shown = await api.refreshAccount();
  check(shown.kind !== "guest" && !!local.getItem("duelz-account:v1"), `offline with an expired session: the phone isn't shown as a guest's (${shown.kind})`);
  online = true;
  const id = await ensureSession().catch(() => null);
  check(id === null && guests === made && !!local.getItem(SESSION_KEY), "and a failed refresh makes no new guest over the account");
  await signedIn(AMY);
  api.resetAccountForChecks?.();
  check((await api.refreshAccount()).kind !== "guest", "nor does a server that can't answer");
}

console.log(`security-logout-check: ${pass} passed, ${fail} failed`);
console.log(fail === 0 ? "PASS: signing out finishes before a guest shows, and leaves nothing of the last player." : "FAIL");
process.exit(fail === 0 ? 0 : 1);
