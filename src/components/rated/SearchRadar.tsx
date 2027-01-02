/**
 * Finding a ranked 1v1 (Joe's pick B, 25 Dec 2026; docs/design/daily-card-search/README.md): the whole page is the radar,
 * on the match found page itself with your card already in its place. The clock, the range and the notes are the server's
 * own search (SearchProgress); nothing is drawn as a player until the server has matched one, and then that one player
 * lights up at their true distance and their card comes out of it.
 *
 * - Cancel: the queue is left at once; the words fade and the radar shuts down before the page goes back.
 * - A search that fails: SearchFailed, the radar unlit, with Try again.
 * - Reduce Motion: no arm, pulse or flight. The range still opens and the match is shown already in place.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { foundCues, useStageCues } from "@/components/moments/stage/cues";
import { stageClock } from "@/components/moments/stage/MomentStage";
import { Button } from "@/design/components";
import { holdDarkStatusBar } from "@/lib/appearance";
import { canvasRatio, useBatterySaver } from "@/lib/battery";
import { FOUND_MS } from "@/lib/duel/momentTimings";
import { useReducedMotion } from "@/lib/motion";
import type { RatedMatch, RatedPlayer, SearchProgress } from "@/lib/rated/backend";
import { BAND_START, RECORDED_AFTER_MS } from "@/lib/rated/matchmaking";
import { ratedSeat } from "@/lib/rated/momentSeat";
import { armTurn, blipAt, makeRadar, mix, out, type Places, type RadarFrame, RING, ringsAway, seg, STOP_MS, TURN_MS } from "@/lib/rated/radar";
import { clockText } from "@/lib/rated/rules";
import { ensureCueLoop, onSoundsLoaded, stopCueLoop } from "@/lib/sound";
import { ratingText } from "@/lib/rated/tierDisplay";

import { VsFace } from "./VsFace";

/** The match the server made, shown from `startedAt` (the server's clock) for `ms`, then dark for the room. */
export interface SearchLanding {
  match: RatedMatch;
  startedAt: number;
  ms: number;
}

/** The arm reaches the opponent this far into the found moment, as their light peaks. */
const MEET_MS = 220;
/** The most pixels the radar draws (a wide screen draws it at a lower ratio). */
const MAX_PIXELS = 3_200_000;

/**
 * Where a piece stands on the radar's own canvas. Never on the screen: the page slides in as the search opens, and the
 * radar was drawn a screen's width off to the right, away from your light, for the whole first search (2 Jan 2027).
 */
export const boxOf = (el: Element | null, on: Element) => {
  const r = el?.getBoundingClientRect();
  const o = on.getBoundingClientRect();
  return r ? { x: r.x - o.x, y: r.y - o.y, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 };
};

/**
 * The time searching: the server's figure, counted on between its answers, up to Cancel or the found moment. Both
 * players hear of the match a little before that moment, which starts for both at once.
 */
