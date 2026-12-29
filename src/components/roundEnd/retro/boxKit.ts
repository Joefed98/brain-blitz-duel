/** What the Retro performance boxes share: when an object is counting and when it stands complete. No look of its own. */
import { useEffect, useState } from "react";

import type { PerformanceBox } from "../performanceBox";

/** How far the score has counted up, 0 to 1 (0 while it has not arrived). */
export function boxCount(box: PerformanceBox): number {
  const { shown, value } = box.score;
  if (value === null || shown === null) return 0;
  return value > 0 ? Math.min(1, shown / value) : 1;
}

/** How long an object waits closed for a score that has not arrived before it stands complete without it, ms. */
const WAIT_MS = 1_400;

/** The object is complete: its line and its button are out. True once the count is done, and from then on. */
export function useBoxOpen(box: PerformanceBox): boolean {
  const done = box.still || (box.score.value !== null && boxCount(box) >= 1);
  const [open, setOpen] = useState(done);
  useEffect(() => {
    if (done) setOpen(true);
  }, [done]);
  const pending = box.score.value === null;
  useEffect(() => {
    if (!pending) return;
    const wait = setTimeout(() => setOpen(true), WAIT_MS);
    return () => clearTimeout(wait);
  }, [pending]);
  return open || done;
}

/** Numerals five lamps by seven, one string a row. */
export const LAMP_DIGITS = [
  "11111 10001 10001 10001 10001 10001 11111",
  "00110 01110 00110 00110 00110 00110 01111",
  "11111 00001 00001 11111 10000 10000 11111",
  "11111 00001 00001 01111 00001 00001 11111",
  "10001 10001 10001 11111 00001 00001 00001",
  "11111 10000 10000 11111 00001 00001 11111",
  "11111 10000 10000 11111 10001 10001 11111",
  "11111 00001 00001 00010 00100 00100 00100",
  "11111 10001 10001 11111 10001 10001 11111",
  "11111 10001 10001 11111 00001 00001 11111",
].map((d) => d.split(" "));
