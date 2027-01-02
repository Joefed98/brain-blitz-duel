import type { ReactNode } from "react";

import { FitText } from "@/components/app/FitText";

import { Button } from "./Button";
import { Icon } from "./Icon";

/**
 * The one page header (one style, 2 Jan 2027; DESIGN.md section 5): Back, the title on the left in the Title role, and one
 * quiet thing on the right (a count, a date, an icon button). Every page that isn't a tab has it; a tab's own header is
 * AppHeader. `quiet` is for a page whose own headline stands under it (signing in, an event): the title is then a small
 * label beside Back and not the page's heading.
 */
export function PageHead({
  title,
  onBack,
  backLabel = "Back",
  right,
  quiet = false,
  className,
  data,
  backData,
}: {
  title?: string;
  /** No Back where the page is a column beside others (Settings on a computer). */
  onBack?: (() => void) | undefined;
  backLabel?: string;
  /** Text is drawn as the quiet note; anything else as given. */
  right?: ReactNode;
  quiet?: boolean;
  className?: string;
  data?: Record<`data-${string}`, string>;
  backData?: Record<`data-${string}`, string>;
}) {
  return (
    <header data-jz="page-head" data-quiet={quiet ? "" : undefined} className={`jz-page-head${className ? ` ${className}` : ""}`} {...data}>
      {onBack ? (
        <Button variant="icon" aria-label={backLabel} onClick={onBack} {...backData}>
          <Icon name="back" size={22} />
        </Button>
      ) : null}
      {title ? (
        <FitText as={quiet ? "p" : "h1"} className="jz-page-head-title" {...(quiet ? {} : { "data-page-title": "" })}>
          {title}
        </FitText>
      ) : (
        <span className="jz-page-head-title" />
      )}
      {typeof right === "string" ? <FitText className="jz-page-head-note">{right}</FitText> : (right ?? null)}
    </header>
  );
}
