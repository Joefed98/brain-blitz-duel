/**
 * The event feed's rows (docs/event-feed.md; the signed mockup's direction A, "the wire"): Compete's panel and the page's
 * list. The words are src/lib/feed/feed.ts; the colours feed.css, one a kind. Home's one line is FeedWire.tsx.
 */
import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { MoreLink } from "@/components/app/MoreLink";
import { openFromHome } from "@/components/home/HomeSections";
import { Icon, LiveTag, SectionHeader, Skeleton } from "@/design/components";
import { badgeRender } from "@/design/art/rewardArt";
import { FEED_PANEL, feedSentence, feedWho, feedWords, type Feed, type FeedRow, type FeedWords } from "@/lib/feed/feed";
import { useKeptRoom } from "@/lib/keptRoom";
import { gamePageLink } from "@/lib/nav/gamePage";

import { FeedFace, FeedLine, gameName, openFeed, TierEmblem } from "./FeedBits";
import { FeedSheet } from "./FeedSheet";

/** What stands at the row's right: the figure, an emblem, a badge or the way in, with when under it. */
function Right({ row, words }: { row: FeedRow; words: FeedWords }): ReactNode {
  const src = row.kind === "badge" ? badgeRender(row.badge) : null;
  const top =
    row.kind === "live" ? (
      <LiveTag />
    ) : row.kind === "event" ? (
      <span className="fd-go">{row.entered || row.live ? "Open" : "Enter"}</span>
    ) : (row.kind === "tier" || row.kind === "passed" || row.kind === "near") && row.tier ? (
      <TierEmblem tier={row.tier} size={32} />
    ) : src ? (
      <img className="fd-badge" src={src} alt="" draggable={false} />
    ) : words.figure ? (
      <b className="fd-fig">{words.figure}</b>
    ) : words.when ? null : (
      <Icon name="chevron-right" size={20} />
    );
  return (
    <>
      {top}
      {words.when ? <span className="fd-when">{words.when}</span> : null}
    </>
  );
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
                </span>
                <span className="fd-right">
                  <Right row={row} words={words} />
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
export function FeedPanel({ feed, now, settled = true }: { feed: Feed | null; now: number; settled?: boolean }) {
  const router = useRouter();
  const room = useKeptRoom("feed", "[data-feed-panel]", !settled);
  if (!feed && room !== null) return <Skeleton kind="card" height={room} />;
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
