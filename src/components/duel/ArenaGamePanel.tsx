import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { useGuestLook } from "@/components/nav/AvatarButton";
import { MyMiniCard } from "@/components/identity/MyMiniCard";
import { Segmented, Stars } from "@/design/components";
import { ChallengeRow, useChallengeJoules, useChallengeStates } from "@/components/games/ChallengeRows";
import { useServerChallenges } from "@/lib/challenges/challengesClient";
import { useAccount } from "@/lib/account/accountApi";
import { bestOf, levelStarsOf } from "@/lib/practice/progress";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { useDesktop } from "@/lib/desktop";
import { landscapeOffered, setLandscape, useLandscapeChosen } from "@/lib/gameFrame/landscape";
import { screenKeys } from "@/lib/desktopKeys";
import { puzzleDef, puzzleGoal } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { SCHEME_LABEL, SCHEME_NOTE, schemesFor, setSchemeFor, useControlScheme, type ControlScheme } from "@/lib/gameControls";

import { BoardKeys } from "@/components/puzzles/KeyCursor";
import { panelHud, readLiveHud, subscribeLiveHud, type LiveHudItem } from "@/lib/rated/liveHud";
import { useArenaPanelsHidden } from "@/lib/gameFrame/screenMode";
import { ScorePlaceContext } from "@/components/frame/ScoreBug";
import { ARENA_HUD_IN_PANEL } from "@/lib/gameFrame/arena";

import { useFrameGoal } from "./GameFrame";

/** This player's avatar in the frame: their card's avatar (an account) or their colour and initial (a guest). */
export function FrameMe({ size = 36 }: { size?: number }) {
  const { look, name } = useGuestLook();
  return <MyMiniCard guestLook={look} guestName={name || "You"} size={size} />;
}

/**
 * The arena's game block (phase 2 step 4 pass 2; lib/gameFrame/arena.ts): the live round's name, context, timer,
 * score, best and goal, the game menu and the controls tab, in the side panel beside the board (at the top of the room
 * panel in a room, whose standings follow it). GameLayout portals it here instead of drawing its header, so the
 * timer and score exist once.
 */
