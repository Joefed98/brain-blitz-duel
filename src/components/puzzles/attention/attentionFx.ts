/**
 * The Attention overhaul's moments (stage 2, 15 Nov 2026; docs/design/attention-overhaul.md "Effects"): presentation
 * only. Restraint: every moment confirms a tap on the piece that was tapped, with a small, quiet sound; one proper moment
 * at the end. Movement goes through the shared effects kit (`gameFx`, src/lib/fx/kit.ts), which handles reduced motion,
 * the calm and lite variants and haptics; sounds go through each moment's own slot (src/lib/fx/manifest.ts), which
 * plays the library sound named here until Joe's recording is set (docs/sound-cues/attention-elevenlabs.md).
 * Nothing here reads or writes an answer, a clock or a score.
 */
import { demoHushed, playSlotOr } from "@/lib/sound";
import type { SoundId } from "@/lib/fx/manifest";

/** Each new slot and the library sound it plays until its own file lands. */
export const ATTENTION_SOUND_FALLBACKS = {
  "countup.mark": "tick",
  "countup.unmark": "tick",
  "countup.key": "tick",
  "countup.trayOut": "move",
  "countup.revealTick": "tick",
  "countup.soClose": "lock",
  "symscan.gridClear": "symscan.takeoff",
  "symscan.cleanGrid": "stage_complete",
  "symscan.missed": "tick",
  "spotdiff.found": "correct",
  "spotdiff.miss": "wrong",
  "spotdiff.hidden": "stage_complete",
  "spotdiff.pictureOut": "spotdiff.nextPicture",
  "maze.step": "move",
  "maze.bump": "wrong",
  "maze.back": "tick",
  "maze.deadEnd": "lock",
  "bomb.step": "tick",
  "bomb.press": "lock",
  "bomb.instant": "pz_bomb_explode",
  "pairmatch.flip": "move",
  "pairmatch.match": "correct",
  "pairmatch.miss": "wrong",
  "pairmatch.gold": "pairmatch.cardWave",
  // The Attention redesign (14 Dec 2026, docs/sound-cues/attention-redesign.md).
  "pairmatch.turnOver": "pairmatch.flip",
  "maze.gateShut": "maze.bump",
  "maze.gatePass": "tick",
  "bomb.clueDone": "tick",
  "bomb.caseSafe": "bomb.solve",
  "bomb.blast": "pz_bomb_explode",
} as const satisfies Record<string, SoundId>;

export type AttentionSound = keyof typeof ATTENTION_SOUND_FALLBACKS;

/**
 * Plays a moment's own sound (or its library stand-in) quietly. `rate` pitches it (a junction step a little higher, a
 * count tick rising); `volume` keeps the routine taps soft. Silent in a hushed intro demo.
 */
export function attnSound(slot: AttentionSound, { rate = 1, volume = 0.7 }: { rate?: number; volume?: number } = {}): void {
  if (demoHushed()) return;
  playSlotOr(slot as SoundId, ATTENTION_SOUND_FALLBACKS[slot] as SoundId, volume, rate, true);
}

/**
 * The frame's board light under an Attention game's own finish (the Attention redesign, 14 Dec 2026): Joe's frame rule
 * is that a win lights the board with a glow round it and a loss dims it under a red edge. A game's own finish
 * (useBoardFinish) replaces the frame's default, so the redesigned games lay the same layer (puzzle-frame.css's
 * `[data-board-finish-fx]`) over the board as well as playing their own moment. Display only.
 */
export function lightBoardFinish(ctx: { kind: "win" | "loss"; reduced: boolean; board: { left: number; top: number; width: number; height: number } | null }): void {
  if (typeof document === "undefined" || !ctx.board) return;
  const region = document.querySelector<HTMLElement>("[data-round-layout] [data-game-region]");
  if (!region) return;
  const r = region.getBoundingClientRect();
  region.querySelector("[data-board-finish-fx]")?.remove();
  const fx = document.createElement("div");
  fx.setAttribute("data-board-finish-fx", ctx.kind);
  fx.setAttribute("aria-hidden", "true");
  if (ctx.reduced) fx.setAttribute("data-reduced", "");
  fx.style.left = `${ctx.board.left - r.left}px`;
  fx.style.top = `${ctx.board.top - r.top}px`;
  fx.style.width = `${ctx.board.width}px`;
  fx.style.height = `${ctx.board.height}px`;
  const lit = document.createElement("b");
  lit.appendChild(document.createElement("i"));
  fx.appendChild(lit);
  region.appendChild(fx);
  // The game's own finish may re-lay the board (its figure or pills change, and the frame re-centres it): the layer
  // follows the tray once that has settled.
  const follow = (left: number) => {
    if (!fx.isConnected) return;
    const tray = region.querySelector<HTMLElement>("[data-game-tray][data-placed]");
    if (tray) {
      const b = tray.getBoundingClientRect();
      const rr = region.getBoundingClientRect();
      fx.style.left = `${b.left - rr.left}px`;
      fx.style.top = `${b.top - rr.top}px`;
      fx.style.width = `${b.width}px`;
      fx.style.height = `${b.height}px`;
    }
    if (left > 0) requestAnimationFrame(() => follow(left - 1));
  };
  requestAnimationFrame(() => follow(150));
}
