/**
 * coin-balance-check (the whole-app audit of 26 Dec 2026, finding 1; happy-dom, no browser, ~5 s): one coin balance on the phone.
 *
 * After a paid tournament entry the rail and the Shop kept the old balance until a reload. This puts the header's
 * counter, the rail's and the Shop (or an event's page) on screen together, against a stand-in server that holds the
 * only true balance, and moves coins every way the app has:
 *
 *  1. a tournament entry paid in coins (tapped on the event's page), one refused, one whose answer is lost;
 *  2. an event called off (the entry given back) and one finished (a prize), seen on its page;
 *  3. the Shop: opening it, an item, a refused buy, a set, a test pack, a lost answer; its own "Get coins" follows too;
 *  4. a pass reward, the premium track, Joulz Plus and its due months, a practice challenge (online and synced), the
 *     badges' sync; the coins paid while the phone wasn't looking (a page opened a minute later);
 *  5. a slow old reading never undoes a newer one, a failed one keeps what is shown, another account starts from nothing.
 *
 * Every time: both counters show the server's balance with no reload. And every reason the ledger knows
 * (public.economy_reasons in the migrations) is named below with how the phone hears of it, so a new way to spend or earn
 * fails here until it says so. Stars aren't a balance the player spends: they have one shared copy too
 * (src/lib/practice/useProgress.ts), and part 6 proves a run's star reaches every reader at once.
 *
 *   bun scripts/coin-balance-check.tsx
 */
import { readdirSync, readFileSync } from "node:fs";

import { mock } from "bun:test";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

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
Object.assign(window as unknown as Record<string, unknown>, { __DUELZ_SHOP_TAB__: true, __DUELZ_ALLOW_CHALLENGES__: true, __DUELZ_IDENTITY_EVENTS__: [] });

const consoleErrors: string[] = [];
console.error = (...args: unknown[]) => {
  const text = args.map(String).join(" ");
  if (!/not wrapped in act|ReactDOMTestUtils|useLayoutEffect does nothing/.test(text)) consoleErrors.push(text.slice(0, 300));
};

/* ------------------------------------------------------------------ the stand-in server: the one true balance */
const server = { balance: 1250, shopOpens: 0, lost: false, refuse: false, paidChallenges: 0, member: false, badges: [] as string[], holdWallet: null as Promise<void> | null, walletFails: false, walletReads: 0 };
const { shopS10Fixture } = await import("./screens/shop-s10-fixture");
const fixture = shopS10Fixture({ slots: {} });
const move = (by: number) => {
  server.balance += by;
  if (server.lost) throw new Error("the answer never came");
};
const buy = async (price: number) => {
  if (server.refuse) return { ok: false, reason: "insufficient", message: "Not enough coins.", balance: server.balance };
  move(-price);
  return { ok: true, status: "purchased", balance: server.balance };
};
const src = (path: string) => `${process.cwd()}/src/${path}`;
mock.module(src("lib/shop/shop.functions.ts"), () => ({
  getShopFn: async () => {
    server.shopOpens++;
    return { ...fixture.view, balance: server.balance };
  },
  buyItemFn: () => buy(100),
  buyBundleFn: () => buy(200),
  testPackFn: async () => {
    move(500);
    return { ok: true, status: "credited", balance: server.balance };
  },
  wishlistFn: async () => ({ ok: true, wished: true }),
  shopStatusFn: async () => ({ open: true, tester: true, back: [], day: null }),
}));
mock.module(src("lib/pass/pass.functions.ts"), () => ({
  claimPassRewardFn: async () => {
    move(50);
    return { ok: true, view: { open: true } };
  },
  testPremiumFn: async () => {
    move(25);
    return { ok: true, view: { open: true } };
  },
}));
mock.module(src("lib/challenges/challenges.functions.ts"), () => ({
  getMyChallengesFn: async () => ({ account: true, rows: Array.from({ length: server.paidChallenges }, (_, i) => ({ id: `lights.c${i}`, best: 1, done: true, doneAt: null, coins: 100, paid: true })) }),
}));

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } = await import("@tanstack/react-router");
const { setAccount } = await import("../src/lib/account/accountApi");
const { setIdentityBackend } = await import("../src/lib/identity/backend");
const identity = await import("../src/lib/identity/identityApi");
const { CoinCounter, COINS_KEY } = await import("../src/components/app/CoinCounter");
const { ShopFront } = await import("../src/components/shop/ShopFront");
const { TournamentEventScreen } = await import("../src/components/tournaments/TournamentEvent");
const { setTournamentsBackend } = await import("../src/lib/tournaments/tournamentsApi");
const { setBadgesBackend, refreshBadges } = await import("../src/lib/badges/badgesApi");
const shop = await import("../src/lib/shop/shopApi");
const pass = await import("../src/lib/pass/passApi");
const plus = await import("../src/lib/plus/plusApi");
const challenges = await import("../src/lib/challenges/challengesClient");
const rules = await import("../src/lib/tournaments/rules");
type EventView = import("../src/lib/tournaments/types").TournamentEventView;

