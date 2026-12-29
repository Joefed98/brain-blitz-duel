import { useLayoutEffect, useRef, useState, type RefObject } from "react";

import { playSheetExit } from "../components/sheetExit";

import { motionOn } from "./motionOn";

/**
 * A plain dialog (a scrim element holding its panel, mounted only while open) arriving and leaving as the bottom sheets do:
 * up from the bottom of the screen, and back down. Spread on the scrim: `<div {...useDialogMotion("rise")} className="fixed inset-0 …">`.
 *
 *  - `rise`: a panel at the bottom of the screen; `middle`: one that stops higher up, so it has further to come.
 *  - It takes taps from its first frame. As it unmounts, the sheets' own closing copy (sheetExit.ts: inert, unmarked, hidden
 *    from screen readers) plays the way out, so the caller closes it at once as before.
 */
export function useDialogMotion(kind: "rise" | "middle"): {
  ref: RefObject<HTMLDivElement | null>;
  "data-motion"?: "rise";
  "data-motion-from"?: "middle";
} {
  const ref = useRef<HTMLDivElement>(null);
  const [on] = useState(motionOn);
  useLayoutEffect(
    () => () => {
      if (!motionOn()) return;
      for (const copy of playSheetExit(ref.current, null)) {
        copy.dataset["motion"] = "sink";
        if (kind === "middle") copy.dataset["motionFrom"] = "middle";
      }
    },
    [kind],
  );
  if (!on) return { ref };
  return {
    ref,
    "data-motion": "rise",
    ...(kind === "middle" ? { "data-motion-from": "middle" as const } : {}),
  };
}
