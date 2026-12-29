/**
 * Connection lost, in place (24 Dec 2026; Joe's pick A): the screen on show stays, dimmed, under one panel, from the lobby to
 * the last round. Drawn only while the browser reports no connection (lib/offline/online.ts); the room's own reconnecting is
 * unchanged, and Try again asks for the same refresh the room already makes. A drop that comes back within a second shows nothing.
 */
import { useEffect, useState, type RefObject } from "react";

import { Button, Icon } from "@/design/components";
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
    <div role="alertdialog" aria-labelledby="connection-lost" aria-describedby="connection-lost-note" data-connection-lost={shown.inRound ? "round" : "lobby"} data-skin="room" className="rl-lost">
      <div className="rl-lost-panel">
        <p className="rl-lost-label">
          <Icon name="offline" size={24} />
          Connection lost
        </p>
        <h2 id="connection-lost" className="rl-lost-title">
          Reconnecting
        </h2>
        <p id="connection-lost-note" className="rl-lost-note">
          {shown.inRound ? "The round clock keeps running." : "We’ll check who’s in the room when you’re back."}
        </p>
        <Button
          variant="gold"
          size={58}
          block
          disabled={trying}
          onClick={() => {
            setTrying(true);
            void (room.current ?? shown).refresh().catch(() => {});
          }}
        >
          {trying ? <Dots className="bg-primary-foreground" /> : "Try again"}
        </Button>
      </div>
    </div>
  );
}
