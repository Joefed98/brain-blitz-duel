import { FitText } from "@/components/app/FitText";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { useHomeBed } from "@/lib/useScreenMusic";
import { PageAside } from "@/components/app/PageAside";
import { goToTab } from "@/components/app/AppTabBar";
import { PublicGameNext, PublicGameRow } from "@/components/app/PublicGameCard";
import { PlaceDisc } from "@/components/app/TabIcons";
import { useClock } from "@/components/app/useClock";
import { betaValue } from "@/lib/beta/betaValues";
import { readRoomHistory, type RoomRecord } from "@/lib/duel/deviceHistory";
import { ordinal } from "@/lib/duel/ordinal";
import { ptsLabel } from "@/lib/duel/resultPresentation";
import {
  publicRoomCodes,
  scheduledGames,
  ukDay,
  upcomingGames,
  type PublicGame,
} from "@/lib/publicSchedule";
import { APP_NAME } from "@/lib/brand";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { EmptyState, SectionHeader } from "@/design/components";
import { TournamentHubSections } from "@/components/tournaments/TournamentHub";
import { tournamentsBackend, useTournamentHub } from "@/lib/tournaments/tournamentsApi";
import { HallOfFame } from "@/components/tournaments/BigEventLive";
import { TOURNAMENT_KINDS_ON } from "@/config/tournamentConfig";
import { StandingPanel } from "@/components/compete/StandingPanel";
import { ScheduleToggle, TournamentsCalm, TournamentsStrip } from "@/components/compete/TournamentsStrip";
import { scheduleCount, tournamentsSection, washTier } from "@/lib/compete/strip";
import { CompeteBoards } from "@/components/leaderboards/CompeteBoards";
import { useTournamentsAccess } from "@/components/nav/navigation";
import { useRatedStatus } from "@/lib/rated/ratedApi";
import { recordRatedEvent } from "@/lib/rated/ratedEvents";
import { FeedPanel } from "@/components/feed/FeedRows";
import { useAccount } from "@/lib/account/accountApi";
import { useFeed } from "@/lib/feed/useFeed";
import { MoreLink } from "@/components/app/MoreLink";

export const Route = createFileRoute("/tournaments")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `${APP_NAME} compete` },
      {
        name: "description",
        content: `Ranked play, tournaments and leaderboards on ${APP_NAME}.`,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OfflineTournaments,
});

/** Offline practice (31 Oct 2026): with no connection, the offline state and a way to Practice. */
function OfflineTournaments() {
  // The app-wide home bed carries on here from the other tabs (docs/sound-cues/music.md).
  useHomeBed();
  return (
    <OnlineOnly tabs="tournaments" live body="Compete needs a connection. Practice still works.">
      <TournamentsTab />
    </OnlineOnly>
  );
}

/**
 * The scheduled game a result belongs to: the same room, finished between its lobby opening and four hours
 * after its start (public games share one room code, so the time tells them apart). Null: not in the
 * schedule any more, and the row says "Public game".
 */
function gameForResult(record: RoomRecord, games: readonly PublicGame[]): PublicGame | null {
  return (
    games.find((g) => g.roomCode === record.code && record.at >= g.lobbyAt && record.at <= g.startsAt + 4 * 3_600_000) ??
    null
  );
}

/**
 * Compete (the Tournaments tab, id `tournaments`; P3, 22 Nov 2026, Joe's order of 20 Nov, plan section 2.1, mockup
 * compete-mixed-phone; stage 10 PR 10.4, 4 Dec 2026): about ranked play and tournaments. First the standing
 * (StandingPanel: the rating, tier, bar and gold Find a match where rated play is open to the player, else a calm panel
 * with today's Daily place and gold "Play today's Daily"), the page washed in a placed player's tier colour; then
 * Tournaments (for players tournaments are open to, the hub with the strip of live and coming events and the week's
 * rows under "All n"; for everyone else one calm "open soon" card), with the scheduled public games where any are; then,
 * lower down, the leaderboards as tabs (CompeteBoards, stage 7's, unchanged). Nothing here changes who may see rated
 * play or tournaments: each part asks the server as before.
 */
function TournamentsTab() {
  const access = useTournamentsAccess();
  return <TournamentsScreen soon={!access.open} />;
}

