/** The best moment (signed: the "best moment" sheet): the round winner's run at half speed between how it was and how it ended, and what it was. Made out of sight while the scores land. */
import { useRef, useState } from "react";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { BEST_IN_MS, bestClip, bestLands, runTime, type Clip } from "@/lib/tv/show/best";
import { at, Fit, paintOf } from "./parts";
import ShowRun from "./ShowRun";

const SIDE = { w: 300, h: 533 } as const;
const NOW = { w: 392, h: 738, strip: 70 } as const;
/** The words beside it, on as many lines as they need. */
const WORDS = 372;

export default function BestMoment({ round, since, colour, name, onReady }: { round: ReplayRound; /** ms into it; null: not yet. */ since: number | null; colour: number; name: string; onReady: (round: number, landsAt: number | null) => void }) {
  const before = useRef<HTMLCanvasElement>(null);
  const after = useRef<HTMLCanvasElement>(null);
  const [stills] = useState(() => [{ at: "start" as const, into: before }, { at: "end" as const, into: after }]);
  const [got, setGot] = useState<{ clip: Clip; name: string } | null>(null);
  const words = useRef("");
  const on = since !== null;
  const landed = on && got !== null && since >= bestLands(got.clip);
  const [came] = useState({ since: 0 });
  if (!on) came.since = 0;
  else if (!came.since) came.since = Math.max(1, since);
  const paint = paintOf(colour);
  return (
    <section data-tv-moment={on ? "best" : undefined} data-tv-best-made={got ? "" : undefined} data-tv-best={on && got ? got.clip.moment : undefined} style={{ visibility: on ? undefined : "hidden" }}>
      <div className={on ? "tvs-in" : undefined} style={{ ...at(0, 0, 1920, 1080), ...(on ? { animationDelay: `${-came.since}ms`, animationDuration: `${BEST_IN_MS}ms` } : {}) }}>
        {([["Before", 400, before], ["After", 1156, after]] as const).map(([label, x, ref]) => (
          <div key={label}>
            <canvas ref={ref} width={SIDE.w} height={SIDE.h} role="img" aria-label={`${label}: ${name}’s game`} className="tvs-side" style={at(x, 240, SIDE.w, SIDE.h)} />
            <p className="tvs-side-name" style={at(x, 814)}>
              {label}
            </p>
          </div>
        ))}
        <div className="tvs-frame" style={at(732, 148, NOW.w, NOW.h, { boxShadow: `0 0 0 4px ${paint.hot}` })} data-skin-off="">
          <ShowRun
            round={round}
            clip={(run) => {
              const best = bestClip(run.moments, run.timeline.endTick, round.puzzle);
              words.current = best?.name ?? "";
              return best?.clip ?? null;
            }}
            since={on ? Math.max(0, since - BEST_IN_MS) : null}
            stills={stills}
            width={NOW.w}
            height={NOW.h - NOW.strip}
            label={`${name}’s best moment`}
            onReady={(clip) => {
              if (clip) setGot({ clip, name: words.current });
              onReady(round.round, clip ? bestLands(clip) : null);
            }}
          />
          <p className="tvs-run-name" style={{ position: "absolute", left: 0, bottom: 0, width: NOW.w, height: NOW.strip }}>
            <Fit text={name} width={NOW.w - 32} size={40} style={{ color: paint.ink }} />
          </p>
        </div>
      </div>
      {got && landed ? (
        <div className="tvs-in" style={{ ...at(1500, 290, WORDS), ...(since - bestLands(got.clip) > 600 ? { animation: "none" } : {}) }} data-tv-best-words="">
          <p className="tvs-num tvs-best-figure">
            {runTime(got.clip.moment)} <small>s</small>
          </p>
          <p className="tvs-big tvs-best-words">{`in: ${got.name.charAt(0).toLowerCase()}${got.name.slice(1)}`}</p>
        </div>
      ) : null}
    </section>
  );
}