export function ArenaGamePanel({
  type,
  arcade,
  name,
  context,
  strip = null,
  ping,
  timer,
  score,
  opponent,
  menu,
  inRoom,
  practice,
  leftMount = null,
  cards = false,
}: {
  type: PuzzleType | undefined;
  arcade: boolean;
  name: ReactNode;
  context: ReactNode;
  /** The race strip (a room's arcade round): on a computer it sits under the game's name in the panel, 22 px, in its own row. */
  strip?: ReactNode;
  ping: ReactNode;
  timer: ReactNode;
  score: ReactNode;
  opponent: ReactNode;
  menu: ReactNode;
  inRoom: boolean;
  /** Practice: the score block is the best already, and this game's challenges are shown. */
  practice: boolean;
  /**
   * The Cabinet's left panel (polish plan B1, 20 Nov 2026): on an arcade play screen outside a room the head, ping,
   * timer and score go there and this panel keeps the status, goal, challenges and controls. Null: everything here.
   */
  leftMount?: HTMLElement | null;
  /** A landscape board's one panel (P4 desktop size PR 2): the Cabinet's cards, in one column. */
  cards?: boolean;
}) {
  const puzzleFrameGoal = useFrameGoal(arcade ? undefined : type);
  // Keyboard play for the boards that take only taps and drags (desktopKeys.ts BOARD_KEYS): on while the controls are Keyboard.
  const keysOn = useControlScheme(type) === "keys";
  const goal = type ? (arcade ? puzzleGoal(type).replace(/\.$/, "") : puzzleFrameGoal) : null;
  const head = (
    <>
      <div className="arena-game-head">
        <span className="game-frame-avatar">
          <FrameMe size={44} />
        </span>
        <span className="arena-game-titles">
          {name}
          {context}
        </span>
        <span className="arena-game-menu">{menu}</span>
      </div>
      {strip ? <div data-arena-strip className="arena-game-strip">{strip}</div> : null}
    </>
  );
  const pingNode = ping ? <div className="arena-game-ping">{ping}</div> : null;
  // With the panels hidden (screenMode.ts) the timer moves to the corner tools (ArenaScreenTools), once, never twice.
  const panelsHidden = useArenaPanelsHidden();
  const focusTimer = useFocusTimerMount(panelsHidden);
  const timerBody = timer ? (
    <div data-frame-timer className="arena-game-timer">
      {timer}
    </div>
  ) : null;
  const timerNode = panelsHidden ? null : timerBody;
  const focusTimerNode = panelsHidden && focusTimer && timerBody ? createPortal(timerBody, focusTimer) : null;
  // The score bug (stage 2a PR 2): the score block draws in its panel size here.
  const panelScore = <ScorePlaceContext.Provider value="panel">{score}</ScorePlaceContext.Provider>;
  const scoreNode = (
    <div className="arena-game-score">
      {opponent ? <span className="game-frame-avatar">{opponent}</span> : null}
      {panelScore}
      {type ? <GameStars type={type} withBest={!practice} /> : null}
    </div>
  );
  // The Cabinet's score card: the bug first (the big number), then the timer, then the opponent and the stars.
  const cabinetExtras =
    opponent || type ? (
      <div data-cab-extras className="arena-game-score">
        {opponent ? <span className="game-frame-avatar">{opponent}</span> : null}
        {type ? <GameStars type={type} withBest={!practice} /> : null}
      </div>
    ) : null;
  const goalNode = goal ? (
    <p data-arena-goal className="arena-game-goal">
      {goal}
    </p>
  ) : null;
  const keys = type ? <BoardKeys type={type} enabled={keysOn} /> : null;
  if (leftMount) {
    // The Cabinet (polish plan B1, mockup play-a-desktop): the game, the big score, the timer, best and this run on the
    // left; the goal, the next challenges and the controls on the right, each a navy card on the game's own scenery.
    const left = (
      <div data-arena-game-left className="arena-game cab-col">
        <section className="cab-card cab-head">
          {head}
          {pingNode}
        </section>
        <section data-cab-score className="cab-card cab-score" aria-label="Score">
          <span className="cab-caption">Score</span>
          {panelScore}
          {timerNode}
          {cabinetExtras}
        </section>
        <BoardStatus className="cab-card arena-game-status" caption="This run" hud />
      </div>
    );
    return (
      <div data-arena-game data-cabinet="" className="arena-game cab-col">
        {createPortal(left, leftMount)}
        {focusTimerNode}
        {goalNode ? (
          <section className="cab-card cab-goal" aria-label="Goal">
            <span className="cab-caption">Goal</span>
            {goalNode}
          </section>
        ) : null}
        {practice && type ? <NextChallenges type={type} card /> : null}
        {type ? <ControlsTab type={type} card /> : null}
        {keys}
      </div>
    );
  }
  if (cards) {
    // The landscape board (P4 desktop size PR 2): the Cabinet's cards in this one panel (score and this run in one card),
    // the Board choice in the Controls card (one tap back to upright), on screen above the challenges.
    return (
      <div data-arena-game data-cabinet="" data-card-column="" className="arena-game cab-col">
        <section className="cab-card cab-head">
          {head}
          {pingNode}
        </section>
        <section data-cab-score className="cab-card cab-score" aria-label="Score">
          <span className="cab-caption">Score</span>
          {panelScore}
          {timerNode}
          {cabinetExtras}
          <BoardStatus className="cab-status" caption="This run" hud />
        </section>
        {focusTimerNode}
        {goalNode ? (
          <section className="cab-card cab-goal" aria-label="Goal">
            <span className="cab-caption">Goal</span>
            {goalNode}
          </section>
        ) : null}
        {/* The controls before the challenges: the Board choice stays on screen at 1366x768. */}
        {type ? <ControlsTab type={type} card /> : null}
        {practice && type ? <NextChallenges type={type} card /> : null}
        {keys}
      </div>
    );
  }
  const stats = (
    <>
      {head}
      {pingNode}
      {timerNode}
      {scoreNode}
    </>
  );
  return (
    <div data-arena-game data-in-room={inRoom ? "" : undefined} className="arena-game">
      {stats}
      {focusTimerNode}
      <BoardStatus hud />
      {goalNode}
      {practice && type ? <NextChallenges type={type} /> : null}
      {type ? <ControlsTab type={type} /> : null}
      {keys}
    </div>
  );
}

