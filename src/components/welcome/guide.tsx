/**
 * "Your go" over the real board (signed, 25 Dec 2026): the goal and "No clock yet" in the header's place, the board dimmed
 * but for the one move, and then "That's it" with Go. It only watches: it finds the move on the board the game has drawn,
 * and lets the player's own touch through to it.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { FitText } from "@/components/app/FitText";
import { Button } from "@/design/components";
import type { WelcomeKind } from "@/lib/firstOpen";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Where the move is on the screen now: the piece to touch and, for a drag, the place it goes. */
export type Find = () => { from: Box; to?: Box } | null;

interface Places {
  bar: Box;
  board: Box;
  from: Box | null;
  to: Box | null;
}

const LOOK_MS = 200;
const boxOf = (el: Element | null | undefined): Box | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
};
const BAR = 52;

/** Read on the first frames, then a few times a second and on every resize: the board settles, and a phone turns. */
function usePlaces(find: Find): Places | null {
  const [places, setPlaces] = useState<Places | null>(null);
  const latest = useRef(find);
  latest.current = find;
  useEffect(() => {
    let last = "";
    const read = () => {
      const region = document.querySelector("[data-game-region]");
      const board = boxOf(region);
      // An installed app's play screen is hidden until the phone's geometry settles (PhoneShell): the guide waits for it.
      if (!board || region?.closest("[data-geometry-hold]")) return;
      // A computer's header is in its side panel: the goal then stands on the board's own top edge.
      const bar = boxOf(document.querySelector("[data-game-frame-header]")) ?? { ...board, h: BAR };
      const move = latest.current();
      const next: Places = { bar, board, from: move?.from ?? null, to: move?.to ?? null };
      const key = JSON.stringify(next, (_, v: unknown) => (typeof v === "number" ? Math.round(v * 2) / 2 : v));
      if (key === last) return;
      last = key;
      setPlaces(next);
    };
    read();
    let frames = 30;
    let frame = requestAnimationFrame(function early() {
      read();
      if (--frames > 0) frame = requestAnimationFrame(early);
    });
    const timer = window.setInterval(read, LOOK_MS);
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      window.removeEventListener("resize", read);
    };
  }, []);
  return places;
}

