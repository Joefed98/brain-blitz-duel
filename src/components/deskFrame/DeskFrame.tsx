import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { FitText } from "@/components/app/FitText";
import { GameStars, NextChallenges, useBoardStatus, useLiveHud } from "@/components/duel/ArenaGamePanel";
import { CATEGORY_NAMES, frameGoal, useFrameGoal } from "@/components/duel/GameFrame";
import { GameMenu } from "@/components/duel/GameMenu";
import { MuteToggle } from "@/components/duel/MuteToggle";
import { RoomMiniCard } from "@/components/duel/RoomPlayer";
import type { RoomPanelRow } from "@/components/duel/RoomPanel";
import { useOverchargeHold } from "@/components/frame/RaceStrip";
import { ScorePlaceContext } from "@/components/frame/ScoreBug";
import { useFinalRoundActive } from "@/components/moments/lastRoundSignal";
import { BoardKeys } from "@/components/puzzles/KeyCursor";
import { Button, Icon } from "@/design/components";
import { LevelMark } from "@/design/components/LevelMark";
import { deskFrameOf, deskKitUrl, deskWorldUrl, type DeskFrameSpec, type DeskKitPart } from "@/lib/deskFrame/frames";
import { DESK_GROOVE, DESK_KIT, type DeskGeometry } from "@/lib/deskFrame/geometry";
import { gapLine, hudStats, keyLines, progressStats, standingsShown, statOf, stillPlayingLine, type DeskStat } from "@/lib/deskFrame/text";
import { screenKeys } from "@/lib/desktopKeys";
import { arcadeGroupInfo, arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { puzzleDef, puzzleGoal } from "@/lib/duel/catalogue";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { PuzzleType } from "@/lib/duel/types";
import { SCHEME_NOTE, useControlScheme } from "@/lib/gameControls";
import type { DeskMounts } from "@/lib/gameFrame/arena";
import { TimerLookContext } from "@/lib/gameFrame/headerStyle";
import { raceStripLabel, type RaceStripRacer } from "@/lib/gameFrame/raceStrip";
import { useRaceStripFeed } from "@/lib/gameFrame/raceStripFeed";
import { fullscreenSupported, toggleFullscreen, useFullscreen } from "@/lib/gameFrame/screenMode";
import { LEVEL_LABEL, type Level } from "@/lib/levels/levels";

import "./desk-frame.css";

/**
 * The framed game screen (24 Dec 2026, signed by Joe; docs/desktop-layout.md "The framed game screen"): on a computer, a live
 * round's window is the game's own world, a frame from that world holds the board at 96 % of the height, and two framed boards
 * carry the game's figures (left) and the standings (right). One chunk, fetched on a computer only (./lazy.ts). Presentation
 * only: the game's own tree stays where it was (PhoneShell), in a box the size of the board.
 *
 * The frame never moves. What changes on the screen is the board, the figures, the timer in the left groove and the race (or who
 * has finished) in the right one.
 */

const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/** The still pictures: the world, the two side boards, the board's shade, the rails and the uprights. Nothing here is animated or filtered. */
export function DeskFrameArt({ spec, at }: { spec: DeskFrameSpec; at: DeskGeometry }) {
  const art = (part: DeskKitPart) => `url(${deskKitUrl(spec.kit, part)})`;
  const { board, side, u } = at;
  const upright = DESK_KIT.upright * u;
  const jamb = { width: px(DESK_KIT.jamb * u), backgroundImage: art("jamb") };
  const sideBoard = { top: px(side.y), width: px(side.w), height: px(side.h), backgroundImage: art("side") };
  const rail = { left: px(board.x), width: px(board.w), height: px(board.y) };
  return (
    <div data-desk-art aria-hidden="true" className="desk-art">
      <div data-desk-world className="desk-world" data-fit={spec.worldFit} style={{ ["--desk-world" as string]: `url(${deskWorldUrl(spec.world)})` }} />
      <div className="desk-pic" style={{ left: px(side.x), ...sideBoard }} />
      <div className="desk-pic desk-flip" style={{ right: px(side.x), ...sideBoard }} />
      <div className="desk-shade" style={{ left: px(board.x - upright), right: px(board.x - upright), ["--desk-u" as string]: px(u) }} />
      <div className="desk-pic desk-rail" style={{ top: 0, ...rail, backgroundImage: art("rail-t") }} />
      <div className="desk-pic desk-rail" style={{ bottom: 0, ...rail, backgroundImage: art("rail-b") }} />
      <div data-desk-upright className="desk-pic desk-jamb" style={{ left: px(board.x - DESK_KIT.jamb * u), ...jamb }} />
      <div data-desk-upright className="desk-pic desk-jamb desk-flip" style={{ left: px(board.x + board.w), ...jamb }} />
    </div>
  );
}

/** The two side boards and the two grooves, over the pictures; in a room the right board is the room's (`children`: RoomPanel). */
export function DeskFrameBoards({ at, mounts, children }: { at: DeskGeometry; mounts: DeskMounts; children?: ReactNode }) {
  const { board, face, u } = at;
  const text = { ["--u" as string]: px(at.ub), ["--fl" as string]: `${at.floor}px`, top: px(face.y), width: px(face.w), height: px(face.h) };
  const groove = { top: px(board.y), height: px(board.h), width: px(DESK_GROOVE.w * u), ["--u" as string]: px(u) };
  return (
    <>
      <div data-desk-groove="timer" className="desk-groove" ref={mounts.setTimer} style={{ left: px(board.x - DESK_GROOVE.timer * u), ...groove }} />
      <div data-desk-groove="race" className="desk-groove" ref={mounts.setRace} style={{ left: px(board.x + board.w + DESK_GROOVE.race * u), ...groove }} />
      <aside data-desk-board="left" aria-label="This game" className="desk-board" style={{ left: px(face.x), ...text }}>
        <div ref={mounts.setLeft} className="desk-fill" />
      </aside>
      {children ? (
        <div data-desk-board="right" className="desk-board" style={{ right: px(face.x), ...text }}>
          {children}
        </div>
      ) : (
        <aside data-desk-board="right" aria-label="Your best" className="desk-board" style={{ right: px(face.x), ...text }}>
          <div ref={mounts.setRight} className="desk-fill" />
        </aside>
      )}
    </>
  );
}

/** "Retro" for an arcade game (its group), "Word" for a puzzle. */
function groupName(type: PuzzleType): string {
  const group = arcadeGroupOf(type);
  return group ? arcadeGroupInfo(group).label : CATEGORY_NAMES[puzzleDef(type).category];
}

/** GameLayout's part: the left board, the timer's groove, the foot's buttons and, outside a room, the right board. */
export function DeskFigures({
  type,
  arcade,
  title,
  label,
  level,
  room,
  timer,
  score,
  ping,
  topAction,
  onHelp,
  desk,
}: {
  type: PuzzleType | undefined;
  arcade: boolean;
  title: ReactNode;
  label: ReactNode;
  level: Level | undefined;
  room: boolean;
  timer: ReactNode;
  score: ReactNode;
  ping: ReactNode;
  topAction: ReactNode;
  onHelp: (() => void) | undefined;
  desk: DeskMounts;
}) {
  const scheme = useControlScheme(type);
  const frameGoalNow = useFrameGoal(arcade ? undefined : type);
  // A goal the round itself sets (a level's, a stage's) says something the game's name doesn't: shown in a room too.
  const ownGoal = type && !arcade && frameGoalNow !== frameGoal(type) ? frameGoalNow : null;
  const goal = type ? (arcade ? puzzleGoal(type).replace(/\.$/, "") : frameGoalNow) : null;
  const name = typeof title === "string" ? title : null;
  const [face, tight] = useTight();
  const tools = (
    <>
      {topAction}
      <MuteToggle variant="speaker" />
      <FullscreenTool />
      <GameMenu type={type} onHelp={onHelp} />
    </>
  );
  return (
    <>
      {desk.timer && timer ? createPortal(<TimerLookContext.Provider value={{ kind: "groove", place: "panel" }}>{timer}</TimerLookContext.Provider>, desk.timer) : null}
      {desk.tools ? createPortal(tools, desk.tools) : null}
      {desk.left
        ? createPortal(
            <div ref={face} data-arena-game data-desk-figures data-tight={tight ? "" : undefined} className="desk-face">
              <FitText className="desk-name" data-long={name && name.length > 9 ? "" : undefined}>
                {title}
              </FitText>
              <FitText className="desk-sub">
                {type ? `${groupName(type)}, ` : null}
                <b>{label}</b>
                {!room && level && type ? <LevelMark level={level} title={LEVEL_LABEL[level]} className="desk-level" /> : null}
              </FitText>
              <div ref={desk.setRounds} className="desk-rounds" />
              {ownGoal ? <p className="desk-goal">{ownGoal}</p> : null}
              <div className="desk-mid">
                <div className="desk-score">
                  <ScorePlaceContext.Provider value="panel">{score}</ScorePlaceContext.Provider>
                </div>
                <DeskStats type={type} />
              </div>
              {type ? <DeskKeys type={type} scheme={scheme} /> : null}
              {type ? <BoardKeys type={type} enabled={scheme === "keys"} /> : null}
              {ping ? <div className="desk-ping">{ping}</div> : null}
            </div>,
            desk.left,
          )
        : null}
      {desk.right
        ? createPortal(
            <div data-desk-solo className="desk-face">
              {type ? <GameStars type={type} withBest /> : null}
              {goal ? <p className="desk-goal">{goal}</p> : null}
              {label === "Practice" && type ? <NextChallenges type={type} /> : null}
              <div className="desk-foot">
                <div className="desk-end">
                  <span />
                  <div ref={desk.setTools} className="desk-tools" />
                </div>
              </div>
            </div>,
            desk.right,
          )
        : null}
    </>
  );
}

/** True once the board's lines are taller than the board (many figures and many keys), and from then on: it never flips back and forth. */
function useTight(): [(node: HTMLElement | null) => void, boolean] {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [tight, setTight] = useState(false);
  useEffect(() => {
    if (!node || tight || typeof ResizeObserver === "undefined") return;
    const look = () => {
      const style = getComputedStyle(node);
      const room = node.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const used = [...node.children].reduce((sum, el) => sum + (el as HTMLElement).offsetHeight + parseFloat(getComputedStyle(el).marginBottom || "0") * (el.classList.contains("desk-mid") ? 0 : 1), 0);
      if (used > room * 0.94) setTight(true);
    };
    const observer = new ResizeObserver(look);
    observer.observe(node);
    for (const el of node.children) observer.observe(el);
    return () => observer.disconnect();
  }, [node, tight]);
  return [setNode, tight];
}

function FullscreenTool() {
  const full = useFullscreen();
  const [able, setAble] = useState(false);
  useEffect(() => setAble(fullscreenSupported()), []);
  if (!able) return null;
  return (
    <Button
      variant="icon"
      data-arena-fullscreen
      aria-pressed={full}
      aria-label={full ? "Leave full screen (F)" : "Full screen (F)"}
      title={full ? "Leave full screen (F, Esc)" : "Full screen (F)"}
      onClick={() => toggleFullscreen()}
    >
      <Icon name={full ? "collapse" : "expand"} size={20} />
    </Button>
  );
}

/** The game's own figures: what its HUD draws on a phone, large. Each number is on the screen once. */
function DeskStats({ type }: { type: PuzzleType | undefined }) {
  const hud = useLiveHud(true, true);
  const { progress, pills } = useBoardStatus();
  const stats: DeskStat[] = [
    ...hud.filter((i) => i.main),
    ...hud.filter((i) => !i.main),
  ].flatMap((i) => hudStats(i.label, i.value));
  if (progress) stats.push(...(deskFrameOf(type)?.figures?.(progress) ?? progressStats(progress)));
  for (const p of pills) stats.push(statOf(p.label, p.value));
  if (!stats.length) return null;
  const big = stats.length <= 2 && stats.every((s) => s.value.length <= 3);
  return (
    <dl data-arena-hud-list data-desk-stats data-big={big ? "" : undefined} data-many={stats.length > 6 ? "" : undefined} className="desk-stats">
      {stats.map((s, i) => (
        <div key={i} data-wide={s.value.length > 9 ? "" : undefined}>
          {s.label ? <dt>{s.label}</dt> : null}
          <dd>
            <FitText>{s.value}</FitText>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DeskKeys({ type, scheme }: { type: PuzzleType; scheme: ReturnType<typeof useControlScheme> }) {
  const drawn = scheme === "keys" || scheme === "move" ? (deskFrameOf(type)?.keys ?? keyLines(screenKeys(type, true))) : [];
  if (!drawn.length) return scheme ? <p className="desk-note">{SCHEME_NOTE[scheme]}</p> : null;
  return (
    <ul data-desk-keys className="desk-keys" data-many={drawn.length > 4 ? "" : undefined}>
      {drawn.map(([keys, action]) => (
        <li key={`${keys.join()}${action}`}>
          <span>{keys.map((k, i) => (k === "to" || k === "or" ? <em key={i}>{k}</em> : <kbd key={i}>{k}</kbd>))}</span>
          <small data-long={action.length > 40 ? "line" : action.length > 24 ? "" : undefined}>{action}</small>
        </li>
      ))}
    </ul>
  );
}

/** RoomPanel's part on this screen: the right board (the gap, the standings, the room code), the rounds and the right groove. */
export function DeskRoom({
  desk,
  roomCode,
  round,
  rounds,
  rows,
  mySlot,
  finished,
  looks,
  arcade,
  chat,
}: {
  desk: DeskMounts;
  roomCode: string;
  round: number;
  /** The rounds' segments (RoomPanel's own bar). */
  rounds: ReactNode;
  rows: readonly RoomPanelRow[];
  mySlot: number;
  finished: ReadonlySet<number>;
  looks: PlayerLooks;
  arcade: boolean;
  /** The chat's button, once it is open to this player. */
  chat: ReactNode;
}) {
  const me = rows.find((r) => r.slot === mySlot);
  const { shown, more } = standingsShown(rows, mySlot);
  const playing = rows.filter((r) => !r.left);
  const gap = gapLine(rows, mySlot, round);
  return (
    <aside aria-label="Room" data-room-panel-body data-desk-room className="desk-face">
      {desk.rounds ? createPortal(rounds, desk.rounds) : null}
      {desk.race ? createPortal(arcade ? <DeskRace rows={rows} looks={looks} /> : <DeskDone rows={playing} finished={finished} />, desk.race) : null}
      <FitText className="desk-gap" data-long={gap.name ? "" : undefined}>{gap.title}</FitText>
      {gap.name ? <FitText className="desk-gap desk-player">{gap.name}</FitText> : null}
      <div className="desk-sub">{gap.sub}</div>
      <ol data-room-standings className="desk-list" style={{ ["--rows" as string]: shown.length + (more ? 0.6 : 0) } as CSSProperties}>
        {shown.map((r) => (
          <li key={r.slot} data-room-player={r.slot} data-me={r === me ? "" : undefined} data-left={r.left ? "" : undefined}>
            <span className="desk-place" data-place={r.position <= 3 ? r.position : undefined}>
              {r.position}
            </span>
            <span data-move={r.move > 0 ? "up" : r.move < 0 ? "down" : undefined} className="desk-move" role={r.move ? "img" : undefined} aria-label={r.move ? (r.move > 0 ? "Up" : "Down") : undefined} />
            <span className="desk-avatar">
              <RoomMiniCard slot={r.slot} name={r.name} look={looks.get(r.slot)} size={38} />
            </span>
            {/* A long name in two words or more takes two lines; one long word shrinks. */}
            {r.name.length > 12 && r.name.trim().includes(" ") ? <span className="desk-player desk-player-long">{r.name}</span> : <FitText className="desk-player">{r.name || "Player"}</FitText>}
            {r === me ? <em>You</em> : r.left ? <em data-quiet="">Left</em> : null}
            <strong>{r.total}</strong>
          </li>
        ))}
      </ol>
      {more ? <p className="desk-more">and {more} more</p> : null}
      <div className="desk-foot">
        {arcade ? null : <p data-desk-finished>{stillPlayingLine(playing.length, playing.filter((r) => finished.has(r.slot)).length)}</p>}
        <div className="desk-end">
          <span data-room-panel-code className="desk-code">
            {roomCode}
          </span>
          <div className="desk-tools">
            {chat}
            <span ref={desk.setTools} className="desk-tools" />
          </div>
        </div>
      </div>
    </aside>
  );
}

/** A puzzle's right groove: one step for each player, from the foot, green once they have finished. */
function DeskDone({ rows, finished }: { rows: readonly RoomPanelRow[]; finished: ReadonlySet<number> }) {
  const done = rows.filter((r) => finished.has(r.slot)).length;
  return (
    <span data-desk-done className="desk-done" role="img" aria-label={`${done} of ${rows.length} finished`}>
      {rows.map((r, i) => (
        <i key={r.slot} data-on={rows.length - i <= done ? "" : undefined} />
      ))}
    </span>
  );
}

/**
 * An arcade game's right groove: the race strip's feed, upright (lib/gameFrame/raceStripFeed.ts), with its rules: your own mark
 * alone in the final round, and the marks held where they were while Overcharge runs. You and the player to beat are drawn as
 * their avatars, everyone else as a tick.
 */
function DeskRace({ rows, looks }: { rows: readonly RoomPanelRow[]; looks: PlayerLooks }) {
  const fed = useRaceStripFeed();
  const final = useFinalRoundActive();
  const { racers: all, held } = useOverchargeHold(fed?.racers ?? NOBODY);
  const racers = final ? all.filter((r) => r.me) : all;
  const rival = rows.find((r) => !racers.find((x) => x.id === String(r.slot))?.me)?.slot;
  return (
    <span data-desk-race data-held={held ? "" : undefined} className="desk-race" role="img" aria-label={racers.length > 1 ? raceStripLabel(racers) : "The race"}>
      <b className="desk-flag" />
      {racers.map((r) => {
        const row = rows.find((x) => String(x.slot) === r.id);
        const face = row && (r.me || row.slot === rival);
        return (
          <span key={r.id} data-me={r.me ? "" : undefined} data-tick={face ? undefined : ""} className="desk-racer" style={{ ["--at" as string]: r.progress }}>
            {face ? <RoomMiniCard slot={row.slot} name={row.name} look={looks.get(row.slot)} size={34} /> : null}
          </span>
        );
      })}
    </span>
  );
}
const NOBODY: readonly RaceStripRacer[] = [];
