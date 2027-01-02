# Joulz design rules

Version 1 · 6 Nov 2026 · replaces `docs/design-system.md`

These rules are the single source for how Joulz looks. Every build session reads this file before touching UI.
If something you need isn't here, use the nearest rule and flag it in the PR; don't invent a new value.

The look in one line: **a live sports broadcast for brain games.** Navy-black, ring gold for winning and acting,
cyan for live, angled cuts, big confident numbers, calm everywhere except the moments that matter.

Settled 6 Nov: navy-black background, angled cuts on primary elements only, cyan as the one cool accent, category
colours kept on game screens, art drawn in-house (no paid commissions).

---

## 1. Hard rules for every session

1. **Tokens only.** No hex, rgb() or hsl() values outside `src/design/tokens.css`. No Tailwind arbitrary values
   (`text-[13px]`, `rounded-[14px]`, `h-[52px]`, `bg-[#…]`). Use the token or the component.
2. **Components first.** Use the shared components in `src/design/components/`. Never restyle a raw `<button>`,
   build a new card class, or copy a sheet.
3. **One font: Archivo.** In app screens and game chrome (intro, frame, reveal). Game art inside the play area
   is the exception (section 9): Press Start 2P for Retro art and JetBrains Mono where canvas art names it. No Space Grotesk, Inter, Saira, Manrope or JetBrains Mono in new work.
4. **Gold means act, you, or first place.** Nothing else is gold. At most one gold button per screen.
   The Joulz group's `--group-joulz` (#C08400, Joe, 25 Dec 2026) is a deep bolt, not this gold: it marks that group's
   games like any other `--group-*` and is never used for act, you or first. Its chip text stays that deep.
5. **Gradients only on metal.** Gold buttons, the podium, medals, trophies and rank emblems. No gradient text, no
   glow or sheen on app chrome. Game worlds may glow; the frame around them may not. **The current texture on metal
   only:** the faint drifting lines (`Current`, section 7) go on those same metal surfaces and nowhere else, never on
   a panel, a button face, text or a game world. **The one named exception: `LiveWord`** (section 5; stage 4, 30 Nov
   2026, Joe): its arrival runs a band of light clipped to the letters, then soft pulses, and rests in a flat colour.
   No other text in app chrome may carry a gradient but one more, signed by Joe on 25 Dec 2026: **the round title's giant
   number** (`.mstage-num`, the room moments' round 2), white into its category's colour at the foot. Nothing else.
   **App chrome is lit (the tab pages, Joe, 24 Dec 2026; every app screen since 2 Jan 2027, "one style"):** every page sits
   on the slate and its cards, pills, switches and buttons carry one gradient face, a light top edge and a drop shadow
   (section 5, "The set"). App chrome is anything inside `[data-skin]`; a game's screen, board and arena are not it and
   keep the flat faces and the rule above.
   **The second named exception: the reveal arc's glow** (answer reveal redesign, 4 Dec 2026, Joe): the arc round
   the score on the answer reveal may glow in its own colour (`--jz-arc-1`…`--jz-arc-5`, by the score reached; the
   strongest on gold, which always means a star), over a thin dark edge (`--jz-arc-edge`). Only that arc; nothing else
   on the reveal or in app chrome glows.
   **The results screens' named exception** (24 Dec 2026, Joe's signed mockups, `docs/design/room-finish/final` on PR 846):
   standings, head to head, the winner reveal, the match finish and the leaderboards all sit on one slate gradient with
   a soft sheen at the top (`.jz-results-bg`: `--jz-results-top`, `--jz-results-bottom`, `--jz-results-sheen`; ask for
   it with `PhoneShell results`, never copy it). On the reveal and the finish, light may also cross the trophy and the
   winner's card once (a sweep), stand behind the trophy (rays) and settle as a glow, and the winner's card lands with
   one cyan burst. These lights only watch the show: they start on its beats and change no timing. Reduce Motion and
   Battery saver show the settled look.
   **The opening's named exception** (25 Dec 2026, Joe): the launch images and the opening's first moment lie on black running
   down to navy (`--jz-icon-navy-mid`, `--jz-icon-navy`), which fades to `--jz-bg` as the bolt charges. The bolt there and in the
   loading mark is the app icon's own (`src/design/bolt-art.css`, drawn by `scripts/brand-icons.ts`), never grey or empty: in the
   opening it starts as the same bolt unlit, a dark gold, and the icon's full bright gold and glow rise through it. The icon's ground is `linear-gradient(160deg, --jz-icon-ground-1, --jz-icon-ground-2)`.
   The `--jz-icon-*` tokens are for the icon and the opening only.
   **The no-clock round's named exception** (25 Dec 2026, Joe's signed sheets, `docs/build-dec-2026/no-clock/README.md`): practice
   with no clock is the one pale play screen. The press of "No clock" lets pale light spread from the silver button over the
   page, and the header, the frame round the board, the sheets and their buttons stay pale from there to the end (the
   `--jz-lights-*` tokens, the same in both themes), with "No clock, no score" always in the header, so it can never be taken
   for a scored round. The board keeps its own colours. Nothing else may use those tokens. Under Reduce Motion nothing spreads.
   **The slate on the room screens** (24 Dec 2026, Joe): Rooms, the lobby, Match found, finished early and the TV stand
   on the results screens' slate and soft sheen (`.jz-results-bg`; ask for it with `PhoneShell results`, never copy it).
   Match found also lights each half of the page in its player's colour, meeting in cyan. Nothing else there glows.
   **Ranked story's named exception** (30 Dec 2026, Joe's signed final set, PR 1010; `docs/rated/story.md`): the season, rival,
   mastery and moment pages stand on the player's tier light (`--jz-light-<tier>-1` to `-3` over `--jz-story-top` and
   `--jz-story-bottom`, one still beam across), the tier emblem large on it. Ask for it with `StoryPage` or `TierGround`
   (`src/components/story/StoryParts.tsx`), never copy it. The full pages stay dark in both themes. Nothing on them moves by itself.
   **The TV game show's named exception** (25 Dec 2026, Joe's signed round 3, PR 896; `docs/live/tv-show.md`): a room's television,
   where the show is on, is one dark set in both themes (`--jz-show-*`), lit from above: slate in play, warm for the standings, black
   but for who matters in a last round that is played in the dark. Each player's stack is flat, in their own colour, with the round's
   points a brighter block on top. Nothing under 28 px of 1080, the logo always with its bolt. `src/components/tv/show/` only.
6. **Sentence case.** Capitals only for the JOULZ wordmark, room codes and the LIVE tag, set with
   `text-transform: uppercase` (not typed in capitals) so screen readers read words, not letters.
   **Ranked's named exceptions** (Joe's signed mockups of 13 Dec 2026, built 2 Jan 2027): "Accept" on match found
   (`docs/rated/accept.md`), the "Tale of the tape" caption (`docs/rated/tape.md`) and "Overcharge" in the duel score bar
   (`docs/rated/score-bar.md`, also gold: a third place gold is not act, you or first).
