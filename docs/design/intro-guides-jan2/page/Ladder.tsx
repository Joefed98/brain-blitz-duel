import { useLayoutEffect, useRef, useState } from "react";

import { Icon } from "@/design/components/Icon";

import { Film, type Loaded } from "./Film";
import { KIND_NAMES } from "./lesson";
import { familyStyle, Foot, GameLine, masterWorth, ScoreCard } from "./parts";
import { useLesson, type Mode } from "./useLesson";
import { useOver } from "./useOver";

/** B, "the whole lesson": every step is on the page from the start, one open at a time, the master's skill at the foot. */
export function Ladder({ film, mode, onOver }: { film: Loaded; mode: Mode; onOver: () => void }) {
  const { game } = film;
  const lesson = useLesson(film, mode, false, true);
  const count = useOver(lesson, onOver);
  const scoring = !game.steps[lesson.step]!.parts.length;
  const shown = useRef(0);
  if (!scoring) shown.current = lesson.step;
  const list = useRef<HTMLOListElement | null>(null);
  const slot = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [far, setFar] = useState(0);
  if (lesson.step > far) setFar(lesson.step);
  // The picture is one live game, laid over the open step's own space: opening a step never starts the game again.
  useLayoutEffect(() => {
    const read = () => {
      const el = slot.current;
      const ol = list.current;
      if (!el || !ol) return;
      const on = ol.getBoundingClientRect();
      const at = el.getBoundingClientRect();
      const next = { x: at.left - on.left, y: at.top - on.top, w: at.width, h: at.height };
      setPlace((p) => (p && p.x === next.x && p.y === next.y && p.w === next.w && p.h === next.h ? p : next));
    };
    read();
    const watch = new ResizeObserver(read);
    if (list.current) watch.observe(list.current);
    if (slot.current) watch.observe(slot.current);
    return () => watch.disconnect();
  }, [lesson.step]);
  return (
    <div className="g-screen g-ladder" style={familyStyle(game)}>
      <GameLine game={game}>
        <span className="jz-caption g-kind">{game.steps.length} steps</span>
      </GameLine>
      <ol ref={list} className="g-steps">
        {game.steps.map((s, i) => {
          const open = i === lesson.step;
          const next = i === lesson.step + 1 && lesson.seen && mode !== "room";
          return (
            <li key={s.title} className="g-step" data-open={open ? "" : undefined} data-kind={s.kind} data-done={i < far || (i < lesson.step) ? "" : undefined} data-next={next ? "" : undefined}>
              <button type="button" className="g-rung" aria-expanded={open} onClick={() => lesson.go(i)}>
                <span className="g-node">{i < far && !open ? <Icon name="check" size={18} tone="cyan" /> : i + 1}</span>
                <span className="g-rung-words">
                  <span className={open ? "jz-heading" : "jz-label"}>{s.title}</span>
                </span>
                <span className="jz-caption g-tag">{next ? "Next" : s.kind === "master" ? (open ? `Up to ${masterWorth(game)} pts` : KIND_NAMES.master) : ""}</span>
              </button>
              {open ? (
                <div className="g-open">
                  <p className="jz-body">{s.words}</p>
                  <div ref={slot} className="g-slot">{s.parts.length ? null : <ScoreCard game={game} done={lesson.done} />}</div>
                </div>
              ) : null}
            </li>
          );
        })}
        {place ? (
          <div className="g-over" style={{ left: place.x, top: place.y, width: place.w, height: place.h, visibility: scoring ? "hidden" : undefined }}>
            <Film film={film} step={shown.current} again={lesson.again} paused={scoring || count !== null} onWall={scoring ? undefined : lesson.onWall} onEnd={lesson.onEnd} />
            <i className="g-run" style={{ transform: `scaleX(${lesson.done})` }} />
          </div>
        ) : null}
      </ol>
      <Foot lesson={lesson} mode={mode} />
      {count}
    </div>
  );
}
