import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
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
import { readCounts, statsOfCounts } from "@/lib/deskFrame/counts";
import { deskFrameOf, deskKitUrl, deskWorldUrl, type DeskFrameSpec, type DeskKitPart } from "@/lib/deskFrame/frames";
import { DESK_GROOVE, DESK_KIT, type DeskGeometry } from "@/lib/deskFrame/geometry";
import { gapLine, hudStats, keyLines, progressStats, rivalOf, standingsShown, statOf, stillPlayingLine, type DeskStat } from "@/lib/deskFrame/text";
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

/** useLayoutEffect in the browser (sizes settle before the first paint), a no-op on the server. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/**
 * The still pictures: the world, the side boards, the board's shade, the rails and the uprights. Nothing here is animated or filtered.
 * Until they arrive the window is the app's slate and each side board its plain backing: nothing moves when they do.
 */
export const DeskFrameArt = memo(function DeskFrameArt({
  spec,
  at,
}: {
  spec: DeskFrameSpec;
  at: DeskGeometry;
}) {
  const art = (part: DeskKitPart) => `url(${deskKitUrl(spec.kit, part)})`;
  const { board, right, side, face, frame, u } = at;
  const upright = DESK_KIT.upright * u;
  const jamb = { top: px(frame.y), height: px(frame.h), width: px(DESK_KIT.jamb * u), backgroundImage: art("jamb") };
  const sideBoard = { top: px(side.y), width: px(side.w), height: px(side.h), backgroundImage: art("side") };
  const backing = { top: px(face.y), width: px(face.w), height: px(face.h) };
  const rail = { left: px(board.x), width: px(board.w), height: px(board.y - frame.y) };
  // One side board: the world is centred on the board. (Crazy Golf's picture is wider for its height, so it is drawn wider to cover.)
  const cover = at.world && spec.worldFit === "height" ? Math.max(at.world.w, (frame.h + 2 * frame.y) * 1.82) : at.world?.w;
  const world = at.world && cover ? { ["--desk-world-size" as string]: `${px(cover)} auto`, ["--desk-world-x" as string]: px(at.world.x - (cover - at.world.w) / 2) } : null;
  return (
    <div data-desk-art aria-hidden="true" className="desk-art">
      <div data-desk-world className="desk-world" data-fit={at.world ? "board" : spec.worldFit} style={{ ["--desk-world" as string]: `url(${deskWorldUrl(spec.world)})`, ...world }} />
      {at.sides === "two" ? (
        <>
          <div className="desk-backing" style={{ left: px(face.x), ...backing }} />
          <div className="desk-pic" style={{ left: px(side.x), ...sideBoard }} />
        </>
      ) : null}
      <div className="desk-backing" style={{ right: px(face.x), ...backing }} />
      <div className="desk-pic desk-flip" style={{ right: px(side.x), ...sideBoard }} />
      <div className="desk-shade" style={{ top: px(frame.y), height: px(frame.h), left: px(board.x - upright), right: px(right - upright), ["--desk-u" as string]: px(u) }} />
      <div className="desk-pic desk-rail" style={{ top: px(frame.y), ...rail, backgroundImage: art("rail-t") }} />
      <div className="desk-pic desk-rail" style={{ top: px(board.y + board.h), ...rail, height: px(frame.y + frame.h - board.y - board.h), backgroundImage: art("rail-b") }} />
      <div data-desk-upright className="desk-pic desk-jamb" style={{ left: px(board.x - DESK_KIT.jamb * u), ...jamb }} />
      <div data-desk-upright className="desk-pic desk-jamb desk-flip" style={{ left: px(board.x + board.w), ...jamb }} />
    </div>
  );
});

/** How far the one side board has given way to fit: its standings lose rows, then its figures take a step down. */
const OneSteps = createContext(0);
const ONE_ROWS = [4, 3, 2, 2, 1] as const;

/**
 * The side boards and the two grooves, over the pictures; in a room the right board is the room's (`children`: RoomPanel). In a
 * squarer window both are on the one side board, the figures above and the standings below: the same elements, so nothing remounts.
 */