function TournamentsScreen({ soon }: { soon: boolean }) {
  // `soon`: tournaments aren't open to this player (the hub is never drawn for them).
  const navigate = useNavigate();
  const router = useRouter();
  const games = useMemo(() => scheduledGames(), []);
  const now = useClock(games.flatMap((g) => [g.lobbyAt, g.startsAt]));
  const upcoming = upcomingGames(now, games);
  const [next, ...later] = upcoming;
  const [results, setResults] = useState<RoomRecord[]>([]);
  useEffect(() => {
    const codes = publicRoomCodes(games);
    setResults(readRoomHistory().filter((r) => codes.has(r.code)));
  }, [games]);
  const discord = betaValue("DISCORD_URL");
  // Wave 4 (W4b): the Arena and the daily Score Attack, once the server answers with tournaments open; until then
  // (and for anyone they aren't open to) the tab is exactly the public games below.
  const { hub: liveHub, refresh } = useTournamentHub();
  const hub = soon ? null : liveHub;
  // Stage 10 PR 10.4: the week's schedule under the strip only once "All n" is pressed.
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const openEvent = (id: string) => void navigate({ to: "/tournament", search: { id } });
  const remind = async (id: string, on: boolean) => {
    const b = await tournamentsBackend();
    await b?.remind(id, on).catch(() => undefined);
    refresh();
  };

  const nextSection = next ? (
    <section aria-label="Next up" className="jz-page-section">
      <SectionHeader title="Next public game" />
      <div className="jz-panel overflow-hidden">
        <PublicGameNext game={next} now={now} onJoin={(room) => void navigate({ to: "/duel/$code", params: { code: room } })} />
      </div>
    </section>
  ) : null;
  // Nothing scheduled (T-TournamentsEmpty; wave 1's empty-state card, E2): what to do meanwhile; the Discord button
  // only with its link. Only for a player with tournaments.
  const noneSection =
    next || soon ? null : (
      <section aria-label="No public games" className="jz-page-section">
        <EmptyState
          data-public-none
          layout="card"
          title="No public games on the calendar"
          body={discord ? "New dates go up in the beta Discord." : "New dates go up here."}
          action={
            discord
              ? { label: "Open the beta Discord", href: discord, external: true, data: { "data-discord-link": "" } }
              : { label: "Go to Practice", onClick: () => goToTab(router, "tournaments", "practice") }
          }
          secondary={discord ? { label: "Go to Practice", onClick: () => goToTab(router, "tournaments", "practice") } : undefined}
        />
      </section>
    );
  const laterSection =
    later.length > 0 ? (
      <section aria-label="Coming up" className="jz-page-section">
        <SectionHeader title="Coming up" />
        <div className="jz-panel">
          {later.map((game) => (
            <div key={`${game.roomCode}-${game.startsAt}`} data-public-later>
              <PublicGameRow game={game} />
            </div>
          ))}
        </div>
      </section>
    ) : null;
  const resultsEmpty = (
    // Wave 1's empty-state card (E3's words for a results list): the button goes to playing.
    <EmptyState
      data-public-results-empty
      layout="card"
      title="No results yet"
      body="Your public game results land here."
      action={{ label: "Play with friends", onClick: () => goToTab(router, "tournaments", "play") }}
    />
  );
  const resultsList =
    results.length > 0 ? (
      <section aria-label="Your results" className="jz-page-section">
        <SectionHeader
          title="Public games"
          right={
            <span className="jz-meta-line">
              {results.length} {results.length === 1 ? "game" : "games"}
            </span>
          }
        />
        <ul className="jz-panel">
          {results.map((r) => {
            const title = gameForResult(r, games)?.title ?? "Public game";
            // "2nd of 14" where the room's size is recorded; the place alone if it isn't.
            const place =
              r.place === null ? "Left" : r.players > 0 ? `${ordinal(r.place)} of ${r.players}` : ordinal(r.place);
            return (
              <li key={r.key} data-public-result data-icon="place" className="jz-row">
                {r.place === null ? (
                  <span role="img" aria-label="Left before the end" data-place-disc="n" className="jz-place">
                    <span aria-hidden="true">–</span>
                  </span>
                ) : (
                  <PlaceDisc place={r.place} label={`${ordinal(r.place)} place`} />
                )}
                <span className="jz-row-text">
                  <FitText className="jz-row-title">
                    {title}
                  </FitText>
                  <FitText className="jz-row-sub">
                    {ukDay(r.at, now)}, {place}
                    {r.placing === undefined ? "" : `, ${r.points.toLocaleString("en-GB")} on score`}
                  </FitText>
                </span>
                <span className="jz-points">{r.placing === undefined ? r.points.toLocaleString("en-GB") : ptsLabel(r.placing)}</span>
              </li>
            );
          })}
        </ul>
      </section>
    ) : null;

  // Rated play's status (null for anyone it isn't open to): the ladder and the header's Tiers link follow it.
  const rated = useRatedStatus();
  // Stage 10 PR 10.4: the page's soft wash in a placed player's tier colour; none in placement or without ranked play.
  const tier = washTier(rated?.standing);
  // The event feed's newest four (docs/event-feed.md), under the standing.
  const account = useAccount();
  const { feed, settled: feedSettled } = useFeed(account.kind === "unknown" ? undefined : account.kind === "account" ? account.userId : null);
  const section = tournamentsSection(!soon, hub !== null);
  const openTiers = () => {
    recordRatedEvent({ event: "tier_ladder_viewed", from: "home" });
    void navigate({ to: "/tiers" as never, state: { fromPlayTab: true } as never } as never);
  };
  // A player without tournaments: the public games only where some are scheduled or this device played one.
  const publicGames = (
    <>
      {nextSection}
      {laterSection}
      {!next && results.length === 0 ? null : (resultsList ?? (
        <section aria-label="Your results" className="jz-page-section">
          <SectionHeader title="Your results" />
          {resultsEmpty}
        </section>
      ))}
    </>
  );

  return (
    <PhoneShell
      tabs="tournaments"
      title="Compete"
      headerAction={
        rated ? (
          <MoreLink onClick={openTiers} data-compete-tiers="">
            Tiers
          </MoreLink>
        ) : hub ? (
          <span className="jz-beta-pill">Beta</span>
        ) : undefined
      }
      aside={<PageAside panels={["daily", "week"]} />}
    >
      <div className="jz-page-stack tn-tab cp-page" data-tournaments-tab={soon ? "closed" : "open"} data-tier={tier ?? undefined}>
        {/* 1. The standing (stage 10 PR 10.4): the rated ladder where rated play is open, else the calm panel. */}
        <StandingPanel rated={rated} />

        <FeedPanel feed={feed} settled={feedSettled} now={now} />

        {/* 2. Tournaments: for a player with tournaments the strip of live and coming events (the week's rows under
            "All n"), else the calm card; any scheduled public game follows as before. */}
        {hub ? <TournamentHubSections hub={hub}
            heading="Tournaments"
            headingRight={<ScheduleToggle count={scheduleCount(hub)} open={scheduleOpen} onToggle={() => setScheduleOpen((o) => !o)} />}
            strip={<TournamentsStrip hub={hub} onOpen={openEvent} scheduleOpen={scheduleOpen} onSchedule={scheduleCount(hub) > 0 ? () => setScheduleOpen((o) => !o) : undefined} />}
            scheduleOpen={scheduleOpen}
            compact={!!rated}
            onOpen={openEvent}
            onRemind={(id, on) => void remind(id, on)}
            // The "no public games" card belongs to the full week, not the front (the platform Final).
            upcoming={<>{nextSection}{laterSection}{noneSection ? <div hidden={!scheduleOpen && scheduleCount(hub) > 0}>{noneSection}</div> : null}</>}
            results={resultsList}
            resultsEmpty={hub.entries.length === 0 ? resultsEmpty : undefined}
          /> : section === "calm" ? (
          <section aria-label="Tournaments" className="jz-page-section" data-compete-tournaments="calm">
            <SectionHeader title="Tournaments" />
            <TournamentsCalm />
          </section>
        ) : null}
        {hub ? null : publicGames}
        {/* The Joulz Championship's hall of fame (W4c): nothing while the Championship is off or nobody has won. */}
        {hub ? <HallOfFame on={TOURNAMENT_KINDS_ON.championship} /> : null}

        {/* 3. The leaderboards, lower down: Rating, Puzzles, Arcade and the Daily top 100 as tabs, your row pinned. */}
        <CompeteBoards />
      </div>
    </PhoneShell>
  );
}
