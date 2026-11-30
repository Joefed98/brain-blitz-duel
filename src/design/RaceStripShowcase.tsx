import { useState } from "react";

import { Button, SectionHeader } from "@/design/components";
import { RaceStrip } from "@/components/frame/RaceStrip";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import type { RaceStripRacer } from "@/lib/gameFrame/raceStrip";

/**
 * The race strip on /dev-design (stage 2a PR 4, development only). Players never see it yet: nothing feeds it until stage 3
 * (Apex's ghosts), so here it is filled with made-up racers. "Race on" moves them along; the last case shows what a strip with
 * fewer than two racers draws (nothing).
 */
const sample = (n: number, mine: number, at: (i: number) => number): RaceStripRacer[] =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, colour: PLAYER_COLOURS[(i * 3) % PLAYER_COLOURS.length]!.hex, progress: at(i), me: i === mine }));

export function RaceStripShowcase() {
  const [step, setStep] = useState(2);
  const lead = Math.min(1, 0.12 + step * 0.16);
  const five = sample(5, 2, (i) => Math.min(1, lead * (1 - i * 0.12)));
  const sixteen = sample(16, 9, (i) => 0.3 + ((i * 37) % 16) * 0.02);
  const done = sample(4, 1, (i) => (i === 0 ? 1 : 0.9 - i * 0.12)).map((r, i) => (i === 0 ? { ...r, finished: true } : r));
  return (
    <section data-race-strip-showcase className="flex flex-col gap-4">
      <h2 className="jz-title">Race strip</h2>
      <p className="jz-body" style={{ color: "var(--jz-text-2)" }}>
        Apex only, and hidden from players until stage 3 feeds it. Shown here with sample racers.
      </p>
      <SectionHeader title="Five racers, you 3rd" />
      <div data-race-case="five" className="race-strip-demo"><RaceStrip racers={five} /></div>
      <div className="flex gap-2">
        <Button variant="secondary" size={44} onClick={() => setStep((n) => (n >= 5 ? 0 : n + 1))}>Race on</Button>
      </div>
      <SectionHeader title="Sixteen racers, bunched" />
      <div data-race-case="sixteen" className="race-strip-demo"><RaceStrip racers={sixteen} /></div>
      <SectionHeader title="A racer has finished" />
      <div data-race-case="finished" className="race-strip-demo"><RaceStrip racers={done} /></div>
      <SectionHeader title="Only you: draws nothing" />
      <div data-race-case="alone" className="race-strip-demo race-strip-demo-empty"><RaceStrip racers={sample(1, 0, () => 0.4)} /></div>
    </section>
  );
}
