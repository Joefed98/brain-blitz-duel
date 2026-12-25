import { useEffect, useRef, useState } from "react";

import {
  BOLT_FACE_SHIFT,
  DIAL,
  DIAL_INNER_R,
  DIAL_MAJOR,
  DIAL_MAJOR_W,
  DIAL_MINOR,
  DIAL_MINOR_W,
  DIAL_RING_R,
  DIAL_RING_W,
  DIAL_SPARKS,
} from "@/components/brand/boltDial";
import { LOGO_BOX, LOGO_PATHS } from "@/components/brand/logoGeometry";
import { WELCOME_PENDING_ATTR } from "@/lib/firstOpen";
import { logoChargeSound, noteLogoCharged } from "@/lib/fx/celebrations";
import { LOGO_SOUND_AT_MS, playBrandLogo } from "@/lib/sound/brand";

/**
 * The opening (phase 2 step 1, 14 Nov 2026; P1, 21 Nov 2026; the front door signed by Joe, Dec 2026; the icon's navy, 25 Dec 2026):
 * on the launch image's own navy, which settles into the app's black as the bolt charges, the slim bolt fills from its foot inside a dial while a cyan arc runs round it, shakes harder as it
 * charges, sparks off its tips, then shrinks into the player's avatar as Home fades up in place. Under Reduce motion it
 * stands still, fills in four steps and cross-fades. The signed clip is the picture; its 1.3 s is not: the opening plays
 * over the load the app already has and gives way at exactly the moment the earlier launch screen did (SPLASH_MIN_MS from
 * the page's start or when the app has started, whichever is later, then SPLASH_FADE_MS), so it never makes Home later.
 * Over Home it holds until Home's Play has a game behind it (24 Dec 2026; at most SPLASH_READY_WAIT_MS more).
 *
 * It is drawn with the server-rendered page and moved by the browser alone (CSS, transforms and opacity: nav.css), so it
 * runs smoothly while the app's code is still starting. The app only ends it: a charge that is still short of full then
 * is hurried so the bolt is always full before it leaves; on a slow start the full bolt waits, sparking. It lets taps
 * through from the moment it starts leaving. The charge's sound (`shared.celebrate.logoCharge`) plays only where sound is
 * already unlocked (a re-open); a cold open is silent, since phones block sound before the first tap.
 *
 * In a browser run by automation (the checks) it goes the moment the app has started, as before, unless the page
 * sets `window.__DUELZ_ALLOW_SPLASH__` (as practice packs and the first open do), so no check waits on it.
 */
export const SPLASH_MIN_MS = 900;
export const SPLASH_FADE_MS = 200;
/** The charge's length from the first paint: the arc's full turn (nav.css `--launch-charge`). */
export const SPLASH_CHARGE_MS = 680;
/** The longest it stays past that for Home's first card (its Play button) to have something to play. */
export const SPLASH_READY_WAIT_MS = 2500;
/** Home's first card while it can't be played yet (PlayerBanner.tsx). */
const NOT_READY = '[data-hp-banner="pending"]';