/** The corner tools' timer slot while the panels are hidden (ArenaScreenTools renders it), found after it mounts. */
function useFocusTimerMount(on: boolean): HTMLElement | null {
  const [node, setNode] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!on) {
      setNode(null);
      return;
    }
    const find = () => document.querySelector<HTMLElement>("[data-arena-focus-timer]");
    const found = find();
    if (found) return setNode(found);
    const frame = requestAnimationFrame(() => setNode(find()));
    return () => cancelAnimationFrame(frame);
  }, [on]);
  return node;
}

/** The scheme chooser (the game menu and the controls tab): only where a game offers more than one. */
export function SchemeChooser({ type }: { type: PuzzleType }) {
  const scheme = useControlScheme(type);
  const offered = schemesFor(type);
  if (offered.length < 2 || !scheme) return null;
  return (
    <div data-scheme-chooser className="arena-scheme">
      <Segmented<ControlScheme>
        label="Controls"
        value={scheme}
        onChange={(next) => setSchemeFor(type, next)}
        options={offered.map((s) => ({ value: s, label: SCHEME_LABEL[s] }))}
        data={{ "data-scheme": scheme }}
      />
      <span className="arena-scheme-note">{SCHEME_NOTE[scheme]}</span>
    </div>
  );
}

/**
 * The landscape board's choice (P4 desktop size PR 2; lib/gameFrame/landscape.ts): Upright or Landscape, for a game that
 * offers it, on a computer. Off (Upright) until the player picks Landscape; kept per game on this device.
 */
export function BoardChooser({ type }: { type: PuzzleType }) {
  const on = useLandscapeChosen(type);
  if (!landscapeOffered(type)) return null;
  return (
    <div data-board-chooser className="arena-scheme">
      <Segmented<"upright" | "landscape">
        label="Board"
        value={on ? "landscape" : "upright"}
        onChange={(next) => setLandscape(type, next === "landscape")}
        options={[
          { value: "upright", label: "Upright" },
          { value: "landscape", label: "Landscape" },
        ]}
        data={{ "data-board": on ? "landscape" : "upright" }}
      />
    </div>
  );
}

/**
 * The controls tab (replacing the keyboard hint box): a small "Controls" tab at the foot of the panel that pulls up
 * the game's keys and its control choice. Computers with a mouse only (useDesktop); nothing on a touch screen.
 */
