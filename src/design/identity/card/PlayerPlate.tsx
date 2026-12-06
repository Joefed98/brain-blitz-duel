/**
 * Stage 6 PR 8 (everywhere else): the card outside rooms. `PlayerPlate` is a list row's name area, the card-art band
 * for an account (PlayerBand) and the chip for a guest, a hidden player or a compact row; `PlayerCardSheet` is the
 * tap-to-open full card in a sheet; `OpenedCard` is that full card with its open and settle (rises 10 px from 97 %
 * over 320 ms, no overshoot) and, on a Legendary or Founding frame, the one light pass across the frame's metal 900 ms
 * after it opens (never looping, none under reduced motion or Battery saver). Sounds: `card.open` and `card.close`
 * (silent until Joe's recordings, manifest.ts). Rooms keep their own (RoomPlayer.tsx), with the same pieces.
 */
import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";

import { Sheet } from "@/design/components";
import { playCueSlot } from "@/lib/sound";

import { FullCard, PlayerBand, PlayerChip, type CardPlayer } from "./PlayerCards";
import { FULL_W } from "./rules";

/** The frames that take the light pass when their card opens: the Legendary frame and the two Founding frames. */
export const LIGHT_PASS_FRAMES: readonly string[] = ["frame.diamond", "frame.founding", "frame.supporter"];

/** A row's name area: the band for an account, else the chip. `you` marks my own row. */
export function PlayerPlate({ player, label, you = false, compact = false, signature = false, size }: { player: CardPlayer; label?: string | undefined; you?: boolean; compact?: boolean; signature?: boolean; size?: number }) {
  const shown = player.kind === "hidden" ? undefined : label;
  if (player.kind === "card" && !compact) return <PlayerBand player={player} label={shown} you={you} />;
  const after = you ? <span className="jzcard-you-note">(you)</span> : undefined;
  return <PlayerChip player={player} label={shown} signature={signature} after={after} {...(size ? { size } : {})} />;
}

/** The full card as it opens (in a sheet, a profile, the welcome): the open and settle, and the light pass. */
export function OpenedCard({ player, width = 300, sound = true }: { player: CardPlayer; width?: number; sound?: boolean }) {
  useEffect(() => {
    if (!sound) return;
    playCueSlot("card.open");
    return () => void playCueSlot("card.close");
  }, [sound]);
  const pass = player.kind === "card" && LIGHT_PASS_FRAMES.includes(player.look?.frame ?? "");
  const style = useMemo<CSSProperties>(() => ({ ["--jzcard-u" as string]: `${width / FULL_W}px`, width: `${width}px` }), [width]);
  return (
    <div className="jzcard-open" style={style} data-card-open="" data-light-pass={pass ? "" : undefined}>
      <FullCard player={player} width={width} />
      {pass ? <span className="jzcard-lightpass" aria-hidden="true" /> : null}
    </div>
  );
}

/** The tap-to-open full card, with the row's line under it ("1st · 6 points"); nothing for a guest or a hidden player. */
export function PlayerCardSheet({ player, onClose, children }: { player: CardPlayer | null; onClose: () => void; children?: ReactNode }) {
  if (!player || player.kind !== "card") return null;
  return (
    <Sheet onClose={onClose} title={player.name} closeLabel="Close card" data={{ "data-card-sheet": "" }}>
      <div className="jzcard-sheet-body">
        <OpenedCard player={player} />
        {children != null && children !== "" ? (
          <p className="jzcard-sheet-line" data-card-sheet-line="">
            {children}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}