const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const settle = async (ms = 25) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const run = async (work: () => unknown) => {
  await act(async () => void (await work()));
  await settle();
};
const shownAt = (place: "header" | "rail") => $(`[data-coin-counter='${place}'] .jz-coins-value`)?.textContent ?? null;
const agree = (what: string) => {
  const want = server.balance.toLocaleString("en-GB");
  check(shownAt("header") === want && shownAt("rail") === want, `${what}: every counter shows ${want} (header ${shownAt("header")}, rail ${shownAt("rail")})`);
};

setIdentityBackend({
  getCatalogue: async () => [],
  getMyWallet: async () => {
    server.walletReads++;
    const coins = server.balance;
    if (server.walletFails) throw new Error("offline");
    if (server.holdWallet) await server.holdWallet;
    return { coins };
  },
  getMyInventory: async () => [],
  getMyLoadout: async () => ({ avatarId: "captain-joulz", colour: 4, gem: null, avatar: {}, slots: {}, equipped: {}, unlockedGems: [] }),
  getAvatarOptions: async () => ({}),
} as never);
const myBadges = () => ({ account: true, earned: server.badges.map((slug) => ({ slug, earnedAt: "2026-12-26T00:00:00Z", seen: true })), unseen: [], card: [], title: null, progress: {} });
setBadgesBackend({ sync: async () => myBadges(), markSeen: async () => ({ ok: true }), dailyRecord: async () => ({ busy: true }) } as never);
plus.setPlusFns({
  plusStatusFn: (async () => ({ open: true, tester: true, member: server.member ? { plan: "monthly", test: true, startedAt: "2026-12-01T00:00:00Z", showMark: false } : null, monthsPaid: 1, premiumPass: false, earlyAccess: [] })) as never,
  plusTestPurchaseFn: (async () => {
    move(200);
    server.member = true;
    return { ok: true, status: { open: true, tester: true, member: null, monthsPaid: 1, premiumPass: false, earlyAccess: [] } };
  }) as never,
});

const SPORTS_DAY = "score_attack:2026-12-26";
const scheduled = rules.scheduledEvent(SPORTS_DAY)!;
const event: EventView = {
  id: SPORTS_DAY, kind: scheduled.kind, title: scheduled.title, pick: scheduled.pick, pickLabel: "Sports", startsAt: scheduled.startsAt, endsAt: scheduled.endsAt,
  entryOpensAt: scheduled.entryOpensAt, entryClosesAt: scheduled.entryClosesAt, status: "live", entrants: 0, entryOpen: true,
  entryOptions: [{ entry: "coins", coins: 50, affordable: true, held: null }], prizes: rules.prizeLines(scheduled.kind), mine: null, reminded: false,
  rulesDraft: true, cancelledNext: null, cancelReason: null, rounds: 3, underReview: false,
} as EventView;
let live: EventView = event;
const mine = { eventId: SPORTS_DAY, kind: scheduled.kind, title: scheduled.title, startsAt: scheduled.startsAt, entry: "coins", coins: 50, enteredAt: 1, refunded: false, status: "live", place: null, prizeCoins: 0 };
setTournamentsBackend({
  event: async () => live,
  enter: async () => {
    if (server.refuse) return { ok: false, reason: "insufficient", message: "Not enough coins for this entry." };
    live = { ...live, entrants: 1, mine: mine as never };
    move(-50);
    return { ok: true, entry: mine };
  },
  scoreAttackBoard: async () => null,
} as never);

const signIn = (n: number) => setAccount({ ...(fixture.account as object), userId: `u-${n}`, playerNumber: n } as never, null);
let root: ReturnType<typeof createRoot> | null = null;
/** The header's counter and the rail's around a page, as on a desktop; mounting it is opening a page. */
async function open(page: () => React.ReactElement | null) {
  await act(async () => root?.unmount());
  document.body.innerHTML = "<div id='root'></div>";
  const rootRoute = createRootRoute({ component: () => React.createElement(Outlet) });
  const ui = () => React.createElement(React.Fragment, null, React.createElement(CoinCounter, { place: "rail" }), React.createElement(CoinCounter, { place: "header" }), React.createElement(page));
  const routes = ["/", "/shop"].map((path) => createRoute({ getParentRoute: () => rootRoute, path, component: path === "/" ? ui : () => null }));
  const router = createRouter({ routeTree: rootRoute.addChildren(routes), history: createMemoryHistory({ initialEntries: ["/"] }) });
  (router as unknown as { _rendered?: unknown[] })._rendered ??= [];
  await router.load();
  root = createRoot($("#root")! as unknown as Element);
  await act(async () => root!.render(React.createElement(RouterProvider, { router } as never)));
  await settle(60);
}
const eventPage = () => React.createElement(TournamentEventScreen, { eventId: SPORTS_DAY, onBack: () => undefined, onRules: () => undefined, onPlayScoreAttack: () => undefined });
const shopPage = () => React.createElement(ShopFront, { section: "featured" });
const nothing = () => null;

