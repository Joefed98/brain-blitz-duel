import { useEffect, type RefObject } from "react";

import { TAP_SLIP_PX } from "./touch";

/** A finger down longer than this was resting, not tapping. */
const TAP_MS = 500;
/** A browser that does give the click gives it this soon; it is the same tap, so it is not counted twice. */
const SAME_TAP_MS = 400;

interface Finger {
  target: Element;
  x: number;
  y: number;
  at: number;
  /** Another finger was down with it: the browser gives neither of them a click. */
  shared: boolean;
  slid: boolean;
  done: boolean;
}

/**
 * Two quick thumbs on plain buttons (2 Jan 2027, the fault hunt). A phone's browser makes no click at all out of taps that
 * overlap, so a letter pressed before the last one was let go of lost both. Here each finger's tap is its own click: the
 * first as the next finger lands (so the letters keep their order), the last as it lifts. Taps that don't overlap are the
 * browser's own, as ever, and so are boards that read pointers themselves: they have no click to be given. `buttonsOnly`
 * (arcade): a canvas is never clicked.
 */
export function useTwoThumbTaps(ref: RefObject<HTMLElement | null>, on: boolean, buttonsOnly = false): void {
  useEffect(() => {
    const root = ref.current;
    if (!root || !on) return;
    const fingers = new Map<number, Finger>();
    const given = new Map<Element, number>();

    const tap = (f: Finger, now: number) => {
      f.done = true;
      const button = f.target.closest("button");
      if (f.slid || now - f.at > TAP_MS || !f.target.isConnected || button?.disabled || (buttonsOnly && !button)) return;
      given.set(button ?? f.target, now);
      f.target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, detail: 1, clientX: f.x, clientY: f.y }));
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !(e.target instanceof Element)) return;
      const shared = fingers.size > 0;
      for (const f of fingers.values()) {
        f.shared = true;
        if (!f.done) tap(f, e.timeStamp);
      }
      // A new press on the same button is a new tap.
      given.delete(e.target.closest("button") ?? e.target);
      fingers.set(e.pointerId, { target: e.target, x: e.clientX, y: e.clientY, at: e.timeStamp, shared, slid: false, done: false });
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > TAP_SLIP_PX) f.slid = true;
    };
    const up = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      fingers.delete(e.pointerId);
      if (f?.shared && !f.done && e.type === "pointerup") tap(f, e.timeStamp);
    };
    const click = (e: MouseEvent) => {
      if (!e.isTrusted || !(e.target instanceof Element)) return;
      const key = e.target.closest("button") ?? e.target;
      const at = given.get(key);
      if (at === undefined) return;
      given.delete(key);
      if (e.timeStamp - at > SAME_TAP_MS) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    root.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, { capture: true, passive: true });
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    root.addEventListener("click", click, true);
    return () => {
      root.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      root.removeEventListener("click", click, true);
    };
  }, [ref, on, buttonsOnly]);
}
