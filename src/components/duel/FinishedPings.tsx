import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { finishedThisRound, newFinishers, pingText, PING_SHOW_MS, type FinishedPing } from "@/lib/duel/finishedPings";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { DuelPlayerRow } from "@/lib/duel/types";
import { playCueSlot } from "@/lib/sound";

import { FitName } from "@/design/identity/card/FitName";

import { RoomMiniCard } from "./RoomPlayer";

/**
 * The pings to show now for a room round (finishedPings.ts): new finishers appear, players who
 * finish while a ping is up join it, and it clears PING_SHOW_MS after the last one joined.
 * `roundKey` names the round (a new key starts afresh); `active` is false outside the live round. `cue` is the sound of a new
 * finisher's ping (lane D, N019 in a room, N020 for a friend challenge's rivals): once for the finishers that join together.
 */
export function useFinishedPings(
  players: readonly DuelPlayerRow[],
  round: number,
  mySlot: number,
  active: boolean,
  roundKey: string,
  cue = "moment.room.finishedPing",
): FinishedPing[] {
  const [shown, setShown] = useState<FinishedPing[]>([]);
  const announced = useRef<{ key: string; slots: Set<number> }>({ key: "", slots: new Set() });
  const timer = useRef<number | undefined>(undefined);
  const fresh = finishedThisRound(players, round, mySlot);
  const signature = fresh.map((p) => `${p.slot}:${p.name}`).join("|");

  useEffect(() => {
    if (announced.current.key !== roundKey) {
      announced.current = { key: roundKey, slots: new Set() };
      window.clearTimeout(timer.current);
      setShown([]);
    }
    if (!active) return;
    const next = newFinishers(fresh, announced.current.slots);
    if (!next.length) return;
    for (const p of next) announced.current.slots.add(p.slot);
    playCueSlot(cue);
    setShown((current) => [...current, ...next]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown([]), PING_SHOW_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, active, roundKey]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return active ? shown : [];
}

/** The strip's own height: a look that hides its goal line leaves it nothing, or 1 px for a screen reader. */
const STRIP_PX = 24;

/**
 * The slim "Sam finished ✓" strip, laid over a header area it is given (absolute, never moving
 * anything): the room's score strip on puzzle screens, the arcade header's score and round label on
 * arcade play screens; never the play area, the timer or any control. Badges are the players' own
 * colours and icons (PlayerBadge), always beside their names. The sound is the hook's (useFinishedPings); display only.
 * A puzzle's strip lies over its goal line; where the game's look hides that line (Box Six, Double Take) the play area starts
 * there instead, so the strip stays in the header, as an arcade game's does (`data-ping-in-header`, game-fx.css).
 */
export function FinishedPingStrip({ pings, looks, lines = 1 }: { pings: readonly FinishedPing[]; looks: PlayerLooks; lines?: 1 | 2 }) {
  const strip = useRef<HTMLDivElement>(null);
  const [inHeader, setInHeader] = useState(false);
  const showing = pings.length > 0;
  useLayoutEffect(() => {
    const frame = strip.current?.closest('[data-frame="puzzle"]');
    if (!showing || !frame) return;
    const goal = frame.querySelector(":scope > .game-goal-line");
    setInHeader(!goal || goal.getBoundingClientRect().height < STRIP_PX);
  }, [showing]);
  if (!showing) return null;
  return (
    <div
      ref={strip}
      data-ping-in-header={inHeader ? "" : undefined}
      data-finished-ping={pings.map((p) => p.slot).join(",")}
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-20 flex min-w-0 items-center gap-1.5 rounded-full border border-border bg-card px-1.5 animate-fade-in"
    >
      <span className="flex shrink-0 items-center -space-x-1.5">
        {pings.slice(0, 3).map((p) => (
          <span key={p.slot} className="inline-flex rounded-full ring-2 ring-card"><RoomMiniCard slot={p.slot} look={looks.get(p.slot)} name={p.name} size={18} /></span>
        ))}
      </span>
      {/* Never cut (stage 6 PR 7, Joe 4 Dec 2026): the line shrinks, then (where the strip has room) takes two lines. */}
      <span className="flex min-w-0 flex-1 items-center gap-1 font-display jz-text-caption font-semibold leading-tight text-foreground">
        <FitName text={pingText(pings)} min={11} twoLines={lines === 2 || inHeader} twoLineMin={11} className="min-w-0" />
        <span className="shrink-0 text-primary">✓</span>
      </span>
    </div>
  );
}
