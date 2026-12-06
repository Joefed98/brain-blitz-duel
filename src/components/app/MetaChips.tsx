import type { HTMLAttributes, ReactNode } from "react";
import { Chip } from "@/design/components";

/**
 * Two or three short facts in a header as quiet status chips (copy pass, 7 Nov 2026; DESIGN.md section 3, text
 * emphasis rule 5: no " · " separators). The row's accessible name reads the facts with commas. `lead` (stage 12) is a
 * decorative piece before the chips, such as the round's game motif, inside the chips' own height.
 */
export function MetaChips({ facts, lead, className, ...rest }: { facts: readonly string[]; lead?: ReactNode } & Omit<HTMLAttributes<HTMLSpanElement>, "children">) {
  const shown = facts.filter(Boolean);
  return (
    <span role="group" aria-label={shown.join(", ")} className={`jz-facts${className ? ` ${className}` : ""}`} {...rest}>
      {lead}
      {shown.map((fact, i) => (
        <Chip key={`${i}-${fact}`} variant="status" label={fact} aria-hidden="true" />
      ))}
    </span>
  );
}
