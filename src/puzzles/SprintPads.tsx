import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { SprintInput, SprintInputKind } from "@/lib/duel/sprint";
import { SprintContacts, SPRINT_PLANT_MS } from "./sprintContacts";

type Props = {
  stamp: () => number;
  commit: (moves: SprintInput[], pending: boolean) => void;
  locked: boolean;
  crossing: boolean;
};

function raceKey(key: string): SprintInputKind | null {
  switch (key.toLowerCase()) {
    case "f":
    case "arrowleft":
      return "L";
    case "j":
    case "arrowright":
      return "R";
    case " ":
    case "arrowup":
      return "J";
    case "s":
    case "arrowdown":
      return "D";
    default:
      return null;
  }
}

/** Two full-height halves. Keep an actual pointer even if it crosses the
 * seam or ends off the track. The last event can be the entire swipe. */
export function SprintPads(props: Props) {
  const [contacts] = useState(() => new SprintContacts());
  const timers = useRef(new Map<number, number>());
  const latest = useRef(props);
  latest.current = props;
  const send = (moves: SprintInput[]) => latest.current.commit(moves, contacts.pending);
  const clear = (id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  };
  useEffect(() => {
    const held = timers.current;
    const key = (e: KeyboardEvent) => {
      const { locked, crossing, stamp, commit } = latest.current;
      if (
        locked ||
        crossing ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest("input, textarea, select, [contenteditable=true], [role=dialog]")
      )
        return;
      if (document.querySelector("dialog[open], [aria-modal=true]")) return;
      const k = raceKey(e.key);
      if (!k) return;
      e.preventDefault();
      if (e.repeat) return;
      commit(contacts.key(k, stamp()), contacts.pending);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      held.forEach((id) => window.clearTimeout(id));
      held.clear();
    };
  }, [contacts]);
  const down = (e: PointerEvent<HTMLButtonElement>, side: "L" | "R") => {
    if (e.button !== 0 || props.locked || props.crossing) return;
    e.preventDefault();
    const id = e.pointerId;
    clear(id);
    const t = props.stamp();
    const el = e.currentTarget;
    if (e.isTrusted) el.setPointerCapture(id);
    const box = el.getBoundingClientRect();
    el.style.setProperty("--tap-x", e.clientX - box.left + "px");
    el.style.setProperty("--tap-y", e.clientY - box.top + "px");
    send(contacts.down(id, e.clientX, e.clientY, side, t));
    timers.current.set(
      id,
      window.setTimeout(() => {
        timers.current.delete(id);
        send(contacts.plant(id));
      }, SPRINT_PLANT_MS),
    );
  };
  const move = (e: PointerEvent<HTMLButtonElement>, release = false) => {
    const id = e.pointerId;
    if (!release && !e.buttons && e.pointerType === "mouse" && !timers.current.has(id)) return;
    const batch = contacts.move(id, e.clientX, e.clientY, props.stamp(), release);
    if (release || batch.length) clear(id);
    if (batch.length || release) send(batch);
  };
  const cancel = (e: PointerEvent<HTMLButtonElement>) => {
    clear(e.pointerId);
    send(contacts.cancel(e.pointerId));
  };
  return (
    <div
      className="sprint-pads"
      data-game-controls="pad"
      data-stride=""
      onContextMenu={(e) => e.preventDefault()}
    >
      {(["L", "R"] as const).map((side) => (
        <button
          key={side}
          type="button"
          className="sprint-pad"
          data-sprint-pad={side}
          disabled={props.locked}
          onPointerDown={(e) => down(e, side)}
          onPointerMove={(e) => move(e)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onClick={(e) => {
            if (!props.crossing && e.detail === 0 && e.isTrusted)
              send(contacts.key(side, props.stamp()));
          }}
          aria-label={(side === "L" ? "Left" : "Right") + " step. Swipe up to jump or down to dip."}
        />
      ))}
    </div>
  );
}
