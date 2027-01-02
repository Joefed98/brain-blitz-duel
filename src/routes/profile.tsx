import { CAST, characterOf } from "@/lib/arcade/cast/cast";
import { useMyIdentity } from "@/lib/identity/identityApi";
import { FitText } from "@/components/app/FitText";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { FeedbackLink } from "@/components/beta/FeedbackLink";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { useHomeBed } from "@/lib/useScreenMusic";
import { goToTab } from "@/components/app/AppTabBar";
import { PlaceDisc } from "@/components/app/TabIcons";
import { readRoomHistory, type RoomRecord } from "@/lib/duel/deviceHistory";
import { rememberedLook, type PlayerLook } from "@/lib/duel/playerLook";
import { starTotalLine } from "@/lib/practice/progress";
import { STAR_TOTAL_MAX } from "@/lib/practice/progressRules";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { ACTIVE_PUZZLE_TYPES, gameCounts } from "@/lib/duel/catalogue";
import { getStoredName } from "@/lib/duel/session";
import { ordinal } from "@/lib/duel/ordinal";
import { ptsLabel } from "@/lib/duel/resultPresentation";
import { ukDay } from "@/lib/publicSchedule";
import { APP_NAME } from "@/lib/brand";
import { Button, EmptyState, Icon, SectionHeader, type IconName } from "@/design/components";
import { useAccountName } from "@/lib/account/accountApi";
import { SeasonSection } from "@/components/seasons/SeasonSection";
import { ProfileCard, ProfileRatings, ProfileStrongest } from "@/components/identity/ProfileCard";
import { Gauge, bestStreak } from "@/components/profile/ProfileGauges";
import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { Onboarding } from "@/components/duel/Onboarding";
import { useDailyRecord, useMyBadges } from "@/lib/badges/badgesApi";
import { useWaitingRequests } from "@/lib/friends/friendsApi";
import { winRate } from "@/lib/rated/career";
import { useRatedWins } from "@/lib/profile/ratedWins";
import { useLayoutMode } from "@/lib/layoutMode";
import { TrophyCabinet, TrophyShelf } from "@/components/tournaments/TournamentHub";
import { useMyTrophies } from "@/lib/tournaments/tournamentsApi";
import { BrainProfile } from "@/components/you/BrainProfile";
import { YouBadges } from "@/components/you/YouBadges";
import { YouStars } from "@/components/you/YouStars";

export const Route = createFileRoute("/profile")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `${APP_NAME}: you` },
      {
        name: "description",
        content: `Your ${APP_NAME} card, trophies, ratings, stars, friends and badges.`,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfileScreen,
});

/** Every game rooms deal ("Any of the 72 games"). */
const ACTIVE_GAMES = (() => {
  const counts = gameCounts();
  return counts.puzzle + counts.arcade;
})();

/**
 * You (the You tab, the Profile route; P3, 22 Nov 2026, Joe's mix of Y2 and Y3, plan section 2.1, mockup
 * you-mixed-phone): Profile and More in one page.
 *
 * An account (the platform Final, 24 Dec 2026): the player card large with Customise; three figures (rated wins, stars,
 * the Daily streak); the badges and the medals; stars by game; the three ratings, where rated play is open; then Your
 * record, Friends and Challenges and a row for each longer section, which opens in this page with a way back (`view`):
 * the brain and game profiles with the strongest categories, the recent matches, and the medals (the trophy shelf, the
 * season and the trophy cabinet). Settings in the header. A guest: one card and one calm "Save your progress" row, nothing
 * more (30 words at most; the name a guest plays under is picked in the shared name sheet when it is needed).
 */
type YouView = "front" | "profiles" | "matches" | "medals";

