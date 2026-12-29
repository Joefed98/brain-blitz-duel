/**
 * stranger-fixes-check (27 Dec 2026; docs/stranger-fixes-dec27/README.md; no browser, a few seconds): what a stranger
 * meets, held by its rules.
 *
 * - 18 or over: one age in the rule the server asks, the terms, the first-game line, shared links and the privacy page;
 * - an invitation leaves the guided first game owed, and a real game ends it;
 * - a practice game that never finished is never called complete;
 * - a guest who signs in to an existing account is kept on the phone and comes back on sign-out: by the code and by the
 *   email's link, never swapped for a new guest when the server can't be reached, never left after "Clear this phone";
 * - a ranked search always ends: a match, nobody free, a lost connection, or Cancel, with the queue left each time;
 * - the privacy page's periods are the ones the migrations and the code really use, and it says it is a draft.
 */
import { readdirSync, readFileSync } from "node:fs";

class MemoryStorage {
  private map = new Map<string, string>();
  full = false;
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.full) throw new Error("full"); this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}
const local = new MemoryStorage();
const session = new MemoryStorage();
Object.assign(globalThis, {
  window: Object.assign(globalThis, { localStorage: local, sessionStorage: session }),
  localStorage: local,
  sessionStorage: session,
});
Object.defineProperty(globalThis, "navigator", { value: { onLine: true, webdriver: false, userAgent: "check" }, configurable: true });

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const src = (path: string) => readFileSync(path, "utf8");
const MIGRATIONS = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).map((f) => src(`supabase/migrations/${f}`)).join("\n");

