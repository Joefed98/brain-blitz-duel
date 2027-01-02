/**
 * The duel score bar (signed 13 Dec 2026: wave-1-galleries, B's bar with the sided line; docs/rated/score-bar.md): a ranked
 * 1v1's header on phones. Both players and their scores for this game, the series between them, a gap bar, the timer's thin line,
 * and under it one 30 px event line that is always there, so the game below never moves and nothing is drawn over it.
 *
 * One event at a time, the newest: yours from the left, theirs from the right, gone after two and a half seconds; Overcharge holds
 * the line while it lasts; in a race the seconds between you stand there otherwise (useRaceGap). It only listens, and the hidden
 * finish blanks their score, the gap bar and their events (useRoomScores, the ticker's own rule).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { AnimatedScore } from "@/components/duel/AnimatedScore";
import { useTickerRows, type EventTickerProps } from "@/components/live/EventTicker";
import { PlayerDisc } from "@/design/identity/card";
import { onComboMoment } from "@/lib/feel/combo";
import { useOvercharge } from "@/lib/feel/useOvercharge";
import { WORDS } from "@/lib/live/ticker/rules";
import type { RaceGap } from "@/lib/rated/raceGap";
import type { RatedPlayer } from "@/lib/rated/backend";

import { useRoomScores, type RoomScoreProps } from "./RatedFrameScore";
import { useRaceGap } from "./useRaceGap";

/** How long an event stands (duel-bar.css fades it in and out inside this). */
export const EVENT_MS = 2_600;

export interface DuelEvent {
  /** A new one replaces the last, and starts again. */
  id: number | string;
  who: "me" | "them";
  icon: "lead" | "done" | "out" | `×${number}`;
  word: string;
  detail?: string;
}

const NO_LOOK = { cardArt: null, frame: null, nameColour: null, avatar: null };
const colourOf = (p: RatedPlayer | undefined, fallback: string) => {
  const c = p?.look.avatar?.colour;
  return typeof c === "number" && c >= 0 && c < 32 ? `var(--jz-player-${c})` : fallback;
};
const PATHS = { lead: "M1 11 6 6l3 3 6-7M11 2h4v4", done: "M2.5 6.5 6 10 13.5 2.5", out: "M4 2l8 8M12 2l-8 8" } as const;

