/**
 * instant-replay-check (stage 4 PR 4.6): the round results' instant replay, display only.
 *  1. The phases: the winner's run at 1× ("play"), the deciding move at ½× ("slow", exactly the clip's slow stretch
 *     around the key tick), then the stored score ("end"); a clip with no deciding move (the final-seconds fallback)
 *     never says "Deciding move". The bar's run and its deciding-move mark stay inside 0–1.
 *  2. What it draws: the REPLAY tag (LiveTag's new tone), the corner bug (the game, then the stored score at the end),
 *     "Sam's run" / "Deciding move" with ½× / "Sam, 197"; the only number is the stored score, and only at the end.
 *  3. The time: one deciding-move clip plus the hold on the score fits the results screen's highlight budget, for any
 *     time left, as the highlight plans it (planHighlight, unchanged).
 *  4. Where: only a room's round results (RoundHighlight passes `broadcast`; the replay lab's room views too); the
 *     Daily's own replays (AsyncResults) and practice never get it; LiveTag keeps Live and Next as they were.
 *
 *   bun scripts/instant-replay-check.tsx
 */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { INTRO_DEMO_CHROME_PX, REPLAY_END_HOLD_MS, REPLAY_SPARE_GAP_PX, ReplayBroadcast, ReplayFinalCard, replayBar, replayGrowth, replayPhaseAt } from "../src/components/replay/ReplayBroadcast";
import { LiveTag } from "../src/design/components/LiveTag";
import { finalMomentsClip, HIGHLIGHT_BUDGET_S, HIGHLIGHT_MIN_S, planHighlight } from "../src/lib/replay/pick";
import type { Moment } from "../src/lib/replay/moments";
import { NEXT_ROUND_AUTO_MS } from "../src/lib/duel/types";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const moment = (tick: number): Moment => ({ game: "matchup", id: "cascade", tick, weight: 30, category: "combo", caption: "Cascade", at: null });

/* 1. Phases and the bar. */
{
  const clip = planHighlight([moment(1800)], 3600, HIGHLIGHT_BUDGET_S - REPLAY_END_HOLD_MS / 1000)[0]!;
  check(!!clip && clip.slowFrom < clip.slowTo, "one deciding-move clip with a slow stretch");
  for (let t = clip.start; t <= clip.end; t += 3) {
    const phase = replayPhaseAt(clip, t, false);
    check(phase === (t >= clip.slowFrom && t < clip.slowTo ? "slow" : "play"), `tick ${t}: ${phase}`);
    const bar = replayBar(clip, t);
    check(bar.at >= 0 && bar.at <= 1 && bar.from >= 0 && bar.to <= 1 && bar.from < bar.to, `tick ${t}: the bar inside 0–1`);
  }
  check(replayPhaseAt(clip, clip.moment.tick, false) === "slow", "the key tick is in the slow stretch");
  check(replayPhaseAt(clip, clip.start, true) === "end", "ended: the stored score");
  const fallback = finalMomentsClip(3600, "matchup", "197 points")!;
  let slow = 0;
  for (let t = fallback.start; t <= fallback.end; t++) if (replayPhaseAt(fallback, t, false) === "slow") slow++;
  check(slow === 0, "a run with no deciding move never says Deciding move");
}

