# Proposed checks for Joe’s review

[Signed visuals and open decisions](README.md) · [Complete existing check inventory and purposes](../round-3/CHECKS.md)

**No approval or edits to checks.** These are proposed replacements against main `546142874`. Each minus line is verbatim. Each plus line is the proposed text. Ranges refer to the original source. Keep every other assertion, including the unchanged colour boundaries, warning cues, label, scoring, arena, world bounds and privacy guards. Recheck line numbers after integrating #729, where the ping block starts at 205.

Review the clock independently of layout, rooms and the conditional settings and desktop hunks. The proposed selectors, context field, CSS formatting and keyframe name are future contracts. The tests would require the corresponding implementation. Keep the panel’s three looks, fill pulse, bonus subline and score track for this proposal. Remove the obsolete race hold and return everywhere only if the Cabinet also keeps its race visible. Otherwise retain its hold tests in a separate panel fixture.

## 01 · Countdown and motion

`scripts/frame-timer-check.tsx`

[L93–96](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L93-L96) · Exercise every supported combination.

```diff
-// 3. Markup in every look and place.
-type Look = "bar" | "ring" | "chip";
-for (const kind of ["bar", "ring", "chip"] as Look[]) {
-  for (const place of ["header", "panel"] as const) {
+// 3. One header look and all panel looks.
+type Look = "bar" | "ring" | "chip";
+for (const place of ["header", "panel"] as const) {
+  for (const kind of (place === "header" ? ["ring"] : ["bar", "ring", "chip"]) as Look[]) {
```

[L99–99](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L99-L99) · Supply a real motif.

```diff
-        <TimerLookContext.Provider value={{ kind, place }}>
+        <TimerLookContext.Provider value={{ kind, place, gameType: "sudoku" }}>
```

[L104–104](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L104-L104) · Cover both sides of the swap, rounding and expiry.

```diff
-    const cases: Array<[number, TimerStep]> = [[90_000, 1], [60_000, 2], [40_000, 3], [20_000, 4], [9_000, 5], [0, 5]];
+    const cases: Array<[number, TimerStep]> = [[90_000, 1], [60_000, 2], [40_000, 3], [20_000, 4], [10_001, 4], [10_000, 5], [9_001, 5], [9_000, 5], [8_000, 5], [7_000, 5], [6_000, 5], [5_000, 5], [4_000, 5], [3_000, 5], [2_000, 5], [1_000, 5], [1, 5], [0, 5]];
```

[L110–110](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L110-L110) · Allow exactly the remaining seconds in the header only. The non-smooth fixture steps in whole seconds. Keep the existing spoken label assertion.

```diff
-      check(html.replace(/<[^>]*>/g, "") === "", `${tag}: no text, so no numbers, at ${ms}`);
+      const numeric = place === "header" && ms <= 10_000;
+      const expected = numeric ? String(Math.ceil(ms / 1000)) : "";
+      check(html.replace(/<[^>]*>/g, "") === expected, `${tag}: exact text at ${ms}`);
+      check((html.match(/data-countdown-digit/g) ?? []).length === Number(numeric), `${tag}: one digit host only at the finish`);
+      if (numeric) check(/<span(?=[^>]*data-countdown-digit)(?=[^>]*aria-hidden="true")[^>]*>\d+<\/span>/.test(html), "the visible number adds no second announcement");
+      check(html.includes("data-frame-motif") === (place === "header" && !numeric), `${tag}: motif until the swap`);
+      if (place === "header") {
+        const offset = Number(/stroke-dashoffset="([\d.]+)"/.exec(html)?.[1]);
+        check(Math.abs(offset - 100 * (1 - Math.ceil(ms / 1000) / 90)) < 0.001, `whole-round arc at ${ms}`);
+        check(html.includes("data-timer-pulse") === (ms > 0 && ms <= 10_000), `pulse gate at ${ms}`);
+      }
```

[L127–127](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L127-L127) · Scope the old pulse to panels. Require the proposed gentle curve on the number alone, a steady ring and a full-strength motion override.

