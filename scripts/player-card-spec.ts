/** A harness page's cards (player-card-lib.tsx, player-card-client.tsx): plain data, so the page can carry it as JSON. */
import type { CardPlayer } from "../src/design/identity/card";

export type CardSpec =
  | { kind: "full"; player: CardPlayer; width: number }
  | { kind: "mini"; player: CardPlayer; height: number; blank?: boolean; landing?: boolean }
  | { kind: "chip"; player: CardPlayer; width: number; signature?: boolean }
  | { kind: "disc"; player: CardPlayer; size: number }
  | { kind: "band"; player: CardPlayer; width: number; height?: number }
  | { kind: "html"; html: string; className?: string }
  | { kind: "group"; className: string; items: CardSpec[] };
