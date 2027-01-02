import { prizeUrl } from "@/design/art/prizes";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { RoomMomentFx } from "@/components/duel/RoomMomentFx";
import { CardSlot, GoldRule, ShowPrepare, type ShowSeat } from "@/components/moments/show";
import { Button, LiveTag, Medal, StageBackdrop } from "@/design/components";
import { PlayerBand, PlayerChip, type CardPlayer } from "@/design/identity/card";
import { cardPlayerFromNameplate } from "@/design/identity/card/fromNameplate";
import { APP_URL } from "@/config/appUrl";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "@/lib/duel/instructions";
import { resolvePlayerLooks, type PlayerLook } from "@/lib/duel/playerLook";
import { pickLabel } from "@/lib/duel/roomSettings";
import { INTRO_MS, type PuzzleType } from "@/lib/duel/types";
import { roundMomentSpec } from "@/lib/fx/roomMoments";
import { closeFinish, scenePlan } from "@/lib/fx/showTimings";
import { miniWidthFor } from "@/design/identity/card/rules";
import { useReducedMotion } from "@/lib/motion";
import { TV_LOST_LINE, type TvCards, type TvView } from "@/lib/tv/tv";
import { createTvSounds, MomentSoundsContext } from "@/lib/tv/tvOnce";
import { TV_MOMENT_FADE_MS, tvMomentKey, tvMomentOf, type TvMoment } from "@/lib/tv/tvShow";
import {
  TV_COL_GAP,
  TV_PODIUM_BLOCK_H,
  TV_PODIUM_GAP,
  TV_PODIUM_SIDE_H,
  TV_WINNER_CARD_W,
  TV_PODIUM_NATIVE_H,
  TV_PODIUM_NATIVE_W,
  TV_PODIUM_SCALE,
  TV_ROW_GAP,
  TV_ROW_H,
  TV_STAGE_H,
  TV_STAGE_W,
  TV_COUNT_MS,
  TV_REPLAY_PX,
  TV_REPLAY_UPTO,
  TV_SCORES_BESIDE_REPLAY_W,
  TV_LOBBY_BOARD_W,
  TV_MARK_W,
  TV_QR_PX,
  tvBoardLayout,
  tvPodiumLandMs,
  tvStageScale,
  type TvBoardKind,
} from "@/lib/tv/tvLayout";

import { TvDraft, tvDraftHead } from "./TvDraft";
import { TvIntroStill } from "./TvIntroStill";
import { TvJoinQr } from "./TvJoinQr";
import { useTvSound } from "./useTvSound";
import { useTvLive } from "./useTvLive";
import { RoundHighlightView } from "@/components/replay/RoundHighlight";
import { ReplayBoundary } from "@/components/replay/ReplayBoundary";
import type { ReplayRound } from "@/lib/replay/replay.server";
import type { WatchTicket } from "./versus/TvVersus";
import "./tv.css";

/**
 * The room TV (stage 3; the look pass and the show, 5 Dec 2026; src/lib/tv/tv.ts, tvShow.ts, tvLayout.ts): what a TV or
 * second screen in the same place shows for a room, from the server's view only (tvViewFn) and the players' cards
 * (tvCardsFn). Families watch every moment on it and play on their phones, so it follows the room screen by screen on
 * the room's own timings (each moment starts at the phase's own start):
 *
 *   the lobby → Prepare to Duel (stage 8's lineup or versus, ShowPrepare) → the round title (its room moment) → the
 *   game's intro (name, goal, how to play and its still, while the phones read it) → the live round (who's finished,
 *   the spotlight warming as they do) → time's up → the round's scores (counting up on 0–200 rails) → the standings
 *   (counting up from the round before, each card sliding to its new place) → … → the final round held ("Scores are
 *   in") → the winner reveal and the podium (stage 8's show kit, names last).
 *
 * One moment hands over to the next with a cross-fade (TV_MOMENT_FADE_MS, never a hard cut; reduced motion: the fade
 * alone). Sound plays from here once someone taps Sound on (useTvSound); the phones then leave the room's sounds to the
 * TV. One fixed 1920 × 1080 stage, scaled whole to the window. A game screen: dark in the light theme. Display only.
 */
