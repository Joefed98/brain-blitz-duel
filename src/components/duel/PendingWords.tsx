/**
 * A word on its way to the server (speed pass, 24 Dec 2026). The server alone says whether a word counts, so a sent word
 * used to show nothing at all until the answer came back. Now it lifts off the player's finger the moment it is sent, in
 * a plain outline (sent, not yet counted), and settles on the server's answer: a word that counts gives way to the game's
 * own found word; a refused one turns red, says why and drops back to where it was sent from. No answer at all: it goes
 * back the same way, with "Try again".
 *
 * Display only, over the board and never touchable: nothing here is sent, stored, scored or judged. It is drawn by the
 * wrapper every live stage shares (FeedbackStage), so each game's own screen is untouched.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { FitText } from "@/components/app/FitText";
import type { PuzzleData } from "@/lib/duel/types";

import "./pending-words.css";

export interface PendingWord {
  id: number;
  word: string;
  state: "sent" | "refused";
  reason: string | null;
  /** Where it was sent from, in the window. */
  x: number;
  y: number;
}

/** What an answer means for the word on its way, in the game's own terms (display only; each game still reads the answer itself). */
export function settledAs(puzzle: PuzzleData, answer: { valid: boolean; reason?: string }): { counts: boolean; reason: string } {
  // Roundabout: a real word that isn't in the crossword is neutral, never a mistake: the game says so in its own words.
  const neutral = puzzle.type === "letterwheel" && answer.reason === "Not in this puzzle";
  return { counts: answer.valid || neutral, reason: answer.reason || "Not a word" };
}

/** How long a refused word shows why, before it is gone (pending-words.css's own length). */
export const REFUSED_MS = 700;

/** The letters a traced or typed word sends, in capitals; "" for a check that is not a word the player sent. */
export function sentWord(puzzle: PuzzleData, word: string, path?: readonly number[]): string {
  // Word Slide and Interlock check whole rows of the board themselves, with no word sent by the player.
  if (puzzle.type === "wordslide" || puzzle.type === "tilegrid") return "";
  if (puzzle.type === "wordsearch") {
    // Lookout sends the traced cells alone, and asks for its hint and spacing by a marker word.
    if (word || !path?.length) return "";
    const letters = Array.isArray(puzzle.grid) ? puzzle.grid.join("") : String(puzzle.grid ?? "");
    return path.map((i) => letters[i] ?? "").join("").toUpperCase();
  }
  return word.trim().toUpperCase();
}

/** One stage's words on their way. */
export class PendingWordList {
  private words: readonly PendingWord[] = [];
  private next = 1;
  private readonly watchers = new Set<() => void>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  readonly read = () => this.words;
  readonly watch = (fn: () => void) => {
    this.watchers.add(fn);
    return () => void this.watchers.delete(fn);
  };
  private set(words: readonly PendingWord[]): void {
    this.words = words;
    for (const fn of this.watchers) fn();
  }
  /** Shows a word as sent; returns its id. */
  send(word: string, at: { x: number; y: number }): number {
    const id = this.next++;
    this.set([...this.words, { id, word, state: "sent", reason: null, ...at }]);
    return id;
  }
  /** The server's answer: a word that counts goes (the game draws it), a refused one shows why, then goes. */
  settle(id: number, valid: boolean, reason: string | null): void {
    if (!this.words.some((w) => w.id === id)) return;
    if (valid) return this.drop(id);
    this.set(this.words.map((w) => (w.id === id ? { ...w, state: "refused", reason } : w)));
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.drop(id);
    }, REFUSED_MS);
    this.timers.add(timer);
  }
  private drop(id: number): void {
    this.set(this.words.filter((w) => w.id !== id));
  }
  clear(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    if (this.words.length) this.set([]);
  }
}

/* Where the finger last was: a word leaves from there. A word typed on a keyboard leaves from the middle of the screen. */
let lastPoint: { x: number; y: number; at: number } | null = null;

export function sentFrom(): { x: number; y: number } {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const from = lastPoint && performance.now() - lastPoint.at < 1000 ? lastPoint : { x: w / 2, y: h / 2 };
  return { x: Math.min(Math.max(from.x, 72), Math.max(72, w - 72)), y: Math.min(Math.max(from.y, 96), h - 24) };
}

export function PendingWords({ list }: { list: PendingWordList }) {
  const words = useSyncExternalStore(list.watch, list.read, list.read);
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    // The app's own skin and theme hold the colours: drawn in the page's root, never inside the board (its sizing).
    root.current = document.querySelector<HTMLElement>("[data-game-stage]")?.closest<HTMLElement>("[data-skin]") ?? document.body;
    const note = (event: PointerEvent) => {
      lastPoint = { x: event.clientX, y: event.clientY, at: performance.now() };
    };
    const opts = { capture: true, passive: true } as const;
    window.addEventListener("pointerup", note, opts);
    window.addEventListener("pointerdown", note, opts);
    return () => {
      window.removeEventListener("pointerup", note, opts);
      window.removeEventListener("pointerdown", note, opts);
      list.clear();
    };
  }, [list]);
  if (!words.length || !root.current) return null;
  return createPortal(
    <div className="pw-layer" data-pending-words="">
      {words.map((w) => (
        <span key={w.id} className="pw-word" data-pending-word={w.state} data-pending-known={w.reason === "Already found" ? "" : undefined} style={{ left: w.x, top: w.y }}>
          <FitText as="span" className="pw-text">
            {w.word}
          </FitText>
          {w.state === "refused" ? <span className="pw-why">{w.reason ?? "Try again"}</span> : null}
        </span>
      ))}
    </div>,
    root.current,
  );
}
