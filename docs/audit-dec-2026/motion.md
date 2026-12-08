# Motion audit (Dec 2026, report only)

**Status: in progress.** Nothing under `src/`, `supabase/` or `.github/` was changed; no check, fixture or existing
script was touched; `bun.lock` is unchanged. Everything here was filmed in headless Chromium on this machine. **None
of it was seen on a phone**, and headless Chromium has no graphics chip, so nothing here says how anything *feels*:
it says what the frames show.

Sibling reports this one does not repeat: the speed lane (`docs/audit-dec-2026/speed-and-smoothness.md` on
`claude/hopeful-franklin-tb6z9b`, findings named **S-F1…S-F20** below) and the rooms lane
(`docs/audit-dec-2026/rooms-and-tv.md` on `claude/inspiring-fermat-gsah18`, findings **R-F1…R-F22**).

## How it was captured

- **Build.** A production build of main's head (754c5240), `NITRO_PRESET=node-server bunx vite build`, with the
  phone's Supabase address pointed at this machine. `scripts/audit-dec-2026/motion-env.ts` (after the speed lane's
  environment) runs it against the server-fn harness's local PostgreSQL and its PostgREST / GoTrue stand-in. A fresh
  guest each run. Nothing was created on joulz.uk.
- **Not under automation.** The app switches several motions off in a browser under automation (the game page's view
  transition, `src/components/transitions/availability.ts:13-21`, refuses them outright in a production build). The
  capture tells the page `navigator.webdriver` is false, so it runs what a phone runs. The offline worker was blocked
  so no download ran behind a capture.
- **Sizes.** 390×844 at pixel ratio 2 (main), 375×667 where tight, 1440×900 at ratio 1 (the rail). Normal CPU and
  4× slowed CPU (DevTools throttling; the speed lane's stand-in for a mid-range phone).
- **What is measured** (`scripts/audit-dec-2026/motion-lib.ts`): the screencast's frames with their times from the
  tap; from an in-page frame logger, every tracked element's box and opacity per frame (so "largest jump" is the
  biggest move of one element between two drawn frames, scrolling taken out), every animation and transition the
  browser actually ran with its **computed** duration, delay, easing and property, and layout shifts. "First change"
  and "last change" are the first and last frames whose pixels differ (a 48×104 thumbnail compared frame to frame).
  "Worst gap" is the longest wait between two drawn frames while the picture was changing.
- Each page was visited once, unmeasured, before it was measured, so the first visit's code loading (the speed
  lane's ground) is not in these numbers, except where said.

## 1. Page transitions

What the app has today, from the code and the frames:

- **Tab pages fade in** (`PhoneShell` `data-page-enter`, `src/polish-layout/moments.css:172-175`): the new page's
  column fades from 0 to 1 over 220 ms, **`ease-out`** (not the app's `--jz-ease`, and a literal 220 ms rather than
  `--jz-dur-page`). The old page has no exit: it is gone in one frame, so every tab switch is *old page → black →
  new page fading up*. The tab bar and the rail sit outside the fade and switch their current tab instantly.
- **Home arrives twice.** On top of the page fade, Home's sections fade in again, 320 ms each, 40 ms apart
  (`hp-arrive`, `src/polish-layout/home-play.css:448-472`), so Home takes about 520 ms to settle while Games,
  Compete and You take 220 ms. Same kind of move, two timings.
- **The game page is the only real transition** (the view transition, `screenSwap.ts`): the tile's art flies into
  the poster (280 ms, `--jz-ease`) while the page crossfades (220 ms), and flies back on the page's own Back.
- **Every other pushed page is instant**: Settings, Leaderboards, the Daily, Challenges, Rooms. No fade in, no fade
  out, one frame. Going *back* from them to a tab replays the tab's fade (the tab page remounts), so the way in is a
  cut and the way out is a fade: Back does not mirror the open.
- **The browser's Back (and an edge swipe on a phone) is a cut everywhere**, the game page included (by design, the
  comment in `screenSwap.ts:19-20`), **and loses the Games scroll** (finding M3).

