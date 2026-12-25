/**
 * journeys-fixes-check (Dec 2026, the journeys fix session; happy-dom, ~5 s): the fixes to the bugs the December journeys
 * audit found (docs/audit-dec-2026/journeys-and-bugs.md). Nothing here changes a game's rules, scoring, deal or stamp.
 *
 *  1.  B7  The app's own Back: `backOrHome` goes back only when a page of this app is behind (the router's own mark),
 *          else to its fallback, replacing the page; every Back that used `window.history.length` now uses it.
 *  2.  B6  `plainFailure` shows a server sentence as it is and anything else ("Invariant failed", "Failed to fetch")
 *          never; Create a room and Join use it.
 *  3.  B8  A mistyped sign-in code no longer says it "has expired" (Supabase sends both as otp_expired).
 *  4.  B9  The sign-in warning no longer promises that bests stay on the phone.
 *  5.  B16 `runLease`: a second tab finds a fresh lease and says so; "Play here instead" takes it; a lease nobody
 *          renews, or one of the same tab (a reload), never blocks; the gate draws the round, or the notice.
 *  6.  B12 `signUpDraft`: the step, email, name and birthday typed are kept in the tab and come back; old, unknown or
 *          broken ones don't; leaving clears it.
 *  7.  B2, B5, B13 `LoadFailed` says what happened with Try again (busy ignores taps) and never an error's text; the
 *          Daily, the room link, both challenge links and Badges use it, and a refused lookup (`limited`) is not "not found".
 *  8.  B3  The terms are asked at the tap that needs them (`useTermsFirst`): Not now leaves nothing agreed and nothing run,
 *          I agree runs the tap; the room link and challenge page no longer wrap in TermsGate.
 *  9.  B4  A deal that fails with a connection says so with Try again, never "not saved for offline play".
 * 10.  B10 The Daily archive says it is coming with Plus (not a dead "Plus" button); its Back stays in the app.
 * 11.  B11 Pages talk about rated play only once it is open (`useRatedPlayOpen`).
 * 12.  B14 Back during a practice round ends the round.
 * 13.  B17 The worker's offline page reloads when the signal returns and never links to itself on Practice.
 *
 *   bun scripts/journeys-fixes-check.tsx
 */
import { readFileSync } from "node:fs";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};
const src = (path: string) => readFileSync(path, "utf8");

