/**
 * A moment drawn again from its stored round (30 Dec 2026; docs/rated/story.md): the same engine as every replay, the best
 * few seconds of the run, chosen from three. Display only. Its own file, loaded with a moment's page, as it brings the replay engine.
 */
import { useEffect, useMemo, useState, type ComponentProps, type CSSProperties } from "react";

import { onFlatSheet } from "@/lib/arcade/flatSheet";
import { ReplayCanvas, ReplayStill, type PlaybackPlan } from "@/components/replay/ReplayCanvas";
import { useRoundAnalysis } from "@/components/replay/useRoundAnalysis";
import type { ClipRun } from "@/lib/rated/story";
import { rankMoments, type Moment as RunMoment } from "@/lib/replay/moments";
import { finalMomentsClip, planHighlight, SLOW_SPEED, type HighlightClip } from "@/lib/replay/pick";
import { prefersReducedMotion } from "@/lib/motion";

import { MomentPicture, PlayMark } from "./MomentArt";

/** One still, drawn again when a sheet of the game's pictures arrives after it. */
function Still(props: ComponentProps<typeof ReplayStill>) {
  const [turn, setTurn] = useState(0);
  useEffect(() => onFlatSheet(() => setTurn((n) => n + 1)), []);
  return <ReplayStill key={turn} {...props} />;
}

export const CHOICES = 3;
const APART = 300;
/** The run's best moments, the best first; its last seconds when nothing in it stood out. */
export function clipChoices(moments: readonly RunMoment[], endTick: number, type: string, score: number): HighlightClip[] {
  const picked: RunMoment[] = [];
  for (const m of rankMoments(moments)) {
    if (picked.length >= CHOICES) break;
    if (!picked.some((p) => Math.abs(p.tick - m.tick) < APART)) picked.push(m);
  }
  const clips = picked.flatMap((m) => planHighlight([m], endTick, 6).slice(0, 1));
  if (clips.length) return clips;
  const last = finalMomentsClip(endTick, type, `Scored ${Math.round(score)}`);
  return last ? [last] : [];
}
/** Seconds of a clip gone by at a tick, its slow part counted as it plays. */
export function clipSeconds(c: HighlightClip, tick: number): number {
  const at = Math.min(c.end, Math.max(c.start, tick));
  const slow = Math.max(0, Math.min(at, c.slowTo) - c.slowFrom);
  return (at - c.start - slow) / 60 + slow / (60 * SLOW_SPEED);
}

export interface ClipState {
  /** Undefined while the round is being drawn; empty when it can't be. */
  clips: HighlightClip[] | undefined;
  thumb: (i: number) => React.ReactNode;
  stage: React.ReactNode;
  seconds: number;
  playing: boolean;
}
export function useClip(run: ClipRun | null, score: number, pick: number, autoPlay: boolean): ClipState {
  const analysis = useRoundAnalysis(run?.puzzle ?? null, run?.answer ?? null, run?.look ?? undefined);
  const ready = analysis.status === "ready" ? analysis : null;
  const type = run?.puzzle.type ?? "";
  const clips = useMemo(() => (ready ? clipChoices(ready.moments, ready.timeline.endTick, type, score) : analysis.status === "none" ? [] : undefined), [ready, analysis.status, type, score]);
  const clip = clips?.[Math.min(pick, clips.length - 1)];
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState(false);
  const [tick, setTick] = useState(0);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!clip) return;
    setTick(clip.start);
    setTurn((n) => n + 1);
    setPlaying(autoPlay && !prefersReducedMotion());
  }, [clip, autoPlay]);
  const plan = useMemo<PlaybackPlan>(() => ({ kind: "clips", clips: clip ? [clip] : [] }), [clip]);
  const controls = useMemo(() => ({ playing: true, speed: 1 }), []);
  const label = "The moment, drawn again";
  const play = () => {
    if (!clip) return;
    setTick(clip.start);
    setTurn((n) => n + 1);
    setPlaying(true);
  };
  const stage =
    ready && clip ? (
      <button type="button" className="sy-stage" onClick={play} aria-label={playing ? "Play again from the start" : "Play"} data-story-stage={playing ? "playing" : "still"}>
        <span className="sy-world" style={{ "--ar": ready.drawer.worldW / ready.drawer.worldH, aspectRatio: `${ready.drawer.worldW} / ${ready.drawer.worldH}` } as CSSProperties}>
          {playing && !still && !ready.slow ? (
            <ReplayCanvas
              key={turn}
              timeline={ready.timeline}
              drawer={ready.drawer}
              plan={plan}
              controls={controls}
              label={label}
              onTick={(t) => setTick((was) => (Math.abs(t - was) >= 6 ? t : was))}
              onEnd={() => (setTick(clip.end), setPlaying(false))}
              onSlow={() => setStill(true)}
            />
          ) : (
            <Still timeline={ready.timeline} drawer={ready.drawer} tick={clip.moment.tick} label={label} />
          )}
        </span>
        {playing ? null : <PlayMark size={76} />}
      </button>
    ) : (
      <span className="sy-stage">{type ? <MomentPicture type={type} /> : null}</span>
    );
  return {
    clips,
    stage,
    playing,
    seconds: clip ? clipSeconds(clip, playing ? tick : clip.moment.tick) : 0,
    thumb: (i) => (ready && clips?.[i] ? <Still timeline={ready.timeline} drawer={ready.drawer} tick={clips[i]!.moment.tick} label="" /> : null),
  };
}
