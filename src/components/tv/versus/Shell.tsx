/** A live match on the room's TV (signed Dec 2026: docs/design/mockups-dec-2026/live-match, 9A): its top row, a player's stack at each side, and the line under it. */
import type { CSSProperties, ReactNode } from "react";
import { AppWordmark } from "@/components/brand/AppWordmark";
import { APP_URL } from "@/config/appUrl";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { TV_LOST_LINE, type TvView } from "@/lib/tv/tv";
import "./versus.css";

const HOST = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
/** Where the stacks stand, and the most they may rise, stage px. */
const FLOOR = 800;
const MOST = 430;

export interface SidePlayer {
  slot: number;
  name: string;
  /** Their room colour. */
  ink: string;
  player: CardPlayer;
}

export function Head({ view, clock, last, live, lost, extra }: { view: TvView; clock?: string; last?: boolean; live: boolean; lost: boolean; extra?: ReactNode }) {
  return (
    <header className="tvv-head">
      <span className="tv-wordmark">
        <AppWordmark still />
      </span>
      <span data-tv-context="">
        Round {view.round} of {view.roundCount} / {view.game?.name}
      </span>
      {clock ? <b data-tv-clock="live" data-last={last ? "" : undefined} role="timer">{clock}</b> : null}
      {lost ? <span className="tv-lost" role="status" data-tv-lost="">{TV_LOST_LINE}</span> : live ? <i>Live</i> : null}
      {extra}
      <span className="tvv-code">
        {HOST} <b data-tv-room-code="">{view.roomCode}</b>
      </span>
    </header>
  );
}

/** A name too wide for one line at its full size is drawn smaller, on two if it needs them: 28 px at the least on a TV. */
export const isLong = (name: string): boolean => name.length > 9;

/** One scale for both stacks: as tall as they go in a long game, and never so tall that a round's points can't be seen. */
export const stackScale = (totals: readonly number[]): number => Math.min(0.62, MOST / Math.max(1, ...totals));

/**
 * A player's stack: the total they came in with, and this round's points on top of it as they come. `gain` null: a room that
 * counts places, where a round's points are not added.
 */
export function Side({ who, x, base, gain, scale, quiet = null, lit, beaten }: { who: SidePlayer; x: number; base: number; gain: number | null; scale: number; quiet?: number | null; /** Ringed: their point, or their win. */ lit?: string | undefined; beaten?: boolean }) {
  const up = gain ?? 0;
  const [low, high] = [base * scale, up * scale];
  const top = FLOOR - low - high;
  return (
    <div className="tvv-side" data-tv-player={who.slot} data-quiet={quiet !== null ? "" : undefined} data-beaten={beaten ? "" : undefined} style={{ left: x, "--ink": who.ink } as CSSProperties}>
      <div className="tvv-base" style={{ top: FLOOR - low, height: low }} />
      {up ? <div className="tvv-gain" style={{ top, height: Math.max(4, high - 5) }} /> : null}
      {up ? <b className="tvv-up" style={{ top: top - 58 }}>+{up}</b> : null}
      <span className="tvv-disc" style={{ top: top - (up ? 192 : 142), ...(lit ? ({ "--lit": lit } as CSSProperties) : {}) }}>
        <PlayerDisc player={who.player} size={124} />
        {quiet !== null ? <b>{quiet}</b> : null}
      </span>
      <b className="tvv-total" style={{ top: FLOOR + 10 }}>{base + up}</b>
      <p className="tvv-name" data-long={isLong(who.name) ? "" : undefined}>{who.name}</p>
    </div>
  );
}

export function Line({ children, left }: { children: ReactNode; left?: number }) {
  return (
    <>
      {left === undefined ? <img className="tvv-visor" src="/rooms/tv-visor.webp" alt="" /> : null}
      <p className="tvv-line" data-tv-line="" style={left === undefined ? undefined : { left }}>{children}</p>
    </>
  );
}
