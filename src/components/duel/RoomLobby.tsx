import { useEffect, useRef, useState } from "react";

import {
  BADGE_GLYPH,
  PLAYER_COLOURS,
  PLAYER_ICON_IDS,
  colourWheel,
  playerInitial,
  takenColours,
  takenIcons,
  type PlayerIconId,
  type PlayerLook,
  type PlayerLooks,
} from "@/lib/duel/playerLook";

import { MAX_PLAYERS, MIN_PLAYERS, type DuelPlayerRow } from "@/lib/duel/types";
import { isSeat } from "@/lib/duel/seatKey";
import { roomRoundCount } from "@/lib/duel/selection";
import { levelFact, readRoomSettings, roomSettingsUnlocked, settingsFacts, type RoomSettings } from "@/lib/duel/roomSettings";
import { formatFact } from "@/lib/duel/roomFormats/format";
import { kindSettingsLine, roomKind } from "@/lib/party/kind";
import { KIND_RING_MAX } from "@/components/rooms/KindLobby";
import { prefersReducedMotion } from "@/lib/motion";

import { ChargeMeter } from "@/components/fx/ChargeMeter";
import { useCelebrationsOn } from "@/components/fx/useCelebration";

import { WaitingLine } from "./Dots";
import { PlayerBadge } from "./PlayerBadge";
import { PLAYER_ICON_ART } from "./playerIcons";
import { ConfirmDialog } from "./ConfirmDialog";
import { RoomFooter, RoomMenu } from "./RoomFooter";
import { RoomSettingsSheet } from "./RoomSettingsSheet";
import { ReportSheet } from "./ReportSheet";
import { StartBolt } from "./LobbyParts";
import { ReadyButton, ReadyCount, ReadyMark, readyOf, ShowYou } from "./ShowLobby";
import { isCompactRoom } from "./Standings";
import { RoomPlate, useRoomNameplate } from "./RoomPlayer";
import type { ReportReason } from "@/lib/safety/reports";
import { scoringLabel, type ScoringMode } from "@/lib/duel/scoringMode";
import { lobbyReady } from "@/lib/duel/roomFlow";
import { useShowTv } from "@/lib/tv/show/useShowTv";
import { Button, Icon, LoadingLine, LoadingMark, Panel } from "@/design/components";
import { FitText } from "@/components/app/FitText";

interface RoomLobbyProps {
  /** The room's stored settings (duels.selected_categories: roomSettings.ts, or an older room's categories). */
  storedSettings: unknown;
  /** Host only: stores new settings on the server (rejects with the server's message). */
  onSettingsChange: (settings: RoomSettings, scoring?: ScoringMode) => Promise<void>;
  /** The room's scoring (scoringMode.ts; Total score for a room before the migration). */
  scoring?: ScoringMode;
  /** True once the room row has the scoring column: the summary names it and the sheet offers it. */
  scoringChoice?: boolean;

  /** The invite moment: the host still alone, so the settings are one row and the waiting line a row of its own. */
  inviting?: boolean;
  players: DuelPlayerRow[];
  hostUserId: string | null;
  meUserId: string | null;
  isHost: boolean;
  starting: boolean;
  /** The rounds are being dealt (a fresh deal claim, dealClaim.ts): Start reads "Dealing", settings wait. */
  dealing?: boolean;
  onStart: () => void;
  onRemove: (slot: number) => void;
  /** The room is locked to new players (26 Dec 2026): everyone sees it, the host can open it here. */
  locked?: boolean;
  onUnlock?: () => void;
  /** The host's lock, offered beside who can join (27 Dec 2026). */
  onLock?: () => void;
  /** Host only: mute or unmute a player's chat and reactions for everyone. */
  onMuteForEveryone: (slot: number, muted: boolean) => void;
  /** Host only: disband (the header's "⋯" menu, drawn by the room route). */
  onDisband?: () => void;
  /** Guests only: leave the lobby (the caller confirms first). */
  onLeave?: () => void;
  tournamentHistory: { winner: string; date: string; forfeit?: boolean; drawn?: string[] }[];
  /** Everyone's colour and icon (resolvePlayerLooks over every row, left players included). */
  looks: PlayerLooks;
  /** Every player row in the room, left players included (who holds which colour). */
  allPlayers: DuelPlayerRow[];
  /** False until the colour/icon migration is applied: rows show slot colours, no picker. */
  canChooseLook: boolean;
  /** Stores my new colour and/or icon; rejects with a message when it can't. */
  onLookChange: (look: Partial<PlayerLook>) => Promise<void>;
  /** Safety (10 Nov 2026): reports another player by their name (a tap on it, then a reason). */
  onReport?: (slot: number, reason: ReportReason) => Promise<string | void>;
  /** "I'm ready", offered while the game show is on the room's TV (ShowLobby.tsx). */
  onReady?: () => Promise<void>;
}

