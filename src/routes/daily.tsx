import { linkHead } from "@/lib/share/linkHead";
import { dailyResultRef } from "@/lib/duel/oneGameChallenge";
import { FitText } from "@/components/app/FitText";
import { LoadFailed } from "@/components/app/LoadFailed";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

import { FinishedGameCounter } from "@/components/account/SaveProgress";
import { FeedbackLink } from "@/components/beta/FeedbackLink";
import { TermsScreen } from "@/components/beta/TermsScreen";
import { termsAgreed } from "@/lib/beta/terms";
import { dailyStreakLine } from "@/components/async/DailyGrid";
import { RunLeaseGate } from "@/components/async/RunLeaseGate";
import { DailyYou } from "@/components/daily/DailyYou";
import { DailyShareButton } from "@/components/daily/DailyShareButton";
import { DAILY_REF, dailyDayLine } from "@/lib/share/dailyShare";
import { noteLinkArrival } from "@/lib/share/shareRef";
import { sendChallengeFollowup } from "@/lib/duel/challengeApi";
import { takeChallengeFollowup } from "@/lib/duel/challengeRecord";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { asyncAttempt, dailyBoard, dailyStatus, startDaily } from "@/lib/duel/asyncApi";
import type { AsyncAttemptView } from "@/lib/duel/asyncRoom";
import { serverNow } from "@/lib/duel/clock";
import {
  DAILY_DEFAULT_KIND,
  DAILY_KINDS,
  DAILY_ROUNDS,
  DAILY_TITLE,
  isDailyKind,
  ukDayKey,
  type DailyBoardView,
  type DailyKind,
  type DailyState,
  type DailyStatus,
} from "@/lib/duel/daily";
import { refreshDailyRecord, useDailyRecord } from "@/lib/badges/badgesApi";
import { noteDailyFinished, noteDailyPlayed, readDailyRecord } from "@/lib/duel/dailyRecord";
import { dailyStreakWithFreezes } from "@/lib/duel/dailyStreak";
import {
  BANNER_HOLD_MS,
  BANNER_IN_MS,
  BANNER_OUT_MS,
  celebrationSound,
  showBanner,
  streakBannerText,
  streakMilestone,
} from "@/lib/fx/celebrations";
import { useCelebrationScope } from "@/components/fx/useCelebration";
import { ordinal } from "@/lib/duel/ordinal";
import { rememberedLook, type PlayerLook } from "@/lib/duel/playerLook";
import { nameOrGenerated } from "@/components/account/generatedName";
import { getStoredName, setStoredName } from "@/lib/duel/session";
import { unlockAudio } from "@/lib/sound";
import { APP_NAME } from "@/lib/brand";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { Button, Icon, Input, LoadingMark, Panel, SectionHeader, Segmented, SkeletonPage } from "@/design/components";
import { TournamentArt } from "@/components/tournaments/TournamentArt";
import { GUEST_NAME_MAX } from "@/lib/names/username";
import { NameSuggestions } from "@/components/account/AccountParts";
import { useAccount, useAccountName } from "@/lib/account/accountApi";
import { initServerClock } from "@/lib/duel/clock";
import { roundLoadsDone } from "@/lib/loadLane";
import { dailyPlaceOf, dailyTopPlaceLine, useDailyTopPlace, type DailyTopPlace } from "@/lib/leaderboards/dailyPlace";

/** The streak on these counted and freeze-covered days (the server's rule, no new freezes used). */
const dailyStreak = (played: string[], frozen: string[], today: string): number =>
  dailyStreakWithFreezes({ played, frozen, today, freezes: 0 }).streak;

/* Speed fix F12 (Dec 2026): the Daily's round and results screens (the game frame, the stage, the reveal) load on their
   own, warmed as soon as this page is idle, so a tap on Home's Daily card no longer loads and runs every game's code
   before its first paint. Until one arrives the page's own loading skeleton shows. */
