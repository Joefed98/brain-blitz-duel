import { useCallback, useEffect, useRef, useState } from "react";

import { MoreLink } from "@/components/app/MoreLink";
import { EmptyState, Icon, SectionHeader, Skeleton } from "@/design/components";
import { useMyIdentity } from "@/lib/identity/identityApi";
import { buyBundle, buyItem, loadShop, newRequestId, setWish, testPack } from "@/lib/shop/shopApi";
import { playCueSlot } from "@/lib/sound";
import { markShopOpened } from "@/lib/shop/shopStatus";
import { formatCoins, type CoinPack } from "@/lib/shop/packs";
import type { ShopCard, ShopClosed, ShopSetView, ShopView } from "@/lib/shop/types";

import { BundleSheet } from "./BundleSheet";
import { CoinPacks } from "./CoinPacks";
import { Collections, COLLECTION_SHELVES, type ShopCollection } from "./Collections";
import { ItemCard } from "./ItemCard";
import { SetCard } from "./SetCard";
import { ShopConfirm } from "./ShopConfirm";
import { SetTile, ShelfCard, ShopShelf } from "./ShopShelf";
import { TryOnSheet } from "./TryOn";
import { useShopLights } from "./useShopLights";

type Section = "featured" | "daily" | "coins";
/** What the page shows: its front, everything on sale, or one collection. */
type Shown = "front" | "all" | ShopCollection;

type Pending = { item: ShopCard; requestId: string };

/**
 * The platform Final (24 Dec 2026, docs/design/tabs-final-build/): the front is this week's set, Today's four and the
 * Collections; everything else on sale is one tap away in the page (Browse all, or a collection), with Back to Shop. The
 * shelves stay part of the page while they are out of view, so nothing loads twice and every item keeps its place.
 *
 * Stage 10 PR 10.8 (5 Dec 2026; docs/stage10-tab-pages/README.md item 5, question 21): the front bulked out. This
 * week's set with every item shown and the struck-through total (SetCard), Today's four as large cards, the Legendary
 * shelf, one sideways shelf per kind holding every item on sale (buyable any day), the themed sets whose every item is
 * on sale, then the coin packs. Every item is shown before any buy: a card opens try-on (TryOnSheet: the item on your
 * own card, or its picture large), whose Buy opens the confirmation; a set opens its sheet (your card wearing it,
 * every item, then Buy set). No "…" anywhere: names fit (FitText).
 *
 * The Shop part (phase 2 step 3, the Shop pages session, 14 Nov 2026; docs/design/style-guide phone/ and desktop/
 * shop.png): this week's bundle as the hero card (only while one is on sale), Today (the day's items as tiles, "Changes
 * daily": no countdown, no "only 3 left", no random boxes) and the coin packs, one page. The title and the coin counter
 * are the page header's. Prices are coins only; the confirm sheet shows the £ value once. The server decides
 * everything (what is on sale, prices, ownership, withdrawn items never offered); this draws its answer.
 *
 * `section` (the route's ?section=) is where the page was opened: "coins" (the coin counter, Get coins) opens
 * the packs. shop_viewed is recorded once for it. `item` (?item=) is one item on sale to open at: its try-on.
 */