function Icon({ of }: { of: DuelEvent["icon"] }) {
  return (
    <span className="dsb-icon" aria-hidden="true">
      {of in PATHS ? (
        <svg viewBox="0 0 16 12" width="15" height="11">
          <path d={PATHS[of as keyof typeof PATHS]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        of
      )}
    </span>
  );
}

export interface DuelBarViewProps {
  me: RatedPlayer | undefined;
  them: RatedPlayer | undefined;
  /** The room's own names for us, until the match's cards are here. */
  names?: readonly [string, string];
  mine: number | null;
  theirs: number | null;
  /** The hidden finish: their score, the gap bar and their events say nothing. */
  hidden: boolean;
  game: number;
  games: number;
  outcomes: readonly ("win" | "loss" | "draw")[];
  event: DuelEvent | null;
  /** Seconds left of an open Overcharge, or null. */
  overcharge: number | null;
  gap: RaceGap | null;
  timer: ReactNode;
  menu: ReactNode;
  extra?: ReactNode;
}

/** The bar as it is drawn. */
export function DuelBarView({ me, them, names = ["You", "Opponent"], mine, theirs, hidden, game, games, outcomes, event, overcharge, gap, timer, menu, extra }: DuelBarViewProps) {
  const name = them?.username ?? names[1];
  const [my, their] = [colourOf(me, "var(--jz-cyan)"), colourOf(them, "var(--jz-text-3)")];
  const sum = (mine ?? 0) + (theirs ?? 0);
  const share = sum > 0 ? (mine ?? 0) / sum : 0.5;
  const shown = event && !(hidden && event.who === "them") ? event : null;
  // Two players in one colour: theirs is the darker of the two.
  const style = { "--dsb-me": my, "--dsb-them": my === their ? `color-mix(in srgb, ${their} 55%, var(--jz-bg))` : their, "--dsb-share": share } as CSSProperties;
  return (
    <div className="dsb" data-duel-bar="" data-frame-score data-rated-score={hidden ? "hidden" : "live"} style={style}>
      <div className="dsb-top">
        <div className="dsb-side" data-score-row="me">
          <PlayerDisc player={{ kind: "card", name: me?.username ?? names[0], look: me?.look ?? NO_LOOK }} size={32} />
          <div>
            <span className="dsb-name"><FitText>{me?.username ?? names[0]}</FitText></span>
            {mine === null ? <span className="dsb-score">–</span> : <AnimatedScore value={mine} className="dsb-score" />}
          </div>
        </div>
        <div className="dsb-series">
          <span data-one-line="">{`Game ${game} of ${games}`}</span>
          <span className="dsb-dots" role="img" aria-label={`Games won: you ${outcomes.filter((o) => o === "win").length}, ${name} ${outcomes.filter((o) => o === "loss").length}`}>
            {Array.from({ length: games }, (_, i) => (
              <i key={i} data-game={outcomes[i] ?? (i === game - 1 ? "now" : "next")} />
            ))}
          </span>
        </div>
        <div className="dsb-side" data-score-row="them">
          <div>
            <span className="dsb-name"><FitText>{name}</FitText></span>
            {hidden ? (
              <span className="dsb-score" aria-label={`${name}’s score is hidden`} data-hidden-score>
                ?
              </span>
            ) : theirs === null ? (
              <span className="dsb-score">–</span>
            ) : (
              <AnimatedScore value={theirs} className="dsb-score" />
            )}
          </div>
          <PlayerDisc player={{ kind: "card", name, look: them?.look ?? NO_LOOK }} size={32} />
        </div>
        <div className="dsb-menu">
          {menu}
          {extra}
        </div>
      </div>
      <div className="dsb-gap" data-gap-bar={hidden ? "hidden" : share.toFixed(3)} aria-hidden="true">
        {hidden ? null : <i />}
        <b />
      </div>
      <div className="dsb-timer">{timer}</div>
      <div className="dsb-slot" data-event-slot={overcharge !== null ? "overcharge" : shown ? shown.who : gap ? "gap" : "empty"}>
        {overcharge !== null ? (
          <div className="dsb-overcharge" aria-hidden="true">
            <strong>Overcharge</strong>
            <span>{`Double points · ${overcharge}s`}</span>
          </div>
        ) : shown ? (
          <div key={shown.id} className="dsb-event" data-who={shown.who}>
            <Icon of={shown.icon} />
            <FitText className="dsb-words">
              <b>{shown.word}</b>
              {shown.detail ? <span className="dsb-detail">{shown.detail}</span> : null}
            </FitText>
            <i aria-hidden="true" />
          </div>
        ) : gap ? (
          <div className="dsb-race" data-ahead={gap.side}>
            <i aria-hidden="true" />
            <FitText className="dsb-words">
              <span>{name}</span>{" "}
              <b>{gap.seconds < 0.05 ? "level" : `${gap.seconds.toFixed(1)} s ${gap.side === "them" ? "ahead" : "behind"}`}</b>
            </FitText>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** In the room: the match's scores, and what has just happened. */
export function DuelScoreBar({ ticker, games, outcomes, timer, menu, extra, ...room }: Omit<RoomScoreProps, "round"> & {
  ticker: Omit<EventTickerProps, "looks">;
  games: number;
  outcomes: readonly ("win" | "loss" | "draw")[];
  timer: ReactNode;
  menu: ReactNode;
}) {
  const { round, mySlot, live } = ticker;
  const { match, mine, theirs, hidden } = useRoomScores({ ...room, round });
  const { rows } = useTickerRows(ticker);
  const oc = useOvercharge();
  const gap = useRaceGap(live);
  const [event, setEvent] = useState<DuelEvent | null>(null);
  const scores = useRef({ mine, theirs });
  scores.current = { mine, theirs };

  const last = rows.at(-1);
  const lastId = last && !last.gone ? last.id : null;
  useEffect(() => {
    if (!last || lastId === null) return;
    const me = last.slots[0] === mySlot, { mine: a, theirs: b } = scores.current;
    const by = a !== null && b !== null ? (me ? a - b : b - a) : 0;
    const name = ticker.seats.find((s) => s.slot === last.slots[0])?.name.trim() || "Your opponent";
    const lead = last.words === WORDS.lead;
    setEvent({
      id: `${ticker.roundKey}:${lastId}`,
      who: me ? "me" : "them",
      icon: lead ? "lead" : last.words === WORDS.done ? "done" : "out",
      word: lead ? (me ? "Lead change" : `${name} takes the lead`) : me ? `You ${last.words}` : `${name} ${last.words}`,
      ...(lead && by > 0 ? { detail: me ? `You’re ahead by ${by}` : `by ${by}` } : {}),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId]);

  // Your own combo's word, said here in place of the callout over the game.
  useEffect(() => {
    if (!live) return;
    let n = 0;
    return onComboMoment((m) => {
      if (m.kind === "milestone") setEvent({ id: `combo:${ticker.roundKey}:${n++}`, who: "me", icon: `×${m.milestone.at}`, word: m.milestone.word, detail: `Combo ×${m.milestone.at}` });
    });
  }, [live, ticker.roundKey]);

  useEffect(() => setEvent(null), [ticker.roundKey]);
  useEffect(() => {
    if (!event) return;
    const id = setTimeout(() => setEvent(null), EVENT_MS);
    return () => clearTimeout(id);
  }, [event]);

  const nameOf = (mineToo: boolean) => ticker.seats.find((s) => (s.slot === mySlot) === mineToo)?.name.trim();
  const names = [nameOf(true) || "You", nameOf(false) || "Opponent"] as const;
  return (
    <>
      <span className="sr-only" aria-live="polite">
        {oc.active ? "Overcharge: double points" : event && !(hidden && event.who === "them") ? `${event.word}${event.detail ? ` ${event.detail}` : ""}` : ""}
      </span>
      <DuelBarView
        me={match?.me} them={match?.them} names={names} mine={mine} theirs={theirs} hidden={hidden} game={round} games={games} outcomes={outcomes} event={event}
        overcharge={oc.active ? Math.max(1, Math.ceil(oc.msLeft / 1000)) : null} gap={gap} timer={timer} menu={menu} extra={extra}
      />
    </>
  );
}
