/**
 * The rated match screens' fixtures for the screen harness (wave 3, session W3c; theme-check and no-wrap-check through
 * RATED_SCREENS in theme-screens.ts): each screen drawn by the app's own component, in the /rated route's shell
 * (PhoneShell skin "profile", `.rt-page`), from real W3a tier views (tierFor, tierLadder). The longest names on purpose
 * (16-character usernames, the longest title), so a line that would wrap or be cut shows here.
 */
import { useEffect, useMemo, useRef, useState, type JSX } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { FoundMoment } from "@/components/moments/stage/moments";
import { foundLine, ratedSeat } from "@/lib/rated/momentSeat";
import { RatedHomeView } from "@/components/rated/RatedHome";
import { DropoutBanner } from "@/components/duel/DropoutBanner";
import { MatchResult, PlacementReveal, SearchFailed, Searching, VsScreen } from "@/components/rated/RatedMatchScreens";
import { RatedFrameScore } from "@/components/rated/RatedFrameScore";
import { MatchFound } from "@/components/rated/MatchFound";
import { TaleOfTheTape } from "@/components/rated/TaleOfTheTape";
import type { Tape } from "@/lib/rated/tape";
import { TimerLookContext } from "@/lib/gameFrame/headerStyle";
import { TimerBar } from "@/components/duel/TimerBar";
import { GameMenu } from "@/components/duel/GameMenu";
import { DuelBarView, type DuelBarViewProps } from "@/components/rated/DuelScoreBar";
import { TierLadder } from "@/components/rated/TierLadder";
import { ProfileRating } from "@/components/rated/ProfileRating";
import type { RatedMatch, RatedPlayer, RatedResult, RatedStatus } from "@/lib/rated/backend";
import { tierMove, type RankView } from "@/lib/rated/tierDisplay";
import { bandFor } from "@/lib/rated/matchmaking";
import { tierFor, tierLadder } from "@/lib/rated/tiers";
import { ABORT_WAIT_LINE, abortLine, graceLine } from "@/lib/rated/rules";
import { EmptyState } from "@/design/components";
import { RatedMatchHeader, headerSub, matchLine } from "@/components/rated/RatedMatchHeader";
import { MultiFilling, MultiFinal, MultiStandings, type SeatView } from "@/components/rated/multi/MultiScreens";
import { finalPlacings, standingsAfter, type GameScore } from "@/lib/rated/multi/rules";

export type RatedScreenKey =
  | "home"
  | "home-placement"
  | "searching"
  // The signed "Opponent found" (24 Dec 2026).
  | "found"
  | "vs-live"
  | "vs-recorded"
  // Rooms and lobby build (24 Dec 2026): two bright card arts and a first meeting, as in the mockup.
  | "vs-art"
  | "header"
  | "result-won"
  | "result-lost"
  | "result-placement"
  | "result-frozen"
  | "reveal"
  | "tiers"
  | "profile"
  | "result-forfeit-stayed"
  | "result-forfeit-left"
  | "aborted"
  | "home-cooldown"
  | "aborted-you-left"
  | "dropout-countdown"
  | "dropout-rated"
  // Phase 2 step 3 (rooms and rated, 14 Nov 2026): the match header between games, and the 4- and 8-player views.
  | "match-header"
  | "match-header-placement"
  | "multi-filling"
  | "multi-standings"
  | "multi-final"
  // Stage 7 PR 3 (4 Dec 2026): the tier moments on the result.
  | "result-promoted"
  | "result-division-up"
  | "result-demoted"
  | "result-grace-last"
  // The rated audit (24 Dec 2026): no recorded run to play while searching, and a match the ratings engine refused.
  | "searching-no-recorded"
  | "result-not-rated"
  // The radar (25 Dec 2026): a search played through (window.__harnessRadar), and one the server couldn't finish.
  | "radar"
  | "radar-failed"
  // A search that found nobody (27 Dec 2026).
  | "radar-nobody"
  // Match found with Accept and Decline (2 Jan 2027; docs/rated/accept.md).
  | "offer"
  | "offer-theirs-in"
  | "offer-mine-in"
  | "offer-both-in"
  | "offer-recorded"
  | "offer-first-meeting"
  | "offer-long-names"
  // The tale of the tape (2 Jan 2027; docs/rated/tape.md).
  | "tape"
  | "tape-first-meeting"
  | "tape-recorded"
  | "tape-placement"
  | "tape-long-names"
  | "tape-waiting"
  // The duel score bar (2 Jan 2027; docs/rated/score-bar.md).
  | "bar-lead"
  | "bar-combo"
  | "bar-overcharge"
  | "bar-overcharge-opens"
  | "bar-theirs"
  | "bar-quiet"
  | "bar-hidden"
  | "bar-race"
  | "bar-long-names"
  | "searching-fell-through";

