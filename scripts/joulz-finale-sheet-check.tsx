/**
 * joulz-finale-sheet-check (25 Dec 2026): the room settings sheet's Joulz final round switch, in happy-dom. The chip says
 * it is the final round, starts on (for a room from before the switch too), turns off, stays as it is when a preset is
 * chosen, and is greyed out with only puzzles ticked; the note says what each means; Save sends it. The deal itself is
 * joulz-finale-check.ts.
 *
 *   bun scripts/joulz-finale-sheet-check.tsx
 */
import type { RoomSettings } from "../src/lib/duel/roomSettings";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (ok) return;
  failures.push(message);
  console.log(`FAIL ${message}`);
};

const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/duel/ABCD" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "HTMLFormElement", "HTMLInputElement", "HTMLButtonElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "MutationObserver", "CustomEvent"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { RoomSettingsSheet } = await import("../src/components/duel/RoomSettingsSheet");
let saved: RoomSettings | null = null;
const host = document.createElement("div");
document.body.appendChild(host);
const root = createRoot(host);
await act(async () => root.render(React.createElement(RoomSettingsSheet, { initial: { picks: ["word", "retro"], rounds: 6 }, onSave: async (s: RoomSettings) => void (saved = s), onClose: () => {} })));
// The sheet's panel mounts a beat after its frame.
for (let i = 0; i < 100 && !document.querySelector("[data-room-joulz]"); i++) await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
const chip = () => document.querySelector<HTMLElement>("[data-room-joulz]")!;
const note = () => document.querySelector("[data-room-joulz-note]")!.textContent;
const tap = (sel: string) => act(async () => document.querySelector<HTMLElement>(sel)!.click());
check(chip().textContent === "Joulz final round" && chip().getAttribute("aria-pressed") === "true" && note() === "The last round is a Joulz game.", "the sheet: the chip names the final round and starts on");
await tap("[data-room-joulz]");
check(chip().getAttribute("aria-pressed") === "false" && note() === "No Joulz games in this room.", "the sheet: a tap turns it off");
await tap("[data-room-settings-save]");
check((saved as RoomSettings | null)?.joulz === false, "the sheet: Save sends it off");
await tap("[data-room-joulz]");
await tap("[data-room-pick='retro']");
check(chip().getAttribute("aria-disabled") === "true" && chip().getAttribute("aria-pressed") === "false" && note() === "Tick an arcade group to end on a Joulz game.", "the sheet: greyed out with only puzzles ticked");
await tap("[data-room-joulz]");
await tap("[data-room-pick='action']");
check(chip().getAttribute("aria-pressed") === "true" && !chip().hasAttribute("aria-disabled"), "the sheet: back on with an arcade group ticked");
await tap("[data-room-settings-save]");
check((saved as RoomSettings | null)?.joulz === true, "the sheet: Save sends it on");
await tap("[data-room-joulz]");
await tap("[data-room-preset='arcade']");
check(chip().getAttribute("aria-pressed") === "false", "the sheet: a preset leaves the switch as it was");
check(!chip().hasAttribute("data-room-pick"), "the sheet: the switch isn't one of the room's picks");
await act(async () => root.unmount());

if (failures.length) {
  console.log(`FAIL: ${failures.length} of ${checks} joulz-finale-sheet check(s)`);
  process.exit(1);
}
console.log(`PASS: ${checks} checks: the Joulz final round switch in the room settings sheet`);
process.exit(0);
