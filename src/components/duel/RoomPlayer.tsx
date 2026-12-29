/**
 * Rooms draw their players with stage 6's player card (PR 7, 4 Dec 2026; before it, A2's strip, card and mini square,
 * 13 Nov 2026): `PlayerChip` on rows, the `FullCard` in a sheet when a row is tapped, `MiniPlayerCard` on the podium and
 * the two-player final, `PlayerDisc` in chat, awards, pings and the reveal. Names are never cut: they shrink, then take
 * two lines (FitName). This file only wires a room's cards (one batched read, useRoomCards) to them:
 *
 * - `RoomCardsHost` (round the room route) holds the room's cards by seat and the one card sheet open at a time; the
 *   room screen publishes them with `usePublishRoomCards`.
 * - `useRoomNameplate()` turns a slot, name and room look into a `NameplatePlayer` (`roomNameplate`).
 * - `RoomPlayerName` is a row's name area: the strip, as a button opening the full card when there is one. Places,
 *   scores and times stay outside it on the plain row (cosmetics never behind them).
 * - `RoomMiniCard` is a player's disc (chat, awards, pings, the reveal, the lineup): stage 6's PlayerDisc.
 *
 * Outside a room's host (practice, a friend challenge's podium) every player is drawn on their room look, colour and
 * initial, exactly as before.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { Sheet } from "@/design/components";
import { nameplateOpens, type NameplatePlayer } from "@/design/identity";
import { cardPlayerFromNameplate, FullCard, MiniPlayerCard, OpenedCard, PlayerBand, PlayerChip, PlayerDisc, StepCard, type CardPlayer } from "@/design/identity/card";
import { podiumRender } from "@/design/art/podiumArt";
import { PLAYER_COLOURS, type PlayerLook } from "@/lib/duel/playerLook";
import { roomNameplate, type RoomCardsAnswer, type RoomSeatCard } from "@/lib/identity/roomCards";
// A function declaration, so the import cycle (Standings → StandingsRow → RoomPlayer) is safe.
import { isCompactRoom } from "./Standings";
import { LeftTag } from "./LeftTag";


interface RoomCardsValue {
  /** The seat card for a slot (none for a guest, or before the cards arrive). */
  seatOf: (slot: number) => RoomSeatCard | undefined;
  /** The slots that read "Hidden player" on anything leaving the room (the share card). */
  hiddenOutside: ReadonlySet<number>;
  open: (player: NameplatePlayer) => void;
  /** How many seats the room has (its compact view from COMPACT_ROOM_FROM). */
  seats: number;
}

interface RoomCardsState {
  cards: RoomCardsAnswer;
  /** Seat id (duel_players.id) by slot. */
  slots: ReadonlyMap<number, string>;
}

const RoomCardsContext = createContext<RoomCardsValue | null>(null);
const PublishContext = createContext<((state: RoomCardsState | null) => void) | null>(null);

/**
 * Around the room route: holds the room's cards (published by the room screen, which reads them, `usePublishRoomCards`)
 * and the one full card open at a time, for every room screen below it.
 */