const rankAt = (r: number): RankView => ({ ...tierFor(r, null), rating: r });
const LOOK = { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 4, gem: null } };
/** The cosmetics audit (24 Dec 2026): dressed looks for the two players (window.__harnessRatedLooks); the plain look when unset. */
const DRESSED = (globalThis as unknown as { __harnessRatedLooks?: { me: RatedPlayer["look"]; them: RatedPlayer["look"] } }).__harnessRatedLooks;
const ME: RatedPlayer = {
  userId: "u-5",
  username: "TheInventor_2026",
  playerNumber: 42,
  look: DRESSED?.me ?? LOOK,
  title: "Founding Player",
  badges: ["founding-player"],
  rank: rankAt(1278),
  guest: false,
  deleted: false,
};
const SAM: RatedPlayer = {
  userId: "u-7",
  username: "Sam_Speedrunner1",
  playerNumber: 7,
  look: DRESSED?.them ?? { ...LOOK, avatar: { id: "captain-joulz", colour: 1, gem: null } },
  title: "Arena Champion",
  badges: [],
  rank: rankAt(1296),
  guest: false,
  deleted: false,
};
const SHARES = { top500: 0.0005, lightning: 0.005, storm: 0.03, surge: 0.12, volt: 0.34, charge: 0.32, spark: 0.18 };
const OPTIONS: RatedStatus["options"] = { picks: ["mixed", "puzzles", "arcade"], formats: ["bo3"], bestOf: [3], sizes: [2] };
const PLACED: RatedStatus = {
  open: true,
  guest: false,
  me: ME,
  options: OPTIONS,
  season: null,
  standing: {
    state: "placed",
    rank: ME.rank!,
    puzzles: { rating: 1296, matches: 12 },
    arcade: { rating: 1231, matches: 9 },
    categories: [
      { pick: "pattern", rating: 1350, matches: 4 },
      { pick: "word", rating: 1312, matches: 3 },
      { pick: "retro", rating: 1176, matches: 2 },
    ],
  },
  activeMatchId: null,
} as RatedStatus;
/** Placed, with the wait after two set-up leaves running (9 min left). */
const COOLDOWN = (): RatedStatus => ({ ...PLACED, cooldown: { untilMs: Date.now() + 9 * 60_000 - 10_000, aborts: 2 } });

