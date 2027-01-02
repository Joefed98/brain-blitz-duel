import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

import { ReplayBoundary } from "@/components/replay/ReplayBoundary";
import { AppWordmark } from "@/components/brand/AppWordmark";
import { Button, CodeInput, StageBackdrop } from "@/design/components";
import { SHOW_CHANNEL_ENABLED } from "@/config/liveRoomConfig";
import { TV_SHOW_ENABLED } from "@/config/tvShowConfig";
import { APP_NAME } from "@/lib/brand";
import { checkOverride } from "@/lib/checkOverride";
import { clockOffsetMs, initServerClock, serverNow } from "@/lib/duel/clock";
import type { openShowLine } from "@/lib/live/show/client";
import { showFeedHealth, takeShowMessage } from "@/lib/live/show/tvFeed";
import { loadSoundGroup, unlockAudio } from "@/lib/sound";
import { normaliseTvCode, tvRefusalLine, tvSeatKey, TV_CODE_LENGTH, TV_CONNECT_LINE, TV_FAILS_BEFORE_LINE, TV_DRAFT_POLL_MS, TV_DUE_POLL_MS, TV_POLL_MS, TV_SIGN_IN_WAIT_MS, tvNextPollMs, type TvAnswer, type TvCards, type TvView } from "@/lib/tv/tv";
import { tvViewIsOlder } from "@/lib/tv/tvOnce";
import { showDraws } from "@/lib/tv/show/model";
import { createTvSession } from "@/lib/tv/tvSession";
import { featureBuilt } from "@/lib/roomFeatures/features";
import { PairedTv, usePairPage } from "@/components/tv/pair/PairedTv";
import { tvTrial, useTvPair } from "@/lib/tv/pair/useTvPair";

import "@/components/tv/tv.css";

const PairHere = lazy(() => import("@/components/tv/pair/PairHere").then((m) => ({ default: m.PairHere })));
/** The TV game show (docs/live/tv-show.md): its code comes only to a TV whose room has it. */
const TvShow = lazy(() => import("@/components/tv/show/TvShow").then((m) => ({ default: m.TvShow })));
/* The room's screen brings every game's art and replay (680 files), so the code entry comes first and the screen arrives behind
   it (2 Jan 2027, the fault hunt: a TV stood black for six seconds before it could ask for the code). */
const loadScreen = () => import("@/components/tv/TvScreen");
const TvScreen = lazy(() => loadScreen().then((m) => ({ default: m.TvScreen })));

/**
 * The room TV (stage 3, 4 Dec 2026; src/lib/tv/tv.ts): a TV or second screen opens joulz.uk/tv, enters the code a player
 * got from "Show on a TV" in the lobby, then shows the room (TvScreen), asking the server every TV_POLL_MS. The code is
 * kept in the address (?code=), so a reload carries on. Never joins the room: it's not a player and sends nothing but
 * the code.
 *
 * Connect a TV (2 Jan 2027, src/lib/tv/pair/; off): a screen let in to it (?new=1, once) waits with a code of its own for a phone to scan.
 * ?pair= is that code's square opened with a phone's own camera.
 */
export const Route = createFileRoute("/tv")({
  ssr: false,
  head: () => ({ meta: [{ title: `${APP_NAME} TV` }, { name: "robots", content: "noindex" }] }),
  validateSearch: (search: Record<string, unknown>): { code?: string; pair?: string; new?: 1 } => {
    const code = normaliseTvCode(search["code"]);
    if (code) return { code };
    const pair = normaliseTvCode(search["pair"]);
    return pair && featureBuilt("tv") ? { pair } : search["new"] && featureBuilt("tv") ? { new: 1 } : {};
  },
  component: TvOrPhone,
});

function TvOrPhone() {
  const { pair } = Route.useSearch();
  return pair ? (
    <Suspense fallback={null}>
      <PairHere code={pair} />
    </Suspense>
  ) : (
    <TvPage />
  );
}