const loadRun = () => import("@/components/async/AsyncRun");
const loadResults = () => import("@/components/async/AsyncResults");
/** After a run opens, before its results screen is fetched: the first game and its sounds are in by then. */
const RESULTS_WARM_MS = 8000;
const AsyncRun = lazy(() => loadRun().then((m) => ({ default: m.AsyncRun })));
const AsyncResults = lazy(() => loadResults().then((m) => ({ default: m.AsyncResults })));
function DailyLoading() {
  return (
    <PhoneShell skin="play">
      <SkeletonPage label="Loading the daily" rows={3} card />
    </PhoneShell>
  );
}

export const Route = createFileRoute("/daily")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { kind?: DailyKind } =>
    isDailyKind(search["kind"]) ? { kind: search["kind"] } : {},
  head: () => ({
    meta: [
      { title: `${APP_NAME} daily challenge` },
      ...linkHead("daily", "/daily"),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OfflineDaily,
});

/** Offline practice (31 Oct 2026): with no connection, the offline state and a way to Practice. */
function OfflineDaily() {
  return (
    <OnlineOnly body="The Daily needs a connection. Practice still works.">
      <GatedDailyScreen />
    </OnlineOnly>
  );
}

/**
 * The Daily shows its page before the beta terms (P3, 22 Nov 2026; plan decision 9 and section 3.6): look before you
 * agree. The terms come at the first Play tap on a device that hasn't agreed (DailyScreen's `play`), once.
 */
function GatedDailyScreen() {
  return <DailyScreen />;
}

type Day = "today" | "yesterday";
type Mode =
  | { kind: "board" }
  | { kind: "run"; roomId: string; day: string }
  /** `day`: the Daily's own day, which is no longer today's once midnight has passed. */
  | { kind: "results"; roomId: string; view: AsyncAttemptView; day: string };

/** "Closes in 5h 12m" (UK midnight). */
function closesIn(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `Closes in ${hours}h ${minutes % 60}m` : `Closes in ${minutes}m`;
}

/**
 * The card's line. A finished Daily shows the score and, for an account, its place on the Daily top 100 (Joe, 13 Nov
 * 2026: one board); a guest's shows the score alone.
 */
function stateLine(kind: DailyKind, state: DailyState, place: DailyTopPlace | null): string {
  if (state.state === "play") return `${DAILY_ROUNDS[kind]} rounds, one go`;
  if (state.state === "continue")
    return `${state.roundsDone} of ${DAILY_ROUNDS[kind]} rounds played`;
  const points = `${state.total} ${state.total === 1 ? "point" : "points"}`;
  return place?.rank ? `${points}, ${ordinal(place.rank)}` : points;
}

/** A neutral segmented control (Polish batch R): the selected segment a light fill, never gold. */
function DailySegmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Segmented
      label={label}
      value={value}
      onChange={onChange}
      options={options.map((option) => ({ value: option.value, label: option.label, data: { "data-daily-tab": option.value } }))}
    />
  );
}