const PLACING: RatedStatus = {
  ...PLACED,
  me: { ...ME, rank: null },
  standing: { state: "placement", results: ["won", "won", "lost"], puzzles: { rating: null, matches: 2 }, arcade: { rating: null, matches: 0 } },
} as RatedStatus;
const MATCH: RatedMatch = {
  id: "m-harness",
  pick: "mixed",
  format: "bo3",
  bestOf: 3,
  roomCode: "RTD2",
  me: ME,
  them: SAM,
  source: { kind: "live" },
  headToHead: { won: 3, lost: 1, drawn: 0 },
  placement: null,
};
// A fixed end for Rematch's 8 s, so the screen reads the same on every run (the harness clock is fixed too).
const REMATCH_UNTIL = new Date(Date.now() + 8000).toISOString();
const RESULT: RatedResult = {
  match: MATCH,
  games: [
    { type: "wordsearch", myScore: 168, theirScore: 151 },
    { type: "racing", myScore: 142, theirScore: 171 },
    { type: "flow", myScore: 188, theirScore: 176 },
  ],
  myGames: 2,
  theirGames: 1,
  outcome: "won",
  rating: { after: rankAt(1285), change: 7, puzzles: { rating: 1303, change: 7 }, arcade: { rating: 1238, change: 7 } },
  frozen: null,
  placementResults: null,
  reveal: null,
  joules: { amount: 120, passLevel: 13 },
  star: null,
  nearMiss: { type: "flow", offBest: 12 },
  friend: true,
  rematchUntil: REMATCH_UNTIL,
  moved: ["puzzles", "arcade"],
  ending: null,
};
const noop = () => undefined;
const challenge = async () => ({ ok: true as const, code: "ABC234" });
const result = (r: RatedResult) => (
  // Changed with Joe's approval, 22 Nov 2026: onHome, so the result's Home button shows.
  <MatchResult result={r} nowMs={Date.now()} onNext={noop} onRematch={noop} onTiers={noop} onChallenge={challenge} onReveal={noop} onHome={noop} />
);

/** The 4- and 8-player views' seats: cards for accounts, a recorded run, long names on purpose. */
const SEATS: SeatView[] = [
  { seatId: "t", name: ME.username, card: ME.look, you: true, rank: ME.rank },
  { seatId: "s", name: SAM.username, card: SAM.look, rank: SAM.rank },
  { seatId: "p", name: "Priya", look: { colour: 3, icon: null } },
  { seatId: "a", name: "Alex_the_Great01", card: LOOK, rank: rankAt(1190) },
  { seatId: "j", name: "Jordan", look: { colour: 5, icon: null } },
  { seatId: "m", name: "Morgan", card: LOOK, recorded: true },
  { seatId: "r", name: "Robin", look: { colour: 7, icon: null } },
  { seatId: "k", name: "Kai", look: { colour: 8, icon: null } },
];
const SEAT_IDS = SEATS.map((x) => x.seatId);
const MULTI_GAMES: GameScore[][] = [SEAT_IDS.map((seatId, i) => ({ seatId, score: 200 - i * 20 })), SEAT_IDS.map((seatId, i) => ({ seatId, score: i * 20 }))];

/** So long from now that the moment stands at its start; a screen entry moves the clock into it. */
const FOUND_AT = Date.now() + 60_000;

