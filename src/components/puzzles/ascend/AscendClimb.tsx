/**
 * Ascend's signed play screen (ascendRev 2, December 2026): the coins on the night field, the reshuffle dial, and the two
 * finishes. Display only: a tap goes back as the coin's place in the counting order, as before.
 */
import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";

import type { AscendRows, AscendRowState } from "@/lib/duel/ascendRows";

import { ascendField, ascendLine, ascendPlaces } from "./ascendField";
import { ascendLineUp, drawAscendLossBack, drawAscendWinBack, drawAscendWinFront, type FinishScene } from "./ascendFinish.renderer";

export interface ClimbSpot {
  x: number;
  y: number;
  n: number;
}

/** One coin's face, `size` px across. */
export const AscendCoin = memo(function AscendCoin({ n, state, size }: { n: number; state: "todo" | "done" | "wrong"; size: number }) {
  return (
    <span data-disc={state} className="ascend-coin" style={{ width: size, height: size, fontSize: Math.round(size * 4.4) / 10 }}>
      {n}
    </span>
  );
});

/** The seconds until the coins move, and the way to count: an arrow up, or down on Expert. */
function Dial({ at, seconds, left, down, slides }: { at: { x: number; y: number; r: number; arrow: number }; seconds: number; left: number; down: boolean; slides: boolean }) {
  const ring = 2 * Math.PI * 30, tall = at.r * 0.88;
  return (
    <div data-ascend-dial="" className="ascend-dial" role="img" aria-label={`${down ? "Highest to lowest" : "Lowest to highest"}. ${seconds} seconds until the ${slides ? "lit rows slide" : "numbers move"}`} style={{ inset: 0 }}>
      <svg style={{ position: "absolute", left: at.arrow - tall / 2, top: at.y + at.r * 0.11 - tall / 2 }} width={tall} height={tall} viewBox="0 0 33 33" aria-hidden="true">
        <path d="M16.5 32V4M10 9.5l6.5-8 6.5 8" transform={down ? "rotate(180 16.5 16.5)" : undefined} fill="none" stroke="#59f1ff" strokeWidth="3.8" strokeLinejoin="round" />
      </svg>
      <svg style={{ position: "absolute", left: at.x - at.r, top: at.y - at.r }} width={2 * at.r} height={2 * at.r} viewBox="0 0 75 75" aria-hidden="true">
        <defs><linearGradient id="ascend-dial-rim" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#f2f7ff" /><stop offset="0.5" stopColor="#9fb2cf" /><stop offset="1" stopColor="#4f618c" /></linearGradient></defs>
        <circle cx="37.5" cy="37.5" r="36.6" fill="#080c1f" stroke="url(#ascend-dial-rim)" strokeWidth="1.8" />
        <circle cx="37.5" cy="37.5" r="30" fill="none" stroke="#3a4158" strokeWidth="4.9" />
        {left > 0 ? <circle cx="37.5" cy="37.5" r="30" fill="none" stroke="#59f1ff" strokeWidth="4.9" strokeLinecap="round" strokeDasharray={`${left * ring} ${ring}`} transform="rotate(-90 37.5 37.5)" /> : null}
        <text x="37.5" y="44" textAnchor="middle" fontSize="19.5" fill="#fff">{seconds}s</text>
      </svg>
    </div>
  );
}