```diff
-check(/\[data-timer-pulse\]/.test(timerCss) && /animation:\s*frame-timer-pulse 1s/.test(timerCss), "the pulse runs once a second");
+check(/\[data-timer-pulse\]/.test(timerCss) && /animation:\s*frame-timer-pulse 1s/.test(timerCss), "the pulse runs once a second");
+const digit = '.game-timer[data-timer-place="header"][data-timer-pulse] [data-countdown-digit]';
+const pulseRules = timerRules.match(/[^{}]+\{[^{}]*animation:\s*frame-timer-pulse\b[^{}]*\}/g) ?? [];
+check(pulseRules.length > 0 && pulseRules.every(r => r.trim().startsWith('.game-timer[data-timer-place="panel"][data-timer-pulse]')), "legacy fill pulse is panel only");
+const compact = (s: string) => s.replace(/\s+/g, " ").trim();
+check(compact(timerRules).includes(digit + " { animation: header-digit-pulse 1s ease-in-out infinite; }"), "one gentle cycle per second on the digit");
+check(compact(timerRules).includes("@keyframes header-digit-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.95; } }"), "brightness only, no size, movement or flash");
+check(/\[data-countdown-digit\]\s*\{[^}]*color:\s*var\(--jz-timer-5\)/.test(timerRules), "red digit through zero");
+check(compact(reduced).includes(digit + " { animation: none; opacity: 1; }"), "reduced motion keeps the red digit steady");
```

## 02 · Name and footprint

`scripts/header-line-check.tsx`

[L37–49](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L37-L49) · Give the name its own fitting box and move the motif into the clock.

```diff
-  const at = (needle: string) => html.indexOf(needle);
-  check(at("data-frame-cat-line") > -1 && at("data-frame-cat-line") < at("data-frame-motif") && at("data-frame-motif") < at("data-frame-name"), "the category line stands before the motif, the motif before the name");
-  check(/aria-hidden="true"/.test(html.slice(at("data-frame-cat-line") - 10, at("data-frame-motif"))), "the category line is decoration (no label)");
-  // Changed with Joe's approval, 4 Dec 2026 (stage 12 PR 1: motifs): GameMotif is drawn at 16 x 16 with a -1 px margin,
-  // so it occupies the header's 14 px slot (16 - 2).
-  check(/width="16"[^>]*height="16"|height="16"[^>]*width="16"/.test(html) && /game-frame-motif-svg/.test(html), "the motif is drawn at 16 x 16");
-  check(/margin:\s*-1px/.test(rule(css, ".game-frame-motif-svg")), "the motif's -1 px margin keeps it to the 14 px slot");
-  const line = rule(css, ".game-frame-cat-line");
-  check(/width:\s*2px/.test(line) && /height:\s*14px/.test(line) && /background:\s*var\(--category-accent\)/.test(line) && /margin-right:\s*-2px/.test(line), "the category line is 2 x 14 px in --category-accent, 4 px from the motif (the 6 px gap less 2)");
-  check(/gap:\s*6px/.test(rule(css, ".game-frame-label")), "the label's flex gap is 6 px");
-  const text = rule(css, ".game-frame-label-text");
-  // Changed with Joe's approval, 5 Dec 2026 (the no-"…" rule): the name fits (FitText) or takes two lines, never an ellipsis.
-  check(/font-size:\s*13px/.test(text) && /font-weight:\s*var\(--jz-weight-regular\)/.test(text) && /color:\s*var\(--jz-text-3\)/.test(text) && !/text-overflow:\s*ellipsis/.test(text) && /<FitText data-frame-name="" className="game-frame-label-text">/.test(read("src/components/frame/FrameLabel.tsx")) && /\.game-frame-header:has\(\.game-frame-label-text\[data-fit-wrap\]\) \.game-frame-line\s*\{\s*top:\s*29px;/.test(css), "the name is 13 px regular, muted, one line; too long, it shrinks to 10 px, then takes two lines with the round line under it, never \"…\"");
+  check(html.includes("data-frame-name") && html.includes("Apex") && !/data-frame-cat-line|data-frame-motif/.test(html), "one name without a duplicate motif or stripe");
+  const text = rule(css, ".game-frame-label-text");
+  check(/font:\s*var\(--jz-type-heading\)/.test(text) && !/text-overflow:\s*ellipsis/.test(text) && /<FitText data-frame-name/.test(read("src/components/frame/FrameLabel.tsx")), "bold Archivo heading with fitted full text");
```

[L55–58](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L55-L58) · Check the 64 px start, 56 px end inset and the single room row. Measure final width separately.

```diff
-check(/--hl-free:\s*max\(120px,\s*calc\(100cqw - 139px\)\)/.test(css), "the strip's width is 100cqw - 139px (204 px at 375, 219 px at 390)");
-check(/width:\s*var\(--hl-free\)/.test(rule(css, ".game-frame-line")) && /height:\s*18px/.test(rule(css, ".game-frame-line")), "the round line is one width and 18 px tall");
-check(/width:\s*28px/.test(css) && /width:\s*44px;\s*height:\s*8px/.test(css), "the ring is 28 px and the chip 44 x 8 px in the header");
-check(/line-height:\s*24px/.test(css), "the number's line is 24 px");
+check(/--hl-free:\s*calc\(100cqw - 120px\)/.test(css), "room width excludes the dial and menu");
+check(/width:\s*var\(--hl-free\)/.test(rule(css, ".game-frame-line")) && /height:\s*22px/.test(rule(css, ".game-frame-line")), "22 px race row");
+check(/width:\s*46px;\s*height:\s*46px/.test(css), "46 px header dial");
```

