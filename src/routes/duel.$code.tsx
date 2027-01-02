import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChallengeAFriendButton } from "@/components/challenge/ChallengeAFriend";
import { markWelcomeDone } from "@/lib/firstOpen";
import { LINK_WORDS, linkHead } from "@/lib/share/linkHead";
import { roomResultRef, roundAnswersIn } from "@/lib/duel/oneGameChallenge";
import { levelOfPuzzle, puzzleLevel } from "@/lib/levels/levels";
import { useCrashContext } from "@/lib/useCrashContext";
import { firstOwnResultMs } from "@/lib/pass/passApi";
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AnswerReveal, PlayOfTheGame, Podium, RoundHighlight, useWarmRoomReveal } from "@/components/duel/roomReveal";
import { ConfirmDialog } from "@/components/duel/ConfirmDialog";
import type { ContinueState } from "@/components/duel/ContinueFooter";
import { Dots, WaitingLine } from "@/components/duel/Dots";
import { DropoutBanner, LeaveGameButton, OwnConnectionBanner, everyoneBack } from "@/components/duel/DropoutBanner";
import { LeaveRound, LeaveRoundDialog, leaveRoundLine } from "@/components/duel/leaveRound";
import { JoinFromLink } from "@/components/duel/JoinFromLink";
import { CategoryPill } from "@/components/app/CategoryPill";
import { FinalResult } from "@/components/duel/FinalResult";
import { FinishedGameCounter } from "@/components/account/SaveProgress";
import { roomGameKey } from "@/lib/account/saveProgress";
import { GameLayout, HeaderNoteSlot, PhoneShell, RoomPanelSlot, isArcadeScreenType } from "@/components/duel/PhoneShell";
import { RoomPanel } from "@/components/duel/RoomPanel";
import { SteadyOrPlain } from "@/components/duel/SteadyStage";
import { GameStage } from "@/components/duel/GameParts";
import { preloadGame } from "@/lib/duel/gameLoader";
import { liveVerdict, roundOutcome, roundTopSlots } from "@/lib/duel/roundRank";
import { soundCue } from "@/lib/fx/soundCues";
import { hostKey, isSeat, seatKey } from "@/lib/duel/seatKey";
import { useDemoKey } from "@/components/duel/demoKey";
import { PuzzleHelp } from "@/components/duel/PuzzleInstructions";
import { RoundIntro } from "@/components/duel/RoundIntro";
import { preloadGameData } from "@/lib/duel/gamePreload";
import { markOnboardingSeen } from "@/lib/onboarding";
import { placingFor, useDeviceRoomRecord } from "@/lib/duel/deviceHistory";
import { roomUsesPlaceRev } from "@/lib/duel/placeRule";
import { DuelStart } from "@/components/duel/DuelStart";
import { ROUND_WAIT_AFTER_MS, RoundOnItsWay, RoundTitle } from "@/components/duel/RoundTitle";
import { readingRoom, PAGE_WAIT_MS, answerArrivalMs, countingToMs, handMs, hasTape, LEAD_SHORT_MS, leadChange, momentsOf, PACE_ANSWER_MS, PACE_GO_EARLY_MS, PACE_TITLE_MS, pacedRoom, paceShiftMs, prepareMs, revealPhaseMs, samePeopleAgain, settleMs, standingsPhaseMs, startMomentMs, TITLE_SHORT_MS, titleMs } from "@/lib/duel/momentTimings";
import { ROOM_REVEAL_MIN_MS } from "@/lib/roundEnd/timing";
import { DarkRoom, FinalMoment, HandMoment, LeadMoment, momentSeats, opensInDark, PrepareMoment, SealMoment, StartGate, TitleMoment, useCaptainReady, useCardPictures, useHand, useWakeAt } from "@/components/moments/stage/moments";
import { FINAL_MUSIC_MS } from "@/components/moments/stage/cues";
import { finalWords } from "@/components/moments/stage/words";
import {
  DUEL_START_MS,
  ROUND_TITLE_MS,
  WINNER_CRASH_GRACE_MS,
  WINNER_REVEAL_MS,
} from "@/lib/duel/startPresentation";
import { WinnerReveal } from "@/components/duel/WinnerReveal";
import { useLiveStay } from "@/components/rated/useLiveStay";
import { RoomTape } from "@/components/rated/TaleOfTheTape";
import { RivalMatch, useRivalMatch } from "@/components/story/RivalMatch";
import { RatedRoomHandOff } from "@/components/rated/RatedRoomHandOff";
import { TournamentRoomHandOff } from "@/components/tournaments/TournamentRoomHandOff";
import { useTournamentRoom } from "@/lib/tournaments/tournamentRoom";
import { ratedSceneRows as sceneRowsByGames } from "@/lib/rated/roomGames";
import { betweenFor, RatedBetween } from "@/components/rated/RatedBetween";
import { isBetweenPhase } from "@/lib/rated/between";
import { DEPARTURE_GRACE_MS } from "@/lib/rated/matchmaking";
import { graceLine, graceSecondsLeft, latestSeenMs, RATED_AWAY_MS } from "@/lib/rated/rules";
import { DuelScoreBar } from "@/components/rated/DuelScoreBar";
import { RatedRoomScore } from "@/components/rated/RatedFrameScore";
import { RatedRoomMatchHeader } from "@/components/rated/RatedMatchHeader";
import { useRatedRoom, useRatedRoomFormat } from "@/lib/rated/ratedRoom";
import { gamesWonInRoom, ratedSceneRows } from "@/lib/rated/roomGames";
import { rivalRows, rivalSeat as recordedSeat, useRecordedRival, useRivalCards } from "@/lib/rated/recordedRival";
import { animateFx } from "@/lib/fx/motion";
import { RoundPips } from "@/components/duel/RoundPips";
import { FinalRoundTag } from "@/components/moments/FinalRoundTag";
import { isFinalRound, setFinalRoundActive } from "@/components/moments/lastRoundSignal";
import { setFinalRound } from "@/lib/feel/finalRound";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { RoundResult } from "@/components/duel/RoundResult";
import { RoundResultsTable } from "@/components/duel/RoundResultsTable";
import { ScoresAreIn } from "@/components/duel/ScoresAreIn";
import { RoomChat, RoundChatDot } from "@/components/duel/RoomChat";
import { RoomLobby } from "@/components/duel/RoomLobby";
import { KIND_RING_MAX, KindLobbyHead } from "@/components/rooms/KindLobby";
import { KIND_WORDS, roomKind } from "@/lib/party/kind";
import { partyGames } from "@/lib/party/games";
import { useRoomFeatures } from "@/lib/roomFeatures/useRoomFeatures";
import { lostWords, PARTY_WAITS_FOR_TV } from "@/lib/tv/pair/pair";
import { useRoomTv, useTvLostNote } from "@/lib/tv/pair/useRoomTv";
import { ResultsAction } from "@/components/results/ResultsHead";
import { LobbyHead, LobbyShareButtons, SeatRing } from "@/components/duel/LobbyParts";
import { ConnectionLost, type LostRoom } from "@/components/duel/ConnectionLost";
import { RoomChatButton, RoomChatSlot, RoomFooter, RoomMenu, type RoomMenuItem } from "@/components/duel/RoomFooter";
import { FinishedPingStrip, useFinishedPings } from "@/components/duel/FinishedPings";
import { EventTicker } from "@/components/live/EventTicker";
import { characterIn, characterOf } from "@/lib/arcade/cast/cast";
import { useSeatCharacters } from "@/lib/squad/useCharacter";
import { endedOut } from "@/lib/live/ticker/rules";
import { hasTickerRoom } from "@/lib/live/ticker/room";
import { useTickerOn } from "@/lib/live/ticker/useTickerOn";
import { useLayoutMode } from "@/lib/layoutMode";
// Loaded on demand: only a finished room shows it, so the room's own screens never wait for it.
// Follow (stage 3 PR 8): the watcher's view carries the replay renderers, so it loads only when someone follows.
const RoomWatch = lazy(() => import("@/components/live/look/RoomWatch").then((m) => ({ default: m.RoomWatch })));
const FollowView = lazy(() => import("@/components/live/FollowView").then((m) => ({ default: m.FollowView })));
// "Show on a TV" (stage 3): loads only when opened.
// A round played live: nothing can load it while live games are off.
const LiveRound = LIVE_FIELD_ENABLED || LIVE_CROWD_ENABLED ? lazy(() => import("@/components/live/LiveRound")) : null;
const LiveReplay = LIVE_FIELD_ENABLED || LIVE_CROWD_ENABLED ? lazy(() => import("@/components/live/LiveAfter").then((m) => ({ default: m.LiveReplay }))) : null;
const LiveAfter = LIVE_FIELD_ENABLED || LIVE_CROWD_ENABLED ? lazy(() => import("@/components/live/LiveAfter")) : null;
const TvSheet = lazy(() => import("@/components/tv/TvSheet").then((m) => ({ default: m.TvSheet })));
// Connect a TV (2 Jan 2027, src/lib/tv/pair/; only in a room that has it): its pages, in place of the sheet.
const RoomConnectTv = lazy(() => import("@/components/tv/pair/RoomConnectTv").then((m) => ({ default: m.RoomConnectTv })));
const RoomTvLost = lazy(() => import("@/components/tv/pair/RoomConnectTv").then((m) => ({ default: m.RoomTvLost })));
const RoomChallengeButton = lazy(() =>
  import("@/components/challenge/ChallengeShare").then((m) => ({ default: m.RoomChallengeButton })),
);
import { FrameScore } from "@/components/duel/GameFrame";
import { ordinal } from "@/lib/duel/ordinal";
import { isCompactRoom, Standings } from "@/components/duel/Standings";
import { DuelOverall } from "@/components/duel/DuelOverall";
import { RoomShareButton } from "@/components/share/ShareResultButton";
import { TimerBar } from "@/components/duel/TimerBar";
import { arcadeMsRemaining, arcadeEndedEarly, arcadeTimeLeft } from "@/lib/arcade/clock";
import { prefersReducedMotion } from "@/lib/motion";
import {
  loadGameSounds,
  loadSoundGroup,
  playLock,
  playPlayerJoined,
  playSound,
  playVoice,
  screenMusic,
  startMusic,
  releaseRoomMusic,
  holdMusicBed,
  stopMusic,
  unlockAudio,
} from "@/lib/sound";
import { useHomeBed } from "@/lib/useScreenMusic";
import { useFinalRoundSound } from "@/lib/sound/useFinalRoundSound";
import { roundMusicFor } from "@/lib/fx/theme";
import { roundMusicRemaining, useRoundMusic } from "@/lib/duel/useRoundMusic";
import {
  castVeto,
  castDraft,
  pickUnderdog,
  underdogOptions,
  advancePhase,
  checkMoves,
  commitPlay,
  checkWord,
  continueOn,
  pageDrawn,
  ensureRematch,
  fetchRevealPuzzle,
  finishNow,
  leaveRoom,
  disbandRoom,
  readyInLobby,
  readyUp,
  lockRoom,
  removePlayer,
  setPlayerLook,
  setRoomSettings,
  startRoom,
  submitAnswer,
} from "@/lib/duel/api";
import { serverNow, toMs } from "@/lib/duel/clock";
import { useReducedMotion } from "@/lib/motion";
import { clearStageState, persistStageState } from "@/lib/duel/stageState";
import { useRoundEndSequence } from "@/components/roundEnd/useRoundEndSequence";
import { noteRoundEnded } from "@/lib/roundEnd/run";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import { createRoomSender } from "@/lib/duel/roomSend";
import { createDraftKeeper } from "@/lib/duel/roomDraft";
import { createPlayCommits } from "@/lib/duel/playCommits";
import { keepsLatestOnly, puzzleUsesFairRev } from "@/lib/duel/fairRule";
import { roomAwayCloseMs, roomPuzzleCloseMs, roomTimeoutMs } from "@/lib/duel/roomClose";
import { elapsedMs, formatElapsed, roundVerdict, scoreOnlyVerdict } from "@/lib/duel/resultPresentation";
import {
  awayNotice,
  standingsSeats,
  finishNowInSeconds,
  allContinued,
  allIntroReady,
  canFinishNow,
  forfeitOutcome,
  hasContinued,
  isContinuePhase,
  goneAtEnd,
  hostAway,
  isHere,
  roomLeadKey,
  waitedOn,
  FINAL_SCORES_IN_MS,
  type AwayNotice,
} from "@/lib/duel/roomFlow";
import {
  duelOutcome,
  resultFor,
  roundBreakdown,
  duelPlacings,
  duelRoundPlaces,
  standings,
  totalScore,
  totalScoreThrough,
  type Standing,
} from "@/lib/duel/scoring";
import { readSeries, seriesGameLine } from "@/lib/duel/series";
import { roomTieRounds } from "@/lib/duel/tieBreak";
import { hasScoringColumn, roomScoringMode } from "@/lib/duel/scoringMode";
import { useDuel } from "@/lib/duel/useDuel";
import { roundClockMs } from "@/lib/duel/buzzer";
import { showRoundChatDot } from "@/lib/duel/chatNotice";
import { reportPlayer, setPlayerMuted, useRoomChat } from "@/lib/duel/useRoomChat";
import {
  puzzleDef,
  puzzleName,
  puzzlePauseMs,
  puzzlePrepMs,
  roomRevealMs,
  puzzleShowsTimer,
  puzzleTimeLimitMs,
  puzzleRunMs,
  isLiveType,
} from "@/lib/duel/catalogue";
import {
  INTRO_COUNTDOWN_MS,
  INTRO_MS,
  INTRO_WAIT_MS,
  NEXT_ROUND_AUTO_MS,
  TOTAL_ROUNDS,
  DISCONNECT_MS,
  type PuzzleData,
  type PuzzleType,
  type RoundRevealData,
} from "@/lib/duel/types";
import type { SubmitMeta } from "@/puzzles/types";
import { nearMiss } from "@/lib/duel/nearMiss";
import { lookColumnsPresent, PLAYER_COLOURS, resolvePlayerLooks } from "@/lib/duel/playerLook";
import { ghostQuietFrom, setRaceGhostQuietFrom, setRaceGhostSkins, startRaceGhosts } from "@/lib/duel/raceGhosts";
import { liveDark } from "@/lib/live/finalRound";
import { lookingOnDark } from "@/lib/live/lastRound";
import type { GameLook } from "@/lib/arcade/skins/look";
import { LIVE_SCORE_GAMES } from "@/lib/gameFrame/scoreBug";
import { liveScoreMax } from "@/lib/live/packet";
import type { RaceFeedInput } from "@/lib/live/raceFeed";
import { useRaceFeed } from "@/lib/live/useRaceFeed";
import { ghostRulesOf as courseGhostOf, liveGhostGame } from "@/lib/live/ghostRules";
import { courseProgressGame } from "@/lib/live/courseProgress";
import { useGhostLayer } from "@/lib/live/useGhostLayer";
import { rivalRulesOf } from "@/lib/live/rival/rules";
import { useRivalGhost } from "@/lib/live/rival/useRivalGhost";
import { useFollowStream } from "@/lib/live/follow/useFollowStream";
import { watchedAs } from "@/lib/live/look/boards";
import { useLookStream } from "@/lib/live/look/useLookStream";
import { heldChatLine, roundChatHeld, roundFinishedWatching, stillPlayingNames } from "@/lib/live/liveStandings";
import { LiveStandings } from "@/components/live/LiveStandings";
import { ReactionTray } from "@/components/live/ReactionTray";
import { ReactionFloats } from "@/components/live/ReactionFloat";
import { LIVE_FIELD_ENABLED } from "@/config/liveFieldConfig";
import { LIVE_CROWD_ENABLED } from "@/config/liveRoomConfig";
import { isLiveRound, liveAbsence, liveRoundDue } from "@/lib/live/attempt/round";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import type { LiveReplayProps } from "@/lib/live/match/screens";
import type { LiveEnding, LivePerson, LiveRanked } from "@/lib/live/match/people";
import { RankedRoom } from "@/lib/live/match/rankedRoom";
import { liveWordsOf } from "@/lib/live/match/words";
import { useShowTv } from "@/lib/tv/show/useShowTv";
import { usePhoneShow } from "@/lib/live/show/usePhoneShow";
import { useWatchReactions } from "@/lib/live/useWatchReactions";
import { whilePlayingLine } from "@/lib/live/watchReactions";
import { podiumAwards } from "@/lib/duel/podiumAwards";
import { awardRoundsFor } from "@/lib/duel/awardRounds";
import { roomInvite } from "@/lib/duel/roomLink";
import { APP_URL } from "@/config/appUrl";
import { noteSignatureSubmit } from "@/lib/fx/signature";
import { useSignatureHold, useSignatureVerdict } from "@/lib/fx/useSignature";
import { playTimeoutFinish } from "@/lib/fx/finishMoment";
import { APP_NAME } from "@/lib/brand";
import { roomUpdateGate, useUpdateGate } from "@/lib/appUpdate";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { Button, Icon, SkeletonPage } from "@/design/components";
import { Captain } from "@/design/art/Captain";
import { PodiumCelebrations, type CelebrationEntry } from "@/components/duel/PodiumCelebrations";
import { useCosmetics } from "@/lib/cosmetics/cosmeticsStore";
import { matchSeen, readRatedMatch } from "@/lib/rated/ratedApi";
import { cardWhileComing } from "@/lib/rated/momentSeat";
import { useRoomCards, useRoomCardsComing } from "@/lib/identity/useRoomCards";
import { dealClaimFresh } from "@/lib/duel/dealClaim";
import { RoomCardsHost, RoomMiniCard, RoomPlayerName, usePublishRoomCards, useRoomShowPlayer } from "@/components/duel/RoomPlayer";
import { picksLine, readRoomSettings } from "@/lib/duel/roomSettings";
import { winnerRevealMsFor, winnerScene } from "@/lib/duel/winnerScene";
import { NO_COSMETICS } from "@/lib/cosmetics/types";
import { VetoReveal, VetoScreen } from "@/components/duel/formats/VetoScreens";
import { MysteryReveal, UnderdogPick, UnderdogReveal } from "@/components/duel/formats/ExtraScreens";
import { DraftReveal, DraftScreen } from "@/components/duel/formats/DraftScreens";
import { DuelDraft } from "@/components/duel/formats/DuelDraft";
import { GroupDraft } from "@/components/duel/formats/GroupDraft";
import { goStepInMs, stepInMs } from "@/lib/duel/roomHandover";
import { DRAFT_REVEAL_MS, draftFillDue, draftRevealMs, draftStateOf, draftTurn, draftTurnMs } from "@/lib/duel/roomFormats/draft";
import { groupDraftOf, groupLineupMs, groupStepDue } from "@/lib/duel/roomFormats/groupDraft";
import { KnockoutStandings, KnockoutWatcher } from "@/components/duel/formats/KnockoutScreens";
import { isKnockedOut, knockoutDropsFor, knockoutOutMap, knockoutStateOf, knockoutTitleLine, stillInPlayers } from "@/lib/duel/roomFormats/knockout";
import { WHEEL_REVEAL_MS, WHEEL_SPIN_MS, mysteryStateOf, underdogDue, underdogStateOf } from "@/lib/duel/roomFormats/extras";
import { vetoDue, vetoRevealMs, vetoStateOf } from "@/lib/duel/roomFormats/veto";


