/**
 * What a TV let in to Connect a TV draws over the room's own screens: its waiting page, the welcome when a room comes, and the room lost.
 * Null: the TV's ordinary page (the code entry, or TvScreen).
 */
import { useEffect, useState } from "react";

import { partyGames } from "@/lib/party/games";
import type { PuzzleType } from "@/lib/duel/types";
import type { TvPair } from "@/lib/tv/pair/useTvPair";
import type { TvCards, TvView } from "@/lib/tv/tv";

import { TvConnected, TvLost, TvWaiting } from "./TvPages";

/** How long the welcome stays: in a lobby, and when a game is already on. */
const WELCOME_MS = 9_000;
const WELCOME_BUSY_MS = 3_500;
/** After OK, long enough to see that it took. */
const WELCOME_HEARD_MS = 1_200;
/** No answer for this long: the room is lost, and says so (it goes on asking, and comes back by itself). */
const LOST_AFTER_MS = 10_000;

export type PairPage = "waiting" | "welcome" | "lost" | null;

export function usePairPage(pair: TvPair, view: TvView | null, failing: boolean, typing: boolean, soundOn: boolean): PairPage {
  const [welcomed, setWelcomed] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const tvCode = pair.room?.tvCode ?? null;
  const welcome = pair.fresh && tvCode !== null && welcomed !== tvCode;
  const shown = view !== null;
  const busy = view !== null && view.status !== "waiting";
  useEffect(() => {
    if (!welcome || !shown) return;
    const t = setTimeout(() => setWelcomed(tvCode), soundOn ? WELCOME_HEARD_MS : busy ? WELCOME_BUSY_MS : WELCOME_MS);
    return () => clearTimeout(t);
  }, [welcome, shown, busy, soundOn, tvCode]);
  useEffect(() => {
    setLost(false);
    if (!failing) return;
    const t = setTimeout(() => setLost(true), LOST_AFTER_MS);
    return () => clearTimeout(t);
  }, [failing]);
  if (!pair.on) return null;
  if (pair.room) return !view ? "waiting" : lost ? "lost" : welcome ? "welcome" : null;
  return view || typing ? null : "waiting";
}

export function PairedTv({ page, pair, view, cards, soundOn, onSoundOn, onType }: { page: Exclude<PairPage, null>; pair: TvPair; view: TvView | null; cards: TvCards; soundOn: boolean; onSoundOn: () => void; onType: () => void }) {
  if (page === "waiting" || !view || !pair.room) return <TvWaiting code={pair.code} onType={onType} />;
  if (page === "welcome") return <TvConnected view={view} cards={cards} host={pair.room.host} soundOn={soundOn} onSoundOn={onSoundOn} />;
  return <TvLost host={pair.room.host} code={pair.code} kind={pair.room.kind} onTv={!!view.game && partyGames().includes(view.game.type as PuzzleType)} round={view.round} />;
}
