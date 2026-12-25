import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { useClock } from "@/components/app/useClock";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { FeedList } from "@/components/feed/FeedRows";
import { openFromHome } from "@/components/home/HomeSections";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { Button, EmptyState, Icon, SkeletonPage } from "@/design/components";
import { useAccount } from "@/lib/account/accountApi";
import { APP_NAME } from "@/lib/brand";
import { FEED_FILTERS, FEED_FILTER_LABEL, feedEnd, inFilter, type FeedFilter } from "@/lib/feed/feed";
import { useFeed } from "@/lib/feed/useFeed";
import { backOrHome } from "@/lib/nav/appBack";

/**
 * /happening, "Happening now" (the event feed's full stream; Joe, 25 Dec 2026, docs/event-feed.md): Home's line and
 * Compete's panel open it. Everything the player may see, newest first, with Friends, Ranked and Events to narrow it.
 */
export const Route = createFileRoute("/happening")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `${APP_NAME} happening now` },
      { name: "description", content: `What’s happening now on ${APP_NAME}.` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HappeningPage,
});

function HappeningPage() {
  return (
    <OnlineOnly body="This page needs a connection. Practice still works.">
      <Happening />
    </OnlineOnly>
  );
}

function Happening() {
  const router = useRouter();
  const account = useAccount();
  const { settled, feed } = useFeed(account.kind === "unknown" ? undefined : account.kind === "account" ? account.userId : null);
  const now = useClock();
  const [filter, setFilter] = useState<FeedFilter>("all");
  const all = feed?.rows ?? [];
  const rows = all.filter((r) => inFilter(r, filter));
  // Ranked only for a player it is open to.
  const filters = FEED_FILTERS.filter((f) => f !== "ranked" || feed?.ranked);
  const addFriend = feed?.noFriends && (filter === "all" || filter === "friends") ? <AddFriendRow onClick={() => openFromHome(router, "/friends", { add: "1" })} /> : null;
  return (
    <PhoneShell skin="profile" bare results slate>
      <div className="fd-page" data-feed-page={settled ? (all.length ? "ready" : "empty") : "loading"}>
        <header className="cz-head">
          <span className="cz-head-title">
            <Button variant="icon" aria-label="Back" onClick={() => backOrHome(router as never, "/")} className="-ml-2.5">
              <Icon name="back" size={22} />
            </Button>
            <h1 className="fd-title">Happening now</h1>
          </span>
        </header>
        {!settled ? (
          <SkeletonPage label="Loading what’s happening" rows={6} />
        ) : all.length || addFriend ? (
          <>
            <div className="fd-chips" role="group" aria-label="Show">
              {filters.map((f) => (
                <button key={f} type="button" className="fd-chip press" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {FEED_FILTER_LABEL[f]}
                </button>
              ))}
            </div>
            {rows.length || addFriend ? <FeedList rows={rows} now={now} before={addFriend} /> : null}
            <p className="fd-end">{rows.length ? feedEnd(rows, now) : "Nothing here yet this week."}</p>
          </>
        ) : (
          <EmptyState
            layout="card"
            title="Nothing happening yet"
            body="Results, records and challenges land here."
            action={{ label: "Play a game", onClick: () => openFromHome(router, "/practice") }}
          />
        )}
      </div>
    </PhoneShell>
  );
}

function AddFriendRow({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="fd-row press" data-feed-row="add" onClick={onClick}>
      <span className="fd-round" aria-hidden="true">
        <Icon name="addfriend" size={22} />
      </span>
      <span className="fd-text">
        <span className="fd-line">
          <b>Add a friend</b>
        </span>
        <span className="fd-sub" data-wrap-ok>
          Their results, bests and challenges land here
        </span>
      </span>
      <span className="fd-right">
        <Icon name="chevron-right" size={20} />
      </span>
    </button>
  );
}
