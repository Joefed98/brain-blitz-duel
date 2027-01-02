/**
 * The in-game event ticker (signed Dec 2026, "standing still"; docs/live/ticker.md): what the other players are doing, in a
 * 30 px strip of its own between the live header and the game. Small lines side by side, the newest at the right; the row
 * steps one place left only when a line lands, an older line without room for all of itself goes completely, and a line with
 * no news behind it fades after six seconds. Your place, or how many are done, shows where no line is.
 *
 * It only listens: to the packets the race feed keeps, Apex's positions, a recorded ranked rival's shown score, this phone's
 * own published score and who has handed in (ticker/tracker.ts has what it never tells). It writes to no sim, input log,
 * grade or score. React draws only when a line lands, leaves or the resting text changes; everything between is CSS.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { RoomMiniCard } from "@/components/duel/RoomPlayer";
import { serverNow } from "@/lib/duel/clock";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { PuzzleData } from "@/lib/duel/types";
import { courseMark } from "@/lib/live/ticker/courseMark";
import { FADE_MS, LIFE_MS, lineWho, TickerQueue, type TickerLine } from "@/lib/live/ticker/queue";
import { setTickerOut, setTickerSink } from "@/lib/live/ticker/store";
import { TickerTracker, type Rest, type TickerSeat } from "@/lib/live/ticker/tracker";
import { readLiveScore } from "@/lib/rated/liveScore";

import "./event-ticker.css";

/** How often the ticker looks at what it has heard: a third of the gap between two lines. */
const STEP_MS = 200;
/** The smallest a line's text goes on a screen too narrow for it at 12 px. */
const MIN_FONT_PX = 10;

export interface EventTickerProps {
  /** Names the round: a new one starts afresh. */
  roundKey: string;
  round: number;
  /** The round's clock is running; once it is over nothing new comes in and what shows fades. */
  live: boolean;
  puzzle: PuzzleData;
  arcade: boolean;
  mySlot: number;
  seats: readonly TickerSeat[];
  /** The seats whose answer for this round is stored. */
  finished: readonly number[];
  /** Whether this phone's own stored result ended early (rules.ts endedOut). */
  out: boolean;
  ranked: boolean;
  dark: boolean;
  quietFromMs: number | null;
  looks: PlayerLooks;
}

export interface Row extends TickerLine {
  gone: boolean;
}

