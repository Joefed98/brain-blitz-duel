# The TV view on older smart TVs: options and cost

24 December 2026, the fix list sweep. A report only: the build target is unchanged.

## Which TVs are affected

The makers' own tables give the browser engine in each model year:

| Year | LG webOS | Samsung Tizen | What joulz.uk/tv does there |
|---|---|---|---|
| 2021 | not looked up | 6.0, Chromium 76 | no styling at all |
| 2022 | 22, Chromium 87 | 6.5, Chromium 85 | no styling at all |
| 2023 | 23, Chromium 94 | 7.0, Chromium 94 | no styling at all |
| 2024 | 24, Chromium 108 | 8.0, Chromium 108 | styled, but mixed colours are missing |
| 2025 | not in LG's table | 9.0, Chromium 120 | works, by version |
| 2026 | not in LG's table | 10.0, Chromium 130 | works, by version |

Sources: [LG, Web API and Web Engine](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine),
[Samsung, Web Engine Specifications](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html).
A TV keeps its engine for life unless the maker ships a platform upgrade. Chromecast, Fire TV and games consoles were not
looked up. Nothing here was run on a real TV or an old browser: it is read from the code and the versions above.

## Why

- `@layer` needs Chromium 99. Below it the browser skips everything inside a layer, which is nearly all our styling
  (Tailwind 4 puts its own there too).
- `color-mix()` needs 111. Below it each of those colours is dropped. The source has 985 of them, 7 in the TV's own sheet.
- `dvh` needs 108, `:has()` and `@container` 105.
- In the code, `structuredClone` (98) is used by the replay and `toSorted` (110) by the shared screen frame.

## Lowering the build target alone does not fix it

Tried today on the TV's stylesheet with Lightning CSS, the tool that would do it, set to Chrome 87: the `@layer` stayed, and
so did all 7 `color-mix()`, all 7 `dvh` and the `:has()`. It can only work out a mix of two fixed colours, and ours mix
design tokens.

## Options

| | What it is | Reaches | Cost | Risk |
|---|---|---|---|---|
| A | A plain line on old TVs: "This TV's browser is too old. Open joulz.uk/tv on a laptop or a newer streaming stick." | everyone gets an answer, no old TV gains the view | small: under a day | low; needs its own inline styles and a script old browsers can run |
| B | A separate stylesheet for `/tv` only: layers flattened and tokens fixed to the dark theme when it is built, plus stand-ins for the two code features | roughly 2022 on (Chromium 85+) | medium: about a week, then upkeep each time the TV view, cards or backdrop change | medium; needs a build step, a check, and testing on real TVs |
| C | A small standalone TV page, plain code and styles, reading the same TV data | could go back to 2019 | large: two weeks or more, and a second copy of every TV moment | high; the two versions drift apart |
| D | The whole app built for old browsers | the same as B | large, and every phone downloads more | high; not advised |

The times are for a person's work and are estimates.

## Recommendation

Do A now: today an old TV shows a broken page with no reason given. Decide on B once there is a sign that players use the
TV's own browser rather than a laptop or a stick. A line in the analytics for "opened /tv on an engine below 111" would
answer that, and could ship with A.