/** A phase still due this long after it fell due reads the room again (a lost realtime event)… */
const CATCH_UP_AFTER_MS = 3_000;
/** …at most this often. */
const CATCH_UP_MS = 4_000;
/** The same at the end of the 3-2-1, where every moment late is a moment of the round. */
const GO_CATCH_UP_AFTER_MS = 1_000;
const GO_CATCH_UP_MS = 2_000;
/** How long the room's own news of a step this phone asked for is given before the room is read. */
const GO_NEWS_MS = 300;
/** An ask for GO that hasn't been answered is made again this soon. */
const GO_ASK_AGAIN_MS = 800;
/** An ask still unanswered after this long is slow: one more may go beside it. */
const ASK_SLOW_MS = 4_000;
const GO_ASK_SLOW_MS = 1_200;
/**
 * A phone that asked for a step and got its answer, and still shows the old screen this long after, reads the room: the
 * step was taken and its event lost (speed pass, Dec 2026; before, that dead screen lasted CATCH_UP_AFTER_MS).
 */
const STEP_SHOWN_MS = 700;
/** Waits before a reveal that failed to load is asked for again. */
const REVEAL_RETRY_MS = [600, 1_200, 2_400] as const;

export const Route = createFileRoute("/duel/$code")({
  ssr: false,
  head: ({ params }) => ({
    meta: [{ title: LINK_WORDS.room.title }, ...linkHead("room", `/duel/${params.code}`)],
  }),
  component: OfflineDuel,
});

/** Offline practice (31 Oct 2026): with no connection, the offline state and a way to Practice. */
function OfflineDuel() {
  // Where a lost connection's panel (24 Dec 2026) reads the room on screen and the room's own refresh.
  const lost = useRef<LostRoom | null>(null);
  // A live match being watched again: over the screens that follow it, until it is closed or the next round comes.
  const [replay, setReplay] = useState<Omit<LiveReplayProps, "onClose"> | null>(null);
  const closeReplay = useCallback(() => setReplay(null), []);
  return (
    <OnlineOnly body="Rooms need a connection. Practice games are saved on this phone, so they still work.">
      {/* One identity everywhere (13 Nov 2026): every room screen draws its players from the room's cards. */}
      <RoomCardsHost>
        <DuelScreen lost={lost} onReplay={setReplay} />
        {replay && LiveReplay ? (
          <Suspense fallback={null}>
            <LiveReplay {...replay} onClose={closeReplay} />
          </Suspense>
        ) : null}
        <ConnectionLost room={lost} />
      </RoomCardsHost>
    </OnlineOnly>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell skin="room">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        {children}
      </div>
    </PhoneShell>
  );
}

function HomeButton({ label = "Back to home" }: { label?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => void navigate({ to: "/" })}
      className="tap-target w-full max-w-xs rounded-xl bg-primary px-6 font-display jz-text-label font-bold uppercase tracking-wide text-primary-foreground"
    >
      {label}
    </button>
  );
}

/** Lobby controls: Copy and Share both hand over the room link plus the code. */
function useInvite(roomCode: string) {
  const [copied, setCopied] = useState(false);
  const { link, text } = roomInvite(roomCode, APP_URL);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — the code is on screen anyway */
    }
  };

  // Where the share sheet isn't available, Share copies the link instead.
  const share = async () => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: APP_NAME, text, url: link });
    } catch {
      /* dismissed */
    }
  };
  return { copied, copy, share };
}

/**
 * The invite moment (the platform Final, 24 Dec 2026): a room just made, its host alone. The code large on the galaxy,
 * the Captain, and the one gold action, Share invite (nothing can start yet), with Copy link beside it.
 */
function InviteCard({ roomCode }: { roomCode: string }) {
  const { copied, copy, share } = useInvite(roomCode);
  return (
    <section aria-label="Invite friends" className="rs-invite" data-lobby-invite data-skin-off="">
      <Captain pose="win" size={118} className="rs-invite-captain" />
      <p className="rs-invite-kicker">Room code</p>
      <p className="rs-code rs-invite-code animate-pop-in">{roomCode}</p>
      <p className="rs-invite-line" role="status">
        {copied ? "Link copied" : "Share the link or code"}
      </p>
      <div className="rs-invite-actions">
        <Button variant="gold" onClick={() => void share()} data-invite-share>
          Share invite <Icon name="share" size={20} />
        </Button>
        <button type="button" className="rs-invite-copy press" aria-label="Copy link" onClick={() => void copy()} data-invite-copy>
          <Icon name={copied ? "check" : "link"} size={22} />
        </button>
      </div>
    </section>
  );
}

function LobbyActions({ roomCode, compact }: { roomCode: string; compact: boolean }) {
  const { copied, copy, share } = useInvite(roomCode);
  return <LobbyShareButtons copied={copied} onCopy={() => void copy()} onShare={() => void share()} compact={compact} />;
}

/** When the winner reveal is put under the last scores' moment: as the hall goes down, before it shows through at 2950. */
const SEAL_UNDER_MS = 2_300;

