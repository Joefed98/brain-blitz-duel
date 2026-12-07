import { Button } from "@/design/components";
import { Coin } from "@/components/app/CoinCounter";
import { FitText } from "@/components/app/FitText";
import { formatCoins } from "@/lib/shop/packs";
import type { ShopBundleView } from "@/lib/shop/types";

import { ShopArt } from "./ShopArt";
import { RarityDiamond, shortKind } from "./ShopShelf";

/**
 * This week's set at the top of the Shop (stage 10 PR 10.8, 5 Dec 2026; the gallery's set card, replacing the hero that
 * showed three stills): every item in it shown (picture, name, rarity diamond and kind), what they cost one by one
 * struck through beside the set's price (a factual price, never a "save" label), and "Try the set on", which opens the
 * set's sheet: the player's own card wearing it, every item again, then the purchase. Nothing here buys by itself.
 * Owned: "Owned · See items". Drawn only while a set is on sale this week.
 */
export function SetCard({ bundle, onView }: { bundle: ShopBundleView; onView: () => void }) {
  const count = bundle.items.length;
  const owned = bundle.price === null;
  const struck = !owned && bundle.full > bundle.price!;
  return (
    <section className="shop-set jz-cut-lg" data-shop-bundle={bundle.id} aria-label={`This week’s set: ${bundle.name}`}>
      <div className="shop-set-head">
        <span className="shop-set-kicker">This week’s set · ends Monday</span>
        <FitText className="shop-set-title" min={18} data-shop-set-title="">
          {bundle.name}
        </FitText>
        <span className="shop-note">
          {count} {count === 1 ? "item" : "items"}, every one shown. Bought together or one at a time.
        </span>
      </div>
      <ul className="shop-set-grid" data-shop-set-contents={bundle.id}>
        {bundle.items.map((item) => (
          <li key={item.id} className="shop-set-item" data-shop-set-item={item.id} data-owned={item.owned ? "" : undefined}>
            <span className="shop-set-thumb" data-skin-off="">
              <ShopArt id={item.id} />
            </span>
            <FitText className="shop-set-item-name" min={11}>
              {item.name}
            </FitText>
            <span className="shop-set-item-kind">
              <RarityDiamond rarity={item.rarity} />
              <FitText className="shop-shelf-kind-text" min={11}>
                {item.owned ? "Owned" : shortKind(item.label)}
              </FitText>
            </span>
          </li>
        ))}
      </ul>
      <div className="shop-set-foot">
        <span className="shop-set-prices">
          {struck ? (
            <span className="shop-note" data-shop-bundle-full={bundle.full}>
              Bought one by one <s className="shop-set-full">{formatCoins(bundle.full)}</s>
            </span>
          ) : null}
          {owned ? (
            <span className="shop-note">You own every item</span>
          ) : (
            <b className="shop-set-price" data-shop-bundle-price={bundle.price}>
              <Coin size={22} />
              {formatCoins(bundle.price!)}
            </b>
          )}
        </span>
        <Button
          variant={owned ? "secondary" : "gold"}
          size={48}
          onClick={onView}
          aria-label={owned ? `${bundle.name}, owned, see the items` : `Try the ${bundle.name} set on, ${count} items, ${formatCoins(bundle.price!)} coins`}
          data-shop-bundle-buy=""
          data-shop-owned={owned ? "" : undefined}
        >
          {owned ? "See items" : "Try the set on"}
        </Button>
      </div>
    </section>
  );
}
