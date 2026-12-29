import type { ReactNode } from "react";

import { Icon } from "@/design/components";

/** A section heading's way onward on the tab pages (24 Dec 2026): a cyan word or count and its chevron, 44 px tall. */
export function MoreLink({ children, onClick, label, ...data }: { children: ReactNode; onClick: () => void; label?: string } & Record<`data-${string}`, string | number | undefined>) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="jz-more-link press" {...data}>
      <span>{children}</span>
      <Icon name="chevron-right" size={18} />
    </button>
  );
}
