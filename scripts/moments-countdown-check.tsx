/**
 * moments-countdown-check (lane B, 29 Nov 2026; display only; ~2 s, happy-dom, no browser). Proves the round intro's
 * 3-2-1 and GO (src/components/moments):
 *  1. The bolt's fill and the rings follow the second on the clock (3 → ⅓ and one ring, 2 → ⅔ and two, 1 → full and three),
 *     held (a late arrival or reload shows the right frame), the crackle only on 1; the bolt glows with its level.
 *  2. The bolt is the hero and the number sits small below it, outside the stage, never over it, and is what is announced.
 *  3. Without the rich moments (the celebrations off, reduced effects) the digit is drawn exactly as before.
 *  4. GO! is one layer on the body: the bolt's burst, the word and one green edge flash (lane C's shared edgeFlash("green", "go"), 1.2 s, a full
 *     rectangle round the whole window, the header included; an inset shadow, no fill, so the middle of the game stays
 *     visible; one small function, goEdgeFlash.ts, whose length is lane C's EDGE_GO_MS, 1200 ms; the lines marked "Changed with Joe's
 *     approval, 30 Nov 2026" are this check's rewrite for "go"), laid where the countdown's bolt and
 *     number were; pointer-events none, the layer gone in under half a second, never two at once. NO round has a
 *     full-screen surge (the game stays visible; the final round's GO is the same, with a bigger bolt burst), and the countdown's
 *     number is hidden the moment GO! appears.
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
const { releaseGo, resetGoForTest, noteGoAnchor, GO_TOTAL_MS, GO_HOLD_MS, GO_IN_MS, GO_OUT_MS } = await import("../src/components/moments/goRelease");
const { onEdgeFlash, EDGE_GO_MS } = await import("../src/lib/feel/edge"); // Changed with Joe's approval, 30 Nov 2026: EDGE_GO_MS in place of EDGE_FLASH_MS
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
check(!document.querySelector("[data-go-release]"), "no GO layer before GO");
// The countdown noted where its stage and number were; GO is laid there.
const rect = (left: number, top: number, width: number, height: number) => ({ getBoundingClientRect: () => ({ left, top, width, height }) }) as unknown as Element;
noteGoAnchor(rect(26, 100, 322, 322), rect(120, 430, 130, 70));
const digitEl = document.createElement("p");
digitEl.className = "countdown-digit";
document.body.appendChild(digitEl);
check(!digitEl.hasAttribute("data-go-hidden"), "the number is showing before GO");
const edgeEvents: { tone: string; kind: string }[] = [];
const offEdge = onEdgeFlash((e) => edgeEvents.push({ tone: e.tone, kind: e.kind }));
const t0 = Date.now();
check(releaseGo({ now: t0 }), "GO is released");
check(edgeEvents.length === 1 && edgeEvents[0]!.tone === "green" && edgeEvents[0]!.kind === "go", `GO asks lane C's shared screen edge for ONE green "go" flash (${JSON.stringify(edgeEvents)})`); // Changed with Joe's approval, 30 Nov 2026: kind "go" in place of "flash"
check(digitEl.hasAttribute("data-go-hidden"), "the countdown's number is hidden the moment GO! appears");
digitEl.remove();
const layer = document.querySelector<HTMLElement>("[data-go-release]");
check(!!layer && layer.getAttribute("aria-hidden") === "true" && layer.parentElement === document.body, "GO is one decorative layer on the body");
check(layer?.querySelector(".go-release-word")?.textContent === "GO!", "the word is GO!");
check(!!layer?.querySelector(".go-release-bolt") && !layer?.querySelector(".go-release-edge") && !layer?.querySelector(".go-release-ring"), "the bolt bursts; the edge flash is the shared layer's, not drawn in GO's own layer; no ring leaves");
check(layer?.style.getPropertyValue("--go-stage") === "322px", "the burst is the countdown stage's size");
check((layer?.querySelector(".go-release-bolt") as Element | null)?.getAttribute("style")?.includes("left:187px;top:261px") === true, "the bolt's burst is where the stage was");
check((layer?.querySelector(".go-release-word") as HTMLElement | null)?.getAttribute("style")?.includes("left:185px;top:465px") === true, "the word takes the number's place");
check(!document.querySelector(".jz-surge") && !layer?.hasAttribute("data-final"), "a normal round has no full-screen surge and no final mark: the game stays visible");
releaseGo({ now: t0 + 10 });
check(document.querySelectorAll("[data-go-release]").length === 1, "a second release replaces the layer: never two");
check(!document.querySelector(".jz-surge"), "still no surge");
// The final round's GO (PR 4): the same layer and the same green edge flash, marked so its bolt bursts bigger; still no surge.
resetGoForTest();
const edgeBefore = edgeEvents.length;
releaseGo({ final: true });
check(document.querySelector("[data-go-release]")?.hasAttribute("data-final") === true && !document.querySelector(".jz-surge"), "the final round's GO is marked for the bigger bolt burst, with NO surge");
check(edgeEvents.length === edgeBefore + 1 && edgeEvents.at(-1)!.tone === "green" && edgeEvents.at(-1)!.kind === "go", "the final round's GO asks for the same single green \"go\" edge flash"); // Changed with Joe's approval, 30 Nov 2026: kind "go" in place of "flash"
check(/\.go-release\[data-final\]\[data-phase="1"\] \.go-release-bolt[^{]*\{[^}]*scale\(2\.6\)/.test(bare) && /scale\(1\.8\)/.test(bare), "the final burst is bigger (2.6×, a normal round's 1.8×)");
resetGoForTest();
releaseGo();
check(!!document.querySelector("[data-go-release]") && !document.querySelector(".jz-surge"), "with no anchor GO still lands (the screen's middle) and still has no surge");
await sleep(GO_HOLD_MS + 40);
check(document.querySelector("[data-go-release]")?.getAttribute("data-phase") === "2", "after the hold the word goes out");
await sleep(GO_TOTAL_MS - GO_HOLD_MS + 40);
check(!document.querySelector("[data-go-release]"), "the layer is gone after its time");
check(GO_TOTAL_MS < 500 && GO_IN_MS + (GO_HOLD_MS - GO_IN_MS) + GO_OUT_MS < 500, `GO! is under half a second (${GO_TOTAL_MS} ms)`);
check(EDGE_GO_MS === 1200, `GO's edge flash is 1.2 s (${EDGE_GO_MS} ms), lane C's FEEL_TIMINGS.goFlashMs`); // Changed with Joe's approval, 30 Nov 2026: 1200 ms in place of a 600–1500 ms range

// 5. The stylesheet.
check(!/@keyframes/.test(bare), "no keyframes: nothing in it can end hidden");
check(/\.countdown-digit\[data-go-hidden\] \{[^}]*visibility:\s*hidden/.test(bare), "the hidden number takes no space and shows nothing (visibility hidden)");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(bare), "no colour of its own: tokens only");
const goBlock = bare.match(/\.go-release \{[^}]*\}/)?.[0] ?? "";
check(/pointer-events:\s*none/.test(goBlock) && /position:\s*fixed/.test(goBlock), "the GO layer never takes a tap");
check(/\.countdown-stage \{[^}]*pointer-events:\s*none/.test(bare) && /\.countdown-block \{[^}]*pointer-events:\s*none/.test(bare), "the block never takes a tap");
const wordBlock = bare.match(/\.go-release-word \{[^}]*\}/)?.[0] ?? "";
// Changed with approval, 24 Dec 2026 (Joe's adviser): the signed countdown's "GO!" is cream, was white (--jz-art-sheen).
check(/color:\s*var\(--jz-metal-gold-1\)/.test(wordBlock) && /-webkit-text-stroke:[^;]*var\(--jz-gold-ink\)/.test(wordBlock), "the word is the signed cream (a token that stays cream on the light theme) with a gold edge");
check(/\.countdown-bolt > \.jz-charge \{[^}]*color:\s*var\(--jz-gold-ink\)/.test(bare), "the bolt is gold-ink: the same gold on dark, darker on light");
check(/\.countdown-bolt \.jz-charge-outline \{[^}]*fill:\s*currentColor/.test(bare) && !/jz-charge-fill \{[^}]*opacity/.test(bare), "the bolt's fill is solid (no opacity on it); only the empty silhouette is faint");
check(/\.countdown-block > \.countdown-digit \{[^}]*font-size/.test(bare), "the number is sized small in the block");
const reduced = bare.slice(bare.indexOf("@media (prefers-reduced-motion: reduce)"));
check(/translate\(-50%, -50%\) !important/.test(reduced) && /opacity/.test(reduced) && reduced.includes(".go-release-bolt") && reduced.includes(".go-release-word"), "reduced motion: no movement, a fade for the word and the bolt");
check(!/go-release-edge/.test(bare), "no edge-flash rules of its own in GO's stylesheet: the shared layer draws it");
const edgeSrc = readFileSync("src/components/moments/goEdgeFlash.ts", "utf8");
check(/export function goEdgeFlash/.test(edgeSrc) && /edgeFlash\("green", "go"\)/.test(edgeSrc) && !/createElement/.test(edgeSrc), "the edge flash is one small function calling lane C's edgeFlash(\"green\", \"go\")"); // Changed with Joe's approval, 30 Nov 2026: "go" in place of the default flash
check(readFileSync("src/components/moments/goRelease.ts", "utf8").includes("goEdgeFlash();"), "GO draws its edge flash only through that function");
offEdge();
check(!/transition[^;]*(width|height|top|left|margin|box-shadow|filter)/.test(bare), "transitions on opacity and transform only");

// 6. RoundIntro's own lines are untouched.
const intro = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
for (const line of ['fx.onCountdown(secondsLeft, theme)', 'haptic("tick")', 'haptic("go")', "countdownStrike(secondsLeft)", "goStrike()", "armStart(root.current,", 'onGo(() => haptic("go"))'])
  check(intro.includes(line), `RoundIntro still holds ${line}`);
check(/aria-live="polite">\s*<CountdownCharge/.test(intro), "the number is what screen readers announce (the live region holds the countdown)");
check(intro.includes("useGoRelease(counting, startedAt, rich, final)") && intro.includes("<CountdownCharge"), "RoundIntro mounts the countdown and the GO release");
const hook = readFileSync("src/components/moments/useGoRelease.ts", "utf8");
// 24 Dec 2026 (Joe's practice and countdown flow brief): GO waits for the round's first playable frame, so these two lines assert that
// order. Were: the hook has "INTRO_MS - Math.max(0, serverNow() - startedAt)" and "window.setTimeout(fire, delay)", "GO is timed to
// INTRO_MS on the shared clock, as the GO strike"; and GO_RELEASE_GRACE_MS === 600 with GO_STRIKE_GRACE_MS = 600, "the same grace as the GO strike".
check(hook.includes("onGo(() => releaseGo({ final }))") && !/setTimeout|INTRO_MS/.test(hook), "GO is released by the start gate, never on a timer");
check(/return onGo\(\(\) => \{\s*if \(final\) goStrike\("final"\);\s*else goStrike\(\);/.test(intro) && /for \(const fn of g\.go\) fn\(\);/.test(readFileSync("src/components/moments/startGate.ts", "utf8")), "the word, the strike and the haptic go off together, on the round's first playable frame");
check(INTRO_MS === 33_000 && INTRO_COUNTDOWN_MS === 3_000, "the intro's and the countdown's lengths are unchanged");
check(releaseGo.constructor.name === "Function", "releasing GO is synchronous: the round waits for nothing");
check(intro.includes("useGoRelease(counting, startedAt, rich, final)") && !/useGoRelease\([^)]*true\)/.test(intro) && /const final = !practice && isFinalRound\(round, totalRounds\);/.test(intro), "no round's intro asks for a surge: `final` (the room's last round, never practice) only enlarges the bolt burst (moments-final-check)");

win.happyDOM.abort?.();
console.log(`${failures.length ? "FAIL" : "PASS"} moments-countdown-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