Measured (390×844; times from the tap; "frames" are drawn frames while it moved):

| Switch | Normal: first change → settled | 4×: first change → settled | What moves | Notes |
|---|---|---|---|---|
| Tab Home → Games | **1,005 → 1,222 ms** | **2,693 → 2,910 ms** | page fade 220 ms | old page frozen ~1 s before anything moves (S-F1, S-F2) |
| Tab Games → Compete | 291 → 474 | 926 → 1,126 | page fade | boards section jumps 248 px as its skeleton is replaced (section 3) |
| Tab Compete → You | 276 → 459 | 693 → 876 | page fade | |
| Tab You → Home | 183 → 417 | 551 → 784 | page fade + Home's sections | Home's double fade |
| Tab Games → Home | 236 → 469 | 1,812 → 2,062 | page fade + Home's sections | at 4× the Games page holds 1.8 s before Home shows |
| Avatar → You | 315 → 498 | 533 → 717 | page fade | |
| Games tile → game page | 196 → 512 | 966 → 1,482 | view transition: art flies 280 ms, page crossfades 220 ms | page name, Back and ? pop in after the flight (M5); at 4× the poster is an empty black box for a frame (M6) |
| Game page → Back (page's button) | 248 → 565 | **1,360 → 1,826** | art flies home | at 4× the screen is frozen 1.2 s first: the view transition holds the old picture while the catalogue renders (S-F2) |
| Game page → browser Back | 172, one frame | 1,757, one frame | nothing | a cut; no flight |
| Games scrolled 1,200 px → page → Back | page's Back: scroll back at 1,200 ✔ | same | | **browser Back: lands at 162 px** (M3) |
| Game of the week → page | 191 → 491 | 1,097 → 1,413 | view transition | |
| Compete → Leaderboards | 151, two frames | 665 → 1,098 | nothing (a cut) | page footer shifts as rows load |
| Leaderboards → Back | 66 → 266 | 307 → 523 | Compete's page fade | the way back fades, the way in didn't |
| You → Settings | 177, one frame | 441, one frame | nothing | |
| Settings → Back | 84 → 267 | 193 → 376 | You's page fade | |
| Home → Daily Puzzle card | 496 → 546 | 1,726 → 2,059 | nothing (a cut) | half a second with no response at normal speed (S-F12); Daily's sections jump 48 px |
| Home → today's pick (game page) | 529 → 763 | 1,227 → 1,477 | page fade only | **no flight from Home's tile**: the flight is wired only on the Games screen |
| Home → Join → Rooms | 211, one frame | | nothing (a cut) | tap-through, M4 |

At 1440×900 the same: tabs fade over 220 ms with the rail fixed; the page column *and* the right-hand column go
black for a frame between pages (the aside is inside the faded shell). The game page's view transition runs.

## 2. Sheets, dialogs, menus and toasts

The shared `Sheet` (vaul) is specified as in 280 ms on `--jz-ease-out`, out 200 ms ease-in, the scrim with it
(`src/design/components.css:1222-1234`).

| What | Open | Close (✕, scrim, Escape) | Drag down | Close 80 ms into opening | Opener tapped twice in 60 ms |
|---|---|---|---|---|---|
| Save-your-progress sheet (You → Customise card, and the You row) | 280 ms slide, scrim fade, token ease ✔ | **gone in one frame** (M1) | follows the finger, settles in ~400 ms ✔ | the half-open sheet vanishes in one frame | the second tap lands on the scrim: open then shut in 220 ms |
| How to play (game page "?") | **no motion: one frame** | one frame | can't (not a sheet) | | open, then shut by the second tap |
| Search (Games) | instant; the hero's Play button jumps 60 px down | instant | | | |
| Join (Home) | a page change to Rooms, one frame | | | | **tap-through** (M4) |

- **M1, sheets never play their exit.** The exit is in the CSS but most callers mount the sheet only while it is
  open (`{offer ? <SaveProgressOffer …/> : null}`, `src/components/identity/ProfileCard.tsx:117`; the sheet itself
  is `<Sheet open …>` in `src/components/account/SaveProgress.tsx:122`; `TvSheet` and `GameMenu` the same), so the
  sheet is removed before vaul can run `data-state="closed"`. A drag down still animates (vaul moves it itself).
  The sheets given `open={open}` (`ShareSheet`, `BreakdownSheet`, `RoomChat`) keep their exit.
- **The "How to play" help is hand-built** (`src/components/duel/PuzzleInstructions.tsx:222-240`: `if (!open) return
  null`, a full-screen `div` over the game), not the shared `Sheet`: it has no motion, no drag, and closes only by
  its ✕, a tap on its backdrop or Escape. It is the same "sheet over a page" as the others, timed differently.
- **Interruptions:** closing mid-open is safe (nothing left half drawn) but abrupt. A quick double tap on an opener
  always lands its second tap on whatever opened: the scrim (open-then-shut) or, for Join, a button.
- **M4, tap-through on Join.** Home's "Join" sits exactly where the Rooms page's own "Join" button lands. Two quick
  taps: the first opens Rooms with no transition, the second presses Rooms' Join with an empty code: "Room codes are
  4 characters" and a shake (`fx-shake` 250 ms), 200 ms after the first tap.
- **The keyboard under a sheet** was not judged: headless Chromium has no on-screen keyboard (checklist for Joe).
- **Toasts** were not reached as a guest on a fresh device (chat toast, "Copied"); their timing tokens exist
  (`--jz-dur-toast-in/out`). Not judged.

## 3. Loading into content

Each page loaded fresh (after one warm visit) and by an in-app tap, at normal speed and 4×.

| Page (full load) | First paint (normal / 4×) | Last pixel change (normal / 4×) | Layout shift | Pictures after first paint |
|---|---|---|---|---|
| Home | 236 / 568 ms | 1,147 / 1,770 | none | two tile pictures at 436 / 1,710 ms |
| Games | 236 / 684 | 1,462 / 3,761 | none | |
| Compete | 408 / 412 | 1,139 / 1,612 | none | **the tab bar's four icons and the trophy at 707 / 1,325 ms** |
| You | 332 / 440 | 1,308 / 2,152 | none | **the player card's art and frame at 1,117–1,130 / 1,923 ms** |
| A game's page (Flash, Interlock) | 248–304 / 380–752 | ≈1,150 / ≈2,500 | none | |
| Leaderboards | 296 / 344 | 1,139 / 1,355 | 0.027 (the footer as rows land) | board pictures at 683 / 1,092 |
| Daily | 220 / 696 | 1,113 / 1,975 | none | |
| Challenges | 252 / 564 | 1,143 / 2,197 | none | game pictures at 670–684 / 1,785 |
| Settings | 228 / 512 | 1,140 / 1,207 | **0.109** (the Sound and Appearance groups move at 556 ms) | |

What the frames show:

- **The launch splash holds pages that are already drawn** (M9). Every full load (a cold open, a reload, a room or
  challenge link, a notification tap) shows the charging bolt for at least 900 ms (`SPLASH_MIN_MS`,
  `src/components/nav/LaunchSplash.tsx:21`) and fades over 200 ms, although the page under it painted at 220–410 ms.
  The bolt is lovely the first time; on every reload or deep link it is 0.7–1 s of waiting. CLAUDE.md describes it as
  "only until hydration"; the code holds it for a fixed time.
- **A one-frame skeleton flash** (M8): Home → Daily Puzzle card shows a skeleton for one frame (≈35 ms at 526 ms)
  whose blocks don't match the page that replaces it, then the real page. Not a fade, a flicker.
- **Compete's board skeleton collapses** (M10): the Leaderboards panel's skeleton is a tall box; the real content
  (for a new player "The board fills as rated matches are played.") is one line, so the panel shrinks and "See the
  Rating board" jumps up about 140 px while the page is still fading in (4× filmstrip, 1,066 → 1,126 ms). The trophy
  picture beside "Tournaments open soon" pops in a frame later than its text.
- **Pictures popping in late** (M7): on a full load of You the page and card outline draw first and the card's art
  and frame land one to two frames later (≈160 ms at normal speed, ≈800 ms at 4×); on Compete and You the tab bar's
  3D icons arrive after the labels (empty tab bar icons for ≈300 ms at normal, ≈600 ms at 4×). Nothing reserves or
  fades them: they snap in.
- **Settings' groups shift** 0.109 (the only page with a real layout shift on load): something above the Sound group
  arrives at ≈556 ms and pushes the groups down.
- **No font change seen:** Archivo is preloaded and arrives before first paint (174–331 ms) on every page; no text
  changed face in any frame.
- **The first frame of a load in this capture is white** (190–291 ms) because the capture starts from a blank tab;
  whether a phone shows white before the dark page is not judged here (checklist).

## 4. Small touches

Every kind of tappable control on Home, Games, a game's page, Compete, You, Leaderboards, Settings, Challenges, the
Daily and Rooms was pressed (pointer down), its computed look sampled while held, then slid off and released without
a click (`scripts/audit-dec-2026/motion-press.ts`; 42 controls at 390×844, 59 at 1440×900 with hover and keyboard
focus). **Every control responds within the first frame of the press; none is dead.** But the same press means
different things:

| Kind | Held (computed) | Release | Source |
|---|---|---|---|
| Rows, cards, the avatar, poster buttons, "All 12", Daily cards (`.press`) | 97 % and a little brighter | eases back 120 ms | `styles.css:972` |
| Rows in Settings and the Daily (`.jz-row`) | 97 % and a lighter fill | snaps back | the global press (`utilities.css:120-167`) |
| Quiet buttons ("See the Rating board", "Customise card") | 97 % and a faint fill | snaps back | the global press |
| **Chips, segmented buttons, tabs, game tiles, the radio tabs on Compete** | **94 %**: their own `transform: scale(0.97)` *and* the global `scale: 0.97` | transform eases 160 ms, scale snaps | `components.css:37-40` plus `utilities.css:120-167` |
| **Icon buttons (Search, Back)** | **94 %**, the same double | the same split | `components.css:249-251` plus the global press |
| **Gold and secondary buttons** | sink 4 px onto the ledge *and* shrink to 97 % | ledge eases, shrink snaps | `components.css:33-36` plus the global press |

- **M11, the press is applied twice to the shared components** (rough). The global press in
  `src/design/utilities.css:120-167` excludes only `.press` and `.jz-press`, not the components that already have a
  pressed transform (`.jz-btn`, `.jz-chip`, `.jz-tile`, `.jz-seg > button`, `.jz-tab`), so those shrink 6 % or sink
  *and* shrink, and on release half the effect snaps (the global one is an animation, removed on release) while the
  other half eases. DESIGN.md asks for one press (a raised button sinking onto its ledge, everything else 97 %).
  The `.jz-row` press snaps back while the `.press` rows ease back: the same kind of row released two ways.
- **Hover (computer):** every control but the rail's current tab brightens (`filter: brightness(1.15)` over 120 ms);
  rail rows and rows add a fill. Consistent.
- **Keyboard focus (computer):** a 3 px outline on most controls, **2 px on the `.press` rows, pips and the Daily's
  Play**; and **no outline on any gold button or the rail's Play** (the gold face's ring is meant to show on
  `::before`; this capture read only the element's own outline, so whether a ring shows is for Joe to look at).
- Count-ups, bars filling, stars landing and selection moving are inside games and reveals: sections 5 and 6.
- The tab bar was not pressed by the script (it sits in the bottom strip the script avoids); from the CSS it is a
  `.jz-tab` and gets the same 94 % double press.

## 5. Into a game and out

Six games in practice, untouched (so every score is 0 and the reveal is a 0 reveal): Flash (Speed), Gridlock
(Pattern), Box Six (Logic), Meteor (Retro), Gemstone (Strategy), High Rise (Action), at 390×844 normal speed, Flash
and Meteor again at 4× (`scripts/audit-dec-2026/motion-game.ts`). Scored reveals are filmed in section 6 on the room
harness.

| Game | Play → intro | "3" | "2" | "1" | Playable (stage + timer) | Buzzer → reveal | Reveal still moving at | Play again: first change |
|---|---|---|---|---|---|---|---|---|
| Flash | 224 ms | 319 | 1,219 | 2,211 | 3,262 | a cut | 1,346 ms | 115 ms |
| Gridlock | 286 | 441 | 1,259 | 2,276 | 3,338 | the "At the buzzer" card, then **the plain board again**, then a cut (M12) | 5,059 | 123 |
| Box Six | 260 | 410 | 1,228 | 2,241 | 3,322 | a cut | 1,421 | 162 |
| Meteor | 573 | 709 | 1,467 | 2,468 | 3,494 | "RUN BANKED" card, then a cut | 245 | 130 |

(Gemstone and High Rise: see the progress log if the rows are missing.)

What the frames show:

- **The way in is tidy and consistent.** Play goes straight to the intro in 0.2–0.6 s (Meteor shows a black
  "Making a puzzle…" screen for 0.5 s first), the 3-2-1 lands one a second on the dot (about 1,000 ms apart in every
  game), the charge fills the bolt, GO strikes with a green edge flash, and the stage fades in (`round-in`, 200 ms
  ease-out). The countdown's own pieces (charge 600 ms, halo 600 ms, rings 420 ms) are on `--jz-ease`; the GO word's
  in (110 ms) and out (170 ms ease-in) and the round's fade (200 ms ease-out) are off-token literals.
- **M12, Gridlock goes back to the board for a beat before the reveal** (rough): "At the buzzer: 0 of 1 car
  cleared" shows for ~1 s, then *disappears* and the plain, unmarked board is drawn again for ~0.3 s (−100 → +100 ms
  in the filmstrip), then the reveal cuts in. It reads as the game un-ending.