7. **Curly apostrophes and quotes** in every string players read: ’ “ ”.
8. **Every animation ends visible.** Under reduced motion, elements jump to their final visible state.
   Exception: the calm versions named in this file (the calm fades, the charge filling in four steps, the timer's steady red) run their calm form instead, and still end in a visible state.
9. **No change to gameplay** in any design PR. Scores, timings, hit areas and seeds stay identical.

---

## 2. Colour

All values live in `src/design/tokens.css` as `--jz-*` custom properties. The old `--th-*` and `--ap-*` aliases
and the `th-*` / `ap-*` classes were retired in S1 (27 Nov 2026): screens name the tokens, the `jz-*` classes and the
shared components directly.

### Neutrals

| Token | Value | Use | Contrast on surface |
|---|---|---|---|
| `--jz-bg` | `#06080F` | Page background | — |
| `--jz-bg-raised` | `#0B0F1C` | Tab bar, sticky footers | — |
| `--jz-surface` | `#0F1424` | Panels, rows, cards, secondary buttons | — |
| `--jz-surface-2` | `#1E2640` | Secondary buttons, empty progress, dividers that need weight | — |
| `--jz-line` | `#1E2640` | Hairlines and rules | — |
| `--jz-well` | `#06080F` | Inputs and the segmented switch's track: a well, the page colour sunk into its panel with an inset top shadow (`--jz-well-shadow`), so a field is clearly darker than the panel round it | — |
| `--jz-text` | `#EEF2FF` | Main text | 16.4:1 |
| `--jz-text-2` | `#B5C6DD` | Secondary text on tinted panels | 10.5:1 |
| `--jz-text-3` | `#8F9BBF` | Meta text, captions, inactive tabs | 6.6:1 |

### Accents

| Token | Value | Meaning |
|---|---|---|
| `--jz-gold` | `#E2C07A` | Gold text, icons, the bolt, active tab, scores you set |
| `--jz-gold-metal` | `linear-gradient(165deg, #FBEDC4 0%, #E6C67E 34%, #D2AC5E 68%, #EED79C 100%)` | Gold buttons, first place, medals |
| `--jz-gold-ledge` | `#A8843E` | The solid 4 px ledge under a gold button's metal face |
| `--jz-on-gold` | `#06080F` | Text and icons on gold (9.3:1 at the darkest point) |
| `--jz-cyan` | `#22E4FF` | Live, info, links, done, "up" movement (replaces the old teal `#2ED3B7`); never a win or loss |
| `--jz-cyan-panel` | `#112A3A` | Tinted panel for head-to-head and "next up" moments, and the public game's date tile (its day label in `--jz-cyan`) |
| `--jz-red` | `#FF3B5C` | LIVE tag, wrong, errors, "down" movement |
| `--jz-silver` / `--jz-bronze` | `#C9D3EA` / `#D9A066` | Second and third place numerals |

Colour is never the only signal: right and wrong also carry a tick or cross, up and down carry an arrow.

### Results, Joules and places

| Token | Value | Meaning |
|---|---|---|
| `--jz-win` | `#16C35B` | Wins: a tick on green |
| `--jz-loss` | `#E5243F` | Losses: a cross on red |
| `--jz-joules` | `#C6FF3D` | Joules (electric lime), always with the small bolt mark |
| `--jz-place-1` | `#E2C07A` | 1st place text |
| `--jz-place-2` | `#D3DCEF` | 2nd place text |
| `--jz-place-3` | `#E2AB76` | 3rd place text |

- **Wins and losses are a green tick and a red cross, everywhere.** A win is a tick on `--jz-win`, a loss a cross
  on `--jz-loss`, never the colour alone and never cyan.
- **Red words on an app screen are `--jz-loss-lit`** (#FF8090 dark, #B81C33 light): a failed request, a delete, a clear,
  a rating going down. It reads at 4.5 : 1 or more on the page, a lit card and a quiet button. Games keep their own.
- **Cyan stays for live and information** (live, info, links, done, "up" movement), not for results.
- **Joules use electric lime only, never gold.** Every Joules amount is `--jz-joules` and carries the small bolt
  mark beside it; gold stays for act, you and first place (hard rule 4).
- **Places 1st to 3rd are written in their medal colour wherever places are listed** (`--jz-place-1`, `-2`, `-3`);
  4th and below in the normal text colours. The medal art and `--jz-silver` / `--jz-bronze` numerals are unchanged.

The screen edge (`--screen-edge`: below a short page, under the home bar, the gaps round an arcade world) is
#070709, kept apart from `--jz-bg` (the arcade backdrops fade towards it, and the fill checks tell them apart).

### The game timer (28 Nov 2026)

The timer is a charge running down, in five colours that apply to every timer look (bar, ring and chip; the shape
is stage 2a's).

| Token | Value | When |
|---|---|---|
| `--jz-timer-1` | `#2FBF71` | The first quarter of the round before its last 10 seconds |
| `--jz-timer-2` | `#8BD86A` | The second quarter |
| `--jz-timer-3` | `#F2D04B` | The third quarter |
| `--jz-timer-4` | `#F28C38` | The fourth quarter |
| `--jz-timer-5` | `#E5484D` | Exactly the last 10 seconds, pulsing (a steady red under reduced motion) |

- Each is at least 3:1 on the game header's background (`--jz-bg` 5.2–13.4:1, `--jz-surface` 4.4–11.4:1). Game
  screens stay dark in the light theme, so the timer never draws on a light surface.
- The colour steps, it never blends.
- No seconds or numbers on screen, except the phone header's last ten seconds (below). Screen readers still hear the time
  through the timer's label.
- **The phone header's timer** (Hybrid A with the red countdown, signed Dec 2026; `docs/mockups/game-header-dec-2026/final/`):
  a 46 px ring round the game's 28 px motif, draining against the whole round in these five colours. From 10,000 ms the
  motif gives way to red digits (Archivo 900, 24 px, tabular, `--jz-timer-5`; the ceiling of the seconds left, 0 at expiry
  while mounted) whose brightness alone pulses once a second (100 % → 95 % → 100 %); the arc never pulses. Steady under
  reduced motion. The player's Bar / Ring / Chip choice now applies to the computer's side panel only ("Panel timer").
- These five are the timer's own. `--jz-red` and `--jz-loss` keep their meanings, and the timer never uses gold.

### Category and player colours

Keep the existing category accents (`--category-accent`) and the 32 player colours (`playerLook.ts`) exactly as
they are; only move their values into `tokens.css`. Category colour appears in three places only: the 3 px border
round a game tile, the diamond marker beside a category name, and the game screen's top tint (section 9).

**Joe's named exceptions on the tab pages (stage 10, approved 3 Dec 2026; docs/stage10-tab-pages/README.md).** Each
is its own case, not a general licence: no other screen copies them.

- **Today's three on Home** (PR 10.1): each card keeps the dailies' soft glow (`.hp-daily`: a radial wash of its
  light at 22 % and a 1 px edge at 35 %). Daily Puzzle's light is `--category-word`, Daily Arcade's `--jz-cyan`, and
  Featured's its game's `--category-*` or `--group-*`. Play friends keeps its `--jz-win` glow.
- **The game page's poster** (PR 10.9): under the art, a light wash of the game's category colour fading to nothing
  (about 16 % at the top in dark, 14 % in light).
- **Compete** (PR 10.4, made bolder after Joe's review of 4 Dec 2026): a light in the player's tier colour
  (`--jz-tier-*`) from the top right over a band of it down the top of the page, at most about 42 % in dark and 30 % in
  light, over the top 760 px and scrolling with the page; the standing panel lit in the tier's colour in place of the
  gold (a tint, a rim, the bar, the tier word), every line in it at 4.5:1 or more. Placement or no ranked play: no wash.
- **The brain profile on You** (PR 10.6): the radar's points and each compare bar in their family's colour
  (`--category-*`, `--group-*`). The radar's filled shape keeps its faint gold outline; the UK median stays neutral, so
  you and the median differ by shape, never by colour alone.

---

### The light theme (phase 2 step 2b, 14 Nov 2026)

Settings → Appearance: Dark (the default), Light, Match my device, kept on the device (`src/lib/appearance.ts`),
applied before the first paint by an inline boot script hashed in the content security policy. Light puts the
guide's light values on `:root` under `<html data-theme="light">` (`tokens.css`), so every alias built on the tokens
follows; gold stays the champagne face for buttons and fills, and gold as text uses `--jz-gold-ink`. Game screens
(`.game-screen`), game art inside a page (`[data-skin-off]`) and the player card (`.pcard`) stay dark in every theme
until step 4. The status bar (theme-color) follows the page and stays dark over a game screen. Page styles that drew
fixed dark colours have their light form in `polish-layout/light.css`. theme-check draws every screen again in light.

## 3. Type

Archivo variable font, self-hosted (weights 100–900, widths 62–125 %). **One scale: six roles** (style guide round 2;
S1, 27 Nov 2026), never under 13 px. Each role is a shorthand in `tokens.css` (`--jz-type-<role>`), with its size and
line apart (`--jz-size-<role>`, `--jz-line-<role>`) for a rule that keeps its own weight; the classes are `.jz-display`
… `.jz-caption` (the whole role) and `.jz-text-<role>` (size and line only; a `leading-*` class still wins).

| Role | Size / line | Weight | Width | Use |
|---|---|---|---|---|
| Display | 32 / 38 | 900 | 115 % | Win moment, page heroes |
| Title | 24 / 30 | 900 | 115 % | Screen and page titles |
| Heading | 20 / 26 | 900 (a section or a sheet's title, 115 %), 800 (a card's title, 100 %) | see weight | Section and card titles |
| Body | 17 / 22 | 700 | 100 % | Buttons, row titles |
| Label | 15 / 20 | 600 | 100 % | Secondary lines |
| Caption | 13 / 18 | 600 | 100 % | Meta and counts |

Three faces sit on the same sizes: **scores** (`.jz-score-s` / `-m` / `-l` on the heading, title and display sizes;
800, 120 %, always `tabular-nums`), the **countdown** (`.jz-countdown`: 900, 125 %, tabular; its size the caller's)
and the **wordmark** (JOULZ, 900, 118 %, white, the gold bolt after it).

**Archivo's width axis is a brand tool** (approved 27 Nov 2026): wide and heavy for display and title text, scores
and countdowns; normal width for headings (so a card's title fits its card) and reading text. The widths are tokens: `--jz-width-title` 115 %, `--jz-width-score` 120 %,
`--jz-width-countdown` 125 %, `--jz-width-wordmark` 118 %, `--jz-width-body` 100 %. A `font:` shorthand resets the
width, so `font-stretch` comes after it.

Tailwind's text sizes inside app chrome land on the roles (`utilities.css`): `text-xs` and `text-sm` caption,
`text-base` label, `text-lg` body, `text-xl` heading, `text-2xl` title, `text-3xl` and `text-4xl` display; game art
inside a page keeps Tailwind's own sizes. Two exceptions sit off the scale, never a new step: the **moment** size,
`--jz-size-moment` 48 / 52 (`.jz-text-moment`), for moment numerals and headlines only (podium and final totals, rating
reveals, the VS mark, a rated result's headline, the room code); and a glyph inside a fixed disc (the medal's "=" tag).

**Five weights, each with one job** (one style, 2 Jan 2027; tokens `--jz-weight-*`): 900 `black` for headlines (a page's,
section's or sheet's title, a moment's number, the wordmark, the countdown), 800 `bold` for card titles, gold buttons and
scores, 700 `strong` for names and the other buttons, 600 `medium` for labels and everything else that is short, 400
`regular` for long reading text. Nothing between them: no 500, 750 or 850. The tab pages and the other screens had
disagreed on titles (900 and 800); the tab pages' heavier one won, as it reads as a headline at 20 px.

**Text that could be long is never cut.** `FitText` steps down the scale in app chrome (32, 24, 20, 17, 15, 13, then 12, 11 and
10 as the last resort), then takes two lines; a game's own text keeps the pixel steps.

### Text emphasis: one bright thing per panel

A panel has one bright thing; everything else steps down, so the eye lands on what matters.

1. **`--jz-text` (white)** only for a panel's headline or its key number (a rating, score, price, or a count that
   matters).
2. **`--jz-text-2`** for names and labels: player names, game names, card titles in lists, category labels.
3. **`--jz-text-3`** for supporting detail: times, counts, hints, captions.
4. **Colour carries meaning, not brightness:** gold for yours or being won, cyan for live and positive, red for
   down or wrong (section 2, Accents).
5. **Cut lines that repeat what the screen already shows.** No " · " separators in meta lines: use a comma or
   chips. (The signed results and leaderboard screens of 24 Dec 2026 keep the few in their mockups: "Next · Round 4",
   "12,318th of 41,208 · Top 30%".)

---

## 4. Space and shape

**Spacing:** 4, 8, 12, 16, 20, 24, 32, 48. Page side padding 16 (`--jz-page-pad`; the tab pages' own, and every page's since
2 Jan 2027, where others had 20 or 24 or both). Gap between sections 24. A card's own padding 16, 12 in a small one.

**The angled cut is the signature shape, kept for primary elements so it stays special.**

| Token | Shape | Use |
|---|---|---|
| `--jz-cut-lg` | 14 px angled corners, top-left and bottom-right | Gold and other primary buttons, feature cards (daily, challenge, head-to-head), game cards, the podium blocks |
| `--jz-cut-sm` | 8 px angled corners | Small primary buttons (Play on a daily card), the LIVE tag |
| `--jz-radius-xs` | 4 px | A bar's or a tick's end, a tag inside a row |
| `--jz-radius-sm` | 8 px | Avatars and tags, a segment inside its control |
| `--jz-radius-md` | 12 px | Game tile cards (frame B), rows, secondary and mode buttons, inputs, toasts, the segmented control |
| `--jz-radius-lg` | 16 px | Panels, stat tiles, game tile art inside its 3 px category border |
| `--jz-radius-sheet` | 20 px top corners | Bottom sheets |
| `--jz-round` | 999 px | Avatars, medals, pills, chips, status dots |

One radius scale (S1, 27 Nov 2026: `--jz-radius` and `--jz-radius-tile` folded into `-sm` and `-lg`); hairline radii
of 1–3 px on bars and ticks stay as they are. One style (2 Jan 2027) put every 5, 6, 7, 9, 10, 14, 18 and 22 px corner in app
chrome on the nearest of 4, 8, 12, 16 and 20.

Cuts are made with `clip-path` utilities `.jz-cut-lg` and `.jz-cut-sm`. Focus rings must still show: put the ring
on a wrapper, not the clipped element.

**Texture:** the diagonal stripe pattern (`.jz-stripes`) appears only behind the top of tab pages, behind the
standings header, and inside daily cards. Nowhere else.

**Elevation:** three named levels. A card in app chrome is lit: a light top edge, a hairline and a soft drop
(`--jz-card-shadow-lit`; `--jz-card-edge-light` is the same without the drop, for a small card or a row that is its own
card). In a game's screen a panel stays flat, with no glow or drop: `--jz-shadow-panel` (level 0, none), `--jz-shadow-raised` (level 1: a raised button, the 1 px top highlight and its 4 px ledge) and
`--jz-shadow-overlay` (level 2: sheets, dialogs and toasts over the scrim; `--jz-shadow-sheet` is its name on sheets).
Game tiles keep their soft contact shadow (`--jz-shadow-tile`). Depth comes from surface steps and the ledge.

---

## 5. Components

Built once in `src/design/components/` (import from `@/design/components`), styled in
`src/design/components.css` on tokens only, used everywhere. Every one is shown in every state on the
component gallery, `/dev-design` (development builds only).

### The set (one style, 2 Jan 2027)

One of each, on every app screen; `docs/one-style-jan2/set/set.png` shows them in every state. Their lit faces are
`src/design/slate.css`, scoped to app chrome (`[data-skin]`, never `[data-skin-off]` art or a game's screen), so a page never
writes its own.

- **Ground:** the slate (`.jz-results-bg`), on every page, put there by `PhoneShell`. A bar pinned over it is drawn in
  `--page-foot`, the slate's own foot, so it has no black band and no box.
- **Card** (`Panel`): `--jz-card-face`, `--jz-card-shadow-lit`, 16 px corners (12 for a small one). Never a card's face inside a
  card's face: rows in a card are `Row`s with a divider, or each row is the card and the list round them has none.
- **Gold button:** the metal face on its ledge, in the cut. 60 for the page's one action, 52 in a card or sheet, 44 in a row.
- **Secondary button:** the raised navy face (`--jz-face`, white in light), a light top edge, a 4 px ledge, 12 px corners; the same
  three heights. The room's chat and menu buttons, and a raised icon button, are this face, square.
- **Quiet button and every way onward:** a cyan word (`MoreLink` with its chevron), no face, still 44 px to touch.
- **Chosen and not chosen:** one look for a switch, a chip, a board's scope and the reveal's Solution and Yours: the navy metal
  `--jz-chosen` with light text. Not white, not cyan, not the page's own colour; a category chip keeps its category.
- **Page header** (`PageHead`): Back's chevron on the page's edge, the title beside it on the left, one quiet thing on the right.
  Left won over centred: it matches the tabs, and a long title has room. Where a headline stands under it (signing in, an
  event), `quiet` makes it a small label.
- **Input:** a well 52 px high, 12 px corners, one 1 px line; the line turns cyan in focus and red for an error.
- **Sheet:** the card's face, 20 px top corners, a grab handle, ✕ on the left of its title.
- **Progress:** an 8 px track, gold metal for you, cyan for live, lime for Joules.
- **Buttons in a game's frame** keep the 48, 50 and 58 px heights its layouts are measured to, and the flat face.

| Component | Variants | Replaces |
|---|---|---|
| `Button` / `ButtonLink` | `gold` (`--jz-gold-metal` on a solid 4 px `--jz-gold-ledge`, inside the cut-lg; 44 px or `small` takes cut-sm; the flat `--jz-button-gold-face` in a game's screen), `secondary` (`--jz-face` on a 4 px `--jz-face-ledge`, 12 px radius; flat `--jz-surface-2` in a game's screen), `quiet` (a cyan word, no face), `icon` (a 44 × 44 bare icon; `raised` the guide's surface-2 square on its ledge); `size` is the height (60 / 52 / 44; 48, 50 and 58 in a game's frame only), `block` fills the width, `loading` disables it with a spinner | `.th-btn-*`, `.ap-btn-*`, `.rs-btn*` (deleted), shadcn `Button` in app chrome |
| `LoadingMark` / `LoadingLine` | the one loading mark (Dec 2026): the app icon's own gold bolt, always whole, with a cyan arc turning round it, 32 px (24 in a status line, 20 in a button), 800 ms a turn; still under Reduce motion. `LoadingLine` adds the words. Every wait for the app uses it, `Button`'s `loading` too. Waits for **other players** keep the three stepping dots (`Dots`) | the per-screen spinners and "Loading…" words (24 Dec 2026) |
| `Panel` / `Row` | panel (16 px corners, elevation 0; `pad`, `striped`, `tone="cyan"`), row with divider, 62 px, pressed surface 3 (`as="button"` / `"a"` is interactive; `leading`, `title`, `sub`) | `.th-card` (its uses are Panels since the components step; the class stays as a tint marker, flat), `.ap-panel` / `.ap-row` (now `.jz-panel` / `.jz-row`), `ui/card` |
| `ModeButton` | the guide's mode button: secondary, 64 px plus its ledge, art 44, label, a quiet detail and a chevron | (new, 14 Nov 2026) |
| `StatTile` | the rating or stat tile: art, value (Title role, tabular), caption label | (new, 14 Nov 2026) |
| `PageHead` | Back, the title (Title role, 900, on the left), one quiet thing on the right; `quiet` for a page with its own headline; `backLabel`, `data`, `backData` | the ten page headers (`.pf-head`, `.hp-subhead`, `.st-head`, `.fr-head`, `.acct-head`, `.cr-head`, `.lb-head`, `.cz-head`, `.gm-sub-head`, the "‹ Back" links; deleted, 2 Jan 2027) |
| `SectionHeader` | title in the Heading role (20 / 26, 900, 115 %), no rule, wraps and never cuts, a "See all" link or meta on the right | `.ap-section-head` (swapped, 14 Nov 2026), ad-hoc headers |
| `Chip` | a lit pill; selected the navy metal (`--jz-chosen`); with the category dot (`cat`), tinted in its category when on (`tint`); `status`: a non-interactive 22 px label-and-value `<span>` for live counts (every HUD pill), with no hover, pressed or focus state, its value toned `accent` / `good` / `warn` | `.th-chip`, `.ap-chip*`, `.rs-cat` (deleted), `CategoryPill`; `.hud-pill`'s own look |
| `Segmented` | 2–4 options, counts allowed, radio or toggle; `tone="gold"` for a switch that is the way into play (Practice's Puzzles / Arcade) | `.ap-switch`, `.rs-seg` (deleted) |
| `SwitchKnob` | the knob at the end of a `role="switch"` row (cyan when on) | `.rs-switch` (deleted) |
| `Input` / `CodeInput` | text, search; 52 px (44 in a tight row); 4-box room code over one real field. Both are wells: `--jz-well` with an inset top shadow, darker than the panel they sit in | `.th-input`, `.ap-input`, the long Tailwind strings (deleted) |
| `Sheet` | drag to dismiss (vaul), follows the finger; grab handle, title and ✕, or the sheet's own header; its body and its button keep the page's 16 px gutter | `SettingsSheet`, `RoomSettingsSheet` and the chat sheet's custom portals |
| `Toast` | info, live, error (a 3 px edge in the tone); `as="button"` when the toast opens something | the four toast and banner patterns |
| `Skeleton` | text line, row, card, tile; `SkeletonPage` for a loading page of known shape | `Dots` where a layout is known (rooms, the daily, challenges loading); dots stay for short waits ("Scoring…") |
| `LiveTag` | LIVE (red), NEXT (cyan) | the public game's live dot |
| `GameTile` | S 56, M 100, L full width; with best score and charge bar; `card` the framed tile (the picture at full colour down to a name plate in the category colour at 30 %, `--jz-tile-plate`; stars on its tab, motif at the right) | Practice rows' icon, Warm up tiles |
| `Nameplate` | strip (standings, lobby), full, mini; the avatar disc (PlayerBadge) inside | `PlayerBadge` layouts |
| `Medal` | the approved medal art (docs/art) for 1st–3rd, no numbers; the plain number from 4th; a shared place adds an "=" tag; S 22, M 36, L 64 wide | `Medal.tsx`'s placeholder discs (F5) |
| `TabBar` | phone bar and desktop rail from one list (`TABS`) | the two copies in `AppTabBar` and `AppRail` |
| `EmptyState` | `layout="page"` (a whole screen: Captain Joulz over a soft halo, title, one line, the gold action and an optional secondary; `tone="cool"` for an empty list or a missing page, `"alert"` for offline and errors) and `layout="card"` (inside a list's section: the figure small on the left, title, line, one action); `pose` `ready` or `win`; `data-*` pass through (wave 1, 10 Nov 2026; docs/mockups/wave-1/ E1–E3, X1–X3) | the old `ErrorState` mark, `.ap-empty-card`, the ghost-disc results panel |
| `LiveWord` | a word that arrives with a charge: a band of light runs through the letters left to right (30 ms a letter), then two soft gold pulses (`strength` 1–2) or three (3–4), then it rests still in `--jz-gold-ink`; `crackle` adds the app's one crackle (`src/lib/feel/crackle.ts`, lane C's); reduced motion only fades it in, Battery saver drops the crackle. The only gradient text in app chrome (hard rule 5). Tier words (stage 4), stage 8's moments, the combo callouts, the Overcharge header (stage 4 PR 4.1, 30 Nov 2026) | — |
| `StageBackdrop` | the stage's navy depth and soft light (stage 8's option A; stage 4 PR 4.1, 30 Nov 2026; `src/design/backdrop.css`): `mode` spotlight (one gold light from above), depth (over a game's own reveal gradient: a soft white light and the vignette, no new colour) or versus (each player's colour from their side, the category band); one `warmth` 0–1, easing over 450 ms, in quarters under reduced motion and Battery saver, which also drops the vignette; `rated` adds the fine gold edge. Colours are the six `--jz-stage-*` tokens. Round results (warmth 0.25) and every answer reveal (depth) use it, and stage 8's versus and lineup; standings, the winner reveal, the finish and the leaderboards use the results screens' slate (rule 5) | the screen backgrounds between rounds |
| `SeatRing`, `.rl-strip` (24 Dec 2026, `src/components/duel/LobbyParts.tsx`, `src/polish-layout/rooms-lobby.css`) | the lobby's sixteen seats in a ring round the room code (up to 10 players); a strip with one slanted cyan part a player for who is in (lobby) or finished (roll call). Lobby and roll-call rows show the avatar and name alone, my own outlined in gold; the full card opens on a tap | the lobby's code panel and card bands |
| `Icon` | the Joulz icons (section 6): `name`, `size` 18 / 20 / 22 / 24, `tone` (`text`, `text-2`, `text-3`, `gold`, `red`, `cyan`), `label` | `lucide-react` in app chrome |

Every interactive component has hover (fine pointer), pressed and focus-visible states (style guide round 2, the
components step, 14 Nov 2026): a raised button (gold, secondary, a raised icon, ModeButton) sinks 4 px onto its ledge
in 70 ms (`--jz-dur-press`) and rises in 160 ms, the click firing on release; chips, segments, tabs and quiet buttons
scale to 0.97; focus is a 3 px `--jz-focus-ring` (the guide's live cyan) 3 px out, and a cut button draws it as a cut
frame behind itself (`::after`) so the cut never clips it. Disabled raised buttons lose their ledge and take the
caption colour. Minimum target 44 × 44 (a 36 px button keeps an invisible 44 px hit area). Every component in every
state, dark and light, is on the components sheet (`src/design/ComponentsGallery.tsx`; `/dev-design`, and the screen
harness's `components` mode, which theme-check and no-wrap-check draw at every size). Page headers show only the avatar
and the page title (Joe, 14 Nov 2026): no wordmark (it stays on the launch screen and in More) and no sound controls
(Settings and each game's menu).


**Reward art (design foundation F5, 6 Nov 2026).** `src/design/art/` (import from `@/design/art`): `Emblem` (six
tiers, division diamonds or Lightning's rank; `marker={false}` at the 28 px standings size), `Trophy` (bronze,
silver, gold, championship), `Badge` (winner, arena, club, founder with the player number as data), and the
medal art `Medal` draws. Each is inline SVG ported line for line from `docs/art/source/gen.py`
(`src/design/art/markup.ts`), every colour a token: the five metals' stops `--jz-metal-<metal>-1…4` (plus a CSS
gradient each), their inks `--jz-ink-<metal>`, `--jz-glow`, `--jz-art-sheen`, `--jz-art-edge` and
`--jz-art-gold-deep`. `size` is the width; a role="img" label on each. art-check proves the markup is
docs/art/svg/ byte for byte. Captain Joulz is canvas art (`src/lib/arcade/hero.renderer.ts`, section 9).
On app screens (empty, error and onboarding screens) Captain Joulz is the approved SVG itself, drawn by `Captain`
(`@/design/art`, `pose` `ready` or `win`) from byte-for-byte copies in `public/art/` (first-impressions-check); only
the approved poses exist, so a screen whose mockup shows another pose uses the closest one.

**The player card** (stage 6, approved by Joe on 30 Nov 2026; `@/design/identity`, `src/design/identity/card/`):
- **Sizes.**
  - `FullCard`: a portrait trading card, 240–343 px wide.
  - `MiniPlayerCard`: landscape, 40–150 px tall. It drops layers below 96 px: the Title line, signature line and
    pill go first; one pin shows from 96 px and two from 112 px. A phone fits it only up to (width − 32) × 112 / 300
    px tall.
  - `PlayerBand` (a player row's name area, Joe, 4 Dec 2026: the art people buy is seen by everyone): the card art cut
    to the band's own shape, the frame's metal as its edge. It is `BAND_H` (60 px) tall, never under 56 or over 64:
    the art shows clear across its top, and a 30 px strip along its bottom holds the avatar ringed in the metal, the
    name in its name colour on a light shade under the name alone (soft edges; 4.5:1 or more on every art), and the
    tier emblem from 180 px wide. Scores and places sit outside it. Guests, hidden players and `compact` rows (rooms of
    11 and more) draw the chip. Its name shrinks to 10 px, then takes two lines; one that still can't fit hides the
    avatar. `you` adds a "You" tag on the art's top-right corner, clear of the strip. Stage 7's boards can use it as it
    is.
  - **A player row** (Joe, 4 Dec 2026): place or medal on the left, the band across all the room up to the round
    points and score on the right, and no box round the row (a list or lobby cell holding a band drops its panel
    and dividers; compact rooms and all-guest lists keep theirs).
  - `PlayerChip` (a row's name area in compact rows, and guests') and `PlayerDisc` (the avatar alone).
  - `CardInBox` (stage 8's hand-off, stage 6 PR 9): a card fitted to a box, the full or the mini card, whichever fits
    and covers more of it (`cardForBox`), centred; `blank` and `landing` as above (the full card has a blank too).
    Stage 8's `CardSlot` moves the slot; this decides what stands in it.
  - `paintCard(ctx, player, box)`: the same card on a canvas (the share image at 1080), laid out at the DOM card's
    size and scaled, from the same crop, windows and layers; card-art-fit-check holds it to the DOM card's boxes.
  - **Outside rooms** (stage 6 PR 8): `PlayerPlate` is a list row's name area (the band for an account, the chip for a
    guest, a hidden player or `compact`; "(you)" after a chip's name); `PlayerCardSheet` opens the full card in a
    sheet with the row's line under it, and draws nothing for a guest or hidden player; `OpenedCard` is the full card
    as it opens (a sheet, a friend's profile, an invite, the sign-up welcome): it rises 10 px from 97 % over 320 ms
    with no overshoot, and a Legendary or Founding frame (`LIGHT_PASS_FRAMES`) gets one light pass across its metal
    900 ms later, never looping; reduced motion and Battery saver show it still. Its sounds are `card.open` and
    `card.close` (silent until recorded). App chrome's own avatar, friends' rows and the rated header and score bug
    draw `PlayerDisc`.
- **Art and frame.** The card art fills the frame's window, cut round its focus point to the window's own shape and
  never stretched. The card is an object, dark in every theme: `--jz-card-*` tokens, no light values.
- **One accent per card,** set by its frame's metal (`data-tone`). It colours the signature line, the pill's label,
  the rules, the lit stars and the pins; the tier emblem keeps its own metal as the one second tone.
- **Nothing outside the card or clipped.** Nothing is drawn past the card's edge, and nothing on it is cut off.
- **Names are never cut** (Joe, 4 Dec 2026: no "…" anywhere). `FitName` (`card/FitName.tsx`) measures a name before the
  first paint: its own size if it fits, else smaller down to 13 px (12 px on the full card), else two lines (12 px at
  the least). A name that still cannot fit two lines (the widest 16-character usernames in the smallest places) takes
  the room of the mini card's avatar or the chip's disc. Names over 16 characters (none the app accepts today) may go
  to 10 px. Use it for any player name on a screen, never `truncate`.
- **In rooms** (stage 6 PR 7, `RoomPlayer.tsx` `RoomPlate`): rows (lobby, round results, standings, the room panel,
  the podium's lower rows) draw `PlayerBand`, and `PlayerChip` in a room of 11 or more; a tap opens the `FullCard` in a sheet, the
  podium and the two-player final draw `MiniPlayerCard` (1st at 96 px, the rest at 56 px), and chat, awards, pings,
  the reveal and the lineup draw `PlayerDisc`.
- **On the podium's and winner's step cards** (`StepCard`; Joe, 25 Dec 2026) the player's frame and name colour show too,
  at the signed sizes: the frame is cut from its own picture (card.css), the avatar gives way before a name is cut, and
  a player on the plain frame keeps the plain card.
- **Tier pills** read "Tier 1"–"Tier 7" while the tier names are under review.
- **The blank card** (`blank`) is stage 8's neutral card. `landing` lands the name and avatar with a settle; reduced
  motion and Battery saver use one crossfade instead.
- **Checks.** player-card-check and card-art-fit-check prove it.
---

## 6. Icons

The Joulz set (`docs/icons/`, approved 7 Nov 2026; rules in `docs/icons/README.md`): 24 × 24, one 2 px stroke,
round joins and caps, `currentColor`. App chrome draws them through `Icon` (`@/design/components`: `name` from the
file names, `size` 18, 20, 22 or 24 only, `tone` a `--jz-*` colour, decorative unless given a `label`), inlined
from `src/design/icons/icons.data.ts` (`bun scripts/icons-build.ts` after changing an SVG; icons-check proves it).

- Tabs: the outline icon in `--jz-text-3`, the `-on` filled icon in `--jz-gold` when current.
- Wrong is `cross` in `--jz-red`; Close is `close` only (never a wrong mark); a Done tick marking success is
  `check` in `--jz-cyan`. Profile uses the helmet (`profile`).
- A slot smaller than 18 px keeps its footprint with a negative margin (`-m-px` round an 18 px icon in a 16 px
  slot), so swapping an icon never moves the layout.
- A slot whose size is not 18–24 px (the 32 px banner megaphone, Tournaments' 30 px empty-state calendar, the
  offline marks at 14, 15 and 28 px, the 14 px pending clock, the Rejoin square's 21 px) draws the nearest allowed
  icon with its old width and height set inline, so it keeps its size. `Icon` passes `data-*` attributes through.
- `lucide-react` stays only in game boards (src/puzzles, src/components/puzzles); app chrome draws no stock icon.
  icons-check fails if a replaced stock icon comes back in app chrome.

No emoji in app chrome; emoji stay in chat reactions only.

---

## 7. Motion

| Token | Value | Use |
|---|---|---|
| `--jz-fast` | 120 ms | Presses, toggles |
| `--jz-base` | 200 ms | Screen and sheet entrances |
| `--jz-slow` | 320 ms | Rows settling, numbers landing |
| `--jz-ease` | `cubic-bezier(.2, .8, .2, 1)` | Everything except the moments below |
| `--jz-dur-press` / `--jz-dur-release` | 70 / 160 ms | A raised button sinking onto its ledge and rising (style guide round 2) |
| `--jz-dur-select` | 120 ms | Chips, segmented control, tab change |
| `--jz-dur-sheet-in` / `-out` | 280 / 200 ms | Bottom sheets (in on `--jz-ease-out`, out ease-in), the scrim with them |
| `--jz-dur-toast-in` / `-out` | 240 / 200 ms | Toasts (held 3 s by their owner) |
| `--jz-dur-reduced` | 120 ms | Reduce motion: every movement becomes this crossfade to the final state |

**Page motion** (24 and 26 Dec 2026, `src/design/motion/README.md`): one small kit says how a page, a dialog and a list arrive,
and **one table (`routeMoves.ts`, a row for every route) says which move a page makes**. Tab to tab slides across the way the
tab bar goes, 220 ms; one step deeper pushes in from the right, 240 ms, and Back takes it out, 200 ms; what sits on top of a
page (`/settings`, `/card`, every dialog) rises on the sheets' 280 / 200 ms; a change inside a page has no travel; a list
settles within 240 ms. Transform and opacity only, never past 250 ms on a repeated path (the sheets' and the tile's
280 ms is the agreed exception), a finger during a move ends it so the tap lands, and **the button a player wants (Continue, Play again)
is there whole from the first frame, never part of an entrance**. New screens use the kit, not an entrance of their own.

Keep the existing signature solve burst and room moments (Prepare to Duel, round titles, winner reveal). They are
the only places motion gets theatrical. No bounce easing on app chrome. Reduced motion: hard rule 8.

**The room moments' stage (signed round 2, 25 Dec 2026):** one hall for every room and match moment, sharp slats and a slate floor,
the light at the screen's own sharpness. Player cards on it are lit so their art reads (`.mstage-lit` in
`src/components/moments/stage/stage.css`, `LIFT` in `src/design/identity/card/paintCard.ts`, the `--jz-lit-*` tokens). That
look is for those moments only: the same card elsewhere keeps its own. A card there is never left standing in the dark, and
Captain Joulz makes his full entrance in the final only.

### Bolt motifs (28 Nov 2026)

Electricity is Joulz's motion language. Four motifs and one texture, in `src/design/motifs/` (import from
`@/design/motifs`), shown on `/dev-design`:

| Motif | What it is | Use |
|---|---|---|
| **Charge** | A fill that builds inside the bolt or a bar; `crackle` flickers the outline once full | The 3-2-1 countdown, the timer, loaders, the reveal meter |
| **Arc** | A jagged line struck between two points, then flickering lit; cyan, or gold for wins | Versus screens, transitions, brackets |
| **Spark** | Eight strokes bursting from a point, about 300 ms | Taps, correct moves, finished pings |
| **Surge** | A full-screen gold flash, about 400 ms in and 600 ms out, at most once a second | GO, wins, promotion |
| **The current** | Faint thin lines drifting slowly over metal | Metal surfaces only (hard rule 5) |

- **One bolt** (Dec 2026, signed): the slim bolt of the app's icon (C3) is the only bolt shape: `LOGO_PATHS.bolt` and
  `CHARGE_BOLT` in `src/components/brand/logoGeometry.ts`. The icon files are the signed exports in
  `docs/design/app-icon/C3`, copied by `scripts/brand-icons.ts`; a new picture takes new file names.
- **The 3-2-1** (Dec 2026, signed): three gold rings with dial marks, the bolt filling a third a second, the digit in the
  category's colour, over the game's own board at 10 % (`CountdownPreview.tsx`: a still copy, nothing in it runs;
  countdown-preview-check). The level, the chat button and the points parts of the intro have no background.

- Transforms and opacity only; each motif pauses while off screen.
- Gold follows hard rule 4. On a light surface a motif's gold is `--jz-gold-ink`; on dark surfaces (game screens,
  game art, the player card) it stays `--jz-gold`.
- Battery saver: the current is off, and the crackle and the arc's flicker stop, resting lit.
- Reduced motion: the charge fills in four steps and ends full, the arc fades in and holds, the spark is a short
  fade, the surge a soft gold tint, and the current is off. Spark and surge are effects whose rest state is gone
  (listed in reduced-motion-end-check).

---

## 8. Layout patterns

- **Header:** a tab has its title and one thing on the right (`AppHeader`); every other page has `PageHead`.
- **Tab pages:** page title, then sections separated by `SectionHeader`s.
- **Room screens:** no tab bar; footer with chat button and the gold action, on the page's own foot (`--page-foot`).
- **Lists:** your row is pinned and outlined in gold; long lists show top rows, your row, then "See all".
- **Desktop:** the existing rail and right column; same tokens and components.

### The slate page (Joe, 24 Dec 2026)

The platform Final's layouts with colour and depth: `src/design/slate.css`, on the tokens `--jz-slate-*` and `--jz-lit-*`.

- **`.jz-results-bg`** is the background: the one slate gradient and soft sheen the results screens use too
  (`src/design/backdrop.css`, `--jz-results-*`). PhoneShell puts it on every app page; never copy it.
- **`.jz-lit`** is a box: a gradient face, a light top edge, a hairline and a drop shadow; `data-lit` (or `--lit`) lights
  one corner in the box's own colour. In app chrome every `Panel`, `Segmented` and `Chip` is lit already.
- **A section's way onward** is `MoreLink`: a cyan word or count and a chevron, 44 px tall.
- **The fronts are short.** Games, Shop and You open on a front; their longer lists open in the same page with a way back
  ("Back to Games", "Back to Shop", "Back to You"), and the tab always opens on the front.
- **The Shop is the richest screen.** An item is drawn as itself, edge to edge (`scripts/shop-previews.ts` renders each
  from the app's own art), tinted by its rarity, with a sweep of light and a slow glow (`shop-shine.css`). The motion is
  finite: two passes each time an item scrolls into view, then nothing, so an idle Shop draws nothing (battery-check);
  none under Reduce Motion or Battery saver.

### Tab pages (stage 10, Dec 2026)

Home, Games, Compete, Shop and You follow the same few rules (CLAUDE.md "Stage 10: the tab pages" lists each PR).

- **One gold action per view.** Home's hero has one gold button in every state; a game's page has one gold Play,
  pinned (sticky) at the foot; Customise, How to play, "See all" and the rest are secondary or quiet.
- **Nothing moves after the first frame.** A card that may arrive late keeps its height from the first paint (the
  hero's fixed 244 px, `PlaySlot`s, the boot script's reserved cards) and draws its last known state until the server
  answers; a state changes in place, never by pushing the page.
- **Shelves scroll sideways** (`data-scroll-x`, the edge faded), each with its count ("All n") at the head; a grid
  (category lists, All) is three across on a phone.
- **Never "…".** A name or label that could be long is fitted (`FitText`), then wraps to two lines; review frames report
  any cut text or ellipsis, and every new tab screen goes in theme-check and no-wrap-check at every size.
- **Colour washes are named exceptions only** (section 2): today's three's glow, Compete's tier wash, the game page's
  family wash, the brain profile's family colours. Every line over a wash keeps 4.5:1.
- **A game's art is a dark photograph.** The poster (and any picture of a game's own world) carries `data-skin-off`, so
  it keeps the dark tokens in the light theme; controls over it sit outside it so they keep the pressed sink.
- **Show before you commit.** The Shop opens try-on before any buy (on your own card where the item shows on one); a
  set shows every item before its price; the struck-through total is the only struck-through price.
- **Real data only.** Every shelf, rival, standing and star comes from a read that exists for it, with the boards'
  privacy (no non-friend under-18s, opted-out or blocked players); a section with nothing to show is hidden, not filled.

---

## 9. Game screens

- Intro, frame and reveal use Archivo and the type roles above.
- Category colour stays the game screens' identity, as today: the game title, section labels, timer ring, the
  tinted backdrop and the arcade reveal's colour gradient all keep their category colour. Only the base underneath
  changes to `--jz-bg`, and fonts and buttons follow these rules.
- Game art inside the play area is untouched.
- **Game art is exempt from the one-font rule** (hard rule 3). Canvas and board art keeps the faces it names:
  Press Start 2P (Retro games, Google Fonts) and JetBrains Mono (self-hosted in `public/fonts`, declared in
  `src/lib/arcade/gameArtFonts.css` and loaded only while a round's intro is up). Neither may appear in app chrome
  or game chrome (intro, frame, HUD pills, reveal), which are Archivo.
- Skins (later) never change sizes, hit areas, motion or contrast against the background.
- **The puzzle frame** (the game redesign's foundation, 14 Dec 2026, from Joe's six signed-off galleries;
  `src/components/frame/PuzzleFrame.tsx`, rules `src/lib/frame/puzzleFrame.ts`, look `polish-layout/puzzle-frame.css`).
  On a phone or tablet every puzzle's live round has, under the header and goal line: **one big figure** in one slot
  (72 px, the play space's top, 12 px in; a game fills it with `useFrameFigure({ value, of?, unit?, label?, sub?,
  tone? })`, else it carries the goal's progress and the status pills; the same figure never shows twice: the slot
  hides its twin, and a game marks its own copy `data-figure-twin`); the **board centred** between the slot (or the
  play space's top) and the controls, moved by `translate` alone so no board is ever smaller, growing up and down with
  the level; the **category's gradient** to the screen's foot (never near-black); and the round's **finish on the
  board** (`useBoardFinish({ win?, loss?, replacesTally? })`; the default lights the board's edge in the category
  colour with a light sweep for a win, dims it under a red edge that pulses twice for a loss, both held lit; reduced
  motion a short fade to the same held state). No banner over play. The slot shows only where the board leaves room
  for it; text in it shrinks to 10 px, then takes two lines, never "…". Arcade play screens and a computer's arena
  are untouched.
- **The live header** (Hybrid A, signed Dec 2026; `src/components/frame/header-line.css`): 52 px on `--jz-bg`; the timer
  ring at the left, the full game name in Rail type (Archivo 800, 20 px), the race strip under it in a room's arcade
  round (12 px rivals, your 16 px gold-ringed dot, exact ties joined by "="; FINAL and your dot alone in the final
  round), the gold score (practice's quiet "Best" before it, a room puzzle's place in quiet text), a hairline and the
  44 x 44 menu. The header never changes for Overcharge: a small event pill at the game region's foot says it.
- **The event ticker** (signed Dec 2026, "standing still"; `src/components/live/EventTicker.tsx`, `docs/live/ticker.md`): a
  30 px strip of its own between the live header and the game, in rooms and ranked matches, saying what the other players are
  doing in the fewest plain words. Lines stand side by side, the newest at the right; the row steps left only when one lands.
  Each line is a wash of its player's colour (a named exception to hard rule 5), yours gold. It shows only in a game that keeps
  its size under it (`src/lib/live/ticker/room.ts`), and never tells a held score. Reduce Motion: nothing moves.
- **The duel score bar** (signed 13 Dec 2026, built 2 Jan 2027; `src/components/rated/DuelScoreBar.tsx`, `docs/rated/score-bar.md`):
  a ranked 1v1's header on phones, **52 px as the live header is, so a game is exactly the size it is in Practice** (Joe, 2 Jan 2027;
  `duel-bar-room-check`). One row: both players and their scores (yours gold), between them the games won, the gap and a 6 px gap
  bar in the two players' colours, and the timer's 4 px line along the foot. One event at a time slides over the row and away,
  yours from the left and theirs from the right, never over the timer, the menu or the game.
- **The answer reveal** (option B, signed Dec 2026; `docs/design/answer-reveal/round-3/`): the Hybrid A head, then the
  score strip (`src/components/results/ScoreStrip.tsx`: the stored number with "/200", the tier word from 150 or the
  outcome under it, one line of detail, Breakdown; a 3 px line filling by the share of 200; coral under 100, cyan from
  100, the cut gold plate at 200), then the board, never smaller than before (answer-board-size-check).

---

## 10. Words

Short, dry, a bit cheeky. British spelling. Sentence case. Name the player and the number when we have them
("4 off your best on Apex", "Sam takes the round"). Exclamation marks only in genuine celebration moments (new
best, full clear, joint winner, streaks, "You win!") and in arcade canvas text, which is game art. Never in errors,
help, waiting or information text. No "Oops".

---

## 11. Accessibility

- Text contrast at least 4.5:1 (the theme check stays in CI).
- Focus-visible rings on every device with a keyboard, including iPad: 3 px `--jz-focus-ring`, 3 px offset (2 px
  `--jz-gold` before the components step, 14 Nov 2026) (since F2 the
  touch-device rule only drops rings a tap leaves, `:focus:not(:focus-visible)`).
- Targets at least 44 × 44.
- Reduced motion respected, with every element ending visible.
- Capitals via CSS, never typed.

---

## 12. Enforcement

`scripts/design-lint.ts` runs in the fast CI checks. It fails a PR that adds, in changed lines: a hex or rgb()
colour outside `tokens.css`; a Tailwind arbitrary value; a `font-family` other than Archivo outside game art; a
new `@keyframes` without a reduced-motion end state. It warns (doesn't fail) on existing violations, which go down
PR by PR. Game art folders (`src/lib/arcade/*renderer*`, canvas code) are excluded.

---

## Decisions

All settled 6 Nov 2026:

1. **Background:** navy-black `#06080F` replaces `#0B0B0F`.
2. **Angled cuts:** primary buttons and feature cards only; rows, chips and inputs use an 8 px radius.
3. **One cool accent:** cyan `#22E4FF` for live, correct and done; the old teal is retired. (7 Nov 2026: wins and losses moved to `--jz-win` / `--jz-loss`, section 2.)
4. **Art:** made in-house, no paid commissions. Medals, trophies and rank emblems are drawn as vector (SVG) with
   the gold-metal finish, so they scale, animate and stay consistent. The Joulz Hero is redesigned on the canvas and
   rebuilt in its existing code renderer.
5. **Game screens keep their category colours** (title, labels, timer ring, backdrop tint, arcade reveal
   gradient). Only the base, fonts and buttons change.
