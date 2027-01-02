/**
 * Vertigo's steering on a phone (Joe, 22 Dec 2026; input mapping only, no stamp): tilt or drag, kept on this device.
 * Phone only, never the sim: a tilt becomes the steering change the thumb's slide sends (kind 1's `a`, a whole number
 * inside the existing range), so a tilted run is recorded, replayed and scored exactly as a dragged one.
 *
 *  - The choice is asked once, in the intro of the first Vertigo run on a phone (VertigoSteerChoice.tsx), and changed in
 *    the game menu or Settings. No answer plays with drag and is asked again. A computer never asks and never tilts.
 *  - The tap that picks Tilt, and every Ready tap after it, asks for motion (iPhone needs the tap) and sets "straight":
 *    the angle the phone is held at then steers nowhere. A run that starts by itself takes its first reading as straight.
 *  - Refused, missing or silent motion plays the run with drag, and the strip says so.
 *
 * The mapping: the phone's side-to-side tilt less straight; nothing inside the dead zone, then in a line to the full
 * steer at VG_TILT_FULL_DEG. A tilt sets how fast the steering target moves, so level holds the line it is on.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSteersByHand } from "@/lib/heldDevice";
import { askTilt, screenAngleNow, screenTiltDeg, tiltNeedsAsking } from "./tiltSensor";

export { useSteersByHand };

/* ================================ The mapping (Trial: Joe tunes these on his phone) ================================ */

/** Trial: a tilt this small from straight steers nowhere (degrees). */
export const VG_TILT_DEAD_DEG = 2;
/** Trial: the tilt from straight that steers fully (degrees). */
export const VG_TILT_FULL_DEG = 22;
/** Trial: how far a full tilt moves the steering target a tick (sim units): the Dart's own fastest sideways step (VG_LAT). */
export const VG_TILT_STEP = 96;

/** The steering change a tick (kind 1's `a`, sim units, right positive) for a tilt of `deg` from straight. */
export function vgTiltSteer(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const a = Math.abs(deg);
  if (a <= VG_TILT_DEAD_DEG) return 0;
  const k = Math.min(1, (a - VG_TILT_DEAD_DEG) / (VG_TILT_FULL_DEG - VG_TILT_DEAD_DEG));
  return Math.sign(deg) * Math.round(k * VG_TILT_STEP) || 0;
}

/** Trial: on the rolling race (vertigoRev 4) a tilt is the push itself, so level is no push: all of it at this many degrees. */
export const VG_TILT_PUSH_DEG = 17;
/** The push held (−100 to 100, right positive) for a tilt of `deg` from straight. */
export function vgTiltPush(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const a = Math.abs(deg);
  if (a <= VG_TILT_DEAD_DEG) return 0;
  return Math.sign(deg) * Math.round(Math.min(1, (a - VG_TILT_DEAD_DEG) / (VG_TILT_PUSH_DEG - VG_TILT_DEAD_DEG)) * 50) * 2;
}

/* ================================ Drag anywhere (vertigoRev 3; Trial: Joe tunes these on his phone) ================================ */

/** Read by vertigoDrag.ts. Older stamps' strip keeps its own numbers (puzzles/vertigo.tsx). */
export const VG_DRAG = {
  /** Trial: a slide across the play area less `margins` px moves the steering this far (sim units): the strip's own rate, about 128 px from the middle to the edge on Normal. */
  slide: 2800,
  margins: 24,
  /** Trial: a flick up this far (px), and further up than sideways, within this long (ms) is a boost. */
  flickPx: 26,
  flickMs: 150,
  /** A thumb still down can flick again once it has risen less than this (px) in the flick's time. */
  flickRestPx: 6,
  /** A touch that moves less than this (px) and lifts within this long (ms) is a hop. */
  tapPx: 10,
  tapMs: 260,
  /** Thumbs followed at once: one steers, either taps or flicks. */
  thumbs: 2,
} as const;

/* ================================ The device's choice ================================ */

export type VertigoSteer = "tilt" | "drag";
export const VERTIGO_STEER_KEY = "duelz-vertigo-steer:v1";
export const VERTIGO_STEER_LABEL: Record<VertigoSteer, string> = { tilt: "Tilt", drag: "Drag" };

/**
 * Motion on this page: not tried yet; asking (the tap's prompt or its first reading); on; refused; or none (no motion
 * in this browser, or it never gave a reading).
 */
export type VertigoMotion = "untried" | "asking" | "on" | "denied" | "none";

let choice: VertigoSteer | null | undefined;
let motion: VertigoMotion = "untried";
/** The tilt that counts as straight, and the way the screen was turned when it was taken. */
let straight: { deg: number; turn: number } | null = null;
const listeners = new Set<() => void>();

