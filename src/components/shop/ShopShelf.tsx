import { SectionHeader } from "@/design/components";
import { Coin } from "@/components/app/CoinCounter";
import { FitText } from "@/components/app/FitText";
import { formatCoins } from "@/lib/shop/packs";
import type { ShopCard, ShopSetView } from "@/lib/shop/types";

import { LitArt, RARITY_NAMES, ShopArt } from "./ShopArt";

/**
 * The Shop's shelves (stage 10 PR 10.8, 5 Dec 2026; since 24 Dec 2026 behind the front's Collections): one per kind,
 * holding every item on sale (a sideways row in Browse all, a grid in its own collection), the Legendaries, and the
 * themed sets. A card is the item's real picture (public/shop), its
 * name (never cut: FitText), a rarity diamond with its kind, and the price. A tap opens try-on (the item shown before
 * any buy); nothing on a shelf buys by itself.
 */

/** A card's short kind line ("Card art"): an animated item says so in try-on, not on the small card. */
export function shortKind(label: string): string {
  return label.replace(/, animated$/, "");
}

/** The rarity's diamond, with its word for screen readers. */
export function RarityDiamond({ rarity }: { rarity: ShopCard["rarity"] }) {
  return (
    <>
      <i className="shop-diamond" data-rarity={rarity} aria-hidden="true" />
      <span className="sr-only">{RARITY_NAMES[rarity]} </span>
    </>
  );
}

export function ShelfCard({ item, size = "s", turn = 0, onOpen }: { item: ShopCard; size?: "s" | "l"; turn?: number; onOpen: (item: ShopCard) => void }) {
  return (
    <button
      type="button"
      className="shop-shelf-card press"
      data-size={size}
      data-rarity={item.rarity}
      data-shop-shelf-item={item.id}
      data-owned={item.owned ? "" : undefined}
      onClick={() => onOpen(item)}
      aria-label={`${item.name}, ${RARITY_NAMES[item.rarity]} ${item.label.toLocaleLowerCase("en-GB")}, ${item.owned ? "owned" : `${formatCoins(item.price)} coins`}`}
    >
      <LitArt item={item} turn={turn} className="shop-shelf-art" />
      <FitText className="shop-shelf-name" min={12}>
        {item.name}
      </FitText>
      <span className="shop-shelf-kind">
        <RarityDiamond rarity={item.rarity} />
        <FitText className="shop-shelf-kind-text" min={11}>
          {shortKind(item.label)}
        </FitText>
      </span>
      {item.owned ? (
        <span className="shop-shelf-price" data-shop-owned>
          Owned
        </span>
      ) : (
        <span className="shop-shelf-price" data-shop-price={item.price}>
          <Coin size={16} />
          {formatCoins(item.price)}
        </span>
      )}
    </button>
  );
}

export function ShopShelf({
  id,
  title,
  items,
  size = "s",
  hidden = false,
  onOpen,
}: {
  id: string;
  title: string;
  items: readonly ShopCard[];
  size?: "s" | "l";
  /** Not in the collection that is open. */
  hidden?: boolean;
  onOpen: (item: ShopCard) => void;
}) {
  const headId = `shop-shelf-${id}`;
  return (
    <section className="shop-section" aria-labelledby={headId} data-shop-shelf={id} hidden={hidden}>
      <SectionHeader id={headId} title={<FitText min={16}>{title}</FitText>} right={<span className="shop-note">{items.length === 1 ? "1 item" : `${items.length} items`}</span>} />
      <div className="shop-shelf-row" data-scroll-x="">
        {items.map((item, i) => (
          <ShelfCard key={item.id} item={item} size={size} turn={i} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

/** A themed set from another week: a few of its pictures, its name, how many items and its price in its own week. */
export function SetTile({ set, onOpen }: { set: ShopSetView; onOpen: (set: ShopSetView) => void }) {
  const count = set.items.length;
  return (
    <button
      type="button"
      className="shop-set-tile press"
      data-shop-set={set.id}
      onClick={() => onOpen(set)}
      aria-label={`${set.name} set, ${count} items, ${formatCoins(set.price)} coins in its own week`}
    >
      <span className="shop-set-tile-art shop-lit-art" data-rarity="legendary" data-skin-off="" aria-hidden="true">
        {set.items.slice(0, 3).map((i) => (
          <ShopArt key={i.id} id={i.id} />
        ))}
      </span>
      <FitText className="shop-shelf-name" min={12}>
        {set.name}
      </FitText>
      <span className="shop-shelf-kind">
        {count} items ·{" "}
        <span className="shop-shelf-price-inline">
          <Coin size={14} />
          {formatCoins(set.price)}
        </span>
      </span>
    </button>
  );
}
