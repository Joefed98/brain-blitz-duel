/**
 * moments-final-check (lane B, PR 4, 30 Nov 2026; display only; ~2 s, happy-dom, no browser). The final round's bigger
 * intro and GO (src/components/moments, RoundIntro, RoundTitle, RoundPips):
 *  1. The final countdown crackles from the first second (a normal round's only on 1), its stage and block carry `data-final`,
 *     its rings are heavier and its halo wider (CSS), and the same markup otherwise; without the rich moments the digit is the
 *     old plain `<p>` even on the final round.
 *  2. The pip strip: one pip a round, played ones filled, this round ringed, the last pip bigger and, on the final round, gold;
 *     decorative; nothing under two rounds; static CSS (no keyframes, tokens only).
 *  3. RoundPips: the last round's pip is drawn bigger by a transform (never wider in the layout), only with the rich moments on.
 *  4. RoundIntro's wiring: `final` is the room's last round and never practice; the full GO surge is for it ALONE (`useGoRelease`
 *     is given `final`, a normal round's GO never surges: moments-countdown-check proves the surge itself); its header says
 *     "Final round" in the place of "Round n of N"; the round title carries the strip.
 *
 *   bun scripts/moments-final-check.tsx
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window: win, document: win.document, HTMLElement: win.HTMLElement });

const { CountdownCharge } = await import("../src/components/moments/CountdownCharge");
const { RoundStrip } = await import("../src/components/moments/RoundStrip");
const { RoundPips } = await import("../src/components/duel/RoundPips");

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const read = (p: string) => readFileSync(p, "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");

// 1. The countdown.
for (const s of [3, 2, 1]) {
  const normal = renderToStaticMarkup(<CountdownCharge secondsLeft={s} rich />);
  const final = renderToStaticMarkup(<CountdownCharge secondsLeft={s} rich final />);
  check(!normal.includes("data-final"), `${s}: a normal round's countdown carries no final mark`);
  check((final.match(/data-final=""/g) ?? []).length === 2, `${s}: the final countdown's block and stage carry the final mark`);
  check(final.includes("data-crackle"), `${s}: the final bolt crackles from the first second`);
  check((s === 1) === normal.includes("data-crackle"), `${s}: a normal bolt still crackles on 1 only`);
  check(final.replace(/ data-final=""/g, "").replace(/ data-crackle=""/g, "") === normal.replace(/ data-crackle=""/g, ""), `${s}: otherwise the very same markup`);
  check((final.match(/class="countdown-ring"/g) ?? []).length === 3 && final.includes(`>${s}</p>`), `${s}: three rings and the number, as before`);
  check(renderToStaticMarkup(<CountdownCharge secondsLeft={s} rich={false} final />) === `<p class="intro-countdown-number animate-countdown-number">${s}</p>`, `${s}: without the rich moments the digit is the old plain one, even on the final round`);
}
const css = strip(read("src/components/moments/countdown.css"));
check(/\.countdown-stage\[data-final\] \.countdown-ring \{[^}]*stroke-width:\s*1\.4/.test(css), "the final rings are heavier");
check(/\.countdown-stage\[data-final\] \.countdown-halo \{[^}]*width:\s*100%/.test(css), "the final halo is wider");
check(!/@keyframes/.test(css), "still no keyframes in the countdown's stylesheet");

// 2. The strip.
const html = renderToStaticMarkup(<RoundStrip round={3} totalRounds={6} />);
check((html.match(/class="round-strip-pip"/g) ?? []).length === 6, "one pip a round");
check((html.match(/data-state="done"/g) ?? []).length === 2 && (html.match(/data-state="now"/g) ?? []).length === 1 && (html.match(/data-state="next"/g) ?? []).length === 3, "two played, this round, three to come");
check((html.match(/data-last=""/g) ?? []).length === 1 && html.lastIndexOf("data-last") > html.lastIndexOf('data-state="next"') - 40, "exactly one last pip, the last of them");
check(!html.includes("data-final") && html.includes('aria-hidden="true"'), "a normal round's strip carries no final mark and is hidden from a screen reader");
check(renderToStaticMarkup(<RoundStrip round={6} totalRounds={6} />).includes('data-final=""'), "the final round's strip carries the final mark");
check(renderToStaticMarkup(<RoundStrip round={1} totalRounds={1} />) === "", "a one-round room has no strip");
const stripCss = read("src/components/moments/roundStrip.css");
check(!/@keyframes|animation|transition/.test(strip(stripCss)), "the strip is static: no keyframe, animation or transition to end hidden");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(strip(stripCss)), "the strip's stylesheet is tokens only");
check(/\.round-strip-pip\[data-last\] \{[^}]*width:\s*16px/.test(strip(stripCss)) && /\.round-strip\[data-final\] \.round-strip-pip\[data-last\] \{[^}]*--jz-gold-ink/.test(strip(stripCss)), "the last pip is bigger, gold on the final round");

// 3. RoundPips.
const pips = renderToStaticMarkup(<RoundPips currentRound={2} outcomes={["win"]} totalRounds={6} />);
check((pips.match(/<span /g) ?? []).length === 6, "RoundPips: one pip a round");
check((pips.match(/scale\(1\.5\)/g) ?? []).length === 1 && (pips.match(/h-2 w-2/g) ?? []).length === 6 && /data-final-pip=""/.test(pips), "RoundPips: only the last pip is bigger, by a transform (every pip stays h-2 w-2, so the header's widths never change)");

// 4. The wiring.
const intro = read("src/components/duel/RoundIntro.tsx");
check(/const final = !practice && round >= totalRounds;/.test(intro), "the final round is the room's last round, never practice");
check(/useGoRelease\(counting, startedAt, rich, final\)/.test(intro), "the full GO surge is given to the final round alone");
check(/<CountdownCharge secondsLeft=\{secondsLeft\} rich=\{rich\} final=\{final\} \/>/.test(intro), "the countdown is told it is the final round");
check(/final && rich \? <span className="intro-final-tag"[^>]*>Final round<\/span> : `Round \$\{round\} of \$\{totalRounds\}`/.test(intro), "the intro header says \"Final round\" in the place of \"Round n of N\"");
const go = read("src/components/moments/useGoRelease.ts");
check(/releaseGo\(\{ surge: withSurge \}\)/.test(go) && /withSurge = false/.test(go), "a release surges only when asked (the default is no surge)");
check(/\{rich \? <RoundStrip round=\{round\} totalRounds=\{totalRounds\} \/> : null\}/.test(read("src/components/duel/RoundTitle.tsx")), "the round title draws the strip with the rich moments");

console.log(`${failures.length ? "FAIL" : "PASS"} moments-final-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