/* ---------------------------------------------------------------- 18 or over */
{
  const age = await import("../src/lib/account/age");
  const NOW = Date.UTC(2026, 11, 27, 12);
  check(age.MIN_PLAY_AGE === 18 && age.UNDER_AGE_MESSAGE.includes("18 or over"), "the age is 18, and the refusal says so");
  check(age.oldEnough("2008-12-27", NOW) && !age.oldEnough("2008-12-28", NOW), "18 today plays; 18 tomorrow does not");
  const server = src("src/lib/account/account.server.ts");
  check((server.match(/checkDateOfBirth\(input\.dateOfBirth/g) ?? []).length === 2 && /if \(!oldEnough\(dateOfBirth, nowMs\)\)/.test(server), "the server asks the same rule when a sign-up starts and again when the account is made");
  for (const file of ["src/components/beta/TermsScreen.tsx", "src/components/beta/PrivacyScreen.tsx", "src/components/account/SignUpFlow.tsx", "src/lib/share/linkHead.ts"])
    check(/18 (or|and) over/.test(src(file)), `${file} says 18 or over`);
  const { LINK_WORDS } = await import("../src/lib/share/linkHead");
  check(Object.values(LINK_WORDS).every((w) => w.description.includes("18 or over")), "every kind of shared link says 18 or over in its preview");
}

/* ------------------------------------------- the front door and invitations */
{
  (globalThis as { __DUELZ_FIRST_GAME__?: boolean }).__DUELZ_FIRST_GAME__ = true;
  const door = { pathname: "/", search: "" };
  const { decideWelcome, FIRST_GAME_KEY, markWelcomeDone, welcomeAtDoor } = await import("../src/lib/firstOpen");
  for (const [pathname, search] of [["/duel/ABCD", ""], ["/c/K7QM2X", ""], ["/challenge", "?code=K7QM2X"], ["/", "?ref=share&room=ABCD"]] as const) {
    // A page load of its own: the module keeps what it decided, so the mark is put back to never decided.
    local.clear();
    const fresh = (await import(`../src/lib/firstOpen?load=${encodeURIComponent(pathname + search)}`)) as typeof import("../src/lib/firstOpen");
    check(!fresh.decideWelcome({ pathname, search }) && local.getItem(FIRST_GAME_KEY) === "open", `${pathname}${search}: goes where it points, and the first game is still owed`);
    check(fresh.welcomeAtDoor(door), `${pathname}${search}: the front door afterwards offers it`);
    fresh.markWelcomeDone();
    check(!fresh.welcomeAtDoor(door) && !fresh.decideWelcome(door), `${pathname}${search}: once a game has started it never shows`);
  }
  local.clear();
  check(decideWelcome(door), "a new phone's front door still opens on the choice");
  markWelcomeDone();
  check(!welcomeAtDoor(door), "and not again after it");
}

/* --------------------------------------------- a game that never finished */
{
  local.clear();
  const recent = await import("../src/lib/duel/practiceRecent");
  check(recent.practiceFinishedHere("numhunt") === null, "a game never opened here has nothing to say");
  recent.notePracticeStarted("numhunt");
  check(recent.practiceFinishedHere("numhunt") === false, "opened and never finished: not complete");
  recent.notePracticeFinished("numhunt");
  check(recent.practiceFinishedHere("numhunt") === true, "finished: complete");
}

/* ------------------------------------------------------- the guest's way back */
{
  const kept = await import("../src/lib/account/keptGuest");
  const { bringBackPlayer, dropEveryPlayer, putAwayPlayer } = await import("../src/lib/account/devicePerson");
  const GUEST = "11111111-1111-4111-8111-111111111111";
  const PAT = "22222222-2222-4222-8222-222222222222";
  const token = (sub: string) => `h.${Buffer.from(JSON.stringify({ sub })).toString("base64url")}.s`;
  const signed = (id: string, anonymous: boolean) =>
    local.setItem("sb-abc-auth-token", JSON.stringify({ access_token: token(id), refresh_token: `r-${id}`, user: { id, is_anonymous: anonymous } }));
  const RECENT = "duelz-practice-recent:v1";
  const start = () => {
    local.clear();
    local.setItem("duelz_display_name", "Guesty");
    local.setItem(RECENT, '["numhunt"]');
    signed(GUEST, true);
  };

  start();
  const guest = kept.guestSignedIn();
  check(guest?.id === GUEST && guest.name === "Guesty", "the guest signed in on the phone is read with their name");
  // The code: kept once it worked, then the account is shown.
  kept.keepGuest(guest);
  signed(PAT, false);
  kept.settleKeptGuest(PAT);
  check(local.getItem(RECENT) === null, "signed in to the account: the guest's games are not shown as the account's");
  local.setItem(RECENT, '["snake"]');
  kept.settleKeptGuest(PAT);
  check(local.getItem(RECENT) === '["snake"]', "the account's own games stay put when it is read again");
  // Sign-out: the account's go away, the guest's come back.
  local.removeItem("sb-abc-auth-token");
  putAwayPlayer(PAT);
  bringBackPlayer(GUEST);
  check(local.getItem(RECENT) === '["numhunt"]', "signed out: the guest's games are back");
  // The server out of reach: an error, and the guest still kept. Never a new guest in their place.
  const offline = await kept.resumeKeptGuest(async () => ({ data: { user: null }, error: { name: "AuthRetryableFetchError", status: 0 } })).then(() => "ok", () => "threw");
  check(offline === "threw" && kept.keptGuest()?.id === GUEST, "no connection: it says so and keeps the guest for the next try");
  const again = await kept.resumeKeptGuest(async (t) => ({ data: { user: { id: t.refresh_token === `r-${GUEST}` ? GUEST : "?" } }, error: null }));
  check(again === GUEST && kept.keptGuest() === null, "then the phone is the same guest again");
  kept.keepGuest(guest);
  const ended = await kept.resumeKeptGuest(async () => ({ data: { user: null }, error: { name: "AuthApiError", status: 400 } }));
  check(ended === null && kept.keptGuest() === null, "a sign-in the server has ended makes way for a new guest");

  // The email's link.
  start();
  kept.keepGuestForLink(`#access_token=${token(PAT)}&refresh_token=x&type=magiclink`);
  check(kept.keptGuest()?.id === GUEST, "a link to another player keeps the guest");
  start();
  kept.keepGuestForLink(`#access_token=${token(GUEST)}&refresh_token=x&type=email_change`);
  check(kept.keptGuest() === null, "a link that makes this guest an account keeps nobody: they are the account");
  kept.keepGuestForLink("#error=access_denied");
  kept.keepGuestForLink("");
  check(kept.keptGuest() === null, "a dead link keeps nobody");
  start();
  signed(PAT, false);
  kept.keepGuestForLink(`#access_token=${token(GUEST)}`);
  check(kept.keptGuest() === null, "an account is never kept as a guest");

  // A sign-in that never happened, and Clear this phone.
  start();
  kept.keepGuest(kept.guestSignedIn());
  kept.settleKeptGuest(GUEST);
  check(kept.keptGuest() === null && local.getItem(RECENT) !== null, "the guest is still the one signed in: nothing moves");
  start();
  kept.keepGuest(kept.guestSignedIn());
  kept.settleKeptGuest(PAT);
  kept.dropKeptGuest();
  dropEveryPlayer();
  check(![...Array(local.length).keys()].some((i) => /kept-guest|numhunt|r-1111/.test(`${local.key(i)}`) || (local.getItem(local.key(i)!) ?? "").includes("numhunt")), "Clear this phone leaves nothing of them");
  const api = src("src/lib/account/accountApi.ts");
  check(/signOutAccount\(false\)[\s\S]{0,60}dropEveryPlayer\(\)/.test(api) && /else dropKeptGuest\(\);/.test(api), "Clear this phone signs out without bringing the guest back");
  check(src("src/lib/duel/session.ts").indexOf("resumeKeptGuest(") < src("src/lib/duel/session.ts").indexOf("signInAnonymously("), "a new guest is made only after the kept one was asked for");
  const flow = src("src/components/account/SignUpFlow.tsx");
  check(/catch \{\s*return "unknown";/.test(flow) && /res\.ok \? "none" : "unknown"/.test(flow) && !/=== "unknown" \? "inbox"/.test(flow), "a lookup that fails warns, and is never taken for nothing to lose");
}

/* ------------------------------------------------------ a search always ends */
{
  const { searchUntilOver } = await import("../src/lib/rated/searchLoop");
  type Step = { state: "idle" } | { state: "found"; match: string } | { state: "searching"; waitedMs: number; band: number; recorded?: "none" } | "busy" | "down";
  const run = async (answer: (at: number, left: number) => Step, cancelAt = Infinity) => {
    let at = 0;
    let left = 0;
    const seen: { elapsedMs: number; reconnecting?: boolean }[] = [];
    const ctrl = new AbortController();
    const out = await searchUntilOver<string>(
      {
        poll: async () => {
          const a = answer(at, left);
          if (a === "down") throw new Error("offline");
          return a;
        },
        leave: async () => void left++,
        sleep: async (ms) => {
          at += ms;
          if (at >= cancelAt) ctrl.abort();
          if (at > 600_000) throw new Error("the search never ended");
        },
        now: () => at,
      },
      (p) => seen.push(p),
      ctrl.signal,
    );
    return { out, at, left, seen };
  };
  const waiting = (at: number): Step => ({ state: "searching", waitedMs: at, band: 200, recorded: "none" });
  const alone = await run((at, left) => (left ? { state: "idle" } : waiting(at)));
  check(!!alone.out && "nobody" in alone.out && alone.out.nobody === true && alone.at <= 62_000 && alone.left === 1, "nobody online: it ends within about a minute, politely, off the queue");
  const late = await run((at, left) => (left ? { state: "found", match: "m1" } : waiting(at)));
  check(!!late.out && "match" in late.out && late.out.match === "m1", "a match made at the last moment is played, not dropped");
  const lost = await run((at) => (at < 5_000 ? waiting(at) : "down"));
  check(!!lost.out && "message" in lost.out && /connection/.test(lost.out.message) && !lost.out.nobody && lost.at < 30_000 && lost.seen.some((p) => p.reconnecting) && lost.left === 1, "a lost connection says so, then ends");
  const back = await run((at) => (at > 5_000 && at < 12_000 ? "down" : at > 15_000 ? { state: "found", match: "m2" } : waiting(at)));
  check(!!back.out && "match" in back.out, "a short drop goes on searching");
  const cancelled = await run((at) => waiting(at), 3_000);
  check(cancelled.out === null && cancelled.left === 1, "Cancel leaves the queue");
  const closed = await run(() => ({ state: "idle" }));
  check(!!closed.out && "message" in closed.out && !closed.out.nobody, "a search the server closed is not called a quiet hour");
  const busy = await run((at) => (at < 40_000 ? "busy" : { state: "found", match: "m3" }));
  check(!!busy.out && "match" in busy.out, "a server that asks for a moment is not a lost connection");
}

/* ----------------------------------------------------------- one read of the Daily for every screen that asks */
{
  const { sharedDailyStatus } = await import("../src/components/daily/DailyCard");
  let asked = 0;
  const answers: (() => void)[] = [];
  const ask = () => new Promise<never>((_, no) => { asked++; answers.push(() => no(new Error("no signal"))); });
  const reads = [sharedDailyStatus(ask, 0), sharedDailyStatus(ask, 4_000)];
  check(asked === 1, "two screens that open together ask the server once");
  const late = sharedDailyStatus(ask, 11_000);
  check(asked === 2, "a read stuck for ten seconds is not waited on: the next screen asks afresh");
  answers.forEach((no) => no());
  await Promise.allSettled([...reads, late]);
  void sharedDailyStatus(ask, 11_500).catch(() => undefined);
  check(asked === 3, "once answered, the next screen asks afresh (a Daily just finished shows as done)");
}

/* ----------------------------------------------------------- the privacy page */
{
  const page = src("src/components/beta/PrivacyScreen.tsx");
  const { PRIVACY_PERIODS: P } = await import("../src/components/beta/PrivacyScreen");
  const account = src("src/lib/account/account.server.ts");
  const has = (re: RegExp) => re.test(MIGRATIONS);
  check(P.chat === "90 days" && has(/room_messages[\s\S]{0,400}interval '90 days'/), "chat: 90 days, as the clean-up does");
  check(P.reports === "2 years" && has(/interval '2 years'/), "reports: 2 years, as the clean-up does");
  check(P.analytics === "13 months" && P.idleGuest === "13 months" && has(/interval '13 months'/), "play counts and idle guests: 13 months");
  const grace = /DELETION_GRACE_DAYS = (\d+)/.exec(account)?.[1];
  check(P.deletion === `${grace} days` && has(/deletion_requested_at <= now\(\) - interval '30 days'/), "deletion: the server's own 30 days");
  check(src("src/components/account/AccountSettings.tsx").includes(`DELETION_DAYS = ${grace};`), "the date shown before deleting uses the same days");
  check(P.networkHash === "2 days" && has(/rate_limit_hits[\s\S]{0,400}interval '2 days'/), "scrambled addresses: 2 days");
  check(/data-privacy-draft/.test(page) && /Draft for our adviser/.test(page) && /isn’t legal advice/.test(page), "it says it is a draft for the adviser, and not legal advice");
  check(/createFileRoute\("\/privacy"\)/.test(src("src/routes/privacy.tsx")), "it is at /privacy");
}

console.log(failures.length ? `\nstranger-fixes-check FAIL: ${failures.length} of ${passes + failures.length}` : `\nstranger-fixes-check PASS (${passes} assertions)`);
process.exit(failures.length ? 1 : 0);
