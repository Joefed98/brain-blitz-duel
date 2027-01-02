/**
 * The lobby's header, seat ring and share buttons (rooms and lobby build, 24 Dec 2026; Joe's pick: the seat ring with the
 * room code in its middle, then A's "code first" order under it). Display only: seats, joining and the host's powers are the
 * room's. A big room (11 players and up, Standings.tsx COMPACT_ROOM_FROM) has no ring: the code and Share move into the header
 * and the ring flattens into the strip over the players, so the whole roster fits on a phone.
 */
import type { ReactNode } from "react";

import { cardPlayerFromNameplate, PlayerDisc } from "@/design/identity/card";
import { Button, Icon } from "@/design/components";
import { LOGO_PATHS } from "@/components/brand/logoGeometry";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import { MAX_PLAYERS, type DuelPlayerRow } from "@/lib/duel/types";

import { useRoomNameplate } from "./RoomPlayer";

/** The brand's bolt on Start game, in the button's own ink. */
export function StartBolt() {
  return (
    <svg viewBox="2 0 24 34" width={16} height={22} aria-hidden="true" className="shrink-0">
      <path d={LOGO_PATHS.bolt} fill="currentColor" />
    </svg>
  );
}

export function LobbyHead({ code, share, menu }: { /** A big room's code, in the header (null: the ring holds it). */ code: string | null; share?: ReactNode; menu: ReactNode }) {
  return (
    <header className="rl-head" data-lobby-head={code ? "code" : "title"}>
      {code ? (
        <>
          <h1 className="sr-only">Lobby</h1>
          <p className="rl-head-code">
            <span className="sr-only">Room code </span>
            <span className="rs-code">{code}</span>
          </p>
          {share}
        </>
      ) : (
        <h1 className="rl-title">Lobby</h1>
      )}
      <span className="rl-head-menu">{menu}</span>
    </header>
  );
}

/** Share and Copy link: two equal buttons under the ring, or (compact) the link icon and a small Share in the header. */
export function LobbyShareButtons({ copied, onCopy, onShare, compact = false }: { copied: boolean; onCopy: () => void; onShare: () => void; compact?: boolean }) {
  if (compact)
    return (
      <div className="rl-share" data-compact="" data-lobby-code-row="">
        <button type="button" aria-label={copied ? "Link copied" : "Copy link"} onClick={onCopy} className="rs-menu-btn press">
          <Icon name={copied ? "check" : "link"} size={22} />
        </button>
        <Button variant="secondary" size={44} onClick={onShare}>
          <Icon name="share" size={20} />
          Share
        </Button>
      </div>
    );
  return (
    // Secondary buttons (the gold rule: sharing is not a play action).
    <div className="rl-share" data-lobby-code-row="">
      <Button variant="secondary" size={44} onClick={onShare}>
        <Icon name="share" size={22} />
        Share
      </Button>
      <Button variant="secondary" size={44} onClick={onCopy}>
        <Icon name={copied ? "check" : "link"} size={22} />
        {copied ? "Link copied" : "Copy link"}
      </Button>
    </div>
  );
}

const SEATS = Array.from({ length: MAX_PLAYERS }, (_, i) => {
  const a = (i / MAX_PLAYERS) * Math.PI * 2;
  return { x: `${(50 + 44 * Math.sin(a)).toFixed(3)}%`, y: `${(50 - 44 * Math.cos(a)).toFixed(3)}%` };
});

/** Sixteen seats round the room code, filled clockwise from the top in the order players joined. */
export function SeatRing({ code, players, looks, plain = false }: { code: string; players: readonly DuelPlayerRow[]; looks: PlayerLooks; /** A room with a kind (rooms/KindLobby.tsx): the count alone, and a bigger ring. */ plain?: boolean }) {
  const plateOf = useRoomNameplate();
  return (
    <div className="rl-ring" data-seat-ring={players.length}>
      {/* The list under it names everyone: the ring is the same fact as a picture. */}
      <div aria-hidden="true" className="rl-seats">
        <svg viewBox="0 0 100 100" className="rl-links">
          {/* One short link between each pair of seats. */}
          <circle cx="50" cy="50" r="44" pathLength={MAX_PLAYERS} strokeDasharray="0.2 0.8" strokeDashoffset="-0.4" transform="rotate(-90 50 50)" />
        </svg>
        {SEATS.map((at, i) => {
          const player = players[i];
          return (
            <span key={i} className="rl-seat" data-filled={player ? "" : undefined} style={{ left: at.x, top: at.y }}>
              {player ? (
                <span key={player.id} className="rl-seat-in animate-pop-in">
                  <PlayerDisc player={cardPlayerFromNameplate(plateOf(player.player_slot, player.display_name, looks.get(player.player_slot)))} size={plain ? 40 : 38} />
                </span>
              ) : null}
            </span>
          );
        })}
      </div>
      <div className="rl-ring-mid">
        <p className="rl-ring-label">Room code</p>
        <p className="rs-code animate-pop-in">{code}</p>
        <p className="rl-ring-count">
          {players.length} of {MAX_PLAYERS}
          {plain ? null : " players"}
        </p>
      </div>
    </div>
  );
}
