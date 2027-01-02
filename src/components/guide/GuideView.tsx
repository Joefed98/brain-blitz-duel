import "./guide.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Button, Icon } from "@/design/components";
import { useGameDef } from "@/lib/duel/gameLoader";
import { KIND_NAMES, lookOver, type Guide, type GuideScoreRow, type GuideStep } from "@/lib/guides/types";
import { GuideFilm, type FilmCue } from "./GuideFilm";
import { useStarts } from "./starts";
import type { GuideRun } from "./useGuide";

/** A longer press than this holds the picture still; a shorter one goes on or back. */
const TAP_MS = 280;
/** The score's rows are up by now: the last step's first picture is put under them, out of sight. */
const SCORE_COVERS_MS = 620;

/**
 * An intro guide (Joe, 2 Jan 2027: "one thing at a time"; docs/intro-guides/README.md): the step's title and its line of
 * words, and the real game under them, in place of the intro's text and demo. It never holds up a round: Ready stands under
 * it from the first moment, and a room's own clock runs on.
 */
export function GuideView({ guide, run, calm, aside, foot }: { guide: Guide | null; run: GuideRun; calm: boolean; aside?: ReactNode; foot?: ReactNode }) {
  const step = guide?.steps[run.step];
  return (
    <div className="guide" data-guide={guide ? (run.shared ? "shared" : "alone") : "loading"} data-guide-step={run.step}>
      <div className="guide-bars" role="progressbar" aria-label="Step" aria-valuemin={1} aria-valuemax={guide?.steps.length ?? 1} aria-valuenow={run.step + 1}>
        {(guide?.steps ?? []).map((s, i) => (
          <i key={s.title} data-kind={s.kind} data-done={i < run.step || undefined}>
            {i === run.step ? <b key={run.turn} data-full={calm || undefined} style={{ animationDuration: `${run.ms}ms`, animationDelay: `${-run.into}ms`, animationPlayState: run.paused ? "paused" : "running" }} /> : null}
          </i>
        ))}
      </div>
      <Words step={step ?? null} turn={run.turn} aside={aside} />
      <Picture guide={guide} run={run} calm={calm} />
      {foot}
    </div>
  );
}

/** The step's words: the last ones slide away as these come in, so the line is never empty and never jumps. */
function Words({ step, turn, aside }: { step: GuideStep | null; turn: number; aside: ReactNode }) {
  const [shown, setShown] = useState<{ step: GuideStep | null; gone: GuideStep | null; turn: number; back: boolean }>({ step, gone: null, turn, back: false });
  if (shown.step !== step) setShown({ step, gone: shown.step, turn, back: false });
  return (
    <div className="guide-words" aria-live="polite">
      {shown.gone ? (
        <div key={`gone-${shown.turn}`} className="guide-line" data-gone="" aria-hidden="true">
          <Line step={shown.gone} />
        </div>
      ) : null}
      {step ? (
        <div key={shown.turn} className="guide-line" data-in={shown.gone ? "" : undefined} onAnimationEnd={() => setShown((s) => ({ ...s, gone: null }))}>
          <Line step={step} />
        </div>
      ) : null}
      <div className="guide-aside">{aside}</div>
    </div>
  );
}

function Line({ step }: { step: GuideStep }) {
  return (
    <>
      <p className="guide-kind" data-kind={step.kind}>
        {KIND_NAMES[step.kind]}
      </p>
      <h2 className="guide-title">{step.title}</h2>
      <p className="guide-say">{step.words}</p>
    </>
  );
}

function Picture({ guide, run, calm }: { guide: Guide | null; run: GuideRun; calm: boolean }) {
  const [up, setUp] = useState(false);
  const press = useRef({ at: 0, timer: 0, held: false });
  const release = (tap: boolean, x = 0, el?: HTMLElement) => {
    window.clearTimeout(press.current.timer);
    if (press.current.held) run.hold(false);
    else if (tap && el) {
      const box = el.getBoundingClientRect();
      run.go(x - box.left < box.width / 3 ? -1 : 1);
    }
    press.current.held = false;
  };
  useEffect(() => () => window.clearTimeout(press.current.timer), []);
  const scoring = Boolean(guide && !guide.steps[run.step]!.parts.length);
  return (
    <div className="guide-picture" data-up={up || undefined}>
      <div className="guide-wait" aria-hidden="true">
        {guide?.poster ? <Poster guide={guide} step={run.step} /> : null}
      </div>
      {guide ? <Film guide={guide} run={run} calm={calm} onReady={() => setUp(true)} /> : null}
      {guide ? <Score rows={guide.score} open={scoring} /> : null}
      {run.shared || !guide ? null : (
        // The film keeps every real touch out, so a finger lands on this: a tap goes on (or back, on the left), a press holds it.
        <div
          className="guide-touch"
          data-guide-touch=""
          onPointerDown={(e) => {
            if (!e.isPrimary) return;
            press.current = { at: e.timeStamp, held: false, timer: window.setTimeout(() => ((press.current.held = true), run.hold(true)), TAP_MS) };
          }}
          onPointerUp={(e) => release(true, e.clientX, e.currentTarget)}
          onPointerCancel={() => release(false)}
          onPointerLeave={() => release(false)}
          onContextMenu={(e) => e.preventDefault()}
        />
      )}
    </div>
  );
}

