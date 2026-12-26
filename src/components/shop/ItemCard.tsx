import { Icon } from "@/design/components";
import { Coin } from "@/components/app/CoinCounter";
import { FitText } from "@/components/app/FitText";
import { formatCoins } from "@/lib/shop/packs";
import type { ShopCard } from "@/lib/shop/types";

import { Heart, LitArt, RARITY_NAMES } from "./ShopArt";
import { shortKind } from "./ShopShelf";

/**
 * One of today's items (the platform Final, 24 Dec 2026): the item's picture filling the card's top, edge to edge, its
 * name, its kind and its price in coins, with the wishlist heart beside them. The picture and words are one button that
 * opens try-on (the item shown, on your own card where it shows on one, before the confirmation, where the £ value is
 * shown once); the name is never cut (FitText). Too few coins: a plain "Get coins" beside the price, no pop-up. Owned:
 * a quiet "Owned" in place of the price.
 */
export function ItemCard({
  item,
  turn = 0,
  balance,
  onBuy,
  onWish,
  onGetCoins,
}: {
  item: ShopCard;
  /** Its place in the row: its light follows the one before. */
  turn?: number;
  balance: number;
  onBuy: (item: ShopCard) => void;
  onWish: (item: ShopCard) => void;
  onGetCoins: () => void;
}) {
  const short = !item.owned && balance < item.price;
  return (
    <article className="shop-tile" data-rarity={item.rarity} data-shop-item={item.id} data-owned={item.owned ? "" : undefined}>
      <button
        type="button"
        className="shop-tile-open press"
        onClick={() => onBuy(item)}
        aria-label={`${item.name}, ${RARITY_NAMES[item.rarity]} ${item.label.toLocaleLowerCase("en-GB")}, ${item.owned ? "owned" : `${formatCoins(item.price)} coins`}`}
        data-shop-item-buy={item.id}
      >
        <LitArt item={item} turn={turn} className="shop-tile-art" />
        <FitText className="shop-tile-name" min={12}>
          {item.name}
        </FitText>
        <FitText className="shop-tile-kind" min={11}>
          {shortKind(item.label)}
        </FitText>
        {item.owned ? (
          <span className="shop-tile-price" data-shop-owned>
            <Icon name="check" size={18} />
            Owned
          </span>
        ) : (
          <span className="shop-tile-price" data-shop-price={item.price}>
            <Coin size={18} />
            {formatCoins(item.price)}
          </span>
        )}
      </button>
      <button
        type="button"
        className="shop-heart press"
        aria-pressed={item.wished}
        aria-label={item.wished ? `Remove ${item.name} from your wishlist` : `Add ${item.name} to your wishlist`}
        onClick={() => onWish(item)}
        data-shop-heart={item.id}
      >
        <Heart on={item.wished} />
      </button>
      {short ? (
        <button type="button" className="shop-tile-get press" onClick={onGetCoins} data-shop-short={item.id} data-shop-get-coins>
          Get coins
        </button>
      ) : null}
    </article>
  );
}