/* 2. What it draws: a strip under the world (never over the game or its HUD) and, for the hold only, the final card. */
{
  const bar = { at: 0.4, from: 0.5, to: 0.6 };
  const html = (phase: "play" | "slow" | "end") =>
    renderToStaticMarkup(React.createElement(ReplayBroadcast, { phase, game: "Gemstone", name: "Sam", score: 197, bar }));
  const play = html("play");
  const slow = html("slow");
  const end = html("end");
  check(/data-kind="replay"[^>]*>Replay</.test(play), "the REPLAY tag");
  check(/Gemstone/.test(play) && !/197/.test(play) && !/197/.test(slow), "play and slow: the game in the bug, no number");
  check(/Sam’s run/.test(play) && !/Deciding move/.test(play), "play: the winner's run");
  check(/Deciding move/.test(slow) && /½×/.test(slow), "slow: Deciding move at ½×");
  check(/Final score/.test(end) && /replay-broadcast-score">197</.test(end) && !/½×/.test(end), "end: the stored score in the bug");
  check(/--rb-at:1\.0000/.test(end.replace(/\s/g, "")), "end: the bar full");
  check(renderToStaticMarkup(React.createElement(ReplayFinalCard, { name: "Sam", score: 197 })) === '<span data-replay-final="true" class="replay-final" aria-hidden="true">Sam, 197</span>', "the final card: the winner and the stored score");
  check(/aria-hidden="true"/.test(play), "decorative for screen readers (the frame's own caption and heading carry it)");
  check(renderToStaticMarkup(React.createElement(LiveTag, {})) === '<span data-jz="live-tag" data-kind="live" class="jz-live">Live</span>', "LiveTag's Live unchanged");
  check(renderToStaticMarkup(React.createElement(LiveTag, { kind: "next" })) === '<span data-jz="live-tag" data-kind="next" class="jz-live">Next</span>', "LiveTag's Next unchanged");
  const css = readFileSync("src/design/components.css", "utf8");
  check(/\.jz-live\[data-kind="next"\],\s*\.jz-live\[data-kind="replay"\]\s*\{\s*background: var\(--jz-cyan\);/.test(css), "REPLAY in the live cyan");
  const rcss = readFileSync("src/components/replay/replay.css", "utf8");
  check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(rcss.replace(/\/\*[\s\S]*?\*\//g, "")) && !/--jz-gold/.test(rcss), "tokens only, and no gold (½× is a plain marker)");
  check(/transform: scaleX\(var\(--rb-at\)\)/.test(rcss), "the bar moves by transform, never layout");
  const highlight = readFileSync("src/components/replay/RoundHighlight.tsx", "utf8");
  check(/overlay=\{broadcast && stage === "end" \? <ReplayFinalCard/.test(highlight) && /below=\{\s*broadcast \? \(\s*<ReplayBroadcast/.test(highlight), "the strip under the world, the final card over it for the hold only");
  check(/px \+ grow - REPLAY_STRIP_PX/.test(highlight), "the world gives the strip its height, so the panel keeps its size");
}

/* 2b. The size (Joe, 3 Dec 2026): as tall as the intro's demo box where the screen has room, never smaller than today,
   Continue in place (the growth only takes the empty space above it, and gives back any overflow); Watch only after. */
{
  for (const vh of [667, 844, 896]) {
    for (const px of [90, 150, 230]) {
      for (const spare of [-60, -8, 0, 12, 40, 200, 900]) {
        for (const grow of [0, 55, 120]) {
          const next = replayGrowth(px, grow, spare, vh);
          check(next >= 0, `never smaller than today (${vh}, ${px}, ${spare}, ${grow}: ${next})`);
          check(px + next <= Math.max(px, vh - INTRO_DEMO_CHROME_PX), `no taller than the intro's demo box (${vh}, ${px}: ${px + next})`);
          check(next <= Math.max(0, grow + spare - REPLAY_SPARE_GAP_PX), `only into the space above Continue (${vh}, ${px}, ${spare}, ${grow}: ${next})`);
        }
      }
    }
  }
  check(replayGrowth(230, 55, 12, 844) === 55, "settled: an exact fit keeps its growth");
  check(replayGrowth(230, 75, -8, 844) === 55, "an overflow gives the growth back");
  const highlight = readFileSync("src/components/replay/RoundHighlight.tsx", "utf8");
  check(/replayGrowth\(px, grow, replaySpare\(panel\), window\.innerHeight\)/.test(highlight) && /useLayoutEffect\(\(\) => \{\s*\/\/ Re-measured \(before paint\)/.test(highlight), "measured before paint, from the screen's own space");
  check(/settles\.current >= 4/.test(highlight), "settles within four measures (no loop)");
  check(/px \+ grow - REPLAY_STRIP_PX/.test(highlight), "the world takes the growth");
  check(/action=\{broadcast \? null : watch\}/.test(highlight), "Watch hidden while the replay plays; the slim bar after it shows it");
}

/* 3. The time. */
{
  check(HIGHLIGHT_BUDGET_S <= NEXT_ROUND_AUTO_MS / 1000, "the highlight budget fits the results screen");
  for (const left of [8, 7.5, 6, 5, 4, 3.2, 2.8, 2.2]) {
    const budget = Math.min(HIGHLIGHT_BUDGET_S, left) - REPLAY_END_HOLD_MS / 1000;
    const clips = planHighlight([moment(1800)], 3600, budget);
    const total = clips.reduce((s, c) => s + c.seconds, 0) + (clips.length ? REPLAY_END_HOLD_MS / 1000 : 0);
    check(clips.length <= 1 && total <= Math.min(HIGHLIGHT_BUDGET_S, left) + 1e-9, `${left} s left: ${total.toFixed(2)} s with the hold`);
    if (budget >= HIGHLIGHT_MIN_S) check(clips.length === 1, `${left} s left: the deciding move plays`);
  }
}

/* 4. Where. */
{
  const highlight = readFileSync("src/components/replay/RoundHighlight.tsx", "utf8");
  check(/<RoundHighlightView\s+round=\{data\.data\}\s+players=\{players\}\s+broadcast/.test(highlight), "a room's round results (RoundHighlight) turn the broadcast on");
  check(/broadcast = false,/.test(highlight), "off by default");
  check(/pickMoments\(analysis\.moments, broadcast \? 1 : 2\)/.test(highlight), "one deciding move with the broadcast, today's two moments without");
  check(/setStage\(broadcast \? "end" : "done"\)/.test(highlight), "the hold on the stored score with the broadcast only");
  const daily = readFileSync("src/components/async/AsyncResults.tsx", "utf8");
  check(/<RoundHighlightView round=\{replay\} players=\{2\} \/>/.test(daily), "the Daily's own replays: today's highlight, no broadcast");
  check(!/RoundHighlight/.test(readFileSync("src/routes/practice.tsx", "utf8")), "practice never shows it");
  check(/<RoundHighlightView round=\{round\} players=\{players\} broadcast \/>/.test(readFileSync("src/routes/replay-lab.tsx", "utf8")), "the replay lab's room results show it (replay-play-check draws them)");
}

if (failures.length) {
  console.log(`instant-replay-check: FAIL (${failures.length} of ${passes + failures.length})`);
  for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS instant-replay-check: ${passes} checks — the phases and bar, the broadcast layer, the time with the hold, rooms only`);
