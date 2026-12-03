import { useEffect, useRef } from "react";
import { serverNow } from "@/lib/duel/clock";
import {
  WINNER_REVEAL_MS,
  WINNER_ROLL_END_MS,
  WINNER_ROLL_MS,
  WINNER_VOICE_MS,
  winnerRevealFrame,
} from "@/lib/duel/startPresentation";
import { WINNER_SPEC } from "@/lib/fx/roomMoments";
import { playSound, playVoice, stopMusicExcept, stopSound } from "@/lib/sound";
import { prefersReducedMotion } from "@/lib/motion";
import { RoomMomentFx } from "./RoomMomentFx";
import { haptic } from "@/lib/haptics";
import { useShowPrepareOn } from "@/components/moments/show";
import { WinnerSceneView, sceneSkipped, type WinnerSceneProps } from "@/components/moments/show/WinnerScene";

/** Shared-clock cue: skipped entirely when the player arrives after its start time. */
function schedule(startedAt: number, atMs: number, run: () => void): (() => void) | undefined {
  if (serverNow() - startedAt >= atMs) return;
  let timer: ReturnType<typeof setTimeout>;
  const tick = () => {
    const remaining = startedAt + atMs - serverNow();
    if (remaining > 0) timer = setTimeout(tick, remaining);
    else if (serverNow() - startedAt < WINNER_REVEAL_MS) run();
  };
  timer = setTimeout(tick, Math.max(0, startedAt + atMs - serverNow()));
  return () => clearTimeout(timer);
}

/**
 * The winner reveal (stage 8 PR 3; Joe's plan v5, names last): with the room's moments on, one continuous scene
 * (WinnerScene below); with them off, today's "And the winner is…" exactly, held for the scene's length. Either way the
 * haptics are the plan's: every phone a light tick as 3rd lands and as each name drops; the winner's phone `celebrate`
 * alone as their own name drops. Never for the bottom rows, a skip or a finished room opened later.
 */
export function WinnerReveal({ startedAt, scene }: { startedAt: number; scene?: WinnerSceneProps }) {
  const on = useShowPrepareOn() && !!scene && scene.rows.length >= 2;
  useSceneHaptics(startedAt, scene ?? null);
  if (on) return <WinnerSceneView startedAt={startedAt} {...scene!} />;
  return <ClassicReveal startedAt={startedAt} />;
}

/** The plan's haptics, on the shared clock (a landing already passed on arrival makes none). */
function useSceneHaptics(startedAt: number, scene: WinnerSceneProps | null) {
  const plan = scene?.plan ?? null;
  const winner = !!scene && scene.rows[0]?.slot === scene.mySlot;
  useEffect(() => {
    if (!plan) return;
    const landings: { at: number; pattern: "tick" | "celebrate" }[] = [];
    if (!plan.two) landings.push({ at: plan.third + 340, pattern: "tick" });
    landings.push({ at: plan.winnerName, pattern: winner ? "celebrate" : "tick" });
    landings.push({ at: plan.secondName, pattern: "tick" });
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const { at, pattern } of landings) {
      const wait = startedAt + at - serverNow();
      if (wait < 0) continue;
      timers.push(setTimeout(() => {
        if (!sceneSkipped(startedAt)) haptic(pattern);
      }, wait));
    }
    return () => timers.forEach(clearTimeout);
  }, [startedAt, plan, winner]);
}

/** No shell, controls or local clock: refresh resumes the shared frame. */
function ClassicReveal({ startedAt }: { startedAt: number }) {
  const text = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    stopMusicExcept("music_winner", 0);
    const cancels = [
      schedule(startedAt, WINNER_VOICE_MS, () => playVoice("winnerIs")),
      schedule(startedAt, WINNER_ROLL_MS, () => playSound("winner_drumroll")),
    ];
    // The roll never runs into the held silence before the cut.
    let cut: ReturnType<typeof setTimeout> | undefined;
    const untilEnd = startedAt + WINNER_ROLL_END_MS - serverNow();
    if (untilEnd > 0) cut = setTimeout(() => stopSound("winner_drumroll"), untilEnd);
    else stopSound("winner_drumroll");
    return () => {
      cancels.forEach((cancel) => cancel?.());
      if (cut) clearTimeout(cut);
      stopSound("winner_drumroll");
    };
  }, [startedAt]);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    root.classList.add("duel-start-lock");
    body.classList.add("duel-start-lock");
    window.scrollTo(0, 0);
    let frame = 0;
    const reduced = prefersReducedMotion();
    const paint = () => {
      const elapsed = serverNow() - startedAt;
      const state = winnerRevealFrame(elapsed, reduced);
      if (text.current) {
        text.current.style.opacity = String(state.opacity);
        text.current.style.transform = `scale(${state.scale})`;
        text.current.style.textShadow =
          state.glow > 0
            ? `0 0 ${Math.round(24 * state.glow)}px rgba(245, 184, 46, ${state.glow.toFixed(2)})`
            : "none";
      }
      // Nothing changes after the roll ends (full opacity, no pulse): the loop stops there.
      if (elapsed < WINNER_ROLL_END_MS) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("duel-start-lock");
      body.classList.remove("duel-start-lock");
    };
  }, [startedAt]);

  return (
    <div className="duel-start-screen" aria-label="Winner reveal">
      <RoomMomentFx spec={WINNER_SPEC} startedAt={startedAt} />
      <h1 ref={text} className="winner-reveal-text">
        And the winner is…
      </h1>
    </div>
  );
}
