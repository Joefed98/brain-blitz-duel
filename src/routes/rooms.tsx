import { FitText } from "@/components/app/FitText";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { TermsScreen } from "@/components/beta/TermsScreen";
import { Button, CodeInput, Icon, Input, LoadingMark, Panel, SectionHeader } from "@/design/components";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { PublicGameCard } from "@/components/app/PublicGameCard";
import { ChallengeCard } from "@/components/challenge/ChallengeCard";
import { useDailyStatus } from "@/components/daily/DailyCard";
import { PlaySlot } from "@/components/app/PlaySlot";
import { MyMiniCard } from "@/components/identity/MyMiniCard";
import { SubPageHeader } from "@/components/home/SubPageHeader";
import { useClock } from "@/components/app/useClock";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { NameSuggestions } from "@/components/account/AccountParts";
import { PUBLIC_GAMES } from "@/config/publicGames";
import { writePlayCards } from "@/lib/playCards";
import { MAX_PLAYERS } from "@/lib/duel/types";
import { nameOrGenerated } from "@/components/account/generatedName";
import { getStoredName } from "@/lib/duel/session";
import { ROOM_CODE_LENGTH, codeFromInput } from "@/lib/duel/roomLink";
import { useLastOpenRoom } from "@/lib/home/lastRoom";
import { rememberedLook, type PlayerLook } from "@/lib/duel/playerLook";
import { scheduledGames, upcomingGames, type PublicGame } from "@/lib/publicSchedule";
import { screenMusic, unlockAudio } from "@/lib/sound";
import { celebrationSound, celebrationsOn } from "@/lib/fx/celebrations";
import { APP_NAME } from "@/lib/brand";
import { useHomeBed } from "@/lib/useScreenMusic";
import { GUEST_NAME_MAX } from "@/lib/names/username";
import { useAccountName } from "@/lib/account/accountApi";
import { useRoomStart, type RoomStartMode } from "@/lib/home/useRoomStart";
import { KindChooser } from "@/components/rooms/KindChooser";
import type { RoomKind } from "@/lib/party/kind";
import { featureBuilt } from "@/lib/roomFeatures/features";
import { askRoomFeatures } from "@/lib/roomFeatures/useRoomFeatures";

/**
 * Rooms (phase 2 step 3, 14 Nov 2026; Joe: reached from Play → Rooms): everything for playing with friends in a room,
 * moved here from Home unchanged in behaviour: Create a room (with the guest name field for guests), Join with a
 * code, Rejoin your last room while it is open, the next public game with Add to calendar, and Challenge a friend.
 * The late cards keep their PlaySlots (playCards.ts), reserved before the first paint, so nothing jumps.
 */
/** How long after the page arrives an empty-code Join tap is taken for Home's double tap, ms (M4). */
const JOIN_ARRIVAL_GUARD_MS = 450;

export const Route = createFileRoute("/rooms")({
  head: () => ({ meta: [{ title: `Rooms · ${APP_NAME}` }] }),
  component: OfflineRooms,
});

function OfflineRooms() {
  return (
    <OnlineOnly live body="Rooms need a connection. Practice still works.">
      <Rooms />
    </OnlineOnly>
  );
}

/** The longest Create a room waits to hear whether this host chooses a kind, ms; then the room is made as ever. */
const KINDS_ASK_MS = 4_000;

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

const slotState = (settled: boolean, show: boolean) => (!settled ? "pending" : show ? "show" : "hide");

