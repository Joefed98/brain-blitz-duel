import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { FitText } from "@/components/app/FitText";
import { RoomMiniCard } from "@/components/duel/RoomPlayer";
import { Icon } from "@/design/components";
import type { GameLook } from "@/lib/arcade/skins/look";
import { serverNow } from "@/lib/duel/clock";
import { PLAYER_COLOURS, type PlayerLook } from "@/lib/duel/playerLook";
import type { PuzzleData } from "@/lib/duel/types";
import { colourShare } from "@/lib/live/look/page";
import { clockText, gapLine, lookOrder, tugAt, type LookRow } from "@/lib/live/look/table";
import type { LookFeed } from "@/lib/live/look/feed";
import { ArcadePicture } from "./ArcadePicture";
import { MirrorBoard } from "./MirrorBoard";
import "./watch.css";

export interface WatchPlayer {
  slot: number;
  name: string;
  character: string | null;
  finished: boolean;
}

/** How long "Sam finished" stands before the next player still playing comes on, or the page closes. */
export const LOOK_FINISHED_MS = 1_800;
const SLIDE_MS = 340;
const SWIPE_PX = 48;

const colours = (vars: Record<`--${string}`, string>): CSSProperties => vars as CSSProperties;

/**
 * Watching a match (signed on PR 959, design D; docs/rooms-tv-jan2.md): one player's own screen as it happens. Two players are two plain
 * named tabs with the cyan and red bar under them; a fuller room is the watched player's name along the top and everybody along the
 * bottom. A tap or a swipe changes player. It is a game's screen, so it is dark in either theme.
 */
