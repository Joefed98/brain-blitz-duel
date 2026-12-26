# The welcome: every existing check line changed, before and after

Red lines (`-`) are before, green lines (`+`) are after, taken from the diff with `claude/gameplay-batch-dec22`. No limit or
threshold was changed. New files (`scripts/welcome-check.ts`, `scripts/screens/welcome.ts`) are not listed here.

## `scripts/first-impressions-check.tsx`

Parts 2 to 4 tested the three swipeable screens, which are gone. They now hold the rules of who gets the welcome.

```diff
@@ -2 +2 @@
- * first-impressions-check (wave 1, first impressions, 10 Nov 2026; happy-dom, ~2 s): the onboarding's rules,
+ * first-impressions-check (wave 1, first impressions, 10 Nov 2026; happy-dom, ~2 s): the welcome's rules,
@@ -6,8 +6,7 @@
- *  2. The first-open onboarding is off by default (FIRST_OPEN_ONBOARDING false): a brand-new phone's first open
- *     shows nothing and nothing is written to the phone.
- *  3. Switched on (a check's own page, window.__DUELZ_FIRST_OPEN__): a brand-new phone's first open on a tab
- *     page shows it; a first open through a room, challenge or daily link, or a shared link, doesn't and never
- *     will; a phone that opened the app before (the first-time intro's flag) never sees it.
- *  4. The screens (src/components/app/FirstOpen.tsx): three, Skip on every one, Next and a swipe step through,
- *     the last has Play my first match and Play with friends instead; no field asks for anything; Skip on
- *     any screen, or finishing either way, remembers it, and it never shows again.
+ *  2. The first-time welcome's rules (src/lib/firstOpen.ts; docs/welcome.md), for the front door: a device with no history
+ *     here is owed it; switched off, under automation, or for a device that knows this app in any way (Home opened, a game
+ *     played, a name, an account, a player session) nothing shows, and it never does later.
+ *  3. Links: a first open through any address that points somewhere (a room, an invite, a challenge, the Daily, a game, a
+ *     shared ?ref=) goes there and that device never sees the welcome; advertising tags on the front door change nothing. With
+ *     no connection it is still owed; once a game is dealt it is over. The keys it reads by name are the app's own.
+ *  4. Nothing is left of the onboarding it replaced, and its screens load only on the open that shows them.
@@ -20 +19 @@
-import { readFileSync } from "node:fs";
+import { existsSync, readFileSync } from "node:fs";
@@ -62 +61 @@
-const { FIRST_OPEN_ONBOARDING } = await import("../src/config/betaConfig");
+const { FIRST_GAME_ON_OPEN } = await import("../src/config/betaConfig");
@@ -70 +69 @@
-  (window as unknown as { __DUELZ_FIRST_OPEN__?: boolean }).__DUELZ_FIRST_OPEN__ = on;
+  (window as unknown as { __DUELZ_FIRST_GAME__?: boolean }).__DUELZ_FIRST_GAME__ = on;
@@ -77,9 +76 @@
-/* ------------------------------------------------------------------ 2. off by default */
-check(FIRST_OPEN_ONBOARDING === false, "the onboarding's switch is off (FIRST_OPEN_ONBOARDING false until wave 3)");
-fresh();
-setOn(undefined);
-check(firstOpen.firstOpenOn() === false, "off: firstOpenOn() is false without a check's override");
-for (const path of ["/", "/practice", "/profile", "/duel/ABCD"]) {
-  check(firstOpen.decideFirstOpen(at(path)) === false, `off: a brand-new phone's first open on ${path} shows nothing`);
-}
-check(localStorage.length === 0 && sessionStorage.length === 0, "off: nothing is written to the phone");
+/* ------------------------------------------------------------------ 2. who sees it, at the front door */
@@ -87,9 +78,13 @@
-check(
-  /lazy\(\(\) => import\("\.\.\/components\/app\/FirstOpen"\)\)/.test(rootSource) && !/^import .*components\/app\/FirstOpen/m.test(rootSource),
-  "the screens are loaded only on the open that shows them (a lazy import in the root)",
-);
-
-/* ------------------------------------------------------------------ 3. the rules, switched on */
-// The module keeps a memory copy once marked (storage-blocked phones), so each case runs in a fresh import.
-let fresher = 0;
-const decideFresh = async (path: string, before?: () => void) => {
+const { ACCOUNT_CACHE_KEY } = await import("../src/lib/account/accountApi");
+const { setStoredName, getStoredName } = await import("../src/lib/duel/session");
+const { notePracticePlayed } = await import("../src/lib/duel/practiceRecent");
+const automated = (on: boolean) => Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: on });
+const online = (on: boolean) => Object.defineProperty(win.navigator, "onLine", { configurable: true, value: on });
+// The module remembers what it decided (a phone with storage blocked), so each open runs in a fresh copy.
+let opens = 0;
+const open = async (path: string) => {
+  const mod = (await import(`../src/lib/firstOpen.ts?case=${++opens}`)) as typeof firstOpen;
+  return { shows: mod.decideWelcome(at(path)), mod };
+};
+/** A new device opens the app at `path`, then its own front door again. */
+const first = async (path: string, before?: () => void) => {
@@ -98,2 +93,2 @@
-  const mod = (await import(`../src/lib/firstOpen.ts?case=${++fresher}`)) as typeof firstOpen;
-  return { shows: mod.decideFirstOpen(at(path)), mod };
+  const one = await open(path);
+  return { shows: one.shows, mod: one.mod, later: (await open("/")).shows };
@@ -101,14 +95,0 @@
-setOn(true);
-for (const path of ["/", "/practice", "/tournaments", "/profile"]) {
-  const { shows } = await decideFresh(path);
-  check(shows, `on: a brand-new phone's first open on ${path} shows it`);
-}
-for (const path of ["/duel/ABCD", "/challenge?code=K7QM2X", "/daily?kind=puzzle", "/?ref=share&room=ABCD", "/terms"]) {
-  const { shows, mod } = await decideFresh(path);
-  check(!shows, `on: a first open through ${path} doesn't show it`);
-  check(mod.firstOpenSeen() && mod.decideFirstOpen(at("/")) === false, `on: after a first open through ${path}, Play never shows it`);
-}
-{
-  const { shows, mod } = await decideFresh("/", () => localStorage.setItem(ONBOARDING_KEY, "1"));
-  check(!shows && mod.decideFirstOpen(at("/")) === false, "on: a phone that opened the app before the switch never sees it");
-}
@@ -116,6 +97,10 @@
-/* ------------------------------------------------------------------ 4. the screens */
-const { FirstOpen } = await import("../src/components/app/FirstOpen");
-const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
-const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
-const click = async (el: HTMLElement | null) => act(async () => void el?.click());
-const current = () => Number($("[data-first-open-screen]:not([aria-hidden='true'])")?.getAttribute("data-first-open-screen") ?? 0);
+check(FIRST_GAME_ON_OPEN === true, "the welcome is switched on (FIRST_GAME_ON_OPEN)");
+setOn(undefined);
+fresh();
+check(!(await open("/")).shows && localStorage.length === 0 && sessionStorage.length === 0, "an automated browser sees nothing and nothing is written");
+automated(false);
+check((await first("/")).shows, "a device with no history here sees it, with no check's override");
+setOn(false);
+fresh();
+check(!(await open("/")).shows && localStorage.length === 0, "switched off: nothing shows and nothing is written");
+setOn(undefined);
@@ -123,21 +108,9 @@
-async function mount(): Promise<{ calls: string[]; unmount: () => Promise<void> }> {
-  const calls: string[] = [];
-  const host = document.createElement("div");
-  document.body.appendChild(host);
-  const root = createRoot(host as unknown as HTMLElement);
-  await act(async () => {
-    root.render(
-      React.createElement(FirstOpen, {
-        onDone: () => calls.push("done"),
-        onPlay: () => calls.push("play"),
-        onFriends: () => calls.push("friends"),
-      }),
-    );
-  });
-  return {
-    calls,
-    unmount: async () => {
-      await act(async () => root.unmount());
-      host.remove();
-    },
-  };
+const KNOWN: [string, () => void][] = [
+  ["opened Home before", () => localStorage.setItem(ONBOARDING_KEY, "1")],
+  ["kept a name", () => setStoredName("Swift Volt 48")],
+  ["has an account here", () => localStorage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify({ kind: "account" }))],
+  ["has a player session", () => localStorage.setItem("sb-abc-auth-token", "{}")],
+];
+for (const [what, before] of KNOWN) {
+  const { shows, later } = await first("/", before);
+  check(!shows && !later, `a device that ${what} never sees it`);
@@ -144,0 +118,4 @@
+fresh();
+setStoredName("Swift Volt 48");
+check(getStoredName() === "Swift Volt 48" && localStorage.getItem("duelz_display_name") === "Swift Volt 48", "the name's key, read by name in firstOpen.ts, is session.ts's own");
+check(ACCOUNT_CACHE_KEY === "duelz-account:v1", "the account card's key, read by name in firstOpen.ts, is accountApi.ts's own");
@@ -146,26 +123,5 @@
-// Stepping through: Skip on every screen, Next on the first two, the two ways to play on the last.
-{
-  const { mod } = await decideFresh("/");
-  void mod;
-  const m = await mount();
-  check($$("[data-first-open-screen]").length === 3, "three screens");
-  check($$("[data-first-open] input, [data-first-open] textarea, [data-first-open] select").length === 0, "no field asks for an account or anything personal");
-  check(/Live puzzles and games against real people/.test($("[data-first-open-screen='1']")?.textContent ?? ""), "screen 1 is O1's hello");
-  check(/How it works/.test($("[data-first-open-screen='2']")?.textContent ?? ""), "screen 2 is O2's how it works");
-  check(/Ready for your first match\?/.test($("[data-first-open-screen='3']")?.textContent ?? ""), "screen 3 is O3's first match");
-  for (let i = 1; i <= 3; i++) {
-    check(current() === i, `screen ${i} is the one shown`);
-    check(!!$("[data-first-open-skip]") && /Skip/.test($("[data-first-open-skip]")!.textContent ?? ""), `Skip on screen ${i}`);
-    if (i < 3) {
-      check(!!$("[data-first-open-next]") && !$("[data-first-open-play]"), `Next on screen ${i}`);
-      await click($("[data-first-open-next]"));
-    }
-  }
-  check(!!$("[data-first-open-play]") && /Play my first match/.test($("[data-first-open-play]")!.textContent ?? ""), "the last screen's gold button: Play my first match");
-  check(/Play with friends instead/.test($("[data-first-open-friends]")?.textContent ?? ""), "the last screen's quiet way: Play with friends instead");
-  check(localStorage.getItem(firstOpen.FIRST_OPEN_KEY) === null, "not remembered until Skip or finishing");
-  await click($("[data-first-open-play]"));
-  check(m.calls.join() === "done,play", "Play my first match closes it and starts playing");
-  check(localStorage.getItem(firstOpen.FIRST_OPEN_KEY) === "1", "finishing is remembered on the phone");
-  check(firstOpen.decideFirstOpen(at("/")) === false, "after finishing, it never shows again");
-  await m.unmount();
+/* ------------------------------------------------------------------ 3. links, no connection, once */
+for (const path of ["/duel/ABCD", "/c/K7QM2X", "/challenge?code=K7QM2X", "/daily?kind=puzzle", "/practice?game=numhunt", "/practice", "/?ref=share&room=ABCD", "/?ref=share", "/tournaments", "/account", "/terms"]) {
+  const { shows, later } = await first(path);
+  check(!shows, `a first open through ${path} goes where it points`);
+  check(!later, `after a first open through ${path}, the front door never shows it`);
@@ -173 +129 @@
-// A swipe, either way.
+check((await first("/?utm_source=a&gclid=b&fbclid=c")).shows, "an advert's tags on the front door change nothing");
@@ -174,0 +131 @@
+  online(false);
@@ -176,17 +133,3 @@
-  const m = await mount();
-  const track = $("[data-first-open-track]")!;
-  const swipe = async (from: number, to: number) =>
-    act(async () => {
-      track.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: from, clientY: 300, pointerId: 1, pointerType: "touch" }) as never);
-      track.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: (from + to) / 2, clientY: 302, pointerId: 1, pointerType: "touch" }) as never);
-      track.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: to, clientY: 304, pointerId: 1, pointerType: "touch" }) as never);
-    });
-  await swipe(300, 120);
-  check(current() === 2, "a swipe left turns to the next screen");
-  await swipe(300, 120);
-  check(current() === 3, "a second swipe reaches the last screen");
-  await swipe(120, 300);
-  check(current() === 2, "a swipe right goes back");
-  await click($("[data-first-open-friends]"));
-  check(m.calls.length === 0, "the friends button isn't on screen 2");
-  await m.unmount();
+  check(!(await open("/")).shows, "with no connection the app opens as it always has");
+  online(true);
+  check((await open("/")).shows, "and the welcome is still owed to the next open with one");
@@ -194,14 +137,7 @@
-// Skip on each screen remembers it.
-for (let skipOn = 1; skipOn <= 3; skipOn++) {
-  fresh();
-  const mod = (await import(`../src/lib/firstOpen.ts?skip=${skipOn}`)) as typeof firstOpen;
-  check(mod.decideFirstOpen(at("/")) === true, `skip on ${skipOn}: a brand-new phone would see it`);
-  const m = await mount();
-  for (let i = 1; i < skipOn; i++) await click($("[data-first-open-next]"));
-  check(current() === skipOn, `skip on ${skipOn}: on screen ${skipOn}`);
-  await click($("[data-first-open-skip]"));
-  check(m.calls.join() === "done", `Skip on screen ${skipOn} closes it`);
-  check(localStorage.getItem(mod.FIRST_OPEN_KEY) === "1", `Skip on screen ${skipOn} is remembered on the phone`);
-  const later = (await import(`../src/lib/firstOpen.ts?later=${skipOn}`)) as typeof firstOpen;
-  check(later.decideFirstOpen(at("/")) === false, `after Skip on screen ${skipOn}, the next open doesn't show it`);
-  await m.unmount();
+{
+  const { shows, mod } = await first("/");
+  check(shows && mod.welcomeOwed(), "shown and owed until a game is dealt");
+  check((await open("/")).shows, "closed on the choice: the next open shows it again");
+  check((await open("/practice?first=1")).shows, "a reload on the choice's own address shows it again");
+  mod.markWelcomeDone();
+  check(!mod.welcomeOwed() && !(await open("/")).shows && !(await open("/practice?first=1")).shows, "once a game has been dealt it never shows again");
@@ -209 +145,19 @@
-setOn(undefined);
+{
+  const { shows } = await first("/practice?first=1");
+  check(!shows, "the choice's address on its own shows nothing to a device that isn't owed it");
+}
+{
+  // Last: the games played are remembered in memory too, for the rest of this run.
+  const { shows, later } = await first("/", () => notePracticePlayed("numhunt"));
+  check(!shows && !later, "a device that played a practice game never sees it");
+}
+automated(true);
+
+/* ------------------------------------------------------------------ 4. what it replaced */
+for (const gone of ["src/components/app/FirstOpen.tsx", "src/polish-layout/first-open.css", "src/components/games/FirstGameWin.tsx"]) check(!existsSync(gone), `${gone} is gone with the onboarding the welcome replaced`);
+check(
+  /import\("\.\.\/components\/welcome\/welcomeScreens"\)/.test(rootSource) && !/^import .*components\/welcome/m.test(rootSource),
+  "the welcome's screens are loaded only on the open that shows them (a dynamic import in the root)",
+);
+const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
+const click = async (el: HTMLElement | null) => act(async () => void el?.click());
@@ -280 +234 @@
-  `PASS: ${checks} checks: Captain Joulz's pictures are the approved art; the first-open onboarding is off by default and writes nothing; switched on it shows once on a brand-new phone's first open on a tab page (never through a link or on a phone that opened the app before), three screens with Skip on each, Next and swipes, Play my first match and Play with friends instead, no personal fields, remembered after Skip or finishing; the error boundary shows "That one’s on us" with Refresh and Back home and records error_shown with a short code, never the error's text`,
+  `PASS: ${checks} checks: Captain Joulz's pictures are the approved art; the first-time welcome is on, for a device with no history here at the app's own front door and nobody else, once; every link lands where it points; with no connection it waits; nothing is left of the onboarding it replaced; the error boundary shows "That one’s on us" with Refresh and Back home and records error_shown with a short code, never the error's text`,
```

## `scripts/first-impressions-screens-check.ts`

The three swipeable screens and their Skip and fit lines went with the screens. welcome-check draws what replaced them.

```diff
@@ -3 +3 @@
- * new empty and error state, and the first-open onboarding's three screens, drawn through the shared screen
+ * new empty and error state, drawn through the shared screen
@@ -7,2 +7,2 @@
- *  - the screen's own state is drawn (the empty cards, the not-found, offline and error screens, the
- *    onboarding's screen n) with Captain Joulz's picture loaded inside the screen's width;
+ *  - the screen's own state is drawn (the empty cards, the not-found, offline and error screens)
+ *    with Captain Joulz's picture loaded inside the screen's width;
@@ -10,3 +10,3 @@
- *  - on a whole-screen state (not-found, offline, error, onboarding) the title and every action are on screen
- *    with no scrolling, not under the tab bar or the home bar, and actually reachable by a tap;
- *  - the onboarding's Skip is on screen on each of its three screens.
+ *  - on a whole-screen state (not-found, offline, error) the title and every action are on screen
+ *    with no scrolling, not under the tab bar or the home bar, and actually reachable by a tap.
+ * The first-time welcome, which took the onboarding's place on 25 Dec 2026, has its own check (scripts/welcome-check.ts).
@@ -44,3 +43,0 @@
-  "first open, screen 1": { selectors: ["[data-first-open-screen='1']", "[data-first-open-next]"], whole: true, captains: 1 },
-  "first open, screen 2": { selectors: ["[data-first-open-screen='2']", "[data-first-open-next]"], whole: true, captains: 0 },
-  "first open, screen 3": { selectors: ["[data-first-open-screen='3']", "[data-first-open-play]", "[data-first-open-friends]"], whole: true, captains: 1 },
@@ -108 +105 @@
-            const buttons = [...document.querySelectorAll("[data-empty-state] button, [data-empty-state] a, [data-first-open] button")].filter(shown);
+            const buttons = [...document.querySelectorAll("[data-empty-state] button, [data-empty-state] a")].filter(shown);
@@ -143 +140 @@
-            wholeSel: screen.mode === "firstopen" ? "[data-first-open]" : (want.selectors[0] ?? "body"),
+            wholeSel: want.selectors[0] ?? "body",
@@ -155,15 +151,0 @@
-        if (screen.mode === "firstopen") {
-          check(await page.locator("[data-first-open-skip]").isVisible(), `${where}: Skip on screen`);
-          // The screen fits its space: nothing in it clipped by the swipe track.
-          const clipped = await page.evaluate(() => {
-            const track = document.querySelector("[data-first-open-track]")!.getBoundingClientRect();
-            const current = document.querySelector("[data-first-open-screen]:not([aria-hidden='true'])")!;
-            return [...current.querySelectorAll("*")]
-              .filter((el) => {
-                const r = el.getBoundingClientRect();
-                return r.width > 0 && r.height > 0 && (r.top < track.top - 0.5 || r.bottom > track.bottom + 0.5);
-              })
-              .map((el) => (el.textContent ?? el.tagName).trim().slice(0, 24));
-          });
-          check(clipped.length === 0, `${where}: the whole screen fits without scrolling (${clipped.slice(0, 3).join(" | ")})`);
-        }
```

## `scripts/practice-flow-check.ts`

The first-game case opened a game with `&first=1`. It now goes through the welcome. Same assertion, same words.

```diff
@@ -21,0 +22 @@
+import { go, makeMove, newPhone, pick, toChoice } from "./round-flow/welcome";
@@ -223,3 +224,8 @@
-    const f = await phone("/practice?game=numhunt&first=1", o);
-    await f.page.waitForFunction(() => (window as never as { __flow: { frames: FlowFrame[] } }).__flow.frames.at(-1)?.takesInput === true, undefined, { timeout: 60_000 });
-    const frames = await flowFrames(f.page);
+    // A brand new phone's first game (the welcome, docs/welcome.md): its lesson's Go is all that starts it.
+    const f = await newPhone(browser, { width: o.width, height: o.height, reducedMotion: Boolean(o.reducedMotion) });
+    await toChoice(f, origin);
+    await pick(f, "puzzle");
+    await makeMove(f, "puzzle");
+    await go(f);
+    await f.waitForFunction(() => (window as never as { __flow: { frames: FlowFrame[] } }).__flow.frames.at(-1)?.takesInput === true, undefined, { timeout: 60_000 });
+    const frames = await flowFrames(f);
@@ -227 +233 @@
-    await f.context.close();
+    await f.context().close();
```

## `scripts/moments-group3-check.ts`

The swipe sound's one place moved with the file.

```diff
@@ -46 +46 @@
-  "moment.onboarding.swipe": ["src/components/app/FirstOpen.tsx"],
+  "moment.onboarding.swipe": ["src/components/welcome/useWelcome.tsx"],
```

## `scripts/security-hardening-check.ts`

The stand-in used as the example was the removed one.

```diff
@@ -322,3 +322,3 @@
-  const page = { __DUELZ_BETA_CONFIG__: { TALLY_URL: "https://example.test" }, __DUELZ_FIRST_OPEN__: true };
-  check(prodFn(page)("__DUELZ_BETA_CONFIG__") === undefined && prodFn(page)("__DUELZ_FIRST_OPEN__") === undefined, "6: built for production, a page's stand-ins are ignored");
-  check(devFn(page)("__DUELZ_FIRST_OPEN__") === true, "6: on a dev server the checks' stand-ins still work");
+  const page = { __DUELZ_BETA_CONFIG__: { TALLY_URL: "https://example.test" }, __DUELZ_FIRST_GAME__: true };
+  check(prodFn(page)("__DUELZ_BETA_CONFIG__") === undefined && prodFn(page)("__DUELZ_FIRST_GAME__") === undefined, "6: built for production, a page's stand-ins are ignored");
+  check(devFn(page)("__DUELZ_FIRST_GAME__") === true, "6: on a dev server the checks' stand-ins still work");
```

## `scripts/theme-screens.ts`

The three removed screens leave the drawn list. The welcome's nine are in `scripts/screens/welcome.ts`.

```diff
@@ -223 +223 @@
-  mode: "home" | "practice" | "tournaments" | "profile" | "room" | "daily" | "challenge" | "terms" | "notfound" | "error" | "firstopen" | "account" | "saveprogress" | "friends" | "customise" | "rated" | "leaderboards" | "dailyboard" | "pass" | "more" | "launch" | "components" | "shop" | "badges" | "card" | "challenges" | "tournament" | "tournamentrules" | "dailyarchive" | "play" | "rooms" | "settings" | "onboarding" | "onegame" | "practicereveal" | "career";
+  mode: "home" | "practice" | "tournaments" | "profile" | "room" | "daily" | "challenge" | "terms" | "notfound" | "error" | "welcome" | "account" | "saveprogress" | "friends" | "customise" | "rated" | "leaderboards" | "dailyboard" | "pass" | "more" | "launch" | "components" | "shop" | "badges" | "card" | "challenges" | "tournament" | "tournamentrules" | "dailyarchive" | "play" | "rooms" | "settings" | "onboarding" | "onegame" | "practicereveal" | "career";
@@ -338,2 +338,2 @@
- * the not-found screens, the offline screen, the error boundary and the first-open onboarding's three screens
- * (off until wave 3; drawn here directly). Appended last, so every earlier screen keeps its place in the parts.
+ * the not-found screens, the offline screen and the error boundary (the first-open onboarding's three screens went with
+ * it, 25 Dec 2026: the welcome's own are scripts/screens/welcome.ts). Appended last, so every earlier screen keeps its place in the parts.
@@ -517,11 +516,0 @@
-  ...[1, 2, 3].map(
-    (n): ThemeScreen => ({
-      name: `first open, screen ${n}`,
-      mode: "firstopen",
-      plain: true,
-      go: async (page) => {
-        for (let i = 1; i < n; i++) await page.locator("[data-first-open-next]").click();
-        await page.waitForTimeout(450);
-      },
-    }),
-  ),
```

## `scripts/safe-area-harness.tsx`

Draws the welcome's screens in place of the removed ones.

```diff
@@ -14 +14 @@
-import { useEffect, useState, useSyncExternalStore } from "react";
+import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
@@ -47 +47,2 @@
-import { FirstOpen } from "@/components/app/FirstOpen";
+import { WelcomeChoice, WelcomeName, WelcomeNext, WelcomeTry } from "@/components/welcome/welcomeParts";
+import { welcomeAscend } from "./screens/welcome-fixture";
@@ -824 +825 @@
-// Wave 1's root screens (src/components/app/AppErrorScreen.tsx, FirstOpen.tsx), drawn as the root route draws them.
+// Wave 1's root screens (src/components/app/AppErrorScreen.tsx, welcome/), drawn as the root route draws them.
@@ -846 +847,22 @@
-  firstopen: () => <FirstOpen onDone={() => undefined} onPlay={() => undefined} onFriends={() => undefined} />,
+  // The first-time welcome (scripts/screens/welcome.ts): each of its screens as Practice draws it (welcome/useWelcome.tsx).
+  welcome: () => {
+    const w = (window as unknown as { __harnessWelcome: { screen: string; cards?: ("ranked" | "friends" | "daily")[]; player?: string } }).__harnessWelcome;
+    const nothing = () => undefined;
+    if (w.screen.startsWith("try-")) {
+      const arcade = w.screen === "try-arcade";
+      return (
+        <Suspense fallback={null}>
+          <WelcomeTry kind={arcade ? "arcade" : "puzzle"} puzzle={(arcade ? { type: "blockfall", level: "easy", seed: 1, blockfallRev: 6 } : welcomeAscend()) as never} onGo={nothing} />
+        </Suspense>
+      );
+    }
+    if (w.screen === "name")
+      return (
+        <PhoneShell bare slate>
+          <WelcomeName score={197} onKeep={nothing} />
+        </PhoneShell>
+      );
+    if (w.screen === "next") return <WelcomeNext name={w.player ?? ""} cards={w.cards ?? ["friends"]} onOpen={nothing} onHome={nothing} />;
+    const slow = w.screen === "slow";
+    return <WelcomeChoice loading={slow ? "puzzle" : null} notice={slow ? "Couldn’t get your game. Check your signal, then try again." : null} onPick={nothing} onAgain={nothing} onSignIn={nothing} onDrawn={nothing} />;
+  },
```

## `scripts/shots/desktop-pages-audit.ts`

A screenshot tool's list: the removed screen's name.

```diff
@@ -27 +27 @@
-  "customise, games", "rated, home", "rated, searching", "rated, vs live", "rated, result won", "account, sign in", "first open, screen 1", "tournaments",
+  "customise, games", "rated, home", "rated, searching", "rated, vs live", "rated, result won", "account, sign in", "welcome: puzzle or arcade", "tournaments",
```

## `.github/ci/shards.ts`

The new welcome-check, in thirds, at the end of three browser shards.

```diff
@@ -165 +165 @@
-  play15: ["arcade-room-practice-check.ts@1/3", "fission-repeat-check.ts", "app-shell-check.ts", "demo-intro-check.ts@6/6", "practice-flow-check.ts@1/5", "practice-flow-check.ts@4/5", "room-go-check.ts@1/3"],
+  play15: ["arcade-room-practice-check.ts@1/3", "fission-repeat-check.ts", "app-shell-check.ts", "demo-intro-check.ts@6/6", "practice-flow-check.ts@1/5", "practice-flow-check.ts@4/5", "room-go-check.ts@1/3", "welcome-check.ts@1/3"],
@@ -172 +172 @@
-  play17: ["share-check.ts", "number-demos-check.ts@1/2", "goal-line-check.ts@1/3", "goal-line-check.ts@2/3", "goal-line-check.ts@3/3", "countdown-frames-check.ts@9/12", "practice-flow-check.ts@3/5", "room-go-check.ts@3/3"],
+  play17: ["share-check.ts", "number-demos-check.ts@1/2", "goal-line-check.ts@1/3", "goal-line-check.ts@2/3", "goal-line-check.ts@3/3", "countdown-frames-check.ts@9/12", "practice-flow-check.ts@3/5", "room-go-check.ts@3/3", "welcome-check.ts@2/3"],
@@ -185 +185 @@
-  play20: ["offline-check.ts", "arcade-device-bottom-check.ts@5/8", "number-demos-check.ts@2/2", "practice-flow-check.ts@2/5", "practice-flow-check.ts@5/5", "room-go-check.ts@2/3"],
+  play20: ["offline-check.ts", "arcade-device-bottom-check.ts@5/8", "number-demos-check.ts@2/2", "practice-flow-check.ts@2/5", "practice-flow-check.ts@5/5", "room-go-check.ts@2/3", "welcome-check.ts@3/3"],
```