/** A 3D game's first picture, exactly where the film will have it, while the game's own view is being made. */
function Poster({ guide, step }: { guide: Guide; step: number }) {
  const ref = useRef<HTMLImageElement | null>(null);
  const first = useRef(step);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const { w, h } = guide.log;
    const look = lookOver(box.clientWidth, box.clientHeight, guide.log, guide.steps[0]!.parts[0]!.cam?.[0]?.on ?? [0, 0, w, h]);
    el.style.width = `${w * look.k}px`;
    el.style.transform = `translate(${box.clientWidth / 2 - look.x * look.k}px, ${box.clientHeight / 2 - look.y * look.k}px)`;
  }, [guide]);
  // (A phone that comes late into a room opens on a later step: not this picture.)
  return first.current === 0 ? <img ref={ref} className="guide-poster" src={`/guides/${guide.puzzle.type}.webp`} alt="" decoding="async" /> : null;
}

/** The film's cue: the step itself, or under the score, once its rows cover the picture, the step that comes after it. */
function Film({ guide, run, calm, onReady }: { guide: Guide; run: GuideRun; calm: boolean; onReady: () => void }) {
  const definition = useGameDef(guide.puzzle.type);
  const { ready, starts } = useStarts(guide, calm);
  const scoring = !guide.steps[run.step]!.parts.length;
  const [cue, setCue] = useState<FilmCue>(() => ({ step: scoring ? run.step + 1 : run.step, replay: run.turn, hold: scoring }));
  useEffect(() => {
    if (!scoring) return setCue((c) => (c.hold && c.step === run.step ? { ...c, hold: false } : c.step === run.step && c.replay === run.turn ? c : { step: run.step, replay: run.turn, hold: false }));
    // Going back from the last step: what is there stays there.
    const id = window.setTimeout(() => setCue((c) => (c.step === run.step + 1 && c.hold ? c : { step: run.step + 1, replay: run.turn, hold: true })), SCORE_COVERS_MS);
    return () => window.clearTimeout(id);
  }, [run.turn, run.step, scoring]);
  if (!definition || !ready) return null;
  return <GuideFilm guide={guide} Stage={definition.Stage} starts={starts} cue={cue} paused={run.paused || (scoring && !cue.hold)} calm={calm} onReady={onReady} onEnd={run.ended} />;
}

/** Where the 200 points are, over the game: a row a part, its bar as long as its share, the last step's part in the game's colour. */
function Score({ rows, open }: { rows: readonly GuideScoreRow[]; open: boolean }) {
  return (
    <div className="guide-score" data-open={open || undefined} aria-hidden={!open}>
      <div role="list">
        {rows.map((row, i) => (
          <div key={row.name} role="listitem" className="guide-row" data-master={row.master || undefined} style={{ "--guide-i": i } as React.CSSProperties}>
            <span className="guide-points">{row.points}</span>
            <span className="guide-part">
              <span className="guide-name">{row.name}</span>
              <span className="guide-how">{row.how}</span>
              <span className="guide-share">
                <span style={{ width: `${row.points / 2}%` }} />
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Back and on, either side of Ready where the guide is the player's own (never in a room). */
export function GuideArrow({ run, by }: { run: GuideRun; by: -1 | 1 }) {
  return (
    <Button variant="icon" raised className="guide-arrow" aria-label={by < 0 ? "Back a step" : "Next step"} disabled={by < 0 ? run.first : run.last} onClick={() => run.go(by)}>
      <Icon name={by < 0 ? "back" : "chevron-right"} />
    </Button>
  );
}
