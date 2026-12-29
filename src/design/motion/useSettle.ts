import { useMomentEnter } from "@/components/fx/useMomentEnter";

/**
 * A list, or a screen's sections, settling in: spread on the parent, `<ul {...useSettle()}>`. Its children arrive 20 ms
 * apart and are all in place within 240 ms (motion.css). `fade` for a list that measures its rows to slide them.
 *
 * Built on useMomentEnter, so it is off exactly where that is (celebrations off, reduced effects, Battery saver). A child
 * marked `data-motion-still`, and the room's footer, are whole from the first frame: mark the button a player wants.
 */
export function useSettle(kind: "rise" | "fade" = "rise"): {
  "data-motion-settle"?: "";
  "data-moment-enter"?: "rise" | "fade";
} {
  const enter = useMomentEnter(kind);
  return enter["data-moment-enter"] ? { "data-motion-settle": "", ...enter } : {};
}