/** The signed search sheets' two players (docs/design/daily-card-search/README.md). */
const SHEET_ME: RatedPlayer = {
  ...ME,
  username: "TheInventor_2026",
  title: "Founding Player",
  badges: ["hot-streak", "comeback-kid"],
  look: { cardArt: "card-art.neon-skyline", frame: "frame.gold", nameColour: null, avatar: { id: "captain-joulz", colour: 4, gem: null } },
  rank: rankAt(1482),
};
const SHEET_THEM: RatedPlayer = {
  ...SAM,
  username: "Marlowe",
  badges: ["century"],
  look: { cardArt: "card-art.galaxy", frame: "frame.diamond", nameColour: null, avatar: { id: "flightpath", colour: 16, gem: null } },
  rank: rankAt(1559),
};
/** The signed match found sheets' two players (wave-1-galleries round 3). */
const OFFER_ME: RatedPlayer = {
  ...ME,
  username: "NovaByte",
  title: "Logician",
  look: { cardArt: "card-art.galaxy", frame: "frame.gold", nameColour: null, avatar: { id: "captain-joulz", colour: 4, gem: null } },
  rank: rankAt(1342),
};
const OFFER_THEM: RatedPlayer = {
  ...SAM,
  username: "Marlowe",
  title: "Speed demon",
  look: { cardArt: "card-art.lava", frame: "frame.silver", nameColour: null, avatar: { id: "flightpath", colour: 16, gem: null } },
  rank: rankAt(1377),
};
/** A match on offer, its ring held at `left` ms. */
const offered = (left: number, iAccepted: boolean, theyAccepted: boolean, m: Partial<RatedMatch> = {}) => (
  <MatchFound
    offer={{ match: { ...MATCH, roomCode: null, me: OFFER_ME, them: OFFER_THEM, headToHead: { won: 4, lost: 3, drawn: 0 }, ...m }, endsAtMs: Date.now() + 3_600_000, iAccepted, theyAccepted }}
    onAnswer={async () => true}
    heldMs={left}
  />
);
const TAPE: Tape = {
  season: "Season 1",
  me: { record: { wins: 31, losses: 22, draws: 0 }, best: { type: "strikeout", score: 196 }, last: ["win", "win", "loss", "win", "win"] },
  them: { record: { wins: 38, losses: 30, draws: 0 }, best: { type: "racing", score: 199 }, last: ["loss", "win", "win", "loss", "win"] },
  met: { wins: 4, losses: 3, latest: ["win", "loss", "win", "win", "loss", "loss", "win"] },
};
/** The tape with its count held at 3. */
const taped = (tape: Tape | null, m: Partial<RatedMatch> = {}) => (
  <TaleOfTheTape match={{ ...MATCH, me: OFFER_ME, them: OFFER_THEM, ...m }} tape={tape} startedAt={Date.now()} games={3} type={"strikeout"} held={3} />
);
/** The bar over an empty arena. */
const barred = (v: Partial<DuelBarViewProps>) => (
  <div className="game-screen" style={{ position: "fixed", inset: 0, background: "var(--jz-stage-bottom)" }}>
    <style>{".dsb-event { animation: none !important; }"}</style>
    <div className="duel-bar">
      <DuelBarView
        me={OFFER_ME} them={OFFER_THEM} mine={0} theirs={0} hidden={false} game={3} games={3} outcomes={["win", "loss"]} event={null} overcharge={null} gap={null}
        timer={<TimerLookContext.Provider value={{ kind: "bar", place: "header" }}><TimerBar msRemaining={25_000} totalMs={60_000} active={false} /></TimerLookContext.Provider>}
        menu={<GameMenu />}
        {...v}
      />
    </div>
  </div>
);
export interface HarnessRadar {
  /** Where the search starts from (ms). */
  from?: number;
  /** When the opponent lights up (ms into the search); never, when absent. */
  foundAt?: number;
  /** What the server matched: a live player, a recorded run, or a placement match. */
  as?: "live" | "recorded" | "placement";
  /** Your rating is not set yet (placement). */
  unplaced?: boolean;
  /** Waits for window.__radarGo, so a shot can start the clock itself. */
  hold?: boolean;
  /** The found moment starts this long after the page (theme-check holds the clock inside it). */
  farFound?: boolean;
}
/** A search as the server would answer it, a poll a second: its own range rule, a recorded run from 8 s or none. */
function RadarFixture() {
  const opts = (window as unknown as { __harnessRadar?: HarnessRadar }).__harnessRadar ?? {};
  const [, wake] = useState(0);
  const start = useRef<number | null>(null);
  const go = !opts.hold || !!(window as unknown as { __radarGo?: boolean }).__radarGo;
  if (go) start.current ??= Date.now() - (opts.from ?? 0);
  useEffect(() => {
    const id = window.setInterval(() => wake((n) => n + 1), opts.hold ? 40 : 250);
    return () => window.clearInterval(id);
  }, [opts.hold]);
  const elapsed = start.current === null ? 0 : Date.now() - start.current;
  // The server answers no more once it has made the match.
  const second = Math.floor((opts.foundAt === undefined ? elapsed : Math.min(elapsed, opts.foundAt - 1)) / 1000);
  const progress = useMemo(() => ({ elapsedMs: second * 1000, range: bandFor(second * 1000), recordedAfterMs: 8000, noRecorded: second >= 8 }), [second]);
  const heard = opts.farFound || (opts.foundAt !== undefined && elapsed >= opts.foundAt - 1_000);
  const landing = useMemo(() => {
    if (!heard || start.current === null) return null;
    const me = opts.unplaced ? { ...SHEET_ME, rank: null } : SHEET_ME;
    const match: RatedMatch = {
      ...MATCH,
      me,
      them: SHEET_THEM,
      headToHead: { won: 0, lost: 0, drawn: 0 },
      stakes: { win: 8, loss: -7 },
      ...(opts.as === "recorded" ? { source: { kind: "recorded" as const, label: "Recorded run · 2 h ago" }, headToHead: null } : {}),
      ...(opts.as === "placement" ? { placement: 4, stakes: null } : {}),
    };
    return { match, startedAt: opts.farFound ? FOUND_AT : start.current + opts.foundAt!, ms: 1_500 };
  }, [heard, opts]);
  if (start.current === null) return <i hidden data-radar-ready />;
  return (
    <>
      <Searching me={opts.unplaced ? { ...SHEET_ME, rank: null } : SHEET_ME} pickText="Mixed, Best of 3" progress={progress} landing={landing} onCancel={noop} />
      {opts.farFound ? <i hidden data-found-from={FOUND_AT} /> : null}
    </>
  );
}

