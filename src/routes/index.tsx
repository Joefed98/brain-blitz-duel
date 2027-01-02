import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";

import { HomeScreenHint } from "@/components/beta/HomeScreenHint";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { TermsScreen } from "@/components/beta/TermsScreen";
import { goToTab } from "@/components/app/AppTabBar";
import { shownDailyStatus, useDailyStatus } from "@/components/daily/DailyCard";
import { PlaySlot } from "@/components/app/PlaySlot";
import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { ShareWelcomeCard } from "@/components/share/ShareWelcomeCard";
import { WeekPanel } from "@/components/app/PageAside";
import { HeaderLead } from "@/components/app/AppHeader";
import { useClock } from "@/components/app/useClock";
import { BATTERY_SAVER_KEY } from "@/lib/battery";
import { useNavPlacement } from "@/components/nav/navigation";
import { DailyHero, FriendsRow, HomeRow, PlayFriends, RecentlyPlayed, WeeklyCard, openFromHome } from "@/components/home/HomeSections";
import { PlayerBanner, useHero } from "@/components/home/PlayerBanner";
import { FeedWire } from "@/components/feed/FeedWire";
import { RivalLine } from "@/components/home/RivalLine";
import { StoryStrip, useStoryStrip } from "@/components/home/StoryStrip";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { homeStarted, welcomeAtDoor } from "@/lib/firstOpen";
import { markOnboardingSeen, onboardingSeen } from "@/lib/onboarding";
import { isShareRef } from "@/lib/share/shareRef";
import { isPlayable } from "@/lib/duel/catalogue";
import { WARM_UP_DEFAULTS, recentPracticeTypes, warmUpTypes } from "@/lib/duel/practiceRecent";
import { useLayoutMode } from "@/lib/layoutMode";
import { useDailyRecord } from "@/lib/badges/badgesApi";
import { dailyStreak, readDailyRecord } from "@/lib/duel/dailyRecord";
import { ukDayKey } from "@/lib/duel/daily";
import { scheduledGames, upcomingGames, type PublicGame } from "@/lib/publicSchedule";
import { screenMusic, unlockAudio } from "@/lib/sound";
import type { PuzzleType } from "@/lib/duel/types";
import type { CachedHero } from "@/lib/playCards";
import { APP_DESCRIPTION, APP_TITLE } from "@/lib/brand";
import { useHomeBed } from "@/lib/useScreenMusic";
import { useAccount, useAccountName } from "@/lib/account/accountApi";
import { getStoredName } from "@/lib/duel/session";
import { useRoomStart } from "@/lib/home/useRoomStart";
import { useFeed } from "@/lib/feed/useFeed";
import { useRivalLine } from "@/lib/home/useRivalLine";
import { celebrationSound, celebrationsOn } from "@/lib/fx/celebrations";
import { useShopOn } from "@/lib/identity/shopSwitch";
import { friendsByRecent, useFeaturedToday, useFriendsOverview } from "@/lib/home/homeData";
import { featuredPlayedNow } from "@/lib/home/todayThree";
import { gameOfTheDayAt } from "@/lib/duel/gameOfTheDay";
import { bestOf } from "@/lib/practice/progress";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { cachedPass } from "@/lib/pass/passApi";

export const Route = createFileRoute("/")({
  // A new player back at the front door from a link that came to nothing: the first-time welcome is still theirs (docs/welcome.md).
  beforeLoad: ({ location }) => {
    if (welcomeAtDoor({ pathname: location.pathname, search: location.searchStr })) throw redirect({ to: "/practice", search: { first: "1" } as never, replace: true });
  },
  head: () => ({
    meta: [
      { title: APP_TITLE },
      {
        name: "description",
        content: APP_DESCRIPTION,
      },
      { property: "og:title", content: APP_TITLE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: APP_DESCRIPTION,
      },
      { name: "twitter:description", content: APP_DESCRIPTION },
    ],
  }),
  component: OfflineHome,
});

