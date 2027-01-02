import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FinishedGameCounter } from "@/components/account/SaveProgress";
import { goToTab } from "@/components/app/AppTabBar";
import { MatchReport } from "@/components/career/MatchReport";
import { RivalRecordPage } from "@/components/story/Rivals";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { FoundMoment, openInDark, useWakeAt } from "@/components/moments/stage/moments";
import { MatchFound } from "@/components/rated/MatchFound";
import { PlacementReveal, SearchFailed, VsScreen } from "@/components/rated/RatedMatchScreens";
import { SEARCH_STOP_MS } from "@/components/rated/SearchRadar";
import { formatKind, screensFor } from "@/components/rated/formatScreens";
import { Button, EmptyState, SkeletonPage } from "@/design/components";
import { APP_URL } from "@/config/appUrl";
import { APP_NAME } from "@/lib/brand";
import { calibrateServerClock, serverNow } from "@/lib/duel/clock";
import { foundMomentMs } from "@/lib/duel/momentTimings";
import { formatOf, isAborted, type BestOf, type MatchOffer, type RatedAborted, type RatedMatch, type RatedPick, type RatedResult, type SearchProgress } from "@/lib/rated/backend";
import { isRatedFormat, type RatedFormat } from "@/lib/rated/matchmaking";
import { backendNow, noteMatch, refreshRated, useRatedPlayOpen, useRatedStatus } from "@/lib/rated/ratedApi";
import { useMatchStory, useOpenStory } from "@/lib/rated/storyApi";
import { backOrHome } from "@/lib/nav/appBack";
import { prefersReducedMotion } from "@/lib/motion";
import { recordRatedEvent } from "@/lib/rated/ratedEvents";
import { foundLine, ratedSeat } from "@/lib/rated/momentSeat";
import { readyTape } from "@/lib/rated/tapeApi";
import { noteRatedRoom } from "@/lib/rated/ratedRoom";
import { ABORT_WAIT_LINE, abortLine, UNPLAYED_LINE, bestOfLabel, pickLabel, shownPicks } from "@/lib/rated/rules";
import { shareResult } from "@/lib/share/shareResult";

/**
 * A rated match, tap to result (wave 3, session W3c; mockups 03–07 and 12–13 in docs/mockups/wave-3/), on W3b's match
 * flow and W3a's ratings:
 *
 * - `?pick=…&format=…` (W3b's format; `bestOf=3` still read as bo3): the format's screens (formatScreens.tsx: a 1v1's
 *   searching and VS; W3d's 4 and 8 players plug in there), W3b's queue polled about once a second, then the games in
 *   W3b's room on the existing room route (`/duel/<code>`, its header carrying RatedRoomScore with the hidden finish).
 * - `?match=…`: the result, once W3b has settled the match through W3a (the room route hands its finished rated room
 *   here after W3b's winner reveal), and after the 5th placement match the reveal.
 *
 * Testers only while rated play is testers only, everyone (guests included) once RATED_PLAY_FOR_EVERYONE is on: anyone
 * it isn't open to is sent to Play, and a pick or length that isn't switched on is refused here as well as never shown.
 * A guest's finished rated match counts for the save-your-progress prompt ("Save your rating and stars"), shown on the
 * next tab page, never over this result.
 */
type Search = { pick?: string | undefined; format?: RatedFormat | undefined; match?: string | undefined; report?: true | undefined; record?: true | undefined };

export const Route = createFileRoute("/rated")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search => ({
    pick: typeof s["pick"] === "string" ? s["pick"] : undefined,
    format: isRatedFormat(s["format"]) ? s["format"] : [3, 5, 7].includes(Number(s["bestOf"])) ? formatOf(Number(s["bestOf"]) as BestOf) : undefined,
    match: typeof s["match"] === "string" ? s["match"] : undefined,
    // The match report over the result (25 Dec 2026; docs/rated/career.md): its own history entry, so back is the result.
    ...(s["report"] ? { report: true as const } : {}),
    // Your record against a rival, over the result and before the report (30 Dec 2026; docs/rated/story.md).
    ...(s["record"] ? { record: true as const } : {}),
  }),
  head: () => ({
    meta: [{ title: `${APP_NAME} ranked match` }, { name: "robots", content: "noindex" }],
  }),
  component: RatedScreen,
});