export const DeskFrameBoards = memo(function DeskFrameBoards({
  at,
  mounts,
  children,
}: {
  at: DeskGeometry;
  mounts: DeskMounts;
  children?: ReactNode;
}) {
  const { board, face, u } = at;
  const one = at.sides === "one";
  const [wrap, steps] = useSteps(one ? ONE_ROWS.length - 1 : 0, `${face.w}x${face.h}`);
  const units = { ["--u" as string]: px(at.ub), ["--fl" as string]: `${at.floor}px` };
  const place = { top: px(face.y), width: px(face.w), height: px(face.h) };
  const groove = { top: px(board.y), height: px(board.h), width: px(DESK_GROOVE.w * u), ["--u" as string]: px(u) };
  const left = one ? undefined : { left: px(face.x), ...place };
  const right = one ? undefined : { right: px(face.x), ...place };
  return (
    <>
      <div data-desk-groove="timer" className="desk-groove" ref={mounts.setTimer} style={{ left: px(board.x - DESK_GROOVE.timer * u), ...groove }} />
      <div data-desk-groove="race" className="desk-groove" ref={mounts.setRace} style={{ left: px(board.x + board.w + DESK_GROOVE.race * u), ...groove }} />
      <div ref={wrap} data-desk-boards={at.sides} data-tight={steps > 2 ? "" : undefined} className="desk-boards" style={one ? { right: px(face.x), ...place, ...units } : units}>
        <aside data-desk-board="left" aria-label="This game" className="desk-board" style={left}>
          <div ref={mounts.setLeft} className="desk-fill" />
        </aside>
        {children ? (
          <div data-desk-board="right" className="desk-board" style={right}>
            <OneSteps.Provider value={steps}>{children}</OneSteps.Provider>
          </div>
        ) : (
          <aside data-desk-board="right" aria-label="Your best" className="desk-board" style={right}>
            <div ref={mounts.setRight} className="desk-fill" />
          </aside>
        )}
      </div>
    </>
  );
});

/** "Retro" for an arcade game (its group), "Word" for a puzzle. */
function groupName(type: PuzzleType): string {
  const group = arcadeGroupOf(type);
  return group ? arcadeGroupInfo(group).label : CATEGORY_NAMES[puzzleDef(type).category];
}

interface DeskFigureProps {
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
}

/** The timer ticks several times a second. Its neighbours follow their own live HUD, key and progress subscriptions. */
export function DeskFigures({ timer, ...sides }: DeskFigureProps) {
  const slot = sides.desk.timer;
  return (
    <>
      {slot && timer
        ? createPortal(
            <TimerLookContext.Provider value={{ kind: "groove", place: "panel" }}>
              {timer}
            </TimerLookContext.Provider>,
            slot,
          )
        : null}
      <DeskSides {...sides} />
    </>
  );
}

