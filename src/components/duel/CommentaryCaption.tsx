/**
 * The commentator's caption (stage 9 PR 6; lib/sound/commentaryCaption.ts): a slim panel just above the screen's footer
 * while a commentary line plays, a small waveform beside the words, the player the moment is about named in their own
 * colour. Drawn over the screen's spare space from a zero-height anchor, so nothing moves when it comes and goes, and
 * nothing at all is in the markup until a line plays. Rooms of 3 or more, between rounds only (Standings, Podium).
 */
import { useEffect, useState, type CSSProperties } from "react";

import { PLAYER_COLOURS, type PlayerLooks } from "@/lib/duel/playerLook";
import { useReducedMotion } from "@/lib/motion";
import { COMMENTARY_CAPTION_EVENT, type CommentaryCaption as Caption } from "@/lib/sound/commentaryCaption";

/** The fade either side of the hold. */
const FADE_MS = 220;

export function CommentaryCaption({ looks }: { looks?: PlayerLooks | undefined }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<{ caption: Caption; id: number; leaving: boolean } | null>(null);
  useEffect(() => {
    let id = 0;
    const timers: number[] = [];
    const on = (event: Event) => {
      const caption = (event as CustomEvent<Caption>).detail;
      if (!caption?.parts?.length) return;
      const mine = ++id;
      setShown({ caption, id: mine, leaving: false });
      timers.push(window.setTimeout(() => setShown((s) => (s?.id === mine ? { ...s, leaving: true } : s)), caption.holdMs));
      timers.push(window.setTimeout(() => setShown((s) => (s?.id === mine ? null : s)), caption.holdMs + FADE_MS));
    };
    window.addEventListener(COMMENTARY_CAPTION_EVENT, on);
    return () => {
      window.removeEventListener(COMMENTARY_CAPTION_EVENT, on);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);
  if (!shown) return null;
  return (
    <div className="cm-caption-anchor">
      <p className="cm-caption" data-commentary-caption data-leaving={shown.leaving ? "" : undefined} data-still={reduced ? "" : undefined} role="status">
        <span className="cm-wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="cm-words" data-wrap-ok>
          {shown.caption.parts.map((part, i) => {
            if (typeof part === "string") return <span key={i}>{part}</span>;
            const colour = looks?.get(part.slot)?.colour;
            return (
              <b
                key={i}
                className="cm-name"
                style={colour !== undefined && colour < PLAYER_COLOURS.length ? ({ "--cm-name": `var(--jz-player-${colour})` } as CSSProperties) : undefined}
              >
                {part.name}
              </b>
            );
          })}
        </span>
      </p>
    </div>
  );
}