/** Offline practice (31 Oct 2026): with no connection, the offline state and a way to Practice. */
function OfflineHome() {
  return (
    <OnlineOnly tabs="play" live body="Rooms and the daily need a connection. Practice games are saved on this phone, so they still work.">
      <Home />
    </OnlineOnly>
  );
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// Apply the saved setting before the server-rendered Home can start its arrival.
const HOME_BATTERY_BOOT = {
  __html: `try { if (localStorage.getItem(${JSON.stringify(BATTERY_SAVER_KEY)}) === "1") document.documentElement.setAttribute("data-battery-saver", "1"); } catch {}`,
};

const slotState = (settled: boolean, show: boolean) => (!settled ? "pending" : show ? "show" : "hide");

/** How many games Jump back in shows: three across on phones and tablets (the Final, 24 Dec 2026), a row of 6 on a computer. */
const RECENT_MAX = 3;
const RECENT_MAX_DESKTOP = 6;

/** With nothing played but the banner's game: the three to try (warmUpTypes' fixed ones), never the banner's again. */
const exploreTypes = (hero: CachedHero | null): PuzzleType[] => {
  const shown = hero?.state === "back" || hero?.state === "new" ? hero.type : null;
  return WARM_UP_DEFAULTS.filter((t) => t !== shown && isPlayable(t)).slice(0, 3);
};

/**
 * Home (phase 2 step 3, 14 Nov 2026; P1, 21 Nov 2026: Joe's mix of H1 and H2, plan sections 2.1 and 3.3, mockups
 * docs/polish-plan-final/direction/pages/home-mixed-*), in this order with nothing shown twice:
 *
 * 1. the top line (AppHeader): the avatar and the name; an account's coins on the right where the Shop is on; no
 *    rating (the Daily streak moved to the Today line, stage 10 PR 10.1);
 * 2. the player banner (PlayerBanner.tsx), the page's one hero and its one gold button, every state one height: since
 *    stage 10 PR 10.2 the adaptive hero (a room playing, a friend's challenge, a live event entered, ranked play, pick
 *    up where you left off, a new player's first game; src/lib/home/heroPriority.ts);
 *    then the event feed's one live line, opening /happening (25 Dec 2026, docs/event-feed.md);
 * 3. Rooms: Create and Join, one tap each (under the banner since the Final platform design, 24 Dec 2026; the two rating
 *    chips went to Compete then); after it, for accounts, the rival line (stage 10 PR 10.7);
 * 4. Today: Daily Puzzle, Daily Arcade and Featured (the game of the day), with the streak (stage 10 PR 10.1);
 * 5. Jump back in: this device's last three games (after the hero's, when it shows the last one), or games to explore;
 * 6. one closing row: Friends, or a guest's Save your progress.
 *
 * The share welcome and the Add to Home Screen hint keep their PlaySlots (playCards.ts); every section is reserved
 * before the first paint (the banner from its record, the chips' slot by the boot script, the dailies' slot as before,
 * Jump back in from device storage before paint), so nothing pops in. On a computer the side column has This week and
 * Friends. "How it works" lives in Settings.
 */
function Home() {
  const router = useRouter();
  const account = useAccount();
  const shopOn = useShopOn();
  const placement = useNavPlacement();
  const accountName = useAccountName();
  const [streak, setStreak] = useState(0);
  const dailyView = useDailyRecord();
  const [homeHint, setHomeHint] = useState<"show" | "hide">("show");
  const [recent, setRecent] = useState<PuzzleType[]>([]);
  const [games, setGames] = useState<PublicGame[]>([]);
  const [welcome, setWelcome] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);
  const [guestName, setGuestName] = useState("");
  // Today's Featured game (gameOfTheDay.ts): read on the phone after the first render, as the banner reads it.
  const [featured, setFeatured] = useState<{ day: string; type: PuzzleType | null } | null>(null);
  const { hero, status } = useHero();
  const room = useRoomStart();
  const [offer, setOffer] = useState(false);
  const layoutMode = useLayoutMode();

  useBeforePaint(() => {
    const played = recentPracticeTypes();
    setRecent(played.filter((t): t is PuzzleType => isPlayable(t)).slice(0, RECENT_MAX_DESKTOP + 1));
    setStreak(dailyStreak(readDailyRecord().days, ukDayKey(Date.now())));
    setGames(scheduledGames());
    setGuestName(getStoredName());
    setFeatured({ day: ukDayKey(Date.now()), type: gameOfTheDayAt(Date.now()) });
    setMounted(true);
  }, []);
  useEffect(() => {
    // The first-time intro (lib/onboarding.ts): a device that has been Home has seen the app (a shared link's welcome
    // stands in for it), so the first-open rules treat it as not new.
    if (isShareRef(window.location.search)) markOnboardingSeen();
    else if (!onboardingSeen()) markOnboardingSeen();
  }, []);
  // A newcomer waiting to be sent on to the first-time welcome goes now, never while this page is still starting.
  useEffect(() => homeStarted(), []);
  // The app-wide home bed (docs/sound-cues/music.md): held here, carried on unbroken to the other tabs and the lobby.
  useHomeBed(true, screenMusic("music_home"));

  const daily = useDailyStatus();
  const dailyShown = useMemo(() => (mounted ? shownDailyStatus(daily) : shownDailyStatus({ status: daily.status }, Date.now(), false)), [daily, mounted]);
  const accountId = account.kind === "account" ? account.userId : null;
  const overview = useFriendsOverview(accountId);
  // The rival line (stage 10 PR 10.7): accounts only; a guest is never asked, and the unknown account waits.
  const rival = useRivalLine(account.kind === "unknown" ? undefined : accountId);
  // Ranked's own strip under the hero (docs/rated/story.md), where Ranked is open to this player: it stands in for the
  // rival line, so Home never has both.
  const strip = useStoryStrip(account.kind, hero?.state === "room");
  // The event feed (docs/event-feed.md): asked for once Home has painted and the phone is idle.
  const { settled: feedSettled, feed } = useFeed(account.kind === "unknown" ? undefined : accountId);
  const friends = useMemo(() => friendsByRecent(overview?.friends ?? []), [overview]);
  const playerNumber = account.kind === "account" ? account.playerNumber : null;
  const passAsk = shopOn || cachedPass(playerNumber);
  const now = useClock(games.flatMap((g) => [g.lobbyAt, g.startsAt]));
  const nextGame = upcomingGames(now, games)[0] ?? null;
  const streakNow = dailyView?.source === "server" ? dailyView.streak : streak;
  const warmUp = recent[0] ?? warmUpTypes([])[0] ?? null;
  const progress = usePracticeProgress();
  const featuredAnswer = useFeaturedToday();
  const name = accountName ?? guestName;
  const recentShown = recent.filter((t) => !(hero?.state === "back" && hero.type === t)).slice(0, layoutMode === "desktop" ? RECENT_MAX_DESKTOP : RECENT_MAX);

  if (room.termsFor) return <TermsScreen onAgree={room.agree} onDecline={room.decline} />;

  const practiceFirst = () => {
    unlockAudio();
    goToTab(router, "play", "practice", warmUp ? { game: warmUp } : undefined);
  };
  const createRoom = () => {
    if (celebrationsOn()) {
      unlockAudio();
      celebrationSound("zap");
    }
    // No name yet: the Rooms page, where the name is asked for beside Create a room.
    if (!name.trim()) return openFromHome(router, "/rooms");
    void room.start("create", name, "", () => openFromHome(router, "/rooms"));
  };

  // The streak's flame sits on the Today line (stage 10 PR 10.1), so the top line carries the name alone.
  const shownName = name || (mounted && account.kind === "guest" ? "Guest" : "");
  const lead = shownName ? (
    <span className="hp-name" data-hp-name="" style={{ fontSize: Math.max(10, Math.min(14, Math.floor(104 / (shownName.length * 0.58)))) }}>
      {shownName}
    </span>
  ) : null;

  return (
    <HeaderLead.Provider value={placement === "bar" ? lead : null}>
    <PhoneShell
      tabs="play"
      aside={
        <aside aria-label="More" data-page-aside className="dk-aside hp-aside">
          <FriendsRow friends={friends} />
          <WeeklyCard eligible={passAsk} />
          {/* Your week in practice, the column's existing panel, under them (and alone for a guest). */}
          <WeekPanel />
        </aside>
      }
    >
      <script dangerouslySetInnerHTML={HOME_BATTERY_BOOT} />
      <div className="jz-page-stack hp-home" data-home>
        <PlayerBanner hero={hero} status={status} firstGame={account.kind === "guest" && recent.length === 1} />

        <PlaySlot id="story" state={slotState(strip.settled, !!strip.strip)}>
          <StoryStrip strip={strip.strip} pending={!strip.settled} />
        </PlaySlot>

        {/* The event feed's one line: reserved when the last answer had one, so it never pops in. */}
        <PlaySlot id="feed" state={slotState(feedSettled, !!feed?.rows.length)}>
          <FeedWire feed={feed} now={now} pending={!feedSettled} />
        </PlaySlot>

        <PlayFriends onCreate={createRoom} onJoin={() => openFromHome(router, "/rooms")} busy={room.busy === "create"} error={room.error} />

        {/* The rival line (stage 10 PR 10.7): reserved when the last answer had one, so it never pops in. */}
        <PlaySlot id="rival" state={!rival.settled ? "pending" : rival.line && !strip.strip ? "show" : "hide"}>
          <RivalLine line={rival.line} pending={!rival.settled} />
        </PlaySlot>

        <PlaySlot id="welcome" state={slotState(welcome !== null, welcome === true)}>
          <ShareWelcomeCard assumeDue onDue={setWelcome} nextGame={nextGame} now={now} onPractice={practiceFirst} onPublic={() => goToTab(router, "play", "tournaments")} />
        </PlaySlot>

        {/* Today's three: Daily Puzzle, Daily Arcade and Featured (stage 10 PR 10.1). */}
        <PlaySlot id="daily" state={slotState(daily.settled, !!daily.status?.available)}>
          <DailyHero
            status={dailyShown}
            streak={streakNow}
            featured={{
              type: featured?.type ?? null,
              best: featured?.type ? bestOf(progress, featured.type) : null,
              playedToday: !!featured && featuredPlayedNow(featuredAnswer, featured.day, featured.type),
            }}
            onOpen={(kind) => {
              unlockAudio();
              void router.navigate({ to: "/daily", search: { kind }, state: { fromPlayTab: true } as never });
            }}
          />
        </PlaySlot>

        {/* The hero's last-played game isn't shown twice (stage 10 PR 10.2): Jump back in starts after it. */}
        <RecentlyPlayed types={recentShown} bests={progress} />
        {mounted && !recentShown.length ? <RecentlyPlayed types={exploreTypes(hero)} explore /> : null}

        <PlaySlot id="homescreen" state={homeHint}>
          <HomeScreenHint onDismiss={() => setHomeHint("hide")} />
        </PlaySlot>

        {/* The closing row, last so nothing under it moves when the account is known (never on the first render: the server
            doesn't know the account): a guest's progress to keep, else a friend to play. */}
        {!mounted ? null : account.kind === "guest" ? (
          <HomeRow icon="star" title="Save your progress" line="Keep your stars across devices" onClick={() => setOffer(true)} data-hp-save="" />
        ) : account.kind === "account" && layoutMode !== "desktop" ? (
          <HomeRow icon="friends" title="Friends" line={friends.length ? "See who’s playing" : "Invite a friend to play"} onClick={() => openFromHome(router, "/friends")} data-hp-friends-row="" />
        ) : null}
        {offer ? <SaveProgressOffer onClose={() => setOffer(false)} /> : null}
      </div>
    </PhoneShell>
    </HeaderLead.Provider>
  );
}