/* ------------------------------------------------------------------ 1. a paid entry */
signIn(1);
await open(eventPage);
agree("the event's page opens");
check(shownAt("rail") === "1,250", "Parker starts with 1,250");
server.refuse = true;
server.balance = 40; // another phone spent the rest
await run(() => $("[data-entry='coins']")!.click());
agree("an entry refused for too few coins");
server.refuse = false;
server.balance = 1250;
await run(() => identity.coinsMoved());
await run(() => $("[data-entry='coins']")!.click());
check(server.balance === 1200 && $("[data-score-attack-play]") !== null, "Enter with 50 coins: accepted, one 50 debit, Play offered");
agree("Enter with 50 coins");
await open(shopPage);
agree("then the Shop");
live = event;
await open(eventPage);
server.lost = true;
await run(() => $("[data-entry='coins']")!.click());
server.lost = false;
check(server.balance === 1150, "an entry whose answer is lost had still paid");
agree("an entry whose answer is lost");

/* ------------------------------------------------------------------ 2. given back, a prize */
server.balance += 50;
live = { ...event, status: "cancelled", mine: { ...mine, refunded: true } as never };
await open(eventPage);
agree("an event called off, the entry given back");
server.balance += 300;
live = { ...event, status: "finished", mine: { ...mine, place: 1, prizeCoins: 300 } as never };
await open(eventPage);
agree("a finished event's prize");

/* ------------------------------------------------------------------ 3. the Shop */
server.balance = 9990; // moved elsewhere: opening the Shop is enough
await open(shopPage);
agree("opening the Shop");
await run(() => shop.buyItem("frame.gold", "r1"));
agree("an item bought");
await run(() => shop.buyBundle("r2"));
agree("a set bought");
await run(() => shop.testPack("starter" as never, "r3"));
agree("a coin pack");
server.lost = true;
await run(() => shop.buyItem("frame.gold", "r4"));
server.lost = false;
agree("a buy whose answer is lost");
check($("[data-shop-today] [data-shop-short]") === null, "with the coins for them, Today's items show no Get coins");
server.balance = 3;
server.refuse = true;
await run(() => shop.buyItem("frame.gold", "r5"));
server.refuse = false;
agree("a buy refused for too few coins");
check($("[data-shop-today] [data-shop-short]") !== null, "the Shop's own cards follow the same balance: Get coins, with no reload");

/* ------------------------------------------------------------------ 4. everything else that pays */
await open(nothing);
await run(() => pass.claimReward("free", 2));
agree("a pass reward claimed");
await run(() => pass.testPremium());
agree("the premium track");
await run(() => plus.testPurchasePlus("monthly"));
agree("Joulz Plus started");
server.balance += 200;
await run(() => plus.refreshPlus());
agree("a Plus month's coins, paid as its status is read");
server.balance += 100;
await run(() => challenges.queueChallengeMoments([{ id: "lights.par", coins: 100, paid: true }]));
agree("a practice challenge completed (online, and a synced offline run)");
let reads = server.walletReads;
await run(() => challenges.queueChallengeMoments([{ id: "lights.other", coins: 0, paid: false }]));
check(server.walletReads === reads, "a challenge that pays nothing asks nothing");
server.balance += 100;
server.paidChallenges = 1;
await run(() => challenges.fetchServerChallenges());
agree("a challenge's coins paid as the list is read (a guest who became an account)");
server.balance += 250;
server.badges = ["perfect-week"];
await run(() => refreshBadges());
agree("a Legendary badge's coins");
reads = server.walletReads;
await run(() => refreshBadges());
check(server.walletReads === reads, "a sync with nothing new asks nothing");
server.balance += 777;
await open(nothing);
check(shownAt("rail") !== server.balance.toLocaleString("en-GB"), "a page opened within the minute doesn't ask again");
const realNow = Date.now;
Date.now = () => realNow() + identity.COINS_AGAIN_MS + 1_000;
await open(nothing);
Date.now = realNow;
agree("coins paid while the phone wasn't looking, on the next page a minute later");

