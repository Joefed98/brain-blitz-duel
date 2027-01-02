/**
 * Browser page for safe-area-screens-check (a copy of beat-hold-harness.tsx plus the
 * home screen): mounts the real home (src/routes/index.tsx), practice
 * (src/routes/practice.tsx), tournaments, profile or room screen (src/routes/duel.$code.tsx) with the app's
 * real CSS and components. Only the network edge is replaced (the check's Vite plugin
 * swaps these modules for stubs that call `window.__harness`): server functions, the
 * room API, Supabase, the room/chat hooks and the router. The check sets the room
 * state (status, phase, results) each screen is drawn from.
 */
// First: a check may pin games' maximums before any app module reads one (round-max-pin.ts).
import { ComponentsGallery } from "../src/design/ComponentsGallery";
import "./round-max-pin";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

import "../src/styles.css";
import { serverNow } from "@/lib/duel/clock";
import { roomTickMs } from "@/lib/duel/roomTick";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { puzzleDef } from "@/lib/duel/registry";
import { bootPlayCards, publicCardStarts } from "@/lib/playCards";
import { configuredGames } from "@/lib/publicSchedule";
import { TERMS_KEY, TERMS_VERSION, termsAgreed } from "@/lib/beta/terms";
import { Route as DuelRoute } from "@/routes/duel.$code";
import { Route as HomeRoute } from "@/routes/index";
import { Route as PracticeRoute } from "@/routes/practice";
import { Route as ChallengesRoute } from "@/routes/challenges";
import { Route as HappeningRoute } from "@/routes/happening";
import { Route as TournamentsRoute } from "@/routes/tournaments";
import { Route as ProfileRoute } from "@/routes/profile";
import { Route as DailyRoute } from "@/routes/daily";
import { Route as ChallengeRoute } from "@/routes/challenge";
import { Route as TermsRoute } from "@/routes/terms";
import { Route as FriendsRoute } from "@/routes/friends";
import { Route as CustomiseRoute } from "@/routes/customise";
import { Route as DailyArchiveRoute } from "@/routes/daily-archive";
import { TournamentEventScreen } from "@/components/tournaments/TournamentEvent";
import { TournamentRulesScreen } from "@/components/tournaments/TournamentRules";
import { Route as SettingsRoute } from "@/routes/settings";
import { Route as TvRoute } from "@/routes/tv";
import { Onboarding } from "@/components/duel/Onboarding";
import { LaunchSplash } from "@/components/nav/LaunchSplash";
import { setAccount } from "@/lib/account/accountApi";
import { CelebrationLayer } from "@/components/fx/CelebrationLayer";
import { NotFoundPage, RouteErrorScreen } from "@/components/app/AppErrorScreen";
import { WelcomeChoice, WelcomeName, WelcomeNext, WelcomeTry } from "@/components/welcome/welcomeParts";
import { welcomeAscend } from "./screens/welcome-fixture";
import { AccountSettings } from "@/components/account/AccountSettings";
import { SignUpFlow } from "@/components/account/SignUpFlow";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { DailyBoardScreen, RatingBoardsScreen } from "@/components/leaderboards/LeaderboardScreens";
import { ukDayKey } from "@/lib/duel/daily";
import type { HarnessBoards } from "./leaderboards-fixture";
import type { HarnessHills } from "./hills-fixture";
import { HILL_TEXT, hillRule, hillWeekWindow, ukWeekKey } from "@/lib/leaderboards/hills";
import { celebrationsOn } from "@/lib/fx/celebrations";
import { RatedHarnessScreen } from "./rated-fixture";
import { homeStory } from "./story-fixture";
import { CareerHarnessScreen } from "./career-fixture";
import { RankedRosterHarness } from "./ranked-roster-fixture";
import { PassScreen } from "@/components/pass/PassScreen";
import { standInPass } from "@/lib/pass/passApi";
import type { HarnessPass } from "./pass-fixture";
import { Route as ShopRoute } from "@/routes/shop";
import { Route as SquadRoute } from "@/routes/squad";
import { standInShop } from "@/lib/shop/shopApi";
import { setPlusFns, type PlusStatus } from "@/lib/plus/plusApi";
import type { HarnessShop } from "./shop-fixture";
import { setIdentityBackend } from "@/lib/identity/backend";
import { setBadgesBackend } from "@/lib/badges/badgesApi";
import { Route as BadgesRoute } from "@/routes/badges";
import { Route as CardRoute } from "@/routes/card";
import { Route as RoomsRoute } from "@/routes/rooms";
// Stage 8 PR 8: the challenge link's screens (scripts/screens/challenge-link.ts); additive, see #580.
import { Route as OneGameRoute } from "@/routes/c.$code";
import { AnswerReveal } from "@/components/duel/AnswerReveal";
import { ChallengeAFriendButton } from "@/components/challenge/ChallengeAFriend";
import { showTvSays } from "@/lib/live/show/phoneShow";

// The show on the room's TV (2 Jan 2027, a harness addition; scripts/screens/tv-show-phones.ts): what the room's heartbeat would say.
if ((window as unknown as { __harnessShowTv?: boolean }).__harnessShowTv) showTvSays(true);
Object.assign(window, { __harnessTvSays: showTvSays });

interface Verdict {
  isCorrect: boolean;
  score: number;
  /** The grade's stored detail, for a box or a reveal that reads it (onematch-tightfit-sheets). Absent: none. */
  extra?: Record<string, unknown> | null;
}
interface Submission {
  at: number;
  msRemaining: number;
  answer: string;
}
interface Room {
  duel: DuelRow;
  players: DuelPlayerRow[];
  results: RoundResultRow[];
  /** Each round's full puzzle, which the stubbed server answers the reveal with (Changed with Joe's approval, 22 Nov 2026, P2 hook 4). */
  revealed?: PuzzleData[]; // Changed with Joe's approval, 22 Nov 2026
}
interface Harness {
  /** The puzzle practice "generates" for each type. */
  puzzles: Record<string, PuzzleData>;
  /**
   * Every practice deal request the page sent (its `type`, and its `level` off Normal), recorded for checks that prove
   * which level a round is dealt at (practice-switch-check; added with Joe's approval, 16 Nov 2026, games now have levels).
   */
  generated?: { type: string; level?: string }[];
  /** What the stubbed server grades the next submission as. */
  verdict: Verdict;
  /** Server latency for grading / storing a result (ms). */
  latencyMs: number;
  submissions: Submission[];
  /** When the stubbed server's result reached the phone. */
  verdictAt: number | null;
  room: Room | null;
  /** Display names drawn in place of a game's own (the room play header's longest-name case). */
  names?: Record<string, string>;
  call: (module: string, name: string, args: unknown[]) => unknown;
  /**
   * The daily challenge's server (daily-shots, no-wrap-check): today's status, each board by
   * "<kind>:<day>", the attempt view and each round's reveal. Absent: the daily is unavailable.
   */
  daily?: {
    status: unknown;
    boards: Record<string, unknown>;
    view: unknown;
    reveals: unknown[];
  };
  /**
   * Friend challenges' server (challenge-shots, theme-check, no-wrap-check): the link's info, the
   * run's roster, pings and round boards, the final board and Profile's list. Absent: unavailable.
   * The run's rounds themselves go through the async-room stand-ins above (H.daily's view).
   */
  challenge?: {
    info: unknown;
    roster: unknown;
    pings: number[];
    boards: Record<number, unknown>;
    final: unknown;
    list: unknown[];
  };
  /** play-tab-shift-check: the stand-in server's delay, challenge availability and the last room's state. */
  slowMs?: number;
  challengesAvailable?: boolean;
  rejoin?: { code: string; status: string; players: number };
  /** The route's search (useSearch): the challenge screen's ?code=. */
  search?: Record<string, string>;
  /** Where useNavigate was sent (share-check: a shared link's redirect). */
  navigations?: unknown[];
  /** The link join's room preview (share-check sets window.__harnessPreview before load: a finished or full room); an open lobby if unset. */
  preview?: unknown;
  /** Share loop events the page sent (share-check), in order. */
  shareEvents?: unknown[];
  /** A chat message arriving live (chat-notice-check: the toast); set through H.chat. */
  chatIncoming?: unknown;
  chat?: (message: unknown) => void;
  /** The stubbed exports called, in order (beta-extras-check: nothing is created before the terms). */
  calls?: string[];
  /** Change the room from a check (room-extras-check: a player finishing) and redraw. */
  update?: (change: (room: Room) => void) => void;
  /**
   * Intro demos (demo-intro-check): the saved demo getIntroDemoFn returns for each type (absent: none),
   * after demoDelayMs (a slow server, so the still shows first).
   */
  demos?: Record<string, unknown>;
  demoDelayMs?: number;
  /** The closed round roundReplayFn returns on the results screen (demo-intro-check's replay pass; absent: none). */
  replay?: unknown;
}