function changed(): void {
  for (const fn of [...listeners]) fn();
}
function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The choice kept on this device, or null before it has been made. */
export function vertigoSteer(): VertigoSteer | null {
  if (choice !== undefined) return choice;
  let v: string | null = null;
  try {
    v = typeof window === "undefined" ? null : window.localStorage.getItem(VERTIGO_STEER_KEY);
  } catch {
    v = null;
  }
  choice = v === "tilt" || v === "drag" ? v : null;
  return choice;
}

export function setVertigoSteer(next: VertigoSteer): void {
  choice = next;
  try {
    window.localStorage.setItem(VERTIGO_STEER_KEY, next);
  } catch {
    /* kept for this visit */
  }
  changed();
}

export function useVertigoSteer(): VertigoSteer | null {
  return useSyncExternalStore(subscribe, vertigoSteer, () => null);
}

export function useVertigoMotion(): VertigoMotion {
  return useSyncExternalStore(subscribe, () => motion, () => "untried");
}

function setMotion(next: VertigoMotion): void {
  if (motion === next) return;
  motion = next;
  changed();
}

/* ================================ Motion and straight ================================ */

/** No reading in this long means the phone has none to give (ms). */
const FIRST_READING_MS = 1000;

function readTilt(e: DeviceOrientationEvent): { deg: number; turn: number } | null {
  const turn = screenAngleNow();
  const deg = screenTiltDeg(e, turn);
  return deg === null ? null : { deg, turn };
}

function firstReading(): Promise<{ deg: number; turn: number } | null> {
  return new Promise((resolve) => {
    const done = (r: { deg: number; turn: number } | null) => {
      window.removeEventListener("deviceorientation", on);
      clearTimeout(timer);
      resolve(r);
    };
    const on = (e: DeviceOrientationEvent) => {
      const r = readTilt(e);
      if (r) done(r);
    };
    const timer = setTimeout(() => done(null), FIRST_READING_MS);
    window.addEventListener("deviceorientation", on);
  });
}

let taking: Promise<boolean> | null = null;

/** From a tap: asks for motion where the phone wants asking, and sets straight. Resolves whether tilt can steer. */
export function takeStraight(): Promise<boolean> {
  taking ??= (async () => {
    straight = null;
    setMotion("asking");
    const answer = await askTilt();
    const reading = answer === "granted" ? await firstReading() : null;
    straight = reading;
    setMotion(reading ? "on" : answer === "denied" ? "denied" : "none");
    return reading !== null;
  })().finally(() => {
    taking = null;
  });
  return taking;
}

/** From a tap on Tilt: tilt is kept only if the phone gives its motion. Resolves whether it did. */
export async function pickTilt(): Promise<boolean> {
  const ok = await takeStraight();
  if (ok) setVertigoSteer("tilt");
  return ok;
}

/** A new intro: the last run's straight no longer counts (the Ready tap sets a new one). */
export function forgetStraight(): void {
  if (!taking) straight = null;
}

/**
 * The stage's tilt. `on`: tilt is steering (else the strip shows); `lost`: tilt was chosen but the phone gives no motion;
 * `steer()`: this tick's steering change; `push()`: the push held (vertigoRev 4).
 */
export function useVertigoTilt(): { on: boolean; lost: boolean; steer: () => number; push: () => number } {
  const hand = useSteersByHand();
  const wanted = useVertigoSteer() === "tilt" && hand;
  const now = useVertigoMotion();
  // An untried phone that needs no asking is listened to at once; an iPhone gives nothing without its tap.
  const on = wanted && (now === "on" || (now === "untried" && !tiltNeedsAsking()));
  const lost = wanted && !on && now !== "asking";
  const deg = useRef(0);
  useEffect(() => {
    if (!on) return;
    let heard = false;
    const read = (e: DeviceOrientationEvent) => {
      const r = readTilt(e);
      if (!r) return;
      heard = true;
      setMotion("on");
      if (!straight || straight.turn !== r.turn) straight = r;
      deg.current = r.deg - straight.deg;
    };
    window.addEventListener("deviceorientation", read);
    const timer = setTimeout(() => {
      if (!heard && motion === "untried") setMotion("none");
    }, FIRST_READING_MS);
    return () => {
      window.removeEventListener("deviceorientation", read);
      clearTimeout(timer);
      deg.current = 0;
    };
  }, [on]);
  const steer = useRef(() => vgTiltSteer(deg.current));
  const push = useRef(() => vgTiltPush(deg.current));
  return { on, lost, steer: steer.current, push: push.current };
}
