import type { CSSProperties } from "react";

/**
 * GoldRule (stage 8 PR 1): the fine gold hairline every show moment shares (the versus screen's rule between the two
 * cards, the lineup's rule under the room line, the close finish's line under both totals). It draws out from its
 * centre over 280 ms (SHOW_RULE_MS) after `delayMs`; under reduced motion it only fades in. Decorative.
 *
 * `play` false draws it at rest (a reopened screen). Its parent places it; it fills its width.
 */
export type GoldRuleProps = {
  delayMs?: number;
  play?: boolean;
  className?: string;
  /** Placement only (left, top, width): the rule's own look stays in show.css. */
  style?: CSSProperties;
};

export function GoldRule({ delayMs = 0, play = true, className, style }: GoldRuleProps) {
  return (
    <div
      aria-hidden="true"
      data-jz="gold-rule"
      data-play={play ? "" : undefined}
      className={`jz-gold-rule${className ? ` ${className}` : ""}`}
      style={{ ...style, "--show-delay": `${delayMs}ms` } as CSSProperties}
    />
  );
}
