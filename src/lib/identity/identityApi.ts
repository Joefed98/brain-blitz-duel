/**
 * The phone's view of its coins, items and loadout (wave 2, session A2), read through A1's interface (backend.ts)
 * and shared by the coin counter, Profile and Customise. Accounts only: a guest has no wallet, inventory or loadout
 * (their card is the guest card). Nothing here decides a rule: equip() and setAvatar() are A1's, and their answer
 * (saved or refused) is what the screens show.
 *
 * The coin balance (26 Dec 2026, the whole-app audit's finding 1): there is ONE on the phone, `coins` here, and the
 * header, the rail, Customise and the Shop all draw it. Whatever may have moved coins says so (`coinsMoved`, or
 * `refreshIdentity` where items moved too), and an answer that carries the balance lands here (`coinsSaid`). Every
 * place that does is listed and proved by scripts/coin-balance-check.tsx.
 */
import { useEffect, useState } from "react";

import { useAccount } from "@/lib/account/accountApi";
import { forgetGameLooks } from "@/lib/skins/equipped";
import { onPaidOut } from "./paidOut";

import {
  identityBackend,
  normaliseItem,
  normaliseLoadout,
  refusalOf,
  type AvatarChoice,
  type AvatarOptions,
  isLookSlot,
  type CatalogueItem,
  type EquipSlot,
  type Loadout,
  type Refusal,
} from "./backend";

export interface MyIdentity {
  /** Whether A1's server answered (false: no backend yet, or it failed). */
  live: boolean;
  catalogue: CatalogueItem[];
  owned: ReadonlySet<string>;
  loadout: Loadout | null;
  coins: number | null;
  /** Each avatar's builder options (getAvatarOptions). */
  avatarOptions: AvatarOptions;
}

const EMPTY: MyIdentity = { live: false, catalogue: [], owned: new Set(), loadout: null, coins: null, avatarOptions: {} };

let current: MyIdentity = EMPTY;
let loading: Promise<MyIdentity> | null = null;
/** The account `current` is about: another one signing in on this phone starts from nothing. */
let currentFor: string | null = null;
/** Goes up when `current` is forgotten: an answer asked for before that is the last account's, and never lands. */
let forgotten = 0;
const listeners = new Set<(v: MyIdentity) => void>();

function publish(next: MyIdentity): MyIdentity {
  current = next;
  for (const fn of listeners) fn(next);
  return next;
}

/* ------------------------------------------------------------------ the coin balance */

/** A phone page opened this long after the last balance reads it again (a prize or refund paid while it was away). */
export const COINS_AGAIN_MS = 60_000;
/** Readings are numbered as they start, so a slow one that began before a purchase never undoes the one after it. */
let coinsTurns = 0;
let coinsLanded = 0;
let coinsAt = 0;

/** The next reading's number: taken when the server is asked, or when an answer that already holds the balance lands. */
export function coinsTurn(): number {
  return ++coinsTurns;
}

/** The server's balance from the reading numbered `turn`: shown everywhere at once, unless a later one already is. */
export function coinsSaid(turn: number, coins: number | null | undefined): void {
  if (typeof coins !== "number" || !Number.isFinite(coins) || turn <= coinsLanded) return;
  coinsLanded = turn;
  coinsAt = Date.now();
  if (coins !== current.coins) publish({ ...current, coins });
}

/**
 * Coins may have been spent, given back or earned: reads the balance alone and shows it everywhere. A failed or refused
 * read keeps what is shown. Never throws, so nobody has to wait for it.
 */
export async function coinsMoved(): Promise<void> {
  const since = forgotten;
  try {
    const backend = await identityBackend();
    if (!backend) return;
    const turn = coinsTurn();
    const wallet = await backend.getMyWallet();
    if (since === forgotten) coinsSaid(turn, wallet?.coins);
  } catch {
    /* no answer: the balance shown stays, and the next page asks again */
  }
}

/** As `coinsMoved`, for rewards settled by the badges' sync: only once a balance has been asked for, as the first one waits for that sync. */
export function rewardsMoved(): void {
  if (coinsTurns > 0) void coinsMoved();
}