const w = window as unknown as { __harness: Harness };
const H = w.__harness;

/* ---------------------------------------------------------------- room store */

const listeners = new Set<() => void>();
let version = 0;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const bump = () => {
  version++;
  listeners.forEach((fn) => fn());
};

function useNow(intervalMs = 100): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(serverNow()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function useDuel() {
  useSyncExternalStore(subscribe, () => version);
  const room = H.room!;
  // The room's clock tick, as useDuel's (src/lib/duel/roomTick.ts).
  const now = useNow(roomTickMs(room.duel));
  const me = room.players[0]!;
  return {
    loading: false,
    notFound: false,
    duel: room.duel,
    // A match's round before its board is out (useDuel's `brief`, fairRule.ts); absent: none, as every other room.
    brief: (room as unknown as { brief?: never }).brief ?? null,
    players: room.players,
    results: room.results,
    me,
    // This phone's key among the rows (seatKey.ts), as useDuel's DuelState carries it. Changed with Joe's approval,
    // 14 Nov 2026 (routine consequence of C1b's public ids).
    myKey: me.public_id ?? me.user_id,
    opponent: room.players[1] ?? null,
    roomPlayers: room.players,
    // A guest's own view (scripts/screens/rooms-lobby.ts): only where a screen asks for it.
    isHost: !(window as unknown as { __harnessGuest?: boolean }).__harnessGuest,
    isMulti: room.players.length > 2,
    now,
    refresh: async () => undefined,
  };
}

function useRoomChat() {
  useSyncExternalStore(subscribe, () => version);
  return {
    incoming: H.chatIncoming ?? null,
    // One identity everywhere (13 Nov 2026): a check may draw the chat sheet open with messages
    // (window.__harnessChatMessages, __harnessChatOpen; scripts/theme-screens.ts ROOM_IDENTITY_SCREENS).
    messages: (window as unknown as { __harnessChatMessages?: unknown[] }).__harnessChatMessages ?? [],
    reactions: [],
    unread: 0,
    sheetOpen: !!(window as unknown as { __harnessChatOpen?: boolean }).__harnessChatOpen,
    // Whether this player types or picks quick phrases (scripts/screens/security-rooms.ts); typing if unset.
    mode: (window as unknown as { __harnessChatMode?: "type" | "quick_phrases" }).__harnessChatMode ?? "type",
    setSheetOpen: () => undefined,
    sending: false,
    error: null,
    notice: null,
    send: async () => undefined,
    react: async () => undefined,
    report: async () => undefined,
    mutedUserIds: [],
    toggleLocalMute: () => undefined,
  };
}

/** A Supabase client that does nothing: every property is a callable no-op. */
function inert(): unknown {
  const fn = () => proxy;
  const proxy: unknown = new Proxy(fn, {
    get: (_t, key) => (key === "then" ? undefined : proxy),
    apply: () => proxy,
  });
  return proxy;
}

function submitAnswer(params: { msRemaining: number; answer: string }) {
  H.submissions.push({ at: Date.now(), msRemaining: params.msRemaining, answer: params.answer });
  const room = H.room!;
  const verdict = H.verdict;
  setTimeout(() => {
    room.results = [
      ...room.results,
      {
        id: `r${room.results.length}`,
        duel_id: room.duel.id,
        player_slot: 1,
        round_number: room.duel.current_round,
        answer: params.answer,
        is_correct: verdict.isCorrect,
        ms_remaining: params.msRemaining,
        reaction_avg_ms: null,
        correct_count: null,
        errors: null,
        extra: null,
        score: verdict.score,
        submitted_at: new Date().toISOString(),
      },
    ];
    H.verdictAt = Date.now();
    bump();
  }, H.latencyMs);
  return Promise.resolve();
}

async function practiceGenerateFn({ data }: { data: { type: string; level?: string } }) {
  // A deal that fails while online (journeys fixes B4): the call throws, as a dropped request does.
  if ((window as unknown as { __harnessDealFails?: boolean }).__harnessDealFails) throw new Error("harness: the deal failed");
  (H.generated ??= []).push({ type: data.type, ...(data.level !== undefined ? { level: data.level } : {}) });
  return { puzzle: H.puzzles[data.type], sealed: "sealed" };
}

async function practiceGradeFn({
  data,
}: {
  data: { puzzle: PuzzleData; answer: string; msRemaining: number };
}) {
  H.submissions.push({ at: Date.now(), msRemaining: data.msRemaining, answer: data.answer });
  const verdict = H.verdict;
  await new Promise((resolve) => setTimeout(resolve, H.latencyMs));
  H.verdictAt = Date.now();
  return {
    puzzle: data.puzzle,
    isCorrect: verdict.isCorrect,
    score: verdict.score,
    msRemaining: data.msRemaining,
    reactionAvgMs: null,
    answer: data.answer,
    extraJson: verdict.extra ? JSON.stringify(verdict.extra) : null,
  };
}

/** The link-join preview: an open lobby with room to join. */
async function fetchRoomPreview(roomCode: string) {
  // The lookup itself failing (journeys fixes B5, scripts/screens/journeys-fixes.ts): the call throws, as a dropped request does.
  if ((window as unknown as { __harnessLookupFails?: boolean }).__harnessLookupFails) throw new Error("harness: the lookup failed");
  const forced = (window as unknown as { __harnessPreview?: unknown }).__harnessPreview;
  return H.preview ?? forced ?? { found: true, roomCode, state: "lobby", playerCount: 2, maxPlayers: 10 };
}

/** Word checks (practice and room): every word is "not a word", so word boards (Slider) can be drawn. */
async function practiceCheckWordFn({ data }: { data: { word: string } }) {
  return { valid: false, points: 0, word: data.word, reason: "harness" };
}
async function checkWord(_duelId: string, _round: number, word: string) {
  return { valid: false, points: 0, word, reason: "harness" };
}

/* The daily challenge (daily.functions.ts, asyncRoom.functions.ts) from H.daily. */
async function dailyStatusFn() {
  await slow();
  if (!H.daily) throw new Error("no daily");
  // The same call says whether challenges are available (daily.server.ts).
  return { ...(H.daily.status as object), challenges: H.challengesAvailable ?? !!H.challenge };
}
async function dailyBoardFn({ data }: { data: { kind: string; day: string } }) {
  return H.daily?.boards[`${data.kind}:${data.day}`] ?? null;
}
async function dailyStartFn() {
  return { ok: true, roomId: "daily-room", created: false };
}
async function asyncAttemptFn() {
  return { ok: true, view: H.daily?.view, serverNow: Date.now() };
}
async function asyncRevealFn({ data }: { data: { roundNumber: number } }) {
  const reveal = H.daily?.reveals[data.roundNumber - 1];
  return reveal ? { ok: true, json: JSON.stringify(reveal) } : { ok: false, message: "none" };
}

/** A round starts on the stand-in server's clock and its puzzle (H.puzzles by type) arrives. */
async function asyncRoundStartFn({ data }: { data: { roundNumber: number } }) {
  const view = H.daily?.view as { rounds: { type: string; startedAt: number | null }[] } | undefined;
  const round = view?.rounds[data.roundNumber - 1];
  if (!round) return { ok: false, message: "none" };
  round.startedAt ??= Date.now();
  return { ok: true, puzzle: H.puzzles[round.type], startedAt: round.startedAt };
}
/** Stores H.verdict's score for the round (the stand-in grade) and its reveal. */
async function asyncSubmitFn({ data }: { data: { roundNumber: number; answer: string; msRemaining: number } }) {
  H.submissions.push({ at: Date.now(), msRemaining: data.msRemaining, answer: data.answer });
  const view = H.daily?.view as { rounds: { type: string; score: number | null }[]; total: number; finished: boolean };
  const round = view.rounds[data.roundNumber - 1]!;
  if (round.score !== null) return { ok: true, alreadySubmitted: true };
  round.score = H.verdict.score;
  view.total = view.rounds.reduce((sum, r) => sum + (r.score ?? 0), 0);
  view.finished = view.rounds.every((r) => r.score !== null);
  H.daily!.reveals[data.roundNumber - 1] = {
    puzzle: H.puzzles[round.type],
    result: { id: "r", duel_id: "daily-room", player_slot: 1, round_number: data.roundNumber, answer: data.answer, is_correct: H.verdict.isCorrect, ms_remaining: data.msRemaining, reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score: H.verdict.score, submitted_at: "" },
    missed: false,
    summary: "Sample",
    detail: [],
    correctAnswer: null,
  };
  return { ok: true, score: H.verdict.score };
}

/** The stand-in server's answer time for the Play tab's late cards (play-tab-shift-check: a slow server). */
const slow = () => new Promise((resolve) => setTimeout(resolve, H.slowMs ?? 0));

/* Friend challenges (challenge.functions.ts) from H.challenge (or H.challengesAvailable). */
async function challengeStatusFn() {
  await slow();
  return { available: H.challengesAvailable ?? !!H.challenge };
}

/** The device's last room for the Play tab's Rejoin card (H.rejoin; none: not found). */
const INERT = inert();
/** The inert client, signed in: its session reads as this device's with no error (27 Dec 2026: ensureSession stops on an error, and the inert client's was truthy). */
const AUTH = new Proxy(INERT as object, { get: (_t, k) => (k === "getSession" ? async () => ({ data: INERT, error: null }) : (INERT as Record<PropertyKey, unknown>)[k]) });
const SUPABASE = new Proxy(INERT as object, { get: (_t, k) => (k === "auth" ? AUTH : (INERT as Record<PropertyKey, unknown>)[k]) });
async function fetchDuelByCode(code: string) {
  await slow();
  const r = H.rejoin;
  if (!r || r.code !== code) return null;
  return { id: "rejoin-duel", room_code: code, status: r.status, disbanded_at: null };
}
async function fetchPlayers() {
  const r = H.rejoin;
  // The device's own row carries the stand-in session's id (the inert client's), as currentUserId reads it.
  return Array.from({ length: r?.players ?? 0 }, (_, i) => ({ player_slot: i + 1, status: "active", user_id: i === 0 ? INERT : `u${i}` }));
}
async function challengeInfoFn() {
  if ((window as unknown as { __harnessLookupFails?: boolean }).__harnessLookupFails) throw new Error("harness: the lookup failed");
  return H.challenge?.info ?? { found: false };
}
async function createChallengeFn() {
  return { ok: true, code: "K7QM2X", roomId: "challenge-room" };
}
async function startChallengeFn() {
  return { ok: true, roomId: "challenge-room", created: true };
}
async function challengeFromRoomFn() {
  return { ok: true, code: "K7QM2X", roomId: "challenge-room", created: true };
}
async function challengeRosterFn() {
  return H.challenge?.roster ?? null;
}
async function challengePingsFn() {
  return H.challenge?.pings ?? [];
}
async function challengeRoundBoardFn({ data }: { data: { roundNumber: number } }) {
  const board = H.challenge?.boards[data.roundNumber];
  return board ? { ok: true, json: JSON.stringify(board) } : { ok: false, message: "none" };
}
async function challengeFinalFn() {
  return H.challenge?.final ? { ok: true, json: JSON.stringify(H.challenge.final) } : { ok: false, message: "none" };
}
async function myChallengesFn() {
  return H.challenge?.list ?? [];
}

/** The saved intro demo for a type (H.demos), after H.demoDelayMs. */
async function getIntroDemoFn({ data }: { data: { type: string } }) {
  await new Promise((resolve) => setTimeout(resolve, H.demoDelayMs ?? 0));
  return (H.demos?.[data.type] as unknown) ?? null;
}
/** The results screen's closed round (H.replay). */
async function roundReplayFn() {
  return H.replay ? { ok: true, data: H.replay } : { ok: false, message: "none" };
}

/** The share loop's beta recording: kept for share-check to read. */
async function recordShareEventFn({ data }: { data: unknown }) {
  (H.shareEvents ??= []).push(data);
  return { ok: true };
}

/** The account screens' username check (wave 1 sign-up screens): "admin" is refused with three suggestions. */
async function checkUsernameFn({ data }: { data: { username: string } }) {
  if (data.username.toLowerCase() === "admin")
    return { ok: false, reason: "reserved", message: "That name is reserved. Try another.", suggestions: ["Swift_Volt", "Bright_Spark_42", "Neon_Comet"] };
  return { ok: true, username: data.username };
}

/* The leaderboards (leaderboards.functions.ts, wave 4 W4a) from window.__harnessBoards (scripts/leaderboards-fixture.ts). */
const boards = () => (window as unknown as { __harnessBoards?: HarnessBoards }).__harnessBoards;
async function ratingBoardFn({ data }: { data: { board: string } }) {
  const b = boards();
  if (!b) return { ok: false, reason: "error", message: "We couldn’t load the board. Try again in a moment." };
  return { ok: true, page: data.board === "joulz" || data.board === "puzzles" || data.board === "arcade" ? b.rating : b.category };
}
/** Stage 7 (PR 1): the board opened on you (window.__harnessBoards.around); absent, refused, so it opens at the top. */
async function aroundBoardFn() {
  const page = boards()?.around;
  return page ? { ok: true, page } : { ok: false, reason: "error", message: "We couldn’t load the board. Try again in a moment." };
}
/** Stage 7 (PR 2): the Daily board opened on you (window.__harnessBoards.dailyAround); absent, refused, so it opens on the top 100. */
async function dailyAroundBoardFn({ data }: { data: { day?: string } }) {
  const page = boards()?.dailyAround;
  return page ? { ok: true, page: { ...page, day: data.day ?? page.day } } : { ok: false, reason: "error", message: "We couldn’t load the board. Try again in a moment." };
}
async function dailyTopBoardFn({ data }: { data: { day?: string } }) {
  const b = boards();
  if (!b) return { ok: false, reason: "error", message: "We couldn’t load the board. Try again in a moment." };
  return { ok: true, page: { ...b.daily, day: data.day ?? b.daily.day } };
}
/**
 * King of the Hill (Stage 7 PR 6): a game's hill and the week's kings from window.__harnessHills
 * (scripts/hills-fixture.ts); absent, an empty hill and no kings.
 */
const hillLocked = () => (window as unknown as { __harnessHillLocked?: boolean }).__harnessHillLocked === true;
const hills = () => (window as unknown as { __harnessHills?: HarnessHills }).__harnessHills;
async function hillBoardFn({ data }: { data: { game: string } }) {
  const page = hills()?.boards[data.game];
  const week = ukWeekKey(Date.now());
  // The week from the page's own clock (theme-check fixes it), so "ends in" reads the same on any day.
  return { ok: true, page: { ...(page ?? { game: data.game, rule: hillRule(data.game), top: [], me: null, total: 0 }), week, closesAt: hillWeekWindow(week).closesAt } };
}
async function hillKingsFn() {
  return { ok: true, week: ukWeekKey(Date.now()), kings: hills()?.kings ?? [] };
}
async function boardVisibilityFn() {
  const b = boards();
  return b ? { ok: true, visibility: b.visibility } : { ok: false, reason: "account", message: "" };
}

/**
 * Friends (wave 2 B1; theme-check, no-wrap-check): window.__harnessFriends holds the signed-in account, the list
 * (with each player's card look, as the server sends it) and a friend's profile.
 */
type HarnessFriends = { account: unknown; overview: unknown; profile: unknown };
/** Watching a match (scripts/screens/watch-fixture.ts): the room, its clock counted from now, and a channel that hands over what each phone sent. */
interface HarnessLook {
  room: { play: { puzzle: unknown; startedAgo: number; lengthMs: number } | null } & Record<string, unknown>;
  streams: Record<string, unknown[]>;
  live: Record<string, number>;
}
const watchFixture = () => (window as unknown as { __harnessLook?: HarnessLook }).__harnessLook;
function watchRoom() {
  const fixture = watchFixture();
  if (!fixture) return { ok: false, reason: "closed" };
  const { play } = fixture.room;
  const startMs = Date.now() - (play?.startedAgo ?? 0);
  return { ok: true, room: { ...fixture.room, play: play && { puzzle: play.puzzle, startMs, endMs: startMs + play.lengthMs } } };
}
if (watchFixture()) {
  (window as unknown as Record<string, unknown>)["__DUELZ_LIVE_OPENER__"] = {
    open(topic: string) {
      let deliver: ((m: { payload: unknown }) => void) | null = null;
      const look = /^room-look-.*:(\d+)$/.exec(topic);
      const channel = {
        on: (_type: string, _filter: unknown, cb: (m: { payload: unknown }) => void) => ((deliver = cb), channel),
        subscribe: (cb?: (status: string) => void) => {
          setTimeout(() => {
            cb?.("SUBSCRIBED");
            const { streams, live } = watchFixture()!;
            const payloads = look ? (streams[look[1]!] ?? []) : /^room-live-/.test(topic) ? Object.entries(live).map(([k, sc]) => ({ k, t: Date.now(), sc })) : [];
            for (const payload of payloads) deliver?.({ payload });
          }, 50);
          return channel;
        },
        send: async () => "ok",
      };
      return channel;
    },
    close() {},
  };
}

const friendsFixture = () => (window as unknown as { __harnessFriends?: HarnessFriends }).__harnessFriends;
/** Profile (phase 2 step 3): the badges, practice progress and rated status Profile, Badges and the card page draw. */
type HarnessProfile = { badges?: unknown; progress?: unknown; rated?: unknown };
const profileFixture = () => (window as unknown as { __harnessProfile?: HarnessProfile }).__harnessProfile;
async function friendsOverviewFn() {
  return { ok: true, overview: friendsFixture()?.overview };
}
async function friendProfileFn() {
  return { ok: true, profile: friendsFixture()?.profile };
}
async function friendsWaitingFn() {
  return 1;
}
async function friendLinkFn() {
  return { ok: true, token: "abcdefghjkmn", link: "https://joulz.uk/friends?invite=abcdefghjkmn" };
}

/**
 * Customise (12 Nov 2026, the Games tab; theme-check, no-wrap-check): window.__harnessCustomise holds the signed-in
 * account, the catalogue (docs/art/wave-2/catalogue.json), the items owned and the look slots equipped, served as A1's
 * functions answer (economy.functions.ts). Absent, each answers nothing, as every other screen had it.
 */
type HarnessCustomise = { account: unknown; catalogue: unknown[]; owned: string[]; slots: Record<string, string | null> };
const customiseFixture = () => (window as unknown as { __harnessCustomise?: HarnessCustomise }).__harnessCustomise;
const customiseLoadout = () => ({
  avatarId: "captain-joulz",
  colour: 4,
  gem: null,
  avatar: { accent: null, feature: null, accessory: null, background: null },
  slots: { "card-art": "card-art.joulz-navy", frame: "frame.plain", ...customiseFixture()?.slots },
  equipped: {},
  unlockedGems: [],
});
const ECONOMY: Record<string, (...args: never[]) => Promise<unknown>> = {
  getCatalogue: async () => customiseFixture()?.catalogue.map((i) => {
    const r = i as Record<string, unknown>;
    return { ...r, priceCoins: r["shop_price_coins"] ?? null };
  }) ?? null,
  // Home's header (phase 2 step 3): window.__harnessWallet stands in a balance too.
  getMyWallet: async () => (customiseFixture() || (window as unknown as { __harnessWallet?: boolean }).__harnessWallet ? { account: true, balance: 1240 } : null),
  getMyInventory: async () => customiseFixture()?.owned.map((id) => ({ id })) ?? null,
  getMyLoadout: async () => (customiseFixture() ? customiseLoadout() : null),
  getAvatarOptions: async () => (customiseFixture() ? {} : null),
};

/* A room's player cards (roomCards.functions.ts, 13 Nov 2026) from window.__harnessRoomCards ({ cards, hiddenOutside }); none if unset. */
async function roomCardsFn() {
  return (window as unknown as { __harnessRoomCards?: unknown }).__harnessRoomCards ?? {};
}

const IMPLEMENTATIONS: Record<string, unknown> = {
  // Stage 9 PR 3 (5 Dec 2026, a harness addition): the underdog's three options for the chooser (window.__harnessUnderdogOptions).
  underdogOptions: async () => (window as unknown as { __harnessUnderdogOptions?: unknown }).__harnessUnderdogOptions ?? null,
  // Home and Play (phase 2 step 3): today's Daily play counts (window.__harnessDailyCounts); null when unset.
  dailyPlayedTodayFn: async () => (window as unknown as { __harnessDailyCounts?: unknown }).__harnessDailyCounts ?? null,
  // Stage 10 PR 10.1 (3 Dec 2026, a harness addition): Home's Featured card, played today or not (window.__harnessFeaturedToday); null when unset.
  featuredTodayFn: async () => (window as unknown as { __harnessFeaturedToday?: unknown }).__harnessFeaturedToday ?? null,
  // Stage 10 PR 10.6 (5 Dec 2026, a harness addition): You's brain profile medians (window.__harnessBrainMedians, a BrainMedians); null when unset.
  brainMediansFn: async () => (window as unknown as { __harnessBrainMedians?: unknown }).__harnessBrainMedians ?? null,
  // Stage 10 PR 10.7 (5 Dec 2026, a harness addition): Home's rival line (window.__harnessRival, a RivalAnswer); no line when unset.
  rivalLineFn: async () => (window as unknown as { __harnessRival?: unknown }).__harnessRival ?? { line: null },
  // The event feed (25 Dec 2026, a harness addition): Home's line, Compete's panel and /happening (window.__harnessFeed, a FeedAnswer); no feed when unset.
  eventFeedFn: async () => (window as unknown as { __harnessFeed?: unknown }).__harnessFeed ?? { feed: null },
  // The navigation step's checks: a player with tournaments (window.__harnessTournamentHub, with
  // __DUELZ_ALLOW_TOURNAMENTS__ so the tab asks); null otherwise, as for everyone else.
  tournamentHubFn: async () => (window as unknown as { __harnessTournamentHub?: unknown }).__harnessTournamentHub ?? null,
  // Identity art PR C (29 Nov 2026, a harness addition): Profile's trophy cabinet and shelf (window.__harnessTrophies, none when unset).
  myTrophiesFn: async () => (window as unknown as { __harnessTrophies?: unknown }).__harnessTrophies ?? [],
  // The Tournaments pages (phase 2 step 3, scripts/screens/tournaments.ts): an event, its boards and the Daily archive.
  tournamentEventFn: async () => (window as unknown as { __harnessTournamentEvent?: unknown }).__harnessTournamentEvent ?? null,
  arenaBoardFn: async () => (window as unknown as { __harnessArenaBoard?: unknown }).__harnessArenaBoard ?? null,
  scoreAttackBoardFn: async () => (window as unknown as { __harnessScoreAttackBoard?: unknown }).__harnessScoreAttackBoard ?? null,
  dailyArchiveFn: async () => (window as unknown as { __harnessArchive?: unknown }).__harnessArchive ?? { ok: false, message: "The Daily archive is part of Joulz Plus." },
  ...ECONOMY,
  // The cosmetics audit (24 Dec 2026, a harness addition): the room's equipped celebrations and reactions by player key (window.__harnessCosmetics); null when unset.
  getPublicCosmeticsFn: async () => (window as unknown as { __harnessCosmetics?: unknown }).__harnessCosmetics ?? null,
  // Changed with Joe's approval, 22 Nov 2026 (P2 hook 4: the room reveal screens reach the board): the round's correct answer, fetched at reveal time,
  // is the room's stored full puzzle for that round (H.room.revealed, the public half where a screen has none). Was
  // unset, so the stub answered null and every room reveal screen stayed on "Revealing".
  fetchRevealPuzzle: async (_duelId: string, round: number) => { // Changed with Joe's approval, 22 Nov 2026
    const room = H.room; // Changed with Joe's approval, 22 Nov 2026
    const puzzle = room?.revealed?.[round - 1] ?? room?.duel.puzzles_public?.[round - 1]; // Changed with Joe's approval, 22 Nov 2026
    return puzzle ? { puzzle, correctAnswer: null, players: [] } : null; // Changed with Joe's approval, 22 Nov 2026
  }, // Changed with Joe's approval, 22 Nov 2026
  roomCardsFn,
  // The room TV (stage 3, 4 Dec 2026, a harness addition for scripts/shots/tv-shots.ts): the lobby sheet's code and the
  // TV's view (window.__harnessTv); unset, the server's "no answer" as before.
  tvCodeFn: async () => ({ code: "K7MQ3X" }),
  tvViewFn: async () => {
    // How often the TV asked (24 Dec 2026, scripts/live-show-tv-check.ts).
    const asked = window as unknown as { __harnessTvAsks?: number };
    asked.__harnessTvAsks = (asked.__harnessTvAsks ?? 0) + 1;
    // A TV whose requests fail (8 Dec 2026, scripts/tv-connect-check.ts; window.__harnessTvFail): the call throws, as a dropped request does.
    if ((window as unknown as { __harnessTvFail?: boolean }).__harnessTvFail) throw new Error("harness: the TV's request failed");
    return (window as unknown as { __harnessTv?: unknown }).__harnessTv ?? { ok: false, reason: "code" };
  },
  // The show channel's ticket (24 Dec 2026; window.__harnessTvTicket); "off" when unset, as the server says today.
  tvShowTicketFn: async () => (window as unknown as { __harnessTvTicket?: unknown }).__harnessTvTicket ?? "off",
  // The look pass (5 Dec 2026): the players' cards by seat slot (window.__harnessTvCards); none when unset.
  tvCardsFn: async () => (window as unknown as { __harnessTvCards?: unknown }).__harnessTvCards ?? {},
  // The TV as the show (5 Dec 2026): the round winner's replay (window.__harnessTvReplay); none when unset. A list: whichever round is asked for, as its player's.
  tvReplayFn: async (ask?: { data?: { round?: number; slot?: number } }) => {
    const held = (window as unknown as { __harnessTvReplay?: unknown }).__harnessTvReplay ?? null;
    if (!Array.isArray(held)) return held;
    const run = (held as { round: number; winner: object }[]).find((r) => r.round === ask?.data?.round);
    return run ? { ...run, winner: { ...run.winner, ...(ask?.data?.slot === undefined ? {} : { slot: ask.data.slot }) } } : null;
  },
  friendsOverviewFn,
  friendProfileFn,
  friendsWaitingFn,
  friendLinkFn,
  ratingBoardFn,
  aroundBoardFn,
  dailyAroundBoardFn,
  dailyTopBoardFn,
  boardVisibilityFn,
  hillBoardFn,
  hillKingsFn,
  checkUsernameFn,
  getIntroDemoFn,
  roundReplayFn,
  challengeStatusFn,
  challengeInfoFn,
  // Stage 8 PR 8: the challenge link's screens (scripts/screens/challenge-link.ts); additive, see #580.
  oneGameInfoFn: async () => {
    if ((window as unknown as { __harnessLookupFails?: boolean }).__harnessLookupFails) throw new Error("harness: the lookup failed");
    return (window as unknown as { __harnessOneGame?: unknown }).__harnessOneGame ?? { found: false };
  },
  challengeFromResultFn: async () => ({ ok: true, code: "K7QM2X", roomId: "challenge-room", created: true }),
  createChallengeFn,
  startChallengeFn,
  challengeFromRoomFn,
  challengeRosterFn,
  challengePingsFn,
  challengeRoundBoardFn,
  challengeFinalFn,
  myChallengesFn,
  asyncRoundStartFn,
  asyncSubmitFn,
  dailyStatusFn,
  dailyBoardFn,
  dailyStartFn,
  asyncAttemptFn,
  asyncRevealFn,
  fetchRoomPreview,
  // Create a room whose request fails with a library's own text (journeys fixes B6, scripts/screens/journeys-fixes.ts).
  createRoom: async () => {
    if ((window as unknown as { __harnessCreateFails?: boolean }).__harnessCreateFails) throw new Error("Invariant failed");
    return { roomCode: "ABCD" };
  },
  recordShareEventFn,
  practiceCheckWordFn,
  checkWord,
  useDuel,
  useNow,
  useRoomChat,
  submitAnswer,
  practiceGenerateFn,
  practiceGradeFn,
  // Practice with no clock (25 Dec 2026, scripts/screens/no-clock.ts): the deal and its end from window.__harnessNoClock.
  practiceNoClockDealFn: async () => {
    const deal = (window as unknown as { __harnessNoClock?: { puzzle?: unknown } }).__harnessNoClock?.puzzle;
    if (!deal) throw new Error("harness: no no-clock deal");
    return { puzzle: deal, sealed: "sealed" };
  },
  practiceNoClockStartFn: async () => ({ start: "start" }),
  practiceNoClockEndFn: async () => (window as unknown as { __harnessNoClock?: { end?: unknown } }).__harnessNoClock?.end,
  // The account's practice progress, ONE lookup (stage 10 PR 10.3, 4 Dec 2026: two keys of this name stood here and
  // the later, Profile's, was the one served, so window.__harnessProgress never reached the page): the Games session's
  // window.__harnessProgress (14 Nov 2026: the catalogue and a game's page), else Profile's window.__harnessProfile
  // progress (phase 2 step 3: the star total and the gem); none: the server's "no answer", as before.
  getMyPracticeProgressFn: async () =>
    (window as unknown as { __harnessProgress?: unknown }).__harnessProgress ?? profileFixture()?.progress ?? null,
  supabase: SUPABASE,
  fetchDuelByCode,
  fetchPlayers,
  DuelError: class DuelError extends Error {},
  // The kind of room, Connect a TV and watching (2 Jan 2027, scripts/screens/room-features.ts): what this room's host is let in to.
  roomFeaturesFn: async () => (window as unknown as { __harnessRoomFeatures?: unknown }).__harnessRoomFeatures ?? null,
  // Connect a TV (scripts/screens/room-features.ts): the TV's code and room, and the room's TV as its phones see it.
  pairOpenFn: async () => (window as unknown as { __harnessTvPair?: { open?: unknown } }).__harnessTvPair?.open ?? null,
  pairPollFn: async () => (window as unknown as { __harnessTvPair?: { poll?: unknown } }).__harnessTvPair?.poll ?? { state: "waiting", expiresInMs: 600_000 },
  roomTvStatusFn: async () => (window as unknown as { __harnessTvPair?: { status?: unknown } }).__harnessTvPair?.status ?? { tv: "none", mine: false },
  pairClaimFn: async () => (window as unknown as { __harnessTvPair?: { claim?: unknown } }).__harnessTvPair?.claim ?? { ok: false, reason: "code" },
  // Watching a match (scripts/screens/watch-fixture.ts): the room as a friend's page is told it, and every look let in.
  lookRoomFn: async () => watchRoom(),
  lookOnFn: async () => "ok",
  watchableRoomsFn: async () => (window as unknown as { __harnessWatchable?: string[] }).__harnessWatchable ?? [],
};

H.chat = (message) => {
  H.chatIncoming = message;
  bump();
};

H.update = (change) => {
  change(H.room!);
  bump();
};

/** Every stubbed export resolves here; anything not listed is an async no-op. Each call's name is kept in order (beta-extras-check). */
H.call = (_module, name) => {
  (H.calls ??= []).push(name);
  return IMPLEMENTATIONS[name] ?? (async () => null);
};

/* --------------------------------------------------------------------- mount */

// A returning device: the beta terms (lib/beta/terms.ts) were agreed on an earlier visit, so the room,
// daily and challenge screens draw themselves. ?terms=0 draws a device that hasn't agreed yet
// (beta-extras-check: the terms come first).
if (new URLSearchParams(location.search).get("terms") !== "0")
  try {
    if (!termsAgreed()) localStorage.setItem(TERMS_KEY, JSON.stringify({ version: TERMS_VERSION, agreedAt: "2026-10-20T12:00:00.000Z" }));
  } catch {
    /* ignore */
  }

// The root's inline boot script (playCards.ts): which Play tab cards to reserve before the first paint,
// from the schedule the page draws (a check's window.__DUELZ_PUBLIC_GAMES__ when it set one), so what the
// checks prove never depends on the dates in src/config/publicGames.ts.
// Stage 10 PR 10.7 (5 Dec 2026, a harness addition): a returning device whose last Home answer had a rival line
// (window.__harnessRival with a line) has the line's space reserved, as playCards.ts's `rival` does.
if ((window as unknown as { __harnessRival?: { line?: unknown } }).__harnessRival?.line)
  try {
    const cards = JSON.parse(localStorage.getItem("duelz-play-cards:v1") ?? "{}") as Record<string, unknown>;
    localStorage.setItem("duelz-play-cards:v1", JSON.stringify({ ...cards, rival: true }));
  } catch {
    /* ignore */
  }
// The event feed (25 Dec 2026, a harness addition): the same for Home's line when the last answer had one.
if ((window as unknown as { __harnessFeed?: { feed?: { rows?: unknown[] } } }).__harnessFeed?.feed?.rows?.length)
  try {
    const cards = JSON.parse(localStorage.getItem("duelz-play-cards:v1") ?? "{}") as Record<string, unknown>;
    localStorage.setItem("duelz-play-cards:v1", JSON.stringify({ ...cards, feed: true }));
  } catch {
    /* ignore */
  }
bootPlayCards(publicCardStarts(configuredGames()));

for (const [type, name] of Object.entries(H.names ?? {}))
  (puzzleDef(type as never) as { name: string }).name = name;

const mode = new URLSearchParams(location.search).get("mode");
// The save-your-progress record (src/lib/account/saveProgress.ts) a check starts from: a first finished game's sheet
// due (the default) or its own (the pop-up after the third), shown on the tab page.
if (mode === "saveprogress")
  try {
    const record = (window as unknown as { __harnessSaveProgress?: unknown }).__harnessSaveProgress;
    localStorage.setItem(
      "duelz-save-progress:v1",
      JSON.stringify(record ?? { finished: 1, keys: ["room:harness:1"], sheet: "none", popup: "none", pending: "sheet", pendingFrom: "room" }),
    );
  } catch {
    /* ignore */
  }
// Friends: the signed-in account the list belongs to, set before the first render (no server call).
if (mode === "friends") {
  const fixture = friendsFixture();
  if (fixture) setAccount(fixture.account as never, null);
}
// Customise: the signed-in account, set before the first render.
if (mode === "customise") {
  const fixture = customiseFixture();
  if (fixture) setAccount(fixture.account as never, null);
}
// The Pass (the Shop tab's Pass part; Joules rework, 13 Nov 2026): window.__harnessPass's account and its pass view,
// set before the first render (no server call: the pass's own reads stay off under automation).
// The Games session (14 Nov 2026): the same stand-in on the catalogue, a game's page and Challenges (their Joules).
if (mode === "pass" || mode === "practice" || mode === "challenges") {
  const fixture = (window as unknown as { __harnessPass?: HarnessPass }).__harnessPass;
  if (fixture) {
    setAccount(fixture.account as never, null);
    standInPass(fixture.account["userId"] as string, { state: "open", view: fixture.view });
  }
}
// The Shop pages (14 Nov 2026, scripts/screens/shop.ts): the /shop route as the app draws it, its Shop part from
// window.__harnessShop, its Pass part from window.__harnessPass and its Plus part from window.__harnessPlus (no server
// call), the part from the screen's search (?part=).
if (mode === "shop") {
  const g = window as unknown as { __harnessShop?: HarnessShop; __harnessPass?: HarnessPass; __harnessPlus?: PlusStatus };
  if (g.__harnessShop) {
    setAccount(g.__harnessShop.account as never, null);
    standInShop(g.__harnessShop.view);
    // The header's coin counter: the same balance, through A1's interface.
    const coins = g.__harnessShop.view.balance;
    // Stage 10 PR 10.8: an optional equipped look (scripts/screens/shop-s10-fixture.ts), so try-on draws the player's own card.
    const slots = (g.__harnessShop as { slots?: Record<string, string> }).slots;
    const colour = Number((g.__harnessShop.account as { colour?: number }).colour ?? 0);
    setIdentityBackend({
      getCatalogue: async () => [],
      getMyWallet: async () => ({ coins }),
      getMyInventory: async () => [],
      getMyLoadout: async () =>
        slots ? { avatarId: "captain-joulz", colour, gem: null, avatar: { accent: null, feature: null, accessory: null, background: null }, slots, equipped: {}, unlockedGems: [] } : null,
      getAvatarOptions: async () => ({}),
    } as never);
  }
  if (g.__harnessPass) {
    setAccount(g.__harnessPass.account as never, null);
    standInPass(g.__harnessPass.account["userId"] as string, { state: "open", view: g.__harnessPass.view });
  }
  const plus = g.__harnessPlus;
  if (plus) setPlusFns({ plusStatusFn: (async () => plus) as never, plusSetMarkFn: (async () => ({ ok: true })) as never });
}
// The navigation step (14 Nov 2026): a signed-in account for the avatar header and the rail (no server call), and the
// light theme on <html> (only the navigation frame takes it until the components step).
{
  const nav = window as unknown as { __harnessNavAccount?: Parameters<typeof setAccount>[0]; __harnessTheme?: string };
  if (nav.__harnessNavAccount) setAccount(nav.__harnessNavAccount, null);
  if (nav.__harnessTheme) document.documentElement.setAttribute("data-theme", nav.__harnessTheme);
}
// Home's Ranked strip (30 Dec 2026, scripts/screens/competitive.ts): which of the four, from story-fixture's own story.
{
  const w = window as unknown as { __harnessHomeStory?: string; __DUELZ_STORY__?: unknown };
  if (w.__harnessHomeStory) w.__DUELZ_STORY__ = { story: { ok: true, story: homeStory(w.__harnessHomeStory, Date.now()) } };
}
// Profile (phase 2 step 3, scripts/screens/profile.ts): window.__harnessProfile's badges (the server's answer) and rated
// status (a page stand-in, as rated-fixture's), set before the first render.
{
  const p = profileFixture();
  // Badges whose call fails (journeys fixes B13).
  if ((window as unknown as { __harnessBadgesFail?: boolean }).__harnessBadgesFail) {
    const fail = async (): Promise<never> => {
      throw new Error("harness: the badges call failed");
    };
    setBadgesBackend({ sync: fail, setCard: fail, setTitle: fail, markSeen: fail, dailyRecord: fail });
  } else if (p?.badges) {
    const badges = p.badges;
    setBadgesBackend({
      sync: async () => badges as never,
      setCard: async () => ({ ok: true, badges }) as never,
      setTitle: async () => ({ ok: true, badges }) as never,
      markSeen: async () => ({ ok: true }),
      dailyRecord: async () => ({ busy: true }),
    });
  }
  if (p?.rated) {
    const rated = p.rated;
    (window as unknown as { __DUELZ_RATED_BACKEND__?: unknown }).__DUELZ_RATED_BACKEND__ = {
      status: async () => rated,
      search: async () => null,
      match: async () => null,
      result: async () => null,
      rematch: async () => ({ state: "closed" }),
      challenge: async () => ({ ok: false, message: "" }),
      ladder: async () => null,
      roomMatch: async () => null,
      opponentScore: async () => null,
      progress: async () => {},
    };
  }
}
// Home and Play (phase 2 step 3): a player with rated play, from window.__harnessRatedStatus (a RatedStatus), served by
// a stand-in rated backend; unset, rated play is closed as for everyone else.
{
  const w2 = window as unknown as { __harnessRatedStatus?: unknown; __harnessRatedStakes?: unknown; __DUELZ_RATED_BACKEND__?: unknown };
  if (w2.__harnessRatedStatus) {
    const status = w2.__harnessRatedStatus;
    // The Play page's stakes (stakesEstimate, #411) from window.__harnessRatedStakes; none when unset.
    const stakes = w2.__harnessRatedStakes ?? null;
    w2.__DUELZ_RATED_BACKEND__ = { status: async () => status, stakesEstimate: async () => stakes };
  }
  // The pass's account and its weekly challenges on Home and Play (the Pass screen's own block is above).
  const pass = (window as unknown as { __harnessPass?: HarnessPass }).__harnessPass;
  if (pass && (mode === "home" || mode === "play")) {
    setAccount(pass.account as never, null);
    standInPass(pass.account["userId"] as string, { state: "open", view: pass.view });
  }
}
// Wave 1's root screens (src/components/app/AppErrorScreen.tsx, welcome/), drawn as the root route draws them.
const ROOT_SCREENS: Record<string, () => JSX.Element> = {
  // The Games session (14 Nov 2026): the full challenges page (src/routes/challenges.tsx).
  challenges: () => {
    const Challenges = ChallengesRoute.options.component as () => JSX.Element;
    return <Challenges />;
  },
  // The event feed's page (25 Dec 2026): src/routes/happening.tsx.
  happening: () => {
    const Happening = HappeningRoute.options.component as () => JSX.Element;
    return <Happening />;
  },
  notfound: () => <NotFoundPage />,
  error: () => <RouteErrorScreen error={new Error("harness")} onRefresh={() => undefined} />,
  // The components sheet (the components step, 14 Nov 2026): every shared component in every state.
  components: () => (
    <PhoneShell skin="profile">
      <ComponentsGallery />
    </PhoneShell>
  ),
  // The launch screen held up (it goes the moment the app starts; here the app never "starts").
  launch: () => <LaunchSplash hold />,
  // The first-time welcome (scripts/screens/welcome.ts): each of its screens as Practice draws it (welcome/useWelcome.tsx).
  welcome: () => {
    const w = (window as unknown as { __harnessWelcome: { screen: string; cards?: ("ranked" | "friends" | "daily")[]; player?: string } }).__harnessWelcome;
    const nothing = () => undefined;
    if (w.screen.startsWith("try-")) {
      const arcade = w.screen === "try-arcade";
      return (
        <Suspense fallback={null}>
          <WelcomeTry kind={arcade ? "arcade" : "puzzle"} puzzle={(arcade ? { type: "blockfall", level: "easy", seed: 1, blockfallRev: 6 } : welcomeAscend()) as never} onGo={nothing} />
        </Suspense>
      );
    }
    if (w.screen === "name")
      return (
        <PhoneShell bare slate>
          <WelcomeName score={197} onKeep={nothing} />
        </PhoneShell>
      );
    if (w.screen === "next") return <WelcomeNext name={w.player ?? ""} cards={w.cards ?? ["friends"]} onOpen={nothing} onHome={nothing} />;
    const slow = w.screen === "slow";
    return <WelcomeChoice loading={slow ? "puzzle" : null} notice={slow ? "Couldn’t get your game. Check your signal, then try again." : null} onPick={nothing} onAgain={nothing} onRoom={nothing} onSkip={nothing} onSignIn={nothing} onDrawn={nothing} />;
  },
  // The account screens (wave 1 sign-up screens): a step of the sign-up through window.__DUELZ_ACCOUNT_FIXTURE__,
  // Settings → Account from window.__harnessAccount, or the save-your-progress sheet / pop-up over Profile.
  account: () => {
    const settings = (window as unknown as { __harnessAccount?: Parameters<typeof AccountSettings>[0]["account"] }).__harnessAccount;
    if (settings) return <AccountSettings account={settings} onBack={() => undefined} onDeleted={() => undefined} />;
    return <SignUpFlow start="signin" account={{ kind: "guest", userId: null }} onDone={() => undefined} />;
  },
  // The leaderboards (wave 4 W4a): the screens as their routes draw them, for an account (a guest with
  // window.__harnessBoardsGuest), the day from ?day= (today's UK day otherwise).
  leaderboards: () => (
    <PhoneShell skin="profile" bare results>
      <RatingBoardsScreen
        onBack={() => undefined}
        isAccount={!(window as unknown as { __harnessBoardsGuest?: boolean }).__harnessBoardsGuest}
        // Stage 7 (PR 1): a screen may name its scope (window.__harnessBoardsScope); else the screen's own default.
        {...((window as unknown as { __harnessBoardsScope?: "friends" | "country" | "global" }).__harnessBoardsScope
          ? { initial: { scope: (window as unknown as { __harnessBoardsScope: "friends" | "country" | "global" }).__harnessBoardsScope } }
          : {})}
        onAddFriends={() => undefined}
      />
    </PhoneShell>
  ),
  dailyboard: () => {
    const today = ukDayKey(Date.now());
    const day = new URLSearchParams(location.search).get("day");
    return (
      <PhoneShell skin="profile" bare results>
        <DailyBoardScreen
          onBack={() => undefined}
          isAccount={!(window as unknown as { __harnessBoardsGuest?: boolean }).__harnessBoardsGuest}
          kind="puzzle"
          day={day}
          today={today}
        />
      </PhoneShell>
    );
  },
  // The rated match screens (wave 3, W3c): window.__harnessRated.screen, drawn from scripts/rated-fixture.tsx.
  rated: () => <RatedHarnessScreen />,
  // The career page and the match report (25 Dec 2026): window.__harnessCareer, drawn from scripts/career-fixture.tsx.
  career: () => <CareerHarnessScreen />,
  // The Ranked roster (2 Jan 2027): window.__harnessRankedRoster, drawn from scripts/ranked-roster-fixture.tsx.
  "ranked-roster": () => <RankedRosterHarness />,
  // The Squad page (27 Dec 2026, scripts/screens/squad.ts): the /squad route itself, from window.__harnessCustomise.
  squad: () => {
    const Squad = SquadRoute.options.component as () => JSX.Element;
    // The season pass, for the pass's characters (no server call): window.__harnessPass = { userId, view }.
    const pass = (window as unknown as { __harnessPass?: { userId: string; view: HarnessPass["view"] } }).__harnessPass;
    if (pass) standInPass(pass.userId, { state: "open", view: pass.view });
    return <Squad />;
  },
  // The Pass part as the /shop route draws it (src/routes/shop.tsx), from window.__harnessPass.
  pass: () => (
    <PhoneShell tabs="shop" title="Shop">
      {/* Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*) */}
      <div className="jz-page-stack" data-shop-page="pass">
        <PassScreen />
      </div>
    </PhoneShell>
  ),
  // The Shop pages (scripts/screens/shop.ts): the /shop route itself.
  shop: () => {
    const Shop = ShopRoute.options.component as () => JSX.Element;
    return <Shop />;
  },
  // The Tournaments pages (phase 2 step 3): an event page from window.__harnessTournamentEvent, the Arena's rules and the
  // Daily archive (src/routes/daily-archive.tsx).
  tournament: () => {
    const ev = (window as unknown as { __harnessTournamentEvent?: { id: string } }).__harnessTournamentEvent;
    return <TournamentEventScreen eventId={ev?.id ?? "arena:2026-10-26:2000"} onBack={() => undefined} onRules={() => undefined} onPlayScoreAttack={() => undefined} />;
  },
  tournamentrules: () => <TournamentRulesScreen kind="arena" onBack={() => undefined} />,
  dailyarchive: () => {
    const Archive = DailyArchiveRoute.options.component as () => JSX.Element;
    return <Archive />;
  },
  // The prompt due on the next tab page (seeded below): Profile draws it through PhoneShell's SaveProgressSlot.
  saveprogress: () => {
    const Profile = ProfileRoute.options.component as () => JSX.Element;
    return <Profile />;
  },
  // Profile's own pages (phase 2 step 3): every badge (/badges) and the player card page (/card).
  badges: () => {
    const Badges = BadgesRoute.options.component as () => JSX.Element;
    return <Badges />;
  },
  card: () => {
    const Card = CardRoute.options.component as () => JSX.Element;
    return <Card />;
  },
  // Home and Play (phase 2 step 3): the Rooms page as its route draws it. The Play page folded into Home on 21 Nov 2026
  // (P1): /play redirects there, so the "play" mode draws Home.
  play: () => {
    const Home = HomeRoute.options.component as () => JSX.Element;
    return <Home />;
  },
  rooms: () => {
    const Rooms = RoomsRoute.options.component as () => JSX.Element;
    return <Rooms />;
  },
  // The Settings session (phase 2 step 3, scripts/screens/settings-account.ts): /settings and the first-time intro.
  settings: () => {
    const Settings = SettingsRoute.options.component as () => JSX.Element;
    return <Settings />;
  },
  onboarding: () => <Onboarding onDone={() => undefined} />,
  // Stage 8 PR 8: the challenge link's screens (scripts/screens/challenge-link.ts); additive, see #580.
  // The link itself (/c/<CODE>) from window.__harnessOneGame, and a practice answer reveal with "Challenge a friend"
  // beside Play again (H.puzzles.sudoku; a practice reveal is otherwise only reached by playing a round).
  onegame: () => {
    const OneGame = OneGameRoute.options.component as () => JSX.Element;
    return <OneGame />;
  },
  practicereveal: () => (
    <PhoneShell constrained gameScreen reveal gameType="sudoku">
      <AnswerReveal
        round={1}
        practice
        puzzle={H.puzzles.sudoku!}
        answersReady
        myAnswer={null}
        myCorrect={false}
        myReactionAvgMs={null}
        myMsRemaining={0}
        myScore={132}
        myExtra={null}
        startedAt={0}
        now={0}
        onPlayAgain={() => undefined}
        onBack={() => undefined}
        // __harnessHillLocked: this week's hill, its solution held until Monday (nothing to send as a challenge either).
        solutionLock={hillLocked() ? HILL_TEXT.locked : null}
        challenge={hillLocked() ? undefined : <ChallengeAFriendButton source={{ kind: "practice", ref: "7" }} type="sudoku" score={132} short />}
      />
    </PhoneShell>
  ),
  // The room TV (stage 3, 4 Dec 2026): /tv as its route draws it.
  tv: () => {
    const Tv = TvRoute.options.component as () => JSX.Element;
    return <Tv />;
  },
};
const Screen = ROOT_SCREENS[mode ?? ""] ?? (
  mode === "room"
    ? DuelRoute
    : mode === "home"
      ? HomeRoute
      : mode === "tournaments"
        ? TournamentsRoute
        : mode === "profile"
          ? ProfileRoute
          : mode === "daily"
            ? DailyRoute
            : mode === "challenge"
              ? ChallengeRoute
              : mode === "terms"
                ? TermsRoute
                : mode === "friends"
                  ? FriendsRoute
                  : mode === "customise"
                    ? CustomiseRoute
                    : mode === "more"
                      ? // More folded into You on 21 Nov 2026 (P1): /more redirects to the Profile page.
                        ProfileRoute
                      : PracticeRoute
).options.component as () => JSX.Element;
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    <Screen />
    {/* The root's celebrations layer (src/routes/__root.tsx), while FX_CELEBRATIONS is on. */}
    {celebrationsOn() ? <CelebrationLayer /> : null}
  </QueryClientProvider>,
);