/** A browser under automation, unless a check's page allows the splash (never readable in a production build). */
function automated(): boolean {
  try {
    if (typeof navigator === "undefined" || navigator.webdriver !== true) return false;
    if (import.meta.env.PROD) return true;
    return !(window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_SPLASH__"];
  } catch {
    return false;
  }
}

/** The charge's own animations still running (none in a browser without the API, nor under Reduce motion's steps once done). */
function chargeAnimations(root: HTMLElement | null): Animation[] {
  try {
    return (root?.getAnimations?.({ subtree: true }) ?? []).filter((a) => /^jz-launch-(sweep|unsweep|rise|sink|step|settle)/.test((a as CSSAnimation).animationName ?? ""));
  } catch {
    return [];
  }
}

/**
 * Hurries a charge that would not be full by the time the opening leaves (it never waits for one). The navy is hurried with
 * it, but never cut short: with no time left it goes on settling inside the ground as that fades (nav.css).
 */
function hurryCharge(root: HTMLElement | null, wait: number): void {
  for (const a of chargeAnimations(root)) {
    const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
    const left = end - Number(a.currentTime ?? 0);
    if (a.playState === "finished" || left <= wait) continue;
    if (wait < 40) {
      if ((a as CSSAnimation).animationName !== "jz-launch-settle") a.finish();
    } else a.updatePlaybackRate(left / wait);
  }
}

/** Where the bolt settles: the header's avatar, if this screen has one in view, from the dial's centre. */
function aimAtAvatar(root: HTMLElement | null): void {
  const target = [...document.querySelectorAll<HTMLElement>("[data-nav-avatar]")].map((el) => el.getBoundingClientRect()).find((r) => r.width > 0 && r.top >= 0 && r.top < window.innerHeight);
  const dial = root?.querySelector<HTMLElement>(".jz-launch-dial")?.getBoundingClientRect();
  if (!root || !target || !dial?.width) return;
  root.style.setProperty("--launch-x", `${Math.round(target.left + target.width / 2 - dial.left - dial.width / 2)}px`);
  root.style.setProperty("--launch-y", `${Math.round(target.top + target.height / 2 - dial.top - dial.height / 2)}px`);
  root.style.setProperty("--launch-scale", (target.height / dial.height).toFixed(4));
  root.setAttribute("data-to-avatar", "");
}

/** The dial's rings and ticks; `lit` is the cyan copy the arc uncovers. */
function DialFace({ lit = false }: { lit?: boolean }) {
  return (
    <svg className="jz-launch-face" data-lit={lit ? "" : undefined} viewBox={`0 0 ${DIAL} ${DIAL}`} focusable="false">
      <circle className="jz-launch-ring" cx={DIAL / 2} cy={DIAL / 2} r={DIAL_RING_R} strokeWidth={DIAL_RING_W} />
      {lit ? null : <circle className="jz-launch-ring" cx={DIAL / 2} cy={DIAL / 2} r={DIAL_INNER_R} strokeWidth={1} />}
      <path className="jz-launch-minor" d={DIAL_MINOR} strokeWidth={DIAL_MINOR_W} />
      <path className="jz-launch-major" d={DIAL_MAJOR} strokeWidth={DIAL_MAJOR_W} />
    </svg>
  );
}

/** One bolt, face over edge: `gold`, or the empty slate one under it (always drawn, so it carries the gold's gradient). */
function Bolt({ gold = false }: { gold?: boolean }) {
  return (
    <svg className="jz-launch-bolt-art" data-gold={gold ? "" : undefined} viewBox={`0 0 ${LOGO_BOX.w} ${LOGO_BOX.h}`} focusable="false" data-launch-bolt={gold ? "gold" : "empty"}>
      {gold ? null : (
        <defs>
          <linearGradient id="jz-launch-metal" x1="0.7" y1="0" x2="0.3" y2="1">
            <stop offset="0" className="jz-launch-metal-1" />
            <stop offset="0.5" className="jz-launch-metal-2" />
            <stop offset="1" className="jz-launch-metal-3" />
          </linearGradient>
        </defs>
      )}
      <path d={LOGO_PATHS.bolt} className="jz-launch-bolt-edge" />
      <path d={LOGO_PATHS.bolt} transform={`translate(${BOLT_FACE_SHIFT.join(" ")})`} className="jz-launch-bolt-face" />
      {gold ? <path d="M20 14.9 8 32.8" className="jz-launch-bolt-shine" /> : null}
    </svg>
  );
}

export function LaunchSplash({ hold = false }: { hold?: boolean }) {
  const [phase, setPhase] = useState<"up" | "leaving" | "done">("up");
  const root = useRef<HTMLDivElement>(null);
  // The mark is charging (data-logo-charge) until its bolt is full; written on the element, so nothing draws again for it.
  useEffect(() => {
    const full = window.setTimeout(() => root.current?.querySelector("[data-logo-charge]")?.removeAttribute("data-logo-charge"), SPLASH_CHARGE_MS);
    return () => window.clearTimeout(full);
  }, []);
  // `hold`: the screen checks' review draw only (scripts/safe-area-harness.tsx).
  useEffect(() => {
    if (hold) return;
    // The app's first header mark is drawn finished: this was the bolt's charge.
    noteLogoCharged();
    if (automated()) {
      setPhase("done");
      return;
    }
    logoChargeSound();
    // The sonic logo lands as the bolt finishes charging (silent on a cold open, as the charge is).
    const logoTimer = window.setTimeout(playBrandLogo, LOGO_SOUND_AT_MS);
    const since = typeof performance !== "undefined" ? performance.now() : SPLASH_MIN_MS;
    const wait = Math.max(0, SPLASH_MIN_MS - since);
    hurryCharge(root.current, wait);
    const latest = since + wait + SPLASH_READY_WAIT_MS;
    const lift = () => {
      // Home behind it is still waiting for what to play: the cover holds a little longer, never past `latest`.
      // A brand new player's choice waits its own time, and lets go by itself (firstOpen.ts holdOpeningForWelcome).
      if (document.documentElement.hasAttribute(WELCOME_PENDING_ATTR) || (performance.now() < latest && document.querySelector(NOT_READY))) {
        timer = window.setTimeout(lift, 50);
        return;
      }
      aimAtAvatar(root.current);
      setPhase("leaving");
      timer = window.setTimeout(() => setPhase("done"), SPLASH_FADE_MS);
    };
    let timer = window.setTimeout(lift, wait);
    return () => {
      window.clearTimeout(logoTimer);
      window.clearTimeout(timer);
    };
  }, [hold]);
  const done = phase === "done";
  return (
    <div
      ref={root}
      className="jz-nav jz-launch"
      data-launch
      data-skin="play"
      data-leaving={phase === "leaving" ? "" : undefined}
      data-done={done ? "" : undefined}
      role="status"
      aria-label="Joulz is starting"
      aria-hidden={phase !== "up" ? true : undefined}
    >
      {/* Black in both themes, as the phone's launch image is (data-skin-off: the dark tokens). */}
      <div className="jz-launch-stage" data-skin-off="" aria-hidden="true">
        {/* The app's black, and over it the icon's navy, which fades away as the bolt charges. */}
        <div className="jz-launch-ground">
          <span className="jz-launch-navy" />
        </div>
        <div className="jz-launch-dial" data-app-wordmark="">
          <div className="jz-launch-meter">
            <DialFace />
            {/* The cyan dial, uncovered clockwise: two half windows, each turning its content back as it opens. */}
            {(["right", "left"] as const).map((side) => (
              <span key={side} className="jz-launch-half" data-half={side}>
                <span className="jz-launch-sweep">
                  <span className="jz-launch-unsweep">
                    <DialFace lit />
                  </span>
                </span>
              </span>
            ))}
            <span className="jz-launch-head">
              <i />
            </span>
          </div>
          <div className="jz-launch-bolt" data-logo-charge="">
            <Bolt />
            {/* The gold, rising from the foot: a window that lifts while its bolt stays put, a bright line at its top. */}
            <span className="jz-launch-bolt-fill">
              <span className="jz-launch-bolt-held">
                <Bolt gold />
              </span>
              <i className="jz-launch-level" />
            </span>
            {/* Reduce motion: the same gold bolt in four still steps. */}
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className="jz-launch-step" data-step={step}>
                <Bolt gold />
              </span>
            ))}
          </div>
          {([0, 1] as const).map((when) => (
            <svg key={when} className="jz-launch-sparks" data-when={when} viewBox={`0 0 ${DIAL} ${DIAL}`} focusable="false">
              {DIAL_SPARKS.filter((s) => s.when === when).map((s) => (
                <path key={s.d} d={s.d} data-tone={s.tone} />
              ))}
            </svg>
          ))}
        </div>
      </div>
    </div>
  );
}
