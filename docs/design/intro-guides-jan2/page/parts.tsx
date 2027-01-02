import type { CSSProperties, ReactNode } from "react";

import { Button } from "@/design/components/Button";
import { GameMotif } from "@/design/components/GameMotif";
import { motifColour } from "@/lib/gameFrame/motif";

import type { GuideGame } from "./lesson";
import type { Lesson, Mode } from "./useLesson";

export const familyStyle = (game: GuideGame) => ({ "--g-family": motifColour(game.id) }) as CSSProperties;

export function GameLine({ game, children }: { game: GuideGame; children?: ReactNode }) {
  return (
    <div className="g-line">
      <GameMotif type={game.id} size={24} />
      <span className="jz-label g-name">{game.name}</span>
      {children}
    </div>
  );
}

/** The 200 points, part by part, each bar as long as its share; the part the last step wins is marked. */
export function ScoreCard({ game, done }: { game: GuideGame; done: number }) {
  const n = game.score.length;
  return (
    <div className="g-score" role="list">
      {game.score.map((part, i) => {
        const k = Math.max(0, Math.min(1, (done * 1.9 - (i / n) * 0.9) * 2.4));
        return (
          <div key={part.name} className="g-part" role="listitem" data-master={part.master ? "" : undefined}>
            <span className="g-points">{part.points}</span>
            <span className="g-part-words">
              <span className="jz-label">{part.name}{part.master ? <span className="jz-caption g-tagged">Next step</span> : null}</span>
              <span className="jz-caption g-quiet">{part.how}</span>
              <span className="g-bar">
                <span style={{ width: `${part.points / 2}%`, transform: `scaleX(${k})` }} />
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** What the last step is worth. */
export const masterWorth = (game: GuideGame): number => game.score.filter((p) => p.master).reduce((s, p) => s + p.points, 0);

export function Foot({ lesson, mode, left, right, quiet }: { lesson: Lesson; mode: Mode; left?: ReactNode; right?: ReactNode; quiet?: ReactNode }) {
  const room = mode === "room";
  const waiting = 5 - lesson.readyCount;
  return (
    <div className="g-foot">
      {room ? (
        <p className="jz-caption g-foot-line">
          <span className="g-seats" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-in={i < lesson.readyCount ? "" : undefined} />
            ))}
          </span>
          {lesson.readyCount} of 5 ready. Starts by itself in {lesson.secondsLeft}
        </p>
      ) : (
        quiet
      )}
      <div className="g-foot-row">
        {left}
        {lesson.ready && room ? (
          <Button variant="secondary" size={52} block disabled>
            {waiting === 1 ? "Waiting for 1 player" : waiting > 1 ? `Waiting for ${waiting} players` : "Starting"}
          </Button>
        ) : (
          <Button variant="gold" size={52} block onClick={lesson.press}>
            Ready
          </Button>
        )}
        {right}
      </div>
    </div>
  );
}

export function Count({ n }: { n: number }) {
  return (
    <div className="g-count" key={n}>
      <span>{n}</span>
    </div>
  );
}