- **M13, the opening beat overlaps itself** (rough; with celebrations on): the reveal's big dial counts up in the
  middle of the screen, then glides to its corner while the board rises; for 300–500 ms both the travelling dial's
  "Warming up" / tier word and the resting dial's are on screen at once, over the half-faded board (Flash at 800 ms,
  Gridlock at 800 ms). `src/components/duel/OpeningBeat.tsx` and the resting `ArcMeter` both draw the word during the
  glide.
- **The buzzer → reveal hand-over is a hard cut everywhere** (one frame): no exit for the play screen, no entrance
  beyond the reveal's own 200 ms `phase-in` and 360 ms `moment-fade` (two fades on the same screen, one ease-out, one
  `--jz-ease`).
- **Play again** responds in 115–162 ms and goes straight into the 3-2-1 (no page between).
- **Flash's reveal bars bounce** (`sr-bar-in`, `cubic-bezier(0.2, 1.2, 0.4, 1)`, `src/polish-speed/speed-overhaul.css:134`):
  an overshoot on app chrome (section 9).
- **The Daily** was not played to its end (a run is six rounds); its way in is the same RoundIntro.

## 6. Big moments

Filmed on the room screen harness the checks use (`scripts/safe-area-harness.tsx` via `scripts/theme-screens.ts`, a
dev server with the network stubbed), not under automation, at 390×844, with celebrations on
(`scripts/audit-dec-2026/motion-moments.ts`). Time zero is the first frame the screen is drawn. The harness page takes
≈2.5 s to draw on the dev server, so each fixture's phase clock was moved 2.5 s later to line up with what is filmed.

