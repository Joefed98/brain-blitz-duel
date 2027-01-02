/**
 * The TV game show (docs/live/tv-show.md; signed 25 Dec 2026): a room's television from its lobby to its winner. It watches:
 * every picture is worked out from the server's view and the room's clock (src/lib/tv/show/model.ts), and nothing on it is
 * chosen, counted or timed by this screen. Live points come from the show channel, or from Supabase while the line is down.
 *
 * The stacks are one thing all through a round; what stands round them cross-fades. Drawn only in a room that has the show
 * (`view.show`); any other room, and any moment the show has no screen for, keeps today's TvScreen.
 */
import { lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { LogoMark } from "@/components/brand/LogoMark";
import { posterUrl } from "@/components/games/PosterArt";
import { ReplayBoundary } from "@/components/replay/ReplayBoundary";
import { APP_URL } from "@/config/appUrl";
import { Button } from "@/design/components";
import type { CardPlayer } from "@/design/identity/card";
import { cardPlayerFromNameplate } from "@/design/identity/card/fromNameplate";
import { tierLabel } from "@/design/identity/card/rules";
import { arcadeGroupInfo, arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "@/lib/duel/instructions";
import { resolvePlayerLooks } from "@/lib/duel/playerLook";
import { REVEAL_CATEGORY_COLOURS } from "@/lib/duel/revealPalette";
import { pickLabel } from "@/lib/duel/roomSettings";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { arcadeReducedLevel, onArcadeReducedChange } from "@/lib/fx/lowEnd";
import { roundMomentSpec, type MomentSpec } from "@/lib/fx/roomMoments";
import { SHOW_LINEUP_SPEC } from "@/lib/fx/showTimings";
import { useRoomMomentCues } from "@/lib/fx/useRoomMoments";
import { EMPTY_FEED, onShowFeed, readShowFeed } from "@/lib/live/show/tvFeed";
import { readPics } from "@/lib/live/show/picsFeed";
import { isPartyType } from "@/lib/party/catalogue";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { bestRound, boardOf, contextOf, crowdOf, factOf, LAST_MS, LINEUP_SHOW, lockScores, nowOf, REPLAY_UPTO, stillLine, winnerPlan, type Beat, type Board, type Locked, type Now, type ShowView } from "@/lib/tv/show/model";
import { WHITE } from "@/lib/tv/show/colours.data";
import { CaptainLines, lineAsk, tabLines } from "@/lib/tv/show/captain";
import { pictureBox, pictureCount, PictureDesk } from "@/lib/tv/show/pictures";
import { cutFact, RoundWatch } from "@/lib/tv/show/watch";
import { mixHex } from "@/lib/tv/show/mix";
import { TV_LOST_LINE, type TvCards } from "@/lib/tv/tv";
import { tvStageScale } from "@/lib/tv/tvLayout";
import { createTvSounds, MomentSoundsContext } from "@/lib/tv/tvOnce";
import { tvMomentOf } from "@/lib/tv/tvShow";

import { TvIntroStill } from "../TvIntroStill";
import { tvJoinLink, tvQrPath } from "../TvJoinQr";
import { useTvLive } from "../useTvLive";
import { useTvSound } from "../useTvSound";
import type { WatchTicket } from "../versus/TvVersus";
import { Brilliant } from "./Brilliant";
import { at, Coin, Enter, Fit, paintOf, ShowCard, Swap } from "./parts";
import { hasRun } from "./ShowReplay";
import { Stacks } from "./Stacks";
import { WinnerScene } from "./WinnerScene";
import "../tv.css";
import "./show.css";

const TvVersus = lazy(() => import("../versus/TvVersus"));
const TvVersusResult = lazy(() => import("../versus/TvVersusResult"));
const ShowPicture = lazy(() => import("./ShowPicture"));
const ShowDemo = lazy(() => import("./ShowDemo"));
const ShowReplay = lazy(() => import("./ShowReplay"));
const BestMoment = lazy(() => import("./BestMoment"));
const Interval = lazy(() => import("./Interval"));

const HOST = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
/** The logo and the code dim once nothing on a screen has moved for this long, so they don't burn in. */
const REST_MS = 120_000;
/** What the room is looking at, as one picture: a change of it is a cross-fade, and within it things move. */
const SCENE: Record<Beat, "lobby" | "lineup" | "title" | "stacks" | "interval" | "winner"> = {
  lobby: "lobby", lineup: "lineup", title: "title", intro: "title", live: "stacks", over: "stacks", lanes: "stacks", board: "stacks", lead: "stacks", standings: "stacks", interval: "interval", held: "stacks", winner: "winner", final: "winner",
};

export interface TvShowProps {
  view: ShowView;
  nowMs: number;
  cards?: TvCards;
  soundOn?: boolean;
  onSoundOn?: () => void;
  clock?: () => number;
  loadReplay?: (round: number, slot?: number) => Promise<ReplayRound | null>;
  watchMatch?: (round: number) => Promise<WatchTicket>;
  lost?: boolean;
}

export function TvShow({ view, nowMs, cards = {}, soundOn = false, onSoundOn, clock, loadReplay, watchMatch, lost = false }: TvShowProps) {
  const looks = useMemo(() => resolvePlayerLooks(view.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon }))), [view.players]);
  const colourOf = (slot: number) => looks.get(slot)?.colour ?? 0;
  const player = (slot: number, name: string): CardPlayer => {
    const seat = cards[String(slot)];
    return seat ? cardPlayerFromNameplate({ kind: "card", name, card: seat.card, playerNumber: seat.playerNumber, tier: seat.tier }) : { kind: "guest", name, guestColour: colourOf(slot), guestIcon: looks.get(slot)?.icon ?? null };
  };
  const time = clock ?? (() => nowMs);
  const roomNow = time();
  const now = nowOf(view, roomNow);
  useNextPicture(now);

  // Sound: the room's own beds, voices and stings, as the usual TV plays them, each once (tvOnce.ts).
  const [sounds] = useState(createTvSounds);
  sounds.follow(view);
  const moment = tvMomentOf(view);
  useTvSound(view, moment, soundOn, time, { winnerName: winnerPlan(view).winnerName }, sounds);

  const { scores, risks } = useTvLive(view);
  const far = useSyncExternalStore(onShowFeed, readShowFeed, () => EMPTY_FEED).far;
  // A player's score so far this round, kept when they finish and the channel says no more about them.
  const kept = useRef<{ key: string; scores: Locked }>({ key: "", scores: new Map() });
  kept.current = lockScores(kept.current, view, view.show.dark ? {} : scores);

  const left = now.beat === "live" && view.timeLimitMs !== null && view.phaseStartedAtMs !== null ? Math.max(0, view.timeLimitMs - (roomNow - view.phaseStartedAtMs)) : null;
  const slow = useSyncExternalStore(onArcadeReducedChange, arcadeReducedLevel, () => 0);
  const may = bestRound(view) && slow < 2;
  const run = useRun(view, now.beat, loadReplay, may);
  // The best moment has the round board's place if its picture was ready as the phase began, and is kept or not to its end.
  const [made, setMade] = useState<{ round: number; lands: number } | null>(null);
  const [onMade] = useState(() => (round: number, lands: number | null) => setMade(lands === null ? null : { round, lands }));
  const chose = useRef({ round: 0, best: false });
  if (now.beat !== "board") chose.current = { round: 0, best: false };
  else if (chose.current.round !== view.round) chose.current = { round: view.round, best: may && made?.round === view.round && now.since < 1_500 };
  const best = chose.current.best ? made : null;
  useNextPicture({ beat: now.beat, next: best && now.since < best.lands ? best.lands - now.since : null });
  const replay = now.beat !== "board" || best || view.players.length > REPLAY_UPTO ? null : run;
  const scene = SCENE[now.beat];
  const versus = view.versus && ((now.beat === "live" && watchMatch) || (now.beat === "board" && loadReplay)) ? view.versus : null;
  const dark = now.beat === "held" || (view.show.dark && (now.beat === "live" || now.beat === "over"));
  // The games being played, beside the stacks, where the room may be shown them (pictures.ts).
  const [desk] = useState(() => new PictureDesk());
  const [watch] = useState(() => new RoundWatch());
  const deal = now.beat === "live" && !dark && !versus ? (view.show.pics?.deal ?? null) : null;
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set());
  const [onReady] = useState(() => (slot: number, on: boolean) => setReady((was) => (was.has(slot) === on ? was : new Set(on ? [...was, slot] : [...was].filter((s) => s !== slot)))));
  if (!deal) desk.clear();
  const pictures = deal
    ? desk.see(
        {
          playing: view.players.filter((p) => !p.finished).map((p) => p.slot),
          players: view.players.length,
          runs: readPics(view.round),
          now: Date.now(),
          totals: new Map(view.players.map((p) => [p.slot, (view.placings ? 0 : (view.standings.find((s) => s.slot === p.slot)?.total ?? 0)) + (kept.current.scores.get(p.slot) ?? 0)])),
          climber: watch.looking,
        },
        slow > 1 ? 0 : pictureCount(view.players.length, slow > 0),
        ready,
      )
    : null;
  const board = scene === "stacks" ? boardOf(view, now, kept.current.scores, far, replay !== null, left, risks, pictures?.places ?? 0) : null;
  const last = now.beat === "live" && !dark && left !== null && left <= LAST_MS;
  const plan = winnerPlan(view);
  const gold = now.beat === "final" || (now.beat === "winner" && now.since >= plan.winnerName);
  // What this screen notices while the round is played, and what the Captain has to say about it.
  const watched = board && now.beat === "live" && !dark && !versus && kept.current.scores.size > 0;
  const cut = watched
    ? watch.see({
        key: kept.current.key,
        now: roomNow,
        since: now.since,
        left,
        totals: new Map(board.columns.map((c) => [c.slot, c.base + (c.gain ?? 0)])),
        best: Math.max(0, ...kept.current.scores.values()),
        making: (slot) => pictures !== null && !ready.has(slot) && (pictures.shown.includes(slot) || pictures.coming.includes(slot)),
      })
    : null;
  // A close look has its player's game if it was there when the look began: the chart is drawn to fit, and doesn't move after.
  const close = useRef({ at: 0, game: false });
  if (cut && close.current.at !== cut.at) close.current = { at: cut.at, game: pictures !== null && ready.has(cut.slot) };
  const [captain] = useState(() => new CaptainLines(view.roomCode, tabLines(view.roomCode)));
  const line = captain.line(lineAsk(view, now, left, { moved: !!watched && watch.moved, leads: watched ? watch.leads : 0, climbed: !!watched && watch.climber !== null, cut: cut !== null }), now.beat, view.round, roomNow);
  const nameOf = (slot: number) => view.players.find((p) => p.slot === slot)?.name ?? "";
  const fact = cut ? (roomNow - cut.at >= 1_100 ? cutFact(cut, nameOf(cut.slot)) : null) : (line ?? factOf(view, now, board, left));
  const sound = onSoundOn && !soundOn ? (
    <span className="tvs-sound" data-tv-sound="off">
      <Button variant="gold" size={52} onClick={onSoundOn}>
        Sound on
      </Button>
    </span>
  ) : null;
  const light = last ? "last" : best ? "dim" : dark ? "dark" : gold ? "gold" : "slate";
  const resting = useResting(`${now.beat}:${view.players.length}`);
  const own = { view, now, player, colourOf };
  const scale = useStageScale();

  const stage = (
    <>
      {view.show.interval ? (
        <ReplayBoundary>
          <Suspense fallback={null}>
            <Interval key={view.round} awards={view.show.interval.awards} since={now.beat === "interval" ? now.since : null} load={loadReplay} still={slow > 0} player={player} nameOf={nameOf} colourOf={colourOf} />
          </Suspense>
        </ReplayBoundary>
      ) : null}
      <Head says={best ? "Best moment / half speed" : null} view={view} now={now} left={left} last={last} dark={dark} lost={lost} resting={resting} />
      <Swap id={`${scene}:${scene === "stacks" || scene === "title" ? view.round : ""}`}>
        {scene === "lobby" ? <Lobby {...own} resting={resting} /> : null}
        {scene === "lineup" ? <LineUp {...own} /> : null}
        {scene === "title" ? <Title {...own} /> : null}
        {scene === "winner" ? <WinnerScene {...own} /> : null}
        {board ? (
          <>
            {/* The stacks go on behind it, so nothing has to be made again when it cuts back. */}
            <div style={{ visibility: cut || best ? "hidden" : undefined }}>
              <Play {...own} board={board} left={left} last={last} dark={dark} replay={replay} roomNow={roomNow} />
            </div>
            {cut ? <Brilliant key={cut.at} cut={cut} since={roomNow - cut.at} nameOf={nameOf} player={player} colourOf={colourOf} picture={close.current.game} /> : null}
            {may && run && typeof run === "object" && ["over", "lanes", "board"].includes(now.beat) && (now.beat !== "board" || best) ? (
              <ReplayBoundary>
                <Suspense fallback={null}>
                  <BestMoment round={run} since={best ? now.since : null} colour={colourOf(run.winner!.slot)} name={nameOf(run.winner!.slot)} onReady={onMade} />
                </Suspense>
              </ReplayBoundary>
            ) : null}
            {deal && pictures ? (
              <Pictures round={view.round} deal={deal} shown={pictures.shown} coming={pictures.coming} cut={cut ? (close.current.game ? cut.slot : -1) : null} onReady={onReady} players={view.players.length} last={last} nameOf={nameOf} colourOf={colourOf} />
            ) : null}
          </>
        ) : null}
      </Swap>
      <Captain beat={now.beat} players={view.players.length} gold={gold} claps={best !== null && now.since >= best.lands} />
      <Fact view={view} now={now} fact={fact} said={cut ? "cut" : (line ?? "")} />
      {sound}
    </>
  );
  return (
    <MomentSoundsContext.Provider value={sounds.once}>
      <div className="game-screen tvs" data-tv-screen={view.phase} data-tv-show={moment} data-tv-beat={now.beat} data-tv-light={light} data-tv-players={view.players.length}>
        {view.phaseStartedAtMs !== null && (now.beat === "lineup" || now.beat === "title") ? <Cues key={`${now.beat}:${view.round}`} spec={now.beat === "lineup" ? SHOW_LINEUP_SPEC : roundMomentSpec(view.round, view.roundCount)} startedAt={view.phaseStartedAtMs} /> : null}
        {(["slate", "last", "dim", "dark", "gold"] as const).map((name) => (
          <i key={name} className="tvs-light" data-light={name} data-on={light === name || name === "slate" ? "" : undefined} />
        ))}
        <div className="tvs-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          {versus ? (
            <ReplayBoundary fallback={stage}>
              <Suspense fallback={now.beat === "live" ? stage : null}>
                {now.beat === "live" ? (
                  <TvVersus view={view} player={player} looks={looks} extra={sound} watch={watchMatch!}>
                    {stage}
                  </TvVersus>
                ) : (
                  <TvVersusResult view={view} player={player} looks={looks} extra={sound} loadReplay={loadReplay!}>
                    {stage}
                  </TvVersusResult>
                )}
              </Suspense>
            </ReplayBoundary>
          ) : (
            stage
          )}
        </div>
      </div>
    </MomentSoundsContext.Provider>
  );
}