/** "Best of 3", "4 players": the search screen's words for a format. */
function formatText(format: RatedFormat): string {
  if (format === "ffa4") return "4 players";
  if (format === "ffa8") return "8 players";
  return bestOfLabel(format === "bo5" ? 5 : format === "bo7" ? 7 : 3);
}

/** How long VS holds before the first game (mockup 04's moment). */
export const VS_HOLD_MS = 3000;
/** How long the result waits for W3b's settlement before saying it's on its way. */
const RESULT_WAIT_MS = 60_000;
/** How long an abort's notice shows before the search starts again (W3b has already put the players who stayed back in the queue). */
export const ABORT_NOTICE_MS = 3_000;

type Phase =
  | { kind: "waiting" }
  | { kind: "searching"; progress: SearchProgress | null }
  | { kind: "vs"; match: RatedMatch }
  | { kind: "settling" }
  | { kind: "result"; result: RatedResult }
  | { kind: "aborted"; abort: RatedAborted }
  | { kind: "reveal"; result: RatedResult }
  | { kind: "error"; message: string; nobody?: true };

function RatedScreen() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const status = useRatedStatus();
  const [phase, setPhase] = useState<Phase>(search.match ? { kind: "settling" } : { kind: "waiting" });
  const [now, setNow] = useState(() => Date.now());
  const abortRef = useRef<AbortController | null>(null);
  const [waited, setWaited] = useState(false);
  /** The match made, from hearing of it until its room opens. */
  const [found, setFound] = useState<RatedMatch | null>(null);
  const enterTimer = useRef(0);

  const pick = status ? (shownPicks(status.options).find((p) => p === search.pick) ?? null) : null;
  // Only a switched-on format, and one whose screens exist (formatScreens.tsx).
  const format = status && search.format && status.options.formats.includes(search.format) && screensFor(search.format) ? search.format : null;
  const screens = format ? screensFor(format) : null;

  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 2500);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!waited || search.match) return;
    if (!status || !pick || !format) void navigate({ to: "/", replace: true });
  }, [waited, status, pick, format, navigate, search.match]);

  // A second clock for the rematch countdown.
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // The games: W3b's room on the room route, marked as this rated match for its header and hand-over.
  const enterRoom = (match: RatedMatch) => {
    if (!match.roomCode) return setPhase({ kind: "error", message: "That match’s room isn’t ready. Try again." });
    noteRatedRoom(match.roomCode, match.id, match.format);
    noteMatch(match);
    const room = { to: "/duel/$code" as never, params: { code: match.roomCode } as never };
    const go = () => void navigate({ ...room, replace: true });
    // "Opponent found" (a 1v1; signed 24 Dec 2026), on the room's own clock: the search goes on until it starts, so both
    // phones see it together, and the page moves to the room in its last, dark 100 ms.
    const wait = match.opens && !(match.format as string).startsWith("ffa") ? match.opens.atMs - 100 - serverNow() : 0;
    if (wait <= 0) return go();
    // Both are in: the tape's figures are asked for now, so it opens with them.
    if (!(match.format as string).startsWith("ffa")) void readyTape(match.id, match);
    void router.preloadRoute(room as never).catch(() => undefined);
    setFound(match);
    window.clearTimeout(enterTimer.current);
    enterTimer.current = window.setTimeout(() => {
      openInDark(match.roomCode!, match.opens!.atMs + 1_500);
      go();
    }, wait);
  };
  const foundAt = found?.opens ? found.opens.atMs - foundMomentMs(found.opens.rematch) : null;
  const foundUp = foundAt !== null && serverNow() >= foundAt;
  useWakeAt([foundAt]);
  const foundSeats = useMemo(() => (found ? { me: ratedSeat(1, found.me), them: ratedSeat(2, found.them), line: foundLine(found) } : null), [found]);
  const landing = useMemo(() => (found?.opens ? { match: found, startedAt: found.opens.atMs - foundMomentMs(found.opens.rematch), ms: foundMomentMs(found.opens.rematch) } : null), [found]);
  /** The match on offer, and the last one they both accepted, held until its room opens (docs/rated/accept.md). */
  const offer = phase.kind === "searching" ? (phase.progress?.offer ?? null) : null;
  const offered = useRef<MatchOffer | null>(null);
  if (offer) offered.current = offer;
  const onOffer = found && offered.current?.match.id === found.id ? { ...offered.current, match: found, iAccepted: true, theyAccepted: true } : found ? null : offer;
  const answerOffer = async (accept: boolean) => {
    const backend = await backendNow();
    const id = offer?.match.id;
    if (!backend?.answerOffer || !id) return false;
    if (accept) return backend.answerOffer(id, true);
    // Declined: this player's search is over, and Play says from when they can search again.
    await backend.answerOffer(id, false);
    abortRef.current?.abort();
    void refreshRated();
    router.history.back();
    return true;
  };
  /** Going back after Cancel, once the radar has shut down. */
  const leaveTimer = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(enterTimer.current);
      window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  const startSearch = useCallback(async (p: RatedPick, n: RatedFormat) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase({ kind: "searching", progress: null });
    // The moment before the room runs on the server's clock.
    void calibrateServerClock();
    const backend = await backendNow();
    if (!backend) return setPhase({ kind: "error", message: "Ranked play isn’t open right now." });
    try {
      const found = await backend.search(p, n, (progress) => !ctrl.signal.aborted && setPhase({ kind: "searching", progress }), ctrl.signal);
      if (ctrl.signal.aborted || found === null) return;
      if ("ok" in found) return setPhase({ kind: "error", message: found.message, ...(found.nobody ? { nobody: true as const } : {}) });
      // Straight to the games (stage 8 PR 3, Joe 1 Dec 2026): a 1v1's one versus is the room's Prepare to Duel (stage 8
      // PR 2), so /rated draws no VS of its own; a format without one (W3d) went straight there already.
      return enterRoom(found);
    } catch {
      if (!ctrl.signal.aborted) setPhase({ kind: "error", message: "Couldn’t find a match. Try again." });
    }
  }, []);

  const started = useRef(false);
  useEffect(() => {
    if (started.current || search.match || !pick || !format) return;
    started.current = true;
    void startSearch(pick, format);
  }, [pick, format, startSearch, search.match]);
  useEffect(() => () => abortRef.current?.abort(), []);

  // VS holds, then the games: W3b's room on the room route.
  useEffect(() => {
    if (phase.kind !== "vs") return;
    const { match } = phase;
    const t = window.setTimeout(() => enterRoom(match), VS_HOLD_MS);
    return () => window.clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // The result: W3b's settlement (with W3a's answer), asked about every 1.5 s until it's in.
  useEffect(() => {
    if (!search.match) return;
    let on = true;
    const since = Date.now();
    void (async () => {
      const backend = await backendNow();
      while (on) {
        const r = backend ? await backend.result(search.match!).catch(() => null) : null;
        if (!on) return;
        if (isAborted(r)) {
          // W3b's abort (someone left before the first game's intro): the notice, then back to searching (not for the
          // player who left).
          void refreshRated();
          setPhase({ kind: "aborted", abort: r });
          if (!r.youLeft) {
            await new Promise((res) => setTimeout(res, ABORT_NOTICE_MS));
            if (on) again(r.pick, r.format);
          }
          return;
        }
        if (r) {
          void refreshRated();
          return setPhase({ kind: "result", result: r });
        }
        if (Date.now() - since > RESULT_WAIT_MS) return setPhase({ kind: "error", message: "Your result is on its way. Check back on Home." });
        await new Promise((res) => setTimeout(res, 1500));
      }
    })();
    return () => {
      on = false;
    };
  }, [search.match]);

  // The next match's own search: the page's address changes with it, which is not a second search to start (2 Jan 2027: two at
  // once from one phone, and both ended in "No match this time").
  const again = (p: RatedPick, n: RatedFormat) => {
    started.current = true;
    void navigate({ to: "/rated" as never, search: { pick: p, format: n } as never, replace: true }).then(() => void startSearch(p, n));
  };

  // Ranked story (30 Dec 2026): what this match was in it. Asked for with the result, so nothing moves on the page.
  const storyOpen = useRatedPlayOpen();
  const story = useMatchStory(storyOpen && phase.kind === "result" && formatKind(phase.result.match.format) === "duel" ? phase.result.match.id : null);
  const myStory = useOpenStory();

  let body;
  if (phase.kind === "searching" || phase.kind === "waiting") {
    const Search = screens?.Search;
    body = status && Search && format ? (
      <Search
        me={status.me}
        format={format}
        pick={pick ?? null}
        pickText={pick && format ? `${pickLabel(pick)}, ${formatText(format)}` : ""}
        progress={phase.kind === "searching" ? phase.progress : null}
        landing={onOffer ? null : landing}
        onCancel={() => {
          // The match is made and about to open: nothing left to cancel.
          if (found) return false;
          // The queue is left at once; the page goes back when the radar has shut down.
          abortRef.current?.abort();
          window.clearTimeout(leaveTimer.current);
          leaveTimer.current = window.setTimeout(() => router.history.back(), formatKind(format) === "duel" && !prefersReducedMotion() ? SEARCH_STOP_MS : 0);
          return true;
        }}
      />
    ) : (
      <SkeletonPage label="Finding an opponent" />
    );
  } else if (phase.kind === "vs") {
    body = <VsScreen match={phase.match} nowMs={now} />;
  } else if (phase.kind === "settling") {
    body = <SkeletonPage label="Your result" />;
  } else if (phase.kind === "result") {
    const result = phase.result;
    const Result = screensFor(result.match.format)?.Result;
    const duel = formatKind(result.match.format) === "duel";
    const reporting = !!search.report && duel;
    const rival = duel && story?.rival ? story.rival : null;
    const recording = !!search.record && !reporting && rival !== null;
    const openOver = (what: { report: true } | { record: true }) => {
      window.scrollTo(0, 0);
      void navigate({ to: "/rated" as never, search: { match: result.match.id, ...what } as never });
    };
    const rematch = async () => {
      const b = await backendNow();
      const until = Date.parse(result.rematchUntil ?? "");
      while (b && Date.now() < until + 2000) {
        const r = await b.rematch(result.match.id).catch(() => null);
        if (r?.state === "agreed") return enterRoom(r.match);
        if (!r || r.state === "closed") return;
        await new Promise((res) => setTimeout(res, 1000));
      }
    };
    const drawn = Result ? (
      <>
        {/* A guest's finished rated match counts for "Save your rating and stars" on the next tab page (never here). */}
        <FinishedGameCounter gameKey={`rated:${result.match.id}`} from="rated" />
        <Result
          result={result}
          nowMs={now}
          onNext={() => again(result.match.pick, result.match.format)}
          onRematch={() => void rematch()}
          onReport={() => openOver(rival ? { record: true } : { report: true })}
          {...(rival ? { reportLabel: `Your rival, ${rival.wins}–${rival.losses}` } : {})}
          onTiers={() => {
            recordRatedEvent({ event: "tier_ladder_viewed", from: "result" });
            void navigate({ to: "/tiers" as never });
          }}
          onChallenge={async () => {
            const b = await backendNow();
            if (!b) return { ok: false, message: "That didn’t work. Try again." };
            return b.challenge(result.match.id);
          }}
          onReveal={() => setPhase({ kind: "reveal", result })}
          onHome={() => void navigate({ to: "/" })}
        />
      </>
    ) : null;
    body = (
      <>
        {/* The result stays mounted under its report, so its count-up, sound and tier moment never play twice. */}
        <div className="rt-under" hidden={reporting || recording}>{drawn}</div>
        {recording ? (
          <RivalRecordPage
            record={rival}
            result={result}
            tier={result.match.me.rank?.tier ?? null}
            nowMs={now}
            onBack={() => backOrHome(router as never, "/")}
            onReport={() => openOver({ report: true })}
            onNext={() => again(result.match.pick, result.match.format)}
            onRematch={() => void rematch()}
          />
        ) : null}
        {reporting ? (
          <MatchReport
            result={result}
            nowMs={now}
            onBack={() => backOrHome(router as never, "/")}
            onNext={() => again(result.match.pick, result.match.format)}
            onRematch={() => void rematch()}
            onCareer={(player) => void navigate({ to: "/career" as never, search: (player ? { player } : {}) as never })}
            story={story}
            mine={myStory}
            onRival={() => openOver({ record: true })}
            onMoment={(moment) => void navigate({ to: "/career" as never, search: { moment } as never })}
          />
        ) : null}
      </>
    );
  } else if (phase.kind === "reveal" && phase.result.reveal) {
    const reveal = phase.result.reveal;
    const result = phase.result;
    body = (
      <PlacementReveal
        reveal={reveal}
        onNext={() => again(result.match.pick, result.match.format)}
        onTiers={() => {
          recordRatedEvent({ event: "tier_ladder_viewed", from: "reveal" });
          void navigate({ to: "/tiers" as never });
        }}
        share={
          <Button
            variant="secondary"
            size={52}
            block
            data-reveal-share
            onClick={() => void shareResult({ title: APP_NAME, lines: [`I placed ${reveal.rank.label} on ${APP_NAME}.`], link: APP_URL })}
          >
            Share
          </Button>
        }
      />
    );
  } else if (phase.kind === "aborted" && phase.abort.unplayed) {
    // Every game was live and none could be played (docs/rated/live-ranked.md): nobody left.
    const { pick, format: same } = phase.abort;
    body = (
      <EmptyState layout="page" tone="alert" pose="ready" heading={1} title="Match cancelled" body={UNPLAYED_LINE} action={{ label: "Search now", onClick: () => again(pick, same) }} data-rated-screen="aborted" data-rated-abort="unplayed" />
    );
  } else if (phase.kind === "aborted") {
    const a = phase.abort;
    body = (
      <EmptyState
        layout="page"
        tone="alert"
        pose="ready"
        heading={1}
        title="Match cancelled"
        body={abortLine(a.leaverNames, a.youLeft)}
        action={a.youLeft ? { label: "Back home", onClick: () => void navigate({ to: "/" }) } : { label: "Search now", onClick: () => again(a.pick, a.format) }}
        data-rated-screen="aborted"
        data-rated-abort={a.youLeft === "dropped" ? "you-dropped" : a.youLeft ? "you-left" : "they-left"}
      >
        {/* The wait after set-up leaves applies to the leaver, so only they are told (Joe, 13 Nov 2026). */}
        {a.youLeft ? (
          <p className="jz-empty-body" data-rated-abort-wait data-wrap-ok>
            {ABORT_WAIT_LINE}
          </p>
        ) : null}
      </EmptyState>
    );
  } else if (phase.kind === "error") {
    // A 1v1's search that failed keeps its radar, unlit, and can be tried again; a result still on its way does not.
    const retry = !search.match && status && pick && format && formatKind(format) === "duel" ? { me: status.me, pick, format } : null;
    body = retry ? (
      <SearchFailed
        me={retry.me}
        message={phase.message}
        onRetry={() => void startSearch(retry.pick, retry.format)}
        onHome={() => void navigate({ to: "/" })}
        nobody={phase.nobody ? { onDaily: () => void navigate({ to: "/daily" }), onPractice: () => goToTab(router, "tournaments", "practice") } : undefined}
      />
    ) : (
      <EmptyState
        layout="page"
        tone="alert"
        pose="ready"
        heading={1}
        title={phase.nobody ? "Nobody’s free now" : "No match this time"}
        body={phase.message}
        action={{ label: "Back home", onClick: () => void navigate({ to: "/" }) }}
        data-rated-screen="error"
      />
    );
  }

  // A match found while searching lands on the radar itself (SearchRadar.tsx); a rematch has its own moment.
  const onRadar = phase.kind === "searching" && !!format && formatKind(format) === "duel";
  const reportOpen = phase.kind === "result" && (!!search.report || !!search.record);
  return (
    <PhoneShell skin="profile" bare results={phase.kind === "vs" || reportOpen} slate={reportOpen}>
      <div className="rt-page" data-rated-phase={phase.kind}>
        {body}
      </div>
      {onOffer ? <MatchFound offer={onOffer} onAnswer={answerOffer} /> : null}
      {found && foundUp && foundSeats && !onRadar && !onOffer ? <FoundMoment startedAt={foundAt!} rematch={found.opens!.rematch} {...foundSeats} /> : null}
    </PhoneShell>
  );
}
