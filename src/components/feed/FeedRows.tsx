/**
 * The event feed's rows (docs/event-feed.md; the signed mockup's direction A, "the wire"): Compete's panel and the page's
 * list. The words are src/lib/feed/feed.ts; the colours feed.css, one a kind. Home's one line is FeedWire.tsx.
 */
import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { MoreLink } from "@/components/app/MoreLink";
import { openFromHome } from "@/components/home/HomeSections";
import { Icon, LiveTag, SectionHeader } from "@/design/components";
import { badgeRender } from "@/design/art/rewardArt";
import type { PuzzleType } from "@/lib/duel/types";
import { FEED_PANEL, feedSentence, feedWho, feedWords, type Feed, type FeedRow } from "@/lib/feed/feed";
import { gamePageLink } from "@/lib/nav/gamePage";

import { FeedFace, FeedLine, gameName, openFeed, TierEmblem } from "./FeedBits";
import { FeedSheet } from "./FeedSheet";

/** What stands at the row's right: a game, a figure, an emblem, a badge, or the way in. */
function Right({ row }: { row: FeedRow }): ReactNode {
  switch (row.kind) {
    case "challenge":
      return row.game ? <GameIcon type={row.game as PuzzleType} size={40} /> : <Icon name="chevron-right" size={20} />;
    case "king":
    case "mine":
      return <GameIcon type={row.game as PuzzleType} size={40} />;
    case "live":
      return <LiveTag />;
    case "tier":
    case "passed":
      return <TierEmblem tier={row.tier} size={40} />;
    case "near":
      return row.tier ? <TierEmblem tier={row.tier} size={40} /> : <Icon name="chevron-right" size={20} />;
    case "best":
      return <b className="fd-fig">{row.score}</b>;
    case "daily":
      return <b className="fd-fig">{row.total.toLocaleString("en-GB")}</b>;
    case "result":
      return row.score ? <b className="fd-fig">{row.score}</b> : <Icon name="chevron-right" size={20} />;
    case "event":
      return <span className="fd-go">{row.entered || row.live ? "Open" : "Enter"}</span>;
    case "badge": {
      const src = badgeRender(row.badge);
      return src ? <img className="fd-badge" src={src} alt="" draggable={false} /> : null;
    }
  }
}

/** Where a row goes at once; null opens its sheet. */
function straightTo(row: FeedRow): { to: string; search?: Record<string, string> } | null {
  switch (row.kind) {
    case "event":
      return { to: "/tournament", search: { id: row.event } };
    case "daily":
      return { to: "/daily-board", search: { kind: row.daily } };
    case "near":
      return { to: "/leaderboards", search: { board: "joulz", scope: row.country ? "country" : "global" } };
    case "badge":
      return { to: "/badges" };
    case "mine":
      return gamePageLink(row.game);
    case "king":
      return row.who.me ? gamePageLink(row.game) : null;
    case "tier":
      return row.who.me ? { to: "/tiers" } : null;
    default:
      return null;
  }
}

/** A panel of rows, each a button; the sheet of the one that was tapped. */
export function FeedList({ rows, now, before }: { rows: readonly FeedRow[]; now: number; before?: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState<FeedRow | null>(null);
  const tap = (row: FeedRow) => {
    const go = straightTo(row);
    if (go) openFromHome(router, go.to, go.search);
    else setOpen(row);
  };
  return (
    <>
      <ul className="fd-rows jz-panel jz-lit" data-feed-rows>
        {before ? <li>{before}</li> : null}
        {rows.map((row) => {
          const words = feedWords(row, now, gameName);
          return (
            <li key={row.id}>
              <button type="button" className="fd-row press" data-feed-row={row.kind} data-k={row.kind} aria-label={feedSentence(words)} onClick={() => tap(row)}>
                <FeedFace who={feedWho(row)} size={40} />
                <span className="fd-text">
                  <span className="fd-line" data-wrap-ok>
                    <FeedLine words={words} />
                  </span>
                  <span className="fd-sub" data-wrap-ok>
                    {words.sub}
                  </span>
                </span>
                <span className="fd-right">
                  <Right row={row} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {open ? <FeedSheet row={open} now={now} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Compete's section: the newest four, and the way to the rest. */
export function FeedPanel({ feed, now }: { feed: Feed | null; now: number }) {
  const router = useRouter();
  if (!feed?.rows.length) return null;
  return (
    <section aria-label="Happening now" className="jz-page-section" data-feed-panel>
      <SectionHeader
        title="Happening now"
        right={
          <MoreLink label="Everything happening now" onClick={() => openFeed(router)}>
            All
          </MoreLink>
        }
      />
      <FeedList rows={feed.rows.slice(0, FEED_PANEL)} now={now} />
    </section>
  );
}
