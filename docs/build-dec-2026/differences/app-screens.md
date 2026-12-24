# App screens: what is left between the signed pictures and the build (24 Dec 2026)

Branch `claude/app-screens-dec24`. For Codex, to close small differences. Signed pictures: `codex/front-door-dec23`
(`front-door/final/`) and `codex/round-moments-dec23` (`round-moments/final/`). Sheets (today / signed / built) are in
`app-screens/` beside this file. Swerve, Charge & Bank and Shikaku are the signed games.

| Sheet | 375 × 667 | 390 × 844 |
|---|---|---|
| The icon | [1-icon](app-screens/1-icon.jpg) (the same files at every size) | |
| The opening | [2-opening-375x667](app-screens/2-opening-375x667.jpg) | [2-opening-390x844](app-screens/2-opening-390x844.jpg) |
| The loading mark | [2-loading-mark-375x667](app-screens/2-loading-mark-375x667.jpg) | [2-loading-mark-390x844](app-screens/2-loading-mark-390x844.jpg) |
| The round intro | [3-round-intro-375x667](app-screens/3-round-intro-375x667.jpg) | [3-round-intro-390x844](app-screens/3-round-intro-390x844.jpg) |
| The countdown | [4-countdown-375x667](app-screens/4-countdown-375x667.jpg) | [4-countdown-390x844](app-screens/4-countdown-390x844.jpg) |
| Its final round | [4-countdown-final-round-375x667](app-screens/4-countdown-final-round-375x667.jpg) | [4-countdown-final-round-390x844](app-screens/4-countdown-final-round-390x844.jpg) |
| Into the count, frame by frame (today / built) | [5-before-the-count-375x667](app-screens/5-before-the-count-375x667.jpg) | [5-before-the-count-390x844](app-screens/5-before-the-count-390x844.jpg) |

## 1. The icon

- The icons and favicons are the signed C3 files, byte for byte. The share image and the iPhone launch images were not drawn
  in the mockup: the share image keeps today's layout with the slim bolt, the launch image is the opening's first frame.
