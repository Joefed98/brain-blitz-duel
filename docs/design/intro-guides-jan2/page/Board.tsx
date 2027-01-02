import { useRef } from "react";

import { Button } from "@/design/components/Button";
import { Icon } from "@/design/components/Icon";

import { Film, type Loaded } from "./Film";
import { KIND_NAMES } from "./lesson";
import { familyStyle, Foot, GameLine, masterWorth, ScoreCard } from "./parts";
import { useLesson, type Mode } from "./useLesson";
import { useOver } from "./useOver";

/** A, "one thing at a time": a step fills the phone, plays once and hands over to the next. */
export function Board({ film, mode, onOver }: { film: Loaded; mode: Mode; onOver: () => void }) {
  const { game } = film;
  const lesson = useLesson(film, mode, true, false);
  const count = useOver(lesson, onOver);
  const step = game.steps[lesson.step]!;
  const scoring = !step.parts.length;
  const shown = useRef(0);
  if (!scoring) shown.current = lesson.step;
  const room = mode === "room";
  const press = useRef({ at: 0, x: 0 });
  return (
    <div className="g-screen g-board" style={familyStyle(game)}>
      <div className="g-bars" role="progressbar" aria-label="Step" aria-valuemin={1} aria-valuemax={game.steps.length} aria-valuenow={lesson.step + 1}>
        {game.steps.map((s, i) => (
          <i key={s.title} data-kind={s.kind}>
            <b style={{ transform: `scaleX(${i < lesson.step ? 1 : i === lesson.step ? lesson.done : 0})` }} />
          </i>
        ))}
      </div>
      <GameLine game={game}>
        <span className="jz-caption g-kind" data-kind={step.kind}>
          {step.kind === "master" ? <i className="g-mark" /> : null}
          {KIND_NAMES[step.kind]}
        </span>
      </GameLine>
      <div className="g-words" key={lesson.step}>
        <h1 className="jz-title">
          <span>{step.title}</span>
          {step.kind === "master" ? <span className="jz-caption g-quiet">Up to {masterWorth(game)}</span> : null}
        </h1>
        <p className="jz-body">{step.words}</p>
      </div>
      <div className="g-picture">
        <Film film={film} step={shown.current} again={lesson.again} paused={lesson.paused || scoring || count !== null} onWall={scoring ? undefined : lesson.onWall} onEnd={lesson.onEnd} />
        {scoring ? <ScoreCard game={game} done={lesson.done} /> : null}
        {/* The film swallows every real touch, so fingers land on this. */}
        <div
          className="g-touch"
          onPointerDown={(e) => {
            press.current = { at: e.timeStamp, x: e.clientX };
            lesson.hold(true);
          }}
          onPointerUp={(e) => {
            lesson.hold(false);
            if (room || e.timeStamp - press.current.at > 300) return;
            const box = e.currentTarget.getBoundingClientRect();
            lesson.go(lesson.step + (e.clientX - box.left < box.width / 3 ? -1 : 1));
          }}
          // (A long press would open the browser's menu, which takes the finger away.)
          onContextMenu={(e) => e.preventDefault()}
          onPointerCancel={() => lesson.hold(false)}
          onPointerLeave={() => lesson.hold(false)}
        />
      </div>
      <Foot
        lesson={lesson}
        mode={mode}
        left={room ? null : <Button variant="icon" raised aria-label="Back a step" disabled={lesson.step === 0} onClick={() => lesson.go(lesson.step - 1)}><Icon name="back" /></Button>}
        right={room ? null : <Button variant="icon" raised aria-label="Next step" disabled={lesson.step === game.steps.length - 1} onClick={() => lesson.go(lesson.step + 1)}><Icon name="chevron-right" /></Button>}
      />
      {count}
    </div>
  );
}
