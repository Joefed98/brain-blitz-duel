import { Button, Icon } from "@/design/components";
import { Coin } from "@/components/app/CoinCounter";
import { FitText } from "@/components/app/FitText";
import { formatCoins } from "@/lib/shop/packs";
import type { ShopBundleView } from "@/lib/shop/types";

import { LitArt } from "./ShopArt";

/**
 * This week's set at the top of the Shop (the platform Final, 24 Dec 2026): every item in it shown, each picture filling
 * its place with its name under it, then the set's price beside what the items cost one by one struck through (a factual
 * price, never a "save" label), how many items, and "Try the set on", which opens the set's sheet: the player's own card
 * wearing it, every item with its kind, then the purchase. Nothing here buys by itself. Owned: "See items". Drawn only
 * while a set is on sale this week.
 */
export function SetCard({ bundle, onView }: { bundle: ShopBundleView; onView: () => void }) {
  const count = bundle.items.length;
  const owned = bundle.price === null;
  const struck = !owned && bundle.full > bundle.price!;
  return (
    <section className="shop-set jz-cut-lg" data-shop-bundle={bundle.id} aria-label={`This week’s set: ${bundle.name}`}>
      <div className="shop-set-head">
        <span className="shop-set-kicker">This week’s set · Ends Monday</span>
        <FitText className="shop-set-title" min={18} data-shop-set-title="">
          {bundle.name}
        </FitText>
      </div>
      <ul className="shop-set-grid" data-shop-set-contents={bundle.id} data-count={count}>
        {bundle.items.map((item, i) => (
          <li key={item.id} className="shop-set-item" data-shop-set-item={item.id} data-owned={item.owned ? "" : undefined}>
            <LitArt item={item} turn={i} className="shop-set-thumb" />
            <FitText className="shop-set-item-name" min={10}>
              {item.name}
            </FitText>
          </li>
        ))}
      </ul>
      <div className="shop-set-foot">
        {owned ? (
          <span>You own every item</span>
        ) : (
          <span className="shop-set-prices">
            <b className="shop-set-price" data-shop-bundle-price={bundle.price}>
              <Coin size={20} />
              {formatCoins(bundle.price!)}
            </b>
            {struck ? (
              <span data-shop-bundle-full={bundle.full}>
                <span className="sr-only">Bought one by one </span>
                <s className="shop-set-full">{formatCoins(bundle.full)}</s>
              </span>
            ) : null}
          </span>
        )}
        <span className="shop-set-count">
          {count} {count === 1 ? "item" : "items"}
        </span>
      </div>
      <Button
        variant={owned ? "secondary" : "gold"}
        size={52}
        block
        onClick={onView}
        aria-label={owned ? `${bundle.name}, owned, see the items` : `Try the ${bundle.name} set on, ${count} items, ${formatCoins(bundle.price!)} coins`}
        data-shop-bundle-buy=""
        data-shop-owned={owned ? "" : undefined}
      >
        {owned ? "See items" : "Try the set on"}
        {owned ? null : <Icon name="sparkles" size={20} />}
      </Button>
    </section>
  );
}
