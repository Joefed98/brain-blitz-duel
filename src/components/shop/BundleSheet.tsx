import { FitText } from "@/components/app/FitText";
import { useState } from "react";

import { Button, Icon, Sheet } from "@/design/components";
import { Coin } from "@/components/app/CoinCounter";
import { formatCoins } from "@/lib/shop/packs";
import { useCueWhen } from "@/lib/sound/momentCue";
import { showsInLine, type ShopBundleView, type ShopCard, type ShopSetView } from "@/lib/shop/types";

import { ShopArt } from "./ShopArt";
import { ShopConfirmBody } from "./ShopConfirm";
import { RarityDiamond } from "./ShopShelf";
import { TryOnCard } from "./TryOn";

/**
 * A set's sheet (stage 10 PR 10.8, 5 Dec 2026: "Try the set on"): the player's own card wearing the set's card items,
 * then every item (each can be bought on its own any day, at full price, through try-on and its own confirmation), then
 * the set's price and the £ value once (ShopConfirmBody) with Buy set. Too few coins: Get coins in Buy's place. Every
 * item owned: says so, nothing to buy. A themed set from another week (`themed`) shows the same, with no set purchase:
 * it is sold as a set only in its own week.
 */
export function BundleSheet({
  bundle,
  themed,
  balance,
  onBuyBundle,
  onBuyItem,
  onGetCoins,
  onClose,
}: {
  bundle: ShopBundleView | ShopSetView;
  /** A themed set from another week: its items, no set purchase. */
  themed?: boolean;
  balance: number;
  /** Resolves to an error message, or null when bought (the sheet closes). */
  onBuyBundle: () => Promise<string | null>;
  /** Opens the item's try-on. */
  onBuyItem: (item: ShopCard) => void;
  onGetCoins: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // N108 (Lane D, group 3): the refusal appearing.
  useCueWhen(error, "moment.ui.error");
  const short = bundle.price !== null && balance < bundle.price;
  const unowned = bundle.items.filter((i) => !i.owned).length;
  const buy = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const message = await onBuyBundle();
    setBusy(false);
    if (message) setError(message);
  };
  return (
    <Sheet
      title={bundle.name}
      closeLabel="Close bundle"
      onClose={onClose}
      className="shop-sheet"
      data={{ "data-shop-bundle-sheet": bundle.id, ...(themed ? { "data-shop-set-sheet": bundle.id } : {}) }}
      footer={
        themed ? (
          <p className="shop-note shop-set-note" data-shop-set-note>
            Sold as a set in its own week. Every item is on sale on its own any day.
          </p>
        ) : bundle.price === null ? (
          <p className="shop-owned" data-shop-owned>
            You own every item in this bundle.
          </p>
        ) : (
          <div className="shop-confirm-actions">
            <Button variant="secondary" size={52} onClick={onClose}>
              Cancel
            </Button>
            {short ? (
              <Button variant="secondary" size={52} onClick={onGetCoins} data-shop-get-coins>
                Get coins
              </Button>
            ) : (
              <Button variant="gold" size={52} onClick={() => void buy()} loading={busy} data-shop-buy-bundle>
                {busy ? "Buying" : "Buy set"}
              </Button>
            )}
          </div>
        )
      }
    >
      <TryOnCard items={bundle.items} />
      <ul className="shop-bundle-list" data-shop-contents={bundle.id}>
        {bundle.items.map((item) => (
          <li key={item.id} className="shop-bundle-row" data-shop-bundle-item={item.id}>
            <ShopArt id={item.id} className="shop-bundle-thumb" />
            <span className="shop-bundle-row-text">
              <FitText className="shop-bundle-row-name">{item.name}</FitText>
              <FitText className="shop-bundle-row-kind">
                <RarityDiamond rarity={item.rarity} />
                {item.label}
              </FitText>
              {showsInLine(item.kind) ? (
                <span className="shop-bundle-row-shows" data-shop-shows-in="">
                  {showsInLine(item.kind)}
                </span>
              ) : null}
            </span>
            {item.owned ? (
              <span className="shop-owned">
                <Icon name="check" size={18} />
                Owned
              </span>
            ) : (
              <Button
                variant="secondary"
                size={44}
                onClick={() => onBuyItem(item)}
                aria-label={`${item.name} on its own, ${formatCoins(item.price)} coins`}
                data-shop-set-row-buy={item.id}
              >
                <Coin size={16} />
                {formatCoins(item.price)}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!themed && bundle.price !== null ? <ShopConfirmBody coins={bundle.price} what={`${unowned} ${unowned === 1 ? "item" : "items"}, together`} /> : null}
      {error ? (
        <p className="shop-confirm-error" role="alert" data-shop-error>
          {error}
        </p>
      ) : null}
    </Sheet>
  );
}