- Drawn with the icon or the shared bolt, so they changed with it, and no picture was signed: High Rise's flag now shows the
  black C3 square on its gold cloth (`arcade-tuning-a-check` requires the flag to draw the app's icon), and Bridges'
  tram-roof bolt is the slim one. Both belong to the game sessions.
- Bolts drawn by hand inside other art still have the old shape: Matchmaker's card bolt, the Home jigsaw, some identity
  art and the perfect-score bolt on the score strip.

## 2. The opening

- Signed run 1.30 s, built 1.11 s: it leaves at the moment today's launch screen does, so Home is never later. The charge is
  680 ms (signed about 850), the settle 200 ms (signed about 300).
- At 780 ms two of the six sparks are out; all six show from 830 ms until it leaves at 900 ms.
- The gold is flatter than the clip's: one gradient and one lit edge.
- It lands on Home's real avatar, which has the player's colour and is 34 px; the clip's avatar is navy and 40 px.
- Home behind it is today's Home, not the parked Home mockup.
- Black in the light theme too, as the launch image is; the light theme was not signed.
- The JOULZ word under today's bolt is gone, as signed.

## The loading mark

- 32 px and 800 ms a turn, as signed; 24 px in status lines and 20 px in buttons and small rows so no row grows.
- In a gold button it sits on a dark disc and the button stays gold, as signed (today a working button goes navy).
- The leaderboards' line says "Loading the board" (the live words; signed "Loading scores"), and the skeleton rows are today's, without
  the signed avatar discs and name bars: leaderboards belong to a parked mockup.
- The join screen itself is today's; only its button's mark changed.
- The signed round intro sheet shows it with the older word intro (Nucleus): only the mark was taken from it.

## 3. The round intro

- Demo size (Charge & Bank, Swerve, Shikaku): at 375 × 667 today 227 × 349, 227 × 349, 232 × 323, built 222 × 341, 222 × 341, 226 × 315;
  at 390 × 844 today 286 × 526, 342 × 526, 350 × 488, built 282 × 518, 337 × 518, 350 × 488. The signed sheet's demos are 291, 337 and 311 high
  at 375 and 468, 514 and 488 at 390. Today's screen already gives the demo all the free height, so there was no more
  room: the new frame and hairline cost it 5 to 8 px, and it is as big as or bigger than the signed one.
- The demos are the saved ones (older art, their own finger marks and, for Swerve and Shikaku, their own rows); the mockup
  drew the new game looks. Charge & Bank's saved demo is cropped at the sides, as it is today.
- The goal, how-to and points words are the live ones ("Tap CHARGE as the ring meets the mark", "Energy 200", Shikaku 30 / 20).
- The context line sits about 2 px higher or lower than signed, by game.
- The mock's level is Easy for Shikaku; the sheet's deal is Normal.
- Light theme: not signed; the same layout on the light tokens.

## 4. The countdown

- The bolt is the slim one the brief asks for everywhere, so it is about 95 px wide at 375 where the signed B bolt is 124 px;
  the height matches.
- "GO!" is the signed cream (`#FBEDC4`, `--jz-metal-gold-1`) with a gold edge, in both themes.
- The level under the title has no pill, following Joe's ruling for the intro; the countdown sheets still show one.
- The thin line under the title is in the category's colour on every round; the countdown sheets show it on the final round only.
- Final round: the lit rings are 1.4 units thick (signed about 1.8) and the halo is the dial's width; `moments-final-check` pins both.
- The digit is within 3 px of signed (2 to 3 px high on ordinary rounds, 1 to 2 px low in the final), the dial within 5 px.
- The lightning is drawn from the clock, so no two frames have the same strikes.
- Swerve's bottom row has a Lance button now, and its tip card has the live words.
- "Playing" at 485 ms: the signed frame has the game at full brightness with later rocks; ours is still inside the live
  screen's own fade-in, as today.
- The board shows only on phones, in the full-effects look, in rooms and practice. There is none on the computer layout, with
  reduced effects, in a solo challenge or Daily run (its puzzle is not on the phone until GO), or for Matchmaker, whose timed
  look at the cards would start early (`src/lib/duel/countdownPreviewHeld.ts`).
- Seeing the board early at 10 % is what Joe asked for (his answer, 24 Dec 2026), with Matchmaker held out.

### The flash before the count (Joe, 24 Dec 2026): found and fixed

- What it was: the round intro's big picture of the game, not the live board. Practice's clock stands still while a deal loads,
  so a quick start (Home's Play, a game page's Play, Play again) drew its first frames from the old reading and showed the whole
  intro until the next tick, up to 100 ms or so later. It faded in over 200 ms, so its strength varied; with reduced motion there
  is no fade and it reached 100 %.
- The fix is the one in PR 909 (practice and countdown flow; Joe's adviser chose it, 24 Dec 2026): practice's intro has a clock of
  its own (`introClock.ts`), the loading screen stays up as a still until the count has been drawn under it, and GO waits for the
  board's first frame under a still of the count (`startGate.ts`). This branch's own change to `practice.tsx` was dropped. Rooms
  and solo runs never had the flash.
- Kept from this branch: the board behind the count is at zero strength before the count, not only hidden (`countdown.css`).
- The proof: `scripts/countdown-frames-check.ts`, every way into a countdown and every live game at both sizes. While a still is
  up, the still is what is judged, and it has to be solid and cover the screen. It fails on the app without the fix.
- Three faint boards are slow to draw: [slow-3d-countdowns](app-screens/slow-3d-countdowns.md), for the frame rate session.

## Approved and made, 24 Dec 2026 (Joe's adviser)

- `scripts/moments-countdown-check.tsx`: "GO!" is expected in `--jz-metal-gold-1` (cream), was `--jz-art-sheen` (white).
- `scripts/no-wrap-check.tsx`: the launch screen may have no text to judge, because the signed opening has no words.