const SCREENS: Record<RatedScreenKey, () => JSX.Element> = {
  home: () => <RatedHomeView status={PLACED} />,
  "home-placement": () => <RatedHomeView status={PLACING} />,
  searching: () => <Searching me={ME} pickText="Mixed, best of 3" progress={{ elapsedMs: 4000, range: 60, recordedAfterMs: 8000 }} onCancel={noop} />,
  "searching-no-recorded": () => <Searching me={ME} pickText="Mixed, best of 3" progress={{ elapsedMs: 12_000, range: 80, recordedAfterMs: 8000, noRecorded: true }} onCancel={noop} />,
  offer: () => offered(9_000, false, false),
  "offer-theirs-in": () => offered(7_000, false, true),
  "offer-mine-in": () => offered(6_000, true, false),
  "offer-both-in": () => offered(6_000, true, true),
  "offer-recorded": () => offered(8_000, false, true, { source: { kind: "recorded", label: "Recorded run · 2 h ago" }, headToHead: null }),
  "offer-first-meeting": () => offered(8_000, false, false, { headToHead: { won: 0, lost: 0, drawn: 0 }, placement: 2, me: { ...OFFER_ME, rank: null } }),
  "offer-long-names": () => offered(4_000, true, false, { me: { ...ME, username: "WarMachineMMXXVI" }, them: { ...SAM, username: "WWWWWWWWMMMMMMMM" } }),
  tape: () => taped(TAPE),
  "tape-first-meeting": () => taped({ ...TAPE, met: { wins: 0, losses: 0, latest: [] } }),
  "tape-recorded": () => taped({ ...TAPE, met: null }, { source: { kind: "recorded", label: "Recorded run · 2 h ago" } }),
  "tape-placement": () => taped({ season: "Season 1", me: { record: { wins: 1, losses: 0, draws: 0 }, best: { type: "codebreaker", score: 142 }, last: ["win"] }, them: { record: { wins: 0, losses: 0, draws: 0 }, best: null, last: [] }, met: { wins: 0, losses: 0, latest: [] } }, { placement: 2, me: { ...OFFER_ME, rank: null }, them: { ...OFFER_THEM, rank: null } }),
  "tape-long-names": () => taped({ ...TAPE, me: { ...TAPE.me, best: { type: "balance", score: 200 } }, them: { ...TAPE.them, best: { type: "commonground", score: 200 } }, met: { wins: 104, losses: 103, latest: TAPE.met!.latest } }, { me: { ...ME, username: "WarMachineMMXXVI" }, them: { ...SAM, username: "WWWWWWWWMMMMMMMM" } }),
  "tape-waiting": () => taped(null),
  "bar-lead": () => barred({ mine: 112, theirs: 104, event: { id: 1, who: "me", icon: "lead", word: "Lead change", detail: "You’re ahead by 8" } }),
  "bar-combo": () => barred({ mine: 98, theirs: 96, event: { id: 1, who: "me", icon: "×3", word: "CHARGED", detail: "Combo ×3" } }),
  "bar-overcharge-opens": () => barred({ mine: 128, theirs: 109, overcharge: 10, event: { id: 1, who: "me", icon: "×2", word: "Overcharge", detail: "Double points" } }),
  "bar-overcharge": () => barred({ mine: 128, theirs: 109, overcharge: 8 }),
  "bar-theirs": () => barred({ mine: 86, theirs: 92, event: { id: 1, who: "them", icon: "lead", word: "Marlowe takes the lead", detail: "by 6" } }),
  "bar-quiet": () => barred({ mine: 131, theirs: 113 }),
  "bar-hidden": () => barred({ mine: 131, theirs: 113, hidden: true }),
  "bar-race": () => barred({ mine: 96, theirs: 118, gap: { seconds: 2.1, side: "them" } }),
  "bar-long-names": () => barred({ mine: 200, theirs: 200, me: { ...ME, username: "WarMachineMMXXVI" }, them: { ...SAM, username: "WWWWWWWWMMMMMMMM" }, event: { id: 1, who: "them", icon: "lead", word: "WWWWWWWWMMMMMMMM takes the lead", detail: "by 120" } }),
  "searching-fell-through": () => <Searching me={ME} pickText="Mixed, best of 3" progress={{ elapsedMs: 12_000, range: 80, recordedAfterMs: 8000, fellThrough: { name: "Sam_Speedrunner1" } }} onCancel={noop} />,
  radar: () => <RadarFixture />,
  "radar-failed": () => <SearchFailed me={SHEET_ME} message="Couldn’t find a match. Try again." onRetry={noop} onHome={noop} />,
  "radar-nobody": () => <SearchFailed me={SHEET_ME} message="Nobody your level is searching at the moment." onRetry={noop} onHome={noop} nobody={{ onDaily: noop, onPractice: noop }} />,
  found: () => (
    <>
      <Searching me={ME} pickText="Mixed, best of 3" progress={{ elapsedMs: 4000, range: 60, recordedAfterMs: 8000 }} onCancel={noop} />
      <FoundMoment startedAt={FOUND_AT} rematch={false} me={ratedSeat(1, ME)} them={ratedSeat(2, SAM)} line={foundLine(MATCH)} />
      <i hidden data-found-from={FOUND_AT} />
    </>
  ),
  "vs-live": () => <VsScreen match={{ ...MATCH, stakes: { win: 8, loss: -8 } }} nowMs={Date.now()} />,
  "vs-recorded": () => <VsScreen match={{ ...MATCH, headToHead: null, source: { kind: "recorded", label: "Recorded run · 2 h ago" } }} nowMs={Date.now()} />,
  "vs-art": () => (
    <VsScreen
      match={{
        ...MATCH,
        headToHead: { won: 0, lost: 0, drawn: 0 },
        stakes: { win: 8, loss: -8 },
        me: { ...ME, username: "Maya", badges: [], look: { ...LOOK, cardArt: "card-art.neon-skyline", frame: "frame.neon-circuit", avatar: { id: "hover", colour: 23, gem: null } } },
        them: { ...SAM, username: "AlexandriaRiver1", look: { ...LOOK, cardArt: "card-art.galaxy", frame: "frame.plain", avatar: { id: "flightpath", colour: 16, gem: null } } },
      }}
      nowMs={Date.now()}
    />
  ),
  header: () => (
    <div className="game-frame-header" style={{ display: "flex", flexDirection: "column", gap: 24, padding: 20 }}>
      <RatedFrameScore me={{ look: LOOK }} them={{ name: SAM.username, look: SAM.look }} myScore={96} theirScore={88} leftMs={30_000} limitMs={60_000} />
      <RatedFrameScore me={{ look: LOOK }} them={{ name: SAM.username, look: SAM.look }} myScore={148} theirScore={88} leftMs={9_000} limitMs={60_000} />
    </div>
  ),
  "result-won": () => result(RESULT),
  "result-lost": () =>
    result({
      ...RESULT,
      outcome: "lost",
      myGames: 1,
      theirGames: 2,
      rating: { after: rankAt(1268), change: -10, puzzles: { rating: 1286, change: -10 }, arcade: null },
      nearMiss: null,
      friend: false,
    }),
  "result-placement": () =>
    result({
      ...RESULT,
      rating: null,
      placementResults: ["won", "won", "lost", "won"],
      nearMiss: null,
      joules: { amount: 120, passLevel: null },
      match: { ...MATCH, placement: 4 },
    }),
  "result-frozen": () => result({ ...RESULT, rating: null, frozen: "same_opponent_today", moved: [], friend: false }),
  "result-not-rated": () => result({ ...RESULT, rating: null, frozen: "not_rated", moved: [], friend: false }),
  reveal: () => (
    <PlacementReveal
      reveal={{ rank: rankAt(1214), betterThan: 62, puzzles: { rating: 1236, matches: 3 }, arcade: { rating: 1180, matches: 2 }, won: 4, lost: 1 }}
      onNext={noop}
      onTiers={noop}
    />
  ),
  // As the /tiers route draws it: its header, then the ladder.
  tiers: () => (
    <>
      <header className="cz-head">
        <span className="cz-head-title">
          <h1>Tiers</h1>
        </span>
      </header>
      <TierLadder rank={ME.rank!} rungs={tierLadder(SHARES)} />
    </>
  ),
  profile: () => <ProfileRating status={PLACED} />,
  // W3b's leaving rules (12 Nov 2026): a forfeit's result for each side, and the abort notice as /rated draws it.
  "result-forfeit-stayed": () => result({ ...RESULT, ending: { kind: "forfeit", leaverNames: [SAM.username], youLeft: false }, rematchUntil: null }),
  "result-forfeit-left": () =>
    result({
      ...RESULT,
      outcome: "lost",
      myGames: 0,
      theirGames: 1,
      rating: { after: rankAt(1268), change: -10, puzzles: { rating: 1286, change: -10 }, arcade: null },
      nearMiss: null,
      friend: false,
      ending: { kind: "forfeit", leaverNames: [], youLeft: true },
      rematchUntil: null,
    }),
  aborted: () => (
    <EmptyState
      layout="page"
      tone="alert"
      pose="ready"
      heading={1}
      title="Match cancelled"
      body={abortLine([SAM.username], false)}
      action={{ label: "Search now", onClick: noop }}
      data-rated-screen="aborted"
    />
  ),
  // Security A (13 Nov 2026): the wait after set-up leaves on Play (theme-screens opens the picker from it), the abort notice's wait line, and
  // the dropout banner's two countdowns (an ordinary room's Finish now at 45 s, a rated room's grace from 8 s).
  "home-cooldown": () => <RatedHomeView status={COOLDOWN()} />,
  "aborted-you-left": () => (
    <EmptyState
      layout="page"
      tone="alert"
      pose="ready"
      heading={1}
      title="Match cancelled"
      body={abortLine([], true)}
      action={{ label: "Back to Play", onClick: noop }}
      data-rated-screen="aborted"
    >
      <p className="jz-empty-body" data-rated-abort-wait data-wrap-ok>
        {ABORT_WAIT_LINE}
      </p>
    </EmptyState>
  ),
  "dropout-countdown": () => (
    <div style={{ padding: 16 }}>
      <DropoutBanner absentNames={[SAM.username]} myTotal={168} absentTotal={151} onFinish={async () => {}} finishInSeconds={28} />
    </div>
  ),
  "dropout-rated": () => (
    <div style={{ padding: 16 }}>
      <DropoutBanner absentNames={[SAM.username]} myTotal={168} absentTotal={151} graceText={graceLine(12)} />
    </div>
  ),
  "match-header": () => (
    <RatedMatchHeader
      me={{ name: ME.username, look: ME.look, sub: headerSub(ME) }}
      them={{ name: SAM.username, look: SAM.look, sub: headerSub(SAM) }}
      game={2}
      games={3}
      myWins={1}
      theirWins={0}
      line={matchLine(MATCH)}
      stakes={{ win: 8, loss: -8 }}
    />
  ),
  "match-header-placement": () => (
    <RatedMatchHeader
      me={{ name: ME.username, look: ME.look, sub: headerSub({ ...ME, rank: null }) }}
      them={{ name: SAM.username, look: SAM.look, sub: headerSub({ ...SAM, guest: true }) }}
      game={3}
      games={3}
      myWins={1}
      theirWins={1}
      line={matchLine(MATCH)}
    />
  ),
  "multi-filling": () => <MultiFilling size={8} picks="Mixed" games={3} seats={SEATS.slice(0, 6)} elapsedMs={6000} onLeave={noop} />,
  "multi-standings": () => (
    <MultiStandings
      size={8}
      game={2}
      games={3}
      rows={standingsAfter(8, SEAT_IDS, MULTI_GAMES)}
      seats={SEATS}
      headline={{ gameName: "Apex", winnerName: SEATS[7]!.name, yourPlace: 8, yourPoints: 0 }}
      next={{ gameName: "Breaker", msLeft: 5000 }}
    />
  ),
  "multi-final": () => (
    <MultiFinal
      size={8}
      picks="Mixed"
      rows={finalPlacings(8, SEAT_IDS, [...MULTI_GAMES, SEAT_IDS.map((seatId, i) => ({ seatId, score: (i * 37) % 200 }))])}
      seats={SEATS}
      changes={new Map(SEATS.filter((x) => !x.recorded).map((x, i) => [x.seatId, 8 - i * 2]))}
      yourRating={{ rating: 1284, change: 6, parts: [{ label: "Puzzles", rating: 1302, change: 6 }] }}
      joules={225}
      onNext={noop}
    />
  ),
  // Stage 7 PR 3: a new tier (the full-screen promotion over the result), a division up, the kind demotion, and the
  // floor grace's last match, each from W3a's real tier views.
  "result-promoted": () => movedResult("m-promoted", 1490, 1512, "won"),
  "result-division-up": () => movedResult("m-division-up", 1395, 1402, "won"),
  "result-demoted": () => movedResult("m-demoted", 1505, 1488, "lost"),
  "result-grace-last": () =>
    result({
      ...RESULT,
      outcome: "lost",
      myGames: 1,
      theirGames: 2,
      rating: { after: GRACE_LAST, change: -9, puzzles: { rating: 1490, change: -9 }, arcade: null },
      nearMiss: null,
      friend: false,
      tierMove: null,
    }),
};