export function TvScreen({
  view,
  nowMs,
  cards = {},
  soundOn = false,
  onSoundOn,
  clock,
  loadReplay,
  watchMatch,
  lost = false,
}: {
  view: TvView;
  nowMs: number;
  cards?: TvCards;
  /** The TV's sound is on (the route keeps it; the server tells the phones). */
  soundOn?: boolean;
  /** Sound on was tapped (unlocks audio: a browser needs a tap). Absent: no button (a check's still). */
  onSoundOn?: () => void;
  /** The room's clock, ms (the route's); nowMs when absent. */
  clock?: () => number;
  /** The round winner's replay for the results moment (tvReplayFn); absent: no replay (a check's still). */
  loadReplay?: (round: number) => Promise<ReplayRound | null>;
  /** The ticket to watch the round's live match (tvWatchFn); absent: the usual screen (a check's still). */
  watchMatch?: (round: number) => Promise<WatchTicket>;
  /** The last few polls got no answer: what's shown may be old, and the header says so (24 Dec 2026). */
  lost?: boolean;
}) {
  const looks = useMemo(
    () => resolvePlayerLooks(view.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon }))),
    [view.players],
  );
  const scale = useStageScale();
  const moment = tvMomentOf(view);
  const key = tvMomentKey(view, moment);
  const now = clock ?? (() => nowMs);
  const winnerPlan = scenePlan(Math.max(2, view.players.length), closeFinish(view.standings.slice(0, 2).map((s) => s.total), view.placings));
  const [sounds] = useState(createTvSounds);
  // Before any effect plays, so that a sound is always named for the round on the screen.
  sounds.follow(view);
  useTvSound(view, moment, soundOn, now, { winnerName: winnerPlan.winnerName }, sounds);
  const player = (slot: number, name: string): CardPlayer => {
    const seat = cards[String(slot)];
    const look = looks.get(slot);
    return seat
      ? cardPlayerFromNameplate({ kind: "card", name, card: seat.card, playerNumber: seat.playerNumber, tier: seat.tier })
      : { kind: "guest", name, guestColour: look?.colour ?? 0, guestIcon: look?.icon ?? null };
  };
  const layers = useLayers(key, view);
  const sound = onSoundOn ? <SoundButton onSoundOn={onSoundOn} /> : null;
  const { scores: liveScores, risks: liveRisks } = useTvLive(view);
  const draw = (v: TvView, m: TvMoment) => ({ view: v, moment: m, nowMs, now, player, looks, loadReplay, liveScores, liveRisks });
  return (
    <MomentSoundsContext.Provider value={sounds.once}>
    <div data-tv-screen={view.phase} data-tv-many={view.players.length > 10 || undefined} data-tv-show={moment} className="game-screen tv-screen">
      {/* The shared slate (24 Dec 2026), under the stage's own light. */}
      <div aria-hidden="true" className="tv-slate jz-results-bg" />
      {layers.map((l) => (
        <Layer key={l.key} leaving={l.leaving} className="tv-layer-full">
          <Backdrop view={l.view} moment={tvMomentOf(l.view)} looks={looks} />
          <FullScreen {...draw(l.view, tvMomentOf(l.view))} />
        </Layer>
      ))}
      <div className="tv-stage" style={{ width: TV_STAGE_W, height: TV_STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}>
        {layers.map((l) => {
          const m = tvMomentOf(l.view);
          const usual = (
            <>
              {m === "prepare" || (l.view.draft && "duel" in l.view.draft) ? (
                onSoundOn && !soundOn ? <div className="tv-sound-float">{sound}</div> : null
              ) : (
                <Header view={l.view} moment={m} nowMs={nowMs} lost={lost} extra={onSoundOn && !soundOn ? sound : null} />
              )}
              <main className="tv-body" data-tv-body={m}>
                <Moment {...draw(l.view, m)} landAt={winnerLanding(l.view)} />
              </main>
            </>
          );
          const versus = l.view.versus ? { view: l.view, player, looks, extra: onSoundOn && !soundOn ? sound : null } : null;
          // Not the layer that is going: a race holds a whole game's picture, and one is enough for a TV.
          const race = l.view.race && !l.leaving ? { view: l.view, player, looks, extra: onSoundOn && !soundOn ? sound : null } : null;
          return (
            <Layer key={l.key} leaving={l.leaving} className="tv-layer-stage">
              {l.view.party && m === "live" && watchMatch ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={usual}>
                    <TvParty view={l.view} looks={looks} watch={watchMatch} extra={onSoundOn && !soundOn ? sound : null} soundOn={soundOn}>{usual}</TvParty>
                  </Suspense>
                </ReplayBoundary>
              ) : l.view.table && m === "live" && watchMatch ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={usual}>
                    <TvTable view={l.view} player={player} extra={onSoundOn && !soundOn ? sound : null} watch={watchMatch}>{usual}</TvTable>
                  </Suspense>
                </ReplayBoundary>
              ) : versus && m === "live" && watchMatch ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={usual}>
                    <TvVersus {...versus} watch={watchMatch}>{usual}</TvVersus>
                  </Suspense>
                </ReplayBoundary>
              ) : versus && m === "round" && loadReplay ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={null}>
                    <TvVersusResult {...versus} loadReplay={loadReplay}>{usual}</TvVersusResult>
                  </Suspense>
                </ReplayBoundary>
              ) : race && m === "live" && watchMatch ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={usual}>
                    <TvRace {...race} watch={watchMatch}>{usual}</TvRace>
                  </Suspense>
                </ReplayBoundary>
              ) : race && m === "round" && loadReplay ? (
                <ReplayBoundary fallback={usual}>
                  <Suspense fallback={null}>
                    <TvRaceResult {...race} loadReplay={loadReplay} soundOn={soundOn}>{usual}</TvRaceResult>
                  </Suspense>
                </ReplayBoundary>
              ) : (
                usual
              )}
            </Layer>
          );
        })}
      </div>
    </div>
    </MomentSoundsContext.Provider>
  );
}

