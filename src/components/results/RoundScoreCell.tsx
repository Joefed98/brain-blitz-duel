import { LiveWord } from "@/design/components";
import { AnimatedScore } from "@/components/duel/AnimatedScore";
import { TIERS, topTier } from "@/lib/results/tiers";

import "./results.css";

/**
 * A round's score in a results row (stage 4 PR 4.4; shared with stage 8): the tier's bolts, one lit for each tier the
 * stored score reached (Charged 150 … Lightning 200), then the number. Gold means you (DESIGN.md hard rule 4): only
 * my own row's bolts and word are gold, and only my word arrives as a LiveWord; everyone else's sit in grey.
 */
export function RoundScoreCell({
  score,
  mine,
  className,
}: {
  score: number;
  mine: boolean;
  className?: string;
}) {
  return (
    <span data-round-score-cell="" className={`round-score-cell ${className ?? ""}`}>
      <TierBolts score={score} mine={mine} />
      <AnimatedScore value={score} className="jz-score rs-total round-score-number tabular-nums" />
    </span>
  );
}

/** The four bolts; the lit ones are the tiers reached. Decorative: the word and the number carry the meaning. */
export function TierBolts({ score, mine }: { score: number; mine: boolean }) {
  const lit = TIERS.filter((t) => score >= t.at).length;
  return (
    <span data-tier-bolts={lit} data-mine={mine ? "" : undefined} className="tier-bolts" aria-hidden="true">
      {TIERS.map((t, i) => (
        <i key={t.at} data-on={i < lit ? "" : undefined} />
      ))}
    </span>
  );
}

/**
 * The tier word on a row of 150 or more: mine in gold with the living treatment (LiveWord, `play` false for a screen
 * that is only being redrawn), anyone else's in plain grey text. Nothing below 150.
 */
export function RoundTierWord({ score, mine, play = true }: { score: number; mine: boolean; play?: boolean }) {
  const tier = topTier(score);
  if (!tier) return null;
  if (!mine) {
    return (
      <span data-tier-word={tier.word} className="round-tier-word">
        {tier.word}
      </span>
    );
  }
  return (
    <span data-tier-word={tier.word} data-mine="" className="round-tier-word">
      <LiveWord text={tier.word} strength={tier.strength} crackle={tier.crackle} play={play} seed={score} />
    </span>
  );
}
