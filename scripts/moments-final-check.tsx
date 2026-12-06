/**
 * moments-final-check (lane B, PR 4, 30 Nov 2026; display only; ~2 s, happy-dom, no browser). The final round's bigger
 * intro and GO (src/components/moments, RoundIntro, RoundTitle, RoundPips):
 *  1. The final countdown crackles from the first second (a normal round's only on 1), its stage and block carry `data-final`,
 *     its rings are heavier and its halo wider (CSS), and the same markup otherwise; without the rich moments the digit is the
 *     old plain `<p>` even on the final round.
 *  2. The pip strip: one pip a round, played ones filled, this round ringed, the last pip bigger and, on the final round, gold;
 *     decorative; nothing under two rounds; static CSS (no keyframes, tokens only).
 *  3. RoundPips: the last round's pip is drawn bigger by a transform (never wider in the layout), only with the rich moments on.
 *  4. The wiring: `final` is the room's last round and never practice; NO round has a surge (Joe, 30 Nov 2026): the final
 *     round's GO is the same green edge flash with a bigger bolt burst (`useGoRelease` is given `final`); the intro header says
 *     "Final round" and the in-round header "FINAL ROUND" in gold, in the place of "Round n of N"; the round title carries the strip.
 *  6. One source of truth (Joe, 30 Nov 2026): the signal feeds lane C's `setFinalRound` (room and Daily modes, on while the final
 *     round is live, null when it ends) and lane D's `useFinalRoundSound`, in the room route and the Daily's run (AsyncRun).
 *  5. The signal other lanes hook (lastRoundSignal.ts): `isFinalRound`, `finalRoundActive` / `subscribeFinalRound` and `<html data-final-round>`,
 *     set by the room route from the final round's title through its reveal and cleared with it.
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
const { isFinalRound, finalRoundActive, setFinalRoundActive, subscribeFinalRound } = await import("../src/components/moments/lastRoundSignal");
const { FinalRoundTag } = await import("../src/components/moments/FinalRoundTag");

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
check(/\.round-strip-pip\[data-last\] \{[^}]*width:\s*16px/.test(strip(stripCss)) && /\.round-strip\[data-final\] \.round-strip-pip\[data-last\] \{[^}]*--jz-gold\b/.test(strip(stripCss)), "the last pip is bigger, gold on the final round"); // Changed with Joe's approval, 1 Dec 2026: --jz-gold, the champagne that stays light in the light theme, in place of --jz-gold-ink (the contrast fix)

// 3. RoundPips.
const pips = renderToStaticMarkup(<RoundPips currentRound={2} outcomes={["win"]} totalRounds={6} />);
check((pips.match(/<span /g) ?? []).length === 6, "RoundPips: one pip a round");
check((pips.match(/scale\(1\.5\)/g) ?? []).length === 1 && (pips.match(/h-2 w-2/g) ?? []).length === 6 && /data-final-pip=""/.test(pips), "RoundPips: only the last pip is bigger, by a transform (every pip stays h-2 w-2, so the header's widths never change)");

// 4. The wiring.
const intro = read("src/components/duel/RoundIntro.tsx");
check(/const final = !practice && isFinalRound\(round, totalRounds\);/.test(intro), "the final round is the room's last round, never practice");
check(/useGoRelease\(counting, startedAt, rich, final\)/.test(intro), "the final round alone is told to make GO's bolt burst bigger");
check(/<CountdownCharge secondsLeft=\{secondsLeft\} rich=\{rich\} final=\{final\} \/>/.test(intro), "the countdown is told it is the final round");
check(/final && rich \? <span className="intro-final-tag"[^>]*>Final round<\/span> : `Round \$\{round\} of \$\{totalRounds\}`/.test(intro), "the intro header says \"Final round\" in the place of \"Round n of N\"");
const go = read("src/components/moments/useGoRelease.ts");
check(/releaseGo\(\{ final \}\)/.test(go) && /final = false/.test(go) && !/surge/.test(go.replace(/\/\*[\s\S]*?\*\//g, "")), "a release enlarges the burst only when asked, and nothing in it surges");
const goSrc = read("src/components/moments/goRelease.ts").replace(/\/\*[\s\S]*?\*\//g, "");
check(!/surge|@\/design\/motifs/.test(goSrc), "GO's code has no surge at all");
check(/\{rich \? <RoundStrip round=\{round\} totalRounds=\{totalRounds\} \/> : null\}/.test(read("src/components/duel/RoundTitle.tsx")), "the round title draws the strip with the rich moments");

// 5. The signal.
check(isFinalRound(6, 6) && isFinalRound(7, 6) && !isFinalRound(5, 6) && !isFinalRound(0, 6) && isFinalRound(1, 1) && !isFinalRound(1, 0), "isFinalRound: true on the last round (and past it), false before it, never on round 0");
let heard = 0;
const off = subscribeFinalRound(() => heard++);
check(!finalRoundActive() && !document.documentElement.hasAttribute("data-final-round"), "the signal starts off, with no attribute");
setFinalRoundActive(true);
check(finalRoundActive() && document.documentElement.hasAttribute("data-final-round") && heard === 1, "on: the signal, <html data-final-round> and one notice");
setFinalRoundActive(true);
check(heard === 1, "a repeat is not heard again");
setFinalRoundActive(false);
check(!finalRoundActive() && !document.documentElement.hasAttribute("data-final-round") && heard === 2, "off: the signal, the attribute and one notice");
off();
setFinalRoundActive(true);
check(heard === 2, "an unsubscribed listener hears nothing");
setFinalRoundActive(false);
const route = read("src/routes/duel.$code.tsx");
check(/isFinalRound\(round, duel\.round_count \?\? TOTAL_ROUNDS\) &&\s*\(phase === "round_title" \|\| phase === "intro" \|\| phase === "puzzle" \|\| phase === "reveal"\)/.test(route) && /setFinalRoundActive\(finalNow\);\s*return \(\) => setFinalRoundActive\(false\);/.test(route), "the room route sets the signal from the final round's title through its reveal and clears it on leaving");
check(/duel\?\.status === "in_progress"/.test(route.slice(route.indexOf("const finalNow"), route.indexOf("const finalNow") + 200)), "never outside a room in progress (the lobby, the finish)");
check(/label=\{`Round \$\{round\} of \$\{duel\.round_count \?\? TOTAL_ROUNDS\}`\}\s*\{\.\.\.finalLabel\}/.test(route) && /const finalLabel: \{ label\?: React\.ReactNode \} = richMoments && isFinalRound\(round, duel\.round_count \?\? TOTAL_ROUNDS\) \? \{ label: <FinalRoundTag \/> \} : \{\};/.test(route), "the in-round header's label stays \"Round n of N\" (room-rounds-check's line) and the gold tag overrides it on the final round (the rich moments)");
// 6. One source of truth.
const run = read("src/components/async/AsyncRun.tsx");
check(/import \{ setFinalRound \} from "@\/lib\/feel\/finalRound";/.test(route) && /setFinalRound\(finalNow && phase === "puzzle" \? \{ mode: "room"/.test(route) && /return \(\) => setFinalRound\(null\);/.test(route), "the room route calls lane C's setFinalRound (room mode) while the final round is live, and clears it");
check(/useFinalRoundSound\(finalNow\);/.test(route) && !/useFinalRoundSound\([^)]*round_count/.test(route) && (route.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the room route feeds lane D's useFinalRoundSound with the signal, once, not its own round >= round_count");
check(/isFinalRound\(stepRound, roundCount\)/.test(run) && /setFinalRoundActive\(finalNow\);/.test(run) && /setFinalRound\(finalNow && step\.kind === "puzzle" \? \{ mode: "daily"/.test(run) && /return \(\) => setFinalRound\(null\);/.test(run), "the Daily's run extends the signal to its last round and calls setFinalRound (daily mode) while it is live");
// Changed with Joe's approval, 6 Dec 2026 (Lane D crowd removal: the Daily's crowd bed is gone, so only the hook is asserted).
check(/useFinalRoundSound\(finalNow\);/.test(run) && (run.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the Daily's run feeds lane D's hook from its one value");
check(!/(score|result|standing)/i.test(run.slice(run.indexOf("const finalNow"), run.indexOf("const finalNow") + 420)), "the signal reads no score, result or standing");

const tagHtml = renderToStaticMarkup(<FinalRoundTag />);
check(/>FINAL ROUND</.test(tagHtml) && tagHtml.length < 120, "the tag reads FINAL ROUND");
const tagCss = strip(read("src/components/moments/roundStrip.css"));
check(/\.final-round-tag \{[^}]*--jz-gold-ink[^}]*\}/.test(tagCss), "FINAL ROUND is gold");
check(/html\[data-final-round\] \[data-game-frame-header\][^{]*\{[^}]*box-shadow:\s*0 1px 0 /.test(tagCss), "a fine gold line under the header for the whole round: a box-shadow, so no layout moves");

// 7. The pip strip's contrast (Joe, 1 Dec 2026: the final round's pips were dark on dark in the light theme). The title's backdrop is
// near-black behind the final round and in the dark theme (--background #0B0B0F, up to #1F232F at the strip in a lit round) and a
// mid grey in the light theme's rounds 1–5 (measured at the strip: #BCB9B5 to #9A9A9C). The strip uses fixed tokens only, plus a
// fine dark ring on every pip; each pip must be at least 3:1 against every one of those backdrops through its fill or its ring (WCAG 1.4.11).
{
  const tokens = read("src/design/tokens.css");
  const hex = (name: string) => tokens.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))![1]!;
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => ((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))(v / 255)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number[], b: number[]) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };
  const over = (fg: number[], alpha: number, bg: number[]) => fg.map((v, i) => Math.round(v * alpha + bg[i]! * (1 - alpha)));
  const sheen = rgb(hex("jz-art-sheen"));
  const gold = rgb(hex("jz-gold"));
  const black = [0, 0, 0];
  const css = strip(stripCss);
  check(!/--jz-text\b|--jz-gold-ink|--jz-white\b/.test(css.slice(css.indexOf(".round-strip-pip {"), css.indexOf(".intro-final-tag"))), "the strip uses no token that turns dark in the light theme (--jz-text, --jz-gold-ink, --jz-white)");
  check(/--jz-art-sheen: #FFFFFF/i.test(tokens) && !/jz-art-sheen:/.test(tokens.slice(tokens.indexOf(':root[data-theme="light"]'))), "--jz-art-sheen stays white in the light theme");
  check(/\.round-strip-pip \{[^}]*box-shadow:\s*0 0 0 1px color-mix\(in srgb, black 60%, transparent\)/.test(css), "every pip has the fine dark ring (a box-shadow: nothing moves)");
  const backdrops: [string, number[]][] = [["near-black (the final round, the dark theme)", rgb("#0B0B0F")], ["lit navy (a dark-theme round)", rgb("#1F232F")], ["light-theme grey, lightest", rgb("#BCB9B5")], ["light-theme grey, darkest", rgb("#9A9A9C")]];
  const pips: [string, number[], number][] = [["an unplayed pip (white outline 60 %)", sheen, 0.6], ["a played pip (white 72 %)", sheen, 0.72], ["this round's pip and the final pip (gold)", gold, 1]];
  for (const [bn, bg] of backdrops)
    for (const [pn, fg, a] of pips) {
      const fill = ratio(over(fg, a, bg), bg);
      const ring = ratio(over(black, 0.6, bg), bg);
      check(Math.max(fill, ring) >= 3, `${pn} on ${bn}: ${Math.max(fill, ring).toFixed(1)}:1 (fill ${fill.toFixed(1)}, ring ${ring.toFixed(1)})`);
    }
}

console.log(`${failures.length ? "FAIL" : "PASS"} moments-final-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