const DeskSides = memo(function DeskSides({
  type,
  arcade,
  title,
  label,
  level,
  room,
  score,
  ping,
  topAction,
  onHelp,
  desk,
}: Omit<DeskFigureProps, "timer">) {
  const scheme = useControlScheme(type);
  const frameGoalNow = useFrameGoal(arcade ? undefined : type);
  // A goal the round itself sets (a level's, a stage's) says something the game's name doesn't: shown in a room too.
  const ownGoal = type && !arcade && frameGoalNow !== frameGoal(type) ? frameGoalNow : null;
  const goal = type ? (arcade ? puzzleGoal(type).replace(/\.$/, "") : frameGoalNow) : null;
  const [face, steps] = useSteps(desk.one ? 0 : DESK_KEY_ROWS, type ?? "");
  const tight = steps >= DESK_KEY_ROWS;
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
      {desk.tools ? createPortal(tools, desk.tools) : null}
      {desk.left
        ? createPortal(
            <div ref={face} data-arena-game data-desk-figures data-tight={tight ? "" : undefined} className="desk-face">
              <DeskName>{title}</DeskName>
              <div className="desk-sub">
                {type ? `${groupName(type)}, ` : null}
                <b>{label}</b>
                {!room && level && type ? <LevelMark level={level} title={LEVEL_LABEL[level]} className="desk-level" /> : null}
              </div>
              <div ref={desk.setRounds} className="desk-rounds" />
              {ownGoal ? <p className="desk-goal">{ownGoal}</p> : null}
              <div className="desk-mid">
                <div className="desk-score" data-arcade={arcade ? "" : undefined}>
                  <ScorePlaceContext.Provider value="panel">{score}</ScorePlaceContext.Provider>
                </div>
                <DeskStats type={type} />
              </div>
              {type && !desk.one ? <DeskKeys type={type} scheme={scheme} rows={Math.max(1, DESK_KEY_ROWS - steps)} /> : null}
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
              {label === "Practice" && type && !desk.one ? <NextChallenges type={type} /> : null}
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
});

/** The most key rows on the left board; the rest are in the game menu. */
const DESK_KEY_ROWS = 4;

/**
 * How many steps a full board has given way (0 to `most`): one more each time its lines come within a hair of the board's height. It
 * never takes a step back while the board keeps its size (`size`), so nothing flips to and fro during a round.
 */
function useSteps(most: number, size: string): [(node: HTMLElement | null) => void, number] {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [at, setAt] = useState({ size, steps: 0 });
  const steps = at.size === size ? Math.min(at.steps, most) : 0;
  useIsoLayoutEffect(() => {
    if (!node || steps >= most || typeof ResizeObserver === "undefined") return;
    const look = () => {
      const style = getComputedStyle(node);
      const room = node.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const used = [...node.children].reduce((sum, el) => {
        const own = getComputedStyle(el);
        // The middle's own margins, and the one side board's gap over the standings, are the spare room itself.
        const margins = el.matches(".desk-mid, .desk-board") ? 0 : (parseFloat(own.marginTop) || 0) + (parseFloat(own.marginBottom) || 0);
        return sum + (own.display === "none" || own.position === "absolute" ? 0 : (el as HTMLElement).offsetHeight + margins);
      }, 0);
      if (used + 12 > room) setAt({ size, steps: steps + 1 });
    };
    look();
    const observer = new ResizeObserver(look);
    observer.observe(node);
    for (const el of node.children) observer.observe(el);
    return () => observer.disconnect();
  }, [node, size, steps, most]);
  return [setNode, steps];
}

/** The game's name: 48u on one line, else 37u, else two lines (never three) at 44, 40 or 37u; one very long word is set narrower, and a name
 *  still too long for two lines is set narrower and smaller. Never cut. */
function DeskName({ children }: { children: ReactNode }) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  useIsoLayoutEffect(() => {
    if (!node || typeof ResizeObserver === "undefined") return;
    const fit = () => {
      const fits = (size: number, wrap: boolean, narrow = false) => {
        node.style.setProperty("--name", String(size));
        node.toggleAttribute("data-wrap", wrap);
        node.toggleAttribute("data-narrow", narrow);
        return node.scrollWidth <= node.clientWidth && Math.round(node.offsetHeight / parseFloat(getComputedStyle(node).lineHeight)) <= 2;
      };
      void (fits(48, false) || fits(37, false) || fits(44, true) || fits(40, true) || fits(37, true) || fits(37, false, true) || fits(34, false, true) || fits(28, false, true) || fits(34, true, true) || fits(28, true, true));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node.parentElement ?? node);
    return () => observer.disconnect();
  }, [node, children]);
  return (
    <div ref={setNode} className="desk-name">
      {children}
    </div>
  );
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
  const read = useCallback((layout: ParentNode) => readCounts(layout, type), [type]);
  const { progress, pills, counts } = useBoardStatus(true, read);
  const stats: DeskStat[] = [
    ...hud.filter((i) => i.main),
    ...hud.filter((i) => !i.main),
  ].flatMap((i) => hudStats(i.label, i.value));
  if (progress) stats.push(...(deskFrameOf(type)?.figures?.(progress) ?? progressStats(progress)));
  for (const p of pills) stats.push(statOf(p.label, p.value));
  // What the board prints for itself, where nothing above says it already.
  for (const c of statsOfCounts(counts, type)) if (!stats.some((s) => s.label === c.label || (s.value === c.value && s.value.includes("/")))) stats.push(c);
  const big = stats.length <= 2;
  const [list, setList] = useState<HTMLElement | null>(null);
  // One or two figures alone on the board are as large as fits (76u down to 32u); a longer value steps them down, a shorter one leaves them.
  const lengths = stats.map((s) => `${s.label}${s.value.length}`).join();
  useIsoLayoutEffect(() => {
    if (!list || typeof ResizeObserver === "undefined") return;
    let last = "";
    const fit = () => {
      const size = `${list.parentElement?.clientWidth}`;
      if (size !== last) list.style.removeProperty("--big");
      last = size;
      const from = parseFloat(list.style.getPropertyValue("--big")) || 76;
      for (const n of [76, 64, 54, 46, 40, 32]) {
        if (n > from) continue;
        list.style.setProperty("--big", String(n));
        if (list.scrollWidth <= list.clientWidth) break;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (list.parentElement) observer.observe(list.parentElement);
    return () => observer.disconnect();
  }, [list, lengths, big]);
  if (!stats.length) return null;
  return (
    <dl ref={setList} data-arena-hud-list data-desk-stats data-big={big ? "" : undefined} data-many={stats.length > 6 ? "" : undefined} className="desk-stats">
      {stats.map((s, i) => (
        <div key={i} data-wide={s.value.length > 9 ? "" : undefined}>
          {s.label ? <dt>{s.label}</dt> : null}
          <dd>{big ? s.value : <FitText>{s.value}</FitText>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Games played with the mouse alone, which have no list in desktopKeys.ts. */
const MOUSE: readonly (readonly [readonly string[], string])[] = [[["Click"], "Play with the mouse"]];

/** The game's keys, in its own order: at most four rows, fewer where the board is full. */
function DeskKeys({ type, scheme, rows }: { type: PuzzleType; scheme: ReturnType<typeof useControlScheme>; rows: number }) {
  const listed = deskFrameOf(type)?.keys ?? keyLines(screenKeys(type, true));
  if (listed.length && scheme && scheme !== "keys" && scheme !== "move") return <p className="desk-note">{SCHEME_NOTE[scheme]}</p>;
  return (
    <ul data-desk-keys className="desk-keys">
      {(listed.length ? listed : MOUSE).slice(0, rows).map(([keys, action]) => (
        <DeskKey key={`${keys.join()}${action}`} keys={keys} action={action} />
      ))}
    </ul>
  );
}

/** One row: caps, then what they do beside them, or underneath where the caps take more than 62 % of the width. */
function DeskKey({ keys, action }: { keys: readonly string[]; action: string }) {
  const [row, setRow] = useState<HTMLElement | null>(null);
  useIsoLayoutEffect(() => {
    if (!row || typeof ResizeObserver === "undefined") return;
    const fit = () => {
      row.removeAttribute("data-under");
      const caps = (row.firstElementChild as HTMLElement).offsetWidth;
      const words = row.lastElementChild as HTMLElement;
      // Words that would stand in four short lines or more beside the caps go under them too.
      const tall = words.offsetHeight > parseFloat(getComputedStyle(words).fontSize) * 1.12 * 3.5;
      row.toggleAttribute("data-under", tall || caps > row.clientWidth * 0.62 || row.scrollWidth > row.clientWidth + 1);
    };
    fit();
    let width = row.clientWidth;
    const observer = new ResizeObserver(() => {
      if (row.clientWidth === width) return;
      width = row.clientWidth;
      fit();
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [row]);
  return (
    <li ref={setRow}>
      <span>{keys.map((k, i) => (k === "to" ? <em key={i}>to</em> : k === "plus" ? <em key={i}>+</em> : <kbd key={i}>{k}</kbd>))}</span>
      <small>{action}</small>
    </li>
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
  const steps = useContext(OneSteps);
  const { shown, space } = standingsShown(rows, mySlot, desk.one ? ONE_ROWS[steps] : undefined);
  const playing = rows.filter((r) => !r.left);
  const gap = gapLine(rows, mySlot, round);
  return (
    <aside aria-label="Room" data-room-panel-body data-desk-room className="desk-face">
      {desk.rounds ? createPortal(rounds, desk.rounds) : null}
      {desk.race ? createPortal(arcade ? <DeskRace rows={rows} looks={looks} /> : <DeskDone rows={playing} finished={finished} />, desk.race) : null}
      <FitText className="desk-gap" data-long={gap.name ? "" : undefined}>{gap.title}</FitText>
      {gap.name ? <FitText className="desk-gap desk-player">{gap.name}</FitText> : null}
      <div className="desk-sub">{gap.sub}</div>
      <ol data-room-standings className="desk-list">
        {shown.map((r, i) => (
          <li key={r.slot} data-space={i === space ? "" : undefined} data-room-player={r.slot} data-me={r === me ? "" : undefined} data-left={r.left ? "" : undefined}>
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
  const mine = all.find((r) => r.me)?.id;
  const rival = mine === undefined ? undefined : rivalOf(rows, Number(mine))?.slot;
  // Hidden wherever the race strip is (a rated match): the groove stays dark.
  if (!racers.length) return null;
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