[L62–62](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L62-L62) · Keep ping placement without masking the race.

```diff
-check(/<div data-header-left className="game-frame-left">[\s\S]*?\{ping\}\s*<\/div>/.test(shell), "the ping lies over the left cell (the label and line are its children, so a finish ping hides them)");
+check(/<div data-header-left className="game-frame-left">[\s\S]*?\{ping\}\s*<\/div>/.test(shell), "the ping stays in the left cell");
```

## 03 · Motif placement

`scripts/game-motifs-check.tsx`

[L199–199](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L199-L199) · Check the new owner.

```diff
-  ["score bug", "src/components/frame/FrameLabel.tsx", /<GameMotif[^>]*data-frame-motif/],
+  ["header clock", "src/components/duel/TimerBar.tsx", /<GameMotif[^>]*data-frame-motif/],
```

[L212–214](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L212-L214) · Limit the larger motif to this one placement.

```diff
-// Each placement sits inside its line: none grows a box (sizes 12–20 here, the line heights they sit in are larger).
-for (const [, file] of PLACEMENTS) {
-  for (const m of readFileSync(file, "utf8").matchAll(/<GameMotif[^>]*size=\{(\d+)\}/g)) check(Number(m[1]) <= 20, `${file}: a ${m[1]} px motif stays within its line`);
+for (const [name, file] of PLACEMENTS) {
+  const sizes = [...readFileSync(file, "utf8").matchAll(/<GameMotif[^>]*size=\{(\d+)\}/g)].map(m => Number(m[1]));
+  if (name === "header clock") check(sizes.length === 1 && sizes[0] === 28, "one 28 px motif in the ring");
+  else for (const size of sizes) check(size <= 20, `${file}: a ${size} px motif stays within its line`);
```

## 04 · Phone bounds

`scripts/safe-area-screens-check.tsx`

[L451–451](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L451-L451) · Measure actual title and control.

```diff
-    left: box(header?.querySelector("[data-header-left]") ?? null),
+    left: box(nameEl ?? null),
+    menu: box(header?.querySelector("[data-game-menu-button]") ?? null),
```

[L550–551](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L550-L551) · Replace the centre constraint with the signed geometry.

```diff
-        const centre = g.playCentre ?? g.width / 2;
-        if (!g.timer || !near(g.timer.x + g.timer.w / 2, centre)) fails.push(`timer centre ${g.timer ? g.timer.x + g.timer.w / 2 : "?"}: want ${centre}${g.playCentre !== null ? " (the play space between the rail and the room panel)" : ""}`);
+        if (!g.header || !g.timer || !near(g.timer.x, g.header.x + 8) || !near(g.timer.y, top + 3) || !near(g.timer.w, 46) || !near(g.timer.h, 46)) fails.push("expected 46 px left dial");
+        if (!F.menu || F.menu.w < 44 || F.menu.h < 44 || F.menu.y < top || F.menu.y + F.menu.h > top + 52 || F.menu.x < 0 || F.menu.x + F.menu.w > g.width) fails.push("menu target outside header or below 44 px");
```

[L555–555](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L555-L555) · Keep the full name at readable size.

```diff
-        else if (F.name.cut || F.name.lines > 2) fails.push(`name "${F.name.text}" cut (${F.name.lines} line(s), ${F.name.size}px)`);
+        else if (F.name.size < 10 || F.name.cut || F.name.lines > 2) fails.push(`name "${F.name.text}" cut (${F.name.lines} line(s), ${F.name.size}px)`);
```

[L562–563](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L562-L563) · Guard both name edges.

```diff
-        if (F.left && g.timer && F.left.x + F.left.w > g.timer.x - 8 + 0.5) fails.push(`left half ${(g.timer.x - F.left.x - F.left.w).toFixed(1)}px from the timer (want ≥ 8)`);
-        const rightStart = Math.min(...F.right.map((r) => r.x));
+        const rightStart = Math.min(...F.right.map((r) => r.x));
+        if (!F.left || !g.timer || F.left.x < g.timer.x + g.timer.w + 7.5 || F.left.x + F.left.w > rightStart + 0.5) fails.push("name collides with dial or score");
```

## 05 · Arcade bounds

`scripts/arcade-play-check.ts`

[L684–684](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L684-L684) · Check one left dial without moving the game.

