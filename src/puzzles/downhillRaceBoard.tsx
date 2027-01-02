/**
 * What the race says over Downhill's play (downhillRev 5, 31 Dec 2026; the signed drawing's split panel): his time at the end of each part,
 * how he stands to the quickest of the other five and his place; and the two seconds a missed gate costs, the moment it is missed. The same
 * over the 3D view and the flat one. Display only: the stage hands it the state each frame, and only a change touches the page.
 */
import "./downhillRaceBoard.css";

import { forwardRef, memo, useEffect, useImperativeHandle, useRef } from "react";

import { DR_MISS_TICKS } from "@/lib/arcade/downhillRace";
import type { DownhillState } from "@/lib/arcade/downhill";
import { courseGhostsMost } from "@/lib/arcade/courseGhosts.renderer";
import { downhillStanding } from "@/lib/arcade/downhillRivals";
import { playCornerOf } from "@/lib/deskFrame/playCorner";

/** How long a split stays up, and a missed gate's plate (ticks). */
const SPLIT_TICKS = 135, MISS_TICKS = 75;

export interface DownhillRaceBoardHandle {
  show(state: DownhillState): void;
}

const two = (n: number) => String(n % 100).padStart(2, "0");
/** Ticks as "26.34", or "1:06.34" from a minute. */
export function raceClock(ticks: number): string {
  const c = Math.trunc((Math.abs(ticks) * 100) / 60), s = Math.trunc(c / 100);
  return s < 60 ? `${s}.${two(c)}` : `${Math.trunc(s / 60)}:${String(s % 60).padStart(2, "0")}.${two(c)}`;
}

export const DownhillRaceBoard = memo(
  forwardRef<DownhillRaceBoardHandle, object>(function DownhillRaceBoard(_, ref) {
    const box = useRef<HTMLDivElement>(null), split = useRef<HTMLDivElement>(null), miss = useRef<HTMLDivElement>(null);
    const shown = useRef({ split: -1, miss: -1 });
    useEffect(() => {
      const node = box.current, host = node?.parentElement, corner = node && host ? playCornerOf(node, host) : null;
      if (!node || !host || !corner || typeof ResizeObserver === "undefined") return;
      const measure = () => void (node.style.top = `${Math.round(-corner.measure().top)}px`);
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(host);
      ro.observe(corner.area);
      return () => ro.disconnect();
    }, []);
    useImperativeHandle(
      ref,
      () => ({
        show(state) {
          if (!split.current || !miss.current) return;
          // The last part's end he has passed, for as long as it is up; the finish's stays.
          let part = -1;
          if (state.ended === 1) part = state.plan.parSplits?.length ?? -1;
          else {
            const last = [...state.pops].reverse().find((p) => p.k === 12);
            if (last && state.tick - last.t < SPLIT_TICKS && !state.ended) part = (state.splits?.length ?? 0) - 1;
          }
          if (part !== shown.current.split) {
            shown.current.split = part;
            // (Raced live, the five aren't there: the race tells the splits itself, against the people in it.)
            const at = part < 0 || courseGhostsMost() ? null : downhillStanding(state, part), el = split.current;
            el.hidden = !at;
            if (at) {
              const [time, gap, place] = el.children as unknown as HTMLElement[];
              time!.textContent = raceClock(at.time);
              gap!.textContent = `${at.gap <= 0 ? "−" : "+"}${raceClock(at.gap)}`;
              gap!.dataset["ahead"] = String(at.gap <= 0);
              place!.textContent = `${at.place} of ${at.of}`;
            }
          }
          const lost = [...state.pops].reverse().find((p) => p.k === 2), up = lost && !state.ended && state.tick - lost.t < MISS_TICKS ? lost.t : -1;
          if (up !== shown.current.miss) {
            shown.current.miss = up;
            miss.current.hidden = up < 0;
            // Missed again while it is up: it comes in afresh.
            if (up >= 0) for (const a of miss.current.getAnimations?.() ?? []) (a.cancel(), a.play());
          }
        },
      }),
      [],
    );
    return (
      <div ref={box} className="dh-race" aria-live="off">
        <div ref={split} className="dh-race-split" data-downhill-split="" hidden>
          <b />
          <span />
          <i />
        </div>
        <div ref={miss} className="dh-race-miss" data-downhill-miss="" hidden>
          <span>Missed gate</span>
          <b>{`+${DR_MISS_TICKS / 60} s`}</b>
        </div>
      </div>
    );
  }),
);
