import { stakesParts, stakesText, type Stakes } from "@/lib/live/stakes";

import "./stakesLine.css";

/**
 * The final round's stakes line (stage 3 PR 3; rules in src/lib/live/stakes.ts). One line under the final round's title and
 * over its intro's 3-2-1, out of the flow (placed against the title block and the countdown), so neither moves nor shrinks.
 * Motion (Joe, 30 Nov 2026: classy and weighty): it arrives, a band of light runs once along the fine
 * gold rule under it and the gold number takes one soft pulse, then it settles still. Transforms and opacity only, every
 * keyframe ending visible (the light runs off the rule's clipped end at full opacity). Reduced motion: a plain fade.
 * The round title and the 3-2-1 stay dark in the light theme, so the line takes the dark values (`data-skin-off`, the
 * design system's scope for that), never the light theme's dark ink. Display only.
 */
export function StakesLine({ stakes, place }: { stakes: Stakes; place: "title" | "intro" }) {
  return (
    <div data-stakes={stakes.kind} data-stakes-place={place} className="stakes-line" data-skin-off="" role="note" aria-label={stakesText(stakes)}>
      <span aria-hidden="true" className="stakes-words">
        {stakesParts(stakes).map((part, i) =>
          part.gold ? (
            <b key={i} className="stakes-number">
              {part.text}
            </b>
          ) : (
            <span key={i}>{part.text}</span>
          ),
        )}
      </span>
      <span aria-hidden="true" className="stakes-rule">
        <span className="stakes-light" />
      </span>
    </div>
  );
}