function TvPage() {
  const { code, new: letIn } = Route.useSearch();
  const navigate = useNavigate({ from: "/tv" });
  // Held in a ref so the poll below depends on the code alone: a router that hands out a new navigate function would
  // otherwise restart the poll (and its count of failed tries) on every render.
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const [typed, setTyped] = useState("");
  const [view, setView] = useState<TvView | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  // Polls in a row that got no answer at all; at TV_FAILS_BEFORE_LINE the entry says the screen couldn't connect (8 Dec 2026).
  const [fails, setFails] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const shownFor = useRef<string | null>(null);
  // The TV as the show (5 Dec 2026): Sound on (a tap; a browser plays nothing before one). Each poll tells the server,
  // so the room's phones leave the room's sounds to this screen (tvShow.ts).
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  soundRef.current = soundOn;
  const lineRef = useRef<ReturnType<typeof openShowLine> | null>(null);
  const turnSoundOn = () => {
    unlockAudio();
    for (const group of ["core", "room", "voice"] as const) loadSoundGroup(group);
    setSoundOn(true);
  };
  // Connect a TV: what this screen waits with, and the room a phone gave it (off: nothing, and the page is as it was).
  const [typing, setTyping] = useState(false);
  const [trial] = useState(() => tvTrial(letIn === 1));
  const pair = useTvPair(trial, code ?? null, (tvCode) => {
    setView(null);
    setRefusal(null);
    shownFor.current = null;
    setTyping(false);
    void navigateRef.current({ search: tvCode ? { code: tvCode } : {}, replace: true });
  });
  const pairPage = usePairPage(pair, view, fails > 0, typing, soundOn);
  // Typing a code on a TV that waits: Back, or a minute with nothing typed, and it waits again.
  useEffect(() => {
    if (!pair.on || !typing || code) return;
    const t = typed ? null : setTimeout(() => setTyping(false), 60_000);
    const on = (e: KeyboardEvent) => e.key === "Escape" && setTyping(false);
    window.addEventListener("keydown", on);
    return () => {
      if (t) clearTimeout(t);
      window.removeEventListener("keydown", on);
    };
  }, [pair.on, typing, typed, code]);
  useEffect(() => void loadScreen().catch(() => undefined), []);
  // The room's clock: the shared one (as the room's moments read it) once measured, else the view's own.
  useEffect(() => {
    void initServerClock();
  }, []);
  const offsetRef = useRef(0);
  const clock = () => (clockOffsetMs() !== 0 ? serverNow() : Date.now() + offsetRef.current);

  useEffect(() => {
    if (!code) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // The guest sign-in is best effort (tvSession.ts): the view needs only the code, so a TV browser that can't sign in still
    // shows the room. A TV that can, as before, polls with its token (the room's watcher, for the live scores).
    const session = createTvSession();
    let first = true;
    // The rooms audit's F2: the next poll comes just after the phase is due (tvNextPollMs), with one follow-up per phase.
    let next = TV_POLL_MS;
    let followedFor = "";
    setFails(0);
    let shown: TvView | null = null;
    // One answer, from a poll or from the show channel. False: the code opens nothing, so nobody asks again.
    const take = (answer: TvAnswer): boolean => {
      setFails(0);
      if (answer.ok) {
        // Told twice, or late: what is on the screen stands (tvOnce.ts).
        if (tvViewIsOlder(shown, answer)) return true;
        shown = answer;
        shownFor.current = code;
        setView(answer);
        offsetRef.current = answer.serverNowMs - Date.now();
        setNow(clock());
        setRefusal(null);
      } else if (shownFor.current !== code || answer.reason === "ended") {
        // A refusal before anything was shown (or the room closed): back to the entry with its line.
        setView(null);
        setRefusal(tvRefusalLine(answer.reason));
        if (answer.reason !== "busy") {
          void navigateRef.current({ search: {}, replace: true });
          return false;
        }
      }
      return true;
    };
    // The show channel (docs/live/server-plan.md section 13; off): while its line is up nothing is asked for. When it isn't, or
    // never comes up, the polls below go on as ever.
    let pushed = false;
    if (checkOverride<boolean>("__DUELZ_SHOW_CHANNEL__") ?? (SHOW_CHANNEL_ENABLED || TV_SHOW_ENABLED))
      void Promise.all([import("@/lib/live/show/browserLine"), import("@/lib/live/show/show.functions")])
        .then(([{ openBrowserLine }, { tvShowTicketFn }]) => {
          if (!live) return;
          lineRef.current = openBrowserLine({
            ticket: () => tvShowTicketFn({ data: { code } }),
            sound: () => soundRef.current,
            onMessage: (msg) => {
              const answer = takeShowMessage(msg, Date.now());
              if (answer) take(answer);
            },
            onHealth: (healthy) => {
              pushed = healthy;
              showFeedHealth(healthy);
              if (timer) clearTimeout(timer);
              timer = null;
              if (live && !healthy) void ask();
            },
          });
        })
        .catch(() => undefined);
    const ask = async () => {
      let answered = false;
      try {
        if (first) {
          first = false;
          await session.settle(TV_SIGN_IN_WAIT_MS);
        } else session.retryIfDue();
        const { tvViewFn } = await import("@/lib/tv/tv.functions");
        const answer: TvAnswer = await tvViewFn({ data: { code, sound: soundRef.current } });
        if (!live) return;
        if (!answer || typeof answer !== "object" || typeof answer.ok !== "boolean") throw new Error("not a TV answer");
        answered = true;
        if (answer.ok) {
          const phaseKey = `${answer.round}:${answer.phase}:${answer.phaseStartedAtMs ?? ""}`;
          const due = answer.phaseDueAtMs ?? null;
          const followed = followedFor === phaseKey;
          if (due !== null && answer.serverNowMs >= due + TV_DUE_POLL_MS) followedFor = phaseKey;
          next = tvNextPollMs(due, answer.serverNowMs, followed);
          if (answer.draft) next = Math.min(next, TV_DRAFT_POLL_MS);
        }
        // A poll that was out while the channel came up is older than what the channel has said.
        if (pushed) return;
        if (!take(answer)) return;
      } catch {
        /* a dropped request: try again on the next poll */
      }
      if (live && !answered) {
        setFails((n) => n + 1);
        next = TV_POLL_MS;
      }
      if (live && !pushed) timer = setTimeout(() => void ask(), next);
    };
    void ask();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      lineRef.current?.stop();
      lineRef.current = null;
    };
  }, [code]);

  // The players' cards (the look pass, 5 Dec 2026): asked for once, and again only when the seats change, never on
  // every poll. A failure leaves everyone on their colour and initial.
  const seats = view ? tvSeatKey(view) : "";
  const [cards, setCards] = useState<TvCards>({});
  useEffect(() => {
    if (!code || !seats) return;
    let live = true;
    void import("@/lib/tv/tv.functions")
      .then(({ tvCardsFn }) => tvCardsFn({ data: { code } }))
      .then((answer) => live && setCards(answer && typeof answer === "object" ? answer : {}))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [code, seats]);

  // The clocks on screen (the round's and the intro's): four times a second while a room is shown.
  const showing = !!view;
  useEffect(() => {
    if (!showing) return;
    const t = setInterval(() => setNow(clock()), 250);
    return () => clearInterval(t);
  }, [showing]); // eslint-disable-line react-hooks/exhaustive-deps
  // The new sound setting reaches the server at once, not at the next poll.
  useEffect(() => {
    if (!code || !soundOn) return;
    lineRef.current?.send({ v: 1, m: "sound", on: true });
    void import("@/lib/tv/tv.functions").then(({ tvViewFn }) => tvViewFn({ data: { code, sound: true } })).catch(() => undefined);
  }, [code, soundOn]);

  // The round winner's replay at the round's results (the server refuses it earlier).
  const loadReplay = (round: number, slot?: number) =>
    import("@/lib/tv/tv.functions").then(({ tvReplayFn }) => tvReplayFn({ data: { code: code ?? "", round, ...(slot === undefined ? {} : { slot }) } })) as Promise<import("@/lib/replay/replay.server").ReplayRound | null>;

  // The ticket to watch a live match of two (the server refuses it where nobody may look on).
  const watchMatch = (round: number) => import("@/lib/tv/tv.functions").then(({ tvWatchFn }) => tvWatchFn({ data: { code: code ?? "", round } }));

  if (pairPage) return <PairedTv page={pairPage} pair={pair} view={code ? view : null} cards={cards} soundOn={soundOn} onSoundOn={turnSoundOn} onType={() => setTyping(true)} />;
  const submit = () => {
    const next = normaliseTvCode(typed);
    if (!next) {
      setRefusal(tvRefusalLine("code"));
      return;
    }
    setRefusal(null);
    shownFor.current = null;
    void navigate({ search: { code: next }, replace: true });
  };
  const entry = (
    <form
      data-tv-entry=""
      className="tv-entry jz-results-bg"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <StageBackdrop mode="spotlight" warmth={0.2} />
      <div className="tv-entry-side" data-side="how">
        <span className="tv-entry-mark">
          <AppWordmark still />
        </span>
        <h1 className="tv-entry-title">Show a room on this screen</h1>
        <ol className="tv-entry-steps">
          <li>
            <b>1</b> On a phone in the room, open the room’s ⋯ menu.
          </li>
          <li>
            <b>2</b> Tap Show on a TV.
          </li>
          <li>
            <b>3</b> Enter its code here.
          </li>
        </ol>
      </div>
      <div className="tv-entry-side" data-side="code">
      <p className="tv-entry-label">TV code</p>
      <CodeInput
        aria-label="TV code"
        value={typed}
        length={TV_CODE_LENGTH}
        autoFocus
        onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, TV_CODE_LENGTH))}
      />
      {refusal ? (
        <p data-tv-refusal="" role="alert" className="tv-entry-error">
          {refusal}
        </p>
      ) : code && fails >= TV_FAILS_BEFORE_LINE ? (
        // Still trying behind this line; it goes when a poll gets an answer.
        <p data-tv-connect="" role="status" className="tv-entry-error">
          {TV_CONNECT_LINE}
        </p>
      ) : null}
      <Button type="submit" variant="gold" size={52} disabled={typed.length !== TV_CODE_LENGTH || !!code}>
        {code ? "Opening" : "Show the room"}
      </Button>
      </div>
    </form>
  );
  if (code && view) {
    const screen = { nowMs: now, cards, soundOn, onSoundOn: turnSoundOn, clock, loadReplay, watchMatch, lost: fails >= TV_FAILS_BEFORE_LINE };
    // The usual screen wherever the show isn't: another room, a moment it has no picture for, or its code not here.
    const usual = (
      <Suspense fallback={entry}>
        <TvScreen view={view} {...screen} />
      </Suspense>
    );
    if (!showDraws(view)) return usual;
    return (
      <ReplayBoundary fallback={usual}>
        <Suspense fallback={usual}>
          <TvShow view={view} {...screen} />
        </Suspense>
      </ReplayBoundary>
    );
  }
  return entry;
}