export function RoomCardsHost({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RoomCardsState | null>(null);
  const [shown, setShown] = useState<NameplatePlayer | null>(null);
  const seatOf = useCallback(
    (slot: number) => {
      const id = state?.slots.get(slot);
      return id ? state?.cards.cards[id] : undefined;
    },
    [state],
  );
  const hiddenOutside = useMemo(() => {
    const out = new Set<number>();
    if (!state) return out;
    const hidden = new Set(state.cards.hiddenOutside);
    for (const [slot, id] of state.slots) if (hidden.has(id)) out.add(slot);
    return out;
  }, [state]);
  const seats = state?.slots.size ?? 0;
  const value = useMemo<RoomCardsValue>(() => ({ seatOf, hiddenOutside, open: setShown, seats }), [seatOf, hiddenOutside, seats]);
  return (
    <PublishContext.Provider value={setState}>
      <RoomCardsContext.Provider value={value}>
        {children}
        <RoomCardSheet player={shown} onClose={() => setShown(null)} />
      </RoomCardsContext.Provider>
    </PublishContext.Provider>
  );
}

/** A player's full card (stage 6) in a sheet, opened from their row, chip or podium card. */
export function RoomCardSheet({ player, onClose, children }: { player: NameplatePlayer | null; onClose: () => void; children?: ReactNode }) {
  if (!nameplateOpens(player)) return null;
  return (
    <Sheet onClose={onClose} title={player.name} closeLabel="Close card" data={{ "data-card-sheet": "" }}>
      <div className="room-card-sheet" data-names="">
        {/* Stage 6 PR 8: the full card opens and settles (and takes the light pass on its frame) as everywhere. */}
        <OpenedCard player={cardPlayerFromNameplate(player)} />
        {children}
      </div>
    </Sheet>
  );
}

/** A player's full card as a room draws it (stage 6; 300 px, so it fits a 375 phone's sheet). Nothing without a card. */
export function RoomFullCard({ player }: { player: NameplatePlayer | null | undefined }) {
  if (!nameplateOpens(player)) return null;
  return <FullCard player={cardPlayerFromNameplate(player)} width={300} />;
}

/** A row's name area for a screen that builds its own nameplate player (stage 6's chip). */
/**
 * A room row's name area (Joe, 4 Dec 2026): an account's card band (stage 6's PlayerBand: card art, frame and name
 * colour behind the avatar and name); a guest's or hidden player's plain colour and initial; and in a room's compact
 * view (11 players and more) the chip. `size` is the avatar's px.
 */
export function RoomPlate({ player, label, signature = false, size, compact, you = false, youNote = true }: { player: NameplatePlayer; label?: string; signature?: boolean; size?: number; compact?: boolean; you?: boolean; /** The chip's "(you)" note; off where the row already says "You" (the lobby cell). */ youNote?: boolean }) {
  const ctx = useContext(RoomCardsContext);
  const small = compact ?? isCompactRoom(ctx?.seats ?? 0);
  const card = cardPlayerFromNameplate(player);
  const shown = player.kind === "hidden" ? undefined : label;
  // My own row (Joe, 4 Dec 2026: a clear "you" marker): a "You" tag on the band, "(you)" after the chip's name.
  if (card.kind === "card" && !small) return <PlayerBand player={card} label={shown} you={you} />;
  const after = you && youNote ? <span className="rs-you shrink-0 jz-text-caption">(you)</span> : undefined;
  return <PlayerChip player={card} label={shown} signature={signature} after={after} {...(size ? { size } : {})} />;
}

/** The room screen hands its cards (useRoomCards) and seats to the host; cleared when it leaves. */
export function usePublishRoomCards(cards: RoomCardsAnswer, seats: readonly { id: string; player_slot: number }[]): void {
  const publish = useContext(PublishContext);
  const key = seats.map((s) => `${s.player_slot}:${s.id}`).join(",");
  useEffect(() => {
    if (!publish) return;
    publish({ cards, slots: new Map(seats.map((s) => [s.player_slot, s.id])) });
  }, [publish, cards, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => publish?.(null), [publish]);
}

/** `(slot, name, look) => NameplatePlayer` for this room (plain room looks outside a room). */
export function useRoomNameplate(): (slot: number, name: string, look: PlayerLook | undefined) => NameplatePlayer {
  const ctx = useContext(RoomCardsContext);
  return useCallback((slot, name, look) => roomNameplate(name, look, ctx?.seatOf(slot)), [ctx]);
}

/**
 * A room row's name area: the player's nameplate strip. With a card it is a button that opens their full card (the
 * row's tap); `after` (the "(you)" note, the Left tag) sits beside the strip, never on it.
 */
export function RoomPlayerName({
  slot,
  name,
  look,
  label,
  after,
  you = false,
  youNote = true,
  className,
}: {
  slot: number;
  name: string;
  /** The desktop room panel's fit rule (6 Dec 2026). Stage 6's band and chip always fit the name (never "…"), so it changes nothing here. */
  fit?: boolean;
  look: PlayerLook | undefined;
  /** The written name when it differs from the stored one ("Nova (you)"). */
  label?: string;
  after?: ReactNode;
  /** This player's own row (its "you" marker is drawn by the plate). */
  you?: boolean;
  /** The chip's "(you)" note; off where the row already says "you" (the desktop room panel). */
  youNote?: boolean;
  className?: string;
}) {
  const ctx = useContext(RoomCardsContext);
  const player = roomNameplate(name, look, ctx?.seatOf(slot));
  const strip = <RoomPlate player={player} you={you} youNote={youNote} {...(label ? { label } : {})} />;
  const cls = `room-player${className ? ` ${className}` : ""}`;
  if (ctx && nameplateOpens(player))
    return (
      <span className={cls} data-room-plate={slot}>
        <button type="button" className="room-player-open press" data-open-card aria-label={`${name}. Open card`} onClick={() => ctx.open(player)}>
          {strip}
        </button>
        {after}
      </span>
    );
  return (
    <span className={cls} data-room-plate={slot}>
      {strip}
      {after}
    </span>
  );
}

/**
 * A player's disc (stage 6's PlayerDisc: the avatar ringed in their frame's metal; a guest's colour and initial or icon)
 * for chat, awards, pings, the reveal and the lineup. The name is never in it: the screen writes it beside.
 */
export function RoomMiniCard({ slot, name, look, size }: { slot: number | undefined; name: string; look: PlayerLook | undefined; size: number }) {
  const ctx = useContext(RoomCardsContext);
  const seat = slot === undefined ? undefined : ctx?.seatOf(slot);
  return <PlayerDisc player={cardPlayerFromNameplate(roomNameplate(name, look, seat))} size={size} />;
}

/** The full card's player for a podium step (null without a card: the step draws the room look). */
export function useRoomCardPlayer(): (slot: number, name: string) => Extract<NameplatePlayer, { kind: "card" }> | null {
  const ctx = useContext(RoomCardsContext);
  return useCallback(
    (slot, name) => {
      const seat = ctx?.seatOf(slot);
      return seat ? { kind: "card", name, card: seat.card, playerNumber: seat.playerNumber, tier: seat.tier } : null;
    },
    [ctx],
  );
}

/**
 * Stage 6's card player for a seat (stage 8 PR 2: the versus screen and the lineup draw MiniPlayerCard): an account's
 * card from the room's one batched read, or a guest's colour and initial (their room colour).
 */
export function useRoomShowPlayer(): (slot: number, name: string, look: PlayerLook | undefined) => CardPlayer {
  const ctx = useContext(RoomCardsContext);
  return useCallback(
    (slot, name, look) => {
      return cardPlayerFromNameplate(roomNameplate(name, look, ctx?.seatOf(slot)));
    },
    [ctx],
  );
}

/** Opens a player's full card in the room's one sheet (a no-op outside a room or for a player with no card). */
export function useOpenRoomCard(): (player: NameplatePlayer) => void {
  const ctx = useContext(RoomCardsContext);
  return useCallback((player) => {
    if (ctx && nameplateOpens(player)) ctx.open(player);
  }, [ctx]);
}

/** Whether this screen is inside a room (its players' cards can be drawn), not practice or a challenge's podium. */
export function useInRoom(): boolean {
  return useContext(RoomCardsContext) !== null;
}

/**
 * The podium's cards (stage 6, PR 7): the top three as mini cards, 1st across the width at 96 px and 2nd and 3rd side
 * by side under it at 56 px; the two-player final's pair side by side at 56 px. A guest's card is their colour and
 * initial. Places and totals stay on the plinths and rows under it, never on a card. A tap on a card opens the full card.
 */
export function PodiumCards({
  top,
  pair = false,
  steps = false,
  mySlot,
}: {
  top: readonly { slot: number; name: string; position: number; look: PlayerLook | undefined; left?: boolean }[];
  /** The two-player final: both cards side by side, the same size. */
  pair?: boolean;
  /** The match finish (24 Dec 2026): each card stands on its podium step (StepCard), over the plinths behind it. */
  steps?: boolean;
  /** This phone's own seat ("Maya (you)" on its step card). */
  mySlot?: number;
}) {
  const ctx = useContext(RoomCardsContext);
  if (!ctx || !top.length) return null;
  return (
    <ol className="room-podium-cards" aria-label={pair ? "Players" : "Top three"} data-podium-cards={top.length} data-pair={pair ? "" : undefined} data-steps={steps ? "" : undefined}>
      {top.map((p, i) => {
        const player = roomNameplate(p.name, p.look, ctx.seatOf(p.slot));
        // On the steps joint winners stand equal, at every screen height.
        const height = !pair && (steps ? p.position === 1 : i === 0) ? 96 : 56;
        const colour = p.look ? PLAYER_COLOURS[p.look.colour]?.hex : undefined;
        const card = steps ? <StepCard player={cardPlayerFromNameplate(player)} height={height} edge={colour} you={p.slot === mySlot} /> : <MiniPlayerCard player={cardPlayerFromNameplate(player)} height={height} />;
        return (
          <li key={p.slot} className="room-podium-card" data-podium-card={i + 1} data-place={p.position} data-left={p.left ? "" : undefined} style={steps ? stepSpace(p.position === 1 ? 1 : ((i + 1) as 1 | 2 | 3)) : undefined}>
            {(() => {
              const shown = nameplateOpens(player) ? (
                <button type="button" className="room-podium-open press" data-open-card data-skin-off="" aria-label={`${p.name}${p.left ? ", left" : ""}. Open card`} onClick={() => ctx.open(player)}>
                  {card}
                </button>
              ) : (
                <span className="room-podium-plain">{card}</span>
              );
              // A player who has gone (F10): the tag on the card's corner, in a box only they get, so everyone else's
              // markup and the page's layout are unchanged.
              return p.left ? (
                <span className="room-podium-box">
                  {shown}
                  <LeftTag />
                </span>
              ) : (
                shown
              );
            })()}
          </li>
        );
      })}
    </ol>
  );
}

/** The step under a card, as wide and tall as its plinth's render, so the card's foot rests on the block's top. */
function stepSpace(place: 1 | 2 | 3): CSSProperties | undefined {
  const render = podiumRender(place);
  return render ? ({ ["--step-ratio" as string]: `${render.width} / ${render.height}` } as CSSProperties) : undefined;
}

const NO_SLOTS: ReadonlySet<number> = new Set();

/**
 * The room's slots that read "Hidden player" on anything that leaves the room (the share card's image; Joe, 13 Nov 2026).
 * Empty outside a room.
 */
export function useRoomHiddenOutside(): ReadonlySet<number> {
  return useContext(RoomCardsContext)?.hiddenOutside ?? NO_SLOTS;
}