| Moment | Its table in the code | What the frames show |
|---|---|---|
| Prepare to Duel, 2 players | 6.0 s (`DUEL_START_MS`); the versus screen inside it (`showTimings.ts`) | lineup cards by 0.9 s, the Arc and VS by 1.6 s; **then nothing moves but a thin progress bar for 4.4 s** (M14). No lightning strikes were drawn on the harness. |
| Prepare to Duel, 6 players | same | cards land by 1.2 s, then still (same) |
| Round title (round 1) | `ROUND_TITLE_MS`; rays 2.95 s, hairline 2.7 s, numeral 2.4 s | title in by 0.7 s, slow rays; reads calm, not theatrical |
| Final round | rings, rails, 18 sparks, punch 520 ms | everything lands by 1.95 s; the strongest of the titles |
| Winner reveal, 6 players | `scenePlan(6)`: rows, podiums, count, names last (9.55 s) | rows 6 → 4 at 0 / 450 / 900 ms, podiums rise 1.35–1.65 s, counts 3.5–6.5 s, names last at ≈8.2 s; ends 7.35 s after the first frame plus the names. **The winner's name runs off the screen's edge, cut mid-word** ("Me with a long n", M15). |
| Winner reveal, 2 players | `scenePlan(2)` 6.3 s | last change 4.1 s |
| Podium, 6 players | medals drop bronze (250 ms), silver (550), gold (850), the sweep at 1,250 ms | as the table, everything still by 1.05 s plus the sweep and the banner (1.74 s) |
| Standings, 6 players | `STANDINGS_REVEAL_END_MS` 2.3 s | rows land last to 2nd, 1st with its sweep; still by 1.85 s ✔ |
| Round results, 6 players | `moment-rise` 420 ms, 60 ms apart | still by 650 ms ✔ |
| Reveal 120 / 176 / 192 / 200 | `sequencePlan` (charge 200 ms + min(1,400, 600 + score × 4)) | the dial counts in the centre, holds at each tier mark (150 "Charged" sat on screen ≈400 ms at 176), glides to its corner by ≈1.25 s, the board rises; the room view ("Room", the race lanes) replaces the board at 3.7 s. At 200 a gold surge washes the whole screen yellow for ≈1 s (1.0–2.0 s) and a gold edge holds for 2.4 s; the Captain's lap is drawn on the celebration canvas and was too small at this size to judge frame by frame. |

