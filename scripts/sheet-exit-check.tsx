/**
 * sheet-exit-check (motion fix M1, Dec 2026): a sheet whose caller unmounts it still plays its designed exit.
 * The shared Sheet hands its scrim and sheet to `playSheetExit` as it unmounts: a closing copy of each is left in
 * place (`data-state="closed"`, so components.css's 200 ms slide and fade run), inert, hidden from screen readers and
 * free of the sheet's markers, and taken away when the exit has played. A sheet closed with open={false} (vaul plays
 * its own exit) leaves no copy; under Reduce Motion no copy is made. Happy-dom.
 */
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else {
    failures.push(message);
    console.log(`  FAIL ${message}`);
  }
}

let reduced = false;
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "HTMLInputElement", "HTMLButtonElement", "localStorage", "sessionStorage", "location", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "CustomEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
const matchMedia = (query: string) => ({ matches: reduced && query.includes("prefers-reduced-motion"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: matchMedia });
(win as unknown as { matchMedia: unknown }).matchMedia = matchMedia;
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Sheet } = await import("../src/design/components/Sheet");

const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const host = document.createElement("div");
document.body.appendChild(host);
const root = createRoot(host as unknown as HTMLElement);

const show = (node: React.ReactNode) => act(async () => void root.render(node as never));
const sheet = (open?: boolean) =>
  React.createElement(Sheet, { open, onClose: () => {}, title: "Save your progress", data: { "data-save-progress": "sheet" }, quiet: true }, React.createElement("p", null, "Keep your stars"));

/* ---- 1. mounted only while open, then unmounted: the closing copies stay ---- */
await show(sheet());
check($$('[data-save-progress="sheet"]').length === 1, "open: the sheet is on screen once");
check($$("[data-jz-exit]").length === 0, "open: no closing copy yet");
await show(null);
const copies = $$("[data-jz-exit]");
check(copies.length === 2, `unmounted while open: a closing copy of the scrim and the sheet are left (found ${copies.length})`);
const exiting = copies.find((el) => el.getAttribute("data-vaul-drawer") !== null);
const scrim = copies.find((el) => el.getAttribute("data-vaul-overlay") !== null);
check(!!exiting && exiting.getAttribute("data-state") === "closed", "the sheet's copy is data-state=closed (components.css runs the 200 ms slide out)");
check(!!scrim && scrim.getAttribute("data-state") === "closed", "the scrim's copy is data-state=closed (it fades out with the sheet)");
check(!!exiting && exiting.getAttribute("aria-hidden") === "true" && exiting.hasAttribute("inert") && exiting.style.pointerEvents === "none", "the copy is hidden from screen readers, inert and takes no taps");
check($$('[data-save-progress="sheet"]').length === 0 && $$('[data-jz="sheet"]').length === 0, "the copy carries none of the sheet's markers (nothing else sees a second sheet)");
check(!!exiting && !exiting.querySelector("[id]") && !exiting.hasAttribute("id"), "the copy has no ids to duplicate");
check(!!exiting && /Keep your stars/.test(exiting.textContent ?? ""), "the copy still shows what the sheet showed");
await sleep(420);
check($$("[data-jz-exit]").length === 0, "the copies go away once the exit has played");

/* ---- 2. closed with open={false}: vaul's own exit, no copy ---- */
await show(sheet(true));
await show(sheet(false));
check($$("[data-jz-exit]").length === 0, "open={false}: no copy (vaul plays the exit)");
await show(null);
check($$("[data-jz-exit]").length === 0, "unmounted after being closed: no copy");
await sleep(50);

/* ---- 3. Reduce Motion: gone at once ---- */
reduced = true;
await show(sheet());
await show(null);
check($$("[data-jz-exit]").length === 0, "Reduce Motion: no copy, the sheet is gone at once");
reduced = false;

/* ---- 4. the exit CSS is the designed one ---- */
const css = await Bun.file("src/design/components.css").text();
check(/\.jz-sheet\[data-vaul-drawer\]\[data-state="closed"\][\s\S]{0,120}animation-duration: var\(--jz-dur-sheet-out\)/.test(css), "components.css: the sheet's closed state runs --jz-dur-sheet-out");

await act(async () => void root.unmount());
console.log(`sheet-exit-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
process.exit(0);
