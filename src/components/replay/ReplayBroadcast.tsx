import { FitText } from "@/components/app/FitText";
import type { CSSProperties } from "react";

import { LiveTag } from "@/design/components";
import type { HighlightClip } from "@/lib/replay/pick";

/** The stored score's hold after the deciding move (ms): the replay ends on the server's number, then the slim bar. */
export const REPLAY_END_HOLD_MS = 1200;
/** The strip's height under the world (px): the world's box gives it up, so the panel keeps its height. */
export const REPLAY_STRIP_PX = 32;

/**
 * The intro's demo box (`.round-instructions > .intro-stage`) is the screen's height less this, measured at 390×844,
 * 375×667, 414×896 and 360×800 (552, 375, 604 and 508 px tall): the replay grows no taller than it.
 */
export const INTRO_DEMO_CHROME_PX = 292;
/** Kept between the replay's growth and whatever sits above Continue. */
export const REPLAY_SPARE_GAP_PX = 12;

/**
 * The replay's growth after one more measure (Joe, 3 Dec 2026: as big as the intro's demo box, Continue in place, never
 * smaller than today): the growth so far plus the empty space the results screen still leaves above Continue, less a
 * small gap, between 0 (today's size) and the intro demo box's height. `spare` is negative while the screen overflows,
 * so a growth that went too far comes back.
 */
export function replayGrowth(px: number, grow: number, spare: number, viewportH: number): number {
  const cap = Math.max(0, viewportH - INTRO_DEMO_CHROME_PX - px);
  return Math.max(0, Math.min(cap, Math.floor(grow + spare - REPLAY_SPARE_GAP_PX)));
}

/**
 * The empty space the results screen leaves above its footer (Continue): its empty spacer's height (the round results
 * table's flex-1 div), or where there is none (the two-player result) the footer's top less the lowest of the other
 * children and the screen's own row gap; less any overflow of the page (a screen pushed taller than the window moves
 * Continue down). 0 when no footer is found.
 */
export function replaySpare(panel: Element): number {
  const doc = panel.ownerDocument;
  const view = doc.defaultView;
  const footer = (panel.closest("[data-skin]") ?? doc).querySelector("[data-room-footer]");
  const screen = footer?.parentElement;
  if (!footer || !screen || !view) return 0;
  let bottom = 0;
  let empty = 0;
  let spacers = 0;
  for (const child of Array.from(screen.children)) {
    if (child === footer) continue;
    const box = child.getBoundingClientRect();
    if (child.childElementCount === 0) {
      empty += box.height;
      spacers += 1;
    } else bottom = Math.max(bottom, box.bottom);
  }
  const gap = parseFloat(view.getComputedStyle(screen).rowGap) || 0;
  const free = spacers > 0 ? empty : footer.getBoundingClientRect().top - bottom - gap;
  const page = doc.scrollingElement;
  const overflow = page ? Math.max(0, page.scrollHeight - view.innerHeight) : 0;
  // What its slot already holds for it (RoundHighlight's ReplaySlot) is its own to grow into.
  const slot = panel.closest("[data-replay-slot]");
  const held = slot ? Math.max(0, slot.getBoundingClientRect().height - panel.getBoundingClientRect().height) : 0;
  return bottom > 0 ? free - overflow + held : 0;
}

/** Where the instant replay is: the winner's run at 1×, the deciding move at ½×, then their stored score. */
export type ReplayPhase = "play" | "slow" | "end";

export function replayPhaseAt(clip: HighlightClip, tick: number, ended: boolean): ReplayPhase {
  if (ended) return "end";
  return tick >= clip.slowFrom && tick < clip.slowTo ? "slow" : "play";
}

/** The run's progress through the clip (0–1) and the deciding move's share of the bar. */
export function replayBar(clip: HighlightClip, tick: number): { at: number; from: number; to: number } {
  const len = Math.max(1, clip.end - clip.start);
  const share = (t: number) => Math.max(0, Math.min(1, (t - clip.start) / len));
  return { at: share(tick), from: share(clip.slowFrom), to: share(clip.slowTo) };
}

/**
 * The instant replay's broadcast strip (stage 4 PR 4.6; display only, the world itself is the game's own renderer),
 * under the world at the panel's full width so it never covers the game or its own HUD: the REPLAY tag, the caption
 * ("Sam's run", "Deciding move" with ½×, then "Final score"), the corner bug on the right (the game, then the stored
 * score once the replay ends on it), and a thin progress bar marking the deciding move. Every number on it is the
 * server's stored score; nothing is counted on the phone.
 */
export function ReplayBroadcast({
  phase,
  game,
  name,
  score,
  bar,
}: {
  phase: ReplayPhase;
  game: string;
  name: string;
  score: number;
  bar: { at: number; from: number; to: number };
}) {
  const style = {
    "--rb-at": (phase === "end" ? 1 : bar.at).toFixed(4),
    "--rb-from": bar.from.toFixed(4),
    "--rb-to": bar.to.toFixed(4),
  } as CSSProperties;
  return (
    <div data-replay-broadcast={phase} className="replay-broadcast" style={style} aria-hidden="true">
      <span className="replay-broadcast-row">
        <LiveTag kind="replay" className="shrink-0" />
        {/* Never cut (Joe's no-"…" rule, 4 Dec 2026): the caption and the game shrink to 10 px, then take two lines. */}
        <FitText min={10} data-replay-line="" className="replay-broadcast-line">
          {phase === "slow" ? "Deciding move" : phase === "end" ? "Final score" : `${name}’s run`}
        </FitText>
        {phase === "slow" ? <span data-replay-slow className="replay-broadcast-slow">½×</span> : null}
        <span data-replay-bug className="replay-broadcast-bug">
          <FitText min={10} className="replay-broadcast-game">
            {game}
          </FitText>
          {phase === "end" ? <span className="replay-broadcast-score">{score}</span> : null}
        </span>
      </span>
      <span className="replay-broadcast-bar">
        <span className="replay-broadcast-mark" />
        <span className="replay-broadcast-fill" />
      </span>
    </div>
  );
}

/** Over the world for the hold only: the winner and their stored score ("Sam, 197"), the replay's last word. */
export function ReplayFinalCard({ name, score }: { name: string; score: number }) {
  return (
    <span data-replay-final className="replay-final" aria-hidden="true">
      {name}, {score}
    </span>
  );
}
