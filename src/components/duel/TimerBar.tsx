import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/motion";
import { fx } from "@/lib/fx";
import { useTimerLook } from "@/lib/gameFrame/headerStyle";
import { TIMER_FINAL_MS, timerStep } from "@/lib/gameFrame/timerColour";
import { stopWarning10, playCueSlot, playVoice, playWarningTick } from "@/lib/sound";
import "@/components/frame/timer.css";

interface TimerBarProps {
  msRemaining: number;
  totalMs: number;
  /** false while a puzzle is still being presented (for example sequence playback) */
  active: boolean;
  /**
   * The run ended before its clock ran out (an arcade crash, clear or finished course): the clock shows 0, but no
   * "Time's up" voice or cue plays and the last-ten cue stops (4 Dec 2026, the arcade finishes audit).
   */
  endedEarly?: boolean;
  /**
   * An arcade run ended by itself with time left (a crash, a lost last life, a finished course; the arcade clock's
   * `arcadeEndedEarly`): Joe's run-over sound plays once as it turns true (6 Dec 2026, N176), over the game's own ending sound.
   * Never for a puzzle's early finish, and never on a screen that mounts with the run already over.
   */
  runOver?: boolean;
}

/**
 * One shared, low-profile countdown for every live puzzle and arcade round.
 * Round music is never touched here: the room/practice round state owns it.
 */
