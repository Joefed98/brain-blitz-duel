import { completeFx, fx, visualFx } from "./index";
import { haptic } from "@/lib/haptics";
import { momentFrame } from "./momentCues";
import { signatureArcadeRunOver } from "./signature";
import { BAND_SPECS } from "@/lib/arcade/bandParts";
import { setBandSpecs } from "@/lib/arcade/bandSpecsRef";
import { isFeelPilot } from "@/lib/feel/pilot";
import { noteRunEnd } from "@/lib/feel/runEnd";
import { comboFrame } from "@/lib/feel/combo";
import { installChargeHaptics, tenseFrame } from "@/lib/feel/feelHaptics";
import { overchargeFrame } from "@/lib/feel/overcharge";

// The signature beat's band table (bandSpecsRef.ts, speed fix F1): set here, where arcade runs end, explicitly.
setBandSpecs(BAND_SPECS);

/** HUD-only observer, called after a frame advances. Does not inspect inputs or score. */
export function arcadeFeedback(
  options: {
    /** The game's PuzzleType id: fires its success-effect cues (momentCues.ts). */
    game?: string;
    combo?: boolean;
    /** The game's own completion cue when it fires on this run's last frame (completeFx), else null. */
    completeCue?: (state: object) => string | null;
  } = {},
) {
  const comboCue = options.combo !== false;
  // The charge ramp on the combo's top milestones (the game-feel pilot; installed once).
  if (options.game && isFeelPilot(options.game)) installChargeHaptics();
  let previousCombo = 0;
  let previousCascades = 0;
  let finished = false;
  // A finish cue may fire a frame or two before the sim reports the run over.
  let finishCueTick = -Infinity;
  return (state: object, over: boolean) => {
    // Test hook (scripts/arcade-play-check.ts): headless runs observe each drawn frame's
    // sim state here. Unset in the app, so this is one property read per frame.
    (globalThis as { __arcadeProbe?: (state: object, over: boolean) => void }).__arcadeProbe?.(state, over);
    // Success-effect cues first: a cue with a file may stand in for the generic combo or complete sound.
    const quiet = options.game ? momentFrame(options.game, state as { tick: number }) : null;
    // The game-feel pilot (lane C): the combo the milestone callouts and the charging frame follow (lib/feel/combo.ts).
    if (options.game && isFeelPilot(options.game)) {
      comboFrame(options.game, state, over);
      // The heartbeat on a tense run's last life (lib/feel/feelHaptics.ts).
      tenseFrame(options.game, state, over);
    }
    // Overcharge (set 2): its build-up, window and end, on a game dealt on its Overcharge stamp (lib/feel/overcharge.ts;
    // stage 12 O1: every game, not only the feel pilot's, so Meteor, Blockzone, Hover, Fission and Wavefront show it too;
    // a state with no window does nothing).
    if (options.game) overchargeFrame(options.game, state, over);
    const tick = (state as { tick?: number }).tick ?? 0;
    if (quiet?.has("complete")) finishCueTick = tick;
    const s = state as Record<string, unknown>;
    const number = (key: string) => typeof s[key] === "number" ? s[key] as number : 0;
    const combo = number("combo") || (number("comboLive") ? 1 + number("streak") : 0);
    const onCombo = (value: number) => (quiet?.has("combo") ? visualFx("onCombo", value) : fx.onCombo(value));
    if (comboCue && combo > previousCombo && combo > 1) onCombo(combo);
    const cascades = number("cascades");
    // `combo: false` leaves the generic combo sound out here too (Gemstone's chime climbs with the cascade); the pop still shows.
    if (cascades > previousCascades) {
      const value = cascades - previousCascades + 1;
      if (comboCue) onCombo(value);
      else visualFx("onCombo", value);
    }
    if (over && !finished) {
      finished = true;
      // Complete means the run ended, not a claim of perfect server correctness.
      // A game whose own completion cue fires now leaves out the generic sound once that cue has a file.
      const ownCue = options.completeCue?.(state) ?? null;
      if (tick - finishCueTick <= 60) visualFx("onComplete");
      else if (ownCue) completeFx(ownCue);
      else fx.onComplete();
      // The game-feel pilot (lane C): the run's end is the one moment the picture may hold (lib/feel/runEnd.ts).
      if (options.game && isFeelPilot(options.game)) noteRunEnd(options.game);
      // The shared signature beat: arcade finish reached, or an open run of 120+.
      signatureArcadeRunOver(state);
      // Haptics (lib/haptics.ts): the round's buzzer (only on a live board; a life lost just before plays once).
      haptic("impact", { inGame: true });
    }
    previousCombo = combo;
    previousCascades = cascades;
  };
}