/* ------------------------------------------------------------------ hand-over between moments */

interface LayerState {
  key: string;
  view: TvView;
  leaving: boolean;
}

/**
 * The moments on screen: the current one and, for TV_MOMENT_FADE_MS after a change, the one it replaced (drawn from
 * the view it had), so every change is a cross-fade. The current one follows each new view in place.
 */
function useLayers(key: string, view: TvView): LayerState[] {
  const [layers, setLayers] = useState<LayerState[]>(() => [{ key, view, leaving: false }]);
  useLayoutEffect(() => {
    setLayers((prev) => {
      const current = prev.find((l) => !l.leaving);
      if (current?.key === key) return prev.map((l) => (l === current ? { ...l, view } : l));
      return [...prev.filter((l) => !l.leaving).map((l) => ({ ...l, leaving: true })), { key, view, leaving: false }];
    });
  }, [key, view]);
  const leavingKeys = layers.filter((l) => l.leaving).map((l) => l.key).join("|");
  useEffect(() => {
    if (!leavingKeys) return;
    const t = setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), TV_MOMENT_FADE_MS + 60);
    return () => clearTimeout(t);
  }, [leavingKeys]);
  return layers;
}

/**
 * One moment's layer. It fades in on arrival and out on leaving through the Web Animations API (reduced motion: the fade
 * alone, no rise or settle), so the room's reduced-motion rule, which stops CSS animations, still leaves a fade.
 */