export function ShopFront({ section, item }: { section: Section; item?: string | undefined }) {
  const [view, setView] = useState<ShopView | ShopClosed | null | "loading">("loading");
  const [pending, setPending] = useState<Pending | null>(null);
  const [bundleOpen, setBundleOpen] = useState(false);
  const [trying, setTrying] = useState<ShopCard | null>(null);
  const [themed, setThemed] = useState<ShopSetView | null>(null);
  const [bundleRequest, setBundleRequest] = useState<string | null>(null);
  // The pack being asked for: a second tap after a lost answer repeats the same request.
  const packRequest = useRef<{ pack: string; requestId: string } | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const lastSection = useRef<Section | null>(null);
  const [shown, setShown] = useState<Shown>(section === "coins" ? "coins" : "front");
  const rootRef = useRef<HTMLDivElement | null>(null);

  const reload = useCallback(async (record?: Section) => {
    const next = await loadShop(record);
    setView(next);
    if (next && next.open) markShopOpened(next.day);
  }, []);

  useEffect(() => {
    // shop_viewed once per section the page is opened at.
    const record = lastSection.current === section ? undefined : section;
    lastSection.current = section;
    void reload(record);
  }, [section, reload]);

  const open = view !== "loading" && view !== null && view.open ? view : null;
  // The one shared balance (the header's and the rail's); the shop's own answer only until that is known.
  const coins = useMyIdentity().coins;
  const balance = coins ?? open?.balance ?? 0;
  const closed = view !== "loading" && view !== null && !view.open ? view.reason : null;

  const show = useCallback((next: Shown) => {
    setShown(next);
    rootRef.current?.closest("[data-app-page]")?.scrollIntoView({ block: "start" });
  }, []);
  const toCoins = useCallback(() => show("coins"), [show]);
  // Opened at Coins (the coin counter): the packs; and again when the counter is pressed here, where the address may
  // already be the packs'.
  useEffect(() => {
    if (section === "coins") setShown("coins");
  }, [section]);
  // Opened at one item (?item=): its shelf, with its try-on open, once, when it is on sale.
  const openedAt = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !item || openedAt.current === item) return;
    openedAt.current = item;
    for (const shelf of open.shelves ?? []) {
      const found = shelf.items.find((i) => i.id === item);
      if (!found) continue;
      setShown((Object.keys(COLLECTION_SHELVES) as ShopCollection[]).find((c) => COLLECTION_SHELVES[c]?.includes(shelf.id)) ?? "all");
      setTrying(found);
    }
  }, [open, item]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("[data-coin-counter]")) toCoins();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [toCoins]);
  useShopLights(rootRef, `${open !== null}|${shown}|${shown === "favourites" ? open?.wishlist.join() : ""}`);

  const wish = async (item: ShopCard) => {
    if (!open) return;
    const next = !item.wished;
    const flip = (c: ShopCard) => (c.id === item.id ? { ...c, wished: next } : c);
    setView({
      ...open,
      today: open.today.map(flip),
      bundle: open.bundle ? { ...open.bundle, items: open.bundle.items.map(flip) } : null,
      ...(open.shelves ? { shelves: open.shelves.map((sh) => ({ ...sh, items: sh.items.map(flip) })) } : {}),
      ...(open.legendary ? { legendary: open.legendary.map(flip) } : {}),
      wishlist: next ? [...open.wishlist, item.id] : open.wishlist.filter((id) => id !== item.id),
    });
    const saved = await setWish(item.id, next);
    if (saved === null) void reload();
  };

  const confirmItem = async (): Promise<string | null> => {
    if (!pending) return null;
    const result = await buyItem(pending.item.id, pending.requestId);
    if (!result.ok) {
      void reload();
      return result.message;
    }
    setSaid(`${pending.item.name} is yours.`);
    await reload();
    // N124 (Lane D, group 3): an item bought, once, as the card turns to owned and the confirm sheet closes (which then
    // stays quiet: Sheet skips its close sound when an effect has just started).
    playCueSlot("moment.shop.itemBought");
    return null;
  };

  const confirmBundle = async (): Promise<string | null> => {
    const requestId = bundleRequest ?? newRequestId();
    const result = await buyBundle(requestId);
    if (!result.ok) {
      void reload();
      return result.message;
    }
    // N125: a bundle bought.
    playCueSlot("moment.shop.bundleBought");
    setSaid(`${open?.bundle?.name ?? "The bundle"} is yours.`);
    setBundleOpen(false);
    await reload();
    return null;
  };

  const packBuy = async (pack: CoinPack): Promise<string | null> => {
    if (packRequest.current?.pack !== pack.id) packRequest.current = { pack: pack.id, requestId: newRequestId() };
    const result = await testPack(pack.id, packRequest.current.requestId);
    if (!result.ok) return result.message;
    packRequest.current = null;
    setSaid(`${formatCoins(pack.coins)} test coins added.`);
    await reload();
    playCueSlot("moment.shop.coinPack");
    return null;
  };

  return (
    <div className="shop-front" data-shop-front={section} data-shop-shown={shown} ref={rootRef}>
      {said ? (
        <p className="shop-said" role="status" data-shop-said>
          {said}
        </p>
      ) : null}

      {view === "loading" ? (
        <div className="shop-loading" aria-busy="true" aria-label="Loading the shop">
          <Skeleton height={200} />
          <Skeleton height={160} />
        </div>
      ) : !open ? (
        <div className="shop-soon" data-shop-soon={section}>
          <EmptyState
            layout="card"
            tone="cool"
            title={closed === "busy" ? "One moment" : closed === "not_tester" || closed === "guest" ? "Opening soon" : "Couldn’t load the shop"}
            body={
              closed === "busy"
                ? "That’s a lot of taps. Try again in a minute."
                : closed === "not_tester" || closed === "guest"
                  ? "The shop opens when Season 1 starts."
                  : "Check your connection and try again."
            }
          />
        </div>
      ) : (
        <>
          {shown === "front" ? null : (
            <button type="button" className="jz-more-link shop-to-front press" onClick={() => show("front")} data-shop-to-front>
              <Icon name="back" size={18} />
              <span>Back to Shop</span>
            </button>
          )}
          <div className="shop-front-part" hidden={shown !== "front"}>
            {open.bundle ? (
              <SetCard
                bundle={open.bundle}
                onView={() => {
                  setBundleRequest(newRequestId());
                  setBundleOpen(true);
                }}
              />
            ) : null}
            <section className="shop-section" aria-labelledby="shop-today-title" data-shop-today>
              <SectionHeader
                id="shop-today-title"
                title="Today"
                right={
                  open.shelves?.length ? (
                    <MoreLink onClick={() => show("all")} data-shop-browse="">
                      Browse all
                    </MoreLink>
                  ) : (
                    <span className="shop-note">Changes daily</span>
                  )
                }
              />
              <div className="shop-grid">
                {open.today.map((item, i) => (
                  <ItemCard key={item.id} item={item} turn={i} balance={balance} onBuy={(it) => setTrying(it)} onWish={(it) => void wish(it)} onGetCoins={toCoins} />
                ))}
              </div>
            </section>
            <Collections view={open} onOpen={show} />
          </div>
          {open.legendary?.length ? (
            <ShopShelf id="legendary" title="Legendary" items={open.legendary} size="l" hidden={shown !== "legendary" && shown !== "all"} onOpen={setTrying} />
          ) : null}
          {(open.shelves ?? []).map((shelf) => (
            <ShopShelf
              key={shelf.id}
              id={shelf.id}
              title={shelf.title}
              items={shelf.items}
              hidden={shown !== "all" && !COLLECTION_SHELVES[shown as ShopCollection]?.includes(shelf.id)}
              onOpen={setTrying}
            />
          ))}
          {open.sets?.length ? (
            <section className="shop-section" aria-labelledby="shop-sets-title" data-shop-sets hidden={shown !== "sets" && shown !== "all"}>
              <SectionHeader id="shop-sets-title" title="Themed sets" right={<span className="shop-note">Each in its own week</span>} />
              <div className="shop-shelf-row" data-scroll-x="">
                {open.sets.map((set) => (
                  <SetTile key={set.id} set={set} onOpen={setThemed} />
                ))}
              </div>
            </section>
          ) : null}
          {shown === "favourites" ? <Favourites view={open} onOpen={setTrying} /> : null}
          {open.shelves?.length ? (
            <p className="shop-note shop-promise" data-shop-promise hidden={shown === "coins"}>
              {shelfCount(open)} items. Every item and every set shows exactly what you get before you buy. No random boxes.
            </p>
          ) : null}
          <div className="shop-coins-anchor" hidden={shown !== "coins"}>
            <CoinPacks tester={open.tester} allowed={open.packsAllowed} onTestPurchase={packBuy} />
          </div>
          {bundleOpen && open.bundle ? (
            <BundleSheet
              bundle={open.bundle}
              balance={balance}
              onBuyBundle={confirmBundle}
              onBuyItem={(it) => {
                setBundleOpen(false);
                setTrying(it);
              }}
              onGetCoins={() => {
                setBundleOpen(false);
                toCoins();
              }}
              onClose={() => setBundleOpen(false)}
            />
          ) : null}
          {themed ? (
            <BundleSheet
              bundle={themed}
              themed
              balance={balance}
              onBuyBundle={async () => null}
              onBuyItem={(it) => {
                setThemed(null);
                setTrying(it);
              }}
              onGetCoins={() => {
                setThemed(null);
                toCoins();
              }}
              onClose={() => setThemed(null)}
            />
          ) : null}
          {trying ? (
            <TryOnSheet
              item={current(open, trying)}
              balance={balance}
              alsoIn={setOf(open, trying.id)}
              onBuy={(it) => {
                setTrying(null);
                setPending({ item: it, requestId: newRequestId() });
              }}
              onGetCoins={() => {
                setTrying(null);
                toCoins();
              }}
              onClose={() => setTrying(null)}
            />
          ) : null}
          {pending ? (
            <ShopConfirm
              title={pending.item.name}
              what={pending.item.label}
              art={pending.item.id}
              rarity={pending.item.rarity}
              coins={pending.item.price}
              onBuy={confirmItem}
              onClose={() => setPending(null)}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

/** The player's hearted items, as a grid; how to add one when there are none. */
function Favourites({ view, onOpen }: { view: ShopView; onOpen: (item: ShopCard) => void }) {
  const wished = new Set(view.wishlist);
  const all = new Map([...(view.shelves ?? []).flatMap((s) => s.items), ...view.today].map((i) => [i.id, i]));
  const items = [...all.values()].filter((i) => wished.has(i.id));
  return (
    <section className="shop-section" aria-labelledby="shop-favourites-title" data-shop-favourites>
      <SectionHeader id="shop-favourites-title" title="Favourites" />
      {items.length ? (
        <div className="shop-shelf-row">
          {items.map((item, i) => (
            <ShelfCard key={item.id} item={item} turn={i} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <EmptyState layout="card" tone="cool" title="No favourites yet" body="Tap the heart on one of today’s items to keep it here." />
      )}
    </section>
  );
}

/** Every item on sale (the kind shelves hold each once). */
function shelfCount(view: ShopView): number {
  return (view.shelves ?? []).reduce((n, shelf) => n + shelf.items.length, 0);
}

/** The item as the latest view has it (owned or wished may have changed since it was opened). */
function current(view: ShopView, item: ShopCard): ShopCard {
  for (const list of [view.today, view.bundle?.items ?? [], ...(view.shelves ?? []).map((s) => s.items)]) {
    const found = list.find((c) => c.id === item.id);
    if (found) return found;
  }
  return item;
}

/** The themed set (this week's or another week's) an item belongs to, if any. */
function setOf(view: ShopView, id: string): string | null {
  if (view.bundle?.items.some((i) => i.id === id)) return view.bundle.name;
  return view.sets?.find((s) => s.items.some((i) => i.id === id))?.name ?? null;
}