export function TimerBar({ msRemaining, totalMs, active, endedEarly = false, runOver = false }: TimerBarProps) {
  const reduced = useReducedMotion();
  const lastTick = useRef(-1);
  // Battery (31 Oct 2026, display only): outside an arcade play screen (whose arena draws every frame
  // anyway) the ring steps once a second with the seconds shown, with no easing between the screen
  // clock's ticks, so a puzzle waiting for its next move draws about one frame a second, not 60.
  const root = useRef<HTMLDivElement | null>(null);
  const [smooth, setSmooth] = useState(false);
  useLayoutEffect(() => {
    setSmooth(!!root.current?.closest("[data-arcade-play]"));
  }, []);
  const limit = Math.max(1, totalMs);
  const remaining = Math.max(0, msRemaining);
  const seconds = Math.ceil(remaining / 1000);
  const progress = Math.max(0, Math.min(1, (smooth ? remaining : seconds * 1000) / limit));
  const finalTen = active && remaining > 0 && remaining <= 10_000;
  const warned10 = useRef(false);
  const wasOver = useRef<boolean | null>(null);
  useEffect(() => {
    if (wasOver.current === false && runOver) playCueSlot("moment.arcade.runOver");
    wasOver.current = runOver;
  }, [runOver]);
  const warnSecond = useRef<number | null>(null);
  useEffect(() => {
    // Round ended early (submit, all-active-submitted, arcade game over) or
    // the timer unmounted: cut the countdown cue immediately.
    if (!active || endedEarly) {
      stopWarning10();
      return;
    }
    // Fire exactly as the clock crosses 10.0 s; a player joining inside the
    // last 10 s starts the cue offset so it still ends at 0.
    if (remaining > 0 && remaining <= 10_000 && !warned10.current) {
      warned10.current = true;
      fx.onTimerWarning10((10_000 - remaining) / 1000);
    }
    // Ticks fire as the clock crosses each whole second (10–4 normal, 3–1 final);
    // the first reading (e.g. a rejoin) only arms them for the next second.
    if (warnSecond.current !== seconds) {
      const first = warnSecond.current === null;
      warnSecond.current = seconds;
      if (!first && remaining > 0) {
        if (seconds >= 4 && seconds <= 10) playWarningTick("warning_tick");
        else if (seconds >= 1 && seconds <= 3) playWarningTick("warning_tick_final");
      }
    }
    if (lastTick.current === seconds) return;
    lastTick.current = seconds;
    if (seconds === 5) fx.onTimerWarning5();
    if (seconds === 0) {
      fx.onTimeUp();
      playVoice("voice.timesUp");
    }
  }, [active, endedEarly, seconds, remaining]);
  useEffect(() => () => stopWarning10(), []);
  // The look is the player's game timer (Settings → Appearance; lib/gameFrame/headerStyle.ts), in the header or larger
  // in the arena's side panel (TimerLookContext). The sounds, warnings, role and spoken label are the same in every look.
  // Stage 2a PR 1 (29 Nov 2026): every look is colour only, no numbers, in the timer's five colours (lib/gameFrame/
  // timerColour.ts); the last ten seconds pulse the fill, and with reduced motion hold a steady red (components/frame/timer.css).
  const look = useTimerLook();
  const step = timerStep(remaining, limit);
  const fill = { transform: `scaleX(${progress})` };
  const label = `${seconds} seconds remaining`;
  // The hooks every look carries: look, place, step and (live, last ten seconds, motion allowed) the pulse.
  const pulse = finalTen && !reduced ? "" : undefined;
  const sliding = reduced || !smooth ? "" : " is-smooth";
  if (look.kind === "hybrid") {
    // Hybrid A with the red countdown (signed Dec 2026; docs/mockups/game-header-dec-2026/final/README.md): a 46 px ring that always
    // drains against the whole round (no refill at the colour change), the game's 28 px motif in its centre, and from 10,000 ms the
    // red seconds in the motif's place (the ceiling of the remaining seconds: 9,001 ms still reads 10, 1 ms reads 1; 0 at expiry while
    // mounted). Only the digit pulses (brightness, once a second; timer.css); never the arc. Paused, finished, at zero or under
    // reduced motion (the app's or the system's) the digit is steady. The digit and the ring are decorative: the one role="timer"
    // label above says the time, as before.
    const digits = remaining <= TIMER_FINAL_MS;
    const digitPulse = digits && active && !endedEarly && remaining > 0 && !reduced ? "" : undefined;
    return (
      <div ref={root} className="game-timer" data-timer-look="hybrid" data-timer-place={look.place} data-timer-step={step} data-timer-digits={digits ? seconds : undefined} aria-label={label} role="timer">
        <svg viewBox="0 0 46 46" className="game-timer-ring" aria-hidden="true">
          <circle cx="23" cy="23" r="21" className="timer-ring-track" />
          <circle
            cx="23"
            cy="23"
            r="21"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - progress * 100}
            transform="rotate(-90 23 23)"
            className={`timer-ring-fill${sliding}`}
            data-empty={progress <= 0 ? "" : undefined}
          />
        </svg>
        {digits ? (
          <span aria-hidden="true" data-countdown-digit="" data-timer-digit-pulse={digitPulse} className="game-timer-digit">
            {seconds}
          </span>
        ) : (
          <span aria-hidden="true" data-timer-motif="" className="game-timer-motif">
            {look.motif}
          </span>
        )}
      </div>
    );
  }
  if (look.kind === "groove") {
    // The framed game screen (24 Dec 2026): the same charge and colours, upright, filling the groove from its foot.
    return (
      <div ref={root} className="game-timer" data-timer-look="groove" data-timer-place={look.place} data-timer-step={step} data-timer-pulse={pulse} aria-label={label} role="timer">
        <span aria-hidden="true" className={`game-timer-groove-fill${sliding}`} style={{ transform: `scaleY(${progress})` }} />
      </div>
    );
  }
  if (look.kind === "bar") {
    return (
      <div ref={root} className="game-timer" data-timer-look="bar" data-timer-place={look.place} data-timer-step={step} data-timer-pulse={pulse} aria-label={label} role="timer">
        <span aria-hidden="true" className="game-timer-bar">
          <span className={`game-timer-bar-fill${sliding}`} style={fill} />
        </span>
      </div>
    );
  }
  if (look.kind === "chip") {
    return (
      <div ref={root} className="game-timer" data-timer-look="chip" data-timer-place={look.place} data-timer-step={step} data-timer-pulse={pulse} aria-label={label} role="timer">
        <span aria-hidden="true" className={`game-timer-chip-fill${sliding}`} style={fill} />
      </div>
    );
  }
  return (
    <div ref={root} className="game-timer" data-timer-look="ring" data-timer-place={look.place} data-timer-step={step} data-timer-pulse={pulse} aria-label={label} role="timer">
      <svg viewBox="0 0 48 48" className="game-timer-ring" aria-hidden="true">
        <circle cx="24" cy="24" r="22" className="timer-ring-track" />
        <circle
          cx="24"
          cy="24"
          r="22"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - progress * 100}
          transform="rotate(-90 24 24)"
          className={`timer-ring-fill${sliding}`}
        />
      </svg>
    </div>
  );
}