/** What the ticker has to say, as it happens: its lines, newest last, and the text while nothing is on. */
export function useTickerRows(props: Omit<EventTickerProps, "looks">) {
  const { roundKey, round, puzzle, arcade, mySlot, finished, out, ranked, dark, quietFromMs } = props;
  const [rows, setRows] = useState<Row[]>([]);
  const [rest, setRest] = useState<Rest | null>(null);
  const latest = useRef(props);
  latest.current = props;

  // How this phone's own run ended goes out in its packet (raceFeed.ts).
  useEffect(() => {
    setTickerOut(out);
    return () => setTickerOut(false);
  }, [out, roundKey]);

  const [mark, setMark] = useState<{ key: string; at: number | null }>({ key: "", at: null });
  useEffect(() => {
    let live = true;
    void courseMark(puzzle).then((at) => live && setMark({ key: roundKey, at })).catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey]);
  const markAt = mark.key === roundKey ? mark.at : null;
  const markRef = useRef<number | null>(null);
  markRef.current = markAt;

  const tracker = useRef<{ key: string; t: TickerTracker } | null>(null);
  useEffect(() => {
    const start = latest.current;
    const t = new TickerTracker({
      puzzle: start.puzzle, arcade: start.arcade, mySlot: start.mySlot, ranked: start.ranked, dark: start.dark, quietFromMs: start.quietFromMs,
      // Read as they are now: a player who leaves stops counting without starting the round's ticker again.
      get seats() {
        return latest.current.seats;
      },
      get mark() {
        return markRef.current;
      },
    });
    // Someone already done as the ticker comes up (a phone that rejoined) is not news.
    t.finished(start.finished, Date.now(), true);
    tracker.current = { key: roundKey, t };
    const queue = new TickerQueue();
    setRows([]);
    setTickerSink({
      packet: (p, now) => t.hear(Number(p.k), p, now, serverNow()),
      place: (seat, s) => t.hear(Number(seat), { t: serverNow(), gx: s }, Date.now(), serverNow()),
      rival: (a) => {
        const rivalSlot = latest.current.seats.find((s) => s.slot !== start.mySlot)?.slot;
        if (a.round !== start.round || a.hidden || rivalSlot === undefined) return;
        if (a.finished) t.finished([rivalSlot], Date.now());
        else if (a.score !== null) t.hear(rivalSlot, { t: serverNow(), sc: a.score }, Date.now(), serverNow());
      },
    });
    let hushed = false;
    const step = () => {
      const now = Date.now();
      const server = serverNow();
      if (latest.current.live) {
        t.score(readLiveScore());
        queue.add(t.step(now, server));
      } else queue.clear();
      if (!hushed && t.quiet(server)) {
        // The other player's part is private from here: what was waiting or showing goes at once.
        hushed = true;
        queue.clear();
        setRows([]);
      }
      const line = queue.take(now);
      setRows((had) => {
        const old = had.some((r) => !r.gone && now - r.at >= LIFE_MS);
        if (!line && !old) return had;
        const kept = old ? had.map((r) => (r.gone || now - r.at < LIFE_MS ? r : { ...r, gone: true })) : had;
        return line ? [...kept, { ...line, gone: false }] : kept;
      });
      const next = t.rest(now, server);
      setRest((had) => (had?.[0] === next?.[0] && had?.[1] === next?.[1] ? had : next));
    };
    step();
    const id = setInterval(step, STEP_MS);
    return () => {
      clearInterval(id);
      setTickerSink(null);
      tracker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, round, arcade, mySlot, ranked, dark, quietFromMs]);

  const finishedKey = finished.join(",");
  useEffect(() => {
    tracker.current?.t.finished(finished, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedKey]);
  return { rows, rest, setRows };
}

export function EventTicker(props: EventTickerProps) {
  const { seats, looks } = props;
  const { rows, rest, setRows } = useTickerRows(props);
  const nameOf = useCallback((slot: number) => seats.find((s) => s.slot === slot)?.name.trim() || "Player", [seats]);
  const colourOf = (slot: number) => `var(--jz-player-${looks.get(slot)?.colour ?? 0})`;
  return <TickerStrip rows={rows} rest={rest} setRows={setRows} nameOf={nameOf} colourOf={colourOf} looks={looks} />;
}

/** The strip as it is drawn: widths are read once a line lands, then the row's places are set before the paint. */
function TickerStrip({ rows, rest, setRows, nameOf, colourOf, looks }: {
  rows: readonly Row[];
  rest: Rest | null;
  setRows: (next: (had: Row[]) => Row[]) => void;
  nameOf: (slot: number) => string;
  colourOf: (slot: number) => string;
  looks: PlayerLooks;
}) {
  const strip = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = strip.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(() => setWidth(el.clientWidth));
    seen.observe(el);
    // The app's font arriving changes every width.
    void document.fonts?.ready.then(() => setWidth((w) => w + 0.001)).catch(() => undefined);
    return () => seen.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    const wide = el.clientWidth;
    const lines = [...el.querySelectorAll<HTMLElement>("[data-tick]")];
    let used = 0;
    const over: number[] = [];
    let first: HTMLElement | null = null;
    // Newest first: each older line stands where the newer ones leave it. One without room for all of itself goes.
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i]!;
      for (let px = 12; line.offsetWidth > wide && px > MIN_FONT_PX; ) line.style.fontSize = `${--px}px`;
      line.style.transform = used ? `translateX(${-used}px)` : "";
      used += line.offsetWidth;
      const row = rows[i]!;
      if (used > wide && !row.gone && i < lines.length - 1) over.push(row.id);
      else if (!row.gone) first = line;
    }
    const left = wide - used;
    for (const line of lines) line.toggleAttribute("data-first", line === first && left > 12);
    // The resting text shows only where the row leaves all of it room.
    for (const word of el.querySelectorAll<HTMLElement>("[data-tick-rest] > *")) word.toggleAttribute("data-off", word.offsetLeft + word.offsetWidth + 6 > left);
    if (over.length) setRows((had) => had.map((r) => (over.includes(r.id) ? { ...r, gone: true } : r)));
  }, [rows, rest, width, setRows]);

  // A line that has faded leaves the page.
  const fading = rows.some((r) => r.gone);
  useEffect(() => {
    if (!fading) return;
    const id = setTimeout(() => setRows((had) => had.filter((r) => !r.gone)), FADE_MS + 40);
    return () => clearTimeout(id);
  }, [fading, rows, setRows]);

  return (
    <div ref={strip} data-event-ticker className="tick">
      <div data-tick-rest className="tick-rest">
        {rest ? <b>{rest[0]}</b> : null}
        {rest?.[1] ? <span>{rest[1]}</span> : null}
      </div>
      <div role="log" aria-live="polite" aria-label="What the other players are doing">
        {rows.map((r) => {
          const who = lineWho(r, nameOf);
          const slot = r.slots[0]!;
          return (
            <div key={r.id} data-tick={r.slots.join(",")} data-you={r.you ? "" : undefined} data-gone={r.gone ? "" : undefined} className="tick-line" style={{ "--tick-c": colourOf(slot) } as CSSProperties}>
              <RoomMiniCard slot={slot} name={nameOf(slot)} look={looks.get(slot)} size={18} />
              <b data-long={who.length > 11 ? "" : undefined}>{who}</b>
              <span>{r.words}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