- **M16, the stage backdrop's warmth restarts its transition every frame** (rough): the winner scene passes a new
  `warmth` on every rendered frame (`src/components/moments/show/WinnerScene.tsx:133,174`), and the backdrop eases
  `--bd-warmth` over 450 ms (`src/design/backdrop.css:31`), so the transition was restarted 49 times in 0.8 s
  (384 → 1,184 ms) and again at 1.73 s. The light always lags the scene by up to 450 ms instead of following it.
- **Two moments at once:** on the reveal at 200, the perfect-moment name ("No pencil"), the tier callout
  ("Overload", with its flash), the surge, the gold edge and the hero all start inside the first 1.3 s; they don't
  wait for one another. New best + star + badge together could not be staged on the harness (checklist).
- **Tap to skip, leaving mid-moment, Reduce Motion and Battery saver:** section 8.
- **Not filmed** (each needs an account, a rated match or a live game state the harness can't give without new
  fixtures): tier promotion and tier down, a badge earned, a pass level-up, practice's new best and star, a Daily
  streak, Overcharge starting and ending in the header, finished pings (the rooms lane's R-F5 covers their place).

## 7. Interruptions

`scripts/audit-dec-2026/motion-interrupt.ts`, 390×844, normal speed.

| What was done | What happened | Ends right? |
|---|---|---|
| Games, Compete and You tapped 80 ms apart from Home | nothing drawn for 1.1 s (the Games page's render blocks all three taps, S-F2), then You fades in; Games and Compete are never shown | ✔ ends on You, fully visible |
| The current tab tapped again | nothing at all (no scroll to top, no response) | ✔ (could be better: section 10) |
| **The game page's Back tapped 100 ms into the tile's flight** | **the tap is lost**: the flight finishes and the page stays open (M19). During a view transition the browser draws the transition's own layer over the page, so a tap in those ~300 ms reaches nothing. | ✘ the player has to tap Back again |
| A second tile tapped 60 ms after the first | the first game's page opens; the second tap is lost the same way | ✔ (as expected) |
| The window turned (390×844 → 844×390) 100 ms into the flight | the flight finishes, the page lays out for the new size, nothing left named or faded | ✔ |
| The app frozen (hidden) 100 ms into the flight and woken 1 s later | the transition completes on waking; nothing stuck | ✔ |
| Slow server (every server call held 2.5 s), Home → Compete | the page fades in at once, then at 2.8 s the boards' skeleton is replaced and the section below **jumps 248 px** (M10) | ✔ ends right, with a jump |
| Reload 150 ms into a tab's fade | a normal fresh load (with the launch splash) | ✔ |

Not done here: Back in the middle of a big moment, and two moments falling due together (the harness serves one screen
at a time).

## 8. Reduce Motion and Battery saver

Sections 1 and 6 were run again with each switched on (sections 2–5 in part).

**Reduce Motion.**

- **Pages:** the global rule (`src/styles.css`, "every animation and transition jumps to its end") makes every tab
  switch a cut: the 220 ms fade becomes 0.01 ms. DESIGN.md section 7 says Reduce Motion is "a 120 ms crossfade to the
  final state" (`--jz-dur-reduced`); only the game page's view transition does that (its calm form: 120 ms, nothing
  flies). Two different reduced behaviours for page changes.
- **Moments end in the right state:** standings draw their final order and totals from the first frame (200 ms);
  the podium is still by 267 ms; Prepare to Duel and the final round are still by 170 ms; the winner reveal keeps its
  order (rows, podiums, counts, names last) but each step appears without motion, ending at ≈7.8 s as in full motion.
  No score, place or result goes missing.
- **M17, the answer board is drawn at the wrong size under Reduce Motion** (wrong): on the room reveal at 176 the
  Box Six board is drawn at about half the size it has in full motion (and the reveal's header cuts "SUPERCHAR…" for a
  frame); at 200 it is first drawn **about twice its size, overflowing its tray and cut at the screen's edges** for
  ≈0.8 s (1.7 s in the filmstrip), then snaps down to the small size; at 4.2 s the room chart's labels are drawn over the
  board for a frame. The board's fit (`useRevealFit`, `src/components/duel/AnswerReveal.tsx`) is measured while the
  opening beat's reduced form has the content at another size (`data-beat`), so it settles on the wrong scale. Stage 4's
  answer-board-size-check measures the board in full motion only.
- The game page's flight becomes the calm crossfade (120 ms) ✔. Every press still scales (to 97 %, instantly) ✔.

**Battery saver.**

- Tab pages lose the page fade (`useMomentEnter` is off under reduced effects) and become cuts, but **Home keeps its
  own section arrival** (`hp-arrive`, 320 ms staggered) and the hero's sheen: Home is the only tab page that still fades
  in (rough, consistency).
- The game page's flight becomes the calm 120 ms crossfade ✔.
- The winner reveal, standings and reveal still run their sequences, with fewer effects (no surge flash at 200,
  `lastChange` 3.35 s against 6.2 s); Prepare to Duel's lineup is the same.

## 9. Consistency: every duration and easing in use

Read from the browser's computed timings of every animation and transition that ran during sections 1–8 (not from
the code), app chrome and the reveal/room screens, game art excluded:

| Duration | Easing | Where | On token? |
|---|---|---|---|
| 70 / 160 ms | `--jz-ease-out` | raised buttons' press and release | ✔ |
| 120 ms | `--jz-ease` | `.press`, `.jz-press`, hover brightness, Battery saver / calm crossfades | ✔ |
| 120 ms | `ease` | Box Six cells' colour | ✘ easing |
| 180 ms | `ease-out` | `fx-pop` on the reveal's score and verdict tick | ✘ both |
| 200 ms | `ease-out` | `phase-in` (every in-match screen), `round-in` (the intro and the stage) | ✘ easing (`--jz-base` is 200) |
| 210 ms | `cubic-bezier(0.2, 0.8, 0.25, 1)` | Gridlock's cars | game art |
| **220 ms** | **`ease-out`** | **the tab pages' fade** (`moments.css:173`) | ✘ easing; the value is `--jz-dur-page` written as a literal |
| 220 ms | `--jz-ease` | the view transition's page crossfade | ✔ |
| 280 ms | `--jz-ease` / `--jz-ease-out` | the tile's flight; sheets in | ✔ |
| 300 ms | `--jz-ease` | the opening beat's fade and rise | ✔ (`--jz-base`/`--jz-slow` would fit) |
| 320 ms | `--jz-ease-out` | Home's sections (`hp-arrive`) | ✔ token, ✘ a second fade on one page |
| 320 ms | `--jz-ease` | standings rows sliding, medals, `jz-show-fade` | ✔ (`--jz-slow`) |
| 340 ms | `cubic-bezier(0.22, 1, 0.36, 1)` | the reveal content's `rise-settle` | ✘ easing |
| 360 ms | `--jz-ease` | `moment-fade` on reveal, podium, final | ✘ duration |
| 360 ms | **`cubic-bezier(0.2, 1.2, 0.4, 1)`** | Flash's reveal bars | ✘ **overshoot on chrome** |
| 380 ms | `ease-in` / `--jz-ease-out` | the GO bolt | moment |
| 420 ms | `--jz-ease` | `moment-rise` (round results), `jz-show-arrive` | ✔ (`--jz-dur-reward`) |
| 450 ms | `--jz-ease` | the stage backdrop's warmth | ✔, but restarted every frame (M16) |
| 500 / 520 ms | `ease-out` / `--jz-ease-out` | spark particles | effect |
| 540 ms | `ease-in-out` | the reveal tray's filter | ✘ both |
| 90 / 110 / 170 ms | `ease-out`, `--jz-ease-out`, `ease-in` | the GO word in and out | moment |
| 1,000–3,000 ms | `linear`, `ease-out` | room moments (rays, rails, rings, surge, charge) | the theatrical moments DESIGN.md allows |