/* ------------------------------------------------------------------ the page */
const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const consoleErrors: string[] = [];
const origError = console.error;
console.error = (...args: unknown[]) => {
  const text = args.map(String).join(" ");
  if (!/not wrapped in act|ReactDOMTestUtils/.test(text)) consoleErrors.push(text.slice(0, 300));
};

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } = await import("@tanstack/react-router");
const settle = async (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const $ = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const click = async (el: Element | null) => {
  if (!el) throw new Error("nothing to click");
  await act(async () => {
    el.dispatchEvent(new win.MouseEvent("click", { bubbles: true }) as unknown as Event);
  });
  await settle(10);
};

/** Mounts `ui` in a router at "/", the other paths drawing their own name. */
async function mount(ui: () => React.ReactElement) {
  document.body.innerHTML = "";
  const host = document.createElement("div");
  document.body.appendChild(host);
  const rootRoute = createRootRoute({ component: () => React.createElement(Outlet) });
  const paths = ["/", "/practice", "/daily"];
  const routes = paths.map((p) =>
    createRoute({ getParentRoute: () => rootRoute, path: p, component: p === "/" ? ui : () => React.createElement("p", { "data-at": p }, p) }),
  );
  const router = createRouter({ routeTree: rootRoute.addChildren(routes), history: createMemoryHistory({ initialEntries: ["/"] }) });
  (router as unknown as { _rendered?: unknown[] })._rendered ??= [];
  await router.load();
  const went: { to: string }[] = [];
  (router as unknown as { navigate: (o: unknown) => Promise<void> }).navigate = async (o: unknown) => void went.push(o as { to: string });
  const root = createRoot(host as unknown as Element);
  await act(async () => {
    root.render(React.createElement(RouterProvider, { router } as never));
  });
  await settle(60);
  return { root, router, went };
}

/* ------------------------------------------------------------------ 1. B7 the app's own Back */
{
  const { backOrHome, hasAppHistory } = await import("../src/lib/nav/appBack");
  const calls: string[] = [];
  const router = (canGoBack: boolean | undefined) => ({
    history: { back: () => void calls.push("back"), ...(canGoBack === undefined ? {} : { canGoBack: () => canGoBack }) },
    navigate: (o: { to: string; replace?: boolean }) => void calls.push(`go ${o.to}${o.replace ? " replace" : ""}`),
  });
  backOrHome(router(true) as never, "/profile");
  backOrHome(router(false) as never, "/profile");
  backOrHome(router(false) as never);
  check(calls.join("|") === "back|go /profile replace|go / replace", `Back goes back only with an app page behind it, else to its fallback (${calls.join("|")})`);
  check(hasAppHistory(router(false) as never) === false && hasAppHistory(router(true) as never) === true, "hasAppHistory is the router's own mark");
  // A history without the router's mark (a stand-in): the browser's own count, as before.
  check(hasAppHistory({ history: { back() {} }, navigate() {} } as never) === (window.history.length > 1), "without the router's mark it falls back to the browser's count");
  const left = ["src/routes/leaderboards.tsx", "src/routes/daily-board.tsx", "src/routes/terms.tsx", "src/routes/friends.tsx", "src/routes/challenges.tsx", "src/routes/settings.tsx", "src/components/profile/ProfilePageHead.tsx", "src/routes/tournament-rules.tsx", "src/routes/customise.tsx", "src/routes/tiers.tsx", "src/routes/daily-archive.tsx"].filter(
    (f) => /window\.history\.length|router\.history\.back\(\)/.test(src(f)) || !/backOrHome/.test(src(f)),
  );
  check(left.length === 0, `every Back that left the app from a link uses backOrHome (${left.join(", ")})`);
  // The real router: a page opened directly has index 0 behind it, a page after a navigation has one.
  const { router: real } = await mount(() => React.createElement("p", null, "x"));
  check(real.history.canGoBack() === false, "a page opened directly has no app page behind it");
}

/* ------------------------------------------------------------------ 2. B6 raw error text */
{
  const { plainFailure, isPlainSentence } = await import("../src/lib/net/failureText");
  const fallback = "Couldn’t make the room. Try again.";
  for (const raw of ["Invariant failed", "Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource.", "TypeError: x is undefined", "Response status 500", "{\"error\":1}", "", "fetch failed"])
    check(plainFailure(new Error(raw), fallback) === fallback, `raw text "${raw}" is never shown`);
  for (const own of ["That room is full (16 players).", "Enter a display name.", "That’s a lot of codes. Give it a few minutes.", "The host removed you from this game. You can join again when they play again."])
    check(plainFailure(new Error(own), fallback) === own, `the server's own sentence "${own}" shows as it is`);
  check(plainFailure(undefined, fallback) === fallback && plainFailure(42, fallback) === fallback && !isPlainSentence(null), "no error at all: the fallback");
  const start = src("src/lib/home/useRoomStart.ts");
  check(/plainFailure\(err, mode === "create" \? "Couldn’t make the room\. Try again\."/.test(start) && !/err instanceof Error \? reasonFrom\(err\.message\)/.test(start), "Create a room and Join show the plain fallback for a raw error");
}

/* ------------------------------------------------------------------ 3. B8 and 4. B9 words */
{
  const { authOutcome } = await import("../src/lib/account/auth");
  const wrong = authOutcome({ code: "otp_expired", message: "Token has expired or is invalid" });
  check(!wrong.ok && !/expired/i.test(wrong.message) && /didn’t work/.test(wrong.message), `a mistyped code does not say it has expired (${wrong.ok ? "" : wrong.message})`);
  check(authOutcome({ code: "otp_expired" }).ok === false && (authOutcome({ message: "Invalid token" }) as { message?: string }).message?.includes("doesn’t match") === true, "an invalid token still says it doesn’t match");
  const flow = src("src/components/account/SignUpFlow.tsx");
  check(!/stay on this phone whoever is signed in/.test(flow) && /belong to the account you sign in to/.test(flow), "the sign-in warning says bests and stars belong to the account");
}

/* ------------------------------------------------------------------ 5. B16 one tab plays a round */
{
  const lease = await import("../src/lib/duel/runLease");
  const { RunLeaseGate } = await import("../src/components/async/RunLeaseGate");
  localStorage.clear();
  const room = "room-a";
  check(!lease.heldElsewhere(room), "no lease: nothing is held elsewhere");
  lease.claimLease(room, "tab-1", 1_000);
  check(lease.heldElsewhere(room, "tab-2", 1_000 + 5_000) && !lease.heldElsewhere(room, "tab-1", 1_000 + 5_000), "a fresh lease blocks another tab, never its own (a reload)");
  check(!lease.heldElsewhere(room, "tab-2", 1_000 + lease.LEASE_FRESH_MS + 1), "a lease nobody renews runs out");
  lease.releaseLease(room, "tab-2");
  check(lease.readLease(room)?.tab === "tab-1", "another tab can't release a lease it doesn't hold");
  lease.releaseLease(room, "tab-1");
  check(lease.readLease(room) === null, "a tab releases its own lease");
  localStorage.setItem(`${lease.LEASE_KEY_PREFIX}bad`, "{not json");
  check(lease.readLease("bad") === null && !lease.heldElsewhere("bad"), "a broken lease is no lease");

  // The gate: free → the round; held elsewhere → the notice; Play here instead → the round, lease taken.
  localStorage.clear();
  const first = await mount(() => React.createElement(RunLeaseGate, { roomId: "daily-room", leave: () => undefined, children: React.createElement("p", { "data-round": "" }, "round") }));
  check(!!$("[data-round]") && !$("[data-run-elsewhere]") && lease.readLease("daily-room")?.tab === lease.TAB_ID, "a free round plays, and this tab holds it");
  await act(async () => first.root.unmount());
  check(lease.readLease("daily-room") === null, "closing the round lets go of it");
  localStorage.setItem(`${lease.LEASE_KEY_PREFIX}daily-room`, JSON.stringify({ tab: "another-tab", at: Date.now() }));
  let left = 0;
  const second = await mount(() => React.createElement(RunLeaseGate, { roomId: "daily-room", leave: () => void left++, children: React.createElement("p", { "data-round": "" }, "round") }));
  check(!$("[data-round]") && !!$("[data-run-elsewhere]") && /another tab/i.test(document.body.textContent ?? ""), "a round held by another tab says so and does not start");
  check(lease.readLease("daily-room")?.tab === "another-tab", "…and takes nothing from the other tab");
  await click($("[data-run-back]"));
  check(left === 1, "Back leaves");
  await click($("[data-run-here]"));
  check(!!$("[data-round]") && lease.readLease("daily-room")?.tab === lease.TAB_ID, "Play here instead takes the round");
  await act(async () => second.root.unmount());
  const daily = src("src/routes/daily.tsx");
  check(/<RunLeaseGate roomId=\{mode\.roomId\}/.test(daily), "the Daily plays its run inside the gate");
}

/* ------------------------------------------------------------------ 6. B12 sign-up keeps its place */
{
  const draft = await import("../src/lib/account/signUpDraft");
  sessionStorage.clear();
  const base = { history: ["email"], mode: "sign-up" as const, email: "a@b.co", username: "Sam_01", colour: 5, dob: { d: "14", m: "3", y: "1998" } };
  draft.writeSignUpDraft({ ...base, step: "inbox" }, 10_000);
  const back = draft.readSignUpDraft(10_000 + 60_000);
  check(back?.step === "inbox" && back.email === "a@b.co" && back.username === "Sam_01" && back.colour === 5 && back.dob.y === "1998" && back.history[0] === "email", "a reload comes back to the step with what was typed");
  check(draft.readSignUpDraft(10_000 + draft.SIGN_UP_DRAFT_MAX_AGE_MS + 1) === null, "a draft older than 30 minutes is not used");
  check(localStorage.getItem(draft.SIGN_UP_DRAFT_KEY) === null && sessionStorage.getItem(draft.SIGN_UP_DRAFT_KEY) !== null, "it lives in this tab's session storage only");
  for (const step of ["welcome", "under13", "signin", "deleting", "nonsense"]) {
    draft.writeSignUpDraft({ ...base, step }, 20_000);
    check(draft.readSignUpDraft(20_000) === null, `"${step}" is not a place to come back to, and clears the draft`);
  }
  sessionStorage.setItem(draft.SIGN_UP_DRAFT_KEY, "{broken");
  check(draft.readSignUpDraft() === null, "a broken draft is no draft");
  draft.writeSignUpDraft({ ...base, step: "username" });
  draft.clearSignUpDraft();
  check(draft.readSignUpDraft() === null, "clearing forgets it");
  const flow = src("src/components/account/SignUpFlow.tsx");
  check(/readSignUpDraft\(\)/.test(flow) && /writeSignUpDraft\(\{ step, history, mode, email, username, colour, dob \}\)/.test(flow) && /clearSignUpDraft\(\);\s*onDoneProp\(\)/.test(flow), "the flow reads, keeps and (on leaving) clears it");
  check(/fixture\.step \|\| incomplete \|\| ageRefusalActive\(\) \? null/.test(flow), "screen fixtures, half-finished sign-ups and age refusals never restore a draft");
}

/* ------------------------------------------------------------------ 7. B2, B5, B13 a failure is not "not found" */
{
  const { LoadFailed } = await import("../src/components/app/LoadFailed");
  let retries = 0;
  const shown = await mount(() => React.createElement(LoadFailed, { title: "Couldn’t load the Daily", body: "Check your signal, then try again.", onRetry: () => void retries++ }));
  check(!!$("[data-load-failed]") && /Couldn’t load the Daily/.test(document.body.textContent ?? "") && /Check your signal/.test(document.body.textContent ?? ""), "LoadFailed says what happened and what to do");
  check(!!$("[data-error-home]") && $("[data-load-retry]")?.textContent === "Try again", "…with Try again and Back home");
  await click($("[data-load-retry]"));
  check(retries === 1, "Try again retries");
  await act(async () => shown.root.unmount());
  const busy = await mount(() => React.createElement(LoadFailed, { title: "t", body: "b", busy: true, onRetry: () => void retries++ }));
  await click($("[data-load-retry]"));
  check(retries === 1 && $("[data-load-retry]")?.textContent === "Trying again", "a retry under way ignores taps");
  await act(async () => busy.root.unmount());

  const daily = src("src/routes/daily.tsx");
  check(/setStatusFailed\(true\)/.test(daily) && /statusFailed \? \(\s*<LoadFailed/.test(daily), "the Daily's first call failing shows LoadFailed, not the skeleton for ever");
  const join = src("src/components/duel/JoinFromLink.tsx");
  check(/catch\(\(\) => !cancelled && setLookupFailed\(true\)\)/.test(join) && !/setPreview\(\{ found: false \}\)/.test(join) && /<LoadFailed/.test(join), "a failed room preview is a failure, not { found: false }");
  const one = src("src/routes/c.$code.tsx");
  check(/info\.limited \? "failed" : "missing"/.test(one) && /setMode\(\{ kind: "failed" \}\)/.test(one) && /<LoadFailed/.test(one), "a failed or refused one-game lookup is a failure, not 'Challenge not found'");
  const chal = src("src/routes/challenge.tsx");
  check(/info\.limited\) return setMode\(\{ kind: "failed" \}\)/.test(chal) && !/info: \{ found: false \} \}\);\s*\}\s*\},/.test(chal), "the friend challenge's failed or refused lookup is a failure too");
  const fns = src("src/lib/duel/challenge.functions.ts");
  check((fns.match(/found: false as const, limited: true as const/g) ?? []).length === 2, "both lookup functions say a refused lookup was refused");
  check(!/\{ found: false as const \};\s*const \{ oneGameInfo \}/.test(fns), "…and not 'not found'");

  // Badges: a failed call is a failure (the page was a skeleton for ever).
  const { Window: _w } = { Window: win };
  void _w;
  const badgesApi = await import("../src/lib/badges/badgesApi");
  const { setAccount } = await import("../src/lib/account/accountApi");
  setAccount({ kind: "account", userId: "u-1", username: "Sam_01", colour: 4, playerNumber: 5, founding: false, country: null, createdAt: "2026-11-11T10:00:00.000Z", status: "active", isUnder18: false, deletion: null, rename: { free: true } } as never, null);
  let syncs = 0;
  const fail = async (): Promise<never> => {
    syncs++;
    throw new Error("harness: failed");
  };
  badgesApi.setBadgesBackend({ sync: fail, setCard: fail, setTitle: fail, markSeen: fail, dailyRecord: fail });
  const { Route: BadgesRoute } = await import("../src/routes/badges");
  const Badges = (BadgesRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
  const page = await mount(() => React.createElement(Badges));
  await settle(120);
  check(syncs >= 1 && !!$("[data-load-failed]") && /Couldn’t load your badges/.test(document.body.textContent ?? ""), "Badges whose call failed says so, with Try again");
  check(!/harness: failed/.test(document.body.textContent ?? ""), "…and never the error's own text");
  const before = syncs;
  await click($("[data-load-retry]"));
  await settle(120);
  check(syncs > before, "Try again asks again");
  await act(async () => page.root.unmount());
  badgesApi.setBadgesBackend(null);
}

