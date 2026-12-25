/** The small parts Home's line, the rows and the sheet share (docs/event-feed.md). Light: Home loads this file. */
import type { useRouter } from "@tanstack/react-router";

import { openFromHome } from "@/components/home/HomeSections";
import { NAV_ART } from "@/components/nav/navArt.data";
import { emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
import { PlayerDisc } from "@/design/identity/card";
import { nameplateLook } from "@/design/identity/nameplate";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import type { FeedWho, FeedWords } from "@/lib/feed/feed";

export const FEED_PATH = "/happening";
export const gameName = (type: string) => puzzleName(type as PuzzleType);
export const openFeed = (router: ReturnType<typeof useRouter>) => openFromHome(router, FEED_PATH);

/** The row's player, or the trophy for a tournament. */
export function FeedFace({ who, size }: { who: FeedWho | null; size: number }) {
  if (!who)
    return (
      <span className="fd-round" aria-hidden="true">
        <img src={NAV_ART.tournaments.urls[1]} alt="" draggable={false} />
      </span>
    );
  return (
    <PlayerDisc
      size={size}
      player={who.card ? { kind: "card", name: who.name, look: nameplateLook(who.card) } : { kind: "guest", name: who.name, guestColour: who.colour ?? 0 }}
    />
  );
}

export function FeedLine({ words }: { words: FeedWords }) {
  return (
    <>
      {words.name ? <b className="fd-name">{words.name}</b> : null}
      {words.name ? " " : null}
      {words.text.map((p, i) => (p.b ? <b key={i}>{p.t}</b> : <span key={i}>{p.t}</span>))}
    </>
  );
}

export function TierEmblem({ tier, size }: { tier: string; size: number }) {
  const src = tier === "top500" ? top500EmblemUrl() : emblemRender(tier);
  return src ? <img className="fd-emblem" src={src} width={size} height={size} alt="" draggable={false} /> : null;
}
