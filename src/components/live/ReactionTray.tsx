import { useMemo } from "react";

import { Emote } from "@/components/cosmetics/Emote";
import { emoteCode, emoteOf, reactionEmotes } from "@/design/identity/cosmetics";
import { cosmeticsOf, useCosmetics } from "@/lib/cosmetics/cosmeticsStore";
import { trayReactions } from "@/lib/live/watchReactions";

/** A reaction's name for its button: an emote's label, or the emoji itself. */
function labelOf(code: string): string {
  return emoteOf(code)?.label ?? code;
}

/** One reaction's face: an emote's approved art, or the emoji. */
export function ReactionFace({ code, size }: { code: string; size: number }) {
  return emoteOf(code) ? (
    <Emote code={code} height={size} />
  ) : (
    <span className="live-reaction-emoji" style={{ fontSize: Math.round(size * 0.8) }}>
      {code}
    </span>
  );
}

/**
 * The finished player's reaction tray (stage 3 PR 6): four buttons, the first emote of each reaction pack they have
 * equipped, then the room's emoji (watchReactions.ts). A tap sends through `onReact` (useRoomChat's react: the server
 * checks it and sends it on the round's watch topic).
 */
export function ReactionTray({ myKey, onReact }: { myKey: string | null; onReact: (code: string) => void }) {
  useCosmetics([myKey]);
  const packs = cosmeticsOf(myKey).reactions;
  const codes = useMemo(
    () => trayReactions(packs.filter((pack) => reactionEmotes(pack).length > 0).map((pack) => emoteCode(pack, 0))),
    [packs],
  );
  return (
    <div data-reaction-tray className="live-reaction-tray">
      {codes.map((code) => (
        <button
          key={code}
          type="button"
          data-reaction={code}
          aria-label={`React ${labelOf(code)}`}
          onClick={() => onReact(code)}
          className="press live-reaction-button"
        >
          <ReactionFace code={code} size={28} />
        </button>
      ))}
    </div>
  );
}