/** Ring radii as a share of the wheel's radius less half a swatch, outside in. */
const WHEEL_RADII = [1, 0.62, 0.25] as const;

/**
 * The colour wheel (31 Oct 2026): the 32 swatches (playerLook.ts colourWheel) in three rings like a
 * colour picker, the most colourful outside. Each swatch is a 44 px tap target with a 34 px disc;
 * a colour another player in the room holds is dimmed with their initial and can't be tapped; the
 * chosen one has a ring and a tick. Square, up to 340 px; on a 375 px phone it reaches 14 px into the
 * card's padding each side (room-16-check proves no two tap targets overlap at 375×667).
 */
export function ColourWheel({
  selected,
  taken,
  takenBy,
  onPick,
}: {
  selected: number;
  taken: ReadonlyMap<number, number>;
  takenBy: (slot: number) => string;
  onPick: (colour: number) => void;
}) {
  return (
    <div
      data-colour-wheel
      role="radiogroup"
      aria-label="Your colour"
      // 14 px into the card's padding each side, so 18 outer swatches keep 44 px apart at 375 px phones.
      className="relative -mx-[14px] aspect-square w-[calc(100%+28px)] max-w-[340px] self-center"
    >
      {colourWheel().map(({ index, ring, angle }) => {
        const colour = PLAYER_COLOURS[index]!;
        const holder = taken.get(index);
        const isSelected = selected === index;
        const k = WHEEL_RADII[ring];
        const rad = (angle * Math.PI) / 180;
        return (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={holder !== undefined}
            data-swatch={index}
            data-swatch-taken={holder !== undefined ? "" : undefined}
            aria-label={holder !== undefined ? `${colour.name}, taken by ${takenBy(holder)}` : colour.name}
            onClick={() => onPick(index)}
            className="press absolute flex h-11 w-11 items-center justify-center rounded-full disabled:cursor-not-allowed"
            style={{
              left: `calc(50% + (50% - 22px) * ${(k * Math.sin(rad)).toFixed(4)} - 22px)`,
              top: `calc(50% - (50% - 22px) * ${(k * Math.cos(rad)).toFixed(4)} - 22px)`,
            }}
          >
            <span
              className={`flex h-[34px] w-[34px] items-center justify-center rounded-full ${
                isSelected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""
              } ${holder !== undefined ? "opacity-30" : ""}`}
              style={{ background: colour.hex, color: BADGE_GLYPH }}
              aria-hidden="true"
            >
              {/* A taken colour carries its holder's initial (and stays dimmed, not tappable). */}
              {holder !== undefined && (
                <span className="font-display jz-text-label font-bold leading-none">{playerInitial(takenBy(holder))}</span>
              )}
              {isSelected && (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={BADGE_GLYPH} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** My colour and icon choices: Profile (my default) and the lobby (this room; tap my own chip to open it). */
export function LookPicker({
  look,
  name,
  taken,
  takenIconSlots,
  takenBy,
  onChange,
}: {
  look: PlayerLook;
  name: string;
  taken: ReadonlyMap<number, number>;
  /** Icons another player holds (greyed out, not tappable, like their colours). */
  takenIconSlots: ReadonlyMap<PlayerIconId, number>;
  takenBy: (slot: number) => string;
  onChange: (look: Partial<PlayerLook>) => void;
}) {
  return (
    <Panel data-look-picker className="jz-card flex flex-col gap-2 px-3 py-3 text-left">
      <p className="font-display jz-text-caption font-semibold jz-em-name">Your colour</p>
      <ColourWheel selected={look.colour} taken={taken} takenBy={takenBy} onPick={(colour) => onChange({ colour })} />
      <p className="mt-1 font-display jz-text-caption font-semibold jz-em-name">Your icon</p>
      <div className="grid grid-cols-6 gap-1" role="radiogroup" aria-label="Your icon">
        {[null, ...PLAYER_ICON_IDS].map((icon) => {
          const selected = look.icon === icon;
          const holder = icon ? takenIconSlots.get(icon) : undefined;
          const label = icon ? PLAYER_ICON_ART[icon].label : "Your initial";
          return (
            <button
              key={icon ?? "initial"}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={holder !== undefined}
              aria-label={holder !== undefined ? `${label}, taken by ${takenBy(holder)}` : label}
              data-look-icon={icon ?? "initial"}
              onClick={() => onChange({ icon })}
              className="press flex h-11 items-center justify-center rounded-lg disabled:cursor-not-allowed"
            >
              <span
                className={`rounded-full ${selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""} ${
                  holder !== undefined ? "opacity-40 grayscale" : ""
                }`}
              >
                <PlayerBadge look={{ colour: look.colour, icon }} name={name} size={32} />
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/** A drawn game's line in the room's history: "Sam and Jo drew", "Sam, Jo and Mia drew". */
const drawnLine = (names: readonly string[]) => `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} drew`;

/**
 * The room's settings as the lobby shows them. A room saved with settings plays its own count; an older room
 * (no settings saved yet) still deals by its categories, roomRoundCount(categories) rounds, until the host saves.
 */
function lobbySettings(stored: unknown): RoomSettings {
  const read = readRoomSettings(stored);
  const categories = read.categories;
  return read.legacy ? { ...read.settings, rounds: roomRoundCount(categories) } : read.settings;
}

/** The waiting room for two to sixteen players. */
export function RoomLobby({
  inviting = false,
  players,
  storedSettings,
  onSettingsChange,
  scoring = "total",
  scoringChoice = false,
  hostUserId,
  meUserId,
  isHost,
  starting,
  dealing = false,
  onStart,
  onRemove,
  locked = false,
  onUnlock,
  onLock,
  onMuteForEveryone,
  tournamentHistory,
  looks,
  allPlayers,
  canChooseLook,
  onLookChange,
  onReport,
  onReady,
}: RoomLobbyProps) {
  const [reporting, setReporting] = useState<DuelPlayerRow | null>(null);
  const plateOf = useRoomNameplate();
  const canStart = players.length >= MIN_PLAYERS;
  const showTv = useShowTv() && !!onReady && !inviting;
  const crew = readyOf(players, (p) => isSeat(p, hostUserId));
  const celebrate = useCelebrationsOn();
  // A big room's lobby (11 and up): two columns, and the settings share the count's row (LobbyParts.tsx).
  // A room with a kind (rooms/KindLobby.tsx) has two columns at any size, its settings and the count in one line over them.
  const playersNeeded = MIN_PLAYERS - players.length;
  const hostName = players.find((player) => isSeat(player, hostUserId))?.display_name;
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Settings just saved, shown until the room's own row carries them (or a few seconds pass). */
  const [savedSettings, setSavedSettings] = useState<{ settings: RoomSettings; stored: unknown; scoring: ScoringMode; scoringBefore: ScoringMode } | null>(null);
  const storedKey = JSON.stringify([storedSettings ?? null, scoring]);
  useEffect(() => {
    if (!savedSettings) return;
    if (JSON.stringify([savedSettings.stored ?? null, savedSettings.scoringBefore]) !== storedKey) {
      setSavedSettings(null);
      return;
    }
    const timer = window.setTimeout(() => setSavedSettings(null), 4000);
    return () => window.clearTimeout(timer);
  }, [savedSettings, storedKey]);
  const settings = savedSettings?.settings ?? lobbySettings(storedSettings);
  const madeAs = roomKind(settings);
  const kind = inviting ? null : madeAs;
  const compact = kind !== null || isCompactRoom(players.length);
  const scoringShown = savedSettings?.scoring ?? scoring;
  const canEditSettings = isHost && roomSettingsUnlocked();
  const [removing, setRemoving] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  // The wheel opens under the two-column grid: bring it into view (16 players fill the screen above it).
  useEffect(() => {
    if (picking) pickerRef.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [picking]);
  /** My choice while it is on its way to the server (shown at once). */
  const [pending, setPending] = useState<Partial<PlayerLook> | null>(null);
  const [lookError, setLookError] = useState<string | null>(null);
  const me = players.find((player) => isSeat(player, meUserId));
  const storedLook = me ? looks.get(me.player_slot) : undefined;
  const myLook = storedLook ? { ...storedLook, ...pending } : undefined;
  const lookFor = (slot: number) => (me && slot === me.player_slot ? myLook : looks.get(slot));
  const nameOf = (slot: number) => allPlayers.find((p) => p.player_slot === slot)?.display_name ?? "another player";
  const changeLook = (look: Partial<PlayerLook>) => {
    setLookError(null);
    setPending((current) => ({ ...current, ...look }));
    onLookChange(look).catch((error: unknown) => {
      setPending(null);
      setLookError(error instanceof Error ? error.message : "Couldn’t change that. Try again.");
    });
  };
  // The choice stays shown until the room's own row carries it (or a few seconds pass).
  useEffect(() => {
    if (!pending) return;
    if (
      storedLook &&
      (pending.colour === undefined || pending.colour === storedLook.colour) &&
      (pending.icon === undefined || pending.icon === storedLook.icon)
    ) {
      setPending(null);
      return;
    }
    const timer = window.setTimeout(() => setPending(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pending, storedLook?.colour, storedLook?.icon]); // eslint-disable-line react-hooks/exhaustive-deps

  const [roundsFact, picksFact, timeFact] = settingsFacts(settings);
  const settingsLine = `${picksFact}, ${roundsFact}`;
  const kindLine = kind ? [kindSettingsLine(settings, kind), levelFact(settings), formatFact(settings.format)].filter(Boolean).join(", ") : "";
  // The rest of the settings, one quiet line: the room's length, and its level, format and scoring where they show.
  const extras = (
    <div className="rl-extras">
      <p className="rs-summary">{timeFact.charAt(0).toUpperCase() + timeFact.slice(1)}</p>
      {/* The room's level (difficulty framework): shown only when it isn't Normal. */}
      {levelFact(settings) ? (
        <p data-room-level-summary={settings.level} className="rs-summary">
          Difficulty: {levelFact(settings)}
        </p>
      ) : null}
      {/* The room's format (stage 9): shown only for Knockout or extras, which only exist while formats are on. */}
      {formatFact(settings.format) ? (
        <p data-room-format-summary className="rs-summary">
          Format: {formatFact(settings.format)}
        </p>
      ) : null}
      {scoringChoice ? (
        <p data-room-scoring={scoringShown} className="rs-summary">
          Scoring: {scoringLabel(scoringShown)}
          {scoringShown === "placings" ? ", points by place each round" : null}
        </p>
      ) : null}
    </div>
  );

  const removingPlayer = removing === null ? null : players.find((p) => p.player_slot === removing) ?? null;

  // The door is open to whoever has the link: said the moment a room is made, with the lock beside it (27 Dec 2026).
  const openRow =
    isHost && !locked && onLock ? (
      <div className="jz-lit rs-invite-row" data-lobby-open>
        <span className="cp-row-icon">
          <Icon name="share" size={20} />
        </span>
        <span className="cp-row-text">
          <span className="cp-row-title">Anyone with the link can join</span>
          <span className="cp-row-sub">Lock it once friends are in</span>
        </span>
        <Button variant="secondary" onClick={onLock} data-lobby-lock="">
          Lock
        </Button>
      </div>
    ) : null;

  return (
    <div className={inviting ? "flex w-full flex-1 flex-col gap-5 text-left" : "rl-lobby"} data-inviting={inviting ? "" : undefined} data-lobby={kind ? (players.length > KIND_RING_MAX ? "code" : "ring") : compact ? "compact" : "rows"}>
      {inviting ? openRow : null}
      {showTv && me && !isHost ? <ShowYou player={me} look={myLook} /> : null}
      {showTv && isHost && canStart ? <ReadyCount ready={crew.ready.size} of={players.length} waiting={crew.waiting} /> : null}
      {/* Under the room code: the room's settings in one line for everyone; the host's opens Room settings. */}
      {inviting && canEditSettings ? (
        <button type="button" className="jz-lit rs-invite-row press" data-room-settings disabled={dealing} onClick={() => setSettingsOpen(true)}>
          <span className="cp-row-icon">
            <Icon name="filter" size={20} />
          </span>
          <span className="cp-row-text">
            <span className="cp-row-title">Room settings</span>
            <span className="cp-row-sub" data-room-summary data-wrap-ok="">
              {[...(madeAs ? [kindSettingsLine(settings, madeAs)] : [settingsFacts(settings)[1], settingsFacts(settings)[0]]), levelFact(settings), formatFact(settings.format), scoringChoice && scoringShown === "placings" ? scoringLabel(scoringShown) : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <Icon name="chevron-right" size={20} />
        </button>
      ) : kind ? (
        <section aria-label="Room settings" className="rk-set">
          {canEditSettings ? (
            <button type="button" data-room-settings data-room-summary aria-label={`Room settings: ${kindLine}`} disabled={dealing} onClick={() => setSettingsOpen(true)} className="rk-set-line press">
              <Icon name="settings" size={22} />
              <FitText className="min-w-0">{kindLine}</FitText>
            </button>
          ) : (
            <FitText as="p" data-room-summary className="rk-set-line">
              {kindLine}
            </FitText>
          )}
          <span className="rk-count">
            {players.length} of {MAX_PLAYERS}
          </span>
        </section>
      ) : (
      <section aria-label="Room settings" className="rl-settings">
        <div className="rl-settings-row" data-long={!compact && settingsLine.length > 28 ? "" : undefined}>
          <div className="rl-settings-text">
            <h2 className={compact ? "sr-only" : "rl-h2"}>Room settings</h2>
            {compact ? null : extras}
          </div>
          {canEditSettings ? (
            <button
              type="button"
              data-room-settings
              data-room-summary
              aria-label={`Room settings: ${settingsLine}`}
              disabled={dealing}
              onClick={() => setSettingsOpen(true)}
              className="rl-settings-open press"
            >
              <Icon name="settings" size={24} />
              <FitText className="min-w-0">{settingsLine}</FitText>
            </button>
          ) : (
            <p data-room-summary className="rl-settings-line">
              {settingsLine}
            </p>
          )}
        </div>
      </section>
      )}

      <section aria-label="Players" className="rl-players">
        {/* "Players" with "n of 16", then the strip of sixteen (the charge meter with celebrations on). */}
        {kind ? <h2 className="sr-only">Players</h2> : <div className="rs-head">
          <h2 className={compact ? "sr-only" : "jz-section-title"}>Players</h2>
          <span className="rs-meta">
            {players.length} of {MAX_PLAYERS}
          </span>
        </div>}
        {kind ? null : celebrate ? (
          <ChargeMeter players={players.length} />
        ) : (
          <div className="rs-meter" aria-hidden="true">
            <span style={{ width: `${(players.length / MAX_PLAYERS) * 100}%` }} />
          </div>
        )}
        {compact && !kind ? extras : null}
        {/* One row per player in the order they joined; two columns from 11 players. My own row (gold) opens the colour
            wheel for this room, under the list. */}
        <ul className="rs-grid" data-lobby-grid>
          {players.map((player) => {
            const isMe = isSeat(player, meUserId);
            const look = lookFor(player.player_slot);
            const you = look ? PLAYER_COLOURS[look.colour]?.hex : undefined;
            const isHostRow = isSeat(player, hostUserId);
            const plate = plateOf(player.player_slot, player.display_name, look);
            // One line under the name: "You, host", "Host", "Chat muted"; a guest's (no account) says so too.
            const facts = [
              isMe ? "You" : null,
              !isMe && player.muted_by_host ? "Chat muted" : isHostRow ? "Host" : null,
              plate.kind === "plain" ? "Guest" : null,
            ].filter((fact) => fact !== null);
            const sub = facts.map((fact, i) => (i ? fact.toLowerCase() : fact)).join(", ");
            // One identity everywhere (13 Nov 2026): the player's shared nameplate strip (their card, or a guest's
            // colour and initial), in the name's place; the chip's tap is unchanged (my look, or another player's
            // card with the report reasons under it).
            const nameLine = (
              <>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="rs-name rs-plate">
                    {/* The cell says "You" under the name, so the chip adds no "(you)" (6 Dec 2026: it squeezed the name in a desktop cell). */}
                    <RoomPlate player={plate} compact size={compact ? 32 : 48} you={isMe} youNote={false} />
                  </span>
                  {sub ? (
                    <span className="rs-sub jz-text-caption leading-tight" data-wrap-ok="" data-host-label={isHostRow && !isMe ? "" : undefined}>
                      {sub}
                    </span>
                  ) : null}
                </span>
              </>
            );
            return (
              <li
                key={player.id}
                data-you={isMe ? "" : undefined}
                data-long={kind && player.display_name.length > 12 ? "" : undefined}
                data-lobby-player={player.player_slot}
                style={isMe && you ? ({ ["--you" as string]: you }) : undefined}
                className="rs-cell animate-pop-in"
              >
                {isMe && canChooseLook ? (
                  <button
                    type="button"
                    data-look-toggle
                    aria-expanded={picking}
                    aria-label={`${player.display_name} (you): change your colour and icon for this room`}
                    onClick={() => setPicking((open) => !open)}
                    className="press flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {nameLine}
                    {/* Phase 2 step 3: a plain "Change" with a chevron in place of the ▾ glyph. */}
                    <span aria-hidden="true" className="rs-change" data-look-change>
                      {compact ? null : <span className="rl-change-word">Change</span>}
                      <Icon name="chevron-down" size={18} className={picking ? "rotate-180" : ""} />
                    </span>
                  </button>
                ) : !isMe && onReport ? (
                  // Safety (10 Nov 2026): another player's name is a button; a tap opens the report reasons (two taps
                  // to report). Same classes and text as the span it replaces (Joe's approval, celebrations-off.json
                  // re-recorded for it); its left alignment comes from room-screens.css.
                  <button className="flex min-h-11 min-w-0 flex-1 items-center gap-2" onClick={() => setReporting(player)}>
                    {nameLine}
                  </button>
                ) : (
                  <span className="flex min-h-11 min-w-0 flex-1 items-center gap-2">{nameLine}</span>
                )}
                {showTv ? <ReadyMark ready={crew.ready.has(player.player_slot)} compact={compact} /> : null}
                {isHost && !isMe && (
                  <RoomMenu
                    label={`Options for ${player.display_name}`}
                    items={[
                      {
                        label: player.muted_by_host
                          ? `Unmute ${player.display_name} for everyone`
                          : `Mute ${player.display_name} for everyone`,
                        onSelect: () => onMuteForEveryone(player.player_slot, !player.muted_by_host),
                      },
                      { label: `Remove ${player.display_name}`, danger: true, onSelect: () => setRemoving(player.player_slot) },
                    ]}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {me && canChooseLook && !picking && !kind ? (
          <p className="rs-sub jz-text-caption" data-look-hint>
            Tap your name to change your colour and icon for this room.
          </p>
        ) : null}
        {me && picking && canChooseLook && myLook ? (
          <div ref={pickerRef} data-lobby-picker className="scroll-mb-28">
          <LookPicker
            look={myLook}
            name={me.display_name}
            taken={takenColours(allPlayers, me.player_slot)}
            takenIconSlots={takenIcons(allPlayers, me.player_slot)}
            takenBy={nameOf}
            onChange={changeLook}
          />
          </div>
        ) : null}
        {me && lookError ? (
          <p role="alert" className="jz-text-caption text-warn">
            {lookError}
          </p>
        ) : null}
        {locked ? (
          <div className="jz-lit rs-invite-row" data-lobby-locked role="status">
            <span className="cp-row-icon">
              <Icon name="lock" size={20} />
            </span>
            <span className="cp-row-text">
              <span className="cp-row-title">Room locked</span>
              <span className="cp-row-sub">Nobody new can join</span>
            </span>
            {isHost && onUnlock ? (
              <Button variant="secondary" onClick={onUnlock} data-lobby-unlock="">
                Unlock
              </Button>
            ) : null}
          </div>
        ) : inviting ? (
          <div className="jz-lit rs-invite-row" data-lobby-waiting role="status">
            <span className="cp-row-icon">
              <Icon name="friends" size={20} />
            </span>
            <span className="cp-row-text">
              <span className="cp-row-title">Waiting for friends</span>
              <span className="cp-row-sub">{playersNeeded === 1 ? "One more player to start" : `${playersNeeded} more players to start`}</span>
            </span>
          </div>
        ) : isHost && !canStart ? (
          <p className="rs-sub">Send the link to friends. Start when everyone’s in.</p>
        ) : null}
        {inviting ? null : openRow}
      </section>

      {tournamentHistory.length > 0 && (
        <section aria-label="Previous games" className="flex flex-col gap-1">
          <h2 className="jz-section-title jz-text-label">Previous games</h2>
          {tournamentHistory
            .slice(-3)
            .reverse()
            .map((entry, index) => (
              <p key={`${entry.date}-${index}`} className="jz-text-caption jz-em-detail">
                {entry.drawn ? drawnLine(entry.drawn) : `${entry.winner} won`}{entry.forfeit ? " (others left)" : ""},{" "}
                {new Date(entry.date).toLocaleDateString()}
              </p>
            ))}
        </section>
      )}

      {settingsOpen && canEditSettings ? (
        <RoomSettingsSheet
          initial={settings}
          scoring={scoringChoice ? scoringShown : undefined}
          onClose={() => setSettingsOpen(false)}
          onSave={async (next, nextScoring) => {
            await onSettingsChange(next, nextScoring);
            setSavedSettings({ settings: next, stored: storedSettings, scoring: nextScoring ?? scoring, scoringBefore: scoring });
          }}
        />
      ) : null}

      {removingPlayer && (
        <ConfirmDialog
          title={`Remove ${removingPlayer.display_name}?`}
          body="They leave, and the room locks. Nobody new can join until you unlock it or play again."
          confirmLabel="Remove"
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            setRemoving(null);
            onRemove(removingPlayer.player_slot);
          }}
        />
      )}

      {reporting && onReport ? (
        <ReportSheet
          name={reporting.display_name}
          player={plateOf(reporting.player_slot, reporting.display_name, lookFor(reporting.player_slot))}
          onReport={(reason) => onReport(reporting.player_slot, reason)}
          onClose={() => setReporting(null)}
        />
      ) : null}

      {/* The room footer: the chat button, then Start game (gold) or the waiting line. Disband and Leave
          are in the header's "⋯" menu. */}
      <RoomFooter className="mt-auto">
        {inviting ? null : isHost ? (
          canStart || starting || dealing ? (
            <Button
              variant="gold"
              onClick={onStart}
              disabled={starting || dealing}
              data-lobby-dealing={dealing || undefined}
            >
              {dealing ? (
                <>
                  <span>Dealing</span>
                  <LoadingMark />
                </>
              ) : starting ? (
                <>
                  <span>Starting</span>
                  <LoadingMark />
                </>
              ) : (
                <>
                  <StartBolt />
                  <span>{showTv ? "Start the show" : "Start game"}</span>
                </>
              )}
            </Button>
          ) : (
            // Not a disabled button: a status line, so the share link above is the call to action.
            <p data-lobby-waiting className="rs-status" role="status">
              Waiting for {playersNeeded} more {playersNeeded === 1 ? "player" : "players"} to join
            </p>
          )
        ) : (
dealing ? (
            <LoadingLine className="rs-status" label="Dealing" size={24} />
          ) : showTv && me && !lobbyReady(me) ? (
            <ReadyButton onReady={onReady} />
          ) : (
            <WaitingLine className="rs-status" label={hostName ? `Waiting for ${hostName} (host) to start` : "Waiting for the host to start"} />
          )
        )}
      </RoomFooter>
    </div>
  );
}
