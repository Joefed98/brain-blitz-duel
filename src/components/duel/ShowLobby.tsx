/**
 * What the lobby adds while the game show is on the room's TV (docs/live/tv-show.md; the signed phones p02 and p03): each player
 * sees who they are up there and says they're ready, and the host sees who has. Shown, never waited for: the host still starts.
 */
import { useState } from "react";

import { Button, Icon } from "@/design/components";
import { cardPlayerFromNameplate, PlayerDisc } from "@/design/identity/card";
import { PLAYER_COLOURS, type PlayerLook } from "@/lib/duel/playerLook";
import { lobbyReady } from "@/lib/duel/roomFlow";
import type { DuelPlayerRow } from "@/lib/duel/types";

import { useRoomNameplate } from "./RoomPlayer";

export const OnTheTv = () => (
  <p className="rl-tv-tag" data-lobby-tv="">
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 5h18v12H3zM8 21h8" />
    </svg>
    On the TV
  </p>
);

/** A player's own badge, as the TV shows it. */
export function ShowYou({ player, look }: { player: DuelPlayerRow; look: PlayerLook | undefined }) {
  const plate = useRoomNameplate()(player.player_slot, player.display_name, look);
  const colour = look ? PLAYER_COLOURS[look.colour] : undefined;
  return (
    <section className="rl-tv-you" aria-label="You on the TV" data-lobby-tv-you="">
      <OnTheTv />
      <PlayerDisc player={cardPlayerFromNameplate(plate)} size={132} />
      <p className="rl-tv-name">{player.display_name}</p>
      <p className="rs-sub jz-text-caption">That’s you up there{colour ? `, in ${colour.name.toLowerCase()}` : ""}</p>
      {colour ? <i style={{ background: colour.hex }} /> : null}
    </section>
  );
}

/** Who is ready, as the host's first line: the host themself has nothing to say but Start. */
export function readyOf(players: readonly DuelPlayerRow[], isHostRow: (p: DuelPlayerRow) => boolean): { ready: ReadonlySet<number>; waiting: string } {
  const ready = new Set(players.filter((p) => lobbyReady(p) || isHostRow(p)).map((p) => p.player_slot));
  const rest = players.filter((p) => !ready.has(p.player_slot));
  const waiting = !rest.length ? "Everyone’s ready" : rest.length === 1 ? `Waiting for ${rest[0]!.display_name}` : rest.length === 2 ? `Waiting for ${rest[0]!.display_name} and ${rest[1]!.display_name}` : `Waiting for ${rest.length} players`;
  return { ready, waiting };
}

export const ReadyCount = ({ ready, of, waiting }: { ready: number; of: number; waiting: string }) => (
  <div className="rl-tv-count" data-lobby-ready={ready}>
    <OnTheTv />
    <h2>
      {ready} of {of} ready
    </h2>
    <p className="rs-sub jz-text-caption" data-wrap-ok="">
      {waiting}
    </p>
  </div>
);

export const ReadyMark = ({ ready, compact }: { ready: boolean; compact: boolean }) =>
  ready ? (
    <span className="rl-tv-mark" data-ready="" data-compact={compact ? "" : undefined}>
      <Icon name="check" size={compact ? 18 : 20} label="Ready" />
    </span>
  ) : compact ? null : (
    <span className="rl-tv-mark">Not yet</span>
  );

export function ReadyButton({ onReady }: { onReady: () => Promise<void> }) {
  const [sent, setSent] = useState(false);
  return (
    <Button
      variant="gold"
      data-lobby-im-ready=""
      disabled={sent}
      onClick={() => {
        setSent(true);
        onReady().catch(() => setSent(false));
      }}
    >
      I’m ready
    </Button>
  );
}