```diff
-    if (!m.timer || Math.abs(m.timer.x + m.timer.w / 2 - w / 2) > 1) problems.push(`${at}: header timer not centred`);
+    if (m.timers !== 1 || !m.header || !m.timer || Math.abs(m.timer.x - m.header.x - 8) > 1 || Math.abs(m.timer.y - m.header.y - 3) > 1 || Math.abs(m.timer.w - 46) > 1 || Math.abs(m.timer.h - 46) > 1) problems.push(`${at}: expected one 46 px left timer`);
```

## 06 · Gold score

`scripts/score-bug-check.tsx`

[L123–123](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L123-L123) · Keep the live score source and test the share line in its remaining panel placement.

```diff
-check(/data-score-source="run"/.test(tiltRoom) && /\|Score\|0\|/.test(text(tiltRoom)) && /game-frame-score-line-fill/.test(tiltRoom) && /scaleX\(0\)/.test(tiltRoom) && !/412|2nd of 6/.test(tiltRoom), "markup: a live game shows its score (0 before the first reading) and the line at that share, not the total or the place");
+check(/data-score-source="run"/.test(tiltRoom) && /\|Score\|0\|/.test(text(tiltRoom)) && !/game-frame-score-line|412|2nd of 6/.test(tiltRoom), "header shows the live score alone");
+const panelRun = draw({ type: "tilt", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" }, "panel");
+check(/game-frame-score-line-fill/.test(panelRun) && /scaleX\(0\)/.test(panelRun), "panel keeps the score share");
```

[L125–126](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L125-L126) · Keep the accessible best and move the visual tick assertion to panel.

```diff
-// Changed with Joe's approval, 30 Nov 2026 (the header build).
-check(/data-score-source="run"/.test(tiltPractice) && /data-score-best/.test(tiltPractice) && /left:66%/.test(tiltPractice) && /<span class="sr-only">Best 132<\/span>/.test(tiltPractice), "markup: a live game in Practice shows its score and your best as a tick at 66 % of the line (for screen readers \"Best 132\"), not as text");
+check(/data-score-source="run"/.test(tiltPractice) && !/game-frame-score-line|data-score-best/.test(tiltPractice) && /<span class="sr-only">Best 132<\/span>/.test(tiltPractice), "header keeps best available to screen readers");
+const panelBest = draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: 132 }, "panel");
+check(/data-score-best/.test(panelBest) && /left:66%/.test(panelBest), "practice panel keeps the 66% best tick");
```

[L132–132](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L132-L132) · Separate the quiet Best label from its gold number.

```diff
-check(/data-score-source="best"/.test(flipPractice) && /\|Best 132\|/.test(text(flipPractice)) && !/game-frame-score-line|game-frame-score-value/.test(flipPractice), "markup: a game whose HUD shows the score shows Best 132 in quiet text, no line");
+check(/data-score-source="best"/.test(flipPractice) && /\|Best\|132\|/.test(text(flipPractice)) && /game-frame-score-value/.test(flipPractice) && !/game-frame-score-line/.test(flipPractice), "Best with a gold value and no track");
```

[L184–185](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L184-L185) · Check the score colour instead of the removed stripe.

```diff
-  const rule = hl.match(/\.game-frame-cat-line\s*\{([^}]*)\}/)?.[1] ?? "";
-  check(/width:\s*2px/.test(rule) && /height:\s*14px/.test(rule) && /background:\s*var\(--category-accent\)/.test(rule) && /margin-right:\s*-2px/.test(rule), "the category colour is a 2 x 14 px line in --category-accent, 4 px before the motif (6 px flex gap less 2)");
+  check(!/\.game-frame-cat-line\s*\{/.test(hl), "no category stripe beside the dial");
+  check(/\.game-frame-header \.game-frame-score-value\s*\{[^}]*color:\s*var\(--jz-gold\)/.test(cssRules), "gold header score");
```

## 07 · Tied racers

`scripts/race-strip-check.tsx`

[L43–43](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L43-L43) · Expose the tie to assistive technology without altering rank.

```diff
-check(rules.raceStripLabel(field) === "You are 2nd of 4 in the race", `the label names place and field (${rules.raceStripLabel(field)})`);
+check(rules.raceStripLabel(field) === "You are tied for 2nd of 4 in the race", `the label names place and field (${rules.raceStripLabel(field)})`);
```

[L55–55](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L55-L55) · Expose the tie to assistive technology without altering rank.

```diff
-check((drawn.match(/role="img"/g) ?? []).length === 1 && /aria-label="You are 2nd of 4 in the race"/.test(drawn), "one accessible label for the whole strip");
+check((drawn.match(/role="img"/g) ?? []).length === 1 && /aria-label="You are tied for 2nd of 4 in the race"/.test(drawn), "one accessible label for the whole strip");
```