function DuelScreen({ lost, onReplay }: { lost: React.RefObject<LostRoom | null>; onReplay: (replay: Omit<LiveReplayProps, "onClose"> | null) => void }) {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const roomCode = code.toUpperCase();
  const state = useDuel(roomCode);
  const { duel, players, results, me, myKey, opponent, roomPlayers, isMulti, isHost, now, seenAt = now, unanswered = false } = state;
  lost.current = duel && me && duel.status !== "finished" ? { inRound: duel.status === "in_progress", refresh: state.refresh } : null;
  // A rated match (wave 3, W3b's room; W3c's screens): null for every ordinary room, which is then exactly as before.
  const ratedMatchId = useRatedRoom(roomCode, duel?.id ?? null);
  // The tournament this room is a duel or match of (null for every ordinary room, which is then exactly as before).
  const tournamentEvent = useTournamentRoom(roomCode);
  // Its W3b format: a 4- or 8-player match draws the format slot's Between screen between games.
  const ratedFormat = useRatedRoomFormat(roomCode, ratedMatchId);
  // Read before the first round's result asks for it (a phone that came back in the middle has nothing remembered).
  useEffect(() => void (ratedMatchId && readRatedMatch(ratedMatchId)), [ratedMatchId]);
  // A new version reloads only between rounds and lands back here (lib/appUpdate).
  useUpdateGate(
    roomUpdateGate({
      loading: state.loading,
      notFound: state.notFound,
      member: !!me,
      status: duel?.status,
      phase: duel?.phase,
    }),
  );
  // Accepted ?dev=1 key enables presentation-only readouts (layout overlay) in rooms too.
  useDemoKey();
  // Arriving through a room link: no first-time intro now or later (lib/onboarding).
  useEffect(() => markOnboardingSeen(), []);
  // This device's own history (Profile, Tournaments, Play's "Rejoin"): device storage only, nothing drawn here.
  useDeviceRoomRecord({ duel, players, results, me, rated: !!ratedMatchId });

  const [rematchBusy, setRematchBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [confirmDisband, setConfirmDisband] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  // What this room has by its host (src/lib/roomFeatures/; all off and nothing asked in a build without them).
  const has = useRoomFeatures(duel?.id);
  const roomTv = useRoomTv(duel?.id, has.tv && !!me && duel?.status !== "finished", tvOpen);
  const tvLostNote = useTvLostNote(roomTv.status.tv);
  const [onPhones, setOnPhones] = useState(false);
  useEffect(() => {
    if (roomTv.status.tv !== "lost") setOnPhones(false);
  }, [roomTv.status.tv]);
  const [confirmLeave, setConfirmLeave] = useState(false);
  // Leave from the game menu while a round is being played: asked first, then on its way.
  const [leaving, setLeaving] = useState<"ask" | "going" | null>(null);
  const askLeaveRound = useCallback(() => setLeaving("ask"), []);
  /**
   * The round's one answer (keyed `${room id}-${round}`), as in practice: the stage's own submit or the
   * time-out's draft, never both; a send that fails on the way is retried while the round takes answers.
   */
  const sender = useRef(createRoomSender((payload) => submitAnswer(payload))).current;
  /** The live round's draft, by its round (stateKey), kept on the device so a reload mid-round keeps it. */
  const drafts = useRef(createDraftKeeper()).current;
  /** A match dealt with the fair-play rule: the server is told the play as it goes (playCommits.ts). */
  const commits = useRef(createPlayCommits(commitPlay, serverNow)).current;
  /** When each ask for this step that is still waiting for its answer was sent. */
  const asksOut = useRef({ step: "", sentAt: new Set<number>() });
  const reading = useRef(false);
  /** Runs a read of the room, unless one is already on its way. */
  const oneAtATime = (read: () => Promise<void>) => {
    if (reading.current) return;
    reading.current = true;
    void read().catch(() => {}).finally(() => (reading.current = false));
  };
  const lastAdvance = useRef(0);
  const shownPhase = useRef("");
  const dueSince = useRef(0);
  const lastCatchUp = useRef(0);
  const [revealed, setRevealed] = useState<{
    round: number;
    tournamentKey: string;
    data: RoundRevealData;
  } | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  // Reset button state when a new tournament opens in this room.
  useEffect(() => {
    setStarting(false);
    setRematchBusy(false);
  }, [duel?.id, duel?.status]);

  // Play again reopened this room (finished → waiting): every player in it hears "rematch".
  const seenStatus = useRef<{ id: string; status: string } | null>(null);
  useEffect(() => {
    if (!duel) return;
    const before = seenStatus.current;
    seenStatus.current = { id: duel.id, status: duel.status };
    if (before?.id === duel.id && before.status === "finished" && duel.status === "waiting") playVoice("voice.rematch");
  }, [duel?.id, duel?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const round = duel?.current_round ?? 0;
  // A round is moved on during its 3-2-1 and starts as it ends (momentTimings.ts PACE_GO_EARLY_MS): until
  // then this phone is still counting, on the clock it was counting on.
  const counted = useRef({ round: 0, from: 0 });
  if (duel?.phase === "intro") counted.current = { round, from: toMs(duel.phase_started_at) ?? 0 };
  // The count this phone has already finished is never begun again for a clock a few ms behind the server's.
  const countOver = counted.current.round === round && serverNow() >= counted.current.from + INTRO_MS;
  const countingTo = countOver ? null : countingToMs(duel, serverNow());
  const phase = countingTo !== null ? "intro" : (duel?.phase ?? "intro");

  useEffect(() => setHelpOpen(false), [phase, round]);

  // The round order is fixed at room start: if Letterfall is in it, fetch its word list
  // now (or load it from the device cache) so no player waits for it at play time.
  const roundOrderKey = Array.isArray(duel?.round_order) ? duel.round_order.join(",") : "";
  useWarmRoomReveal(roundOrderKey);
  useEffect(() => {
    if (roundOrderKey.split(",").includes("wordfall")) void preloadGameData("wordfall");
  }, [roundOrderKey]);
  // Speed fix 1 (Nov 2026, gameLoader.ts): the room downloads only the games it plays, the current round's and
  // the next one's (round 1's from the lobby on), so the next game's code arrives during this round and its
  // title and intro never wait for it.
  // A room's own sounds (speed fix 5, lib/sound.ts): its moments and the voices, decoded once it opens.
  useEffect(() => {
    loadSoundGroup("room");
    loadSoundGroup("voice");
  }, []);
  useEffect(() => {
    const order = roundOrderKey ? (roundOrderKey.split(",") as PuzzleType[]) : [];
    const at = Math.max(0, round - 1);
    preloadGame(order[at]);
    preloadGame(order[at + 1]);
    // Their sounds too (speed fix 5): the next round's decode during this one, so its first sound is never silent.
    loadGameSounds(order[at]);
    loadGameSounds(order[at + 1]);
  }, [roundOrderKey, round]);

  /**
   * The round's puzzle never changes once the round starts, so it is held by
   * room + round rather than taken fresh from every refreshed room row. That
   * keeps the puzzle object identical while a round is live, so a realtime
   * update cannot re-mount or reset the puzzle a player is working on.
   */
  const tournamentKey = duel ? `${duel.id}-${duel.tournament_history?.length ?? 0}` : "";
  const stateKey = duel && round > 0 ? `${tournamentKey}-${round}` : "";
  const incoming = duel && round > 0 ? duel.puzzles_public[round - 1] : undefined;
  const heldPuzzle = useRef<{ key: string; value: PuzzleData | undefined }>({
    key: "",
    value: undefined,
  });
  // A new room's round arrives with its intro (Security C1a), so a round's hold also takes the puzzle once it lands.
  if (heldPuzzle.current.key !== stateKey || (heldPuzzle.current.value === undefined && incoming !== undefined))
    heldPuzzle.current = { key: stateKey, value: incoming };
  const puzzle = heldPuzzle.current.value;
  // The round's game before its puzzle is released (the start and title screens): from the stored round order.
  const roundType = (puzzle?.type ?? (duel && round > 0 ? duel.round_order?.[round - 1] : undefined)) as PuzzleType | undefined;
  // The live puzzle round's stage inputs are kept on the device too (stageState.ts), so a reload continues
  // the same board. Never an arcade run (its sim replays its input log); practice never marks a round.
  persistStageState(puzzle && !isArcadeScreenType(puzzle.type) ? stateKey : "");
  // Crash reports name the game and round on screen (lib/crashReporting.ts; ids only).
  useCrashContext(round > 0 ? puzzle?.type : null, round > 0 ? round : null);
  const currentReveal =
    revealed?.round === round && revealed.tournamentKey === tournamentKey ? revealed.data : null;

  useEffect(() => {
    // Other rounds' stored drafts are dropped; this round's (one kept through a reload) stays.
    drafts.prune(stateKey);
    setRevealed(null);
    // The previous round's inputs are no longer needed once a new round opens.
    if (round > 1) clearStageState(`${tournamentKey}-${round - 1}`);
  }, [tournamentKey, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const phaseStart = countingTo !== null ? countingTo - INTRO_MS : (toMs(duel?.phase_started_at ?? null) ?? toMs(duel?.round_started_at ?? null));

  // Chat and reactions never reserve or cover space during viewport-locked play/reveal.
  const chatActive =
    !!duel &&
    !(
      duel.status === "in_progress" &&
      (duel.phase === "starting" ||
        duel.phase === "round_title" ||
        duel.phase === "puzzle" ||
        duel.phase === "reveal" ||
        duel.phase === "winner_reveal")
    );
  // The game show on a TV in this room (docs/live/tv-show.md): the phones leave it the room's reveals and its pace.
  const showTv = useShowTv();
  usePhoneShow(me && me.status !== "left" ? duel : null, players, me?.player_slot ?? 0);
  const chat = useRoomChat(duel?.id ?? null, myKey, chatActive, players);

  // The final-round signal (lane B, PR 4; components/moments/lastRoundSignal.ts, `finalRoundActive()` / `<html data-final-round>`):
  // on from the final round's title through its answer reveal, off everywhere else. The room moments' rich switch only gates
  // the frame's own gold tag below; the signal itself is always set, for the other lanes' embers, spotlight and music.
  const finalNow =
    duel?.status === "in_progress" &&
    isFinalRound(round, duel.round_count ?? TOTAL_ROUNDS) &&
    (phase === "round_title" || phase === "intro" || phase === "puzzle" || phase === "reveal");
  useEffect(() => {
    setFinalRoundActive(finalNow);
    return () => setFinalRoundActive(false);
  }, [finalNow]);
  // Lane C's embers and spotlight (src/lib/feel/finalRound.ts): on while the final round is live, off when it ends.
  useEffect(() => {
    setFinalRound(finalNow && phase === "puzzle" ? { mode: "room", ...(puzzle ? { game: puzzle.type } : {}) } : null);
    return () => setFinalRound(null);
  }, [finalNow, phase, puzzle?.type]);
  const richMoments = useRichMoments();

  // The clock starts once any puzzle preparation (sequence playback) is done.
  const puzzleStart = phase === "puzzle" ? phaseStart : null;
  const clockStart = puzzleStart === null ? null : puzzleStart + puzzlePrepMs(puzzle);
  // End of the puzzle phase. Most types run for 30s; Reaction Time has its own length. Arcade rounds
  // wait a little longer for a run still being played (roomClose.ts); the room moves on 800 ms later.
  const deadline = puzzleStart === null ? null : puzzleStart + roomTimeoutMs(puzzle);
  const closesAt = puzzleStart === null ? null : puzzleStart + roomPuzzleCloseMs(puzzle);
  // Everyone still missing is away (the rooms audit's F3): the room moves on at the round's own time-out and grace.
  const awayClosesAt = puzzleStart === null ? null : puzzleStart + roomAwayCloseMs(puzzle);
  const showTimer = puzzleShowsTimer(puzzle);
  const timeLimitMs = puzzleTimeLimitMs(puzzle);
  const clockDeadline = clockStart === null ? null : clockStart + timeLimitMs;
  const msRemaining = clockDeadline === null ? timeLimitMs : Math.max(0, clockDeadline - now);
  // Arcade rounds show the run itself, driven by the sim, not the phase slack.
  const runMs = phase === "puzzle" ? puzzleRunMs(puzzle) : null;

  const mySlot = me?.player_slot ?? 0;
  // The other player in a two-player room, even after they left.
  const tableSeats = standingsSeats(players, mySlot);
  const rivalSeat = opponent ?? (tableSeats.length === 2 ? (tableSeats.find((p) => p.player_slot !== mySlot) ?? null) : null);
  const opponentSlot = rivalSeat?.player_slot ?? (mySlot === 1 ? 2 : 1);
  // The friendly best of 3 (stage 8 PR 10, series.ts): stored on the room; one being played names its game.
  const storedSeries = readSeries(duel?.series);
  const seriesPlaying = storedSeries && storedSeries.state === "active" ? storedSeries : null;
  // A rated 1v1 against a rival opens on their record (docs/rated/story.md), in Prepare to Duel's own time.
  const rivalMatch = useRivalMatch(ratedMatchId && !isMulti && (duel?.current_round ?? 1) <= 1 ? ratedMatchId : null);
  // A rated match against a recorded run (rated audit F5): the run is the second player on the screens between games.
  const { rival: recordedRun, waiting: recordedWaiting } = useRecordedRival(ratedMatchId, roomPlayers.length === 1, round, duel?.round_count ?? TOTAL_ROUNDS, duel?.status === "in_progress" ? phase : null);
  const shownResults = recordedRun && duel ? [...results, ...rivalRows(recordedRun, duel.id, opponentSlot)] : results;
  const shownPlayers = recordedRun && duel ? [...roomPlayers, recordedSeat(recordedRun, duel.id, opponentSlot)] : roomPlayers;
  const opponentName = rivalSeat?.display_name ?? recordedRun?.name ?? "Opponent";
  const myResult = resultFor(results, mySlot, round);
  const opponentResult = resultFor(shownResults, opponentSlot, round);

  // Scores stay hidden until a round is fully over.
  const scoredThrough = phase === "result" || phase === "standings" ? round : round - 1;
  const myTotal = totalScoreThrough(results, mySlot, scoredThrough);
  const opponentTotal = totalScoreThrough(shownResults, opponentSlot, scoredThrough);

  // One pip per finished round: who took it.
  const outcomes = Array.from({ length: scoredThrough }, (_, i) => {
    const [mine, theirs] = [resultFor(results, mySlot, i + 1), resultFor(shownResults, opponentSlot, i + 1)];
    return roundOutcome(mine, theirs);
  });
  // A rated 1v1's games won, by the match's own rule (a race's order, the earlier 200): what its header counts.
  const ratedWon = gamesWonInRoom(shownResults, mySlot, opponentSlot, scoredThrough);

  // A knockout room (stage 9 PR 4): players knocked out watch; the room never waits for them.
  const knockout = knockoutStateOf(duel?.format_state);
  const knockoutMap = knockoutOutMap(knockout);
  const meOut = !!me && isKnockedOut(knockout, me.player_slot, round - 1);
  // The round title's line (Joe's answer to question 9): how many go out this round, from the players still in.
  const knockoutNote = knockout
    ? knockoutTitleLine(
        knockoutDropsFor(
          roomPlayers.filter((p) => p.status !== "left" && !isKnockedOut(knockout, p.player_slot, round - 1)).length,
          round,
          duel?.round_count ?? round,
        ),
      )
    : null;
  /** The seats a draft waits for: everyone still here (the server's own count, advancePhaseFn). */
  const activeSlots = roomPlayers.filter((p) => p.status === "active").map((p) => p.player_slot);
  const activeCount = roomPlayers.filter((p) => p.status === "active" && !isKnockedOut(knockout, p.player_slot)).length || 1;
  // Ready and Continue wait only for connected active players (roomFlow).
  const waitingOn = waitedOn(roomPlayers, now);
  const waitCount = waitingOn.length || 1;
  const introReadyCount = waitingOn.filter((p) => p.intro_ready_round >= round).length;
  // Only active players' answers count towards "everyone's in" (a player who answered and left keeps a row).
  const answeredThisRound = results.filter(
    (r) => r.round_number === round && roomPlayers.some((p) => p.player_slot === r.player_slot && p.status === "active" && !isKnockedOut(knockout, p.player_slot)),
  ).length;
  const missingAllAway = (() => {
    const missing = roomPlayers.filter(
      (p) =>
        p.status === "active" &&
        !isKnockedOut(knockout, p.player_slot) &&
        !results.some((r) => r.round_number === round && r.player_slot === p.player_slot),
    );
    return missing.length > 0 && missing.every((p) => !isHere(p, now));
  })();
  const roundDetails = new Map(
    (currentReveal ? currentReveal.players : []).map((detail) => [detail.playerSlot, detail]),
  );
  // Answered, its line still on its way: no line yet, never "No answer".
  if (phase === "result" || phase === "standings")
    for (const r of results) if (r.round_number === round && !roundDetails.has(r.player_slot)) roundDetails.set(r.player_slot, { playerSlot: r.player_slot, summary: "", detail: [] });
  // Tie-break clocks for rooms stamped tieRev; null keeps older rooms' ranking.
  const tieRounds = roomTieRounds(duel?.puzzles_public);
  // The room's scoring (scoringMode.ts): Placings ranks by points by place; a room before the migration is Total,
  // and so is a rated match's room whatever its column says.
  const scoringMode = roomScoringMode(duel, !!ratedMatchId);
  // The room's own phase lengths (momentTimings.ts), the ones the server moves it on by.
  const phasePrepareMs = duel ? prepareMs(duel) : DUEL_START_MS;
  const phaseTitleMs = duel ? titleMs(duel) : ROUND_TITLE_MS;
  const lead = useMemo(
    () => (duel && phase === "standings" ? leadChange(duel, players, results) : null),
    [duel, phase, players, results],
  );
  // Stage 8 PR 3: the winner reveal's length, from the stored results exactly as the server works it out.
  const winnerMs = useMemo(
    () => (duel ? winnerRevealMsFor(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, scoringMode, roomTieRounds(duel.puzzles_public)) : WINNER_REVEAL_MS),
    [duel?.round_count, roomPlayers, results, scoringMode], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Everyone's colour and icon, the same on every phone (every row, left players included).
  const looks = useMemo(() => resolvePlayerLooks(players), [players]);
  // Wave 2 E2: each player's equipped cosmetics (their win celebration and podium entrance on the final screen).
  const roomCosmetics = useCosmetics(players.map((p) => seatKey(p)));
  // One identity everywhere (13 Nov 2026): every seat's card in one batched read, again only when someone joins.
  const roomCards = useRoomCards(duel?.id, players.map((p) => p.id));
  const cardsComing = useRoomCardsComing(duel?.id, roomCards);
  const shownCards = useRivalCards(roomCards, recordedRun, duel?.id);
  usePublishRoomCards(shownCards, recordedRun ? shownPlayers : players);
  const showPlayer = useRoomShowPlayer();
  const celebrationEntries = (rows: readonly Standing[]): CelebrationEntry[] =>
    rows
      .filter((r) => r.position <= 3)
      .map((r) => {
        const key = seatKey(players.find((p) => p.player_slot === r.slot));
        return { slot: r.slot, place: r.position, name: r.name, cosmetics: (key && roomCosmetics.get(key)) || NO_COSMETICS };
      });
  // A live match has a line of its own, and says itself when that is down (live/games/): no second panel over it.
  if (phase === "puzzle" && isLiveRound(puzzle)) lost.current = null;
  const replayOver = phase === "round_title" || phase === "intro" || phase === "puzzle";
  useEffect(() => {
    if (replayOver) onReplay(null);
  }, [replayOver, onReplay]);
  // A round played live: who is in it, and this player's stored match.
  // Whoever is in the room as the round starts stays in it: a player who leaves is still named.
  const liveSeats = useRef<{ key: string; slots: number[] }>({ key: "", slots: [] });
  if (liveSeats.current.key !== stateKey) liveSeats.current = { key: stateKey, slots: roomPlayers.map((p) => p.player_slot) };
  const livePeople = useMemo<LivePerson[]>(
    () => (isLiveRound(puzzle) ? players.filter((p) => liveSeats.current.slots.includes(p.player_slot)).map((p) => ({ slot: p.player_slot, name: p.display_name ?? "Player", player: showPlayer(p.player_slot, p.display_name ?? "Player", looks.get(p.player_slot)), colour: looks.get(p.player_slot)?.colour ?? 0 })) : []),
    [puzzle, players, showPlayer, looks],
  );
  const liveMine = useMemo(() => (isLiveRound(puzzle) && myResult?.answer ? { extra: myResult.extra, answer: myResult.answer } : null), [puzzle, myResult?.answer, myResult?.extra]); // eslint-disable-line react-hooks/exhaustive-deps
  // In a ranked 1v1 the live game's result also says how the match stands with it (docs/rated/live-ranked.md).
  const liveRanked = useMemo<LiveRanked | undefined>(() => {
    if (!ratedMatchId || isMulti || !isLiveRound(puzzle)) return undefined;
    const [{ a, b }, of] = [gamesWonInRoom(results, mySlot, opponentSlot, round), duel?.round_count ?? TOTAL_ROUNDS];
    return { games: [a, b], over: round >= of || Math.max(a, b) > of / 2, ...liveAbsence(liveMine?.extra) };
  }, [ratedMatchId, isMulti, puzzle, results, mySlot, opponentSlot, round, duel?.round_count, liveMine]);
  // It was lost for never getting to it, and here this player is: the match goes on (rated.server.ts stayAfterNoShow).
  useLiveStay(duel?.status === "in_progress" && liveRanked?.missed === "me" ? (duel?.id ?? null) : null);
  // Who else has finished this round (never how they did); the live round only, never practice or replays.
  // Beta: a device's first room played after finishing a friend's challenge (challengeRecord.ts).
  const playing = duel?.status === "in_progress" && !!me;
  useEffect(() => {
    if (!playing) return;
    markWelcomeDone();
    void import("@/lib/duel/challengeRecord").then(({ takeChallengeFollowup }) => {
      const code = takeChallengeFollowup("room");
      if (code) void import("@/lib/duel/challengeApi").then(({ sendChallengeFollowup }) => sendChallengeFollowup("room", code));
    });
  }, [playing]);
  // Racing's ghost cars (display only, raceGhosts.ts): the room's broadcast channel, joined only while a Racing round
  // is on screen (intro to reveal); nothing from it reaches the sim, the log or the score.
  // The final round is dark (stage 3 PR 2, src/lib/live/finalRound.ts): no ghosts there, in any room.
  // Whether nobody may look on in this round: the final one, unless a party room shows it (lastRound.ts).
  const roundDark = !duel || lookingOnDark(duel, round, duel.round_count ?? TOTAL_ROUNDS, !!ratedMatchId);
  // A ranked race (2 Jan 2027, src/lib/live/rival/): its one ghost is the opponent's, with its own source in place of both below.
  const rivalRace = duel?.status === "in_progress" && !!me && me.status !== "left" && !!ratedMatchId && !isMulti && !!puzzle && !isLiveRound(puzzle) && !!rivalRulesOf(puzzle.type) && !roundDark;
  const ghostRound = !rivalRace && duel?.status === "in_progress" && me && puzzle?.type === "racing" && !crowdFieldOf(puzzle) && (phase === "intro" || phase === "puzzle") && !liveDark(round, duel.round_count ?? TOTAL_ROUNDS) ? round : null;
  const ghostLook = me ? looks.get(mySlot) : undefined;
  useEffect(() => {
    if (ghostRound === null || !duel || !me) return;
    const colour = PLAYER_COLOURS[ghostLook?.colour ?? 0]?.hex ?? "#C9CCD6";
    return startRaceGhosts(duel.id, ghostRound, { key: String(mySlot), name: me.display_name, colour });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghostRound, duel?.id, mySlot]);
  // A rated room's ghosts go quiet for the game's final 20 %, while the opponent's score is hidden (13 Nov 2026).
  const ghostQuietAt = ghostRound !== null && ratedMatchId && phase === "puzzle" && phaseStart !== null && puzzle ? ghostQuietFrom(phaseStart, puzzleTimeLimitMs(puzzle)) : null;
  useEffect(() => setRaceGhostQuietFrom(ghostQuietAt), [ghostQuietAt]);
  // Each ghost wears its own player's car paint (wave 2 skins, display only): read once a round from the server, which
  // reads each owner's loadout (src/lib/identity/roomLooks.functions.ts); a failure leaves the default paint.
  useEffect(() => {
    if (ghostRound === null || !duel) return;
    let live = true;
    void import("@/lib/identity/roomLooks.functions").then(({ fetchRoomGameLooks }) =>
      fetchRoomGameLooks(duel.id, "racing").then((looks) => {
        if (live) setRaceGhostSkins(Object.fromEntries(Object.entries(looks).map(([slot, look]) => [slot, look.skin])));
      }),
    ).catch(() => undefined); // quietly: a failed read (or chunk) leaves the default paint, never an unhandled rejection (1 Dec 2026)
    return () => {
      live = false;
    };
  }, [ghostRound, duel?.id]);
  // The race strip's racers (stage 3 PR 2, src/lib/live/raceFeed.ts): every arcade game in a room whose stage publishes its live
  // score (Lane A's LIVE_SCORE_GAMES), while it plays; your own live score and the others' from the room's live channel, at the
  // room's budget. In the final round your own dot alone. A game that publishes nothing draws no strip rather than stuck dots.
  // A racer's dot in its player's colour (the wheel's first swatch if a look is missing; never a literal colour here).
  const racerColour = (index: number | undefined) => (PLAYER_COLOURS[index ?? 0] ?? PLAYER_COLOURS[0]!).hex;
  const raceInput: RaceFeedInput | null =
    duel?.status === "in_progress" && me && me.status !== "left" && phase === "puzzle" && puzzle && isArcadeScreenType(puzzle.type) && LIVE_SCORE_GAMES.has(puzzle.type) && phaseStart !== null && !crowdFieldOf(puzzle)
      ? {
          roomId: duel.id,
          round,
          roundCount: duel.round_count ?? TOTAL_ROUNDS,
          me: { key: String(mySlot), colour: racerColour(looks.get(mySlot)?.colour) },
          seats: roomPlayers.map((p) => ({ key: String(p.player_slot), colour: racerColour(looks.get(p.player_slot)?.colour), name: p.display_name, ...(characterIn(puzzle.type, characterOf(p.character_id)) ? { character: p.character_id } : {}) })),
          scoreMax: liveScoreMax(puzzle.type),
          roundStartMs: phaseStart,
          roundEndMs: phaseStart + puzzleTimeLimitMs(puzzle) + puzzlePauseMs(puzzle),
          quietFromMs: ratedMatchId ? ghostQuietFrom(phaseStart, puzzleTimeLimitMs(puzzle)) : null,
          // Stage 3 PR 4: a course game's round sends this run's position and draws the others as ghosts (Apex keeps its own
          // channel, raceGhosts.ts, for now).
          ghosts: liveGhostGame(puzzle.type) ? { snap: courseGhostOf(puzzle.type)!.snap } : null,
          // A race without ghosts (22 Dec 2026): its racers go on progress along the course.
          progress: courseProgressGame(puzzle.type),
          rival: rivalRace,
          dark: roundDark,
        }
      : null;
  useRaceFeed(raceInput);
  // Who each seat plays as (docs/cast/README.md; display only), the seat's stored character on every phone, this one included.
  useSeatCharacters(duel?.status === "in_progress" && me && puzzle ? puzzle.type : null, me?.character_id ?? null, roomPlayers.map((p) => p.character_id ?? null));
  // The ghosts' layer (stage 3 PR 4, useGhostLayer.ts): drawn only in a room's course round; a rated match against a recorded
  // run adds the run's ghost, never in the dark final round.
  useGhostLayer({
    // A live race draws everybody itself (live/games/race/).
    active: !rivalRace && duel?.status === "in_progress" && !!me && me.status !== "left" && phase === "puzzle" && !!puzzle && !crowdFieldOf(puzzle),
    type: puzzle?.type ?? null,
    round,
    phaseStartMs: phaseStart,
    ratedMatchId: ratedMatchId ?? null,
    dark: roundDark,
  });
  const rivalFrom = phase === "puzzle" ? phaseStart : null;
  useRivalGhost(
    rivalRace && ratedMatchId && puzzle && (phase === "round_title" || phase === "intro" || phase === "puzzle")
      ? { matchId: ratedMatchId, round, type: puzzle.type, phaseStartMs: rivalFrom, quietFromMs: rivalFrom === null ? null : ghostQuietFrom(rivalFrom, puzzleTimeLimitMs(puzzle)), recorded: roomPlayers.length === 1, colour: racerColour((looks.get(opponentSlot) ?? resolvePlayerLooks(shownPlayers).get(opponentSlot))?.colour), character: rivalSeat && characterIn(puzzle.type, characterOf(rivalSeat.character_id)) ? rivalSeat.character_id : null }
      : null,
  );
  // Follow (stage 3 PR 8, src/lib/live/follow/): a round with the race feed, outside the final round, can be followed. While
  // this phone plays such a round its input log streams to whoever follows it (only while someone does); a finished player
  // taps a player still playing in the live standings to watch their screen.
  // A party room that shows its last round lets that be followed too (lastRound.ts).
  const followable = raceInput !== null && !liveDark(round, raceInput.roundCount) || (raceInput !== null && !roundDark);
  // Watching (2 Jan 2027, src/lib/live/look/): in a room let in, the signed screen in its place, for puzzles too and near real time.
  // A rated or tournament match keeps Follow as it is.
  const watching = has.watch && !ratedMatchId && !tournamentEvent;
  const watchRound =
    watching && !roundDark && duel?.status === "in_progress" && phase === "puzzle" && puzzle && phaseStart !== null && watchedAs(puzzle)
      ? { startMs: phaseStart, endMs: phaseStart + puzzleTimeLimitMs(puzzle) + puzzlePauseMs(puzzle), arcade: watchedAs(puzzle) === "arcade" }
      : null;
  useLookStream(watchRound && duel && me && me.status !== "left" && !myResult ? { roomId: duel.id, round, seat: mySlot, arcade: watchRound.arcade, stateKey } : null);
  useFollowStream(
    followable && raceInput && !myResult && !watching
      ? { roomId: raceInput.roomId, round, roundCount: raceInput.roundCount, seat: mySlot, quietFromMs: raceInput.quietFromMs, dark: roundDark }
      : null,
  );
  const [following, setFollowingSeat] = useState<{ round: number; seat: number } | null>(null);
  const follow = (seat: number) => setFollowingSeat({ round, seat });
  const followSeat = (watching ? watchRound !== null : followable) && following?.round === round ? following.seat : null;
  const [followLooks, setFollowLooks] = useState<{ key: string; looks: Record<string, GameLook> } | null>(null);
  const followLooksKey = followSeat !== null && duel && puzzle ? `${duel.id}:${round}` : null;
  // The followed players' equipped looks (their skins), read once a round on the first follow; a failure draws the default.
  useEffect(() => {
    if (!followLooksKey || followLooks?.key === followLooksKey || !duel || !puzzle) return;
    let live = true;
    void import("@/lib/identity/roomLooks.functions")
      .then(({ fetchRoomGameLooks }) => fetchRoomGameLooks(duel.id, puzzle.type))
      .then((looks) => {
        if (live) setFollowLooks({ key: followLooksKey, looks: looks && typeof looks === "object" ? looks : {} });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followLooksKey]);
  // The event ticker (docs/live/ticker.md): on phones, a strip of its own under the header, kept for the whole round.
  // Where it shows it says who has finished, so the ping's strip steps aside and its sound stays; in a ranked match's last
  // fifth neither tells of the other player.
  const layoutMode = useLayoutMode();
  const boardUp = duel?.status === "in_progress" && !!puzzle && (phase === "puzzle" || phase === "reveal");
  const tickerOn = useTickerOn(!!duel && !!me, stateKey, boardUp, () => !!puzzle && hasTickerRoom(puzzle.type, window.innerWidth, window.innerHeight)) && layoutMode !== "desktop";
  const quietFromMs = ratedMatchId && phaseStart !== null && puzzle ? ghostQuietFrom(phaseStart, puzzleTimeLimitMs(puzzle)) : null;
  const tickerQuiet = (tickerOn || (!!ratedMatchId && !isMulti && layoutMode !== "desktop")) && quietFromMs !== null && serverNow() >= quietFromMs;
  const finishedPings = useFinishedPings(players, round, mySlot, duel?.status === "in_progress" && phase === "puzzle" && !tickerQuiet, stateKey);
  const table = standings(recordedRun ? shownPlayers : tableSeats, shownResults, scoredThrough, roundDetails, tieRounds, scoringMode, knockoutMap).map((row) => {
    if (recordedRun && row.slot === opponentSlot) return { ...row, summary: "Recorded run" };
    const line = phase === "result" && puzzle ? nearMiss(puzzle.type, resultFor(results, row.slot, round)?.extra) : null;
    return line ? { ...row, summary: `${row.summary}, ${line}` } : row;
  });
  const myStanding = table.find((r) => r.slot === mySlot);
  const opponentStanding = table.find((r) => r.slot === opponentSlot);
  const roundTitle = puzzle ? [`Round ${round}`, puzzleName(puzzle.type)] : [`Round ${round}`];
  /** Only a single fewest-moves count makes a short "Best: 17 moves" line; longer answers stay off the title. */
  const bestLine = /^\d+ (moves|presses|pushes|pours|tilts)$/.test(
    currentReveal?.correctAnswer ?? "",
  )
    ? `Best: ${currentReveal!.correctAnswer}`
    : null;
  /**
   * Who drives the timed hand-overs: the host, or, once the host has been away AWAY_MS (10 s), the player in the
   * lowest seat still here (the rooms audit's F1, roomLeadKey). Everyone else steps in 1.2 to 2.1 s after a step is due (stepInMs).
   */
  const leads = !!myKey && roomLeadKey(duel, players, now) === myKey;
  // The dropout's one sound (audit finding 14): once anyone is here again, or the game ends, the next dropout is a new one.
  const away: AwayNotice =
    duel?.status === "in_progress" ? awayNotice(players, myKey, { seenAt, unanswered, awayMs: ratedMatchId ? RATED_AWAY_MS : DISCONNECT_MS }) : { who: "nobody" };
  const allHere = away.who === "nobody";
  useEffect(() => {
    if (allHere) everyoneBack();
  }, [allHere]);
  // The round's own clock (an arcade run's length): the time column shows it in full at the buzzer.
  const roundClock = roundClockMs(puzzle);
  const roundTimes = new Map(
    shownPlayers.map((player) => [
      player.player_slot,
      elapsedMs(resultFor(shownResults, player.player_slot, round), timeLimitMs, roundClock, puzzle?.type),
    ]),
  );

  // The shared signature beat, once this player's stored verdict lands.
  const signatureVerdict = useMemo(
    () =>
      puzzle && myResult
        ? {
            type: puzzle.type,
            arcade: puzzleDef(puzzle.type).category === "arcade",
            correct: myResult.is_correct,
            score: myResult.score,
            msRemaining: myResult.ms_remaining,
            timeLimitMs,
          }
        : null,
    [puzzle, myResult, timeLimitMs],
  );
  useSignatureVerdict(duel && myResult ? `${duel.id}-${round}` : null, signatureVerdict);
  // Whenever the beat fires (a solve, a 120+ run) the locked board stays at full
  // brightness (no Locked card yet) until the beat has finished, at most 2 s from
  // the solve or run's end; then it dims as before.
  // The hold is on the phone's own clock (the beat's), re-checked on every tick.
  const holdUntil = useSignatureHold(duel && myResult ? `${duel.id}-${round}` : null, signatureVerdict);
  // A game with its own finish (components/roundEnd/): that, its performance box, then the reveal, inside the time the
  // phases already have. Every other game gets nothing here.
  const roundEndResult = useMemo<RoundEndResult | null>(
    () =>
      myResult
        ? { correct: !!myResult.is_correct, score: myResult.score, msRemaining: myResult.ms_remaining, answer: myResult.answer ?? "", extra: (myResult.extra as Record<string, unknown> | null) ?? null, correctCount: myResult.correct_count, errors: myResult.errors, reactionAvgMs: myResult.reaction_avg_ms }
        : null,
    [myResult],
  );
  // The pace between rounds (momentTimings.ts): when "Round over" plays, for everyone; the last finisher's finish and box
  // are done by then, and whoever has long finished stays on the live standings. Null without the pace.
  const overAt = duel && phase === "reveal" && phaseStart !== null && pacedRoom(duel) ? phaseStart + settleMs(duel, puzzle) : null;
  const settling = overAt !== null && serverNow() < overAt;
  const paceMs = duel ? paceShiftMs(duel, phase, puzzle) : 0;
  const roundEnd = useRoundEndSequence({
    key: duel?.status === "in_progress" && !meOut && (phase === "puzzle" || phase === "reveal") ? stateKey : null,
    puzzle,
    answered: currentReveal?.puzzle,
    playing: phase === "puzzle" && !myResult,
    result: roundEndResult,
    msLeft: runMs !== null ? arcadeTimeLeft(runMs) : msRemaining,
    // "Round over" comes out of the box's time, never out of the reveal's own.
    // With the pace the box goes by "Round over", which every phone plays at the same moment.
    revealLeftMs: overAt !== null ? overAt + ROOM_REVEAL_MIN_MS - now : phase === "reveal" && phaseStart !== null && duel ? phaseStart + revealPhaseMs(duel, currentReveal?.puzzle ?? puzzle) - handMs(duel) - now : null,
  });
  // The signed moments (components/moments/stage, 24 Dec 2026), in a room stamped with them (momentTimings.ts). Each is
  // drawn from its phase's start on the server's clock; an unstamped room draws the screens it always had.
  const moments = momentsOf(duel?.selected_categories);
  const again = duel?.status === "waiting" ? samePeopleAgain(duel.tournament_history, players) : moments === "again";
  const finalRound = round >= (duel?.round_count ?? TOTAL_ROUNDS);
  // A ranked duel opens on its two cards before the room's own have come: they are the ones the search found (2 Jan 2027, both
  // players walked on as guests, "Save your progress to make a card").
  const foundMatch = cardsComing && ratedMatchId && !isMulti ? matchSeen(ratedMatchId) : null;
  const seatCard: typeof showPlayer = (slot, name, look) => (foundMatch ? cardWhileComing(foundMatch, slot, slot === me?.player_slot) : showPlayer(slot, name, look));
  const seats = momentSeats(players.filter((p) => p.status !== "left" || phase !== "starting").map((p) => ({ slot: p.player_slot, name: p.display_name, left: p.status === "left" })), looks, seatCard);
  const hand = useHand({
    key: stateKey,
    inReveal: phase === "reveal",
    playing: phase === "puzzle" && !!puzzle && !meOut,
    holding: roundEnd.holding,
    sharedStart: !!duel && readingRoom(duel),
    phaseStart: overAt ?? phaseStart,
    phaseEnds: phaseStart !== null && duel ? phaseStart + revealPhaseMs(duel, currentReveal?.puzzle ?? puzzle) + paceMs : 0,
    ms: duel && !meOut ? handMs(duel) : 0,
  });
  const [leadSkipped, setLeadSkipped] = useState<string | null>(null);
  // The room's start, from the host's claim (every phone has its stamp) until Prepare to Duel; the lobby stays under it.
  const claim = useRef<{ key: string; at: number } | null>(null);
  if (duel?.status === "waiting") claim.current = dealClaimFresh(duel.start_claimed_at, now) ? { key: tournamentKey, at: Date.parse(duel.start_claimed_at!) } : null;
  const startUp = duel?.status === "in_progress" && phase === "starting" && !!moments && !ratedMatchId && phaseStart !== null && serverNow() < phaseStart;
  const claimedAt = claim.current?.key === tournamentKey ? claim.current.at : startUp ? phaseStart! - startMomentMs(again) : null;
  // The last scores, hidden: the winner reveal stands under it from the hall's lights going down.
  const sealUp = !!moments && duel?.status === "in_progress" && phase === "result" && finalRound && phaseStart !== null && roomPlayers.length > 1;
  const leadEnds = lead && phaseStart !== null ? phaseStart + lead.ms : null;
  // Send once, after a readable frame, never on receiving the phase row.
  // A hidden or stalled tab cannot postpone anyone beyond the shared cap.
  const readingId = duel && me && !meOut && me.status === "active" && readingRoom(duel) ? duel.id : null;
  const readingStamp = duel?.phase_started_at;
  const pageAt = phase === "reveal" && overAt !== null && duel
    ? overAt + handMs(duel)
    : phase === "standings" ? leadEnds ?? phaseStart : null;
  useEffect(() => {
    if (!readingId || !readingStamp || pageAt === null || (phase !== "reveal" && phase !== "standings")) return;
    let frame = 0;
    let timer = 0;
    const ready = () => {
      if (serverNow() >= pageAt + PAGE_WAIT_MS) return;
      const body = document.querySelector<HTMLElement>(
        phase === "reveal" ? "[data-answer-reveal]:not([data-reveal-held]) :is(.answer-reveal-content, [data-reveal-picture])" : ".rsx",
      );
      if (!document.hidden && body?.getClientRects().length &&
          (phase === "standings" || body.querySelector("[data-reveal-card] > *") || body.matches("[data-reveal-picture]:not(:empty)")) &&
          !body.querySelector('[data-reveal-waiting], [data-run-scene="pending"]') &&
          !document.querySelector("[data-moment], [data-round-end-box], [data-race-lanes]") && Number(getComputedStyle(body).opacity) >= 0.99) {
        frame = requestAnimationFrame(() => {
          if (!document.hidden && body.isConnected)
            void pageDrawn(readingId, round, phase, readingStamp).catch(() => undefined);
        });
      } else timer = window.setTimeout(ready, 80);
    };
    timer = window.setTimeout(ready, Math.max(0, pageAt - serverNow()));
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [readingId, readingStamp, pageAt, phase, round]);
  useWakeAt([
    moments && phaseStart !== null && phase === "starting" ? phaseStart - 250 : 0,
    moments && phaseStart !== null && phase === "starting" ? phaseStart : 0,
    moments && phaseStart !== null && phase === "starting" ? phaseStart + phasePrepareMs : 0,
    moments && phaseStart !== null && phase === "starting" ? phaseStart + phasePrepareMs + phaseTitleMs : 0,
    moments && phaseStart !== null && phase === "round_title" ? phaseStart + phaseTitleMs : 0,
    moments && phaseStart !== null && phase === "round_title" && finalRound ? phaseStart + FINAL_MUSIC_MS : 0,
    sealUp ? phaseStart + SEAL_UNDER_MS : 0,
    leadEnds,
    countingTo,
    overAt,
  ]);
  const beforeFinal = !!moments && duel?.status === "in_progress" && round === (duel.round_count ?? TOTAL_ROUNDS) - 1;
  useCardPictures(seats, duel?.status === "waiting" || (!!moments && phase === "starting"), again);
  useCaptainReady(
    beforeFinal ? (phase === "puzzle" ? "fetch" : phase === "reveal" || phase === "intro" || phase === "round_title" || phase === "starting" ? null : "unpack") : moments && duel?.status === "in_progress" && finalRound && phase === "starting" ? "unpack" : null,
    useReducedMotion(),
  );
  // The play screen as it stood, while its finish or box runs on into the reveal phase.
  const lastPlay = useRef<{ key: string; startedAt: number; runMs: number | null } | null>(null);
  if (puzzleStart !== null) lastPlay.current = { key: stateKey, startedAt: puzzleStart, runMs };
  const play = lastPlay.current?.key === stateKey ? lastPlay.current : null;
  const boardHeld = holdUntil !== null && Date.now() < holdUntil;

  // The round whose board the clock has sent: closed from that moment, as in Practice and the Daily. It stayed open until
  // the score was back, so a move made meanwhile showed on the board and in its finish but was never sent (the whole-app
  // audit's finding 6, 26 Dec 2026). An arcade run ends by its own clock.
  const [buzzed, setBuzzed] = useState("");
  /** The live round (stateKey) this phone's line has nothing more to say about. */
  const [liveOver, setLiveOver] = useState<{ key: string; how: LiveEnding; record?: string | undefined } | null>(null);
  /** Where a live round's own header goes. */
  const [liveHead, setLiveHead] = useState<HTMLElement | null>(null);

  // Timer ran out without a submission: send the round's draft (the partial answer practice grades
  // too). Also when the room has already moved to the reveal before this phone sent anything (the
  // server still takes late answers then), so a slow phone never ends a round with no answer at all.
  // A send that failed on the way (the stage's or this one) goes again here, after its backoff.
  useEffect(() => {
    // A round played live has no answer of its own: the match's end is its result.
    if (!duel || !me || !puzzle || duel.status !== "in_progress" || myResult || meOut || isLiveRound(puzzle)) return;
    const key = `${duel.id}-${round}`;
    sender.tick(key, now, phase === "puzzle" || phase === "reveal");
    if (phase === "puzzle") {
      if (deadline === null || now < deadline) return;
    } else if (phase !== "reveal") return;
    if (sender.claimed(key)) return;
    // Stage 12's shared finish: "At the buzzer" over the board (never once the room has moved on to the reveal).
    if (phase === "puzzle") playTimeoutFinish(puzzle.type, drafts.current(stateKey), key, { sequence: false });
    noteSignatureSubmit(puzzle.type);
    noteRoundEnded(puzzle.type, { answer: drafts.current(stateKey), by: "clock" });
    setBuzzed(stateKey);
    sender.send(key, { duelId: duel.id, roundNumber: round, answer: drafts.current(stateKey), msRemaining: 0 }, now);
  }, [duel?.id, duel?.status, phase, round, now, deadline, myResult, me?.id, puzzle]); // eslint-disable-line react-hooks/exhaustive-deps

  shownPhase.current = `${tournamentKey}:${round}:${duel?.phase ?? "intro"}`;
  /**
   * Every timed screen change goes through the server, which is the single
   * place phase, round and status move — and is idempotent, so both phones
   * asking at once can never skip a screen. Slot 1 leads; slot 2 only steps in
   * if the lead phone has stalled.
   */
  useEffect(() => {
    if (!duel || !me || duel.status !== "in_progress" || round < 1) return;
    // Counting to a round the server has already moved on to: nothing to ask for.
    if (phaseStart === null || countingTo !== null) return;
    const elapsed = now - phaseStart - paceMs;
    const goEarly = pacedRoom(duel) && !isLiveRound(puzzle) ? PACE_GO_EARLY_MS : 0;

    let due = false;
    if (phase === "veto") {
      const veto = vetoStateOf(duel.format_state);
      due = !!veto && vetoDue(veto, elapsed, activeCount);
    } else if (phase === "veto_reveal") {
      const veto = vetoStateOf(duel.format_state);
      due = elapsed >= (veto ? vetoRevealMs(veto) : 0);
    } else if (phase === "draft") {
      // A missed turn's fill (or a close the fourth step left undone).
      const draft = draftStateOf(duel.format_state);
      const group = groupDraftOf(duel.format_state);
      due = group
        ? groupStepDue(group, elapsed, activeSlots)
        : !!draft && (draftFillDue(elapsed, draftTurnMs(draft)) || draftTurn(draft) === null);
    } else if (phase === "draft_reveal") {
      const draft = draftStateOf(duel.format_state);
      const group = groupDraftOf(duel.format_state);
      due = elapsed >= (group ? groupLineupMs(group.lineup?.length ?? 0) : draft ? draftRevealMs(draft) : DRAFT_REVEAL_MS);
    }
    else if (phase === "underdog") due = underdogDue(elapsed);
    else if (phase === "underdog_reveal" || phase === "mystery_reveal") due = elapsed >= WHEEL_REVEAL_MS;
    else if (phase === "starting") due = elapsed >= prepareMs(duel);
    else if (phase === "round_title") due = elapsed >= titleMs(duel);
    else if (phase === "intro")
      due = elapsed >= INTRO_MS - goEarly || (elapsed < INTRO_WAIT_MS && allIntroReady(stillInPlayers(roomPlayers, duel.format_state), round, now));
    else if (phase === "puzzle" && isLiveRound(puzzle))
      due = liveRoundDue(puzzle!, elapsed, { over: liveOver?.key === stateKey, everyoneIn: answeredThisRound >= activeCount });
    else if (phase === "puzzle")
      due =
        answeredThisRound >= activeCount ||
        (closesAt !== null && now > closesAt) ||
        (missingAllAway && awayClosesAt !== null && now > awayClosesAt);
    else if (phase === "reveal") due = elapsed >= revealPhaseMs(duel, puzzle);
    else if (phase === "result")
      due =
        round >= (duel.round_count ?? TOTAL_ROUNDS)
          ? elapsed >= FINAL_SCORES_IN_MS
          : elapsed >= NEXT_ROUND_AUTO_MS || allContinued(roomPlayers, round, phase, now);
    else if (phase === "standings")
      due = elapsed >= standingsPhaseMs(lead) || allContinued(roomPlayers, round, phase, now);
    else if (phase === "winner_reveal") due = elapsed >= winnerMs;

    if (!due) {
      dueSince.current = 0;
      return;
    }
    if (dueSince.current === 0) dueSince.current = now;
    // Still due well after someone asked (8 Nov 2026, the performance audit's item 6): the step may have
    // happened with its realtime event lost on a dead socket, which the channel notices only after ~25 s.
    // Read the room again, at most every CATCH_UP_MS.
    if (now - dueSince.current > CATCH_UP_AFTER_MS && Date.now() - lastCatchUp.current > CATCH_UP_MS) {
      lastCatchUp.current = Date.now();
      oneAtATime(() => state.refresh());
    }
    // The end of the 3-2-1 is read sooner (24 Dec 2026): the round's clock is already running on the server, and GO waits
    // for the round to arrive here.
    const atGo = phase === "intro";
    if (atGo && now - dueSince.current > GO_CATCH_UP_AFTER_MS && Date.now() - lastCatchUp.current > GO_CATCH_UP_MS) {
      lastCatchUp.current = Date.now();
      oneAtATime(() => state.refresh());
    }
    // Every phone asks for GO, a moment apart (30 Dec 2026): they used to give the lead phone 1.2 s or more first, so one
    // that was asleep, slow or cut off held everyone's "1". The server takes the step once, whoever asks.
    if (atGo && !leads && now - dueSince.current < goStepInMs(me.player_slot)) return;
    if (
      !atGo &&
      phase !== "starting" &&
      phase !== "round_title" &&
      phase !== "winner_reveal" &&
      !leads &&
      now - dueSince.current < stepInMs(me.player_slot)
    )
      return;
    if (Date.now() - lastAdvance.current < (atGo ? GO_ASK_AGAIN_MS : 1_500)) return;
    // One ask at a time, or two once the first is slow (30 Dec 2026): each phone sent another every 1.5 s whatever had become
    // of the last, so a server that was only slow had more and more to answer, and "Reconnecting" stayed up.
    const asked = `${tournamentKey}:${round}:${phase}`;
    if (asksOut.current.step !== asked) asksOut.current = { step: asked, sentAt: new Set() };
    const waiting = asksOut.current.sentAt;
    if (waiting.size > 1 || [...waiting].some((at) => Date.now() - at < (atGo ? GO_ASK_SLOW_MS : ASK_SLOW_MS))) return;
    const sent = Date.now();
    waiting.add(sent);
    lastAdvance.current = sent;
    void advancePhase(duel.id).then(
      () => {
        waiting.delete(sent);
        // The server has moved on. If the news of it isn't here a moment later, read the room once; soonest at GO.
        window.setTimeout(
          () => {
            if (shownPhase.current !== asked || (!atGo && Date.now() - lastCatchUp.current < 1_500)) return;
            if (!atGo) lastCatchUp.current = Date.now();
            oneAtATime(() => state.refresh());
          },
          atGo ? GO_NEWS_MS : STEP_SHOWN_MS,
        );
      },
      () => waiting.delete(sent),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    duel,
    leads,
    phase,
    phaseStart,
    now,
    round,
    roomPlayers,
    answeredThisRound,
    activeCount,
    closesAt,
    awayClosesAt,
    missingAllAway,
    liveOver,
  ]);

  // My score can arrive while the reveal request is still in flight. Keep
  // that request. Retry on receipt of a score only if the reply actually
  // withheld the answer pending submission.
  const answerNowAvailable = !!revealed?.data.awaitingAnswer && !!myResult;
  // The correct answer only exists on the client once the round has ended.
  useEffect(() => {
    if (!duel || round < 1 || (phase !== "reveal" && phase !== "result" && phase !== "standings"))
      return;
    // A reveal-phase fetch holds only my own answer (late answers are still
    // accepted then), or nothing at all before my answer is in; fetch again
    // once my answer is stored or the round has closed for everyone.
    if (
      revealed?.round === round &&
      revealed.tournamentKey === tournamentKey &&
      (!revealed.data.partial ||
        (phase === "reveal" && !(revealed.data.awaitingAnswer && myResult)))
    )
      return;
    let cancelled = false;
    let timer = 0;
    // One dropped request used to leave the reveal waiting for its whole phase: asked again, a few times.
    const ask = (tries: number) => {
      const again = () => {
        const wait = REVEAL_RETRY_MS[tries];
        if (!cancelled && wait !== undefined) timer = window.setTimeout(() => ask(tries + 1), wait);
      };
      void fetchRevealPuzzle(duel.id, round).then((found) => {
        if (cancelled) return;
        if (found) setRevealed({ round, tournamentKey, data: found });
        else again();
      }, again);
    };
    ask(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tournamentKey, phase, round, revealed?.round, revealed?.tournamentKey, revealed?.data.partial, revealed?.data.awaitingAnswer, answerNowAvailable]); // eslint-disable-line react-hooks/exhaustive-deps

  // Beds are requested only outside rounds; manifest music is silent until supplied.
  // The prepare, title, reveal and winner screens stay silent until their slot has a file.
  // The lobby plays its own bed again (lobby_loop, 1 Nov 2026 follow-up): it crossfades the home bed out over 400 ms
  // (FADE_MS), and the home bed resumes where it was when the player goes back to a tab page.
  const musicScreen =
    duel?.status === "waiting" || (startUp && serverNow() < phaseStart! - 250)
      ? "lobby_loop"
      : duel?.status === "finished"
        ? "podium_loop"
        : phase === "veto" || phase === "veto_reveal" || phase === "draft" || phase === "draft_reveal" || phase === "underdog" || phase === "underdog_reveal" || phase === "mystery_reveal"
        ? "lobby_loop"
        : phase === "result" || phase === "standings"
          ? "standings_loop"
          : phase === "starting"
            ? screenMusic("music_prepare")
            : phase === "round_title"
              ? moments && finalRound && phaseStart !== null && serverNow() < phaseStart + FINAL_MUSIC_MS
                ? null
                : screenMusic("music_round_title")
              : phase === "reveal"
                ? screenMusic("music_reveal")
                : phase === "winner_reveal"
                  ? screenMusic("music_winner")
                  : null;
  useEffect(() => {
    if (musicScreen) startMusic(musicScreen);
    // The intro screen owns its own bed (intro_loop). While the room loads nothing is stopped, so the home bed
    // carries on until the lobby's bed crossfades it out.
    else if (phase !== "intro" && duel) stopMusic(moments ? 150 : 0);
  }, [musicScreen, !!duel]); // eslint-disable-line react-hooks/exhaustive-deps
  // Only while the room loads: the home bed plays on from the Play tab (no gap) until the lobby's bed takes over.
  useHomeBed(!duel);
  // Intro bed loads once the room starts and is held with the other beds.
  const roomStarted = !!duel && duel.status !== "waiting";
  useEffect(() => {
    if (roomStarted) holdMusicBed("intro_loop");
  }, [roomStarted]);
  useEffect(() => () => releaseRoomMusic(), []);

  // Round music: the one owner is this round-phase state (useRoundMusic).
  // It starts as the 3-2-1 begins (or at the game, when there was no 3-2-1)
  // and stops only at time up, an early end, the reveal or leaving the room.
  const inProgress = duel?.status === "in_progress";
  const introPhase =
    inProgress && (phase === "intro" || phase === "starting" || phase === "round_title");
  const introStartAt =
    phaseStart === null
      ? null
      : phase === "starting"
        ? phaseStart + phasePrepareMs + phaseTitleMs
        : phase === "round_title"
          ? phaseStart + phaseTitleMs
          : phaseStart;
  const countdownBegun =
    introPhase && introStartAt !== null && now >= introStartAt + INTRO_MS - INTRO_COUNTDOWN_MS;
  // Stage 3 PR 5: once this player's answer is stored, the live round is theirs to watch: chat opens for them (the server's
  // chat rules are unchanged), while a player still playing has every message held: no dot, toast or sound until they finish.
  const finishedWatching = roundFinishedWatching(duel?.status, settling ? "puzzle" : phase, !!myResult, me?.status);
  const chatHeld = roundChatHeld(duel?.status, phase, !!myResult);
  const chatAvailable = (chatActive && !countdownBegun) || finishedWatching;
  // Stage 3 PR 6: a finished player's reactions go on the round's watch topic (the server routes them), so players still
  // playing never get them; once finished, this player hears them and is told how many came while they played.
  const watchReactions = useWatchReactions(duel?.id ?? null, round, finishedWatching, players);
  useEffect(() => {
    if (!chatAvailable) chat.setSheetOpen(false);
  }, [chatAvailable]); // eslint-disable-line react-hooks/exhaustive-deps
  const chatSeconds = phaseStart === null ? null :
    phase === "intro" ? Math.max(0, Math.ceil((INTRO_WAIT_MS - (now - phaseStart)) / 1000)) :
    phase === "result" ? Math.max(0, Math.ceil((NEXT_ROUND_AUTO_MS + paceMs - (now - phaseStart)) / 1000)) :
    phase === "standings" ? Math.max(0, Math.ceil((standingsPhaseMs(lead) + paceMs - (now - phaseStart)) / 1000)) : null;
  const chatScreen = phase === "veto" || phase === "veto_reveal" ? "Veto" : phase === "draft" || phase === "draft_reveal" ? "Draft" : mysteryStateOf(duel?.format_state)?.decider && phase === "mystery_reveal" ? "Decider" : phase === "underdog" || phase === "underdog_reveal" ? "Final pick" : phase === "mystery_reveal" ? "Mystery round" : finishedWatching ? "This round" : phase === "intro" ? "Intro" : phase === "result" ? "Results" : phase === "standings" ? "Standings" : duel?.status === "finished" ? "Podium" : "Lobby";
  const chatLabel = chatSeconds === null ? chatScreen : `${chatScreen} ${Math.floor(chatSeconds / 60)}:${String(chatSeconds % 60).padStart(2, "0")}`;
  // The room footer's chat button (RoomFooter), beside each screen's main action.
  const chatButton = <RoomChatButton chat={chat} available={chatAvailable} />;
  const puzzlePhase = inProgress && phase === "puzzle";
  const musicRemaining = puzzlePhase
    ? roundMusicRemaining(msRemaining, runMs, clockStart, now, arcadeMsRemaining)
    : null;
  const roundOver = puzzlePhase && (!!myResult || (musicRemaining ?? 1) <= 0);
  // The final round's sound (Lane D, src/lib/sound/finalRound.ts): its faster bed, for the whole round.
  useFinalRoundSound(finalNow); // lane B's signal (lastRoundSignal.ts), in place of round >= round_count
  useRoundMusic(
    {
      key: inProgress ? stateKey : "",
      track: puzzle ? roundMusicFor(puzzle.type, puzzleDef(puzzle.type).category) : null,
      on: countdownBegun || (puzzlePhase && !roundOver),
      remainingMs: musicRemaining,
      reason: puzzlePhase ? (myResult ? "early-end" : "timer") : introPhase ? "left-intro" : "reveal",
    },
    "left-room",
  );

  // The crash and shake land as the podium appears after a winner reveal
  // (also for a player who arrived mid-reveal); fanfare and gg are unchanged.
  const podiumShell = useRef<HTMLDivElement>(null);
  const crashed = useRef<string | null>(null);
  const finished = duel?.status === "finished";
  useEffect(() => {
    if (!finished || !duel || duel.phase !== "winner_reveal" || phaseStart === null) return;
    if (crashed.current === duel.id) return;
    crashed.current = duel.id;
    if (serverNow() - phaseStart > winnerMs + WINNER_CRASH_GRACE_MS) return;
    playSound("winner_crash");
    if (podiumShell.current && !prefersReducedMotion()) animateFx(podiumShell.current, "shake");
  }, [finished, duel?.id, duel?.phase, phaseStart]); // eslint-disable-line react-hooks/exhaustive-deps

  // A cue for each new player card in the lobby.
  const lobbyCount = duel?.status === "waiting" ? roomPlayers.length : 0;
  const seenCount = useRef(0);
  useEffect(() => {
    if (seenCount.current > 0 && lobbyCount > seenCount.current) playPlayerJoined();
    seenCount.current = lobbyCount;
  }, [lobbyCount]);
  // Lane D, N050 (5 Dec 2026): one cue when a player leaves or is removed from the lobby, or the host changes (never for this
  // phone's own leave, and one cue however many of them happen together).
  const lobbyHost = duel?.status === "waiting" ? hostKey(duel) : null;
  const lobbyWatch = useRef<{ count: number; host: string | null } | null>(null);
  useEffect(() => {
    const before = lobbyWatch.current;
    lobbyWatch.current = duel?.status === "waiting" ? { count: lobbyCount, host: lobbyHost } : null;
    if (!before || !lobbyWatch.current || me?.status === "left") return;
    const hostChanged = before.host !== null && lobbyHost !== null && before.host !== lobbyHost;
    if (lobbyCount < before.count || hostChanged) soundCue("room.playerLeft");
  }, [lobbyCount, lobbyHost, duel?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Every phone follows the host into the new room as soon as it exists.

  /**
   * The callbacks handed to a puzzle keep the same identity for the whole round
   * — the latest room state is read through a ref instead — so nothing inside
   * the puzzle re-runs because the room changed.
   */
  const latest = useRef({ duel, me, puzzle, myResult, round, clockDeadline, stateKey, puzzleStart, deadline });
  latest.current = { duel, me, puzzle, myResult, round, clockDeadline, stateKey, puzzleStart, deadline };

  const handleSubmit = useCallback((answer: string, meta?: SubmitMeta) => {
    // The elapsed time is measured here, at the moment of the player's action.
    const at = serverNow();
    const {
      duel: room,
      me: player,
      puzzle: current,
      myResult: mine,
      round: roundNumber,
    } = latest.current;
    if (!room || !player || !current || mine || isLiveRound(current)) return;
    // One send per round: a stage's own submit (some send just before the buzzer) and the
    // time-out's draft can never both go, so the stage's answer is the one graded, as in practice.
    const sent = `${room.id}-${roundNumber}`;
    if (sender.claimed(sent)) return;
    noteSignatureSubmit(current.type);
    noteRoundEnded(current.type, { answer, by: "submit" });
    unlockAudio();
    playLock();
    // Kept as the round's draft too, so a reload before it lands still has it.
    drafts.push(latest.current.stateKey, answer, true);
    commits.close(latest.current.stateKey);
    // Not stored on the way: sent again, the same answer and time claim, after a short wait (roomSend.ts).
    sender.send(
      sent,
      {
        duelId: room.id,
        roundNumber,
        answer,
        msRemaining:
          latest.current.clockDeadline === null ? 0 : Math.max(0, latest.current.clockDeadline - at),
        extra: {
          reactionAvgMs: meta?.reactionAvgMs,
          correctCount: meta?.correctCount,
          errors: meta?.errors,
        },
      },
      at,
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDraftAnswer = useCallback((answer: string) => {
    const { stateKey: key, duel: room, puzzle: current, round: roundNumber, puzzleStart: startedAt, deadline: endsAt, myResult: mine } = latest.current;
    drafts.push(latest.current.stateKey, answer);
    if (room && current && !mine && startedAt !== null && endsAt !== null && puzzleUsesFairRev(current) && !sender.claimed(`${room.id}-${roundNumber}`))
      commits.push({ key, duelId: room.id, roundNumber, run: keepsLatestOnly(current), startedAt, endsAt }, drafts.current(key));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCheckWord = useCallback(
    (word: string, found: string[], path?: number[]) =>
      checkWord(latest.current.duel!.id, latest.current.round, word, found, path),
    [],
  );

  const handleCheckMoves = useCallback(
    (moves: string) => checkMoves(latest.current.duel!.id, latest.current.round, moves),
    [],
  );

  const handlePlayAgain = async () => {
    if (!duel || !me) return;
    setRematchBusy(true);
    try {
      const next = await ensureRematch(duel.id);
      if (next.roomCode === duel.room_code) await state.refresh();
    } catch {
      setRematchBusy(false);
    }
  };

  const handleStart = async () => {
    if (!duel) return;
    unlockAudio();
    playLock();
    setStarting(true);
    try {
      await startRoom(duel.id);
    } catch {
      setStarting(false);
    }
  };

  const handleLeave = async (playOn = false) => {
    // Out either way: a call that fails or hangs never keeps somebody in a game they asked to leave (their seat goes quiet).
    if (duel) await Promise.race([leaveRoom(duel.id, playOn).catch(() => undefined), new Promise((done) => window.setTimeout(done, 4000))]);
    await navigate({ to: "/" });
  };

  const handleFinishNow = async () => {
    if (!duel) return;
    await finishNow(duel.id);
    await state.refresh();
  };

  // Results and standings: everyone's Continue; the server moves on once all are in.
  // While the show is on the room's TV, only the host's. Not in a rated game, whose host is nobody in particular.
  const hostMovesOn = showTv && !isHost && !ratedMatchId;
  const continueState: ContinueState = {
    continued: !!me && isContinuePhase(phase) && hasContinued(me, round, phase),
    continuedCount: isContinuePhase(phase)
      ? waitingOn.filter((p) => hasContinued(p, round, phase)).length
      : 0,
    waitingCount: waitCount,
    onContinue: () => {
      if (!duel || !isContinuePhase(phase)) return;
      unlockAudio();
      const on = continueOn(duel.id, round, phase);
      // With the show on the TV everybody watches one screen: the host's tap is the room's (docs/live/tv-show.md).
      void (showTv && isHost ? on.then(() => advancePhase(duel.id, true)) : on).then(() => state.refresh());
    },
    hostOnly: hostMovesOn,
  };

  const handleDisband = async () => {
    if (!duel) return;
    await disbandRoom(duel.id);
    await navigate({ to: "/" });
  };

  if (state.loading && opensInDark(roomCode)) return <DarkRoom />;
  if (state.loading) {
    return (
      <PhoneShell skin="room">
        <SkeletonPage label="Loading room" rows={4} card />
      </PhoneShell>
    );
  }

  // Not in the room (a room's rows are only readable by its players): the link
  // offers a name-only join while the room is in its lobby. That join is an entry point, so the
  // beta terms are asked at its Join tap (once per device, after the link says the room can be joined);
  // a device already in the room (its lobby, rounds, reveals or results) is never interrupted by them.
  if (state.notFound || !duel || !me || (me.status === "left" && duel.status === "waiting")) {
    // The link page checks the room first; the beta terms come at the Join tap (journeys B3), inside it.
    return <JoinFromLink roomCode={roomCode} onJoined={state.refresh} />;
  }

  // A rated match W3b aborted (someone left before the first game's intro) closes its room: the rated screen says so
  // and starts the search again, never "Room disbanded".
  if (duel.disbanded_at && ratedMatchId) return <RatedRoomHandOff matchId={ratedMatchId} />;
  if (duel.disbanded_at && tournamentEvent) return <TournamentRoomHandOff eventId={tournamentEvent} />;

  if (duel.disbanded_at) {
    return (
      <Centered>
        <h1 className="font-display jz-text-title">Room disbanded</h1>
        <p className="jz-text-label text-muted-foreground">The host closed this room.</p>
        <HomeButton />
      </Centered>
    );
  }

  const roundCount = duel.round_count ?? TOTAL_ROUNDS;
  if (moments && duel.status === "in_progress" && phase === "starting" && phaseStart !== null && !startUp && serverNow() < phaseStart + phasePrepareMs)
    return (
      <PrepareMoment
        startedAt={phaseStart}
        again={again}
        top={ratedMatchId ? "Rated duel" : seriesPlaying ? `Friendly best of 3 · ${seriesGameLine(seriesPlaying, duel.tournament_history?.length ?? 0)}` : `Room ${duel.room_code}`}
        best={!!ratedMatchId && !isMulti}
        rounds={roundCount}
        seats={seats}
        type={roundType}
        instead={
          rivalMatch ? (
            <PhoneShell skin="profile" bare results>
              <RivalMatch {...rivalMatch} />
            </PhoneShell>
          ) : hasTape(duel) ? (
            // The tale of the tape (docs/rated/tape.md): four seconds, on the phase's own clock.
            <RoomTape matchId={ratedMatchId} startedAt={phaseStart} games={roundCount} type={roundType} />
          ) : null
        }
      />
    );
  if (
    !moments &&
    duel.status === "in_progress" &&
    phase === "starting" &&
    phaseStart !== null &&
    now < phaseStart + phasePrepareMs
  ) {
    return (
      <DuelStart
        startedAt={phaseStart}
        type={roundType}
        players={players
          .filter((p) => p.status !== "left")
          .map((p) => ({ slot: p.player_slot, name: p.display_name, look: looks.get(p.player_slot) }))}
        show={{
          seats: players
            .filter((p) => p.status !== "left")
            .map((p) => {
              const look = looks.get(p.player_slot);
              return {
                slot: p.player_slot,
                player: showPlayer(p.player_slot, p.display_name, look),
                me: !!me && p.player_slot === me.player_slot,
                colour: `var(--jz-player-${look?.colour ?? 0})`,
                coming: cardsComing,
              };
            }),
          roomCode: duel.room_code,
          rounds: duel.round_count ?? TOTAL_ROUNDS,
          picks: picksLine(readRoomSettings(duel.selected_categories).settings.picks),
          firstGame: roundType,
          seriesLine: seriesPlaying ? seriesGameLine(seriesPlaying, duel.tournament_history?.length ?? 0) : null,
          ratedMatchId,
        }}
      />
    );
  }

  // While the guarded server write catches up, render the next shared frame,
  // never replay a completed title or expose a shell between the two screens.
  const titleStart = phaseStart === null ? null :
    phase === "starting" ? phaseStart + phasePrepareMs :
    phase === "round_title" ? phaseStart : null;
  // The title's own round: the starting phase already belongs to round 1.
  const titleOf = (from: number) => {
    if (!finalRound || !roundType)
      return <TitleMoment key={`${stateKey}-${from}`} startedAt={from} round={round} rounds={roundCount} type={roundType!} short={phaseTitleMs === TITLE_SHORT_MS} long={phaseTitleMs === PACE_TITLE_MS} note={knockoutNote} />;
    // Totals the room has already seen, for the players still in; a best of counts games won.
    const best = moments === "match" && !isMulti;
    const wins = (slot: number) => outcomes.slice(0, round - 1).filter((o) => o === (slot === mySlot ? "win" : "loss")).length;
    const sides = standings(stillInPlayers(roomPlayers, duel.format_state), results, round - 1, undefined, tieRounds, scoringMode)
      .map((r) => ({ slot: r.slot, name: r.name, points: best ? wins(r.slot) : (r.points ?? r.total) }))
      .sort((a, b) => b.points - a.points);
    return <FinalMoment key={`${stateKey}-${from}`} startedAt={from} long={phaseTitleMs === PACE_TITLE_MS} rounds={roundCount} type={roundType} words={round > 1 ? finalWords(sides, scoringMode, best) : null} seats={seats} />;
  };
  if (moments && !startUp && duel.status === "in_progress" && roundType && titleStart !== null && serverNow() < titleStart + phaseTitleMs) return titleOf(titleStart);
  if (!moments && duel.status === "in_progress" && roundType && titleStart !== null && now < titleStart + phaseTitleMs) {
    return <RoundTitle key={`${stateKey}-${titleStart}`} startedAt={titleStart} round={round} totalRounds={duel.round_count ?? TOTAL_ROUNDS} type={roundType} note={knockoutNote} />;
  }
  // Security C1a: the title stays on its last frame until the round's puzzle has arrived (a moment after the intro
  // begins), so the intro opens complete, never without its puzzle's own lines.
  const heldTitleStart =
    titleStart ?? (phase === "intro" && phaseStart !== null ? phaseStart - phaseTitleMs : null);
  // A match's intro opens on the round's brief (fairRule.ts); its board lands at the 3-2-1.
  const introPuzzle = puzzle ?? (phase === "intro" ? state.brief : null);
  if (duel.status === "in_progress" && !introPuzzle && roundType && heldTitleStart !== null && (phase === "starting" || phase === "round_title" || phase === "intro") && !startUp) {
    const title = moments ? (
      titleOf(heldTitleStart)
    ) : (
      <RoundTitle key={`${stateKey}-${heldTitleStart}`} startedAt={heldTitleStart} round={round} totalRounds={duel.round_count ?? TOTAL_ROUNDS} type={roundType} note={knockoutNote} />
    );
    // Its last frame is an empty hall: a game still on its way says so (the whole-app audit's finding 3).
    return (
      <>
        {title}
        {now >= heldTitleStart + phaseTitleMs + ROUND_WAIT_AFTER_MS ? <RoundOnItsWay round={round} connection={unanswered} /> : null}
      </>
    );
  }

  const winnerScreen = (startedAt: number) => {
    // Rooms dealt with the placing rule name the podium's own order (its tie-break clocks and knockout stages).
    const sceneData = winnerScene(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, scoringMode, roomUsesPlaceRev(duel.puzzles_public) ? { tie: tieRounds, knockout: knockoutMap } : {});
    // A tournament's duel is won on games, not points.
    const finalRows = tournamentEvent
      ? sceneRowsByGames(sceneData.rows, results, duel.round_count ?? TOTAL_ROUNDS)
      : standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap);
    return (
      <WinnerReveal
        startedAt={startedAt}
        scene={{
          // The finish's own rows (the same standings call), so the reveal and the final table name the same winner.
          // A rated 1v1 is won on games, not points (rated audit F4): its rows go by the games won.
          rows: ratedMatchId && !isMulti ? ratedSceneRows(sceneData.rows, results, duel.round_count ?? TOTAL_ROUNDS) : finalRows.length === sceneData.rows.length ? finalRows : sceneData.rows,
          round: duel.round_count ?? TOTAL_ROUNDS,
          colourOf: (row) => {
            const look = looks.get(row.slot);
            return look ? PLAYER_COLOURS[look.colour]?.hex : undefined;
          },
          plan: sceneData.plan,
          close: sceneData.close,
          mySlot: me ? me.player_slot : null,
          cardOf: (row) => showPlayer(row.slot, row.name, looks.get(row.slot)),
          nameOf: (row) => <RoomPlayerName slot={row.slot} name={row.name} look={looks.get(row.slot)} />,
        }}
      />
    );
  };
  if (duel.status === "in_progress" && phase === "winner_reveal" && phaseStart !== null) return winnerScreen(phaseStart);

  // A player who tapped Leave doesn't come back into a game in progress.
  if (me.status === "left" && duel.status === "in_progress") {
    return (
      <Centered>
        <h1 className="font-display jz-text-title">You left this game</h1>
        <p className="jz-text-label text-muted-foreground">The others are still playing.</p>
        <HomeButton />
      </Centered>
    );
  }

  // Everyone else has left or dropped out: no dead end. The rounds carry on
  // on their timers (absent players score 0) and the player can finish now.
  const absent = away.who === "rivals" ? away.absent : [];
  // A rated match (W3b's leaving rules, Joe 12 Nov 2026): no Finish now; the banner counts down the 20 s grace from
  // the absent player's last sign of life, after which the server ends the match (an abort before the first intro, else
  // a forfeit).
  const ratedGrace = ratedMatchId ? graceLine(graceSecondsLeft(latestSeenMs(absent), now)) : undefined;
  const dropout =
    away.who === "me" ? (
      <OwnConnectionBanner graceSeconds={ratedMatchId ? DEPARTURE_GRACE_MS / 1000 : undefined} />
    ) : away.who === "rivals" ? (
      <DropoutBanner
        dropped={away.dropped}
        absentNames={absent.map((p) => p.display_name)}
        myTotal={myTotal}
        absentTotal={absent.length === 1 ? totalScoreThrough(results, absent[0]!.player_slot, scoredThrough) : null}
        placing={
          scoringMode === "placings"
            ? (() => {
                // A two-player room's rival may already have left: both still count, as the rounds were placed.
                const seats = absent.length === 1 && !roomPlayers.includes(absent[0]!) ? [...roomPlayers, absent[0]!] : roomPlayers;
                const of = (slot: number) => placingFor(results, seats, slot, scoredThrough, tieRounds);
                return { mine: of(mySlot), absent: absent.length === 1 ? of(absent[0]!.player_slot) : null };
              })()
            : undefined
        }
        onFinish={ratedMatchId ? undefined : handleFinishNow}
        graceText={ratedGrace}
        finishInSeconds={ratedMatchId || canFinishNow(players, myKey, now) ? undefined : finishNowInSeconds(players, myKey, now)}
      />
    ) : null;
  // "Show on a TV" during the game too (the rooms audit's F12; the server makes a code for any live room): in every room
  // "⋯" menu a game screen already has, and on the between-round screens for the host as well, never as a second menu in a
  // game's own header.
  const tvItem: RoomMenuItem = has.tv ? { label: "Connect a TV", onSelect: () => setTvOpen(true) } : { label: "Show on a TV", onSelect: () => setTvOpen(true) };
  const connectTv = (
    <Suspense fallback={null}>
      <RoomConnectTv duel={duel} players={roomPlayers} looks={looks} tv={roomTv.status} known={roomTv.known} onAsk={roomTv.ask} onClose={() => setTvOpen(false)} />
    </Suspense>
  );
  const tvSheet = !tvOpen ? null : has.tv ? connectTv : (
    <Suspense fallback={null}>
      <TvSheet roomId={duel.id} onClose={() => setTvOpen(false)} />
    </Suspense>
  );
  // Guests can leave a game between rounds (the host's leave would close the room).
  const leaveAction =
    duel.status === "in_progress" && !isHost ? (
      <>
        <LeaveGameButton onLeave={handleLeave} items={[tvItem]} />
        {tvSheet}
      </>
    ) : undefined;
  // The between-round and format screens: the same menu, and for the host the TV item alone.
  const roomAction =
    duel.status === "in_progress" && isHost ? (
      <>
        <RoomMenu items={[tvItem]} />
        {tvSheet}
      </>
    ) : (
      leaveAction
    );

  // The computer layout's room panel (31 Oct 2026, presentation only): drawn by PhoneShell on the right
  // from 1024 px wide (RoomPanelSlot), never on a phone or tablet; every screen below supplies it.
  const inRound = duel.status === "in_progress" && ["intro", "starting", "round_title", "puzzle", "reveal"].includes(phase);
  // The final round's results screen (stage 3 PR 10): other players' last-round results are held on the server until the
  // winner reveal, so the panel's standings stay those after the round before (mine alone would count otherwise).
  const finalHeld = duel.status === "in_progress" && phase === "result" && round >= (duel.round_count ?? TOTAL_ROUNDS);
  // Once the match is over every round counts, the last one too (24 Dec 2026): `table` stops at the round before on every phase but
  // the results and standings screens, so the panel beside the podium showed totals without the final round.
  const allRounds = duel.status === "finished";
  const panelRows =
    duel.status === "waiting"
      ? roomPlayers.map((p, i) => ({ slot: p.player_slot, name: p.display_name, total: 0, position: i + 1, move: 0, left: p.status === "left" }))
      : (finalHeld
          ? standings(shownPlayers, shownResults, round - 1, roundDetails, tieRounds, scoringMode)
          : allRounds
            ? standings(shownPlayers, shownResults, round, roundDetails, tieRounds, scoringMode, knockoutMap)
            : table
        ).map((r) => ({ slot: r.slot, name: r.name, total: r.points ?? r.total, position: r.position, move: r.previousPosition === null ? 0 : r.previousPosition - r.position, left: r.status === "inactive" }));
  const roomPanel = (
    <RoomPanel
      roomCode={duel.room_code}
      round={round}
      totalRounds={duel.round_count ?? TOTAL_ROUNDS}
      roundOrder={duel.round_order ?? []}
      status={duel.status as "waiting" | "in_progress" | "finished"}
      inRound={inRound}
      rows={panelRows}
      players={roomPlayers}
      mySlot={mySlot}
      myAnswered={!!myResult}
      looks={looks}
      chat={chat}
      chatAvailable={chatAvailable}
      myUserId={myKey}
      chatHeldNote={finishedWatching && stillPlayingNames(players, round, mySlot).length > 0 ? "Players still playing see chat when they finish." : null}
    />
  );
  const leaveLine = leaveRoundLine({
    unfinished: inRound && phase !== "reveal" && !myResult,
    match: ratedMatchId ? "ranked" : tournamentEvent ? "event" : null,
    last: !players.some((p) => p.player_slot !== mySlot && p.status !== "left"),
  });
  const withPanel = (node: React.ReactNode) => (
    <RoomPanelSlot.Provider value={roomPanel}>
      <LeaveRound.Provider value={inRound && me.status !== "left" ? askLeaveRound : null}>{node}</LeaveRound.Provider>
      {leaving && duel.status === "in_progress" && me.status !== "left" ? (
        <LeaveRoundDialog
          line={leaveLine}
          busy={leaving === "going"}
          onCancel={() => setLeaving(null)}
          onConfirm={() => {
            setLeaving("going");
            void handleLeave(true);
          }}
        />
      ) : null}
    </RoomPanelSlot.Provider>
  );

  // A veto room's veto and its reveal (stage 9 PR 2), before Prepare to Duel.
  const vetoState = phase === "veto" || phase === "veto_reveal" ? vetoStateOf(duel.format_state) : null;
  if (duel.status === "in_progress" && vetoState && phaseStart !== null) {
    return withPanel(
      <PhoneShell skin="room" topAction={roomAction}>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
          {phase === "veto" ? (
            <VetoScreen
              state={vetoState}
              phaseStart={phaseStart}
              now={now}
              activePlayers={activeCount}
              onCast={(game, lock) => castVeto(duel.id, game, lock)}
            />
          ) : (
            <VetoReveal state={vetoState} phaseStart={phaseStart} now={now} />
          )}
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>,
    );
  }

  // Bans and picks (roomDraftConfig.ts): a room of two's signed draft, or everybody at once, before Prepare to Duel.
  const drafting = phase === "draft" || phase === "draft_reveal";
  const groupDraft = drafting ? groupDraftOf(duel.format_state) : null;
  const duelDraft = drafting && !groupDraft ? draftStateOf(duel.format_state) : null;
  if (duel.status === "in_progress" && (groupDraft || duelDraft?.rev === 2) && phaseStart !== null) {
    const fullName = (slot: number) => players.find((p) => p.player_slot === slot)?.display_name?.trim() || "Player";
    const nameOf = (slot: number) => (me && slot === me.player_slot ? "You" : fullName(slot));
    return withPanel(
      <PhoneShell skin="room" topAction={roomAction} backdrop={0.25}>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
          {groupDraft ? (
            <GroupDraft
              state={groupDraft}
              mySlot={me?.player_slot ?? null}
              active={activeSlots}
              nameOf={nameOf}
              fullName={fullName}
              looks={looks}
              phaseStart={phaseStart}
              now={now}
              onChoose={(game, lock) => castDraft(duel.id, game, lock)}
            />
          ) : (
            <DuelDraft
              state={duelDraft!}
              done={phase === "draft_reveal"}
              mySlot={me?.player_slot ?? null}
              nameOf={nameOf}
              fullName={fullName}
              looks={looks}
              picks={picksLine(readRoomSettings(duel.selected_categories).settings.picks)}
              phaseStart={phaseStart}
              now={now}
              onChoose={(game) => castDraft(duel.id, game)}
            />
          )}
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>,
    );
  }

  // A room of two's 1v1 draft and its lineup (stage 9 PR 5), before Prepare to Duel.
  const draftState = phase === "draft" || phase === "draft_reveal" ? draftStateOf(duel.format_state) : null;
  if (duel.status === "in_progress" && draftState && phaseStart !== null) {
    const nameOf = (slot: number) =>
      me && slot === me.player_slot ? "You" : (players.find((p) => p.player_slot === slot)?.display_name ?? "Your opponent");
    return withPanel(
      <PhoneShell skin="room" topAction={roomAction} backdrop={phase === "draft_reveal" ? 0.7 : 0.25}>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
          {phase === "draft" ? (
            <DraftScreen
              state={draftState}
              mySlot={me?.player_slot ?? null}
              nameOf={nameOf}
              phaseStart={phaseStart}
              now={now}
              onChoose={(game) => castDraft(duel.id, game)}
            />
          ) : (
            <DraftReveal state={draftState} nameOf={nameOf} phaseStart={phaseStart} now={now} />
          )}
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>,
    );
  }

  // The underdog's pick and its reveal, and the Mystery round's reveal (stage 9 PR 3), between a round's standings and
  // the next round's title.
  const underdogState = phase === "underdog" || phase === "underdog_reveal" ? underdogStateOf(duel.format_state) : null;
  const mysteryState = phase === "mystery_reveal" ? mysteryStateOf(duel.format_state) : null;
  if (duel.status === "in_progress" && (underdogState || mysteryState) && phaseStart !== null) {
    const rounds = duel.round_count ?? TOTAL_ROUNDS;
    const chooserName = players.find((p) => p.player_slot === underdogState?.chooser)?.display_name ?? "Last place";
    // The wheels are show moments: the room's StageBackdrop warms as the wheel lands (Joe, 5 Dec 2026).
    const wheelUp = phase === "underdog_reveal" || phase === "mystery_reveal";
    const landed = wheelUp && now - phaseStart >= WHEEL_SPIN_MS;
    return withPanel(
      <PhoneShell skin="room" topAction={roomAction} backdrop={wheelUp ? (landed ? 0.9 : 0.45) : 0.25}>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
          {mysteryState?.game ? (
            <MysteryReveal state={mysteryState} round={round} rounds={rounds} phaseStart={phaseStart} now={now} />
          ) : underdogState && phase === "underdog_reveal" && underdogState.chosen ? (
            <UnderdogReveal state={underdogState} chooserName={chooserName} round={round} rounds={rounds} phaseStart={phaseStart} now={now} />
          ) : underdogState ? (
            <UnderdogPick
              key={round}
              state={underdogState}
              chooserName={chooserName}
              isChooser={!!me && me.player_slot === underdogState.chooser}
              round={round}
              rounds={rounds}
              phaseStart={phaseStart}
              now={now}
              loadOptions={() => underdogOptions(duel.id)}
              onPick={(game) => pickUnderdog(duel.id, game)}
            />
          ) : null}
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>,
    );
  }

  if (duel.status === "waiting" || startUp) {
    // Disband room (host) and Leave room (guests) are in the header's "⋯" menu (Polish batch R).
    // "Show on a TV" (stage 3): the room's TV code for a TV or second screen in the same place, for every player.
    const lobbyMenu: RoomMenuItem[] = [
      tvItem,
      ...(isHost && !duel.join_lock ? [{ label: "Lock room", onSelect: () => void lockRoom(duel.id, true).catch(() => undefined) }] : []),
      ...(isHost
        ? [{ label: "Disband room", danger: true, onSelect: () => setConfirmDisband(true) }]
        : [{ label: "Leave room", danger: true, onSelect: () => setConfirmLeave(true) }]),
    ];
    // The invite moment: the host is still alone, so the room is all about its code (InviteCard).
    const inviting = isHost && roomPlayers.length === 1;
    // The kind its host chose from the three pictures (src/lib/party/kind.ts); null for every other room.
    const lobbyKind = roomKind(readRoomSettings(duel.selected_categories).settings);
    return (
      <>
      {withPanel(
      <PhoneShell skin="room" results
        gameHeader={inviting ? <h1 className="rs-room-title">{lobbyKind ? KIND_WORDS[lobbyKind].room : "Your room"}</h1> : undefined}
        topAction={
          inviting ? (
            <>
              <button type="button" className="rs-leave press" onClick={() => setConfirmDisband(true)} data-invite-leave>
                <Icon name="close" size={18} /> Leave
              </button>
              <RoomMenu items={lobbyMenu} />
            </>
          ) : undefined
        }
      >
        <RoomChatSlot.Provider value={chatButton}>
        <div className={inviting ? "flex flex-1 flex-col gap-5 pt-1 text-left" : "rl-page"} data-kind={lobbyKind ?? undefined}>
          {/* The seat ring round the room code (24 Dec 2026); a big room has its code and Share in the header instead. */}
          {inviting ? (
            <InviteCard roomCode={duel.room_code} />
          ) : lobbyKind ? (
            <>
              <KindLobbyHead kind={lobbyKind} menu={<RoomMenu items={lobbyMenu} />} />
              {roomPlayers.length > KIND_RING_MAX ? (
                <div className="rk-code">
                  <span className="rs-code" aria-label={`Room code ${duel.room_code}`}>
                    {duel.room_code}
                  </span>
                  <LobbyActions roomCode={duel.room_code} compact />
                </div>
              ) : (
                <>
                  <SeatRing code={duel.room_code} players={roomPlayers} looks={looks} plain />
                  <LobbyActions roomCode={duel.room_code} compact={false} />
                </>
              )}
            </>
          ) : isCompactRoom(roomPlayers.length) || showTv ? (
            <LobbyHead code={duel.room_code} share={<LobbyActions roomCode={duel.room_code} compact />} menu={<RoomMenu items={lobbyMenu} />} />
          ) : (
            <>
              <LobbyHead code={null} menu={<RoomMenu items={lobbyMenu} />} />
              <SeatRing code={duel.room_code} players={roomPlayers} looks={looks} />
              <LobbyActions roomCode={duel.room_code} compact={false} />
            </>
          )}

          <RoomLobby
            inviting={inviting}
            players={roomPlayers}
            hostUserId={hostKey(duel)}
            meUserId={myKey}
            isHost={isHost}
            starting={starting}
            dealing={startUp || dealClaimFresh(duel.start_claimed_at, now)}
            onStart={() => void handleStart()}
            storedSettings={duel.selected_categories}
            tournamentHistory={duel.tournament_history ?? []}
            onSettingsChange={(settings, scoring) => setRoomSettings(duel.id, settings, scoring)}
            scoring={scoringMode}
            scoringChoice={hasScoringColumn(duel)}
            onDisband={() => setConfirmDisband(true)}
            onLeave={() => setConfirmLeave(true)}
            onRemove={(slot) => void removePlayer(duel.id, slot)}
            locked={!!duel.join_lock}
            onUnlock={() => void lockRoom(duel.id, false).catch(() => undefined)}
            onLock={() => void lockRoom(duel.id, true).catch(() => undefined)}
            onMuteForEveryone={(slot, muted) => void setPlayerMuted(duel.id, slot, muted)}
            looks={looks}
            allPlayers={players}
            canChooseLook={lookColumnsPresent(players)}
            onLookChange={(look) => setPlayerLook(duel.id, look)}
            onReport={(slot, reason) => reportPlayer(duel.id, slot, reason)}
            onReady={() => readyInLobby(duel.id)}
          />
          {tvSheet}
          {confirmDisband && (
            <ConfirmDialog
              title="Disband this room?"
              body="The code will no longer work for anyone."
              confirmLabel="Disband"
              onCancel={() => setConfirmDisband(false)}
              onConfirm={() => void handleDisband()}
            />
          )}
          {confirmLeave && (
            <ConfirmDialog
              title="Leave this room?"
              body="You can join again with the link while the room is in the lobby."
              confirmLabel="Leave"
              onCancel={() => setConfirmLeave(false)}
              onConfirm={() => void handleLeave()}
            />
          )}
        </div>
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>
      )}
      <StartGate
        claimedAt={claimedAt}
        endsAt={startUp ? phaseStart : null}
        again={again}
        rounds={startUp ? roundCount : readRoomSettings(duel.selected_categories).settings.rounds}
        colourOf={(slot) => (PLAYER_COLOURS[looks.get(slot)?.colour ?? 0] ?? PLAYER_COLOURS[0]!).hex}
      />
      </>
    );
  }

  // A rated match's finished room hands over to the rated result (W3c's /rated?match=…), after W3b's winner reveal.
  if (duel.status === "finished" && ratedMatchId) {
    return <RatedRoomHandOff matchId={ratedMatchId} />;
  }
  // A tournament's duel or match hands back to its event, after the winner reveal.
  if (duel.status === "finished" && tournamentEvent) return <TournamentRoomHandOff eventId={tournamentEvent} />;

  if (duel.status === "finished") {
    // A "Finish now" ending: the same recorded outcome the room's history keeps.
    const forfeit = forfeitOutcome(duel, players);
    const iWonForfeit = forfeit?.winner.player_slot === me.player_slot;
    // A host who left can't restart the room (the reset removes left players). Once the host has gone, the player
    // leading the room in their place offers Play again (the server makes them the host first; rematchFn).
    const canPlayAgain = (isHost || (leads && hostAway(duel, players, now))) && me.status !== "left";
    // The other player in a two-player game, even after they left.
    const rival = opponent ?? players.find((p) => p.player_slot === opponentSlot) ?? null;
    const rivalName = rival?.display_name ?? "Opponent";
    // Leave (Home) is in the header's "⋯" menu (Polish batch R).
    const finalMenu = <RoomMenu items={[{ label: "Leave", onSelect: () => void handleLeave() }]} />;
    // The rooms audit's F10 (Joe's option (b)): a player who has gone keeps their place and is marked "Left" (display
    // only; the ranking and every stored result are unchanged). Never this phone's own row.
    const goneSlot = (slot: number) => {
      const p = roomPlayers.find((x) => x.player_slot === slot);
      return slot !== mySlot && !!p && goneAtEnd(p, seenAt);
    };
    if (isMulti) {
      return withPanel(
        <div ref={podiumShell}>
          <PhoneShell skin="room" results>
            <ResultsAction.Provider value={finalMenu}>
            <RoomChatSlot.Provider value={chatButton}>
            <Podium
              rows={standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap).map((r) =>
                goneSlot(r.slot) ? { ...r, status: "inactive" as const } : r,
              )}
              looks={looks}
              awards={podiumAwards(roomPlayers, results, awardRoundsFor(duel), tieRounds, scoringMode, knockoutMap)}
              mySlot={mySlot}
              results={results}
              tieRounds={tieRounds}
              roundOrder={duel.round_order}
              isHost={canPlayAgain}
              busy={rematchBusy}
              onPlayAgain={() => void handlePlayAgain()}
              onLeave={() => void handleLeave()}
              playOfTheGame={forfeit ? null : <PlayOfTheGame roomId={duel.id} active />}
              share={<RoomShareButton duel={duel} players={players} results={results} me={me} />}
              challenge={forfeit ? null : <Suspense fallback={null}><RoomChallengeButton duelId={duel.id} total={totalScore(results, mySlot)} rounds={duel.round_count ?? TOTAL_ROUNDS} /></Suspense>}
              celebrations={forfeit ? null : <PodiumCelebrations entries={celebrationEntries(standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap))} />}
            />
            </RoomChatSlot.Provider>
            </ResultsAction.Provider>
            <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
            <FinishedGameCounter gameKey={roomGameKey(duel)} from="room" />
          </PhoneShell>
        </div>
      );
    }
    return withPanel(
      <div ref={podiumShell}>
        <PhoneShell skin="room" results>
          <ResultsAction.Provider value={finalMenu}>
          <RoomChatSlot.Provider value={chatButton}>
          <FinalResult
            outcome={
              forfeit ? (iWonForfeit ? "win" : "loss") : duelOutcome(results, mySlot, opponentSlot, tieRounds, scoringMode, duel.round_count ?? TOTAL_ROUNDS)
            }
            note={
              forfeit
                ? iWonForfeit
                  ? `${rivalName} left the game. You win.`
                  : `You left the game. ${forfeit.winner.display_name} wins.`
                : null
            }
            myName={me.display_name}
            opponentName={rivalName}
            myLook={looks.get(mySlot)}
            opponentLook={looks.get(opponentSlot)}
            opponentLeft={goneSlot(opponentSlot)}
            awards={podiumAwards(roomPlayers, results, awardRoundsFor(duel), tieRounds, scoringMode, knockoutMap)}
            looks={looks}
            names={new Map(players.map((p) => [p.player_slot, p.display_name]))}
            mySlot={mySlot}
            opponentSlot={opponentSlot}
            myTotal={totalScore(results, mySlot)}
            opponentTotal={totalScore(results, opponentSlot)}
            breakdown={roundBreakdown(results, mySlot, opponentSlot, duel.round_count ?? TOTAL_ROUNDS)}
            placings={scoringMode === "placings" && !forfeit ? duelPlacings(results, mySlot, opponentSlot, duel.round_count ?? TOTAL_ROUNDS, tieRounds) : null}
            lastPlaces={scoringMode === "placings" && !forfeit ? duelRoundPlaces(results, mySlot, opponentSlot, duel.round_count ?? TOTAL_ROUNDS, tieRounds) : null}
            roundOrder={duel.round_order}
            busy={rematchBusy}
            isHost={canPlayAgain}
            onPlayAgain={() => void handlePlayAgain()}
            onHome={() => void handleLeave()}
            playOfTheGame={forfeit ? null : <PlayOfTheGame roomId={duel.id} active />}
            joulesSinceMs={firstOwnResultMs(results, mySlot)}
            share={<RoomShareButton duel={duel} players={players} results={results} me={me} />}
            challenge={forfeit ? null : <Suspense fallback={null}><RoomChallengeButton duelId={duel.id} total={totalScore(results, mySlot)} rounds={duel.round_count ?? TOTAL_ROUNDS} /></Suspense>}
            series={
              ratedMatchId || roomPlayers.length !== 2
                ? null
                : {
                    roomId: duel.id,
                    roomCode: duel.room_code,
                    series: storedSeries,
                    game: duel.tournament_history?.length ?? 0,
                    winner: (() => {
                      if (forfeit) return forfeit.winner.player_slot;
                      const o = duelOutcome(results, mySlot, opponentSlot, tieRounds, scoringMode, duel.round_count ?? TOTAL_ROUNDS);
                      return o === "win" ? mySlot : o === "loss" ? opponentSlot : null;
                    })(),
                    now,
                    mySlot,
                    themSlot: opponentSlot,
                    myName: me.display_name,
                    themName: rivalName,
                    myLook: looks.get(mySlot),
                    themLook: looks.get(opponentSlot),
                    bothHere: roomPlayers.every((p) => p.status !== "left"),
                    isHost: canPlayAgain,
                    busy: rematchBusy,
                    onPlayAgain: () => void handlePlayAgain(),
                  }
            }
            celebrations={forfeit ? null : <PodiumCelebrations entries={celebrationEntries(standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap)).filter((e) => e.place === 1).map((e) => ({ ...e, cosmetics: { ...e.cosmetics, entrance: null } }))} />}
          />
          </RoomChatSlot.Provider>
          </ResultsAction.Provider>
          <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
          <FinishedGameCounter gameKey={roomGameKey(duel)} from="room" />
        </PhoneShell>
      </div>
    );
  }

  // A knocked-out player watches the rounds they no longer play (stage 9 PR 4): their place, fixed by the shared
  // ranking when they went out, and who is still in. Results, standings and chat as everyone's.
  if (meOut && me && (phase === "intro" || phase === "puzzle" || phase === "reveal")) {
    const outRound = knockoutMap?.get(me.player_slot) ?? round - 1;
    return withPanel(
      <PhoneShell skin="room" backdrop={0.25} topAction={roomAction}>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
          <KnockoutWatcher
            round={round}
            totalRounds={duel.round_count ?? TOTAL_ROUNDS}
            outRound={outRound}
            place={myStanding?.position ?? roomPlayers.length}
            players={roomPlayers.length}
            total={myTotal}
            stillIn={stillInPlayers(roomPlayers, duel.format_state).map((p) => ({ slot: p.player_slot, name: p.display_name }))}
            looks={looks}
          />
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>,
    );
  }

  if ((phase === "intro" || phase === "starting" || phase === "round_title") && introPuzzle) {
    return withPanel(
      // The intro draws the game frame's header itself (RoundIntro, Polish batch R), with a guest's "⋯" menu.
      <PhoneShell gameType={introPuzzle.type} bare>
        {dropout}
        <RoomChatSlot.Provider value={chatButton}>
        <RoundIntro
          topAction={leaveAction}
          round={round}
          totalRounds={duel.round_count}
          type={introPuzzle.type}
          puzzle={introPuzzle}
          dealt={!!puzzle}
          startedAt={
            titleStart !== null
              ? titleStart + phaseTitleMs
              : (phaseStart ?? now)
          }
          now={now}
          outcomes={outcomes}
          ready={me.intro_ready_round >= round}
          readyCount={introReadyCount}
          activeCount={waitCount}
          waitingFor={waitingOn.find((p) => p.player_slot !== mySlot)?.display_name}
          onReady={() => {
            unlockAudio();
            playLock();
            void readyUp(duel.id, round);
          }}
        />
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>
    );
  }

  // "Round over" plays above the board, then above the reveal: the page changes from one to the other in its dark.
  const waitingForHand = settling || roundEnd.holding || !!(hand && serverNow() < hand.swapAt);
  // Prepare the answer behind the last board as soon as the server releases
  // it. Keep its tree and measurements across the swap. No early score,
  // focus, audio or page receipt while the finish and box are in front.
  const prepareAnswer = phase === "reveal" && readingRoom(duel) && puzzle && !isLiveRound(puzzle);
  let staged: React.ReactNode = null;
  const roomIs = roomKind(readRoomSettings(duel.selected_categories).settings);
  const tvLost = tvLostNote && puzzle ? lostWords(roomIs, partyGames().includes(puzzle.type), round) : null;
  const overHand = (screen: React.ReactNode) => (
    <>
      <HeaderNoteSlot.Provider
        value={
          tvLost ? (
            <p role="status" data-tv-lost-note="" className="game-frame-note">
              {tvLost.title}.<br />
              The TV lost the room.
            </p>
          ) : null
        }
      >
        {screen}
      </HeaderNoteSlot.Provider>
      {staged}
      {PARTY_WAITS_FOR_TV && roomTv.status.tv === "lost" && !onPhones && !tvOpen && puzzle && partyGames().includes(puzzle.type) ? (
        <Suspense fallback={null}>
          <RoomTvLost duel={duel} players={roomPlayers} looks={looks} onScan={() => setTvOpen(true)} onPhones={() => setOnPhones(true)} />
        </Suspense>
      ) : null}
      {PARTY_WAITS_FOR_TV && tvOpen && has.tv ? connectTv : null}
      {hand && puzzle && !settling && serverNow() < hand.endsAt ? <HandMoment key={stateKey} plan={hand} type={puzzle.type} /> : null}
    </>
  );
  if (phase === "reveal" && puzzle && LiveAfter && isLiveRound(puzzle) && !settling && !(hand && serverNow() < hand.swapAt))
    return overHand(withPanel(
      <PhoneShell constrained gameScreen reveal gameType={puzzle.type}>
        <Suspense fallback={null}>
          <RankedRoom.Provider value={liveRanked ?? null}>
            <LiveAfter
              key={stateKey}
              roomId={duel.id}
              round={round}
              puzzle={puzzle}
              mine={liveMine}
              record={liveOver?.key === stateKey ? liveOver.record : undefined}
              ending={liveOver?.key === stateKey ? liveOver.how : null}
              people={livePeople}
              // Other players' rows stay unreadable until late answers stop: until then the reveal's own word for them, as its chart's.
              scores={Object.fromEntries([...(currentReveal?.progress ?? []).map((g) => [g.playerSlot, g.score]), ...results.filter((r) => r.round_number === round).map((r) => [r.player_slot, r.score ?? 0])])}
              mySlot={mySlot}
              label={liveRanked ? `Ranked, game ${round} of ${duel.round_count ?? TOTAL_ROUNDS}` : `Round ${round} of ${duel.round_count ?? TOTAL_ROUNDS}`}
              secondsLeft={phaseStart === null ? 0 : Math.max(0, Math.ceil((phaseStart + revealPhaseMs(duel, puzzle) - now) / 1000))}
              next={liveRanked ? (liveRanked.over ? "Match result" : "Match score") : round >= (duel.round_count ?? TOTAL_ROUNDS) ? "Final scores" : "Round results"}
              onReplay={(record) => (liveMine || record) && onReplay({ puzzle, mine: liveMine, record, people: livePeople, mySlot })}
            />
          </RankedRoom.Provider>
        </Suspense>
      </PhoneShell>
    ));
  if (phase === "reveal" && puzzle && (!waitingForHand || (prepareAnswer && currentReveal))) {
    const answer = withPanel(
      <PhoneShell constrained gameScreen reveal gameType={puzzle?.type}>
        <AnswerReveal
          round={round}
          revealMs={roomRevealMs(currentReveal?.puzzle ?? puzzle) + paceMs - (overAt !== null ? settleMs(duel, puzzle) : 0)}
          // With the pace, the room's view comes at the same moment on every phone; two players meet head to head.
          roomViewAt={overAt !== null ? overAt + handMs(duel) + answerArrivalMs(duel) + PACE_ANSWER_MS : undefined}
          totalRounds={duel.round_count ?? TOTAL_ROUNDS}
          puzzle={currentReveal?.puzzle ?? puzzle}
          answersReady={!!currentReveal && !currentReveal.awaitingAnswer}
          myAnswer={myResult?.answer ?? null}
          myCorrect={!!myResult?.is_correct}
          myReactionAvgMs={myResult?.reaction_avg_ms ?? null}
          myMsRemaining={myResult?.ms_remaining ?? 0}
          myScore={myResult ? myResult.score : null}
          finalRound={round >= (duel.round_count ?? TOTAL_ROUNDS)}
          players={roomPlayers
            // The final round's reveal shows my own score only (stage 4 PR 4.4): no Who's ahead, no finished names.
            .filter((p) => round < (duel.round_count ?? TOTAL_ROUNDS) || p.player_slot === mySlot)
            .filter((p) => p.status !== "left" || resultFor(results, p.player_slot, round))
            .map((p) => {
              const row = resultFor(results, p.player_slot, round);
              const reveal = (row?.extra as Record<string, unknown> | null | undefined)?.["reveal"];
              // Other players' rows stay unreadable until late answers stop; the
              // reveal fetch carries where their runs ended and their stored score (to place markers).
              const progress = currentReveal?.progress?.find((g) => g.playerSlot === p.player_slot);
              const axis = progress?.axis;
              return {
                slot: p.player_slot,
                name: p.display_name,
                isMe: p.player_slot === mySlot,
                look: looks.get(p.player_slot),
                // Places their marker on the chart (no figure is drawn): their result row once readable,
                // else the reveal's progress entry.
                score: row ? row.score : (progress?.score ?? null),
                reveal: row
                  ? ((reveal as ArcadeRevealData | undefined) ?? null)
                  : axis
                    ? { axis, lines: [], tiles: [], outcome: "time" as const }
                    : null,
              };
            })}
          myExtra={myResult?.extra ?? null}
          held={waitingForHand || (!!hand && serverNow() < hand.endsAt)}
          startedAt={(overAt ?? phaseStart ?? now) + handMs(duel)}
          now={now}
          // Stage 8 PR 8: "Challenge a friend" once the round stops taking answers (every player still in the room has
          // answered it; oneGameChallenge.ts roundAnswersIn, the server's own rule), from this player's own stored result.
          challenge={
            myResult &&
            !isLiveRound(puzzle) &&
            roundAnswersIn(roomPlayers.map((p) => ({ status: p.status, answered: (p.submitted_round ?? 0) >= round }))) ? (
              <ChallengeAFriendButton
                source={{ kind: "room", ref: roomResultRef(duel.id, duel.tournament_history?.length ?? 0, round) }}
                type={puzzle.type}
                score={myResult.score}
               
              />
            ) : undefined
          }
        />
      </PhoneShell>
    );
    if (!prepareAnswer) return overHand(answer);
    staged = (
      <div inert={waitingForHand} aria-hidden={waitingForHand || undefined}
        style={waitingForHand ? { position: "fixed", inset: 0, visibility: "hidden" } : { display: "contents" }}>
        {answer}
      </div>
    );
    if (!waitingForHand) return overHand(null);
  }

  // A rated 4- or 8-player match between games: the format slot's Between screen in place of the round results table
  // and the standings, inside those two screens (their dropout banner, chat and shell unchanged). A 1v1 has no Between,
  // so this is null and the room's own screens play exactly as before.
  const ratedBetween =
    ratedMatchId && ratedFormat && isBetweenPhase(phase) && betweenFor(ratedFormat) ? (
      <RatedBetween
        matchId={ratedMatchId}
        format={ratedFormat}
        phase={phase}
        elapsedMs={now - (phaseStart ?? now)}
        round={round}
        totalRounds={duel.round_count ?? TOTAL_ROUNDS}
      />
    ) : null;

  // A rated 1v1 between games (phase 2 step 3): the match header over the room's own round result and standings,
  // both players' cards, "Game N of M" and the games won from the room's own round outcomes (display only).
  const ratedHeader =
    ratedMatchId && !isMulti && !ratedBetween && isBetweenPhase(phase) ? (
      <RatedRoomMatchHeader
        matchId={ratedMatchId}
        game={round}
        myWins={ratedWon.a}
        theirWins={ratedWon.b}
      />
    ) : null;

  // The run's result for this game is on its way: never a screen that says the game was won against nobody.
  if (recordedWaiting && (phase === "result" || phase === "standings")) {
    return (
      <PhoneShell skin="room">
        <SkeletonPage label="Loading the result" rows={2} card />
      </PhoneShell>
    );
  }

  if (phase === "result") {
    const autoSeconds = Math.max(
      0,
      Math.ceil((NEXT_ROUND_AUTO_MS + paceMs - (now - (phaseStart ?? now))) / 1000),
    );
    // The final round (stage 4 PR 4.4, approved 30 Nov 2026): "Scores are in", my score and everyone's finished tick,
    // no Continue (the room's timer moves on to the winner reveal), drawn in the results layout below (the same shell
    // and dropout banner). A rated 4- or 8-player match keeps its Between.
    // Who finished the last round, from `submitted_round` (no score): their results are held until the winner reveal.
    const finishedSlots = new Set(players.filter((p) => p.submitted_round === round).map((p) => p.player_slot));
    if (recordedRun) finishedSlots.add(opponentSlot);
    const scoresAreIn = round >= duel.round_count && !ratedBetween;
    if (sealUp && scoresAreIn && phaseStart !== null)
      return (
        <>
          <SealMoment key={stateKey} startedAt={phaseStart} seats={seats} />
          {/* Under it. A time so far ahead that it stands on its first frame, silent; the real one starts with its own phase. */}
          {serverNow() >= phaseStart + SEAL_UNDER_MS ? <div aria-hidden="true" inert className="mstage-under">{winnerScreen(phaseStart + 600_000)}</div> : null}
        </>
      );
    if (isMulti || ratedBetween || scoresAreIn) {
      return withPanel(
        <PhoneShell skin="room" backdrop={0.25} gameType={puzzle?.type} topAction={roomAction}>
          {dropout}
          {scoresAreIn ? ratedHeader : null}
          {puzzle && !ratedBetween ? <CategoryPill category={puzzleDef(puzzle.type).category} className="self-start" /> : null}
          <RoomChatSlot.Provider value={chatButton}>
          {scoresAreIn ? <ScoresAreIn roundTitle={roundTitle} rows={table} looks={looks} mySlot={mySlot} finished={finishedSlots} /> : ratedBetween ?? <RoundResultsTable
            roundTitle={roundTitle}
            gameType={puzzle?.type}
            best={bestLine}
            rows={table}
            times={roundTimes}
            clockMs={roundClock}
            scoreOnly={scoreOnlyVerdict(puzzle?.type)}
            looks={looks}
            mySlot={mySlot}
            autoSeconds={autoSeconds}
            finalRound={round >= duel.round_count}
            continueState={continueState}
            highlight={
              <RoundHighlight
                roomId={duel.id}
                round={round}
                active={phase === "result"}
                players={table.length}
                type={puzzle?.type}
                won={roundTopSlots(table).length > 0}
                msLeft={NEXT_ROUND_AUTO_MS + paceMs - (now - (phaseStart ?? now))}
              />
            }
          />}
          </RoomChatSlot.Provider>
          <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
        </PhoneShell>
      );
    }
    return withPanel(
      <PhoneShell skin="room" backdrop={0.25} gameType={puzzle?.type} topAction={roomAction}>
        {dropout}
        {ratedHeader}
        {puzzle ? <CategoryPill category={puzzleDef(puzzle.type).category} className="self-start" /> : null}
        <RoomChatSlot.Provider value={chatButton}>
        <RoundResult
          gameType={puzzle?.type}
          roundTitle={roundTitle}
          best={bestLine}
          myName={me.display_name}
          opponentName={opponentName}
          myLook={looks.get(mySlot)}
          opponentLook={looks.get(opponentSlot)}
          mySlot={mySlot}
          opponentSlot={opponentSlot}
          myRoundScore={myResult?.score ?? 0}
          myRoundSurvived={myStanding?.roundSurvived}
          myVerdict={roundVerdict({ roundCorrect: myResult ? myResult.is_correct : null, roundScore: myResult?.score ?? 0 }, scoreOnlyVerdict(puzzle?.type))}
          mySummary={myStanding?.summary ?? "No answer"}
          myTime={formatElapsed(roundTimes.get(mySlot) ?? null, roundClock)}
          opponentRoundScore={opponentResult?.score ?? 0}
          opponentRoundSurvived={opponentStanding?.roundSurvived}
          myRoundFact={myStanding?.roundFact}
          opponentRoundFact={opponentStanding?.roundFact}
          opponentVerdict={roundVerdict({
            roundCorrect: opponentResult ? opponentResult.is_correct : null,
            roundScore: opponentResult?.score ?? 0,
          }, scoreOnlyVerdict(puzzle?.type))}
          opponentSummary={opponentStanding?.summary ?? "No answer"}
          opponentTime={formatElapsed(roundTimes.get(opponentSlot) ?? null, roundClock)}
          autoSeconds={autoSeconds}
          finalRound={round >= duel.round_count}
          continueState={continueState}
          highlight={
            <RoundHighlight
              roomId={duel.id}
              round={round}
              active={phase === "result"}
              players={3}
              type={puzzle?.type}
              won={roundTopSlots(table).length > 0}
              msLeft={NEXT_ROUND_AUTO_MS + paceMs - (now - (phaseStart ?? now))}
            />
          }
        />
        </RoomChatSlot.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>
    );
  }

  if (phase === "standings" && lead && leadEnds !== null && serverNow() < leadEnds && leadSkipped !== stateKey && phaseStart !== null)
    return <LeadMoment key={stateKey} startedAt={phaseStart} lead={lead} short={lead.ms === LEAD_SHORT_MS} round={round} rounds={duel.round_count ?? TOTAL_ROUNDS} seats={seats} onSkip={() => void (hostMovesOn || setLeadSkipped(stateKey))} />;
  if (phase === "standings") {
    const autoSeconds = Math.max(0, Math.ceil((standingsPhaseMs(lead) + paceMs - (now - (phaseStart ?? now))) / 1000));
    // Above Continue: the round's winner (or those level on the top score) and the next round's game.
    const topSlots = roundTopSlots(table);
    const roundWinners = table.filter((row) => topSlots.includes(row.slot));
    // A Mystery round's game is masked ("mystery") and the underdog's final isn't in the order until it's picked: no card.
    const nextRaw = duel.round_order?.[round];
    const nextType = isLiveType(nextRaw) ? nextRaw : undefined;
    const extras = {
      winners: roundWinners.map((row) => ({ slot: row.slot, name: row.name })),
      winnerScore: roundWinners[0]?.roundScore ?? 0,
      game: puzzle?.type,
      next: round < (duel.round_count ?? TOTAL_ROUNDS) && nextType ? nextType : null,
    };
    return withPanel(
      <PhoneShell skin="room" results gameType={puzzle?.type} topAction={ratedBetween || knockout ? roomAction : undefined}>
        {dropout}
        {ratedHeader}
        {puzzle && !ratedBetween && knockout ? <CategoryPill category={puzzleDef(puzzle.type).category} className="self-start" /> : null}
        <ResultsAction.Provider value={roomAction}>
        <RoomChatSlot.Provider value={chatButton}>
        {ratedBetween ?? (knockout ? (
          <KnockoutStandings
            round={round}
            totalRounds={duel.round_count ?? TOTAL_ROUNDS}
            rows={roomPlayers
              .filter((p) => !isKnockedOut(knockout, p.player_slot, round - 1))
              .map((p) => {
                const r = resultFor(results, p.player_slot, round);
                const limit = puzzleTimeLimitMs(puzzle);
                return {
                  slot: p.player_slot,
                  name: p.display_name,
                  score: r?.score ?? 0,
                  total: totalScore(results.filter((x) => x.round_number <= round), p.player_slot),
                  timeMs: r ? Math.max(0, limit - r.ms_remaining) : limit,
                  match: liveVerdict(r?.extra),
                };
              })}
            outThisRound={knockout.out.filter((o) => o.round === round).map((o) => o.slot)}
            outEarlier={knockout.out
              .filter((o) => o.round < round)
              .sort((a, b) => b.round - a.round)
              .map((o) => ({ slot: o.slot, round: o.round, name: roomPlayers.find((p) => p.player_slot === o.slot)?.display_name ?? "Player" }))}
            looks={looks}
            mySlot={mySlot}
            autoSeconds={autoSeconds}
            continueState={continueState}
            next={extras.next}
          />
        ) : isMulti ? (
          <Standings
            leadShown={!!lead}
            round={round}
            totalRounds={duel.round_count ?? TOTAL_ROUNDS}
            rows={table}
            looks={looks}
            mySlot={mySlot}
            autoSeconds={autoSeconds}
            continueState={continueState}
            extras={extras}
          />
        ) : (
          <DuelOverall
            round={round}
            totalRounds={duel.round_count ?? TOTAL_ROUNDS}
            rows={table}
            looks={looks}
            mySlot={mySlot}
            autoSeconds={autoSeconds}
            continueState={continueState}
            extras={extras}
          />
        ))}
        </RoomChatSlot.Provider>
        </ResultsAction.Provider>
        <RoomChat chat={chat} myUserId={myKey} players={players} looks={looks} available={chatAvailable} screenLabel={chatLabel} bar={false} />
      </PhoneShell>
    );
  }

  const clockActive = clockStart !== null && now >= clockStart;
  const Stage = puzzle ? GameStage : null;
  // Live "finished" pings (finishedPings.ts): over the frame header's name and context line; never
  // the board, the timer or the score. A puzzle's strip runs the header's width under the timer bar, one 24 px line
  // (game-fx.css; the rooms audit's F5); an arcade's sits in the header's left column, two lines.
  // Not once the live standings are up: they tick each finisher themselves, and the strip lay over their first line (the
  // room playthrough, 24 Dec 2026).
  const standingsUp = !!myResult && !boardHeld && finishedWatching && !roundEnd.holding && !crowdFieldOf(puzzle);
  const pingStrip = finishedPings.length && !standingsUp && !tickerOn ? (
    <FinishedPingStrip pings={finishedPings} looks={looks} lines={isArcadeScreenType(puzzle?.type) ? 2 : 1} />
  ) : null;
  // During the round, unread chat shows only as a small dot on the header's score (chatNotice.ts).
  // A player still playing has chat held (stage 3 PR 5): no dot until they finish; the dot stays for the intro and reveal.
  const chatDot = showRoundChatDot(chat.unread, chatAvailable) && !chatHeld ? <RoundChatDot unread={chat.unread} /> : null;
  // The frame's score block: my room total, with my place (3+ players) or the opponent's total under it.
  const frameScore = ratedMatchId && !isMulti ? (
    // Rated (wave 3): both players' scores for this game, the opponent's hidden for its final 20 % (W3b's rule).
    <RatedRoomScore
      matchId={ratedMatchId}
      round={round}
      storedScore={myResult ? myResult.score : null}
      leftMs={myResult ? 0 : runMs !== null ? arcadeMsRemaining(runMs) : msRemaining}
      limitMs={runMs ?? timeLimitMs}
      active={clockActive && !myResult}
      extra={chatDot}
    />
  ) : isMulti ? (
    <FrameScore
      value={myStanding?.points ?? myTotal}
      note={`${ordinal(myStanding?.position ?? 1)} of ${roomPlayers.length}`}
      extra={chatDot}
      stored={myResult ? myResult.score : null}
    />
  ) : (
    <FrameScore
      value={myStanding?.points ?? myTotal}
      note={<span className="text-opponent">{rivalSeat?.display_name ?? "Opponent"} {opponentStanding?.points ?? opponentTotal}</span>}
      extra={chatDot}
      stored={myResult ? myResult.score : null}
    />
  );
  // A ranked 1v1 on a phone: the signed score bar in the header's place (docs/rated/score-bar.md); a computer keeps the block above.
  const duelBar = ratedMatchId && !isMulti && !isLiveRound(puzzle) && layoutMode !== "desktop" && puzzle && stateKey ? (parts: { timer: React.ReactNode; menu: React.ReactNode }) => (
    <DuelScoreBar
      {...parts}
      matchId={ratedMatchId}
      storedScore={myResult ? myResult.score : null}
      leftMs={myResult ? 0 : runMs !== null ? arcadeMsRemaining(runMs) : msRemaining}
      limitMs={runMs ?? timeLimitMs}
      active={clockActive && !myResult}
      extra={chatDot}
      games={duel.round_count ?? TOTAL_ROUNDS}
      outcomes={outcomes}
      ticker={{
        roundKey: stateKey, round, live: phase === "puzzle", puzzle, arcade: isArcadeScreenType(puzzle.type), mySlot,
        seats: shownPlayers.map((p) => ({ slot: p.player_slot, name: p.display_name ?? "" })),
        finished: roomPlayers.filter((p) => p.submitted_round === round || (p.player_slot === mySlot && myResult)).map((p) => p.player_slot),
        out: !!myResult && endedOut(puzzle.type, myResult.extra, myResult.ms_remaining),
        ranked: true, dark: liveDark(round, duel.round_count ?? TOTAL_ROUNDS), quietFromMs,
      }}
    />
  ) : undefined;
  // The final round's gold "FINAL ROUND" replaces the header's "Round n of N" (lane B PR 4); the label below stays the one source of
  // the round text, and this optional override comes after it.
  const finalLabel: { label?: React.ReactNode } = richMoments && isFinalRound(round, duel.round_count ?? TOTAL_ROUNDS) ? { label: <FinalRoundTag /> } : {};
  return overHand(withPanel(
    <PhoneShell constrained gameScreen play oneColumn={isLiveRound(puzzle)} gameType={puzzle?.type}>
      <GameLayout
        {...(isLiveRound(puzzle) ? { header: <div ref={setLiveHead} /> } : null)}
        label={`Round ${round} of ${duel.round_count ?? TOTAL_ROUNDS}`}
        {...finalLabel}
        level={puzzle ? puzzleLevel(puzzle) : undefined}
        title={puzzle ? puzzleName(puzzle.type) : ""}
        onHelp={() => setHelpOpen(true)}
        progress={<RoundPips currentRound={round} outcomes={outcomes} totalRounds={duel.round_count ?? TOTAL_ROUNDS} />}
        score={frameScore}
        bar={duelBar}
        // The avatar header styles draw a one-on-one room's opponent beside the score.
        opponent={!isMulti && opponent ? <RoomMiniCard slot={opponentSlot} name={opponent.display_name ?? "Opponent"} look={looks.get(opponentSlot)} size={36} /> : undefined}
        ping={pingStrip}
        ticker={
          tickerOn && !duelBar && puzzle && stateKey ? (
            <EventTicker
              roundKey={stateKey}
              round={round}
              live={phase === "puzzle"}
              puzzle={puzzle}
              arcade={isArcadeScreenType(puzzle.type)}
              mySlot={mySlot}
              seats={shownPlayers.map((p) => ({ slot: p.player_slot, name: p.display_name ?? "" }))}
              finished={roomPlayers.filter((p) => p.submitted_round === round || (p.player_slot === mySlot && myResult)).map((p) => p.player_slot)}
              out={!!myResult && endedOut(puzzle.type, myResult.extra, myResult.ms_remaining)}
              ranked={!!ratedMatchId}
              dark={liveDark(round, duel.round_count ?? TOTAL_ROUNDS)}
              quietFromMs={quietFromMs}
              looks={looks}
            />
          ) : undefined
        }
        timer={
          showTimer ? (
            <TimerBar
              msRemaining={roundEnd.clockMs !== null ? roundEnd.clockMs : myResult || phase === "reveal" ? 0 : runMs !== null ? arcadeMsRemaining(runMs) : msRemaining}
              totalMs={play?.runMs ?? timeLimitMs}
              endedEarly={(runMs !== null && arcadeEndedEarly(runMs)) || (!!myResult && myResult.ms_remaining > 250)}
              runOver={runMs !== null && arcadeEndedEarly(runMs)}
              active={clockActive && !myResult && !roundEnd.clockMs}
            />
          ) : undefined
        }
        beforeGame={
          puzzle?.type === "balance" ? (
            <div id={`balance-progress-${stateKey}`} className="h-3 w-full shrink-0" />
          ) : undefined
        }
        locked={!!myResult}
        held={boardHeld}
        finishing={roundEnd.holding}
        overlay={
          <>
            {puzzle && (
              <PuzzleHelp type={puzzle.type} open={helpOpen} onClose={() => setHelpOpen(false)} level={levelOfPuzzle(puzzle)} words={liveWordsOf(puzzle, !!ratedMatchId)} />
            )}
            {/* Nor over a live field: it ends for everybody at once, on its own screen, and nobody is waited for before the reveal. */}
            {roundEnd.holding || crowdFieldOf(puzzle) ? null : <>
            {myResult && !boardHeld && (finishedWatching ? (
              // Stage 3 PR 5: the live standings over the locked, dimmed board (the board keeps its size and its stamp).
              // Over the phone's status panel too (z-index 2, game-fx.css), so one screen shows.
              <div className="absolute inset-0 z-10">
                <LiveStandings
                  players={players}
                  round={round}
                  mySlot={mySlot}
                  myScore={myResult.score ?? null}
                  msLeft={settling ? 0 : msRemaining}
                  looks={looks}
                  chatButton={chatButton}
                  tray={<ReactionTray myKey={myKey} onReact={(code) => void chat.react(code)} />}
                  floats={<ReactionFloats reactions={watchReactions.reactions} slotOf={(key) => players.find((p) => isSeat(p, key))?.player_slot} youKey={myKey} />}
                  reactionsLine={whilePlayingLine(watchReactions.sentWhilePlaying)}
                  onFollow={followable ? follow : watchRound ? follow : undefined}
                  covered={followSeat !== null}
                />
                {followSeat !== null && puzzle && duel ? (
                  // Follow (stage 3 PR 8) over the standings, which stay mounted under it (covered: hidden from touch and
                  // screen readers) so Back returns to them as they were.
                  <div className="absolute inset-0">
                    <Suspense fallback={null}>
                      {watchRound ? (
                        <RoomWatch
                          roomId={duel.id}
                          round={round}
                          rounds={duel.round_count ?? TOTAL_ROUNDS}
                          puzzle={puzzle}
                          arcade={watchRound.arcade}
                          game={puzzleName(puzzle.type)}
                          startMs={watchRound.startMs}
                          endMs={watchRound.endMs}
                          players={players}
                          mySlot={mySlot}
                          myScore={myResult.score ?? null}
                          seat={followSeat}
                          looks={looks}
                          gameLooks={followLooks?.key === `${duel.id}:${round}` ? followLooks.looks : undefined}
                          onSeat={(seat) => setFollowingSeat({ round, seat })}
                          onBack={() => setFollowingSeat(null)}
                        />
                      ) : (
                      <FollowView
                        roomId={duel.id}
                        round={round}
                        roundCount={duel.round_count ?? TOTAL_ROUNDS}
                        dark={roundDark}
                        puzzle={puzzle}
                        players={players}
                        mySlot={mySlot}
                        seat={followSeat}
                        looks={looks}
                        gameLookOf={(seat) => (followLooks?.key === `${duel.id}:${round}` ? followLooks.looks?.[String(seat)] : undefined)}
                        context={`${puzzleName(puzzle.type)} · Round ${round} of ${duel.round_count ?? TOTAL_ROUNDS}`}
                        onSwitch={(seat) => setFollowingSeat({ round, seat })}
                        onBack={() => setFollowingSeat(null)}
                      />
                      )}
                    </Suspense>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <span className="animate-stamp-in rounded-lg border-2 border-primary px-4 py-2 font-display jz-text-body font-bold uppercase tracking-widest text-primary">
                  Locked
                </span>
                <span className="flex items-center gap-2 jz-text-label text-muted-foreground">
                  {isMulti ? "Waiting for other players" : opponent?.display_name ? `Waiting for ${opponent.display_name}` : "Waiting for opponent"} <Dots />
                </span>
              </div>
            ))}
            </>}
            {roundEnd.layer}
          </>
        }
      >
        {puzzle && duel && LiveRound && isLiveRound(puzzle) ? (
          <Suspense fallback={null}>
            <RankedRoom.Provider value={liveRanked ?? null}>
              <LiveRound key={stateKey} roomId={duel.id} round={round} puzzle={puzzle} mySlot={mySlot} onOver={(how, record) => setLiveOver({ key: stateKey, how, record })} people={livePeople} head={liveHead} final={isFinalRound(round, duel.round_count ?? TOTAL_ROUNDS)} onHelp={() => setHelpOpen(true)} />
            </RankedRoom.Provider>
          </Suspense>
        ) : puzzle && Stage && (
          // Keyed by the round alone: mounted once, never re-keyed by room updates.
          <SteadyOrPlain
            Stage={Stage}
            steady={isArcadeScreenType(puzzle?.type)}
            key={stateKey}
            stateKey={stateKey}
            puzzle={puzzle}
            phaseStartedAt={puzzleStart ?? play?.startedAt ?? now}
            now={now}
            locked={!!myResult}
            closed={buzzed !== "" && buzzed === stateKey}
            onSubmit={handleSubmit}
            onDraftAnswer={handleDraftAnswer}
            checkWord={handleCheckWord}
            checkMoves={handleCheckMoves}
          />
        )}
      </GameLayout>
      {finishedWatching ? (
        <RoomChat
          chat={chat}
          myUserId={myKey}
          players={players}
          looks={looks}
          available={chatAvailable}
          screenLabel={chatLabel}
          bar={false}
          heldNote={heldChatLine(stillPlayingNames(players, round, mySlot))}
        />
      ) : null}
    </PhoneShell>
  ));
}
