/** A harness page's cards (player-card-lib.tsx, player-card-client.tsx): plain data, so the page can carry it as JSON. */
import type { CardPlayer } from "../src/design/identity/card";

export type CardSpec =
  | { kind: "full"; player: CardPlayer; width: number }
  | { kind: "mini"; player: CardPlayer; height: number; blank?: boolean; landing?: boolean }
  | { kind: "chip"; player: CardPlayer; width: number; signature?: boolean }
  | { kind: "disc"; player: CardPlayer; size: number }
  | { kind: "band"; player: CardPlayer; width: number; height?: number }
  // Stage 6 PR 9 (stage 8's hand-off): a card fitted to a box, and the same card painted on a canvas (paintCard). The
  // canvas is the box plus `margin` px each side, so a check can see anything painted outside it; `scale` is its pixels
  // per CSS px (the share canvas paints at 1080 wide).
  | { kind: "box"; player: CardPlayer; width: number; height: number; size?: "full" | "mini"; blank?: boolean; id?: string }
  | { kind: "paint"; player: CardPlayer; width: number; height: number; size?: "full" | "mini"; blank?: boolean; scale?: number; margin?: number; id?: string }
  /** The full card as it opens (stage 6 PR 8: OpenedCard, its sounds off). */
  | { kind: "opened"; player: CardPlayer; width: number }
  | { kind: "html"; html: string; className?: string }
  | { kind: "group"; className: string; items: CardSpec[] };
