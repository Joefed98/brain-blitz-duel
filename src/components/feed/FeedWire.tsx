import { useRouter } from "@tanstack/react-router";

import { Icon } from "@/design/components";
import { feedSentence, feedWho, feedWords, wireRow, type Feed } from "@/lib/feed/feed";

import { FeedFace, FeedLine, gameName, openFeed } from "./FeedBits";

/** Home's one live line: the newest thing, and how many more; a tap opens the page. */
export function FeedWire({ feed, now, pending }: { feed: Feed | null; now: number; pending: boolean }) {
  const router = useRouter();
  // The height of the line it stands for; never an old name.
  if (pending) return <div className="fd-wire" data-feed-wire="pending" aria-hidden="true" />;
  const row = feed ? wireRow(feed.rows) : null;
  if (!feed || !row) return null;
  const words = feedWords(row, now, gameName);
  const more = feed.rows.length - 1;
  return (
    <button type="button" className="fd-wire press" data-feed-wire={row.kind} data-k={row.kind} aria-label={`Happening now: ${feedSentence(words)}${more ? ` ${more} more` : ""}`} onClick={() => openFeed(router)}>
      <FeedFace who={feedWho(row)} size={34} />
      <span className="fd-wire-line" data-wrap-ok>
        <FeedLine words={words} />
      </span>
      <span className="fd-more">
        {more ? `${more} more` : "All"}
        <Icon name="chevron-right" size={18} />
      </span>
    </button>
  );
}