/** The rows that slide next, lit, with arrows between the places the way they will go. Brighter in the last two seconds. */
const LitRows = memo(function LitRows({ rows, state, found, places, size, soon }: { rows: AscendRows; state: AscendRowState; found: number; places: readonly { x: number; y: number }[]; size: number; soon: boolean }) {
  const shift = rows.shifts[state.landed];
  if (!shift) return null;
  return shift.rows.map((row) => {
    const from = rows.sizes.slice(0, row).reduce((a, b) => a + b, 0), at = places.slice(from, from + rows.sizes[row]!);
    // A row with one number left (or none) has nowhere to slide it, so it isn't lit.
    if (state.cells.filter((cell, i) => i >= found && cell >= from && cell < from + rows.sizes[row]!).length < 2) return null;
    const top = Math.min(...at.map((p) => p.y)) - size / 2 - 3, bottom = Math.max(...at.map((p) => p.y)) + size / 2 + 5;
    return (
      <div key={`${state.landed}-${row}`} data-ascend-lit={shift.dir > 0 ? "right" : "left"} data-soon={soon ? "" : undefined} aria-hidden="true" className="ascend-lit" style={{ top, height: bottom - top }}>
        {at.slice(1).map((p, i) => (
          <svg key={i} width="12" height="18" viewBox="0 0 12 18" style={{ left: (p.x + at[i]!.x) / 2 - 6, top: (p.y + at[i]!.y) / 2 - top - 9 }}>
            <path d={shift.dir > 0 ? "M3 3l6 6-6 6" : "M9 3L3 9l6 6"} fill="none" stroke="#59f1ff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ))}
      </div>
    );
  });
});

export function AscendClimb({ spots, next, flash, locked, elapsed, limitMs, moveMs, slides = null, down, onTap, arenaRef }: {
  spots: readonly ClimbSpot[];
  next: number;
  flash: number | null;
  locked: boolean;
  elapsed: number;
  limitMs: number;
  moveMs: number;
  /** ascendRev 3: the rows, and where every number stands now. */
  slides?: { rows: AscendRows; state: AscendRowState } | null;
  down: boolean;
  onTap: (index: number, disc: Element | null) => void;
  arenaRef: RefObject<HTMLDivElement | null>;
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useBeforePaint(() => {
    const el = arenaRef.current;
    if (!el) return;
    const measure = () => setBox((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [arenaRef]);
  const moves = moveMs > 0;
  // In rows the places are the board's and the numbers move between them; everywhere else a number is its place.
  const start = slides?.rows.cells;
  const field = useMemo(() => (box.w > 0 && box.h > 0 ? ascendField(start ? ascendPlaces(spots, start) : spots, box.w, box.h, moves) : null), [spots, start, box.w, box.h, moves]);
  const cells = slides?.state.cells, cellKey = cells?.join() ?? "";
  const at = useMemo(() => (field ? spots.map((_, i) => field.places[cells ? cells[i]! : i]!) : []), [field, spots, cellKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = useRoundEnd("numhunt");
  // The dial counts to the next move, and on the last board to the round's own end.
  const t = Math.min(Math.max(0, elapsed), limitMs), cycle = moves ? Math.floor(Math.min(t, limitMs - 1) / moveMs) : 0;
  const left = moves ? Math.max(0, Math.min((cycle + 1) * moveMs, limitMs) - t) : 0;
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (cycle === 0 || start) return;
    setLanded(true);
    const id = setTimeout(() => setLanded(false), 260);
    return () => clearTimeout(id);
  }, [cycle, start]);

  const back = useRef<HTMLCanvasElement | null>(null), front = useRef<HTMLCanvasElement | null>(null);
  const [lined, setLined] = useState(false);
  const result = end?.outcome.result ?? null;
  const found = result === "win" ? spots.length : next;
  useEffect(() => {
    if (!result) return void setLined(false);
    const arena = arenaRef.current, under = back.current, over = front.current;
    if (!field || !arena || !under || !over) return;
    const { w, h } = box, ratio = arcadeCanvasRatio();
    const layers = [under, over].map((canvas) => {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      const c = canvas.getContext("2d");
      c?.setTransform(ratio, 0, 0, ratio, 0, 0);
      return c;
    });
    const buttons = [...arena.querySelectorAll<HTMLElement>("[data-ascend-spot]")];
    const line = ascendLine(spots.length, found, field.size, w, h);
    const draw = (p: number) => {
      const [a, b] = layers;
      if (!a || !b) return;
      a.clearRect(0, 0, w, h);
      b.clearRect(0, 0, w, h);
      const coins = at.map((at, i) => {
        const go = result === "loss" ? ascendLineUp(p, i, spots.length) : 0, to = line[i]!;
        return { x: at.x + (to.x - at.x) * go, y: at.y + (to.y - at.y) * go, found: i < found };
      });
      const scene: FinishScene = { coins, size: field.size, w, h, last: spots.length - 1, strip: field.dial ? Math.round(field.dial.y * 1.98) : 0 };
      if (result === "win") {
        drawAscendWinBack(a, scene, p);
        drawAscendWinFront(b, scene, p);
        return;
      }
      drawAscendLossBack(a, scene, p);
      for (const button of buttons) {
        const i = Number(button.dataset["ascendSpot"]), half = button.offsetWidth / 2, coin = coins[i]!;
        button.style.transform = `translate(${coin.x - half}px, ${coin.y - half}px)`;
      }
      setLined(p > 0.5);
    };
    let frame = 0;
    const loop = () => {
      const moment = roundEndNow("numhunt");
      const p = moment?.phase === "finish" && !moment.still ? roundEndProgress(moment, performance.now()) : 1;
      draw(p);
      if (p < 1) frame = arenaFrame(loop);
    };
    loop();
    return () => cancelArenaFrame(loop, frame);
  }, [result, end?.phase, field, box, found, spots, at, arenaRef]);

  // A keyboard or screen reader must not walk the solution in the page's order: the coins stand in it from the top down.
  const order = useMemo(() => spots.map((_, index) => index).sort((a, b) => spots[a]!.y - spots[b]!.y || spots[a]!.x - spots[b]!.x), [spots]);
  const hit = field ? Math.max(44, field.size) : 44;
  return (
    <div data-polish="numhunt" data-stage-column="3" data-independent="" data-ascend-climb="" className="flex min-h-0 flex-1 flex-col">
      <p className="sr-only" data-ascend-count="">{`Found ${next}/${spots.length}`}</p>
      <div ref={arenaRef} data-game-arena="tall" data-end={result ?? undefined} data-lined={lined ? "" : undefined} data-landed={landed && !end ? "" : undefined} className="ascend-field">
        <canvas ref={back} aria-hidden="true" hidden={!result} />
        {field?.dial ? <Dial at={field.dial} seconds={Math.ceil(left / 1000)} left={Math.ceil((left / moveMs) * 120) / 120} down={down} slides={!!slides} /> : null}
        {field && slides && !result ? <LitRows rows={slides.rows} state={slides.state} found={next} places={field.places} size={field.size} soon={left <= 1_600} /> : null}
        {field ? order.map((index) => (
          <button
            key={index}
            type="button"
            data-ascend-spot={index}
            aria-label={`Circle ${spots[index]!.n}`}
            disabled={locked}
            onClick={(e) => onTap(index, e.currentTarget.querySelector(".ascend-coin"))}
            className="ascend-spot"
            data-slides={slides && !result ? (slides.state.round[index] ? "round" : "along") : undefined}
            style={{ width: hit, height: hit, transform: `translate(${at[index]!.x - hit / 2}px, ${at[index]!.y - hit / 2}px)` }}
          >
            <AscendCoin n={spots[index]!.n} state={flash === index ? "wrong" : index < found ? "done" : "todo"} size={field.size} />
          </button>
        )) : null}
        <canvas ref={front} aria-hidden="true" hidden={!result} />
      </div>
    </div>
  );
}
