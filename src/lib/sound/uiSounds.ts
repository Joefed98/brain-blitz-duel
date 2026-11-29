/**
 * The UI sounds (Lane D, stage 11, 29 Nov 2026; docs/sound-cues/ui-sounds.md): a very short, quiet sound for a
 * completed tap on app chrome. Five slots (manifest `shared.ui.*`, files public/sounds/shared.ui.*.mp3, placeholders
 * Joe replaces; the brief is docs/sound-cues/joe-sound-list.md):
 *
 *   tap      a button, link, tab, chip or row
 *   on / off a switch (role="switch" or "checkbox"), by the state the tap moves it to (a chip or segment that is
 *            only selected, aria-pressed, is a tap: re-tapping the chosen one changes nothing)
 *   confirm  a gold button (the one that plays or commits: Create a room, Ready, Play)
 *   error    a refusal; played by `playUiSound("error")` (the error Toast), never from a tap
 *
 * The rules, so the sound never gets in the way:
 *  - The same targets as the press haptic (`pressTarget`, src/lib/pressFeel.ts): app and game chrome, never inside
 *    game art or a game's play area, never a disabled control; only a pointer tap (a click from the keyboard or a
 *    script, `detail` 0, is silent).
 *  - Never doubled: the sound is decided just after the press has been handled (a `setTimeout(0)`, a few ms), and is
 *    dropped if any other effect started meanwhile (a sheet's own open sound, Ready's `lock`, a game's cue):
 *    `effectStartedSince` in src/lib/sound.ts. Anything that has its own sound keeps it alone.
 *  - `data-no-ui-sound` on an element or an ancestor opts a control out.
 *  - Mute, the sound-effects volume and the demo hush apply as to any effect (playCueSlot → playSound). A slot not
 *    decoded yet stays silent and is fetched (they are in the `core` group, loaded by the first tap).
 * Installed once by `installSoundCueBridge` (src/lib/sound.ts), which the root route already calls.
 */
import { pressTarget } from "../pressFeel";
import { effectNow, effectStartedSince, playCueSlot } from "../sound";

export type UiSoundKind = "tap" | "on" | "off" | "confirm" | "error";

export const UI_SOUND_SLOTS: Record<UiSoundKind, string> = {
  tap: "shared.ui.tap",
  on: "shared.ui.on",
  off: "shared.ui.off",
  confirm: "shared.ui.confirm",
  error: "shared.ui.error",
};

/** A control the player opted out (data-no-ui-sound). */
const OPT_OUT = "[data-no-ui-sound]";

/**
 * Which sound a tap on this chrome control makes, or null for none. Pure (reads attributes only), called at the
 * click's capture phase, before the control changes its own state.
 */
export function uiSoundKind(el: Element): Exclude<UiSoundKind, "error"> | null {
  if (el.closest(OPT_OUT)) return null;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "checkbox") {
    // The state it is moving to: a switch that reads on is about to go off.
    return el.getAttribute("aria-checked") === "true" ? "off" : "on";
  }
  if (el.getAttribute("data-variant") === "gold") return "confirm";
  return "tap";
}

let player: (kind: UiSoundKind) => void = (kind) => {
  playCueSlot(UI_SOUND_SLOTS[kind]);
};

/** Plays one UI sound now (the error Toast's, or a screen's own). Silent when sound is off, muted or not decoded yet. */
export function playUiSound(kind: UiSoundKind): void {
  player(kind);
}

/** Checks only: stand in for the player (null puts the real one back). */
export function setUiSoundPlayer(next: ((kind: UiSoundKind) => void) | null): void {
  player =
    next ??
    ((kind) => {
      playCueSlot(UI_SOUND_SLOTS[kind]);
    });
}

let installed = false;

/** Listens once on the document (capture, passive): a pointer tap on chrome plays its UI sound unless something else sounded. */
export function installUiSounds(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener(
    "click",
    (event) => {
      // detail 0: a click from the keyboard (Enter, Space) or a script, not a tap.
      if (event.detail === 0) return;
      const el = pressTarget(event.target);
      if (!el) return;
      const kind = uiSoundKind(el);
      if (!kind) return;
      const since = effectNow();
      // After this press has been handled: any sound it caused has started by then.
      setTimeout(() => {
        if (!effectStartedSince(since)) playUiSound(kind);
      }, 0);
    },
    { capture: true, passive: true },
  );
}
