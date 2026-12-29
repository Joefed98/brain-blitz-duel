/**
 * Home Run's pitch replay (homerunRev 8, 22 Dec 2026; docs/gameplay/games/homerun.md "Replay pitches in Practice"):
 * after a Practice innings, any pitch of it can be watched again, drawn by the game's own renderer from this player's
 * stored input log stepped through the game's own sim. Practice only and display only: nothing is sent, stored or scored.
 */
import { useMemo, useState } from "react";
import type { RunSummaryProps } from "@/components/duel/runSummary";
import { ReplayCanvas } from "@/components/replay/ReplayCanvas";
import { Button } from "@/design/components";
import { homerunArtGame } from "@/lib/arcade/homerun.renderer";
import type { HomerunState } from "@/lib/arcade/homerun";
import { homerunInningsPlan, HR5_BALL, HR5_OUTCOME_NAMES, HR7_PITCH_NAMES, HR7_VIEW_H, HOMERUN_REV_8 } from "@/lib/arcade/homerunInnings";
import type { PlaybackDrawer } from "@/lib/replay/playback.renderer";
import { makeStepper } from "@/lib/replay/steppers";
import { ReplayTimeline } from "@/lib/replay/timeline";

/** The wind-up shown before a pitch, and the play shown after it is decided (ticks). */
const BEFORE = 48;
const AFTER = 90;
const PLAN = { kind: "full" } as const;
const DRAWER: PlaybackDrawer = {
  worldW: 390,
  worldH: HR7_VIEW_H,
  accent: "",
  draw: (ctx, state) => homerunArtGame.draw(ctx, state as HomerunState, { width: 390, height: HR7_VIEW_H }),
};

export default function HomerunPitchReplay({ puzzle, myAnswer, practice }: RunSummaryProps) {
  const data = puzzle.type === "homerun" && practice && (puzzle.homerunRev ?? 1) >= HOMERUN_REV_8 ? puzzle : null;
  const run = useMemo(() => {
    if (!data || !myAnswer) return null;
    try {
      const stepper = makeStepper(data, myAnswer);
      if (!stepper) return null;
      const timeline = new ReplayTimeline<HomerunState>(stepper);
      timeline.scanAll();
      const inn = timeline.stateAt(timeline.endTick).inn!;
      return { timeline, hits: inn.hits, plan: homerunInningsPlan(data.seed, inn.level) };
    } catch {
      return null;
    }
  }, [data, myAnswer]);
  const [n, setN] = useState(0);
  const [seek, setSeek] = useState(0);
  const [playing, setPlaying] = useState(false);
  if (!run || run.hits.length === 0) return null;
  const hit = run.hits[Math.min(n, run.hits.length - 1)]!;
  const pitch = run.plan.pitches[hit.i]!;
  const from = Math.max(0, hit.rel - BEFORE);
  const to = Math.min(run.timeline.endTick, hit.at + AFTER);
  const show = (at: number) => {
    setN(at);
    setSeek((k) => k + 1);
    setPlaying(true);
  };
  const outcome = hit.st < 0 && hit.out === HR5_BALL ? "Ball, left alone" : (HR5_OUTCOME_NAMES[hit.out] ?? "");
  const ms = Math.round((Math.abs(hit.dt) * 1000) / 60);
  const timing = hit.st < 0 ? "" : hit.dt === 0 ? ", on time" : `, ${ms} ms ${hit.dt < 0 ? "early" : "late"}`;
  return (
    <section data-pitch-replay="" aria-label="Watch your pitches again" className="flex w-full flex-col items-center gap-2">
      <p className="text-center text-sm font-bold text-foreground">
        {`Pitch ${n + 1} of ${run.hits.length}: ${HR7_PITCH_NAMES[pitch.kind] ?? "Fastball"}, ${pitch.mph} mph. ${outcome}${timing}.`}
      </p>
      {seek > 0 ? (
        <div style={{ width: 234, height: Math.round((234 * HR7_VIEW_H) / 390) }}>
          <ReplayCanvas
            timeline={run.timeline}
            drawer={DRAWER}
            plan={PLAN}
            controls={{ playing, speed: 1, seekTo: from, seekId: seek }}
            onTick={(t) => {
              if (t >= to) setPlaying(false);
            }}
            label={`Pitch ${n + 1} played again`}
          />
        </div>
      ) : null}
      <div className="flex w-full items-center justify-center gap-2">
        <Button variant="secondary" disabled={n === 0} onClick={() => show(n - 1)}>
          Earlier
        </Button>
        <Button variant="secondary" onClick={() => show(n)}>
          {seek > 0 ? "Again" : "Watch pitch"}
        </Button>
        <Button variant="secondary" disabled={n >= run.hits.length - 1} onClick={() => show(n + 1)}>
          Later
        </Button>
      </div>
    </section>
  );
}