const roundRect = (b: Box, r: number) =>
  `M${b.x + r} ${b.y}h${b.w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${b.h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(b.w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(b.h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

function Hand({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <svg className="wl-hand" style={{ left: x, top: y }} width={size} height={size * 1.2} viewBox="0 0 24 29" aria-hidden="true">
      <path d="M8 13V4.2a2.2 2.2 0 0 1 4.4 0V11l6.2 1.3c1.7.4 2.7 1.8 2.5 3.5l-.7 6.2c-.3 2.6-2.2 4.5-4.8 4.5h-3.4c-1.6 0-3-.7-3.9-2L3.6 18c-.7-1-.5-2.300.4-3 .9-.7 2.100-.6 2.900.2z" />
    </svg>
  );
}

/** Tap this coin: a ring round it, a hand on it and its own words. */
function TapMark({ coin, words, right }: { coin: Box; words: string; right: number }) {
  const d = coin.w;
  const x = coin.x + d / 2;
  const y = coin.y + coin.h / 2;
  const left = x + d / 2 + 22 > right - 90;
  return (
    <>
      <i className="wl-ring" style={{ left: x - d / 2 - 9, top: y - d / 2 - 9, width: d + 18, height: d + 18 }} />
      <Hand x={x + d * 0.16} y={y + d * 0.2} size={d * 0.6} />
      <b className="wl-tip" style={left ? { right: window.innerWidth - (x - d / 2 - 20), top: y - 21 } : { left: x + d / 2 + 20, top: y - 21 }}>
        {words}
      </b>
    </>
  );
}

/** Drag this piece over there: dots and an arrowhead to its new column, a hand on it, and words over the gap. */
function DragMark({ from, to, words }: { from: Box; to: Box; words: string }) {
  const y = from.y + from.h / 2;
  const a = from.x + from.w + 10;
  const b = to.x + to.w / 2;
  // The last column's arrowhead stays clear of the piece.
  const head = Math.max(a + 6, b - 18);
  const small = to.w < 34;
  return (
    <>
      <svg width="100%" height="100%" aria-hidden="true">
        {b - a > 24 ? <path className="wl-slide" data-dots="" d={`M${a} ${y}H${b - 12}`} /> : null}
        <path className="wl-slide" d={`M${head} ${y - 13}l14 13-14 13`} />
      </svg>
      <Hand x={from.x + from.w / 2 - 6} y={from.y + from.h - 20} size={56} />
      <b className="wl-tip" style={{ left: b - (small ? 70 : 86), top: to.y - (small ? 64 : 70) }}>
        {words}
      </b>
    </>
  );
}

export function Guide({ kind, find, goal, tip, spoken, done, ready, onFound, onGo }: {
  kind: WelcomeKind;
  find: Find;
  goal: string;
  tip: string;
  /** The move in full, for a screen reader. */
  spoken: string;
  /** The move has been made. */
  done: boolean;
  /** "That's it": what the round asks and how long it gives; null until it is time. */
  ready: { title: string; time: string } | null;
  /** The move is on the board, and the guide over it. */
  onFound: () => void;
  onGo: () => void;
}) {
  const places = usePlaces(find);
  const panel = useRef<HTMLDivElement | null>(null);
  const open = ready !== null;
  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);
  const found = Boolean(places?.from);
  const latest = useRef(onFound);
  latest.current = onFound;
  useLayoutEffect(() => {
    if (found) latest.current();
  }, [found]);
  if (!places) return null;
  const { bar, board, from, to } = places;
  const right = board.x + board.w;
  const foot = window.innerHeight;
  let holes = "";
  if (from && kind === "puzzle") holes = circle(from.x + from.w / 2, from.y + from.h / 2, from.w / 2 + 9);
  if (from && to) holes = roundRect({ x: from.x - 9, y: from.y - 9, w: from.w + 18, h: from.h + 18 }, 12) + roundRect({ x: to.x + 1, y: to.y, w: to.w - 2, h: Math.max(20, foot - to.y) }, 8);
  const inset = Math.min(24, board.w * 0.06);
  return createPortal(
    <div className="wl-guide" data-skin="play" data-welcome="try" data-kind={kind} data-step={ready ? "ready" : done ? "done" : "try"}>
      {done ? null : (
        <>
          <svg width="100%" height="100%" aria-hidden="true">
            <path className="wl-guide-scrim" data-blocks={kind === "puzzle" ? "" : undefined} fillRule="evenodd" d={`M${board.x} ${bar.y + bar.h}H${right}V${foot}H${board.x}Z${holes}`} />
          </svg>
          {from && kind === "puzzle" ? <TapMark coin={from} words={tip} right={right} /> : null}
          {from && to ? <DragMark from={from} to={to} words={tip} /> : null}
        </>
      )}
      {ready ? <div aria-hidden="true" className="wl-guide-done" data-kind={kind} style={{ left: board.x, top: bar.y + bar.h, width: board.w, bottom: 0 }} /> : null}
      <div className="wl-guide-bar" style={{ left: bar.x, top: bar.y, width: bar.w, height: bar.h }}>
        <FitText as="h1" min={14} className="wl-guide-goal">
          {done ? "That’s it" : goal}
        </FitText>
        <span className="wl-guide-clock">No clock yet</span>
      </div>
      <p role="status" className="sr-only">
        {done ? "That’s it" : spoken}
      </p>
      {ready ? (
        <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="welcome-ready" tabIndex={-1} className="wl-ready" style={{ left: board.x + inset, width: board.w - 2 * inset }}>
          <FitText as="h2" id="welcome-ready">
            {ready.title}
          </FitText>
          <p>{ready.time}</p>
          <Button variant="gold" size={60} block onClick={onGo} data-welcome-go="">
            Go
          </Button>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
