/**
 * Connection lost, in place (24 Dec 2026; Joe's pick A): the screen on show stays, dimmed, under one panel, from the lobby to
 * the last round. Drawn only while the browser reports no connection (lib/offline/online.ts); the room's own reconnecting is
 * unchanged, and Try again asks for the same refresh the room already makes. A drop that comes back within a second shows nothing.
 */
import { useEffect, useState, type ReactNode, type RefObject } from "react";

import { Button, Icon, type IconName } from "@/design/components";
import { useOnline } from "@/lib/offline/online";

import { Dots } from "./Dots";

/** The room on this screen: null outside a joined, unfinished room. */
export interface LostRoom {
  inRound: boolean;
  refresh: () => Promise<void>;
}

const SHOW_AFTER_MS = 1_000;
const TRYING_MS = 1_500;

export function ConnectionLost({ room }: { room: RefObject<LostRoom | null> }) {
  const online = useOnline();
  const [shown, setShown] = useState<LostRoom | null>(null);
  const [trying, setTrying] = useState(false);
  useEffect(() => {
    if (online) {
      setShown(null);
      setTrying(false);
      return;
    }
    const timer = window.setTimeout(() => setShown(room.current), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [online, room]);
  useEffect(() => {
    if (!trying) return;
    const timer = window.setTimeout(() => setTrying(false), TRYING_MS);
    return () => window.clearTimeout(timer);
  }, [trying]);
  if (online || !shown) return null;
  return (
    <LostPanel
      at={shown.inRound ? "round" : "lobby"}
      note={shown.inRound ? "The round clock keeps running." : "We’ll check who’s in the room when you’re back."}
      trying={trying}
      onTry={() => {
        setTrying(true);
        void (room.current ?? shown).refresh().catch(() => {});
      }}
    />
  );
}

/** The panel itself; a live match's screen (live/games/) says its own words in it. `children` take the button's place. */
export function LostPanel({ label = "Connection lost", icon = "offline", title = "Reconnecting", note, at = "round", trying = false, onTry, children }: { label?: string; icon?: IconName; title?: string; note: string; at?: "round" | "lobby"; trying?: boolean; onTry?: () => void; children?: ReactNode }) {
  return (
    <div role="alertdialog" aria-labelledby="connection-lost" aria-describedby="connection-lost-note" data-connection-lost={at} data-skin="room" className="rl-lost">
      <div className="rl-lost-panel">
        <p className="rl-lost-label">
          <Icon name={icon} size={24} />
          {label}
        </p>
        <h2 id="connection-lost" className="rl-lost-title">
          {title}
        </h2>
        <p id="connection-lost-note" className="rl-lost-note">
          {note}
        </p>
        {children ?? (
          <Button variant="gold" size={58} block disabled={trying} onClick={onTry}>
            {trying ? <Dots className="bg-primary-foreground" /> : "Try again"}
          </Button>
        )}
      </div>
    </div>
  );
}