interface Scene {
  view: ShowView;
  now: Now;
  player: (slot: number, name: string) => CardPlayer;
  colourOf: (slot: number) => number;
}

/* ------------------------------------------------------------------ clocks and sizes */

/** Draws again when the picture is next due to change by itself. */
function useNextPicture({ next, beat }: Pick<Now, "next" | "beat">): void {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const due = next === null ? null : Math.max(0, Math.ceil(next));
  useEffect(() => {
    if (due === null) return;
    const t = setTimeout(draw, due + 4);
    return () => clearTimeout(t);
  }, [due, beat]);
}

function useResting(what: string): boolean {
  const [resting, setResting] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setResting(what), REST_MS);
    return () => clearTimeout(t);
  }, [what]);
  return resting === what;
}

function useStageScale(): number {
  const [scale, setScale] = useState(() => (typeof window === "undefined" ? 1 : tvStageScale(window.innerWidth, window.innerHeight)));
  useEffect(() => {
    const measure = () => setScale(tvStageScale(window.innerWidth, window.innerHeight));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return scale;
}

function Cues({ spec, startedAt }: { spec: MomentSpec; startedAt: number }) {
  useRoomMomentCues(spec, startedAt);
  return null;
}

/**
 * The round winner's run for the board, in a room of up to eight: asked for as the round closes (the server refuses it
 * earlier), or as the answers go out where it may be the best moment. "coming" keeps its place beside the stacks; null:
 * there is none, and the stacks have the floor.
 */
function useRun(view: ShowView, beat: Beat, load: TvShowProps["loadReplay"], early: boolean): ReplayRound | "coming" | null {
  const [got, setGot] = useState<{ round: number; run: ReplayRound | null } | null>(null);
  const scored = (view.show.lanes ?? view.roundScores)?.some((s) => s.score > 0);
  const want = load && !view.versus && scored && ((beat === "board" && view.players.length <= REPLAY_UPTO) || (early && ["over", "lanes", "board"].includes(beat))) ? view.round : 0;
  useEffect(() => {
    if (!want || !load) return;
    let on = true;
    const say = (run: ReplayRound | null) => on && setGot({ round: want, run: hasRun(run) ? run : null });
    void load(want).then(say, () => say(null));
    return () => {
      on = false;
    };
  }, [want]); // eslint-disable-line react-hooks/exhaustive-deps
  return !want ? null : got?.round === want ? got.run : "coming";
}

/* ------------------------------------------------------------------ what is always there */

function Head({ says, view, now, left, last, dark, lost, resting }: { /** In place of its usual line. */ says: string | null; view: ShowView; now: Now; left: number | null; last: boolean; dark: boolean; lost: boolean; resting: boolean }) {
  const secs = left === null ? null : Math.ceil(left / 1000);
  const context = says ?? contextOf(view, now);
  const coded = !["lobby", "title", "intro", "interval", "winner", "final"].includes(now.beat);
  return (
    <header>
      <div className="tvs-head">
        <span className="tvs-mark" data-rest={resting ? "" : undefined}>
          <AppWordmark still />
        </span>
        {lost ? (
          <span className="tvs-lost" role="status" data-tv-lost="">
            {TV_LOST_LINE}
          </span>
        ) : (
          <span className="tvs-context" data-tv-context="">
            <Fit key={context} text={context} width={760} size={38} />
          </span>
        )}
        {secs !== null && !last ? (
          <b className="tvs-clock tvs-num" data-tv-clock="live" role="timer">
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
          </b>
        ) : null}
        {now.beat === "live" && !dark && !lost ? <span className="tvs-live">Live</span> : null}
      </div>
      {coded ? (
        <p className="tvs-code" data-rest={resting ? "" : undefined}>
          {HOST} <b data-tv-room-code="">{view.roomCode}</b>
        </p>
      ) : null}
    </header>
  );
}

/** His stills (scripts/tv-show/captain.ts), and how tall the whole of him is in each, px of its picture to the signed 1118. */
const STILLS = {
  presents: { w: 388, h: 800 },
  back: { w: 371, h: 860 },
  count: { w: 407, h: 925 },
  doubt: { w: 410, h: 873 },
  cheer: { w: 441, h: 793 },
  applaud: { w: 400, h: 881 },
} as const;
/** One of those made here is 0.72 of the signed picture, in which a height of 1118 is the sheet's measure of him. */
const STILL_SCALE = 0.72;

const POSE: Partial<Record<Beat, { still: keyof typeof STILLS; x: number; base: number; high: number }>> = {
  lineup: { still: "presents", x: 194, base: 930, high: 680 },
  title: { still: "count", x: 1660, base: 930, high: 760 },
  intro: { still: "count", x: 1660, base: 930, high: 760 },
  lanes: { still: "presents", x: 194, base: 930, high: 680 },
  board: { still: "presents", x: 194, base: 930, high: 680 },
  lead: { still: "doubt", x: 196, base: 930, high: 690 },
  standings: { still: "doubt", x: 196, base: 930, high: 690 },
};

function Captain({ beat, players, gold, claps }: { beat: Beat; players: number; gold: boolean; /** The best moment has landed. */ claps: boolean }) {
  const pose =
    beat === "lobby"
      ? players > 8 ? undefined : ({ still: "back", x: 1218, base: 930, high: 720 } as const)
      : beat === "winner" || beat === "final"
        ? gold ? ({ still: "cheer", x: 200, base: 926, high: 690 } as const) : ({ still: "presents", x: 194, base: 930, high: 680 } as const)
        : claps ? ({ still: "applaud", x: 206, base: 930, high: 690 } as const) : POSE[beat];
  return (
    <Swap id={pose?.still ?? "none"}>
      {pose ? <Standing {...pose} /> : null}
    </Swap>
  );
}

function Standing({ still, x, base, high }: { still: keyof typeof STILLS; x: number; base: number; high: number }) {
  const { w, h } = STILLS[still];
  // `presents` came with the live match, cut to where it stands on the stage.
  if (still === "presents")
    return (
      <div className="tvs-captain" data-tv-captain={still}>
        <i style={{ left: x - high * 0.21, top: base - 24, width: high * 0.42, height: 48 }} />
        <img src={`/rooms/tv-captain-${still}.webp`} alt="" width={w} height={h} style={{ left: 0, top: 120 }} />
      </div>
    );
  const k = high / 1118 / STILL_SCALE;
  return (
    <div className="tvs-captain" data-tv-captain={still}>
      <i style={{ left: x - high * 0.21, top: base - 24, width: high * 0.42, height: 48 }} />
      <img src={`/rooms/tv-captain-${still}.webp`} alt="" width={w * k} height={h * k} style={{ left: x - (w * k) / 2, top: base - h * k, width: w * k, height: h * k }} />
    </div>
  );
}

/** One fact at a time. In play he is a visor in the corner; between rounds he is on the stage, and it stands beside him. */
function Fact({ view, now, fact, said }: { view: ShowView; now: Now; fact: string | null; /** One of his own lines, or what a close look says. */ said: string }) {
  const visor = ["live", "over", "held"].includes(now.beat) || (now.beat === "lobby" && view.players.length > 8);
  const x = visor ? 168 : ["lobby", "title", "intro"].includes(now.beat) ? 52 : 400;
  return (
    <>
      <span className="tvs-visor" data-on={fact ? "" : undefined} style={visor ? undefined : { opacity: 0 }}>
        <img src="/rooms/tv-visor.webp" alt="" />
      </span>
      <Swap id={`${now.beat}:${view.round}:${fact === null ? "" : "said"}:${said}`}>
        {fact !== null ? (
          <p className="tvs-fact" data-tv-fact="" style={{ left: x }}>
            <Fit text={fact} width={(now.beat === "title" || now.beat === "intro" ? 1380 : 1868) - x} size={46} wide={115} className="tvs-wide-type" />
          </p>
        ) : null}
      </Swap>
    </>
  );
}

/* ------------------------------------------------------------------ the scenes */

function Lobby({ view, player, colourOf, resting }: Scene & { resting: boolean }) {
  const n = view.players.length;
  const many = n > 8;
  const per = many ? 8 : Math.max(1, n);
  const pitch = ((many ? 1390 : 1010) - 52) / per;
  const size = n <= 4 ? 170 : many ? 112 : 100;
  const first = many ? 410 : n <= 4 ? 480 : 560;
  const link = tvJoinLink(view.roomCode);
  const qr = useMemo(() => tvQrPath(link), [link]);
  const unready = (slot: number) => view.show.ready !== undefined && !view.show.ready.includes(slot);
  const [there] = useState(() => new Set(view.players.map((p) => p.slot)));
  return (
    <section data-tv-moment="lobby">
      <p className="tvs-big" style={at(48, 160, 1300, undefined, { fontSize: 124, lineHeight: "131px" })}>
        Match Night
      </p>
      {view.players.map((p, i) => {
        const cx = 52 + pitch * ((i % per) + 0.5);
        const y = first + Math.floor(i / per) * 240;
        const down = n > 4 && i % 2 ? (many ? 34 : 40) : 0;
        const type = n <= 4 ? 40 : many ? 28 : 32;
        const paint = paintOf(colourOf(p.slot));
        return (
          <div key={p.slot} data-tv-player={p.slot} className="tvs-stack" style={{ transform: `translate(${cx}px, ${y}px)` }}>
            {/* Somebody who comes in while the room watches drops into their place. */}
            <Enter ms={0} since={there.has(p.slot) ? 9_999 : 0} how="drop" style={{ position: "absolute" }}>
              <div style={{ position: "absolute", left: -size / 2, top: 0 }}>
                <Coin player={player(p.slot, p.name)} paint={paint} size={size} dim={p.away} half={unready(p.slot)} />
              </div>
              <div style={at(-700, size + (many ? 14 : 20) + down, 1400, undefined, { textAlign: "center" })}>
                <Fit text={p.name} width={Math.min(n > 4 ? pitch * 2 - 14 : pitch - 10, 900)} size={type} keep={{ centre: cx, lo: 40, hi: many ? 1416 : 1060 }} style={{ color: paint.ink, lineHeight: 1.18, opacity: unready(p.slot) ? 0.6 : 1, transition: "opacity 300ms ease" }} />
              </div>
            </Enter>
          </div>
        );
      })}
      <div className="tvs-panel" data-rest={resting ? "" : undefined} style={at(1440, 148, 428, 738)}>
        <svg width={348} height={348} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label={`QR code to join room ${view.roomCode}`} data-tv-qr={link}>
          <rect width={qr.size} height={qr.size} className="tv-qr-light" />
          <path d={qr.d} className="tv-qr-dark" />
        </svg>
        <b className="tvs-room-code tvs-wide-type" data-tv-room-code="">
          <Fit text={view.roomCode} width={348} size={104} wide={115} />
        </b>
        <p>
          Scan, or type the code
          <br />
          at {HOST}
        </p>
      </div>
    </section>
  );
}

/** Nobody has a score yet, so there are no stacks: cards, from the left, each in its player's colours. */
function LineUp({ view, now, player, colourOf }: Scene) {
  const n = view.players.length;
  const crowd = crowdOf(n);
  const [step, w, h] = crowd === 4 ? [368, 320, 470] : crowd === 8 ? [186, 160, 400] : [186, 160, 290];
  const per = crowd === 4 ? n : 8;
  const row = Math.min(n, per);
  // Fewer than the sheet's four or eight stand in the middle of the same floor.
  const x0 = (crowd === 4 ? 424 : 396) + (((crowd === 4 ? 4 : 8) - row) * step) / 2;
  const [since] = useState(now.since);
  return (
    <section data-tv-moment="prepare" aria-label="Tonight’s line-up">
      {view.players.map((p, i) => {
        const x = x0 + (i % per) * step;
        const y = crowd === 4 ? 190 : crowd === 8 ? 220 : i < 8 ? 124 : 522;
        const type = crowd === 4 ? 48 : crowd === 8 ? 34 : 28;
        const who = player(p.slot, p.name);
        const paint = paintOf(colourOf(p.slot));
        const tier = crowd !== 16 && who.rank ? tierLabel(who.rank.tier) : null;
        return (
          <Enter key={p.slot} ms={view.show.again ? LINEUP_SHOW.short : LINEUP_SHOW.from + i * LINEUP_SHOW.gap} since={since} how="drop" length={360} style={at(x, y, w)}>
            <div data-tv-player={p.slot}>
              <ShowCard player={who} paint={paint} width={w} height={h} disc={Math.round(Math.min(w * 0.72, h * 0.66))} frame={5} />
              <div style={at(w / 2 - 700, h + 12 + (crowd === 16 && i % 2 ? 33 : 0), 1400, undefined, { textAlign: "center" })}>
                <Fit text={p.name} width={crowd === 16 ? 350 : w + 20} size={type} keep={{ centre: x + w / 2, lo: 384, hi: 1882 }} style={{ color: paint.ink, lineHeight: 1.18 }} />
              </div>
              {tier ? (
                <p className="tvs-soft" style={at(-10, h + 18 + type * 1.18, w + 20, undefined, { fontSize: crowd === 4 ? 36 : 28, lineHeight: 1.25, textAlign: "center" })}>
                  {tier}
                </p>
              ) : null}
            </div>
          </Enter>
        );
      })}
    </section>
  );
}

/** The round's category, and then, when the phones have it, its game. */
function Title({ view, now }: Scene) {
  const [since] = useState(now.since);
  const type = now.beat === "intro" ? (view.game?.type as PuzzleType | undefined) : undefined;
  const group = type ? arcadeGroupOf(type) : null;
  const category = type ? puzzleInfo(type).category : view.category;
  const label = group ? arcadeGroupInfo(group).label : category === "arcade" ? "Arcade" : category ? (pickLabel(category as never) ?? category) : "";
  const own = group ? arcadeGroupInfo(group).colour : category ? REVEAL_CATEGORY_COLOURS[category] : undefined;
  const colour = own ? mixHex(own, WHITE, 0.35) : "var(--jz-gold)";
  const goal = type ? (INTRO_SHORT[type]?.goal ?? PUZZLE_INSTRUCTIONS[type]?.goal ?? "").replace(/\.$/, "") : "";
  const last = view.round >= view.roundCount && view.roundCount > 1;
  const poster = !type ? null : isPartyType(type) ? `/party/${type}.webp` : posterUrl(type);
  const still = poster ? <img src={poster} alt="" className="tvs-poster" /> : type ? <Plain><TvIntroStill type={type} /></Plain> : null;
  return (
    <section data-tv-moment={type ? "intro" : "title"} data-tv-category={category ?? undefined}>
      <Swap id={type ?? "category"}>
        <div style={at(52, 214, 820)}>
          {type && view.game ? (
            <>
              <Enter ms={100} since={since}>
                <p style={{ fontSize: 42, lineHeight: "50px", color: colour }}>{label}</p>
              </Enter>
              <Enter ms={200} since={since} style={{ marginLeft: -6 }}>
                <Fit text={view.game.name} width={826} size={184} wide={115} className="tvs-big" style={{ lineHeight: "200px", transformOrigin: "0 50%" }} />
              </Enter>
              <Enter ms={600} since={since} length={160}>
                <p className="tvs-soft" style={{ marginTop: 14, fontSize: 46, lineHeight: "58px" }} data-tvs-text="">
                  {goal}
                </p>
              </Enter>
            </>
          ) : (
            <>
              <Enter ms={200} since={since}>
                <p style={{ fontSize: 42, lineHeight: "50px", color: colour }}>{last ? "The final" : `Round ${view.round}`}</p>
                <Fit text={label} width={826} size={184} wide={115} className="tvs-big" style={{ marginLeft: -6, lineHeight: "200px" }} />
              </Enter>
            </>
          )}
        </div>
        <div className="tvs-frame" style={at(900, 148, 968, 738, { boxShadow: `0 0 0 4px ${own ? mixHex(own, WHITE, 0.25) : colour}` })} data-skin-off="" aria-hidden="true">
          {type ? (
            <ReplayBoundary key={type} fallback={still}>
              <Suspense fallback={still}>
                <ShowDemo type={type} width={968} height={738} still={still} />
              </Suspense>
            </ReplayBoundary>
          ) : (
            <Plain colour={colour}>
              <span style={{ marginRight: 380 }}>
                <LogoMark width={270} height={350} />
              </span>
            </Plain>
          )}
        </div>
      </Swap>
    </section>
  );
}

const Plain = ({ children, colour }: { children: ReactNode; colour?: string }) => (
  <div style={at(0, 0, 968, 738, { display: "flex", alignItems: "center", justifyContent: "center" })}>
    {colour ? <i style={at(0, 0, 968, 738, { background: colour, opacity: 0.28 })} /> : null}
    <span style={{ position: "relative" }}>{children}</span>
  </div>
);

/**
 * Whoever the room is looking at, each with their name under it. A picture is one thing for as long as it is up, whichever place
 * it stands in and while a close look at its player goes on; the next one plays along out of sight.
 */
function Pictures({ round, deal, shown, coming, cut, onReady, players, last, nameOf, colourOf }: { round: number; deal: PuzzleData; shown: number[]; coming: number[]; /** Who a close look is at; −1: at somebody without their game. */ cut: number | null; onReady: (slot: number, on: boolean) => void; players: number; last: boolean; nameOf: (slot: number) => string; colourOf: (slot: number) => number }) {
  return [...shown, ...coming].map((slot) => {
    const i = shown.indexOf(slot);
    const close = cut === slot;
    const on = cut === null ? i >= 0 : close;
    const box = close ? { x: 52, y: 148, w: 440, h: 738 } : pictureBox(players, Math.max(0, i), last);
    const strip = close ? 76 : 64;
    const paint = paintOf(colourOf(slot));
    return (
      <div key={slot} className="tvs-frame tvs-picture" data-tv-picture={on ? slot : undefined} style={at(box.x, box.y, box.w, box.h, { boxShadow: `0 0 0 4px ${paint.hot}`, visibility: on ? undefined : "hidden" })} data-skin-off="">
        <ReplayBoundary>
          <Suspense fallback={null}>
            <ShowPicture round={round} slot={slot} deal={deal} width={box.w} height={box.h - strip} label={`${nameOf(slot)}’s game`} onReady={onReady} />
          </Suspense>
        </ReplayBoundary>
        <p className="tvs-run-name" style={{ position: "absolute", left: 0, bottom: 0, width: box.w, height: strip }}>
          <Fit text={nameOf(slot)} width={box.w - 32} size={close ? 42 : 34} style={{ color: paint.ink }} />
        </p>
      </div>
    );
  });
}

/** The stacks, and what stands beside them: the last seconds, the round winner's run, the lights going out. */
function Play({ view, now, player, colourOf, board, left, last, dark, replay, roomNow }: Scene & { board: Board; left: number | null; last: boolean; dark: boolean; replay: ReplayRound | "coming" | null; roomNow: number }) {
  const n = view.players.length;
  const crowd = crowdOf(n);
  const going = view.players.filter((p) => !p.finished).length;
  const puzzle = board.columns.some((c) => c.ring !== null);
  const winner = view.roundScores?.find((s) => s.place === 1);
  return (
    <section data-tv-moment={tvMomentName(now.beat)} data-tv-reveal={now.beat === "over" || now.beat === "lanes" ? "" : undefined}>
      <Stacks board={board} player={player} colourOf={colourOf} />
      <Swap id={dark ? `dark:${now.beat === "held"}` : last ? "last" : replay && typeof replay === "object" ? "run" : "none"}>
        {dark ? (
          <p className="tvs-big" style={at(0, crowd === 4 ? 170 : 160, 1920, undefined, { fontSize: 132, lineHeight: "140px", textAlign: "center" })}>
            {now.beat === "held" ? "Scores are in" : "Lights out"}
          </p>
        ) : last && left !== null ? (
          <>
            <p className="tvs-number" role="timer" data-tv-clock="last" style={crowd === 16 ? at(1490, 128, 412, 300) : crowd === 8 ? at(1150, 128, 390, 300) : at(1042, 128, 390, 300)}>
              <Fit key={Math.ceil(left / 1000) > 9 ? "two" : "one"} text={String(Math.max(0, Math.ceil(left / 1000)))} width={crowd === 16 ? 400 : 370} size={340} wide={125} />
            </p>
            {crowd !== 16 && going ? (
              <p className="tvs-big" style={at(crowd === 8 ? 1550 : 1470, 206, crowd === 8 ? 318 : 398, undefined, { fontSize: 54, lineHeight: "60px" })}>
                {stillLine(going, puzzle)}
              </p>
            ) : null}
          </>
        ) : replay && typeof replay === "object" && winner ? (
          <div className="tvs-frame" style={at(1448, 148, 420, 738, { boxShadow: `0 0 0 4px ${paintOf(colourOf(winner.slot)).hot}` })} data-tv-replay={winner.slot}>
            <ReplayBoundary>
              <Suspense fallback={null}>
                <ShowReplay round={replay} width={420} height={662} secondsLeft={view.phaseDueAtMs === null ? 5 : (view.phaseDueAtMs - roomNow) / 1000} />
              </Suspense>
            </ReplayBoundary>
            <p className="tvs-run-name" style={{ height: 76 }}>
              <Fit text={winner.name} width={388} size={42} style={{ color: paintOf(colourOf(winner.slot)).ink }} />
            </p>
          </div>
        ) : null}
      </Swap>
    </section>
  );
}

const tvMomentName = (beat: Beat): string => (beat === "board" ? "round" : beat === "standings" || beat === "lead" ? "standings" : beat === "held" ? "held" : "round-live");