- **Overshoot ("bounce") easings on app chrome** (M18): `animate-pop-in` (`styles.css:1316`, 1.4 overshoot) on
  Home's PlaySlot cards, the answer reveal and the podium; `animate-tag-slam` (`styles.css:1268`, 1.5) on round
  results; `animate-word-scale-in` (1.3) on the podium and final result; `animate-stamp-in` (1.4) on live standings and
  the room route; `podium-award-in` (1.2, `styles.css:2121`); `sr-bar-in` (1.2). DESIGN.md: "No bounce easing on app
  chrome." (The Logic, Word and Speed boards' own pops are game art and are allowed.)
- **The same kind of move timed differently:** a page entering is 220 ms ease-out (tabs), 220 ms `--jz-ease` (the view
  transition), 0 ms (every pushed page), 520 ms (Home); a screen entering in a match is 200 ms ease-out (`phase-in`) and
  360 ms `--jz-ease` (`moment-fade`) **at the same time on the same screen**; "a thing popping in" is 180 ms ease-out
  (`fx-pop`), 220 ms `--jz-ease` (`jz-reel-pop`), 260 ms overshoot (`pop-in`).
- **Size or position animated where a transform would do** (none were seen running at normal speed; from the code):
  the gold Play bar's press animates `inset` and `padding` (`src/polish-layout/nav.css:147`), the rated search bar
  animates `width` (`rated.css:549`), the onboarding dots `width` (`settings.css:229`). Under Reduce Motion several
  elements with a blanket transition fire 0.01 ms transitions on `tab-size`, `top`, `min-height` and `padding` every
  frame (351 on the versus screen alone): harmless, but a sign of `transition: all`.

## Progress log (for a later session)

- Done: sections 1–9 (normal and 4×, 1440×900 for section 1). Raw frames and JSON in `.shots/motion/`
  (gitignored), scripts in `scripts/audit-dec-2026/motion-*.ts`; start the environment with
  `bun scripts/audit-dec-2026/motion-env.ts` after a production build (see "How it was captured").