function ProfileScreen() {
  // The app-wide home bed carries on here from the other tabs (docs/sound-cues/music.md).
  useHomeBed();
  const router = useRouter();
  const [name, setName] = useState("");
  const [look, setLook] = useState<PlayerLook>({ colour: 0, icon: null });
  const [history, setHistory] = useState<RoomRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [help, setHelp] = useState(false);
  const [offer, setOffer] = useState(false);
  const [view, setView] = useState<YouView>("front");
  const show = (next: YouView) => {
    setView(next);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    setName(getStoredName());
    const remembered = rememberedLook();
    setLook({ colour: remembered.colour ?? 0, icon: remembered.icon ?? null });
    setHistory(readRoomHistory());
    setLoaded(true);
  }, []);
  // Practice stars and bests are the account's (the server's: useProgress.ts), the same on every device.
  const progress = usePracticeProgress();
  // A best on any level ("Set a practice best"): Easy, Normal, Hard or Expert.
  const hasBest = ACTIVE_PUZZLE_TYPES.some((type) => Object.values(progress?.games[type] ?? {}).some((level) => typeof level?.best === "number"));
  // The Daily's streak (the server's for an account, this device's otherwise: useDailyRecord).
  const daily = useDailyRecord();
  const streakBest = useMemo(() => Math.max(bestStreak(daily?.days ?? []), daily?.streak ?? 0), [daily]);
  // A signed-in player is shown by their username (changed in Settings → Account), a guest by the name they play under.
  const accountName = useAccountName();
  const shownName = accountName ?? (name.trim() || "Player");
  const waiting = useWaitingRequests(accountName !== null);
  // Rated wins: the server's count of this account's counted rated matches and wins (ratedWinCountFn).
  const rated = useRatedWins(accountName !== null);
  // The "Rated wins" gauge shows once rated play is open (or the player already has rated matches): until then nobody
  // can play one, and "0 of 0" points at something they can't reach (journeys B11).
  const ratedOpen = useRatedPlayOpen();
  const showRatedWins = ratedOpen || (rated?.played ?? 0) > 0;
  // Wave 4 (W4b): the trophy cabinet holds only the account's real trophies, and isn't drawn without one.
  const trophies = useMyTrophies(accountName !== null);
  // Room podiums on this device (the shelf's medals), newest first.
  const podiums = useMemo(
    () =>
      history
        .filter((r): r is RoomRecord & { place: 1 | 2 | 3 } => r.place === 1 || r.place === 2 || r.place === 3)
        .sort((a, b) => b.at - a.at)
        .map((r) => ({ key: r.key, place: r.place })),
    [history],
  );
  // Your record's Badges row, only while no badge is earned (the Badges section above opens the collection otherwise).
  const myBadges = useMyBadges();
  const noBadges = myBadges.live && !!myBadges.badges?.account && myBadges.badges.earned.length === 0;
  // Who the account plays as (the Squad page).
  const squadPick = characterOf(useMyIdentity().loadout?.gameLooks?.["character"]);
  const playingAs = squadPick ? CAST[squadPick].name : "Captain Joulz";
  const medalCount = trophies.length + podiums.length;
  // Get started (an account's only): three steps that tick off from this device's own records, until all are done.
  const steps = [
    { id: "room", title: "Play your first room", sub: "Rooms, wins and podiums start counting", done: history.length > 0 },
    { id: "daily", title: "Do today’s daily", sub: "Starts your streak", done: (daily?.days.length ?? 0) > 0 },
    { id: "practice", title: "Set a practice best", sub: `Any of the ${ACTIVE_GAMES} games`, done: hasBest },
  ] as const;
  const doneCount = steps.filter((step) => step.done).length;
  // A tablet or computer draws the card column as the page's side column (PhoneShell's aside); a phone heads the page with it.
  const wide = useLayoutMode() !== "phone";

  const push = (to: string, search?: Record<string, unknown>) =>
    void router.navigate({ to, ...(search ? { search } : {}), state: { fromPlayTab: true } as never } as never);
  const openStep = (id: (typeof steps)[number]["id"]) => {
    if (id === "room") goToTab(router, "profile", "play");
    else if (id === "practice") goToTab(router, "profile", "practice");
    else push("/daily", { kind: "puzzle" });
  };
  const openGames = () => goToTab(router, "profile", "practice");
  // An account's Customise card opens Customise (a guest's opens the save-your-progress sheet, in ProfileCard).
  const openCustomise = () => push("/customise");

  if (help) return <Onboarding onDone={() => setHelp(false)} />;

  // The card column (Joe's style guide, profile.png): on a phone it heads the page; on a tablet or computer it is the
  // page's side column (PhoneShell's aside, drawn on the left: polish-layout/profile.css), sticky while the page scrolls.
  const cardColumn = <ProfileCard guestName={shownName} guestColour={loaded ? look.colour : null} onCustomise={openCustomise} />;

  const records: { key: string; icon: IconName; label: string; sub?: string; open: () => void }[] = [
    ...(showRatedWins ? [{ key: "career", icon: "leaderboard" as const, label: "Career", sub: "Rating, matches and rivals", open: () => push("/career") }] : []),
    ...(showRatedWins ? [{ key: "roster", icon: "star" as const, label: "Ranked roster", sub: "A rating for every game", open: () => push("/ranked-roster") }] : []),
    { key: "profiles", icon: "brain", label: "Brain and game profiles", sub: "Compare your strengths", open: () => show("profiles") },
    ...(showRatedWins && rated
      ? [{ key: "rated", icon: "tournaments" as const, label: "Rated wins", sub: `${rated.wins} of ${rated.played} matches`, open: () => goToTab(router, "profile", "tournaments") }]
      : []),
    { key: "matches", icon: "history", label: "Recent matches", sub: "Rooms finished on this phone", open: () => show("matches") },
    ...(noBadges ? [{ key: "badges", icon: "star" as const, label: "Badges", open: () => push("/badges") }] : []),
    { key: "squad", icon: "friends", label: "Squad", sub: `Playing as ${playingAs}`, open: () => push("/squad") },
    { key: "collection", icon: "shirt", label: "Your collection", open: openCustomise },
    { key: "help", icon: "help", label: "Help and support", open: () => setHelp(true) },
  ];
  const front = view === "front";

  return (
    <PhoneShell
      tabs="profile"
      title="You"
      headerAction={
        <button type="button" className="yu-settings press" data-open-settings onClick={() => push("/settings")}>
          <Icon name="settings" size={20} /> Settings
        </button>
      }
      aside={
        <aside aria-label="Your card" data-page-aside className="dk-aside pf-aside">
          {cardColumn}
        </aside>
      }
    >
      <div className="jz-page-stack pf-page" data-profile-page={accountName ? "account" : "guest"}>
        {front ? (
          <>{wide ? null : cardColumn}</>
        ) : (
          <button type="button" className="jz-more-link yu-back press" onClick={() => show("front")} data-you-back>
            <Icon name="back" size={18} />
            <span>Back to You</span>
          </button>
        )}

        {/* A guest (Joe, 20 Nov 2026: one card and one calm row): where their progress lives, and the beta's Send
            feedback link (nothing while TALLY_URL is empty). None for an account. */}
        {accountName ? null : (
          <div data-profile-footer className="pf-save">
            <button type="button" className="jz-row jz-panel press pf-save-row" onClick={() => setOffer(true)} data-save-progress-row>
              <Icon name="star" size={24} tone="gold" />
              <span className="jz-row-text">
                <span className="jz-row-title">Save your progress</span>
                <span data-look-moved data-wrap-ok className="jz-row-sub pf-footer-note">
                  Saved on this phone. Create an account to keep it everywhere. Pick your card in Customise.
                </span>
              </span>
              <Icon name="chevron-right" size={20} className="jz-chevron" />
            </button>
            <FeedbackLink />
            {offer ? <SaveProgressOffer onClose={() => setOffer(false)} /> : null}
          </div>
        )}

        {accountName ? (
          <>
            {/* Medals: the newest season emblems, trophies and podium medals on the lit shelf. */}
            {view === "medals" ? <TrophyShelf trophies={trophies} podiums={podiums} /> : null}

            {front ? (
              <>
                {/* Three figures: rated wins (the server's count), stars, the Daily streak. */}
                <div className="pf-gauges yu-figures jz-panel" data-profile-gauges data-gauges={showRatedWins ? 3 : 2}>
                  {showRatedWins ? (
                    <Gauge
                      figure={!rated ? "–" : rated.played ? winRate(rated.wins, rated.played) : "0"}
                      label="Ranked wins"
                      ariaLabel={rated ? `Ranked wins: ${rated.wins} of ${rated.played}` : "Ranked wins"}
                      data={{ "data-gauge": "rated-wins", "data-rated-wins": rated ? `${rated.wins}/${rated.played}` : undefined }}
                    />
                  ) : null}
                  <section aria-label="Mastery stars" data-profile-mastery={progress?.stars} className="pf-gauge-slot">
                    <Gauge
                      figure={
                        <>
                          {progress?.stars ?? 0}
                          <small>/{STAR_TOTAL_MAX}</small>
                        </>
                      }
                      label="Stars"
                      ariaLabel={progress ? `${starTotalLine(progress)}. Open Games` : "Stars. Open Games"}
                      onClick={openGames}
                      data={{ "data-gauge": "stars", "data-profile-mastery-open": "" }}
                    />
                  </section>
                  <Gauge
                    figure={String(daily?.streak ?? 0)}
                    label="Daily streak"
                    ariaLabel={`Daily streak ${daily?.streak ?? 0}, best ${streakBest}`}
                    data={{ "data-gauge": "streak" }}
                  />
                </div>

                {/* The badges, earned first, four across (the count opens the collection), and the medals under them. */}
                <YouBadges />
                {medalCount > 0 ? (
                  <div className="cp-rows jz-panel yu-medals">
                    <RecordRow icon="medal" label="Medals" sub={`${medalCount} earned`} onClick={() => show("medals")} name="medals" />
                  </div>
                ) : null}
                <YouStars />

                {/* The three ratings, only where rated play is open (W3c's figures). */}
                <ProfileRatings />

                {/* Friends, Challenges, and a row for each longer section. */}
                <section aria-label="Your record" className="pf-section" data-profile-rows>
                  <SectionHeader title="Your record" />
                  <div className="yu-pair">
                    <Button variant="secondary" size={44} onClick={() => push("/friends")} data-profile-row="friends">
                      Friends
                      {waiting ? (
                        <span className="pf-count" data-friends-waiting={waiting} aria-label={`${waiting} waiting`}>
                          {waiting > 99 ? "99+" : waiting}
                        </span>
                      ) : null}
                    </Button>
                    <Button variant="secondary" size={44} onClick={() => push("/challenges")} data-profile-row="challenges">
                      Challenges
                    </Button>
                  </div>
                  <ul className="cp-rows jz-panel">
                    {records.map((row) => (
                      <li key={row.key}>
                        <RecordRow icon={row.icon} label={row.label} sub={row.sub} onClick={row.open} name={row.key} />
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            ) : null}

            {view === "profiles" ? (
              <>
                <BrainProfile />
                <ProfileStrongest />
              </>
            ) : null}

            {/* Recent matches: this device's finished rooms (deviceHistory.ts). */}
            {view === "matches" && loaded && history.length === 0 ? (
              <section aria-label="Recent matches" className="pf-section">
                <SectionHeader title="Recent matches" />
                <EmptyState
                  data-recent-rooms-empty
                  layout="card"
                  gold
                  title="No games yet"
                  body="Rooms you finish on this phone show up here. Practice and the Dailies have their own pages."
                  action={{ label: "Play in a room", onClick: () => push("/rooms") }}
                />
              </section>
            ) : null}
            {view === "matches" && history.length > 0 ? (
              <section aria-label="Recent matches" className="pf-section" data-profile-history>
                <SectionHeader title="Recent matches" right={<span className="jz-meta-line">On this phone</span>} />
                <ul className="jz-panel">
                  {history.slice(0, 10).map((r) => (
                    <li key={r.key} data-recent-room={r.code} data-icon="place" className="jz-row">
                      {r.place === null ? (
                        <span role="img" aria-label="Left before the end" data-place-disc="n" className="jz-place">
                          <span aria-hidden="true">–</span>
                        </span>
                      ) : (
                        <PlaceDisc place={r.place} label={`${ordinal(r.place)} place`} />
                      )}
                      <span className="jz-row-text">
                        <FitText className="jz-row-title">
                          Room {r.code}
                        </FitText>
                        <FitText className="jz-row-sub">
                          {ukDay(r.at, Date.now())}, {r.players} {r.players === 1 ? "player" : "players"}
                          {r.place === null ? ", left" : ""}
                          {r.placing === undefined ? "" : `, ${r.points.toLocaleString("en-GB")} on score`}
                        </FitText>
                      </span>
                      <span className="pf-row-figure">{r.placing === undefined ? r.points.toLocaleString("en-GB") : ptsLabel(r.placing)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* Wave 4 W4d: the season peak and history with the season emblems (accounts, real data only). */}
            {view === "medals" ? (
              <>
                <SeasonSection />
                <TrophyCabinet trophies={trophies} />
              </>
            ) : null}

            {/* Get started (T-ProfileNew): three steps that tick off from this device's own records, last on the page
                and shown only until all three are done. */}
            {front && loaded && doneCount < steps.length ? (
              <section aria-label="Get started" data-get-started className="pf-section">
                <SectionHeader title="Get started" right={<span className="jz-meta-line">{doneCount} of {steps.length}</span>} />
                <div className="jz-panel">
                  {steps.map((step) => (
                    <button
                      key={step.id}
                      type="button"
                      data-step={step.id}
                      data-done={step.done || undefined}
                      aria-label={step.done ? `${step.title}, done` : step.title}
                      data-icon="check"
                      onClick={() => openStep(step.id)}
                      className="jz-row press"
                    >
                      <span aria-hidden="true" data-done={step.done || undefined} className="jz-check">
                        {step.done ? <Icon name="check" size={18} /> : null}
                      </span>
                      <span className="jz-row-text">
                        <span className="jz-row-title">{step.title}</span>
                        <FitText className="jz-row-sub pf-step-sub">
                          {step.sub}
                        </FitText>
                      </span>
                      <Icon name="chevron-right" size={20} className="jz-chevron" />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </PhoneShell>
  );
}

/** One of Your record's rows: its icon, its name over a quiet line, and the chevron. */
function RecordRow({ icon, label, sub, name, onClick }: { icon: IconName; label: string; sub?: string | undefined; name: string; onClick: () => void }) {
  return (
    <button type="button" className="cp-row press" onClick={onClick} data-profile-row={name}>
      <span className="cp-row-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="cp-row-text">
        <span className="cp-row-title">{label}</span>
        {sub ? <span className="cp-row-sub">{sub}</span> : null}
      </span>
      <Icon name="chevron-right" size={20} />
    </button>
  );
}