/** A placed player at 1,488, kept at Surge III by the floor grace with one match left (12 to the floor). */
const GRACE_LAST: RankView = {
  ...rankAt(1488),
  tier: "surge",
  division: "III",
  label: "Surge III",
  next: { label: "Surge III", at: 1500, pointsToGo: 12 },
  floorGrace: { matchesLeft: 1 },
};

/** A result that moved the Joulz Rating from `from` to `to`, with the tier move W3a's views give. */
function movedResult(id: string, from: number, to: number, outcome: "won" | "lost"): JSX.Element {
  const before = rankAt(from);
  const after = rankAt(to);
  const won = outcome === "won";
  return result({
    ...RESULT,
    match: { ...MATCH, id },
    outcome,
    myGames: won ? 2 : 1,
    theirGames: won ? 1 : 2,
    rating: { after, change: to - from, puzzles: { rating: to + 18, change: to - from }, arcade: null },
    nearMiss: null,
    friend: false,
    tierMove: tierMove(before, after),
  });
}

/** The harness's `rated` mode: window.__harnessRated.screen in the /rated route's shell. */
export function RatedHarnessScreen(): JSX.Element {
  const key = (window as unknown as { __harnessRated?: { screen?: RatedScreenKey } }).__harnessRated?.screen ?? "home";
  const Screen = SCREENS[key] ?? SCREENS.home;
  return (
    <PhoneShell skin="profile" bare results={key.startsWith("vs-")}>
      <div className="rt-page" data-rated-harness={key}>
        <Screen />
      </div>
    </PhoneShell>
  );
}
