import { FitText } from "@/components/app/FitText";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import type { FloatingReaction } from "@/lib/duel/chatConstants";
import { WATCH_FLOAT_MS } from "@/lib/live/watchReactions";
import { ReactionFace } from "./ReactionTray";

/**
 * Watch reactions rising from their senders' rows (stage 3 PR 6): each one starts at its sender's row in the live
 * standings (`[data-live-slot]`), rises smoothly to the top of the list with the sender's name and fades there, about
 * 1.4 s, eased. Reduced motion: it shows still beside the row for that time (live-standings.css). Display only, never
 * a tap target.
 */
export function ReactionFloats({
  reactions,
  slotOf,
  youKey = null,
}: {
  reactions: readonly FloatingReaction[];
  slotOf: (key: string) => number | undefined;
  /** This player's key: their own reactions are named "You". */
  youKey?: string | null;
}) {
  return (
    <div aria-hidden="true" data-reaction-floats className="live-reaction-floats">
      {reactions.map((r) => (
        <Float key={r.id} reaction={r} slot={slotOf(r.userId)} name={youKey && r.userId === youKey ? "You" : r.name} />
      ))}
    </div>
  );
}

function Float({ reaction, slot, name }: { reaction: FloatingReaction; slot: number | undefined; name: string }) {
  const self = useRef<HTMLSpanElement | null>(null);
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const layer = self.current?.parentElement;
    const wrap = layer?.parentElement;
    const row = slot === undefined ? null : wrap?.querySelector<HTMLElement>(`[data-live-slot="${slot}"]`);
    const list = row?.parentElement;
    // The row's middle, measured from the top of the list as scrolled (the layer covers the list); near the top when
    // the sender has no row.
    setTop(row && list ? Math.max(0, list.offsetTop + row.offsetTop - list.scrollTop + row.offsetHeight / 2) : 24);
  }, [slot]);
  const style = { top: top ?? 0, "--live-reaction-rise": `${top ?? 0}px`, animationDuration: `${WATCH_FLOAT_MS}ms`, visibility: top === null ? "hidden" : undefined } as CSSProperties;
  return (
    <span ref={self} data-reaction-float={reaction.emoji} className="live-reaction-float" style={style}>
      <ReactionFace code={reaction.emoji} size={26} />
      <FitText className="live-reaction-name">{name}</FitText>
    </span>
  );
}