[L116–116](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L116-L116) · Add a display offset to real progress, preserving motion constraints.

```diff
-check(/translateX\(calc\(var\(--racer-at\) \* 100cqw\)\)/.test(code) && /transition: transform 150ms linear/.test(code) && !/@keyframes/.test(code), "dots move by transform only, with no keyframes");
+check(/translateX\(calc\(var\(--racer-at\) \* 100cqw \+ var\(--race-offset, 0px\)\)\)/.test(code) && /transition: transform 150ms linear/.test(code) && !/@keyframes/.test(code), "dots move by transform only, with no keyframes");
```

[L121–121](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L121-L121) · Keep the enlarged markers inside a single row.

```diff
-check(/\.game-frame-line \.race-strip \{[^}]*height: 18px/.test(lineCss), "in the header's round line the strip is 18 px tall and takes no row of its own");
+check(/\.game-frame-line \.race-strip \{[^}]*height: 22px/.test(lineCss), "in the header's round line the strip is 22 px tall and takes no row of its own");
```

## 08 · Six racers and the event strip

`scripts/strip-fit-check.ts`

[L57–62](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L57-L62) · Two pairs share places. The player is tied for second.

```diff
-const RACERS = [
-  { id: "1", colour: "#E2C07A", progress: 0.55, me: true },
-  { id: "2", colour: "#4FA3FF", progress: 0.62 },
-  { id: "3", colour: "#FF7A59", progress: 0.7 },
-  { id: "4", colour: "#9A7BFF", progress: 0.31 },
-];
+const RACERS = [
+  { id: "1", colour: "#4FA3FF", progress: 0.51, me: true },
+  { id: "2", colour: "#E2C07A", progress: 0.49 },
+  { id: "3", colour: "#FF7A59", progress: 0.49 },
+  { id: "4", colour: "#9A7BFF", progress: 0.50 },
+  { id: "5", colour: "#DC5185", progress: 0.51 },
+  { id: "6", colour: "#A6E3A1", progress: 0.52 },
+];
```

[L160–160](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L160-L160) · Require the event outside the header, six separate visible markers and a flag. This depends on a real event host for every tested game.

```diff
-          const ocShown = /Double points/.test(await headerText(page));
+          const header = page.locator("[data-game-frame-header]");
+          const race = header.locator("[data-race-strip]");
+          const event = page.locator("[data-game-event-strip]");
+          const ocShown = await event.isVisible() && /Overcharge\s*×2/.test(await event.innerText()) &&
+            !/Double points|Overcharge|×2/i.test(await headerText(page)) &&
+            await header.locator("[data-game-event-strip], [data-overcharge], [data-line-overcharge]").count() === 0;
+          const clear = await race.evaluate(el => {
+            const dots = Array.from(el.querySelectorAll("[data-race-dot]"));
+            const rects = dots.map(d => d.getBoundingClientRect());
+            const row = el.getBoundingClientRect();
+            return row.width >= innerWidth - 120.5 && row.height === 22 && dots.length === 6 &&
+              el.querySelectorAll("[data-me]").length === 1 && el.querySelectorAll("[data-race-tie]").length === 2 &&
+              dots.every((d, i) => {
+                const r = rects[i]!;
+                const size = d.hasAttribute("data-me") ? 16 : 12;
+                return d.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
+                  r.width >= size && r.height >= size && r.left >= row.left && r.right <= row.right &&
+                  rects.every((b, j) => i === j || b.right <= r.left || b.left >= r.right);
+              });
+          });
+          if (!clear || !await race.locator("[data-race-flag]").isVisible()) failures.push(`${tag}: race obscured during Overcharge`);
```

[L167–167](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L167-L167) · Require the full field before the bonus.

```diff
-          if (fedDots < 2) failures.push(`${tag}: the fed strip drew ${fedDots} dots`);
+          if (fedDots !== RACERS.length) failures.push(`${tag}: the fed strip drew ${fedDots} dots`);
```

[L169–169](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L169-L169) · Report the new placement failure.

```diff
-          if (!ocShown) failures.push(`${tag}: Overcharge's "Double points" line didn't show`);
+          if (!ocShown) failures.push(`${tag}: expected Overcharge ×2 in the event strip alone`);
```

[L179–179](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L179-L179) · Check final width, accessible label and ownership before closing the page.

```diff
-          const finalShown = /final round/i.test(await headerText(last));
+          const finalHeader = last.locator("[data-game-frame-header]");
+          const privateRace = finalHeader.locator("[data-race-strip]");
+          const finalShown = await finalHeader.locator('[data-final-round-tag][aria-label="Final round"]').innerText() === "FINAL";
+          const onlyMine = await privateRace.locator("[data-race-dot][data-me]").isVisible() &&
+            await privateRace.locator("[data-race-tie]").count() === 0 &&
+            await privateRace.getAttribute("aria-label") === "Your position on the track; the others are hidden in the final round" &&
+            ((await privateRace.boundingBox())?.width ?? 0) >= w - 170.5;
```