export function WatchView({
  feed,
  puzzle,
  game,
  round,
  rounds,
  startMs,
  endMs,
  players,
  mySlot,
  myScore,
  scores,
  seat,
  looks,
  gameLooks,
  onSeat,
  onBack,
  note,
}: {
  feed: LookFeed | null;
  puzzle: PuzzleData;
  game: string;
  round: number;
  rounds: number;
  startMs: number;
  endMs: number;
  players: readonly WatchPlayer[];
  /** This phone's own seat and stored score, when its player is one of them. */
  mySlot: number | null;
  myScore: number | null;
  /** The live scores the room's phones have of each other, for the players not being watched. */
  scores: ReadonlyMap<number, number>;
  seat: number;
  looks: ReadonlyMap<number, PlayerLook>;
  gameLooks: Readonly<Record<string, GameLook>> | undefined;
  onSeat: (seat: number) => void;
  onBack: () => void;
  /** Said over the picture instead of it, when the server won't show it. */
  note?: string | null;
}) {
  // Scores and the clock move four times a second; the picture draws itself.
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => view.current?.focus({ preventScroll: true }), []);

  const unit = [...(feed?.seats.values() ?? [])].some((s) => !s.arcade) ? "%" : "";
  const rows = players.map((p): LookRow => {
    const watched = feed?.seats.get(p.slot);
    const mine = p.slot === mySlot;
    const live = watched ? (watched.arcade ? watched.score(Date.now()) : watched.far === null ? null : Math.round(watched.far * 100)) : null;
    return { slot: p.slot, name: p.name, finished: p.finished, me: mine, value: mine ? (unit ? null : myScore) : p.finished ? null : (live ?? scores.get(p.slot) ?? null) };
  });
  const two = players.length === 2;
  const order = two ? rows : lookOrder(rows);
  const open = players.filter((p) => p.slot !== mySlot && !p.finished).map((p) => p.slot);
  const on = rows.find((r) => r.slot === seat);

  // The player coming on slides over the one going off, from the side they are on.
  const [was, setWas] = useState<{ seat: number; back: boolean } | null>(null);
  const shown = useRef(seat);
  if (shown.current !== seat) {
    const at = (slot: number) => order.findIndex((r) => r.slot === slot);
    const back = at(seat) < at(shown.current);
    setWas({ seat: shown.current, back });
    shown.current = seat;
  }
  useEffect(() => {
    if (!was) return;
    const t = setTimeout(() => setWas(null), SLIDE_MS);
    return () => clearTimeout(t);
  }, [was]);

  const go = (step: 1 | -1) => {
    const ring = order.map((r) => r.slot).filter((slot) => open.includes(slot));
    const at = ring.indexOf(seat);
    const next = ring[at + step];
    if (next !== undefined) onSeat(next);
  };
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // A player who finishes is left on the screen for a moment, then somebody still playing comes on, or there is nobody left.
  const finished = on?.finished ?? true;
  const leave = useRef({ open, onSeat, onBack });
  leave.current = { open, onSeat, onBack };
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => {
      const next = leave.current.open[0];
      if (next === undefined) leave.current.onBack();
      else leave.current.onSeat(next);
    }, LOOK_FINISHED_MS);
    return () => clearTimeout(t);
  }, [finished, seat]);

  const colourOf = (slot: number) => PLAYER_COLOURS[looks.get(slot)?.colour ?? 0]!.hex;
  const text = (r: LookRow) => (r.value === null ? (r.finished ? "Done" : "Playing") : `${r.value}${unit}`);
  const picture = (slot: number): ReactNode => {
    const watched = feed?.seats.get(slot);
    const player = players.find((p) => p.slot === slot);
    const name = player?.name ?? "Player";
    if (!watched?.heard) return <p className="wm-say" data-look-waiting="">Getting {name}’s screen</p>;
    return watched.arcade ? (
      <ArcadePicture watched={watched} puzzle={puzzle} look={gameLooks?.[String(slot)]} character={player?.character ?? null} name={name} />
    ) : (
      <MirrorBoard puzzle={puzzle} boardKey={watched.boardKey} startMs={startMs} rev={watched.rev} name={name} />
    );
  };
  const clock = clockText(endMs - serverNow());
  const back = (
    <button type="button" className="wm-back" aria-label="Stop watching" data-look-back="" onClick={onBack}>
      <Icon name="back" size={22} />
    </button>
  );
  const pane = (slot: number, how: string | undefined) => (
    <div key={slot} className="wm-pane" data-slide={how}>
      {picture(slot)}
    </div>
  );
  // Over the whole page, the room's own header with it.
  return createPortal(
    <div
      ref={view}
      tabIndex={-1}
      className="wm-page"
      data-look-view=""
      data-look-seat={seat}
      role="dialog"
      aria-modal="true"
      aria-label={`Watching ${on?.name ?? "a player"}`}
      data-two={two ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") onBack();
        else if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
        else return;
        e.stopPropagation();
      }}
    >
      {two ? (
        <>
          <header className="wm-tabs game-screen" data-skin="room">
            {back}
            {order.map((r, i) => {
              const may = open.includes(r.slot);
              const here = r.slot === seat;
              return (
                <button
                  key={r.slot}
                  type="button"
                  className="wm-tab"
                  data-look-tab={r.slot}
                  data-side={i ? "b" : "a"}
                  aria-pressed={here}
                  disabled={!may && !here}
                  onClick={() => may && !here && onSeat(r.slot)}
                >
                  <FitText className="wm-name">{r.name}</FitText>
                  <span className="wm-tab-row">
                    <strong data-word={r.value === null ? "" : undefined}>{text(r)}</strong>
                    <span>{here ? "Watching" : r.me ? "You" : may ? "Switch" : "Finished"}</span>
                  </span>
                </button>
              );
            })}
          </header>
          <div className="wm-line game-screen" data-skin="room">
            <b>LIVE</b>
            <FitText className="wm-game">{`${game}, game ${round} of ${rounds}`}</FitText>
            <span data-look-clock="">{clock}</span>
          </div>
          <div className="wm-tug" aria-hidden="true" data-look-tug="" style={colours({ "--wm-at": `${tugAt(order[0]!.value, order[1]!.value, unit)}%` })}>
            <i />
          </div>
        </>
      ) : (
        <header className="wm-head game-screen" data-skin="room" style={colours({ "--wm-c": colourOf(seat), "--wm-share": `${colourShare(colourOf(seat), "head")}%` })}>
          {back}
          <div>
            <FitText className="wm-name">{on?.name ?? "Player"}</FitText>
            {on?.value !== null && on !== undefined ? <strong>{text(on)}</strong> : null}
          </div>
          <div>
            <span>Watching</span>
            <FitText as="small">{gapLine(rows, seat, unit)}</FitText>
          </div>
        </header>
      )}
      <div
        className="wm-stage"
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from) return;
          const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
          if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (swipe.current = null)}
      >
        {was ? pane(was.seat, was.back ? "off-right" : "off-left") : null}
        {pane(seat, was ? (was.back ? "on-left" : "on-right") : undefined)}
        {finished || note ? (
          <div className="wm-over" role="status" data-look-note="">
            <p className="wm-say">{finished ? `${on?.name ?? "They"} finished` : note}</p>
          </div>
        ) : null}
      </div>
      {two ? (
        <div className="wm-dots" aria-hidden="true">
          {order.map((r) => (
            <i key={r.slot} data-on={r.slot === seat ? "" : undefined} />
          ))}
        </div>
      ) : (
        <nav className="wm-chips game-screen" data-skin="room" aria-label="Watch another player" style={colours({ "--wm-n": String(Math.min(8, order.length)) })} data-rows={order.length > 8 ? "2" : undefined}>
          {order.map((r, i) => (
            <button
              key={r.slot}
              type="button"
              className="wm-chip"
              data-look-chip={r.slot}
              aria-pressed={r.slot === seat}
              aria-label={`${r.name}, ${r.finished ? "finished" : text(r)}${r.me ? ", you" : ""}`}
              disabled={!open.includes(r.slot) && r.slot !== seat}
              style={colours({ "--wm-c": colourOf(r.slot), "--wm-share": `${colourShare(colourOf(r.slot), "chip")}%` })}
              onClick={() => r.slot !== seat && onSeat(r.slot)}
            >
              <i>{r.value === null ? "" : i + 1}</i>
              <RoomMiniCard slot={r.slot} name={r.name} look={looks.get(r.slot)} size={34} />
              {r.finished && !r.me ? <Icon name="check" size={18} /> : <b data-word={r.value === null ? "" : undefined}>{r.me && r.value === null ? "You" : text(r)}</b>}
            </button>
          ))}
        </nav>
      )}
    </div>,
    document.body,
  );
}