function useElapsed(progress: SearchProgress | null, cancelled: boolean, foundAt: number | null): number {
  const from = useRef<number | null>(null);
  const now = Date.now();
  from.current ??= now - (progress?.elapsedMs ?? 0);
  const [, tick] = useState(0);
  const stopped = cancelled || (foundAt !== null && stageClock.now() >= foundAt);
  useEffect(() => {
    // Never back: a late answer can't take a second off the clock.
    if (progress) from.current = Math.min(from.current ?? Infinity, Date.now() - progress.elapsedMs);
  }, [progress]);
  useEffect(() => {
    if (stopped) return;
    const id = window.setInterval(() => tick((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, [stopped]);
  const held = useRef(progress?.elapsedMs ?? 0);
  if (!stopped) held.current = Math.max(held.current, now - from.current);
  return held.current;
}

/** Draws the radar behind the page and moves the found moment's pieces (their card, the title, VS) with it. */
function useRadar(
  root: RefObject<HTMLDivElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  { from, open, landing, stoppedAt, off, still, distance, colour }: { from: number; open: number; landing: SearchLanding | null; stoppedAt: number | null; off: boolean; still: boolean; distance: number; colour: string },
): void {
  const saver = useBatterySaver();
  const live = useRef({ open, landing, stoppedAt, distance, colour });
  live.current = { open, landing, stoppedAt, distance, colour };
  const redraw = useRef<() => void>(() => undefined);
  // A search already under way (the page opened again) carries on from where it is.
  const started = useRef(performance.now() - from);
  const arm = useRef((from / TURN_MS) * Math.PI * 2 - Math.PI / 2);
  useLayoutEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const context = cv.getContext("2d");
    let places: Places | null = null;
    let draw: ((p: Places, f: RadarFrame) => void) | null = null;
    const read = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      places = { W, H, rail: boxOf(el.querySelector(".rt-vs-rail"), cv), title: boxOf(el.querySelector(".rt-vs-title"), cv), them: boxOf(el.querySelector(".rt-vs-them .rt-vs-card"), cv) };
      if (!context) return;
      const ratio = Math.min(saver ? 1 : canvasRatio(), Math.sqrt(MAX_PIXELS / Math.max(1, W * H)));
      cv.width = Math.round(W * ratio);
      cv.height = Math.round(H * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw = makeRadar(context, ratio);
    };
    const set = (name: string, value: number | string) => el.style.setProperty(name, String(value));
    let last = performance.now();
    let frame = 0;
    // The range opening: from the rings already open to the ones the server has just reached.
    let shownOpen = 0;
    let openFrom = 0;
    let openTo = 0;
    let openAt = started.current + 200;
    let opening = 600;
    let turning: { from: number; by: number; at: number; until: number } | null = null;
    const step = (now: number) => {
      const s = live.current;
      const t = now - started.current;
      if (s.open !== openTo) {
        openFrom = shownOpen;
        openTo = s.open;
        openAt = Math.max(now, started.current + 200);
        opening = openFrom === 0 ? 600 : 460;
      }
      shownOpen = still || off ? openTo : mix(openFrom, openTo, out(seg(now, openAt, openAt + opening)));
      const into = s.landing ? stageClock.now() - s.landing.startedAt : null;
      const found = into !== null && into >= 0 ? into * (FOUND_MS / s.landing!.ms) : null;
      // The arm turns steadily; once the opponent is known it reaches them just as they light up.
      if (into !== null && !turning) {
        const ms = Math.max(0, MEET_MS - into);
        turning = { from: arm.current, by: armTurn(arm.current, ms), at: now, until: now + ms };
      }
      if (turning && now < turning.until) arm.current = turning.from + turning.by * seg(now, turning.at, turning.until);
      else if (turning) arm.current = turning.from + turning.by + ((now - turning.until) / TURN_MS) * Math.PI * 2;
      else arm.current += (Math.min(100, now - last) / TURN_MS) * Math.PI * 2;
      last = now;
      if (places && draw) {
        draw(places, {
          t,
          arm: arm.current,
          open: Math.max(0.02, shownOpen),
          // Reduce Motion: the glass is gone at once and the match stands.
          found: found !== null && still ? FOUND_MS : found,
          stop: s.stoppedAt === null ? null : now - s.stoppedAt,
          opp: s.landing ? { colour: s.colour, rings: s.distance } : null,
          mode: off ? "off" : still ? "still" : "live",
        });
      }
      if (found !== null && places) {
        const f = still ? Infinity : found;
        const land = out(seg(f, 480, 860));
        const at = blipAt(places, s.distance);
        set("--away", 1 - seg(f, 0, 260));
        set("--land", land);
        set("--tx", `${(at.x - (places.them.x + places.them.w / 2)) * (1 - land)}px`);
        set("--ty", `${(at.y - (places.them.y + places.them.h / 2)) * (1 - land)}px`);
        set("--size", mix(0.12, 1, land));
        set("--flash", still ? 0 : 1 - seg(f, 520, 800));
        set("--words", seg(f, 660, 900));
        set("--rail", out(seg(f, 800, 1100)));
        set("--tail", seg(f, 1020, 1280));
        // Dark for the room, which opens in the dark (openInDark).
        set("--dark", seg(found, 1380, 1480));
      } else if (s.stoppedAt !== null) set("--away", 1 - seg(now - s.stoppedAt, 0, 260));
      return found !== null || s.landing !== null || s.stoppedAt !== null;
    };
    let skip = false;
    const loop = (now: number) => {
      frame = 0;
      skip = saver && !skip;
      const busy = skip ? true : step(now);
      if (!still && !off) frame = requestAnimationFrame(loop);
      else if (busy) frame = requestAnimationFrame(loop);
    };
    redraw.current = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const again = () => {
      read();
      redraw.current();
    };
    again();
    void document.fonts?.ready.then(again);
    window.addEventListener("resize", again);
    const box = typeof ResizeObserver === "function" ? new ResizeObserver(again) : null;
    if (el.firstElementChild) box?.observe(el.firstElementChild);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", again);
      box?.disconnect();
      redraw.current = () => undefined;
    };
  }, [root, canvas, off, still, saver]);
  // A still radar draws only when something it shows has changed.
  useEffect(() => redraw.current(), [open, landing, stoppedAt]);
}

/** Under your card: the range, what happens next, and the way out. */
function SearchFoot({ range, children, action }: { range?: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="rt-radar-foot">
      {range ? (
        <strong data-search-range data-one-line>
          {range}
        </strong>
      ) : null}
      {children}
      {action}
    </div>
  );
}

const NO_CUES: ReturnType<typeof foundCues> = [];

export function Searching({
  me,
  pickText,
  progress,
  landing = null,
  onCancel,
}: {
  me: RatedPlayer;
  /** "Mixed, Best of 3". */
  pickText: string;
  progress: SearchProgress | null;
  /** The match, once the server has made one. */
  landing?: SearchLanding | null;
  /** Leaves the queue. False when there is nothing left to cancel (the match is made). */
  onCancel: () => boolean | void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const still = useReducedMotion();
  const range = progress?.range ?? BAND_START;
  const elapsed = useElapsed(progress, stoppedAt !== null, landing?.startedAt ?? null);
  const them = landing?.match.them ?? null;
  const distance = ringsAway(me.rank?.rating ?? null, them?.rank?.rating ?? null, range / RING);
  const colour = useMemo(() => (them ? ratedSeat(2, them).c : ""), [them]);
  useRadar(root, canvas, { from: elapsed, open: range / RING, landing, stoppedAt, off: false, still, distance, colour });
  const cues = useMemo(() => (landing ? foundCues(landing.ms < FOUND_MS) : NO_CUES), [landing]);
  useStageCues(cues, landing?.startedAt ?? 0);
  // One ring of the radar, quietly on repeat while the search is on: gone as a match is made or on Cancel.
  const searching = landing === null && stoppedAt === null;
  useEffect(() => {
    if (!searching) return undefined;
    const play = () => ensureCueLoop("rated.search");
    play();
    const off = onSoundsLoaded(play);
    return () => {
      off();
      stopCueLoop("rated.search", 240);
    };
  }, [searching]);
  useEffect(() => holdDarkStatusBar(), []);
  const until = clockText(progress?.recordedAfterMs ?? RECORDED_AFTER_MS);
  return (
    <div ref={root} className="rt-radar game-screen" data-rated-screen="searching" data-search-state={landing ? "found" : stoppedAt !== null ? "stopping" : "searching"}>
      <RadarLight me={me} them={them} />
      <canvas ref={canvas} className="rt-radar-canvas" aria-hidden="true" data-search-radar />
      <div className="rt-radar-shade" aria-hidden="true" />
      <VsFace
        me={me}
        match={landing?.match ?? null}
        waiting={{
          title: (
            <div className="rt-radar-title" aria-hidden={landing ? true : undefined}>
              <h1>Searching</h1>
              <p>{pickText}</p>
            </div>
          ),
          hub: (
            <span className="rt-radar-hub">
              <i />
              <span data-search-clock>{clockText(elapsed)}</span>
            </span>
          ),
          foot: (
            <SearchFoot
              range={me.rank ? `Rated ${ratingText(me.rank.rating - range)} to ${ratingText(me.rank.rating + range)}` : `Within ${range} of your rating`}
              action={
                <Button
                  variant="secondary"
                  size={52}
                  block
                  disabled={landing !== null || stoppedAt !== null}
                  data-search-cancel
                  onClick={() => {
                    if (onCancel() !== false) setStoppedAt(performance.now());
                  }}
                >
                  Cancel
                </Button>
              }
            >
              {progress?.reconnecting ? (
                <p data-search-reconnecting>The connection dropped. Trying to get back to the search.</p>
              ) : progress?.fellThrough ? (
                // A match on offer that fell through (docs/rated/accept.md): who it was, and that nothing was lost.
                <p data-search-fell-through>
                  {progress.fellThrough.name ? `${progress.fellThrough.name} didn’t accept. You’re still searching, and you’ve kept your place.` : "That match couldn’t be set up. You’re still searching, and you’ve kept your place."}
                </p>
              ) : progress?.noRecorded ? (
                <p data-no-recorded>Longer than usual. Nobody’s free yet and there’s no recorded run in range. Still looking.</p>
              ) : (
                <p>If nobody’s free by {until}, you play a recorded run by a real player. It’s always labelled.</p>
              )}
            </SearchFoot>
          ),
        }}
      />
      <span className="sr-only" role="status">
        {landing ? `Match found. ${landing.match.them.username}` : `Searching. ${pickText}`}
      </span>
      <div className="rt-radar-dark" aria-hidden="true" />
    </div>
  );
}

/**
 * A search that ended with no match: the same page with the radar unlit, why, and the ways on. `nobody` is a search that
 * worked and found no one (a quiet hour): it says that nothing was counted, and offers something to play now.
 */
export function SearchFailed({
  me,
  message,
  onRetry,
  onHome,
  nobody,
}: {
  me: RatedPlayer;
  message: string;
  onRetry: () => void;
  onHome: () => void;
  nobody?: { onDaily: () => void; onPractice: () => void } | undefined;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  useRadar(root, canvas, { from: 0, open: 0, landing: null, stoppedAt: null, off: true, still, distance: 0, colour: "" });
  useEffect(() => holdDarkStatusBar(), []);
  return (
    <div ref={root} className="rt-radar game-screen" data-rated-screen="error" data-search-state="failed" data-search-nobody={nobody ? "" : undefined}>
      <RadarLight me={me} them={null} />
      <canvas ref={canvas} className="rt-radar-canvas" aria-hidden="true" data-search-radar />
      <div className="rt-radar-shade" aria-hidden="true" />
      <VsFace
        me={me}
        match={null}
        waiting={{
          title: (
            <div className="rt-radar-title">
              <h1>{nobody ? "Nobody’s free now" : "No match this time"}</h1>
            </div>
          ),
          hub: (
            <span className="rt-radar-hub">
              <i />
            </span>
          ),
          foot: (
            <SearchFoot
              action={
                <>
                  <Button variant="gold" size={52} block onClick={onRetry} data-search-retry>
                    {nobody ? "Search again" : "Try again"}
                  </Button>
                  {nobody ? (
                    <div className="rt-radar-instead">
                      <Button variant="secondary" size={52} block onClick={nobody.onDaily} data-search-daily>
                        Play the Daily
                      </Button>
                      <Button variant="secondary" size={52} block onClick={nobody.onPractice} data-search-practice>
                        Practise
                      </Button>
                    </div>
                  ) : (
                    <Button variant="secondary" size={52} block onClick={onHome} data-search-home>
                      Back home
                    </Button>
                  )}
                </>
              }
            >
              <p role={nobody ? "status" : "alert"}>{nobody ? `${message} No match was played and your rating hasn’t changed.` : message}</p>
            </SearchFoot>
          ),
        }}
      />
    </div>
  );
}

/** Each half of the page in its player's colour, behind the glass: seen as the glass clears. */
function RadarLight({ me, them }: { me: RatedPlayer; them: RatedPlayer | null }) {
  const tint = (p: RatedPlayer | null) => {
    const colour = p?.look.avatar?.colour;
    return typeof colour === "number" && colour >= 0 && colour < 32 ? `var(--jz-player-${colour})` : "var(--jz-surface-3)";
  };
  return (
    <>
      <div className="rt-radar-light" data-side="me" style={{ ["--side" as string]: tint(me) }} aria-hidden="true" />
      <div className="rt-radar-light" data-side="them" style={{ ["--side" as string]: tint(them) }} aria-hidden="true" />
    </>
  );
}

export { STOP_MS as SEARCH_STOP_MS };