/** Reads the catalogue, wallet, inventory and loadout (one round of A1's calls). */
export function refreshIdentity(): Promise<MyIdentity> {
  const since = forgotten;
  loading = (async () => {
    const backend = await identityBackend();
    if (!backend) return publish(EMPTY);
    // C2: the rewards every account is owed (sign-up coins, a Founding Player's) are settled first, so the coin
    // counter's first balance includes them (badgesApi.ts; never longer than its short wait).
    await import("@/lib/badges/badgesApi").then((m) => m.rewardsSettled()).catch(() => undefined);
    try {
      const turn = coinsTurn();
      const [catalogue, wallet, inventory, loadout, avatarOptions] = await Promise.all([
        backend.getCatalogue(),
        backend.getMyWallet(),
        backend.getMyInventory(),
        backend.getMyLoadout(),
        backend.getAvatarOptions().catch(() => ({}) as AvatarOptions),
      ]);
      if (since !== forgotten) return current;
      coinsSaid(turn, wallet?.coins);
      return publish({
        live: true,
        catalogue: (catalogue ?? []).map(normaliseItem).filter((i): i is CatalogueItem => i !== null),
        owned: new Set(Array.isArray(inventory) ? inventory.filter((x): x is string => typeof x === "string") : []),
        loadout: normaliseLoadout(loadout),
        // The latest reading's (a later one may have landed first; a refused one keeps the last).
        coins: current.coins,
        avatarOptions: avatarOptions && typeof avatarOptions === "object" ? avatarOptions : {},
      });
    } catch {
      // A read again that fails keeps what the last one said (a blip after a purchase never empties the card or the coins).
      return since !== forgotten || current.live ? current : publish({ ...EMPTY, coins: current.coins });
    }
  })();
  return loading;
}

// The pass paid something out (passApi.ts): the shared balance and the owned items are read again.
onPaidOut(() => void refreshIdentity());

/** The identity of a signed-in device (EMPTY for a guest or before the account is known). */
export function useMyIdentity(): MyIdentity {
  const account = useAccount();
  const [state, setState] = useState<MyIdentity>(current);
  const userId = account.kind === "account" ? account.userId : null;
  useEffect(() => {
    if (!userId) return;
    // Another account on this phone: never the last one's coins, items or card.
    if (currentFor !== null && currentFor !== userId) resetIdentity();
    currentFor = userId;
    listeners.add(setState);
    setState(current);
    if (!loading) void refreshIdentity();
    else if (coinsAt > 0 && Date.now() - coinsAt > COINS_AGAIN_MS) {
      coinsAt = Date.now();
      void coinsMoved();
    }
    return () => {
      listeners.delete(setState);
    };
  }, [userId]);
  return userId && (currentFor === null || currentFor === userId) ? state : EMPTY;
}

/** Forgets the cached identity (a sign-out, a check). */
export function resetIdentity(): void {
  loading = null;
  currentFor = null;
  forgotten += 1;
  // A reading still on its way was the last account's: it can't land.
  coinsLanded = coinsTurns;
  coinsAt = 0;
  publish(EMPTY);
}

/**
 * Saves one slot; A1 answers saved (with the loadout) or refused. A game-look slot (card back, game skin, world theme)
 * also drops the live stages' last read (src/lib/skins/equipped.ts), so the next round draws the new look.
 */
export async function saveSlot(slot: EquipSlot, itemId: string | null): Promise<{ ok: true } | Refusal> {
  const backend = await identityBackend();
  if (!backend) return { ok: false, reason: "not_ready", message: "Saving your card isn’t ready yet. Try again soon." };
  try {
    const answer = await backend.equip(slot, itemId);
    const refused = refusalOf(answer);
    if (refused) return refused;
    const loadout = normaliseLoadout((answer as { loadout?: unknown }).loadout);
    const was = current.loadout;
    const fallback: Loadout = isLookSlot(slot)
      ? { ...was, slots: { ...was?.slots }, avatar: was?.avatar ?? null, gameLooks: { ...was?.gameLooks, [slot]: itemId } }
      : { ...was, slots: { ...was?.slots, [slot]: itemId }, avatar: was?.avatar ?? null };
    publish({ ...current, loadout: loadout ?? fallback });
    if (isLookSlot(slot)) forgetGameLooks();
    return { ok: true };
  } catch {
    return { ok: false, reason: "error", message: "That didn’t save. Check your connection and try again." };
  }
}

/** Saves the avatar (all three parts at once). */
export async function saveAvatar(choice: AvatarChoice): Promise<{ ok: true } | Refusal> {
  const backend = await identityBackend();
  if (!backend) return { ok: false, reason: "not_ready", message: "Saving your card isn’t ready yet. Try again soon." };
  try {
    const answer = await backend.setAvatar(choice);
    const refused = refusalOf(answer);
    if (refused) return refused;
    const loadout = normaliseLoadout((answer as { loadout?: unknown }).loadout);
    publish({ ...current, loadout: loadout ?? { slots: current.loadout?.slots ?? {}, avatar: choice } });
    return { ok: true };
  } catch {
    return { ok: false, reason: "error", message: "That didn’t save. Check your connection and try again." };
  }
}
