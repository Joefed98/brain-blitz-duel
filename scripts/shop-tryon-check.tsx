/**
 * shop-tryon-check (stage 10 PR 10.8, 5 Dec 2026; happy-dom, ~5 s, no browser): the bulked-out Shop.
 *
 *  1. The shelves (src/lib/shop/shelves.ts): every item on sale sits on exactly one kind shelf, and the shelves hold
 *     nothing else; the Legendary shelf is every Legendary; an unknown kind still gets a shelf; a themed set is shown
 *     only when every item is on sale and it isn't this week's; try-on's look wears exactly the card kinds.
 *  2. The front (ShopFront on the stand-in, scripts/screens/shop-s10-fixture.ts, the real 44 items): the shelves on
 *     the page hold exactly the items on sale, each once; every card shows its real picture (public/shop), a rarity
 *     diamond and its price (or Owned); this week's set shows every item and its struck-through total; the front buys
 *     nothing by itself (no purchase button on it at all); no "…" anywhere.
 *  3. Every item shown before any buy: for each of the 44, the card opens try-on with the item shown (on the player's
 *     own card where it shows on one, else its picture), the Buy button after it, and Buy opens the confirmation for
 *     that item; an owned item has no Buy; too few coins: Get coins. The set's sheet lists every item, and the player's
 *     card wearing its card items, before Buy set; a themed set's sheet lists every item and has no set purchase.
 *
 *   bun scripts/shop-tryon-check.tsx
 */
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
const win = new Window({ url: "https://joulz.uk/shop", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
(window as unknown as { __DUELZ_IDENTITY_EVENTS__: unknown[] }).__DUELZ_IDENTITY_EVENTS__ = [];

const consoleErrors: string[] = [];
console.error = (...args: unknown[]) => {
  const text = args.map(String).join(" ");
  if (!/not wrapped in act|ReactDOMTestUtils|useLayoutEffect does nothing/.test(text)) consoleErrors.push(text.slice(0, 300));
};

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { setAccount } = await import("../src/lib/account/accountApi");
const { setIdentityBackend } = await import("../src/lib/identity/backend");
const { standInShop } = await import("../src/lib/shop/shopApi");
const shelves = await import("../src/lib/shop/shelves");
const { SHOP_PREVIEWS } = await import("../src/lib/shop/shopPreviews.data");
const { BUNDLES } = await import("../src/lib/shop/bundles");
const { ShopFront } = await import("../src/components/shop/ShopFront");
const { shopS10Fixture, ON_SALE_IDS } = await import("./screens/shop-s10-fixture");

const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const $$ = (sel: string, root: ParentNode = document) => [...root.querySelectorAll(sel)] as unknown as HTMLElement[];
const settle = async (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const click = async (el: HTMLElement | null) => {
  await act(async () => void el?.click());
  await settle(20);
};
/** a sits before b in the document. */
const before = (a: Element | null, b: Element | null) => !!a && !!b && (a.compareDocumentPosition(b as Node) & 4) !== 0;
const sheet = () => $("[data-jz='sheet'], [role='dialog']");
const closeSheets = async () => {
  for (let i = 0; i < 3 && sheet(); i++) {
    const close = $$("button").find((b) => /^(Close|Cancel|Close bundle)$/.test(b.getAttribute("aria-label") ?? b.textContent?.trim() ?? ""));
    await click(close ?? null);
  }
};

/* ------------------------------------------------------------------ 1. the shelves, pure */
{
  const item = (id: string, kind: string, rarity: "epic" | "elite" | "legendary" = "epic") => ({ id, name: id, kind, rarity });
  const items = [item("a", "card-art", "legendary"), item("b", "frame"), item("c", "name-colour", "elite"), item("d", "game-skin"), item("e", "world-theme"), item("f", "something-new")];
  const shelved = shelves.shelvesOf(items);
  const ids = shelved.flatMap((s) => s.items.map((i) => i.id));
  check(ids.length === items.length && new Set(ids).size === items.length, `every item on exactly one shelf (${ids.join(",")})`);
  check(shelved.find((s) => s.id === "frames")?.items.map((i) => i.id).join() === "c,b", "frames and name colours share a shelf, Elite before Epic");
  check(shelved.some((s) => s.id === "more" && s.items[0]?.id === "f"), "a kind no shelf names still gets a shelf");
  check(!shelved.some((s) => s.items.length === 0), "no empty shelf");
  check(shelves.legendaryOf(items).map((i) => i.id).join() === "a", "the Legendary shelf is the Legendaries");
  const sets = [{ id: "x", items: ["a", "b"] }, { id: "y", items: ["a", "z"] }, { id: "w", items: ["b"] }];
  check(shelves.themedSets(sets, new Set(["a", "b"]), "w").map((s) => s.id).join() === "x", "a themed set only when every item is on sale and it isn't this week's");
  const look = { cardArt: "card-art.circuit", frame: "frame.plain", nameColour: null, avatar: null };
  const worn = shelves.wearing(look, [item("card-art.aurora", "card-art"), item("frame.diamond", "frame"), item("name-colour.prism", "name-colour"), item("avatar-finish.carbon", "avatar-finish"), item("celebration.gold-rush", "celebration")], 4);
  check(worn.cardArt === "card-art.aurora" && worn.frame === "frame.diamond" && worn.nameColour === "name-colour.prism", "try-on wears card art, frame and name colour");
  check(worn.avatar?.id === "captain-joulz" && worn.avatar.colour === 4 && (worn.avatar as { finish?: string }).finish === "avatar-finish.carbon", "an avatar finish goes on Captain Joulz in the player's colour when they have no avatar");
  check(!shelves.onCard("celebration") && !shelves.onCard("game-skin") && shelves.onCard("frame"), "only card kinds show on the card");
  check(ON_SALE_IDS.every((id) => SHOP_PREVIEWS[id]), "every item on sale has its real picture in public/shop");
}

/* ------------------------------------------------------------------ the stand-in */
const SLOTS = { "card-art": "card-art.galaxy", frame: "frame.gold" };
function serve(opts: Parameters<typeof shopS10Fixture>[0] = {}) {
  const f = shopS10Fixture({ slots: SLOTS, ...opts });
  setAccount(f.account as never, null);
  standInShop(f.view);
  setIdentityBackend({
    getCatalogue: async () => [],
    getMyWallet: async () => ({ coins: f.view.balance }),
    getMyInventory: async () => [],
    getMyLoadout: async () => ({ avatarId: "captain-joulz", colour: 4, gem: null, avatar: { accent: null, feature: null, accessory: null, background: null }, slots: SLOTS, equipped: {}, unlockedGems: [] }),
    getAvatarOptions: async () => ({}),
  } as never);
  return f.view;
}

let root: ReturnType<typeof createRoot> | null = null;
async function mount() {
  root?.unmount();
  document.body.innerHTML = "";
  const host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host as unknown as Element);
  await act(async () => root!.render(React.createElement(ShopFront, { section: "featured" })));
  await settle(120);
}

/* ------------------------------------------------------------------ 2. the front */
const view = serve();
await mount();
const front = $("[data-shop-front]")!;
check(!!front, "the front draws");
const kindShelves = $$("[data-shop-shelf]").filter((s) => s.getAttribute("data-shop-shelf") !== "legendary");
const onShelves = kindShelves.flatMap((s) => $$("[data-shop-shelf-item]", s).map((c) => c.getAttribute("data-shop-shelf-item")!));
check(onShelves.length === ON_SALE_IDS.length && new Set(onShelves).size === onShelves.length, `the kind shelves hold ${onShelves.length} cards, each item once (${ON_SALE_IDS.length} on sale)`);
check([...ON_SALE_IDS].sort().join() === [...onShelves].sort().join(), "the shelves hold exactly the items on sale");
// Changed with Joe's approval, 6 Dec 2026 (batch: #660's restore puts six redrawn shop items back on sale, one a Legendary).
// Changed with Joe's approval, 27 Dec 2026: 50 → 53, the Joulz cast's Luna, Surge and Bank on the Characters shelf.
check(ON_SALE_IDS.length === 51, `51 items on sale (${ON_SALE_IDS.length})`);
const legendary = $$("[data-shop-shelf='legendary'] [data-shop-shelf-item]").map((c) => c.getAttribute("data-shop-shelf-item"));
// 7 → 8 the same day: Bank.
check(legendary.length === view.legendary!.length && legendary.length === 8, `the Legendary shelf shows every Legendary (${legendary.length})`);
for (const c of $$("[data-shop-shelf-item]")) {
  const id = c.getAttribute("data-shop-shelf-item")!;
  const img = c.querySelector("img") as unknown as HTMLImageElement | null;
  const diamond = c.querySelector(".shop-diamond[data-rarity]");
  const price = c.querySelector("[data-shop-price], [data-shop-owned]");
  if (!(img?.getAttribute("src")?.startsWith(`/shop/${id}.webp`) && diamond && price)) check(false, `${id}: its picture, a rarity diamond and its price`);
}
check(true, "every card: its real picture, a rarity diamond and its price");
const setCard = $("[data-shop-bundle]")!;
const week = BUNDLES.find((b) => b.id === view.bundle!.id)!;
check($$("[data-shop-set-item]", setCard).map((i) => i.getAttribute("data-shop-set-item")).join() === week.items.join(), `this week's set (${week.name}) shows every item`);
const struck = setCard.querySelector("s");
check(!!struck && struck.textContent === view.bundle!.full.toLocaleString("en-GB") && setCard.querySelector("[data-shop-bundle-price]")?.textContent?.includes(view.bundle!.price!.toLocaleString("en-GB")) === true, `the set's total struck through beside its price (${struck?.textContent} / ${view.bundle!.price})`);
check($$("[data-shop-today] [data-shop-item]").length === 4, "Today's four");
check($$("[data-shop-set]").map((s) => s.getAttribute("data-shop-set")).join() === view.sets!.map((s) => s.id).join() && !$$("[data-shop-set]").some((s) => s.getAttribute("data-shop-set") === view.bundle!.id), "the themed sets, never this week's");
check(!front.querySelector("[data-shop-buy], [data-shop-tryon-buy], [data-shop-buy-bundle]"), "the front itself has no purchase button");
check(!/…|\.\.\./.test(front.textContent ?? ""), "no “…” on the front");
check(new RegExp(`${ON_SALE_IDS.length} items\\. Every item and every set shows exactly what you get before you buy\\.`).test(front.textContent ?? ""), "the promise line counts the items on sale");

/* ------------------------------------------------------------------ 3. every item shown before any buy */
let shownBeforeBuy = 0;
for (const id of ON_SALE_IDS) {
  const card = $(`[data-shop-shelf]:not([data-shop-shelf='legendary']) [data-shop-shelf-item='${id}']`);
  await click(card);
  const s = $(`[data-shop-tryon='${id}']`);
  const kind = view.shelves!.flatMap((x) => x.items).find((i) => i.id === id)!.kind!;
  const shown = shelves.onCard(kind) ? $(`[data-shop-tryon-card~='${id}']`) : $(`[data-shop-tryon-art='${id}']`);
  const buy = $(`[data-shop-tryon-buy='${id}']`);
  if (!s || !shown || !buy || !before(shown, buy)) {
    check(false, `${id}: try-on shows it (${shelves.onCard(kind) ? "on your card" : "its picture"}) before Buy`);
    await closeSheets();
    continue;
  }
  if (shelves.onCard(kind) && !shown.querySelector(".pcard, [class*='card']")) check(false, `${id}: the player's own card drawn`);
  await click(buy);
  const confirm = $("[data-shop-confirm-sheet]");
  if (!confirm || !confirm.querySelector(`img[src^='/shop/${id}.webp']`) || !$("[data-shop-buy]")) check(false, `${id}: Buy opens its confirmation`);
  else shownBeforeBuy++;
  await closeSheets();
}
check(shownBeforeBuy === ON_SALE_IDS.length, `all ${ON_SALE_IDS.length} items: shown in try-on, then Buy, then the confirmation (${shownBeforeBuy})`);

// The set: your card wearing it, every item, then Buy set (with the coins for it).
serve({ balance: 9000 });
await mount();
await click($("[data-shop-bundle-buy]"));
const setSheet = $("[data-shop-bundle-sheet]");
const contents = $("[data-shop-contents]");
const buySet = $("[data-shop-buy-bundle]");
check(!!setSheet && $$("[data-shop-bundle-item]").map((r) => r.getAttribute("data-shop-bundle-item")).join() === week.items.join(), "the set's sheet lists every item");
check(before(contents, buySet), "…before Buy set");
const wearable = week.items.filter((id) => shelves.onCard(view.bundle!.items.find((i) => i.id === id)!.kind!));
const tryCard = $("[data-shop-tryon-card]");
check(!!tryCard && before(tryCard, buySet) && wearable.every((id) => (tryCard.getAttribute("data-shop-tryon-card") ?? "").split(" ").includes(id)), `…and the player's card wearing its card items (${wearable.join(", ")})`);
await closeSheets();

// Too few coins for the set: Get coins in Buy set's place, the items still listed.
serve({ balance: 3240 });
await mount();
await click($("[data-shop-bundle-buy]"));
check(!$("[data-shop-buy-bundle]") && !!$("[data-shop-get-coins]") && $$("[data-shop-bundle-item]").length === week.items.length, "too few coins for the set: Get coins, every item still listed");
await closeSheets();

// A themed set: every item, no set purchase.
const themed = view.sets![0]!;
await click($(`[data-shop-set='${themed.id}']`));
// Changed 25 Dec 2026 (Joe's standing rule): the open sheet's rows; the sheet just closed leaves a copy that plays its exit (sheetExit.ts); before: every row on the page.
check($$("[data-shop-bundle-item]").filter((r) => !r.closest("[data-jz-exit]")).map((r) => r.getAttribute("data-shop-bundle-item")).join() === themed.items.map((i) => i.id).join(), `a themed set's sheet lists every item (${themed.name})`);
check(!$("[data-shop-buy-bundle]") && !!$("[data-shop-set-note]"), "…and has no set purchase (sold as a set in its own week)");
const row = $(`[data-shop-set-row-buy='${themed.items[0]!.id}']`);
await click(row);
check(!!$(`[data-shop-tryon='${themed.items[0]!.id}']`), "…its items open try-on, one by one");
await closeSheets();

// Owned, and too few coins.
serve({ balance: 600, owned: ["frame.diamond"] });
await mount();
await click($("[data-shop-shelf='frames'] [data-shop-shelf-item='frame.diamond']"));
check(!$("[data-shop-tryon-buy]") && /You own this/.test(sheet()?.textContent ?? ""), "an owned item: shown, no Buy");
await closeSheets();
await click($("[data-shop-shelf='card-art'] [data-shop-shelf-item='card-art.aurora']"));
check(!$("[data-shop-tryon-buy]") && !!$("[data-shop-get-coins]"), "too few coins: Get coins in Buy's place");
await closeSheets();

check(consoleErrors.length === 0, `no errors (${consoleErrors.slice(0, 2).join(" | ")})`);
root?.unmount();

console.log(`shop-tryon-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: every item on sale on a shelf, each shown (on your own card where it shows on one) before any buy.");
process.exit(0);
