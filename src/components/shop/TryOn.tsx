import { useMemo } from "react";

import { Button, Icon, Sheet } from "@/design/components";
import { PlayerCard } from "@/design/identity";
import { Coin } from "@/components/app/CoinCounter";
import { useAccount } from "@/lib/account/accountApi";
import { lookFromLoadout } from "@/lib/identity/cardLook";
import { useMyIdentity } from "@/lib/identity/identityApi";
import { formatCoins } from "@/lib/shop/packs";
import { onCard, wearing } from "@/lib/shop/shelves";
import { showsInLine, type ShopCard } from "@/lib/shop/types";

import { RARITY_NAMES, ShopArt } from "./ShopArt";

/**
 * Try-on (stage 10 PR 10.8, 5 Dec 2026; the gallery's try-on sheet): every item is shown before any buy. An item that
 * shows on a card (card art, frame, name colour, the avatar's finish) is drawn on the player's OWN card, wearing it over
 * what they have equipped; anything else (a celebration, reactions, a card back, a tile style, a game skin) is its own
 * picture, large. Then "Buy for N" (the confirmation, with the £ value once, follows), or Owned, or Get coins.
 *
 * The podium tab ("On the podium") waits for stage 8 PR 3's podium (not on main yet): only "On your card" for now.
 */

/** The player's own card as Profile draws it (account name, number and equipped look). */
export function useOwnCard(): { name: string; playerNumber: number | null; colour: number; look: ReturnType<typeof lookFromLoadout> } {
  const account = useAccount();
  const identity = useMyIdentity();
  const signed = account.kind === "account" ? account : null;
  const colour = signed?.colour ?? 0;
  const look = useMemo(() => lookFromLoadout(identity.loadout, colour), [identity.loadout, colour]);
  return { name: signed?.username ?? "You", playerNumber: signed?.playerNumber ?? null, colour, look };
}

/** The player's own card wearing the given items (those that show on a card). */
export function TryOnCard({ items }: { items: readonly ShopCard[] }) {
  const own = useOwnCard();
  const worn = items.filter((i) => onCard(i.kind ?? ""));
  const look = useMemo(() => wearing(own.look, worn.map((i) => ({ id: i.id, kind: i.kind ?? "" })), own.colour), [own.look, own.colour, worn]);
  if (!worn.length) return null;
  return (
    <div className="shop-tryon-card" data-shop-tryon-card={worn.map((i) => i.id).join(" ")}>
      <PlayerCard look={look} name={own.name} playerNumber={own.playerNumber} title={null} liveArt />
    </div>
  );
}

export function TryOnSheet({
  item,
  balance,
  alsoIn,
  onBuy,
  onGetCoins,
  onClose,
}: {
  item: ShopCard;
  balance: number;
  /** The themed set this item belongs to, if any (said once, as a fact). */
  alsoIn?: string | null;
  /** Opens the confirmation (the price and the £ value once). */
  onBuy: (item: ShopCard) => void;
  onGetCoins: () => void;
  onClose: () => void;
}) {
  const showsOnCard = onCard(item.kind ?? "");
  const showsIn = showsInLine(item.kind);
  const short = !item.owned && balance < item.price;
  return (
    <Sheet
      title={item.name}
      closeLabel="Close"
      onClose={onClose}
      className="shop-sheet shop-tryon"
      data={{ "data-shop-tryon": item.id }}
      footer={
        <div className="shop-tryon-foot">
          {item.owned ? (
            <p className="shop-owned" data-shop-owned>
              <Icon name="check" size={18} />
              You own this
            </p>
          ) : short ? (
            <Button variant="secondary" size={52} block onClick={onGetCoins} data-shop-get-coins>
              Get coins
            </Button>
          ) : (
            <Button variant="gold" size={52} block onClick={() => onBuy(item)} data-shop-tryon-buy={item.id} data-shop-price={item.price}>
              <Coin size={20} />
              Buy for {formatCoins(item.price)}
            </Button>
          )}
          <p className="shop-note shop-tryon-balance">Coins only. Your balance: {formatCoins(balance)}</p>
        </div>
      }
    >
      <p className="shop-tryon-what" data-shop-tryon-what>
        <span className="shop-rarity-word" data-rarity={item.rarity}>
          {RARITY_NAMES[item.rarity]}
        </span>{" "}
        {item.label.toLocaleLowerCase("en-GB")}
        {alsoIn ? `, also in the ${alsoIn} set` : ""}
      </p>
      {showsIn ? (
        <p className="shop-tryon-what" data-shop-shows-in="">
          {showsIn}
        </p>
      ) : null}
      {showsOnCard ? (
        <>
          <p className="shop-note shop-tryon-mode" data-shop-tryon-mode="card">
            On your card
          </p>
          <TryOnCard items={[item]} />
        </>
      ) : (
        <span className="shop-tryon-art shop-lit-art" data-rarity={item.rarity} data-shine="" data-skin-off="" data-shop-tryon-art={item.id}>
          <ShopArt id={item.id} />
        </span>
      )}
    </Sheet>
  );
}