export function ControlsTab({ type, card = false }: { type: PuzzleType; card?: boolean }) {
  const desktop = useDesktop();
  const [open, setOpen] = useState(false);
  const scheme = useControlScheme(type);
  const landscape = useLandscapeChosen(type);
  if (!desktop) return null;
  const keys = scheme === "keys" || scheme === "move" ? screenKeys(type, true, landscape) : undefined;
  const offered = schemesFor(type);
  if (card)
    // The Cabinet's controls card: the keys as chips, always shown (there is room), and the choice where there is one.
    return (
      <section data-controls-tab data-cab-controls aria-label="Controls" className="arena-controls cab-card cab-controls">
        <span className="cab-caption">Controls</span>
        {/* The Board choice first (P4 desktop size PR 2): one tap back to upright, on screen even at 1366x768. */}
        <BoardChooser type={type} />
        {keys?.length ? (
          <ul className="cab-keys">
            {keys.map(([key, action]) => (
              <li key={key}>
                <kbd>{key}</kbd>
                <span>{action}</span>
              </li>
            ))}
          </ul>
        ) : scheme ? (
          <span className="arena-scheme-note">{SCHEME_NOTE[scheme]}</span>
        ) : null}
        <SchemeChooser type={type} />
      </section>
    );
  return (
    <div data-controls-tab data-open={open ? "" : undefined} className="arena-controls">
      {open ? (
        <div data-controls-hint aria-label="Controls" className="arena-controls-body">
          <SchemeChooser type={type} />
          <BoardChooser type={type} />
          {keys?.length ? (
            <ul className="arena-controls-keys">
              {keys.map(([key, action]) => (
                <li key={key}>
                  <kbd>{key}</kbd> {action}
                </li>
              ))}
            </ul>
          ) : null}
          {offered.length < 2 && scheme ? <span className="arena-scheme-note">{SCHEME_NOTE[scheme]}</span> : null}
        </div>
      ) : null}
      <button
        type="button"
        data-controls-toggle
        aria-expanded={open}
        className="press arena-controls-tab"
        onClick={() => setOpen((v) => !v)}
        title={puzzleDef(type).name}
      >
        Controls · {scheme ? SCHEME_LABEL[scheme] : ""}
        <span aria-hidden="true" className="arena-controls-caret" data-open={open ? "" : undefined}>
          ▴
        </span>
      </button>
    </div>
  );
}

/**
 * This game's stars (Easy, Classic, Hard) and, where the score block isn't already the best (a room, the Daily), the
 * best: the account's practice progress (the same as the Games page). Nothing until it has answered.
 */
export function GameStars({ type, withBest }: { type: PuzzleType; withBest: boolean }) {
  const progress = usePracticeProgress();
  if (!progress) return null;
  const best = withBest ? bestOf(progress, type) : null;
  return (
    <span data-arena-stars className="arena-game-stars">
      <Stars levels={levelStarsOf(progress, type)} size="m" />
      {best !== null ? (
        <span data-arena-best className="arena-game-best">
          Best {best}
        </span>
      ) : null}
    </span>
  );
}

export interface Pill {
  id: string;
  label: string;
  value: string;
  tone: string | null;
}

/**
 * The board's status in the panel: the goal line's progress ("13 / 36 filled", "Stage 2 of 3") and the game's status
 * pills (moves, par, mistakes, lives…), read from the board's own (hidden in the arena, game-fx.css), so each number is
 * on screen once. Shown only when the game has them.
 */
const NO_HUD: readonly LiveHudItem[] = [];

/**
 * The arcade canvas HUD's values for the arena's panel (docs/desktop-support.md "The canvas HUD in the panel", item 4):
 * what the stage's last draw noted (src/lib/rated/liveHud.ts), only while the HUD is drawn in the panel instead of the
 * world (ARENA_HUD_IN_PANEL), so each value shows once.
 */
/** `desk`: the framed screen's side board, which also lists the figures noted for it alone. */
export function useLiveHud(on: boolean, desk = false): readonly LiveHudItem[] {
  const items = useSyncExternalStore(subscribeLiveHud, readLiveHud, () => NO_HUD);
  return on && ARENA_HUD_IN_PANEL ? (desk ? items : panelHud(items)) : NO_HUD;
}