function Layer({ leaving, className, children }: { leaving: boolean; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    const opening = first.current;
    first.current = false;
    // The TV's first moment simply shows; every later one fades in.
    if (opening && !leaving && !el.parentElement?.querySelector("[data-tv-leaving]")) return;
    const motion = reduced ? "" : leaving ? "scale(1.015)" : "translateY(18px) scale(0.985)";
    const frames = leaving
      ? [{ opacity: 1, transform: "none" }, { opacity: 0, transform: motion || "none" }]
      : [{ opacity: 0, transform: motion || "none" }, { opacity: 1, transform: "none" }];
    const anim = el.animate(frames, { duration: TV_MOMENT_FADE_MS, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" });
    return () => anim.cancel();
  }, [leaving, reduced]);
  return (
    <div ref={ref} className={className} data-tv-layer="" data-tv-leaving={leaving ? "" : undefined} aria-hidden={leaving || undefined}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ the header strip */

function Header({ view, moment, nowMs, lost, extra }: { view: TvView; moment: TvMoment; nowMs: number; lost: boolean; extra?: ReactNode }) {
  const host = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const playing = view.status === "in_progress";
  // The game's name is the intro's own title, so the line over it gives the round alone (rooms audit F20, 24 Dec 2026).
  const context = view.game && moment !== "intro"
    ? `${view.game.name} · Round ${view.round} of ${view.roundCount}`
    : playing && view.round >= 1
      ? `Round ${view.round} of ${view.roundCount}`
      : view.status === "finished"
        ? "All rounds played"
        : "Lobby";
  const draft = tvDraftHead(view, nowMs);
  const left = draft ? draft.leftMs :
    moment === "live" && view.timeLimitMs !== null && view.phaseStartedAtMs !== null
      ? Math.max(0, view.timeLimitMs - (nowMs - view.phaseStartedAtMs))
      : moment === "intro" && view.phaseStartedAtMs !== null
        ? Math.max(0, INTRO_MS - (nowMs - view.phaseStartedAtMs))
        : null;
  return (
    <header className="tv-head">
      <div className="tv-head-main">
        <div className="tv-head-line">
          <span className="tv-wordmark">
            <AppWordmark still />
          </span>
          {lost ? (
            // In the round's own place: beside it, it squeezed the round into a column of letters.
            <span data-tv-lost="" role="status" className="tv-lost">
              {TV_LOST_LINE}
            </span>
          ) : (
            <span data-tv-context className="tv-context">
              {draft ? draft.context : context}
            </span>
          )}
          {!lost && playing && (view.phase === "puzzle" || view.phase === "reveal") ? (
            <LiveTag />
          ) : null}
        </div>
        <h1 className="tv-title">{titleOf(view, moment)}</h1>
      </div>
      {left !== null ? (
        <p data-tv-clock={moment} className="tv-clock" data-soft={moment === "intro" || moment === "draft" ? "" : undefined} aria-label={moment === "intro" ? "Starts in" : "Time left"}>
          {Math.floor(Math.ceil(left / 1000) / 60)}:{String(Math.ceil(left / 1000) % 60).padStart(2, "0")}
        </p>
      ) : null}
      {extra}
      <div className="tv-join" aria-label="Join this room">
        <span className="tv-join-label">
          Join at <b>{host}</b>
        </span>
        <span data-tv-room-code className="tv-code">
          {view.roomCode}
        </span>
      </div>
    </header>
  );
}

function titleOf(view: TvView, moment: TvMoment): string {
  if (moment === "lobby") return "Waiting for the host to start";
  if (moment === "prepare") return "Prepare to Duel";
  if (moment === "draft") return tvDraftHead(view, 0)?.title ?? "The draft";
  // The round title says its round large in the middle, and "Round 1 of 5" is the line above (rooms audit F20).
  if (moment === "title") return "Get ready";
  if (moment === "intro") return view.game ? view.game.name : "Get ready";
  if (moment === "podium") return "Final standings";
  if (moment === "winner") return "And the winner is";
  if (moment === "held") return "Scores are in";
  if (moment === "round") return `Round ${view.round} scores`;
  if (moment === "standings") return `Standings after round ${view.standingsThrough}`;
  if (moment === "reveal") return "At the buzzer";
  const done = view.players.filter((p) => p.finished).length;
  return `${done} of ${view.players.length} finished`;
}

/* ------------------------------------------------------------------ backdrop and full-window moments */

/** The stage backdrop: a spotlight warming as players finish, the leaders' colours at results, full at the podium. */
function Backdrop({ view, moment, looks }: { view: TvView; moment: TvMoment; looks: Map<number, PlayerLook> }) {
  const colour = (slot: number | undefined) => (slot === undefined ? undefined : `var(--jz-player-${looks.get(slot)?.colour ?? 0})`);
  // Prepare to Duel draws its own (ShowPrepare's stage).
  if (moment === "prepare") return null;
  if (moment === "round" || moment === "standings") {
    const order = moment === "round" ? (view.roundScores ?? []).map((r) => r.slot) : view.standings.map((s) => s.slot);
    const a = colour(order[0]);
    const b = colour(order[1]);
    const category = view.game ? `var(--category-${puzzleInfo(view.game.type as PuzzleType).category})` : undefined;
    return <StageBackdrop mode="versus" wide {...(a ? { a } : {})} {...(b ? { b } : {})} {...(category ? { category } : {})} />;
  }
  const done = view.players.length ? view.players.filter((p) => p.finished).length / view.players.length : 0;
  const warmth =
    moment === "podium" || moment === "winner"
      ? 1
      : moment === "held"
        ? 0.8
        : moment === "lobby"
          ? 0.2
          : moment === "title" || moment === "draft"
            ? 0.5
            : moment === "intro"
              ? 0.35
              : view.phase === "puzzle"
                ? 0.25 + 0.5 * done
                : 0.3;
  return <StageBackdrop mode="spotlight" warmth={warmth} />;
}

interface DrawProps {
  view: TvView;
  moment: TvMoment;
  nowMs: number;
  now: () => number;
  player: (slot: number, name: string) => CardPlayer;
  looks: Map<number, PlayerLook>;
  loadReplay?: ((round: number) => Promise<ReplayRound | null>) | undefined;
  /** Live scores of the players still playing (useTvLive), only where the room's race strip shows them. */
  liveScores: Record<number, number>;
  liveRisks: Record<number, number>;
}

/** Moments drawn over the whole window, as the room's own: Prepare to Duel (stage 8) and the round title's effects. */
function FullScreen({ view, moment, player, looks }: DrawProps) {
  const started = view.phaseStartedAtMs;
  if (started === null) return null;
  if (moment === "prepare") {
    const seats: ShowSeat[] = view.players.map((p) => ({
      slot: p.slot,
      player: player(p.slot, p.name),
      me: false,
      colour: `var(--jz-player-${looks.get(p.slot)?.colour ?? 0})`,
    }));
    if (seats.length < 2) return null;
    return (
      <div className="tv-show-full" data-tv-full="prepare" data-seats={seats.length}>
        <ShowPrepare startedAt={started} seats={seats} roomCode={view.roomCode} rounds={view.roundCount} picks={view.picks} firstGame={undefined} tv />
      </div>
    );
  }
  if (moment === "title")
    return (
      <div className="tv-show-full" data-tv-full="title">
        <RoomMomentFx spec={roundMomentSpec(view.round, view.roundCount)} startedAt={started} />
      </div>
    );
  return null;
}

/* ------------------------------------------------------------------ the stage's moments */

function Moment({ view, moment, nowMs, now, player, looks, landAt, loadReplay, liveScores, liveRisks }: DrawProps & { landAt: Record<1 | 2 | 3, number> }) {
  if (moment === "lobby")
    return (
      <section data-tv-moment="lobby" className="tv-moment tv-lobby">
        <div className="tv-lobby-board">
          <Board kind="lobby" count={view.players.length} width={TV_LOBBY_BOARD_W}>
            {view.players.map((p) => (
              <li key={p.slot} data-tv-player={p.slot} className="tv-row">
                <Plate player={player(p.slot, p.name)} />
              </li>
            ))}
          </Board>
        </div>
        <TvJoinQr roomCode={view.roomCode} size={TV_QR_PX} />
      </section>
    );
  if (moment === "draft") return <TvDraft view={view} nowMs={nowMs} player={player} looks={looks} />;
  if (moment === "prepare") return <section data-tv-moment="prepare" className="tv-moment" aria-label="Prepare to Duel" />;
  if (moment === "title") return <RoundTitleMoment view={view} />;
  if (moment === "intro") return <IntroMoment view={view} />;
  // After the winner reveal, a room of more than three shows its whole final table (the rooms audit's F11: 4th down were
  // never shown); the reveal itself keeps the podium. Nothing slides: the table stands as it finished.
  if (moment === "podium" && view.standings.length > 3)
    return <StandingsMoment view={{ ...view, previousStandings: view.standings }} player={player} />;
  if (moment === "podium" || moment === "winner") return <Podium view={view} player={player} landAt={landAt} now={now} />;
  if (moment === "round") return <RoundScores view={view} now={now} player={player} loadReplay={loadReplay} />;
  if (moment === "standings") return <StandingsMoment view={view} player={player} />;
  const ticks = moment === "held" || view.phase === "puzzle" || view.phase === "reveal";
  return (
    <section data-tv-moment={moment === "held" ? "held" : "round-live"} data-tv-reveal={moment === "reveal" ? "" : undefined} className="tv-moment">
      <Board kind="live" count={view.players.length}>
        {view.players.map((p) => (
          <li key={p.slot} data-tv-player={p.slot} data-finished={ticks && p.finished ? "" : undefined} data-waiting={ticks && !p.finished ? "" : undefined} className="tv-row">
            <Plate player={player(p.slot, p.name)} />
            {moment === "live" && !p.finished && liveScores[p.slot] !== undefined ? (
              <span className="tv-tick tv-live-score" data-tv-live={p.slot}>
                <span className="tv-live-tag">LIVE</span> {liveScores[p.slot]}
                {liveRisks[p.slot] !== undefined ? <span data-tv-risk={p.slot}> safe, {liveRisks[p.slot]} at risk</span> : null}
              </span>
            ) : (
              <span className="tv-tick">{!ticks ? "Ready" : p.finished ? "✓ Finished" : p.away ? "Away" : moment === "reveal" ? "At the buzzer" : "Playing"}</span>
            )}
          </li>
        ))}
      </Board>
    </section>
  );
}

/** The round title: ROUND n (FINAL ROUND on the last) and its category, the room moment's effects behind. */
function RoundTitleMoment({ view }: { view: TvView }) {
  const final = view.round >= view.roundCount;
  const category = view.category ? (view.category === "arcade" ? "Arcade" : (pickLabel(view.category as never) ?? view.category)) : null;
  return (
    <section data-tv-moment="title" className="tv-moment tv-title-moment" data-final={final ? "" : undefined}>
      <span className="tv-title-ghost" aria-hidden="true">
        {final ? "★" : view.round}
      </span>
      <div className="tv-title-lines">
        <p className="tv-title-big">{final ? "FINAL ROUND" : `ROUND ${view.round}`}</p>
        {category ? (
          <p className="tv-title-cat" data-category={view.category ?? undefined}>
            {category.toUpperCase()}
          </p>
        ) : null}
        {final ? <p className="tv-title-of">Everything on it</p> : null}
      </div>
    </section>
  );
}

/** A live match of two, and how it ended (versus/): only a round played live needs them. */
const TvVersus = lazy(() => import("./versus/TvVersus"));
/** A party game, on the whole screen (party/): only a party round needs it. */
const TvParty = lazy(() => import("./party/TvParty"));
const TvVersusResult = lazy(() => import("./versus/TvVersusResult"));
/** The room's race on one course, and how it ended (race/). */
const TvRace = lazy(() => import("./race/TvRace"));
const TvRaceResult = lazy(() => import("./race/TvRaceResult"));
/** A whole room at one table, while it is played (versus/). */
const TvTable = lazy(() => import("./versus/TvTable"));

/** Its own chunk: the demo brings the game's code, which only an intro needs. */
const TvIntroPicture = lazy(() => import("./TvIntroPicture"));

/** The game's intro while the phones read it: its still (or demo frame), the goal and how to play. */
function IntroMoment({ view }: { view: TvView }) {
  const type = view.game?.type as PuzzleType | undefined;
  if (!type) return <section data-tv-moment="intro" className="tv-moment" />;
  const info = PUZZLE_INSTRUCTIONS[type];
  const short = INTRO_SHORT[type];
  // The steps, or the short line that sums them up: never both (rooms audit F20).
  const steps = (info?.how ?? []).filter((l) => !l.helpOnly).map((l) => `${l.action} ${l.detail}`.trim()).filter(Boolean);
  const how = (steps.length >= 2 || !short?.how ? steps : [short.how]).slice(0, 3);
  const category = puzzleInfo(type).category;
  return (
    <section data-tv-moment="intro" className="tv-moment tv-intro" data-category={category}>
      <div className="tv-intro-still" data-skin-off="" aria-hidden="true">
        {/* What the phones show: the game's demo, its still until then (or alone, if the demo can't be drawn). */}
        <ReplayBoundary key={type} fallback={<TvIntroStill type={type} />}>
          <Suspense fallback={<TvIntroStill type={type} />}>
            <TvIntroPicture type={type} />
          </Suspense>
        </ReplayBoundary>
      </div>
      <div className="tv-intro-text">
        <p className="tv-intro-label">Goal</p>
        <p className="tv-intro-goal">{short?.goal ?? info?.goal}</p>
        <p className="tv-intro-label">How to play</p>
        <ul className="tv-intro-how">
          {how.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
        <p className="tv-intro-note">Everyone’s reading this on their phone. Tap Ready there to start.</p>
      </div>
    </section>
  );
}

/** A number counting up from `from` to `to` over TV_COUNT_MS after `delayMs` (reduced motion: the number at once). */
function CountUp({ from, to, delayMs = 0 }: { from: number; to: number; delayMs?: number }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || from === to || typeof requestAnimationFrame !== "function") return;
    let frame = 0;
    const start = performance.now() + delayMs;
    el.textContent = String(from);
    const step = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - start) / TV_COUNT_MS));
      const eased = 1 - (1 - p) ** 3;
      el.textContent = String(Math.round(from + (to - from) * eased));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delayMs, reduced]);
  return <span ref={ref}>{to}</span>;
}

