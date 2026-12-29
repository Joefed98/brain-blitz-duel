import { useEffect, useState } from "react";

import { Sheet } from "@/design/components";
import { APP_URL } from "@/config/appUrl";
import { TV_PATH, tvCodeShown } from "@/lib/tv/tv";

import "./tv.css";

/**
 * "Show on a TV" (stage 3, 4 Dec 2026; src/lib/tv/tv.ts): the lobby menu's sheet. It asks the server for the room's TV
 * code (one a room, the same for everyone who asks) and says where to enter it. The TV shows the room code, who has
 * finished, round scores once they're out and the standings; never anyone's answers.
 */
export function TvSheet({ roomId, onClose }: { roomId: string; onClose: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void import("@/lib/tv/tv.functions")
      .then(({ tvCodeFn }) => tvCodeFn({ data: { roomId } }))
      .then((answer) => {
        if (!live) return;
        if (answer?.code) setCode(answer.code);
        else setFailed(true);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [roomId]);
  const address = `${APP_URL.replace(/^https?:\/\//, "")}${TV_PATH}`;
  return (
    <Sheet title="Show on a TV" closeLabel="Close" skin="room" onClose={onClose} data={{ "data-tv-sheet": code ? "code" : failed ? "failed" : "loading" }}>
      <div className="tv-sheet-body">
        <p className="tv-sheet-note">
          On the TV or a laptop, open <b>{address}</b> and enter this code:
        </p>
        <p data-tv-sheet-code="" className="tv-sheet-code" aria-live="polite">
          {code ? tvCodeShown(code) : "–"}
        </p>
        {failed ? <p className="tv-sheet-note">Couldn’t make a code just now. Try again in a moment.</p> : null}
        <p className="tv-sheet-note">The TV shows the room code, who has finished, live scores in arcade rounds, then each round’s scores, the winner’s replay and the standings. It never shows answers while a round is being played.</p>
      </div>
    </Sheet>
  );
}