/** The HUD's values as rows: label left, value right; a Retro readout (one string, no label) on its own; `main` first and big. */
export function HudRows({ items }: { items: readonly LiveHudItem[] }) {
  const ordered = [...items.filter((i) => i.main), ...items.filter((i) => !i.main)];
  return (
    <ul data-arena-hud-list data-many={ordered.length > 6 ? "" : undefined} className="arena-hud">
      {ordered.map((item, i) => (
        <li
          key={i}
          className="arena-hud-row"
          data-arena-hud-item={item.label || item.value}
          data-main={item.main ? "" : undefined}
          data-gold={item.gold ? "" : undefined}
        >
          {item.label ? <span className="arena-hud-label">{item.label}</span> : null}
          <span className="arena-hud-value">{item.value}</span>
          {item.bar !== undefined ? (
            <span className="arena-hud-bar" aria-hidden="true" style={{ "--arena-hud-bar": item.bar } as CSSProperties} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** The goal line's progress and the board's own status pills, read as a move changes them; `counts` (a stable function) reads more off the board. */
export function useBoardStatus(withPills = true, counts?: (layout: ParentNode) => string[]): { progress: string | null; pills: Pill[]; counts: string[] } {
  const [state, setState] = useState<{ progress: string | null; pills: Pill[]; counts: string[] }>({ progress: null, pills: [], counts: [] });
  useEffect(() => {
    const layout = document.querySelector("[data-round-layout]");
    if (!layout) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const progress = layout.querySelector("[data-goal-progress]")?.textContent?.trim() || null;
      const pills = [...(withPills ? layout.querySelectorAll("[data-game-stage] [data-hud-pills] .hud-pill") : [])].map((el, i) => ({
        id: el.getAttribute("data-hud-pill") || String(i),
        label: el.querySelector(".hud-pill-label")?.textContent?.trim() ?? "",
        value: el.querySelector(".hud-pill-value")?.textContent?.trim() ?? "",
        tone: el.getAttribute("data-tone"),
      }));
      const next = { progress, pills, counts: counts?.(layout) ?? [] };
      setState((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    read();
    // A change a move makes: one read a frame at most, never a loop of its own.
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(read);
    });
    observer.observe(layout, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [withPills, counts]);
  return state;
}

export function BoardStatus({
  className = "arena-game-status",
  pills: withPills = true,
  caption,
  hud: withHud = false,
}: { className?: string; pills?: boolean; caption?: string; hud?: boolean } = {}) {
  const hud = useLiveHud(withHud);
  const state = useBoardStatus(withPills);
  if (!state.progress && !state.pills.length && !hud.length) return null;
  const hudRows = hud.length ? <HudRows items={hud} /> : null;
  const rows = (
    <>
      {state.progress ? (
        <div className="arena-status-row" data-arena-progress>
          <dt>Progress</dt>
          <dd>{state.progress}</dd>
        </div>
      ) : null}
      {state.pills.map((p) => (
        <div key={p.id} className="arena-status-row" data-arena-pill={p.id} data-tone={p.tone ?? undefined}>
          <dt>{p.label}</dt>
          <dd>{p.value}</dd>
        </div>
      ))}
    </>
  );
  if (caption)
    return (
      <section aria-label={caption} className={className}>
        <span className="cab-caption">{caption}</span>
        {hudRows}
        {state.progress || state.pills.length ? (
          <dl data-arena-status className="cab-status">
            {rows}
          </dl>
        ) : null}
      </section>
    );
  if (hudRows)
    return (
      <div className={className}>
        {hudRows}
        {state.progress || state.pills.length ? (
          <dl data-arena-status className="arena-status-list">
            {rows}
          </dl>
        ) : null}
      </div>
    );
  return (
    <dl data-arena-status className={className}>
      {rows}
    </dl>
  );
}

/** Practice: the next one or two of this game's challenges in progress (new ones when none has started), with progress. */
export function NextChallenges({ type, card = false }: { type: PuzzleType; card?: boolean }) {
  const server = useServerChallenges(false);
  const states = useChallengeStates(server, type);
  const joules = useChallengeJoules();
  const account = useAccount().kind === "account";
  const open = states.filter((s) => s.status === "progress");
  const next = (open.length ? open : states.filter((s) => s.status === "new")).slice(0, 2);
  if (!next.length) return null;
  return (
    <section data-arena-challenges aria-label="Challenges" className={card ? "arena-game-challenges cab-card" : "arena-game-challenges"}>
      <span className={card ? "cab-caption" : "arena-game-caption"}>{card ? "Next challenges" : open.length ? "Challenges in progress" : "Challenges"}</span>
      <ul className="gm-ch-list">
        {next.map((s) => (
          <ChallengeRow key={s.challenge.id} state={s} joules={joules} account={account} />
        ))}
      </ul>
    </section>
  );
}