function DailyScreen() {
  const router = useRouter();
  const search = Route.useSearch() as { kind?: DailyKind };
  const [kind, setKind] = useState<DailyKind>(search.kind ?? DAILY_DEFAULT_KIND);
  // Your own line is today's; earlier days are on the Daily top 100.
  const day: Day = "today";
  const [status, setStatus] = useState<DailyStatus | null>(null);
  const [board, setBoard] = useState<DailyBoardView | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: "board" });
  // Speed fix F12: the round and results screens load once this page has been drawn (idle), not in the tap.
  useEffect(() => {
    // The round alone: the results bring every game's art, and a Play tap would wait behind all of it (24 Dec 2026).
    const warm = () => void loadRun().catch(() => undefined);
    // A quick visit used to start a round download in the middle of the next page's slide.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 800);
    return () => window.clearTimeout(timer);
  }, []);
  // The results screen: once a Daily is done (its card offers Results), else while a round is being played.
  const resultsSoon = status?.puzzle.state === "done" || status?.arcade.state === "done" ? 0 : mode.kind === "run" ? RESULTS_WARM_MS : null;
  useEffect(() => {
    if (resultsSoon === null) return;
    let live = true;
    const timer = window.setTimeout(async () => {
      await roundLoadsDone();
      if (live) void loadResults().catch(() => undefined);
    }, resultsSoon);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [resultsSoon]);
  /** Celebrations: the streak milestone today's first daily reached, shown on its results. */
  const streakReached = useRef<number | null>(null);
  const [streakShown, setStreakShown] = useState<number | null>(null);
  /** The Daily record on the account (badgesApi.ts): the server's streak and days once it answers. */
  const dailyView = useDailyRecord();
  const [name, setName] = useState("");
  const [editingName, setEditingName] = useState(false);
  // A refused name's three suggestions; a signed-in player's board name is their username.
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const accountName = useAccountName();
  // Your place: an account's on today's Daily top 100, read again once a Daily is finished; a guest has none.
  const isAccount = useAccount().kind === "account";
  const finishedKey = status ? `${status.puzzle.state}:${status.arcade.state}:${mode.kind}` : "";
  const topPlace = useDailyTopPlace(kind, isAccount, finishedKey);
  const [look, setLook] = useState<PlayerLook>({ colour: 0, icon: null });
  const [busy, setBusy] = useState(false);
  // The beta terms, asked at the first Play tap on a device that hasn't agreed yet.
  const [askTerms, setAskTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => serverNow());

  // Beta: a device's first arrival from a shared daily link (?ref=daily), with its source.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("ref") === DAILY_REF)
      noteLinkArrival({ source: "daily", dailyKind: search.kind ?? DAILY_DEFAULT_KIND });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const stored = getStoredName();
    // Pre-filled with a generated name when none is stored yet (P3: one tap to go; the box stays open to change it).
    setName(nameOrGenerated(stored));
    setEditingName(stored.trim() === "");
    const remembered = rememberedLook();
    setLook({ colour: remembered.colour ?? 0, icon: remembered.icon ?? null });
    const tick = () => setNow(serverNow());
    const id = window.setInterval(tick, 30_000);
    // A phone that slept through midnight looks again as it wakes, not up to 30 s later.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  // The Daily's first call failed (journeys fixes B2): say so, with Try again, instead of a skeleton for ever.
  const [statusFailed, setStatusFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const refresh = useCallback(async () => {
    try {
      setStatus(await dailyStatus());
      setStatusFailed(false);
    } catch {
      setStatus((current) => current ?? null);
      setStatusFailed(true);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  // The day closed with this page open: load the new day's Dailies, asked again each tick until they arrive.
  const closesAt = status?.available ? status.closesAt : null;
  useEffect(() => {
    if (mode.kind === "board" && closesAt !== null && now >= closesAt) void refresh();
  }, [mode.kind, closesAt, now, refresh]);
  // The signal is back: load again without a tap (journeys audit B18, 24 Dec 2026).
  useEffect(() => {
    if (!statusFailed) return;
    const again = () => void refresh();
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [statusFailed, refresh]);

  useEffect(() => {
    if (!status?.available || mode.kind !== "board") return;
    let live = true;
    setBoard(null);
    void dailyBoard(kind, day).then(
      (next) => live && setBoard(next),
      () => live && setBoard(null),
    );
    return () => {
      live = false;
    };
  }, [kind, day, status, mode.kind]);

  // Every way to the Daily board opens the Daily top 100 (13 Nov 2026: the old public board is retired).
  const openTop100 = () => void router.navigate({ to: "/daily-board", search: { kind } as never });

  const back = () => {
    const state = (router.history?.location?.state ?? {}) as { fromPlayTab?: boolean };
    if (state.fromPlayTab) router.history.back();
    else void router.navigate({ to: "/", replace: true });
  };
  const backButton = (
    <button
      type="button"
      onClick={() => setMode({ kind: "board" })}
      className="press tap-target -ml-2 flex items-center gap-1 px-2 jz-text-label font-semibold jz-em-name"
    >
      <Icon name="back" size={18} className="-m-px" /> Daily
    </button>
  );

  const play = async () => {
    unlockAudio();
    // The terms at the first Play tap (once on this device), then on to the round.
    if (!termsAgreed()) {
      setAskTerms(true);
      return;
    }
    setSuggestions([]);
    const trimmed = (accountName ?? name).trim();
    if (!trimmed) {
      setEditingName(true);
      setError("Enter a display name.");
      return;
    }
    setBusy(true);
    setError(null);
    // The round's screens, if this tap beat the idle load: fetched while the server starts the run, not after.
    void loadRun().catch(() => undefined);
    void initServerClock().catch(() => undefined);
    try {
      const started = await startDaily(kind, trimmed, look);
      if (!started.ok) {
        setError(started.message);
        if (started.nameRefused) setEditingName(true);
        setSuggestions(started.suggestions ?? []);
        return;
      }
      setStoredName(trimmed);
      const today = ukDayKey(serverNow());
      if (status) {
        // The streak on the account (badgesApi.ts): the server's days when it has answered (it wins), else this
        // device's; the server re-reads after the start so every screen shows the new streak.
        const known = dailyView?.source === "server" ? dailyView.days : readDailyRecord().days;
        const firstToday = !known.includes(today);
        noteDailyPlayed(today);
        const frozen = dailyView?.source === "server" ? dailyView.frozenDays : [];
        streakReached.current = firstToday
          ? streakMilestone(dailyStreak([...known, today], frozen, today))
          : null;
        void refreshDailyRecord();
      }
      // Beta: a device's first daily after finishing a friend's challenge (challengeRecord.ts).
      const followup = takeChallengeFollowup("daily");
      if (followup) sendChallengeFollowup("daily", followup);
      setMode({ kind: "run", roomId: started.roomId, day: today });
    } catch {
      setError("Can’t reach us. Try again.");
    } finally {
      setBusy(false);
    }
  };

  /** Reads the Daily already played. It never starts one: after midnight that would be the new day's. */
  const openResults = async () => {
    const played = status?.[kind];
    if (!status || played?.state !== "done" || !played.roomId) return void refresh();
    setBusy(true);
    setError(null);
    try {
      const view = await asyncAttempt(played.roomId);
      if (view) setMode({ kind: "results", roomId: played.roomId, view, day: status.day });
      else setError("Can’t reach us. Try again.");
    } catch {
      setError("Can’t reach us. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const runDay = mode.kind === "run" ? mode.day : null;
  const finished = useCallback(
    (view: AsyncAttemptView) => {
      if (runDay && view.finished) noteDailyFinished(runDay, kind, view.total);
      if (streakReached.current !== null) {
        setStreakShown(streakReached.current);
        streakReached.current = null;
      }
      setMode((current) =>
        current.kind === "run" ? { kind: "results", roomId: current.roomId, view, day: current.day } : current,
      );
      void refresh();
      // The results' place line comes from today's board, now open.
      void dailyBoard(kind, "today").then(setBoard, () => undefined);
    },
    [runDay, kind, refresh],
  );

  if (askTerms)
    return (
      <TermsScreen
        onAgree={() => {
          setAskTerms(false);
          void play();
        }}
        onDecline={() => setAskTerms(false)}
      />
    );

  if (mode.kind === "run") {
    // One tab plays a round: the Daily open in a second tab says so instead of playing it twice (journeys B16).
    return (
      <Suspense fallback={<DailyLoading />}>
        <RunLeaseGate roomId={mode.roomId} leave={() => setMode({ kind: "board" })}>
          <AsyncRun
            roomId={mode.roomId}
            title={DAILY_TITLE[kind]}
            onDone={finished}
            leave={backButton}
          />
        </RunLeaseGate>
      </Suspense>
    );
  }
  if (mode.kind === "results") {
    const isToday = mode.day === status?.day;
    const streak = dailyView?.streak ?? 0;
    return (
      <Suspense fallback={<DailyLoading />}>
      {streakShown !== null ? <StreakCelebration days={streakShown} onDone={() => setStreakShown(null)} /> : null}
      {mode.view.finished ? <FinishedGameCounter gameKey={`daily:${mode.roomId}`} from="daily" /> : null}
      <AsyncResults
        roomId={mode.roomId}
        view={mode.view}
        title={DAILY_TITLE[kind]}
        // Cut short by midnight: the games not reached can't be played any more, so it says why they are 0.
        placeLine={mode.view.finished ? (topPlace?.rank && isToday ? dailyTopPlaceLine(topPlace.rank) : null) : "Closed at midnight"}
        onBoard={openTop100}
        boardLabel={kind === "puzzle" && isToday ? "Today’s board" : "Leaderboard"}
        // The Daily Puzzle's card (25 Dec 2026): the signed page; the Daily Arcade keeps its tiles.
        card={
          kind === "puzzle"
            ? { day: dailyDayLine(mode.day, "text"), place: !mode.view.finished ? "Closed at midnight" : isToday ? dailyPlaceOf(topPlace) : null, streak, onBack: back }
            : null
        }
        share={mode.view.finished ? <DailyShareButton kind={kind} total={mode.view.total} rounds={mode.view.rounds} streak={streak} day={mode.day} variant="gold" plain={kind === "puzzle"} /> : undefined}
        grid
        streakLine={dailyStreakLine(streak)}
        footer={<FeedbackLink small />}
        onHome={() => void router.navigate({ to: "/" })}
        // Stage 8 PR 8: once the day has closed, a round's reveal offers "Challenge a friend".
        challengeFrom={(round) => (serverNow() >= mode.view.closesAt ? { kind: "daily", ref: dailyResultRef(mode.roomId, round) } : null)}
      />
      </Suspense>
    );
  }

  if (!status) {
    return (
      <PhoneShell skin="play">
        {statusFailed ? (
          <LoadFailed
            title="Couldn’t load the Daily"
            body="Check your signal, then try again."
            busy={retrying}
            onRetry={() => {
              setRetrying(true);
              void refresh().finally(() => setRetrying(false));
            }}
          />
        ) : (
          <SkeletonPage label="Loading the daily" rows={3} card />
        )}
      </PhoneShell>
    );
  }

  const header = (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={back}
        className="press tap-target -ml-2 flex items-center gap-1 px-2 jz-text-label font-semibold jz-em-name"
      >
        <Icon name="back" size={18} className="-m-px" /> Back
      </button>
      {status.available ? (
        <span className="rs-pill shrink-0">{closesIn(status.closesAt - now)}</span>
      ) : null}
    </div>
  );

  if (!status.available) {
    return (
      <PhoneShell skin="play">
        <div className="flex flex-1 flex-col gap-5">
          {header}
          <h1 className="jz-rail-title jz-text-title">The Daily</h1>
          <p className="jz-panel px-4 py-6 text-center text-sm text-muted-foreground">
            We couldn’t load today’s Daily. Try again in a minute.
          </p>
        </div>
      </PhoneShell>
    );
  }

  const state = status[kind];
  const lockedNote = `Finish today’s ${DAILY_ROUNDS[kind]} rounds to see the board.`;
  return (
    <PhoneShell skin="play">
      <div data-daily-screen className="dl-page">
        {header}
        <div className="dl-head">
          <h1 className="dl-title">The Daily</h1>
          <p className="dl-sub">Same games for everyone. One go each: a round starts when you tap Ready. New at midnight UK time.</p>
        </div>

        <DailySegmented
          label="Daily"
          value={kind}
          options={DAILY_KINDS.map((k) => ({ value: k, label: DAILY_TITLE[k] }))}
          onChange={(next) => {
            setKind(next);
            setError(null);
          }}
        />

        {day === "today" ? (
          <Panel as="section"
            aria-label={`Today’s ${DAILY_TITLE[kind]}`}
            data-daily-state={state.state}
            pad
            className="dl-hero jz-cut-lg"
          >
            <div className="dl-hero-head">
              <TournamentArt name={kind === "puzzle" ? "puzzles" : "arcade"} size={56} />
              <div className="dl-hero-text">
                <p className="dl-hero-kicker">Today</p>
                <h2 className="dl-hero-title">{DAILY_TITLE[kind]}</h2>
                <p className="dl-hero-line">{stateLine(kind, state, topPlace)}</p>
              </div>
            </div>
            {state.state === "play" && editingName && !accountName ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="daily-name" className="jz-kicker text-muted-foreground">
                  Name on the leaderboard
                </label>
                <Input
                  id="daily-name"
                  value={name}
                  maxLength={GUEST_NAME_MAX}
                  placeholder="Your name"
                  autoComplete="nickname"
                  onChange={(e) => {
                    setError(null);
                    setName(e.target.value);
                  }}
                />
              </div>
            ) : state.state === "play" ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <FitText className="min-w-0">
                  Playing as <span className="jz-name text-foreground">{accountName ?? name}</span>
                </FitText>
                {accountName ? null : <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="press tap-target shrink-0 px-2 text-sm font-semibold jz-em-name"
                >
                  Change name
                </button>}
              </p>
            ) : null}
            {state.state === "done" ? (
              <Button
                variant="secondary"
                block
                data-daily-results
                disabled={busy}
                onClick={() => void openResults()}
              >
                {busy ? <LoadingMark label="Loading" /> : "Your results"}
              </Button>
            ) : (
              <Button
                variant="gold"
                size={52}
                block
                data-daily-play
                disabled={busy}
                onClick={() => void play()}
              >
                {busy ? (
                  <LoadingMark label="Loading" />
                ) : state.state === "continue" ? (
                  "Continue"
                ) : (
                  "Play"
                )}
              </Button>
            )}
            {error ? (
              <p role="alert" className="text-sm text-warn">
                {error}
              </p>
            ) : null}
            <NameSuggestions
              names={suggestions}
              onPick={(picked) => {
                setName(picked);
                setError(null);
                setSuggestions([]);
              }}
            />
          </Panel>
        ) : null}

        <section aria-label="Leaderboard" className="dl-section">
          <SectionHeader title="Leaderboard" />
          {/* One board (13 Nov 2026): the Daily top 100 (docs/leaderboards.md); here only your own line and the way in. */}
          {board ? (
            <DailyYou
              board={board}
              lockedNote={lockedNote}
              share={board.me ? <DailyShareButton kind={kind} total={board.me.total} streak={dailyView?.streak ?? 0} day={board.day} /> : undefined}
              onTop100={openTop100}
              place={isAccount ? (topPlace ?? { rank: null, note: null }) : null}
            />
          ) : (
            <SkeletonPage label="Loading the board" rows={2} />
          )}
        </section>
      </div>
    </PhoneShell>
  );
}

/** Celebrations (src/lib/fx/celebrations.ts): a 3-, 7- or 30-day streak's banner and burst on the results. */
function StreakCelebration({ days, onDone }: { days: number; onDone: () => void }) {
  const scope = useCelebrationScope();
  const left = useRef(false);
  useEffect(() => {
    const show = window.setTimeout(() => {
      showBanner(scope, streakBannerText(days), { burst: true });
      celebrationSound(days >= 30 ? "streakBig" : "streak");
    }, 500);
    // Once only: forgotten after it has played (or the results closed), so reopening shows none.
    const done = window.setTimeout(() => {
      left.current = true;
      onDone();
    }, 500 + BANNER_IN_MS + BANNER_HOLD_MS + BANNER_OUT_MS + 200);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(done);
      if (!left.current) onDone();
    };
  }, [scope, days]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