function Rooms() {
  const navigate = useNavigate();
  const router = useRouter();
  const [name, setName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [code, setCode] = useState("");
  const accountName = useAccountName();
  const room = useRoomStart();
  const nameRef = useRef<HTMLInputElement | null>(null);
  // M4 (motion audit, Dec 2026): Home's Join and this page's Join sit in the same place and the page change is instant, so
  // a quick double tap on Home's lands its second tap here. An empty-code Join this soon after the page arrives is that
  // second tap, never a try: nothing happens (no error, no shake).
  const arrivedAt = useRef(typeof performance === "undefined" ? 0 : performance.now());
  const [look, setLook] = useState<PlayerLook>({ colour: 0, icon: null });
  const [games, setGames] = useState<PublicGame[]>([]);
  // Set after mount: until then the name row keeps the height reserved before the first paint.
  const [mounted, setMounted] = useState(false);
  const publicSlot = useRef<HTMLDivElement | null>(null);

  useBeforePaint(() => {
    const stored = getStoredName();
    // Pre-filled with a generated name when none is stored yet (P3: one tap to go; the box stays open to change it).
    setName(nameOrGenerated(stored));
    setEditingName(stored.trim() === "");
    const remembered = rememberedLook();
    setLook({ colour: remembered.colour ?? 0, icon: remembered.icon ?? null });
    setGames(scheduledGames());
    setMounted(true);
  }, []);
  // The app-wide home bed carries on here (the lobby gives way to its own).
  useHomeBed(true, screenMusic("music_home"));

  const lastRoom = useLastOpenRoom();
  // Friend challenges (hidden until their tables exist: ChallengeCard): the daily status call answers for them.
  const daily = useDailyStatus();
  const challenges = daily.settled ? daily.status?.challenges === true : null;
  useEffect(() => {
    if (challenges !== null) writePlayCards({ challenges });
  }, [challenges]);
  const now = useClock(games.flatMap((g) => [g.lobbyAt, g.startsAt]));
  const nextGame = upcomingGames(now, games)[0] ?? null;
  // The public game card's height, for the next visit's first paint (0: none).
  useEffect(() => {
    if (!mounted) return;
    writePlayCards({ publicH: nextGame ? Math.round(publicSlot.current?.getBoundingClientRect().height ?? 0) : 0 });
  }, [mounted, nextGame]);

  const focusName = () => {
    setEditingName(true);
    requestAnimationFrame(() => nameRef.current?.focus());
  };
  // The path last tapped: its own panel shows what went wrong.
  const [tried, setTried] = useState<RoomStartMode>("join");
  const start = (mode: RoomStartMode, kind?: RoomKind) => {
    setTried(mode);
    void room.start(mode, accountName ?? name, code, () => {
      setChoosing(false);
      focusName();
    }, kind);
  };
  // The kind of room (2 Jan 2027, docs/rooms-tv-jan2.md): a host the door lets in chooses it from three pictures first. In a build without
  // them, and for everybody else, Create a room is the tap it always was.
  const [choosing, setChoosing] = useState(false);
  const [asking, setAsking] = useState(false);
  const create = async () => {
    if (!featureBuilt("kinds")) return start("create");
    setAsking(true);
    const has = await Promise.race([askRoomFeatures(null), new Promise<null>((no) => setTimeout(() => no(null), KINDS_ASK_MS))]);
    setAsking(false);
    if (has?.kinds) setChoosing(true);
    else start("create");
  };
  const making = asking || room.busy === "create";
  const problem = room.error ? (
    <p role="alert" className="jz-text-label text-warn">
      {room.error}
    </p>
  ) : null;

  if (room.termsFor) return <TermsScreen onAgree={room.agree} onDecline={room.decline} />;

  if (choosing)
    return (
      <KindChooser
        busy={room.busy !== null}
        problem={tried === "create" ? problem : null}
        onBack={() => {
          room.clearError();
          setChoosing(false);
        }}
        onCreate={(kind) => start("create", kind)}
      />
    );

  return (
    <PhoneShell skin="play" results>
      <div className="jz-page-stack hp-page rl-rooms" data-rooms-page>
        <SubPageHeader title="Rooms" />
        {/* The final Captain Joulz in a ring of sixteen lit seats, one in each player's colour (24 Dec 2026; baked once from
            the Captain's 3D model, docs/design/rooms-lobby/). Its room is held from the first paint. */}
        <div className="rl-hero">
          <img src="/rooms/captain-seats.webp" alt="" width={836} height={696} decoding="async" fetchPriority="high" />
          <p className="rl-hero-line">Up to {MAX_PLAYERS} players</p>
        </div>

        {/* Join with a code: the page's one gold button. */}
        <Panel as="section" pad aria-label="Quick play" className="rl-panel">
          <div className="rl-field">
            <label htmlFor="name" className="rl-label">
              {accountName ? "Playing as" : "Display name"}
            </label>
            {/* Its height is set before the first paint from whether a name is stored (app-shell.css). */}
            <div data-name-row data-editing={mounted ? String(editingName && !accountName) : undefined}>
              <div className="rl-name">
                <MyMiniCard guestLook={look} guestName={accountName ?? name} size={40} />
                {editingName && !accountName ? (
                  <Input
                    id="name"
                    aria-label="Display name"
                    ref={nameRef}
                    value={name}
                    maxLength={GUEST_NAME_MAX}
                    placeholder="Your name"
                    autoComplete="nickname"
                    onChange={(e) => {
                      room.clearError();
                      setName(e.target.value);
                    }}
                  />
                ) : accountName ? (
                  <FitText className="rl-name-text jz-name">{accountName}</FitText>
                ) : (
                  <button type="button" onClick={focusName} aria-label={`Change your name, ${name}`} className="rl-name-box press">
                    <FitText className="rl-name-text jz-name">{name}</FitText>
                    <Icon name="edit" size={22} />
                  </button>
                )}
              </div>
            </div>
          </div>
          <NameSuggestions
            names={room.suggestions}
            onPick={(picked) => {
              setName(picked);
              room.clearError();
              room.clearSuggestions();
            }}
          />
          <div className="rl-field">
            <label htmlFor="code" className="rl-label">
              Room code
            </label>
            <div key={room.shake} className={`rl-code ${room.error && tried === "join" ? "animate-shake" : ""}`}>
              <CodeInput
                id="code"
                value={code}
                length={ROOM_CODE_LENGTH}
                inputMode="text"
                autoCapitalize="characters"
                aria-label="Room code"
                onChange={(e) => {
                  room.clearError();
                  setCode(codeFromInput(e.target.value));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") start("join");
                }}
              />
            </div>
          </div>
          {tried === "join" ? problem : null}
          <Button
            variant="gold"
            size={60}
            block
            onClick={() => {
              if (code.trim().length === 0 && typeof performance !== "undefined" && performance.now() - arrivedAt.current < JOIN_ARRIVAL_GUARD_MS) return;
              start("join");
            }}
            disabled={room.busy !== null}
          >
            {room.busy === "join" ? <LoadingMark label="Loading" /> : "Join a room"}
          </Button>
        </Panel>

        {/* Or host one: the quiet path. */}
        <Panel as="section" pad aria-label="Create a room" className="rl-panel">
          <div>
            <h2 className="rl-h2">Starting your own game?</h2>
            <p className="rl-note">Invite up to {MAX_PLAYERS - 1} friends by link or code.</p>
          </div>
          {tried === "create" ? problem : null}
          <Button
            variant="secondary"
            size={52}
            block
            onClick={() => {
              // Celebrations: the signature zap (lib/fx/celebrations.ts; silent while they're off or muted).
              if (celebrationsOn()) {
                unlockAudio();
                celebrationSound("zap");
              }
              void create();
            }}
            disabled={room.busy !== null || asking}
          >
            {making ? (
              <>
                <span>Making your room</span>
                <LoadingMark />
              </>
            ) : (
              <span>Create a room</span>
            )}
          </Button>
        </Panel>

        <PlaySlot id="rejoin" state={slotState(lastRoom.settled, lastRoom.open)}>
          {(() => {
            // Until the device's last room is read (the server-rendered page): a quiet row of the same size.
            const shown = lastRoom.shown ?? { code: "····", players: 0, lobby: false };
            return (
              <button
                type="button"
                data-rejoin-room={shown.code}
                onClick={() => lastRoom.shown && void navigate({ to: "/duel/$code", params: { code: lastRoom.shown.code } })}
                data-icon="sq"
                className="jz-panel jz-row press"
              >
                <span className="jz-icon-sq">
                  <Icon name="rejoin" size={20} style={{ width: 21, height: 21 }} />
                </span>
                <span className="jz-row-text">
                  <span className="jz-row-title">Rejoin your last room</span>
                  <FitText className="jz-row-sub">
                    <span className="hp-code">{shown.code}</span>,{" "}
                    {shown.players === 0
                      ? "Checking the room"
                      : shown.lobby
                        ? `${shown.players} ${shown.players === 1 ? "player" : "players"} in the lobby`
                        : "Game in progress"}
                  </FitText>
                </span>
                <Icon name="chevron-right" size={20} className="jz-chevron" />
              </button>
            );
          })()}
        </PlaySlot>

        {/* Its last height is reserved before the first paint (playCards.ts): the schedule is read on the phone. */}
        <div
          ref={publicSlot}
          data-public-slot
          data-ready={mounted || undefined}
          data-empty={(mounted && !nextGame) || undefined}
          className="play-public-slot"
        >
          {nextGame || (!mounted && PUBLIC_GAMES.length > 0) ? (
            <PublicGameCard
              game={nextGame}
              now={now}
              heading="Next public game"
              onJoin={(code) => void navigate({ to: "/duel/$code", params: { code } })}
              link={
                <button
                  type="button"
                  onClick={() => void router.navigate({ to: "/tournaments", state: { fromPlayTab: true } as never })}
                  className="jz-link press -my-2.5 -mr-1 h-11 px-1"
                >
                  All public games
                </button>
              }
            />
          ) : null}
        </div>

        <PlaySlot id="challenge" state={slotState(challenges !== null, challenges === true)}>
          <section aria-label="With a friend" className="jz-page-section">
            <SectionHeader title="Play at your own time" />
            <ChallengeCard
              available
              onOpen={() => {
                unlockAudio();
                void router.navigate({ to: "/challenge", search: {}, state: { fromPlayTab: true } as never } as never);
              }}
            />
          </section>
        </PlaySlot>
      </div>
    </PhoneShell>
  );
}