/* ------------------------------------------------------------------ 8. B3 terms at the tap */
{
  const { useTermsFirst } = await import("../src/components/beta/useTermsFirst");
  const terms = await import("../src/lib/beta/terms");
  localStorage.clear();
  sessionStorage.clear();
  let ran = 0;
  function Page() {
    const t = useTermsFirst();
    if (t.screen) return t.screen as React.ReactElement;
    return React.createElement("button", { "data-go": "", onClick: () => t.guard(() => void ran++) }, "Join");
  }
  // memory holds an agreement once given in this process: the check works with a device that has not agreed yet.
  const view = await mount(() => React.createElement(Page));
  if (terms.termsAgreed()) check(false, "the check needs a device that has not agreed yet");
  await click($("[data-go]"));
  check(ran === 0 && !!$("[data-terms]") && !!$("[data-terms-agree]") && !!$("[data-terms-decline]"), "a device that has not agreed sees the terms at the tap, with I agree and Not now");
  await click($("[data-terms-decline]"));
  check(ran === 0 && !!$("[data-go]") && !$("[data-terms]") && !terms.termsAgreed(), "Not now puts the page back, runs nothing and agrees to nothing");
  await click($("[data-go]"));
  await click($("[data-terms-agree]"));
  check(ran === 1 && terms.termsAgreed() && !!$("[data-go]"), "I agree agrees once and runs the tap");
  await click($("[data-go]"));
  check(ran === 2 && !$("[data-terms]"), "an agreed device is never asked again");
  await act(async () => view.root.unmount());

  const route = src("src/routes/duel.$code.tsx");
  check(!/TermsGate/.test(route) && /<JoinFromLink roomCode=\{roomCode\} onJoined=\{state\.refresh\} \/>/.test(route), "the room route no longer puts the terms in front of the link page");
  const chal = src("src/routes/challenge.tsx");
  check(!/<TermsGate>/.test(chal) && /terms\.guard\(\(\) => void createNow/.test(chal) && /terms\.guard\(\(\) => void playNow/.test(chal), "the challenge page asks the terms at Make and Play");
  const join = src("src/components/duel/JoinFromLink.tsx");
  check(/terms\.guard\(\(\) => void join\(\)\)/.test(join), "the room link asks the terms at Join, after it knows the room can be joined");
  const dailySrc = src("src/routes/daily.tsx");
  check(/onDecline=\{\(\) => setAskTerms\(false\)\}/.test(dailySrc), "the Daily's terms have Not now too");
}

/* ------------------------------------------------------------------ 9. B4 a failed deal */
{
  const p = src("src/routes/practice.tsx");
  check(/liveFailed = true/.test(p) && /failedOnline\s*\? `Couldn’t get a \$\{name\} game\. Check your signal, then try again\.`/.test(p), "a failed live deal with a connection says it couldn’t get a game");
  check(/setNoticeRetry\(failedOnline \?/.test(p) && /data-practice-notice-retry/.test(p) && /onNoticeRetry=\{noticeRetry\}/.test(p), "…with a Try again on the list's and the game page's notice");
  const at = p.indexOf("failedOnline\n");
  check(at > 0 && at < p.indexOf("games are saved for offline play yet"), "…before 'not saved for offline play' is ever considered");
}

/* ------------------------------------------------------------------ 10. B10 the archive */
{
  const a = src("src/routes/daily-archive.tsx");
  check(/refused && !PLUS_FOR_EVERYONE/.test(a) && /Coming with Joulz Plus/.test(a) && !/Icon name="back" size=\{18\} className="-m-px" \/> Plus/.test(a), "the archive says it is coming with Plus, and its Back isn't labelled Plus");
  check(/backOrHome\(router as never, "\/"\)/.test(a), "…and its Back stays in the app");
  check(/setLoadFailed\(true\)/.test(a) && /<LoadFailed/.test(a), "a failed archive call is a failure, not 'Part of Joulz Plus'");
}

/* ------------------------------------------------------------------ 11. B11 rated play off */
{
  const api = await import("../src/lib/rated/ratedApi");
  check(typeof api.useRatedPlayOpen === "function", "useRatedPlayOpen exists");
  const { RATED_PLAY_FOR_EVERYONE } = await import("../src/config/ratedConfig");
  const lb = src("src/components/leaderboards/LeaderboardScreens.tsx");
  check((lb.match(/useRatedPlayOpen\(\)/g) ?? []).length === 2 && /Ranked play isn’t open yet/.test(lb), "the rating boards and the category boards say rated play isn’t open while it isn't");
  check(/title="No ratings yet"/.test(lb), "the empty board keeps its title (leaderboards-around-ui-check's line)");
  const cb = src("src/components/leaderboards/CompeteBoards.tsx");
  check(/tab === "daily" \|\| ratedOpen \?/.test(cb) && /Ranked play isn’t open yet\./.test(cb), "Compete shows no link to an empty Rating board while rated play is closed");
  const pf = src("src/routes/profile.tsx");
  check(/showRatedWins = ratedOpen \|\| \(rated\?\.played \?\? 0\) > 0/.test(pf) && /data-gauges=\{showRatedWins \? 3 : 2\}/.test(pf), "You shows 'Rated wins' only once rated play is open (or the player has rated matches)");
  check(/\.pf-gauges\[data-gauges="2"\]/.test(src("src/polish-layout/profile.css")), "…and the two gauges that are left share the row");
  if (RATED_PLAY_FOR_EVERYONE !== false) console.log("note: rated play is on for everyone; the closed-state words are not drawn");
}

/* ------------------------------------------------------------------ 12. B14 Back during a practice round */
{
  const p = src("src/routes/practice.tsx");
  check(/if \(before && !search\.page && \(stage === "loading" \|\| stage === "intro" \|\| stage === "puzzle"\)\) \{\s*stopWarning10\(\);\s*cancelIntro\(\);/.test(p), "the address leaving the game's page ends a round in its intro or play");
  check(/if \(introCancelled\.current\) return;\s*setPuzzle\(made\.puzzle as PuzzleData\)/.test(p), "…and a deal that arrives afterwards doesn't bring it back");
}

/* ------------------------------------------------------------------ 13. B17 the worker's offline page */
{
  const sw = src("src/lib/offline/sw.template.js");
  // Changed 25 Dec 2026 (Joe's standing rule): it reloads once the server itself answers, not on the phone's word that it is online, and since
  // #932 the same question is also asked every 5 s; before: location.reload() at once.
  check(/function back\(\)\{fetch\("\/sw\.js",\{method:"HEAD",cache:"no-store"\}\)\.then\(function\(r\)\{if\(r\.ok\)location\.reload\(\)\}\)[^\n]*addEventListener\("online",back\)/.test(sw), "the offline page reloads when the signal returns");
  check(/offlinePage\(path\)/.test(sw) && /const onPractice = path === "\/practice"/.test(sw), "Practice's own offline page differs from the others");
  // Run the page builder as the worker would and read what it says.
  const build = new Function("path", `const Response = class { constructor(body, init) { this.body = body; this.init = init; } };\n${sw.slice(sw.indexOf("function offlinePage(path)"))}\nreturn offlinePage(path);`);
  const other = (build("/daily") as { body: string }).body;
  const practice = (build("/practice") as { body: string }).body;
  check(/data-offline-practice/.test(other) && /Go to Practice/.test(other), "an online-only page still offers Go to Practice (offline-check's button)");
  check(!/data-offline-practice/.test(practice) && !/Go to Practice/.test(practice) && /data-offline-retry/.test(practice) && /Try again/.test(practice), "Practice's own page offers Try again, not a link to itself");
  check(!/You're/.test(other + practice) && /You’re offline/.test(other + practice), "the page uses the curly apostrophe (DESIGN.md)");
}

check(consoleErrors.length === 0, `no console errors (${consoleErrors.slice(0, 2).join(" | ")})`);
console.error = origError;
console.log(`journeys-fixes-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