[L182–182](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L182-L182) · A missing personal marker also fails.

```diff
-          if (finalDots > 1) failures.push(`${tag}, final round: ${finalDots} dots drawn (only your own may show)`);
+          if (finalDots !== 1 || !onlyMine) failures.push(`${tag}, final round: ${finalDots} dots drawn (only your own may show)`);
```

## 09 · Private final

`scripts/moments-final-check.tsx`

[L121–121](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/moments-final-check.tsx#L121-L121) · Keep the spoken meaning with the shorter visible tag.

```diff
-check(/>FINAL ROUND</.test(tagHtml) && tagHtml.length < 120, "the tag reads FINAL ROUND");
+check(/>FINAL</.test(tagHtml) && /aria-label="Final round"/.test(tagHtml), "compact FINAL tag with its full accessible name");
```

## 10 · Header independence

`scripts/header-overcharge-check.tsx`

[L36–45](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L36-L45) · Remove the bonus slot and preserve the track.

```diff
-  const oc = rule(line, ".game-frame-line-oc");
-  check(/color:\s*var\(--jz-gold-ink\)/.test(oc), "the line's text is Overcharge's gold (--jz-gold-ink)");
-  check(/position:\s*absolute/.test(oc) && /line-height:\s*24px/.test(oc) && /height:\s*24px/.test(oc) && /top:\s*-3px/.test(oc), "the text is laid over the slot, 24 px centred on the 18 px line (no width or height of its own)");
-  check(/text-align:\s*center/.test(oc) && /left:\s*0/.test(oc) && /right:\s*0/.test(oc), "the text is centred in the strip's slot");
-  check(/font-size:\s*min\(var\(--jz-size-heading\),\s*[\d.]+cqw\)/.test(oc) && /font-weight:\s*var\(--jz-weight-bold\)/.test(oc), "the text is at the score's size (--jz-size-heading, Archivo 800), fitted down to the slot");
-  check(/container:\s*frame-line-slot \/ inline-size/.test(rule(line, ".game-frame-line-slot")), "the slot is the text's container (its width fits the text)");
-  // Changed with Joe's approval, 5 Dec 2026 (the no-"…" rule): the text fits (FitText) or takes two lines, never an ellipsis.
-  check(!/text-overflow:\s*ellipsis/.test(oc) && /<FitText data-line-overcharge="" className="game-frame-line-oc">/.test(read("src/components/frame/HeaderLine.tsx")) && /line-height:\s*12px/.test(rule(line, ".game-frame-line-oc[data-fit-wrap]")), "the text is one line; too wide, it shrinks to 10 px, then takes two 12 px lines, never \"…\"");
-  const slot = rule(line, ".game-frame-line-slot");
-  check(/height:\s*18px/.test(slot) && /flex:\s*1 1 auto/.test(slot) && /min-width:\s*0/.test(slot), "the slot is the strip's place: 18 px, filling the line");
+  check(!/game-frame-line-oc/.test(line) && !/useOvercharge|data-line-overcharge/.test(read("src/components/frame/HeaderLine.tsx")), "no header bonus slot or subscription");
+  const slot = rule(line, ".game-frame-line-slot");
+  check(/height:\s*22px/.test(slot) && /flex:\s*1 1 auto/.test(slot) && /min-width:\s*0/.test(slot), "race fills its 22 px slot");
```

[L47–54](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L47-L54) · Remove the hold mechanism if both placements keep racing. Retain reduced motion.

```diff
-  const held = rule(strip, ".race-strip[data-race-held]");
-  check(/visibility:\s*hidden/.test(held) && !/display\s*:/.test(held), "the held strip is hidden by visibility (it keeps its width)");
-  const ret = rule(strip, ".race-strip[data-race-return] .race-strip-dot");
-  check(/transition:\s*transform 600ms/.test(ret), "the return glides 600 ms, transforms only");
-  check(/\.race-strip\[data-race-calm\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "with reduced motion the dots jump (the return included)");
-  check(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.race-strip\[data-race-return\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "the system's reduced motion stops the return's glide too");
-  const { RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
-  check(RACE_RETURN_MS === 600, "RACE_RETURN_MS is the CSS's 600 ms");
+  check(!/data-race-held|data-race-return/.test(strip) && !/useOverchargeHold/.test(read("src/components/frame/RaceStrip.tsx")), "no freeze or return");
+  check(/\.race-strip\[data-race-calm\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "calm dots step");
```

[L76–76](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L76-L76) · Drop the retired timeout import.

```diff
-  const { RaceStripContext, RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
+  const { RaceStripContext } = await import("../src/components/frame/RaceStrip");
```

[L121–121](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L121-L121) · Cover the requested field and both extremes.

```diff
-  for (const players of [2, 16]) {
+  for (const players of [2, 6, 16]) {
```

[L133–134](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L133-L134) · Keep the race accessible during the window.

```diff
-    check(/^Double points · \d+s$/.test(text(s.host)), `${tag}: during the window "Double points · Ns" stands on the line (${text(s.host)})`);
-    check(!!strip(s.host) && strip(s.host)!.hasAttribute("data-race-held") && strip(s.host)!.getAttribute("aria-hidden") === "true", `${tag}: during the window the strip is held: still in the markup, hidden and aria-hidden`);
+    check(text(s.host) === "" && !!strip(s.host) && !strip(s.host)!.matches('[data-race-held], [aria-hidden="true"]'), `${tag}: race remains exposed during Overcharge`);
```

[L136–136](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L136-L136) · Require fresh positions.

```diff
-    check(dotsOf(s.host).join() === shown, `${tag}: during the window the dots stay where they were as the racers move`);
+    check(dotsOf(s.host).length === players && dotsOf(s.host).join() !== shown, `${tag}: dots update during Overcharge`);
```

[L139–139](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L139-L139) · Keep the header score independent.

```diff
-    check(!!s.host.querySelector('[data-header-bug] [data-overcharge=""]'), `${tag}: the score's fine line still glows in the header`);
+    check(!s.host.querySelector("[data-header-bug] [data-overcharge]"), `${tag}: no header glow`);
```

[L144–146](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L144-L146) · No deferred reveal.

```diff
-    check(strip(s.host)!.hasAttribute("data-race-return"), `${tag}: after the window the dots glide to their new places`);
-    await settle(RACE_RETURN_MS + 60);
-    check(!strip(s.host)!.hasAttribute("data-race-return"), `${tag}: the glide ends after ${RACE_RETURN_MS} ms`);
+    check(!strip(s.host)!.hasAttribute("data-race-return"), `${tag}: no return glide`);
```

[L172–173](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L172-L173) · Protect the final even during the bonus.

```diff
-    check(order.join() === "tag,strip,text", `final round: FINAL ROUND, then the held strip, then the text (${order.join()})`);
-    check(dotsOf(s.host).length === 1 && strip(s.host)!.hasAttribute("data-race-held"), "final round: your own dot only, held");
+    check(order.join() === "tag,strip", "final tag and race alone");
+    check(dotsOf(s.host).length === 1 && !!strip(s.host)?.querySelector("[data-race-dot][data-me]") && !strip(s.host)!.matches('[data-race-held], [aria-hidden="true"]'), "only your own marker, still exposed");
```

[L184–184](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L184-L184) · Keep solo headers free of event copy.

```diff
-      check(/^Double points · \d+s$/.test(text(s.host)) && !strip(s.host), `${tag}: during the window the text alone sits on the line`);
+      check(!s.host.querySelector("[data-header-line]") && !strip(s.host) && text(s.host) === "", `${tag}: no line during bonus`);
```

## 11 · Finish pings

`scripts/app-moments-check.tsx`

[L203–206](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/app-moments-check.tsx#L203-L206) · Protect the ring and race when a ping temporarily occupies the name row.

```diff
-  check(/\[data-frame="puzzle"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*inset: auto 12px auto 12px;\s*top: calc\(100% \+ 2px\);/.test(gfx), "a puzzle's finished strip sits under the header (below the timer bar)");
-  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*bottom: 10px;/.test(gfx), "an arcade's strip ends above the bar");
-  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\]:has\(> \[data-finished-ping\]\) > :not\(\[data-finished-ping\]\) \{\s*visibility: hidden;/.test(gfx), "the lines under an arcade's strip are hidden while it shows");
-  check(/keep\.push\(box\(el, "timer bar"\)\)/.test(read("scripts/room-extras-check.ts")), "room-extras-check keeps the strip off the timer bar");
+  check(/\[data-frame="puzzle"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*inset: auto 12px auto 12px;\s*top: calc\(100% \+ 2px\);/.test(gfx), "a puzzle's finished strip sits under the header");
+  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*top: 0;\s*height: 28px;/.test(gfx), "arcade ping occupies the title row");
+  check(/\[data-header-left\]:has\(> \[data-finished-ping\]\) > \.game-frame-label \{\s*visibility: hidden;/.test(gfx), "only the name yields");
+  const extras = read("scripts/room-extras-check.ts");
+  check(extras.includes('box(el, "timer")') && extras.includes('box(el, "race strip")'), "ping clearance covers timer and race");
```

## 12 · Collision detection

`scripts/room-extras-check.ts`

[L147–148](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-extras-check.ts#L147-L148) · Retain the preceding timer exclusion and panel bar protection.

```diff
-  // The timer bar (Joe, 15 Nov 2026: the strip never over it) runs along the header's foot, outside the timer's own box.
-  for (const el of document.querySelectorAll(".game-timer-bar")) keep.push(box(el, "timer bar"));
+  for (const el of document.querySelectorAll(".game-timer-bar")) keep.push(box(el, "timer bar"));
+  for (const el of document.querySelectorAll("[data-game-frame-header] [data-race-strip]")) keep.push(box(el, "race strip"));
```

## 13 · Conditional panel preference

`scripts/game-controls-check.ts`

[L108–108](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L108-L108) · Only if Joe keeps the setting for panels. L91–107 continue testing the existing values, storage, default and override.

```diff
-check(/role="timer"/.test(tb) && /aria-label=/.test(tb), "the timer keeps its role and accessible label in every look");
+check(/role="timer"/.test(tb) && /aria-label=/.test(tb), "the timer keeps its role and accessible label in every look");
+check(shell.includes('data-game-timer="ring"') && shell.includes('kind: "ring", place: "header"'), "saved preferences cannot change the live header");
+check(shell.includes('kind: gameTimer, place: "panel"'), "panel honours the saved look");
+const settingsPage = readFileSync(join(ROOT, "src/components/settings/SettingsPage.tsx"), "utf8");
+check(settingsPage.includes(">Panel timer</span>") && settingsPage.includes('label="Panel timer"') && !settingsPage.includes('label="Game timer"'), "visible and accessible labels explain scope");
```

## 14 · Separate desktop probe correction

`scripts/desktop-geometry-check.tsx`

[L236–238](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L236-L238) · Independent of the visual sign-off. The selected element already has the role and attributes. Inspect the element itself and the rendered panel shapes.

```diff
-    seconds: timer?.querySelector("span") ? parseFloat(getComputedStyle(timer.querySelector("span")!).fontSize) : 0,
-    timerLook: timer?.querySelector("[data-timer-look]")?.getAttribute("data-timer-look") ?? null,
-    timerLabel: timer?.querySelector("[role='timer']")?.getAttribute("aria-label") ?? null,
+    panelText: timer?.textContent?.trim() ?? "",
+    panelRing: box(timer?.querySelector(".game-timer-ring") ?? null),
+    panelChip: box(timer?.querySelector(".game-timer-chip-fill")?.parentElement ?? null),
+    timerLook: timer?.getAttribute("data-timer-look") ?? null,
+    timerLabel: timer?.getAttribute("aria-label") ?? null,
```

[L308–314](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L308-L314) · Conditional on keeping the existing colour-only panel designs. Reject unknown modes, missing shapes, absent labels and stray text. Retain the existing panel placement and timer count.

```diff
-  // Changed with Joe's approval, 15 Nov 2026 (timer bar only by default): the default bar shows its seconds only in the
-  // last 10 s, so it may instead show the bar with its accessible label ("N seconds remaining"); the ring and chip keep
-  // their seconds (at least 15 px). Exactly one timer still.
-  if (m.timerLook === "bar") {
-    if (!m.timerLabel || !/\d+ seconds? remaining/.test(m.timerLabel)) problems.push(`the timer bar has no accessible label (${m.timerLabel})`);
-    if (!m.timerBar || m.timerBar.w < 100 || m.timerBar.h < 4) problems.push(`the timer bar is not drawn (${fmt(m.timerBar)})`);
-  } else if (m.seconds < 15 - 0.5) problems.push(`timer seconds ${m.seconds}px (at least 15)`);
+  if (m.panelText) problems.push("unexpected panel timer text");
+  if (!m.timerLabel || !/^\d+ seconds remaining$/.test(m.timerLabel)) problems.push("missing panel timer label");
+  if (m.timerLook === "bar") {
+    if (!m.timerBar || m.timerBar.w < 100 || m.timerBar.h < 4) problems.push(`the timer bar is not drawn (${fmt(m.timerBar)})`);
+  } else if (m.timerLook === "ring") {
+    if (!m.panelRing || m.panelRing.w <= 0 || m.panelRing.h <= 0) problems.push("missing panel ring");
+  } else if (m.timerLook === "chip") {
+    if (!m.panelChip || m.panelChip.w <= 0 || m.panelChip.h <= 0) problems.push("missing panel chip");
+  } else problems.push("unknown panel timer");
```
