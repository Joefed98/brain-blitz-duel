/**
 * moments-countdown-check (lane B, 29 Nov 2026; display only; ~2 s, happy-dom, no browser). Proves the round intro's
 * 3-2-1 and GO (src/components/moments):
 *  1. The bolt's fill and the rings follow the second on the clock (3 → ⅓ and one ring, 2 → ⅔ and two, 1 → full and three),
 *     held (a late arrival or reload shows the right frame), the crackle only on 1; the bolt glows with its level.
 *  2. The bolt is the hero and the number sits small below it, outside the stage, never over it, and is what is announced.
 *  3. Without the rich moments (the celebrations off, reduced effects) the digit is drawn exactly as before.
 *  4. GO! is one layer on the body: the bolt's burst, the word and one green edge flash (the timer's first colour, a full
 *     rectangle round the whole window, the header included; an inset shadow, no fill, so the middle of the game stays
 *     visible; one small function, goEdgeFlash.ts, to swap for lane C's edgeFlash("green")), laid where the countdown's bolt and
 *     number were; pointer-events none, the word and the bolt gone in under half a second and the edge flash fading gently for about 1.2 s in all (Joe, 29 Nov 2026), never two at once. A normal round has NO
 *     full-screen surge (the game stays visible), and the countdown's number is hidden the moment GO! appears; the final round's `surge: true` has one, and the surge refuses a
 *     second flash within a second, so a round has at most one flash (the GO strike fires at the same instant).
 *  5. The stylesheet has no keyframes (nothing to end hidden), no colour of its own, the word white with a gold edge
 *     (a token that does not turn dark on the light theme), a reduced-motion block (no movement, a fade, the ring off),
 *     and the stage never takes a tap.
 *  6. RoundIntro still holds every line the countdown depends on: the cue, both haptics, the strike and the GO strike,
 *     INTRO_MS and the same delay formula in the GO release; the timing constants are unchanged.
 *
 *   bun scripts/moments-countdown-check.tsx
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window: win, document: win.document, HTMLElement: win.HTMLElement });
// The page's `setTimeout` is Bun's: happy-dom's window only needs to host the layer.

const { CountdownCharge, countdownLevel } = await import("../src/components/moments/CountdownCharge");
const { ringsLit } = await import("../src/components/moments/ChargeRing");
const { releaseGo, resetGoForTest, noteGoAnchor, GO_TOTAL_MS, GO_HOLD_MS, GO_IN_MS, GO_OUT_MS, GO_WORD_MS, GO_EDGE_FADE_MS } = await import("../src/components/moments/goRelease");
const { GO_RELEASE_GRACE_MS } = await import("../src/components/moments/useGoRelease");
const { SURGE_MIN_GAP_MS, resetSurgeForTest } = await import("../src/design/motifs/surge");
const { INTRO_MS, INTRO_COUNTDOWN_MS } = await import("../src/lib/duel/types");

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const css = readFileSync("src/components/moments/countdown.css", "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");

// 1. The steps.
check(Math.abs(countdownLevel(3) - 1 / 3) < 1e-9 && Math.abs(countdownLevel(2) - 2 / 3) < 1e-9 && countdownLevel(1) === 1, "the bolt is a third, two thirds, full on 3, 2, 1");
check(countdownLevel(0) === 1 && countdownLevel(9) === 0, "the level is clamped outside 1–3");
check(ringsLit(3) === 1 && ringsLit(2) === 2 && ringsLit(1) === 3, "one, two, three rings lit on 3, 2, 1");
for (const s of [3, 2, 1]) {
  const html = renderToStaticMarkup(<CountdownCharge secondsLeft={s} rich />);
  check((html.match(/class="countdown-ring"/g) ?? []).length === 3, `${s}: three rings drawn`);
  check((html.match(/data-lit=""/g) ?? []).length === ringsLit(s), `${s}: ${ringsLit(s)} ring(s) lit`);
  check(html.includes(`data-count="${s}"`) && html.includes(`data-level="${countdownLevel(s).toFixed(2)}"`), `${s}: the stage carries its second and level`);
  check(html.includes(`>${s}</p>`) && html.includes("intro-countdown-number animate-countdown-number"), `${s}: the number keeps its role and animation`);
  check((s === 1) === html.includes("data-crackle"), `${s}: the bolt crackles on 1 only`);
  check(!/role=|tabindex|<button|href=/.test(html), `${s}: nothing to tap or focus in the block`);
  check(html.includes("countdown-halo") && html.includes("--countdown-level"), `${s}: the bolt has a glow that follows its level`);
  const stageEnd = html.indexOf("</div>");
  check(html.indexOf("countdown-bolt") < stageEnd && html.indexOf("countdown-ring") < stageEnd, `${s}: the bolt and the rings are in the stage`);
  check(html.indexOf("intro-countdown-number") > stageEnd && html.indexOf("countdown-digit") > stageEnd, `${s}: the number is below the stage, never inside it (so never over the bolt)`);
  check(html.indexOf('class="countdown-block"') === 0 || html.startsWith('<div class="countdown-block"'), `${s}: the stage and the number are one column`);
  const stageHtml = html.slice(0, stageEnd);
  check(!/aria-live|role=/.test(stageHtml) && (stageHtml.match(/aria-hidden="true"/g) ?? []).length >= 3, `${s}: the stage is decorative (rings, glow and bolt hidden from screen readers)`);
}

// 3. The digit exactly as before without the rich moments.
check(
  renderToStaticMarkup(<CountdownCharge secondsLeft={3} rich={false} />) === '<p class="intro-countdown-number animate-countdown-number">3</p>',
  "without the rich moments the digit is exactly the old markup",
);

// 4. GO!
resetGoForTest();
resetSurgeForTest();
check(!document.querySelector("[data-go-release]"), "no GO layer before GO");
// The countdown noted where its stage and number were; GO is laid there.
const rect = (left: number, top: number, width: number, height: number) => ({ getBoundingClientRect: () => ({ left, top, width, height }) }) as unknown as Element;
noteGoAnchor(rect(26, 100, 322, 322), rect(120, 430, 130, 70));
const digitEl = document.createElement("p");
digitEl.className = "countdown-digit";
document.body.appendChild(digitEl);
check(!digitEl.hasAttribute("data-go-hidden"), "the number is showing before GO");
const t0 = Date.now();
check(releaseGo({ now: t0 }), "GO is released");
check(digitEl.hasAttribute("data-go-hidden"), "the countdown's number is hidden the moment GO! appears");
digitEl.remove();
const layer = document.querySelector<HTMLElement>("[data-go-release]");
check(!!layer && layer.getAttribute("aria-hidden") === "true" && layer.parentElement === document.body, "GO is one decorative layer on the body");
check(layer?.querySelector(".go-release-word")?.textContent === "GO!", "the word is GO!");
check(!!layer?.querySelector(".go-release-bolt") && !!layer?.querySelector(".go-release-edge") && !layer?.querySelector(".go-release-ring"), "the bolt bursts and one green edge flash runs; no ring leaves");
check(layer?.style.getPropertyValue("--go-stage") === "322px", "the burst is the countdown stage's size");
check((layer?.querySelector(".go-release-bolt") as Element | null)?.getAttribute("style")?.includes("left:187px;top:261px") === true, "the bolt's burst is where the stage was");
check((layer?.querySelector(".go-release-word") as HTMLElement | null)?.getAttribute("style")?.includes("left:185px;top:465px") === true, "the word takes the number's place");
check(!document.querySelector(".jz-surge"), "a normal round has no full-screen surge: the game stays visible");
releaseGo({ now: t0 + 10 });
check(document.querySelectorAll("[data-go-release]").length === 1, "a second release replaces the layer: never two");
check(!document.querySelector(".jz-surge"), "still no surge");
// The final round's alone (PR 4): the surge, once.
resetGoForTest();
releaseGo({ surge: true, now: t0 + 2000 });
check(document.querySelectorAll(".jz-surge[data-on]").length === 1, "the final round's GO starts the surge");
// One flash a round: the motifs' own gap refuses a second surge inside a second.
resetSurgeForTest();
const { surge } = await import("../src/design/motifs/surge");
check(surge(5000) === true && surge(5000 + SURGE_MIN_GAP_MS - 1) === false && surge(5000 + SURGE_MIN_GAP_MS) === true, "the surge refuses a second flash within a second");
resetSurgeForTest();
resetGoForTest();
releaseGo();
check(!!document.querySelector("[data-go-release]") && !document.querySelector(".jz-surge"), "with no anchor GO still lands (the screen's middle) and still has no surge");
await sleep(GO_HOLD_MS + 40);
check(document.querySelector("[data-go-release]")?.getAttribute("data-phase") === "2", "after the hold the word goes out");
await sleep(GO_TOTAL_MS - GO_HOLD_MS + 40);
check(!document.querySelector("[data-go-release]"), "the layer is gone after its time");
check(GO_WORD_MS < 500 && GO_IN_MS + (GO_HOLD_MS - GO_IN_MS) + GO_OUT_MS < 500, `the word and the bolt burst are under half a second (${GO_WORD_MS} ms)`);
check(GO_HOLD_MS + GO_EDGE_FADE_MS >= 1100 && GO_TOTAL_MS >= 1150 && GO_TOTAL_MS <= 1300, `the edge flash lasts about 1.2 s (${GO_TOTAL_MS} ms, fade ${GO_EDGE_FADE_MS} ms)`);
check(new RegExp(`\\.go-release\\[data-phase="2"\\] > \\.go-release-edge \\{[^}]*transition:\\s*opacity\\s+${GO_EDGE_FADE_MS}ms\\s+ease-in-out`).test(bare), "the edge flash's fade is the long, gentle one (opacity only, ease-in-out)");
check(/prefers-reduced-motion[\s\S]*\.go-release\[data-phase="2"\] > \.go-release-edge \{[^}]*transition:\s*opacity\s+900ms/.test(bare), "reduced motion fades the tint as long, with no movement");

// 5. The stylesheet.
check(!/@keyframes/.test(bare), "no keyframes: nothing in it can end hidden");
check(/\.countdown-digit\[data-go-hidden\] \{[^}]*visibility:\s*hidden/.test(bare), "the hidden number takes no space and shows nothing (visibility hidden)");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(bare), "no colour of its own: tokens only");
const goBlock = bare.match(/\.go-release \{[^}]*\}/)?.[0] ?? "";
check(/pointer-events:\s*none/.test(goBlock) && /position:\s*fixed/.test(goBlock), "the GO layer never takes a tap");
check(/\.countdown-stage \{[^}]*pointer-events:\s*none/.test(bare) && /\.countdown-block \{[^}]*pointer-events:\s*none/.test(bare), "the block never takes a tap");
const wordBlock = bare.match(/\.go-release-word \{[^}]*\}/)?.[0] ?? "";
check(/color:\s*var\(--jz-art-sheen\)/.test(wordBlock) && /-webkit-text-stroke:[^;]*var\(--jz-gold-ink\)/.test(wordBlock), "the word is white (a token that stays white on the light theme) with a gold edge");
check(/\.countdown-bolt > \.jz-charge \{[^}]*color:\s*var\(--jz-gold-ink\)/.test(bare), "the bolt is gold-ink: the same gold on dark, darker on light");
check(/\.countdown-bolt \.jz-charge-outline \{[^}]*fill:\s*currentColor/.test(bare) && !/jz-charge-fill \{[^}]*opacity/.test(bare), "the bolt's fill is solid (no opacity on it); only the empty silhouette is faint");
check(/\.countdown-block > \.countdown-digit \{[^}]*font-size/.test(bare), "the number is sized small in the block");
const reduced = bare.slice(bare.indexOf("@media (prefers-reduced-motion: reduce)"));
check(/translate\(-50%, -50%\) !important/.test(reduced) && /opacity/.test(reduced) && reduced.includes(".go-release-bolt") && reduced.includes(".go-release-word"), "reduced motion: no movement, a fade for the word and the bolt");
const edge = bare.match(/\.go-release > \.go-release-edge \{[^}]*\}/)?.[0] ?? "";
check(/box-shadow:[^;]*inset[^;]*var\(--jz-timer-1\)/.test(edge) && !/background/.test(edge), "the edge flash is the timer's first colour, an inset shadow with no fill: edges only");
const shadow = edge.match(/box-shadow:([^;]*);/)?.[1] ?? "";
check(shadow.trim().startsWith("inset") && (shadow.match(/inset/g) ?? []).length === (shadow.match(/color-mix\(/g) ?? []).length, "every layer of the edge flash is inset (it never reaches the middle)");
check(/\.go-release\[data-phase="1"\] > \.go-release-edge \{[^}]*opacity:\s*1[^}]*transition:\s*opacity\s+\d+ms/.test(bare), "the edge flash comes in at once and out in the layer's last moments (opacity only)");
check(/prefers-reduced-motion[\s\S]*\.go-release\[data-phase="1"\] > \.go-release-edge \{[^}]*opacity:\s*0\.\d+/.test(bare) && /prefers-reduced-motion[\s\S]*\.go-release\[data-phase="2"\] > \.go-release-edge \{[^}]*transition:\s*opacity/.test(bare), "reduced motion: a soft green edge tint that fades");
check(!bare.includes("go-release-ring"), "no ring leaves outward any more");
check(/inset:\s*0\s*;/.test(edge) && !bare.includes("--go-header") && !/safe-area-inset-top/.test(edge), "the edge flash is a full rectangle round the whole window: inset 0, the top edge and the header included, phone or computer");
check(/box-shadow:\s*inset 0 0 1\.5rem 0 /.test(edge) && /inset 0 0 0 2px/.test(edge), "the band is fine (a 1.5 rem soft edge and a 2 px line)");
const edgeSrc = readFileSync("src/components/moments/goEdgeFlash.ts", "utf8");
check(/export function addGoEdgeFlash/.test(edgeSrc) && /Lane C/.test(edgeSrc) && /edgeFlash\("green"\)/.test(edgeSrc) && /go-release-edge/.test(edgeSrc), "the edge flash is one small function, noted to switch to lane C's edgeFlash(\"green\")");
check(readFileSync("src/components/moments/goRelease.ts", "utf8").includes("addGoEdgeFlash(el)"), "GO draws its edge flash only through that function");
check(!/transition[^;]*(width|height|top|left|margin|box-shadow|filter)/.test(bare), "transitions on opacity and transform only");

// 6. RoundIntro's own lines are untouched.
const intro = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
for (const line of ['fx.onCountdown(secondsLeft, theme)', 'haptic("tick")', 'haptic("go")', "countdownStrike(secondsLeft)", "goStrike()", "INTRO_MS - Math.max(0, now - startedAt)", "GO_STRIKE_GRACE_MS"])
  check(intro.includes(line), `RoundIntro still holds ${line}`);
check(/aria-live="polite">\s*<CountdownCharge/.test(intro), "the number is what screen readers announce (the live region holds the countdown)");
check(intro.includes("useGoRelease(counting, startedAt, rich)") && intro.includes("<CountdownCharge"), "RoundIntro mounts the countdown and the GO release");
const hook = readFileSync("src/components/moments/useGoRelease.ts", "utf8");
check(hook.includes("INTRO_MS - Math.max(0, serverNow() - startedAt)") && hook.includes("window.setTimeout(fire, delay)"), "GO is timed to INTRO_MS on the shared clock, as the GO strike");
check(GO_RELEASE_GRACE_MS === 600 && intro.includes("GO_STRIKE_GRACE_MS = 600"), "the same grace as the GO strike");
check(INTRO_MS === 33_000 && INTRO_COUNTDOWN_MS === 3_000, "the intro's and the countdown's lengths are unchanged");
check(releaseGo.constructor.name === "Function", "releasing GO is synchronous: the round waits for nothing");
check(intro.includes("useGoRelease(counting, startedAt, rich)") && !/useGoRelease\([^)]*true\)/.test(intro), "a normal round's intro asks for no surge (the final round's is PR 4)");

win.happyDOM.abort?.();
console.log(`${failures.length ? "FAIL" : "PASS"} moments-countdown-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
