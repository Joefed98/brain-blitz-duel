/**
 * What a room shows once a round is over (the reveal, the round's highlight, the podium and its play of the game), loaded
 * apart from the room itself (Dec 2026): they bring every game's reveal art and replays, about 1.7 MB of compressed code
 * that a guest used to fetch before the lobby could show. The room asks for them as it opens (`useWarmRoomReveal`), so they
 * are in memory long before the first buzzer; a part asked for sooner shows nothing until it arrives, then itself.
 */
import { Suspense, useEffect, type ComponentProps, type ComponentType } from "react";

type Parts = typeof import("./roomRevealParts");

let parts: Parts | null = null;
let loading: Promise<Parts> | null = null;

/** Loads them; a failed load is tried again by the next ask. */
export function loadRoomReveal(): Promise<Parts> {
  if (parts) return Promise.resolve(parts);
  loading ??= import("./roomRevealParts").then(
    (m) => (parts = m),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** How long a room has been open before they load: the lobby, the game's own code and its sounds come first. */
export const ROOM_REVEAL_AFTER_MS = 2500;

export function useWarmRoomReveal(): void {
  useEffect(() => {
    const timer = window.setTimeout(() => void loadRoomReveal().catch(() => undefined), ROOM_REVEAL_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
}

/** A part drawn at once when loaded; a plain component, never React.lazy, so a loaded part costs no extra frame. */
function late<K extends keyof Parts & string>(key: K) {
  const Now = (props: object) => {
    if (!parts) throw loadRoomReveal();
    const Real = parts[key] as unknown as ComponentType<object>;
    return <Real {...props} />;
  };
  const Late = (props: ComponentProps<Parts[K]>) => (
    <Suspense fallback={null}>
      <Now {...props} />
    </Suspense>
  );
  Late.displayName = `RoomReveal(${key})`;
  return Late;
}

export const AnswerReveal = late("AnswerReveal");
export const Podium = late("Podium");
export const RoundHighlight = late("RoundHighlight");
export const PlayOfTheGame = late("PlayOfTheGame");
