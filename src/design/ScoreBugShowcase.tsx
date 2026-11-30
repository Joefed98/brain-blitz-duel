import { useEffect, type ReactNode } from "react";

import { FrameScore } from "@/components/duel/GameFrame";
import { Icon, SectionHeader } from "@/design/components";
import { ScoreFrameContext, ScorePlaceContext } from "@/components/frame/ScoreBug";
import { scoreModeOf } from "@/lib/gameFrame/scoreBug";
import { publishLiveScore } from "@/lib/rated/liveScore";
import type { PuzzleType } from "@/lib/duel/types";

/**
 * The score bug's faces (/dev-design, development only; stage 2a PR 2): the same real block in the game header's right slot
 * for a room, Practice and the Daily, for an arcade game that shows its own live score, one whose canvas HUD already
 * draws the score (Roofbound) and a puzzle, plus the Cabinet's score card. The figures are made up; the live one is
 * published here as a stage would (the bug itself only reads it).
 */
interface Case {
  title: string;
  type: PuzzleType;
  arcade: boolean;
  context: string;
  label?: string;
  value: number | null;
  note?: string;
}

const CASES: Case[] = [
  { title: "Tilt in a room: its live Score, a gold number and its line (187 of 200)", type: "tilt", arcade: true, context: "Round 2 of 6", value: 412, note: "2nd of 6" },
  { title: "Roofbound in a room: its HUD shows the score, so the room place in quiet text", type: "flip", arcade: true, context: "Round 2 of 6", value: 412, note: "2nd of 6" },
  { title: "A puzzle in a room: the place in quiet text", type: "equation", arcade: false, context: "Round 2 of 6", value: 233, note: "1st of 2" },
  { title: "Tilt in Practice: its live Score", type: "tilt", arcade: true, context: "Practice", label: "Best", value: 132 },
  { title: "Roofbound in Practice: Best in quiet text", type: "flip", arcade: true, context: "Practice", label: "Best", value: 132 },
  { title: "A puzzle in the Daily: the place in quiet text", type: "equation", arcade: false, context: "Daily", value: 233, note: "4th of 20" },
  { title: "A puzzle in Practice with no best yet: nothing at all", type: "equation", arcade: false, context: "Practice", label: "Best", value: null },
];

function Publisher() {
  useEffect(() => {
    const id = setInterval(() => publishLiveScore(187), 300);
    return () => clearInterval(id);
  }, []);
  return null;
}

function Header({ c, place = "header", children }: { c: Case; place?: "header" | "panel"; children?: ReactNode }) {
  return (
    <ScoreFrameContext.Provider value={{ type: c.type, arcade: c.arcade, mode: scoreModeOf(c.context) }}>
      <ScorePlaceContext.Provider value={place}>{children}</ScorePlaceContext.Provider>
    </ScoreFrameContext.Provider>
  );
}

export function ScoreBugShowcase() {
  return (
    <section data-score-bug-showcase className="flex flex-col gap-4">
      <h2 className="jz-title">Score bug</h2>
      <p className="jz-gallery-label">
        The header’s score, no box: a large gold number with a fine line under it that fills towards 200, and a category stripe before the
        name. A game that publishes a live score shows it (it ticks when it changes); where the game’s own HUD already draws the score
        (Roofbound) it shows the best or the room place in quiet text instead, so a number is never drawn twice. With nothing to show it
        draws nothing.
      </p>
      <Publisher />
      <div className="flex flex-col gap-4">
        {CASES.map((c) => (
          <div key={c.title} data-score-case={c.title} className="flex flex-col gap-2">
            <SectionHeader title={c.title} />
            {/* Edge to edge, as a live round's header is on a phone (an arcade play screen's runs to the screen's edges with 16 px inside). */}
            <div data-round-layout data-frame="arcade" className="fx-header-preview" data-category={c.arcade ? "arcade" : "logic"} style={{ marginInline: -16, maxWidth: "none", padding: 0 }}>
              <div data-header-style="mockup" className="game-frame-header">
                <div className="game-frame-left">
                  <span className="game-frame-titles">
                    <span className="game-frame-name">{c.type === "tilt" ? "Tilt" : c.type === "flip" ? "Roofbound" : "Operator"}</span>
                    <span className="game-frame-context">
                      <span aria-hidden="true" className="game-frame-dot" />
                      <span className="game-frame-context-text">{c.context}</span>
                    </span>
                  </span>
                </div>
                <div className="game-frame-timer" />
                <div className="game-frame-right">
                  <Header c={c}>
                    <FrameScore {...(c.label ? { label: c.label } : {})} value={c.value} {...(c.note ? { note: c.note } : {})} />
                  </Header>
                  <span className="game-frame-slot" />
                  <span className="game-frame-icon-button">
                    <Icon name="menu" size={20} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
        <div data-score-case="the Cabinet" className="flex flex-col gap-2">
          <SectionHeader title="The Cabinet’s score card (Tilt, Practice)" />
          <div className="arena-game-score" style={{ width: 280 }}>
            <Header c={CASES[3]!} place="panel">
              <FrameScore label="Best" value={132} />
            </Header>
          </div>
        </div>
      </div>
    </section>
  );
}
