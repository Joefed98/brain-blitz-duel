/**
 * Downhill's gate flags over the play (downhillRev 4, 26 Dec 2026): one little flag a gate, the finish board's own
 * (downhillBox.css), lit in the gate's colour the moment it is taken clean and blown off the moment it is missed or
 * clipped, so a lost gate shows at once. Display only: the stage hands it the state each tick and only a gate that has
 * changed touches the page.
 */
import "./downhillTally.css";

import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef } from "react";

import { downhillClean, downhillGateClean, type DownhillState } from "@/lib/arcade/downhill";
import { playCornerOf } from "@/lib/deskFrame/playCorner";

/** The tilt icon's own corner (its 48 px target). */
const TILT_ROOM = 48;

export interface DownhillTallyHandle {
  show(state: DownhillState): void;
}

export const DownhillTally = memo(
  forwardRef<DownhillTallyHandle, { gates: number }>(function DownhillTally({ gates }, ref) {
    const bar = useRef<HTMLDivElement>(null);
    const row = useRef<HTMLSpanElement>(null);
    const at = useRef({ next: 0, poles: 0 });
    const flags = useMemo(() => Array.from({ length: gates }, (_, i) => <i key={i} />), [gates]);
    // It stands along the play area's own top edge, from the world's left edge (its box may clip there) to the tilt icon.
    useEffect(() => {
      const node = bar.current;
      const host = node?.parentElement;
      const corner = node && host ? playCornerOf(node, host) : null;
      if (!node || !host || !corner || typeof ResizeObserver === "undefined") return;
      const measure = () => {
        const past = corner.measure();
        node.style.top = `${Math.round(-past.top)}px`;
        node.style.right = `${Math.round(TILT_ROOM - past.right)}px`;
      };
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
          const el = row.current;
          const was = at.current;
          if (!el || (state.next === was.next && state.poles === was.poles)) return;
          // A pole can still be touched just past its line, so the last gate is read again with the new one.
          const from = state.next < was.next ? 0 : Math.max(0, was.next - 1);
          at.current = { next: state.next, poles: state.poles };
          for (let i = from; i < gates; i++) {
            const want = i >= state.next ? undefined : downhillGateClean(state, i) ? "clean" : "lost";
            const flag = el.children[i] as HTMLElement;
            if (flag.dataset["gate"] === want) {
              if (want === undefined) break;
              continue;
            }
            if (want === undefined) delete flag.dataset["gate"];
            else flag.dataset["gate"] = want;
          }
          el.setAttribute("aria-label", `${downhillClean(state)} of ${state.next} gates clean`);
        },
      }),
      [gates],
    );
    return (
      <div ref={bar} className="dh-tally" data-downhill-tally="">
        <span ref={row} role="img" aria-label="No gates yet">
          {flags}
        </span>
      </div>
    );
  }),
);