/** The round winner's replay, asked for once a round as its results open (never earlier: the server's rule too). */
function useRoundReplay(view: TvView, loadReplay: DrawProps["loadReplay"]): ReplayRound | null {
  const [replay, setReplay] = useState<{ round: number; data: ReplayRound } | null>(null);
  const want = !!loadReplay && !!view.roundScores && view.players.length <= TV_REPLAY_UPTO ? view.round : 0;
  useEffect(() => {
    if (!want || !loadReplay) return;
    let live = true;
    void loadReplay(want)
      .then((data) => live && data && setReplay({ round: want, data }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [want]); // eslint-disable-line react-hooks/exhaustive-deps
  return replay && replay.round === want && replay.data.winner ? replay.data : null;
}

/**
 * A round's scores, best first: each on a 0–200 rail filling behind its row as the numbers count up; beside them, in a
 * room of up to TV_REPLAY_UPTO, the round winner's replay (the results screen's own highlight, once the round has closed
 * for everyone).
 */
function RoundScores({ view, now, player, loadReplay }: { view: TvView; now: () => number; player: (slot: number, name: string) => CardPlayer; loadReplay: DrawProps["loadReplay"] }) {
  const scores = view.roundScores ?? [];
  const replay = useRoundReplay(view, loadReplay);
  const msLeft = view.phaseDueAtMs === null ? undefined : Math.max(0, view.phaseDueAtMs - now());
  return (
    <section data-tv-moment="round" className="tv-moment tv-round" data-replay={replay ? "" : undefined}>
      <Board kind="scores" count={scores.length} rowExtra={scores.some((r) => r.mark) ? TV_MARK_W : 0} {...(replay ? { width: TV_SCORES_BESIDE_REPLAY_W } : {})}>
        {scores.map((r, i) => (
          <li
            key={r.slot}
            data-tv-round-score={r.slot}
            className="tv-row tv-rail-row"
            data-first={i === 0 ? "" : undefined}
            style={{ "--rail-share": Math.max(0, Math.min(1, r.score / 200)), "--row-delay": `${i * 60}ms` } as CSSProperties}
          >
            <span className="tv-place">{r.score > 0 ? `${r.shared ? "=" : ""}${r.place}` : ""}</span>
            <Plate player={player(r.slot, r.name)} />
            {r.mark ? <span className="tv-mark" data-tv-mark="">{r.mark}</span> : null}
            <span className="tv-score">
              <CountUp from={0} to={r.score} delayMs={i * 60} />
            </span>
          </li>
        ))}
      </Board>
      {replay ? (
        <aside className="tv-replay" data-tv-replay={replay.winner?.slot}>
          <div className="tv-replay-panel" data-skin-off="">
            <ReplayBoundary>
              <RoundHighlightView round={replay} players={scores.length} broadcast px={TV_REPLAY_PX} {...(msLeft !== undefined ? { msLeft } : {})} />
            </ReplayBoundary>
          </div>
        </aside>
      ) : null}
    </section>
  );
}

/**
 * The standings: drawn in the new order, each row sliding from where it stood after the round before to its new place
 * while its total counts up from the old one (the phones' standings, on the TV's board).
 */
function StandingsMoment({ view, player }: { view: TvView; player: (slot: number, name: string) => CardPlayer }) {
  const layout = tvBoardLayout(view.standings.length, "standings");
  const before = new Map(view.previousStandings.map((s, i) => [s.slot, { ...s, index: i }]));
  const cell = (i: number) => ({ col: Math.floor(i / layout.rows), row: i % layout.rows });
  const colStep = layout.nativeColW + TV_COL_GAP / layout.scale;
  return (
    <section data-tv-moment="standings" className="tv-moment">
      <Board kind="standings" count={view.standings.length}>
        {view.standings.map((s, i) => {
          const was = before.get(s.slot);
          const from = was ? cell(was.index) : cell(i);
          const to = cell(i);
          const dx = (from.col - to.col) * colStep;
          const dy = (from.row - to.row) * (TV_ROW_H + TV_ROW_GAP);
          const moved = was ? Math.sign(was.index - i) : 0;
          return (
            <li
              key={s.slot}
              data-tv-standing={s.slot}
              data-moved={moved > 0 ? "up" : moved < 0 ? "down" : undefined}
              className="tv-row tv-slide-row"
              style={{ "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties}
            >
              <span className="tv-place">{s.position <= 3 ? <Medal place={s.position} size="s" /> : s.position}</span>
              <Plate player={player(s.slot, s.name)} />
              {s.left ? (
                <span className="tv-left" data-left-tag="">
                  Left
                </span>
              ) : null}
              <span className="tv-score">
                <CountUp from={was?.total ?? 0} to={s.total} delayMs={500} />
              </span>
            </li>
          );
        })}
      </Board>
    </section>
  );
}

/** One player in a row: their card band; a guest or a player hidden outside the room on colour and initial. */
function Plate({ player }: { player: CardPlayer }) {
  if (player.kind === "card") return <PlayerBand player={player} height={TV_ROW_H} />;
  return (
    <span className="tv-plain">
      <PlayerChip player={player} size={40} />
    </span>
  );
}

/** A board: rows laid out at the band's own size and scaled up as far as the stage allows (tvBoardLayout). */
function Board({ kind, count, width, rowExtra, children }: { kind: TvBoardKind; count: number; width?: number; rowExtra?: number; children: ReactNode }) {
  const layout = tvBoardLayout(count, kind, width, rowExtra);
  const outerW = layout.cols * layout.colW + (layout.cols - 1) * TV_COL_GAP;
  const style = {
    width: outerW / layout.scale,
    transform: `scale(${layout.scale})`,
    gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${layout.rows}, ${TV_ROW_H}px)`,
    columnGap: TV_COL_GAP / layout.scale,
    rowGap: TV_ROW_GAP,
  } as CSSProperties;
  return (
    <div className="tv-board-box" data-tv-board={kind} data-cols={layout.cols} data-tv-scale={layout.scale.toFixed(2)} style={{ width: outerW, height: layout.height }}>
      <ol className="tv-board" data-kind={kind} style={style}>
        {children}
      </ol>
    </div>
  );
}

/** When each podium place's name lands, ms into the winner reveal (stage 8's scene for this room's size). */
function winnerLanding(view: TvView): Record<1 | 2 | 3, number> {
  return tvPodiumLandMs(Math.max(2, view.players.length), closeFinish(view.standings.slice(0, 2).map((s) => s.total), view.placings));
}

/**
 * The winner reveal in stage 8's show kit: three blank cards on their blocks under a gold rule, then the names land
 * last, on the scene's own beats (tvPodiumLandMs: 3rd, the runner-up as the count stops, the winner after the held
 * silence), each with its medal and total. A finished room's TV (or reduced motion) shows them landed.
 */
function Podium({ view, player, landAt, now }: { view: TvView; player: (slot: number, name: string) => CardPlayer; landAt: Record<1 | 2 | 3, number>; now: () => number }) {
  const reduced = useReducedMotion();
  const still = view.status === "finished" || reduced;
  const started = view.phaseStartedAtMs;
  const [landed, setLanded] = useState<number>(() => (still ? 3 : 0));
  useEffect(() => {
    if (still) {
      setLanded(3);
      return;
    }
    const since = started === null ? 0 : Math.max(0, now() - started);
    const timers = ([3, 2, 1] as const).map((place, i) => setTimeout(() => setLanded((n) => Math.max(n, i + 1)), Math.max(0, landAt[place] - since)));
    return () => timers.forEach(clearTimeout);
  }, [still]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = view.standings.slice(0, 3);
  // Drawn 2nd, 1st, 3rd from the left; places land 3rd first (landed counts how many have).
  const order = [top[1], top[0], top[2]].filter(Boolean);
  return (
    <section data-tv-moment="podium" className="tv-moment">
      <div className="tv-podium-box" style={{ width: TV_PODIUM_NATIVE_W * TV_PODIUM_SCALE, height: TV_PODIUM_NATIVE_H * TV_PODIUM_SCALE }}>
        <ol className="tv-podium" style={{ width: TV_PODIUM_NATIVE_W, height: TV_PODIUM_NATIVE_H, gap: TV_PODIUM_GAP, transform: `scale(${TV_PODIUM_SCALE})` }}>
          {order.map((s) => {
            const place = Math.min(s!.position, 3) as 1 | 2 | 3;
            const shown = landed >= 4 - place;
            const winner = s === top[0];
            return (
              <li key={s!.slot} data-tv-podium={s!.position} data-landed={shown ? "" : undefined} data-winner={winner ? "" : undefined} data-left={s!.left ? "" : undefined} className="tv-podium-place">
                <CardSlot
                  player={player(s!.slot, s!.name)}
                  {...(winner ? { full: TV_WINNER_CARD_W } : { height: TV_PODIUM_SIDE_H })}
                  arrive={still ? "none" : "drop"}
                  blank={!shown}
                  nameDrop={shown && !still}
                  play={!still}
                  label={`${["First", "Second", "Third"][place - 1]} place, name to come`}
                />
                <div className="tv-podium-block" data-place={s!.position} style={{ height: TV_PODIUM_BLOCK_H[place], backgroundImage: `url(${prizeUrl("rail")})` }}>
                  {/* The winner's name in 48 px gold over the medal and total, once it lands. */}
                  {winner && shown ? (
                    <span className="tv-podium-name" data-tv-winner-name="">
                      {s!.name}
                    </span>
                  ) : null}
                  {winner ? (
                    <span className="tv-podium-line">
                      <Medal place={s!.position} size="l" />
                      <span className="tv-podium-total">{s!.total}</span>
                    </span>
                  ) : (
                    <>
                      <Medal place={s!.position} size="l" />
                      <span className="tv-podium-total">{s!.total}</span>
                    </>
                  )}
                  {/* A player who has gone keeps the step and is marked (F10); shown once their place lands. */}
                  {s!.left && shown ? (
                    <span className="tv-left" data-left-tag="">
                      Left
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
          {/* Two players: an empty third step keeps the winner in the middle (the rooms audit's F11). */}
          {order.length === 2 ? <li aria-hidden="true" className="tv-podium-place" style={{ width: miniWidthFor(TV_PODIUM_SIDE_H) }} /> : null}
        </ol>
        <GoldRule className="tv-podium-rule" play={!still} delayMs={300} style={{ left: "2%", width: "96%" }} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Sound on */

/**
 * The TV's one tap: Sound on (a browser plays nothing until a tap). Once on, the room's sounds play from the TV and the
 * room's phones keep only their own game's sounds; the button goes.
 */
function SoundButton({ onSoundOn }: { onSoundOn: () => void }) {
  return (
    <span className="tv-sound" data-tv-sound="off">
      <Button variant="gold" size={52} onClick={onSoundOn}>
        Sound on
      </Button>
    </span>
  );
}

/** The stage's scale for this window (1 before the first measure, as on the server). */
function useStageScale(): number {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const measure = () => setScale(tvStageScale(window.innerWidth, window.innerHeight));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return scale;
}