/* ------------------------------------------------------------------ 5. order, failures, another account */
let release = () => {};
server.holdWallet = new Promise<void>((r) => (release = r));
void identity.coinsMoved(); // read before the purchase, answered after it
await settle(5);
server.holdWallet = null;
server.balance -= 60;
await run(() => identity.coinsMoved());
agree("a purchase while an older reading is on its way");
await run(() => release());
agree("the older reading landing late");
const before = shownAt("rail");
server.walletFails = true;
await run(() => identity.coinsMoved());
await run(() => identity.refreshIdentity());
check(shownAt("rail") === before && shownAt("header") === before && identity.COINS_AGAIN_MS > 0, "a reading that fails keeps the balance shown");
server.walletFails = false;
server.holdWallet = new Promise<void>((r) => (release = r));
void identity.coinsMoved(); // the first account's, still on its way when they sign out
await settle(5);
server.holdWallet = null;
server.balance = 77;
await act(async () => signIn(2));
await settle(60);
agree("another account signs in on the phone");
await run(() => release());
agree("the last account's reading landing late");
check(JSON.stringify(JSON.parse(localStorage.getItem(COINS_KEY) ?? "null")) === JSON.stringify({ user: "u-2", coins: 77 }), "the copy kept for the next open is this account's");
await act(async () => root?.unmount());

/* ------------------------------------------------------------------ every reason in the ledger */
/** How the phone hears of each reason coins move for (parts 1–4 prove them). "never": it isn't a player's own act on this phone. */
const HEARD: Record<string, string> = {
  signup_reward: "the badges' sync (refreshBadges), waited for by the first reading",
  challenge_reward: "the run's grade (queueChallengeMoments) or the list's read (fetchServerChallenges)",
  badge_reward: "the badges' sync",
  pass_reward: "claimReward",
  test_pass_reward: "claimReward",
  plus_monthly: "refreshPlus",
  plus_test_monthly: "testPurchasePlus, refreshPlus",
  shop_purchase: "buyItem",
  bundle_purchase: "buyBundle",
  test_purchase: "testPack",
  tournament_entry: "enterTournament",
  tournament_prize: "the event's page once finished, else the next page a minute later",
  refund: "the event's page once called off, else the next page a minute later",
  admin_adjustment: "never here (Joe's dashboard): the next page a minute later",
  test_purchase_removed: "never here (Joe's clean-up): the next page a minute later",
  test_pass_reward_removed: "never here (Joe's clean-up): the next page a minute later",
  plus_test_removed: "never here (Joe's clean-up): the next page a minute later",
  streak_freeze_used: "moves a freeze, never coins",
  pack_purchase: "not built (no real payments yet): it must call the shop's `after`",
  ad_reward: "not built",
};
const sql = readdirSync("supabase/migrations").map((f) => readFileSync(`supabase/migrations/${f}`, "utf8")).join("\n");
const reasons = [...sql.matchAll(/INSERT INTO public\.economy_reasons[^;]*?VALUES([\s\S]*?);\s*\n/g)].flatMap((m) => [...m[1]!.matchAll(/^\s*\('([a-z_]+)',/gm)].map((r) => r[1]!));
check(reasons.length >= 20, `the ledger's reasons were read (${reasons.length})`);
for (const reason of new Set(reasons)) check(reason in HEARD, `${reason}: a way coins move, with no word here on how the phone's balance hears of it`);

/* ------------------------------------------------------------------ 6. stars */
{
  const progress = await import("../src/lib/practice/useProgress");
  progress.resetPracticeProgressForChecks();
  const Stars = () => React.createElement("b", { "data-stars": "" }, String(progress.usePracticeProgress()?.stars ?? 0));
  document.body.innerHTML = "<div id='root'></div>";
  const two = createRoot($("#root")! as unknown as Element);
  await act(async () => two.render(React.createElement(React.Fragment, null, React.createElement(Stars), React.createElement(Stars))));
  await run(() => progress.applyPracticeRun("lights", { counted: true, level: "easy", best: 190, previousBest: null, improved: true, star: true, starEarned: true, starTotal: 1, gemsUnlocked: [] } as never));
  const shown = [...document.querySelectorAll("[data-stars]")].map((e) => e.textContent);
  check(shown.length === 2 && shown.every((t) => t === "1"), `a run's star reaches every reader at once (${shown.join()})`);
  await act(async () => two.unmount());
}

check(consoleErrors.length === 0, `no console errors (${consoleErrors[0] ?? ""})`);
console.log(`coin-balance-check: ${checks} checks, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
