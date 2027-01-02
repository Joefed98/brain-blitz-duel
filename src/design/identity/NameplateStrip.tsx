/**
 * The one way to draw a player in a list row (Joe's rule, 11 Nov 2026: a player's card, avatar and frame show wherever
 * they appear). Leaderboards (W4a) use it; W4b's tournament boards and W4c's brackets switch to it. How to use it:
 * docs/nameplate.md.
 *
 * - `NameplateStrip` draws the name area only (cosmetics never behind places, scores or times): a visible account's
 *   nameplate strip (card art band, frame, avatar, name colour, tier emblem, badges), a guest's colour and initial, or a
 *   hidden player's plain neutral disc and "Hidden player". It is never a button: the row decides what a tap does,
 *   with `nameplateOpens(player)` saying whether it may open the card.
 * - `NameplateSheet` is the tap-to-open full card (A2's PlayerCard with title and badges); it draws nothing for a
 *   player who may not be opened. `useNameplateSheet()` holds the one open at a time.
 */
import { useState, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { Sheet } from "@/design/components";
import { titleName } from "@/lib/badges/catalogue";

import { nameplateLook, nameplateName, nameplateOpens, type NameplatePlayer } from "./nameplate";
import { FitName } from "./NameFit";
import { CardStrip, PlayerCard } from "./PlayerCard";

/**
 * A player's name area in a row. `label` overrides the written name (e.g. "Nova (you)"); never for a hidden player.
 * `fitName` draws the name whole, shrunk to fit, never "…" (Joe's rule, 4 Dec 2026; the boards' rows). `fit` (the
 * desktop room panel, 6 Dec 2026) draws it by the app's fit rule (FitText: whole at its size, else smaller down to 10 px,
 * else two lines at 10 px; never "…"); with neither the name keeps its one line and ellipsis.
 */
export function NameplateStrip({
  player,
  label,
  fitName = false,
  fit = false,
}: {
  player: NameplatePlayer;
  label?: string;
  fitName?: boolean;
  fit?: boolean;
}) {
  if (player.kind === "hidden") {
    return (
      <span className="nameplate" data-nameplate="hidden" data-hidden-player="">
        <span className="nameplate-disc" aria-hidden="true" data-hidden-disc="" />
        {fit ? (
          <FitText className="nameplate-name jz-name" data-plain-hidden="">
            {nameplateName(player)}
          </FitText>
        ) : (
          <span className="nameplate-name jz-name" data-ellipsis="" data-plain-hidden="">
            {nameplateName(player)}
          </span>
        )}
      </span>
    );
  }
  const name = label ?? player.name;
  if (player.kind === "plain") {
    return (
      <span className="nameplate" data-nameplate="plain">
        {player.colour === null ? (
          <span className="nameplate-disc" aria-hidden="true" data-initial="">
            {player.name.slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <PlayerBadge look={{ colour: player.colour, icon: player.icon ?? null }} name={player.name} size={36} />
        )}
        {fitName ? (
          <FitName className="nameplate-name jz-name" text={name} />
        ) : fit ? (
          <FitText className="nameplate-name jz-name">{name}</FitText>
        ) : (
          <span className="nameplate-name jz-name" data-ellipsis="">
            {name}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="nameplate" data-nameplate="card">
      <CardStrip
        look={nameplateLook(player.card)}
        name={name}
        playerNumber={player.playerNumber ?? null}
        tier={player.tier ?? null}
        badges={player.card.badges}
        fitName={fitName || fit}
      />
    </span>
  );
}

/**
 * A player's full card in a sheet, opened from their row. `children` is the line under the card (a place and score,
 * "Seed 3"…). Draws nothing unless `nameplateOpens(player)`: a hidden or plain player has no card to open.
 */
export function NameplateSheet({
  player,
  onClose,
  children,
  fitName = false,
  action,
}: {
  player: NameplatePlayer | null;
  onClose: () => void;
  children?: ReactNode;
  /** A button under the card's line (a leaderboard's Career). */
  action?: ReactNode;
  /** The card's name whole, shrunk to fit, never "…" (PlayerCard's `fitName`). */
  fitName?: boolean;
}) {
  if (!nameplateOpens(player)) return null;
  return (
    <Sheet onClose={onClose} title={player.name} closeLabel="Close card" data={{ "data-card-sheet": "" }}>
      <div className="nameplate-sheet" data-names="">
        <NameplateFullCard player={player} fitName={fitName} />
        {children ? <p className="nameplate-sheet-line">{children}</p> : null}
        {action ?? null}
      </div>
    </Sheet>
  );
}

/**
 * A player's full card as their row opens it (A2's PlayerCard with title and badges), for a sheet that holds more than
 * the card (the lobby's report reasons). Nothing for a player who may not be opened.
 */
export function NameplateFullCard({ player, fitName = false }: { player: NameplatePlayer | null | undefined; fitName?: boolean }) {
  if (!nameplateOpens(player)) return null;
  return (
    // The card is signed art on a page of app chrome, as a game's board is (data-skin-off).
    <div data-skin-off="" className="contents">
      <PlayerCard
        look={nameplateLook(player.card)}
        name={player.name}
        playerNumber={player.playerNumber ?? null}
        title={titleName(player.card.title)}
        badges={player.card.badges}
        label={`${player.name}’s card`}
        fitName={fitName}
      />
    </div>
  );
}

/** The row whose card is open (one at a time): `[open, openRow, close]`. */
export function useNameplateSheet<T>(): [T | null, (row: T) => void, () => void] {
  const [open, setOpen] = useState<T | null>(null);
  return [open, setOpen, () => setOpen(null)];
}
