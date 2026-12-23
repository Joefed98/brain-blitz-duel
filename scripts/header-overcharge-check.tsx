/**
 * Overcharge on the header's round line (Joe, 4 Dec 2026; display only, no stamp; src/components/frame/HeaderLine.tsx,
 * RaceStrip.tsx, ScoreBug.tsx, header-line.css, race-strip.css). No browser, ~2 s. Fails unless:
 *  1. the look holds (Joe's second pass, 4 Dec 2026): the text is Overcharge's gold (--jz-gold-ink, the score's sub-line's), at the
 *     score's size (Archivo 800, --jz-size-heading, fitted down to the slot with a container unit), centred in the strip's slot,
 *     one line (too wide: down to 10 px, then two 12 px lines, never "…"), laid over the slot 24 px tall inside the 52 px header (absolute, so it adds no width or height); the held strip is hidden
 *     with `visibility` (it keeps its width and height; never `display: none`); the return glides 600 ms (RACE_RETURN_MS) on
 *     transforms only, with none under reduced motion; the header stays 52 px;
 *  2. a room's arcade round, in happy-dom, driven through lane C's own `overchargeFrame` on a live stage: before the window the
 *     strip shows its dots and the line no text; during it "Double points · Ns" stands on the line, the strip is still in the
 *     markup but held (hidden, aria-hidden) and its dots stay where they were while the racers move; the header's score bug
 *     draws no sub-line (the computer's panel keeps it); after it the strip is back, the dots at their new places, gliding
 *     (`data-race-return`) for RACE_RETURN_MS and then not; with reduced motion they appear in place (no glide, calm);
 *  3. the final round: FINAL ROUND, then the held strip (your own dot only) and the text;
 *  4. Practice and the Daily (no strip): no line until the window, then the text alone on it, and none after.
 *
 * Changed for Joe's review of #760 (18 Dec 2026, Hybrid A; #739 CHECKS.md section 10): the header no longer carries the window.
 * The line has no text, the strip is never held (it stays shown and keeps moving), the header's score never glows, there is no
 * return glide, and the window shows as the event pill (OverchargeEvent) in the game region instead; the computer's panel keeps
 * its sub-line. The hold's CSS and RACE_RETURN_MS stay checked for the panel.
 *
 *   bun scripts/header-overcharge-check.tsx
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const rule = (css: string, selector: string) => css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

/* ------------------------------------------------------------------ 1. the look */
{
  const line = read("src/components/frame/header-line.css");
  const strip = read("src/components/frame/race-strip.css");
  // Changed for Joe's review of #760 (18 Dec 2026, Hybrid A; #739 CHECKS.md section 10): the header has no Overcharge text;
  // the race keeps its 22 px slot and the window is announced by the event pill outside the header.
  check(!/game-frame-line-oc/.test(line) && !/useOvercharge|data-line-overcharge/.test(read("src/components/frame/HeaderLine.tsx")), "the header's round line has no Overcharge text and does not follow the window");
  const slot = rule(line, ".game-frame-line-slot");
  check(/height:\s*22px/.test(slot) && /flex:\s*1 1 auto/.test(slot) && /min-width:\s*0/.test(slot), "the slot is the strip's place: 22 px, filling the line");
  const pill = rule(read("src/components/frame/overcharge-event.css"), ".overcharge-event");
  check(/position:\s*absolute/.test(pill) && /pointer-events:\s*none/.test(pill) && /color:\s*var\(--jz-gold-ink\)/.test(rule(read("src/components/frame/overcharge-event.css"), ".overcharge-event-mult")) && /<OverchargeEvent \/>/.test(read("src/components/duel/PhoneShell.tsx")), "the window shows as the event pill in the game region (absolute, no taps, gold ×2), outside the header");
  check(/height:\s*52px/.test(rule(line, '.game-frame-header[data-header-layout="label"][data-header-style="mockup"]')), "the header is still 52 px");
  const held = rule(strip, ".race-strip[data-race-held]");
  check(/visibility:\s*hidden/.test(held) && !/display\s*:/.test(held), "the held strip is hidden by visibility (it keeps its width)");
  const ret = rule(strip, ".race-strip[data-race-return] .race-strip-dot");
  check(/transition:\s*transform 600ms/.test(ret), "the return glides 600 ms, transforms only");
  check(/\.race-strip\[data-race-calm\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "with reduced motion the dots jump (the return included)");
  check(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.race-strip\[data-race-return\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "the system's reduced motion stops the return's glide too");
  const { RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
  check(RACE_RETURN_MS === 600, "RACE_RETURN_MS is the CSS's 600 ms");
}

/* ------------------------------------------------------------------ 2–4. in happy-dom */
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/duel/ABCD", width: 390, height: 844 });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    const bind = typeof value === "function" && !/^[A-Z]/.test(key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let reduced = false;
  const media = (query: string) => ({ matches: reduced && /reduce/.test(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: media });
  (win as unknown as { matchMedia: unknown }).matchMedia = media;

  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { HeaderLine } = await import("../src/components/frame/HeaderLine");
  const { RaceStripContext, RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
  const { OverchargeEvent } = await import("../src/components/frame/OverchargeEvent");
  const { ScoreBug, ScorePlaceContext } = await import("../src/components/frame/ScoreBug");
  const oc = await import("../src/lib/feel/overcharge");
  type Racer = import("../src/lib/gameFrame/raceStrip").RaceStripRacer;

  const settle = async (ms = 20) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const WINDOW = { from: 900, to: 1380 };
  const at = async (tick: number) => act(async () => oc.overchargeFrame("breaker", { tick, oc: WINDOW }, false));

  const racersAt = (p: number[]): Racer[] => p.map((progress, i) => ({ id: String(i + 1), colour: `var(--jz-player-${i})`, progress, me: i === 0 }));
  const dotsOf = (root: ParentNode) => [...root.querySelectorAll("[data-race-dot]")].map((d) => (d as HTMLElement).style.getPropertyValue("--racer-at"));

  async function scene(o: { arcade: boolean; room: boolean; final: boolean; racers: Racer[] }) {
    const host = document.createElement("div");
    host.setAttribute("data-game-stage", "");
    document.body.appendChild(host);
    const root = createRoot(host as unknown as Element);
    let racers = o.racers;
    const draw = () =>
      root.render(
        React.createElement(
          RaceStripContext.Provider,
          { value: { racers, reserve: false } },
          React.createElement(HeaderLine, { arcade: o.arcade, room: o.room, final: o.final }),
          React.createElement(ScorePlaceContext.Provider, { value: "header" }, React.createElement("div", { "data-header-bug": "" }, React.createElement(ScoreBug, { value: null }))),
          React.createElement(ScorePlaceContext.Provider, { value: "panel" }, React.createElement("div", { "data-panel-bug": "" }, React.createElement(ScoreBug, { value: null }))),
          React.createElement("div", { "data-game-region": "" }, React.createElement(OverchargeEvent)),
        ),
      );
    await act(async () => draw());
    return {
      host,
      move: async (next: Racer[]) => {
        racers = next;
        await act(async () => draw());
      },
      close: async () => {
        await act(async () => root.unmount());
        host.remove();
      },
    };
  }

  const text = (host: Element) => host.querySelector("[data-line-overcharge]")?.textContent ?? "";
  const strip = (host: Element) => host.querySelector("[data-race-strip]") as HTMLElement | null;
  const pill = (host: Element) => host.querySelector("[data-game-region] [data-overcharge-event]")?.textContent ?? "";

  // Changed for Joe's review of #760 (18 Dec 2026): six racers too (#739 CHECKS.md section 10).
  for (const players of [2, 6, 16]) {
    const tag = `room, ${players} players`;
    reduced = false;
    oc.resetOverchargeForTest();
    const before = racersAt(Array.from({ length: players }, (_, i) => 0.2 + (i * 0.6) / players));
    const after = racersAt(Array.from({ length: players }, (_, i) => 0.8 - (i * 0.6) / players));
    const s = await scene({ arcade: true, room: true, final: false, racers: before });
    check(!!strip(s.host) && !strip(s.host)!.hasAttribute("data-race-held") && text(s.host) === "", `${tag}: before the window the strip shows and the line has no text`);
    check(dotsOf(s.host).length === players, `${tag}: before the window every player's dot is drawn (${dotsOf(s.host).length})`);
    const shown = dotsOf(s.host).join();

    await at(1000);
    // Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): the header stays the same through the window; the pill says it.
    check(text(s.host) === "" && !!strip(s.host) && !strip(s.host)!.matches('[data-race-held], [aria-hidden="true"]'), `${tag}: during the window the line has no text and the strip stays shown to everyone, screen readers included`);
    check(/^Overcharge×2\d+s$/.test(pill(s.host)), `${tag}: during the window the event pill says "Overcharge ×2 · Ns" outside the header (${pill(s.host)})`);
    await s.move(after);
    check(dotsOf(s.host).length === players && dotsOf(s.host).join() !== shown, `${tag}: during the window the dots move with the racers`);
    check(!s.host.querySelector("[data-header-bug] [data-score-overcharge]"), `${tag}: the header's score bug draws no sub-line`);
    check(!!s.host.querySelector("[data-panel-bug] [data-score-overcharge]"), `${tag}: the computer's panel keeps its sub-line`);
    check(!s.host.querySelector("[data-header-bug] [data-overcharge]"), `${tag}: the header's score does not glow`);

    await at(1400);
    check(text(s.host) === "" && !strip(s.host)!.hasAttribute("data-race-held"), `${tag}: after the window the text is gone and the strip is back`);
    check(dotsOf(s.host).join() !== shown && dotsOf(s.host).length === players, `${tag}: after the window the dots are at their new places`);
    check(!strip(s.host)!.hasAttribute("data-race-return") && pill(s.host) === "", `${tag}: after the window no return glide (nothing was held) and the pill is gone`);
    await s.close();
  }

  // Reduced motion: the dots appear in place.
  {
    reduced = true;
    oc.resetOverchargeForTest();
    const s = await scene({ arcade: true, room: true, final: false, racers: racersAt([0.3, 0.5]) });
    await settle();
    await at(1000);
    await s.move(racersAt([0.6, 0.4]));
    await at(1400);
    await settle();
    check(!strip(s.host)!.hasAttribute("data-race-return") && strip(s.host)!.hasAttribute("data-race-calm"), "reduced motion: after the window the dots appear in place (no glide)");
    await s.close();
    reduced = false;
  }

  // 3. The final round.
  {
    oc.resetOverchargeForTest();
    const s = await scene({ arcade: true, room: true, final: true, racers: racersAt([0.3, 0.5, 0.7]) });
    await at(1000);
    const line = s.host.querySelector("[data-header-line]");
    const order = [...(line?.querySelectorAll("[data-final-round-tag], .final-round-tag, [data-race-strip], [data-line-overcharge]") ?? [])].map((e) => (e.hasAttribute("data-race-strip") ? "strip" : e.hasAttribute("data-line-overcharge") ? "text" : "tag"));
    check(order.join() === "tag,strip", `final round: FINAL, then the strip alone, no text (${order.join()})`);
    check(dotsOf(s.host).length === 1 && !!strip(s.host)?.querySelector("[data-race-dot][data-me]") && !strip(s.host)!.matches('[data-race-held], [aria-hidden="true"]'), "final round: your own dot only, still shown");
    await s.close();
  }

  // 4. Practice and the Daily: no strip.
  for (const room of [false]) {
    for (const tag of ["Practice", "the Daily"]) {
      oc.resetOverchargeForTest();
      const s = await scene({ arcade: true, room, final: false, racers: [] });
      check(!s.host.querySelector("[data-header-line]"), `${tag}: no line before the window`);
      await at(1000);
      check(!s.host.querySelector("[data-header-line]") && !strip(s.host) && text(s.host) === "" && /^Overcharge×2\d+s$/.test(pill(s.host)), `${tag}: during the window no line in the header; the event pill says it`);
      await at(1400);
      check(!s.host.querySelector("[data-header-line]"), `${tag}: no line after the window`);
      await s.close();
    }
  }
  oc.resetOverchargeForTest();
}

if (failures.length) {
  console.log(`FAIL header-overcharge-check: ${failures.length} of ${passes + failures.length} assertions`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`PASS header-overcharge-check: ${passes} of ${passes} assertions`);
process.exit(0);
