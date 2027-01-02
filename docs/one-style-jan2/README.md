# One style (2 January 2027)

Every app screen on one small set. The set itself, in every state, is `set/set.png`; the rules are in `DESIGN.md`
(hard rule 5, sections 3, 4, 5 "The set", and 8). Inside a game, its board and its arena, nothing was restyled.

Each group has four sheets, before on the left of each pair and after on the right: `375-dark`, `375-light`, `390-dark`
and `390-light` (375×667 and 390×844). They are drawn by `bun scripts/shots/one-style.ts shots <dir> --list=<names>` from the
screens the checks use, with made-up players; names, times and "s left" differ between two drawings of one screen.
The batch moved on between the two drawings, so game counts, star totals and round lengths differ too. Promoted and the round
title are drawn with their lit backdrop on, as on a phone with a graphics chip; a browser without one skips it (the pace work).

Nothing here has been looked at on a phone.

## What changed on every screen

1. **Ground.** One slate behind every page. Challenges, the Daily, profile pages, settings, sign-in, tournaments, rooms before
   the lobby and the ranked pages were flat near-black, with a dark corner vignette on some. A bar pinned at the foot is the
   slate's own colour, so its black band is gone.
2. **Cards.** One lit navy card: a gradient face, a light top edge, a hairline, a soft drop, 16 px corners (12 for a small
   one). It was this only on the tabs; elsewhere a flat dark panel. A list is one card of rows, or each row is a card, never both.
3. **Gold button.** The gold metal face everywhere (it was flat champagne off the tabs). Three heights: 60, 52 and 44.
4. **Secondary button.** One raised navy face with a light top edge and a ledge (white in the light theme); it was flat navy.
   Chat, the room menu and the ⋯ buttons are the same face, square; some had no face at all.
5. **Chosen.** One look for every switch, chip and board scope: navy metal. It was white on chips, a white outline on switches
   off the tabs, cyan or the category's colour on leaderboard scopes. Category chips keep their category's colour.
6. **Page header.** A chevron at the page's edge, the title beside it on the left, one quiet thing on the right, at the height
   the tabs use. There were ten, some centred, some with "‹ Back" on a line of its own; pages start up to 48 px higher.
7. **Gutter.** 16 px at each side; it was 20, 24, 32 or 40, and doubled on ranked, tournament and sign-in pages.
8. **Type.** 13, 15, 17, 20, 24, 32, with 48 for a moment's number; five weights with one job each. Titles, section titles and
   sheet titles are the heavier, wider cut the tabs had.
9. **Inputs.** One 52 px well with one thin line; some had no line, some two.
10. **Long text** wraps or shrinks; the "…" is gone from the country picker, the customise page, board headings and page titles.
11. **Red words** (a failed request, Delete, Clear, a rating going down) are one red that reads at 4.5 : 1 everywhere; there
    were three, two of them too faint on a raised face.
12. **Sheets** keep the 16 px gutter on both sides. The Ranked picker, the leaderboards' board list and a friend's options ran
    edge to edge, and the picker's Play button touched the line above it.
13. **Large figures and titles** came onto the scale, so most are a little smaller: 48 for a moment's number (a match score was 50 to
    60, the Daily's total 68), 32 for a page's own figure or a hero's title (36 to 46), 24 for a page title (26 to 28).

## 1. The tabs (`1-tabs-*.jpg`)

Home, Games, a game's page, Compete, Shop and You. These were the better half, so they set the style and changed least.

- **Home:** Create room and Join room are the raised button. The rating and Today's section are 1 to 3 px lower. The hero's
  game name and rating are on the scale (24 and 32 px).
- **Games:** Who Blows First's card and the switch are unchanged but for the type scale.
- **A game's page:** the black fade to the foot is gone, so the category's colour runs the whole page; the Best, level and
  Difficulty cards are lit; Play is gold metal; the bar behind Play is the page's own colour.
- **Compete, before Ranked opens:** its first card is lit and 4 px taller; Play today's Daily is gold metal, Practise a game raised.
- **Shop, You:** Customise card and the shop's lesser buttons are the raised button. Nothing else moved by more than 2 px.

## 2. Practice, the Daily and challenges (`2-daily-practice-*.jpg`)

- **The Daily:** the title is beside Back, not under it, and "Closes in" is plain text on the right (it was a pill). The page
  starts about 48 px higher, so the top 100 shows without scrolling on the small phone.
- **Daily results:** the total is 48 px, was 68; the metal Share button and the raised Today's board. The rows are unchanged.
- **Daily archive, Challenges:** the title is on the left beside Back; Challenges' was centred. "In progress" fits its tab (it
  touched both edges).
- **Make a challenge, open a challenge:** the title is beside Back. Chosen chips are navy metal, not white.
- **Challenge standings and final results:** every row has the same card (only yours had); Share, New challenge and Done are raised.
- **Show answer with no clock:** no change; that pale screen is a signed look of its own.
- **Happening now:** the chosen chip is navy metal, not blue, and the chips have a hairline; the page starts higher.
- **Welcome:** the game cards are unchanged; their headings are 32 px, and Go to Home is raised.

## 3. Rooms, lobbies and results (`3-rooms-*.jpg`)

- **Rooms:** the title is on the left beside Back. Display name and code are wells with one line.
- **Lobby:** the ⋮ has a face like every menu button. Every player's row is lit; yours keeps its gold outline. Share, Copy link
  and Chat are raised.
- **Room settings:** the sheet has the card's face, with the switches set in it; its foot bar has no black band.
- **Join from a link, room not found:** on the slate; Home is raised; the code box has its line.
- **Round results:** the cards are lit, and the dropped-player notice has the same face. Chat and ⋯ have faces.
- **Standings, duel standings:** every row is a card; only yours is brighter. The rows, medals and figures did not move.
- **Final results:** the list is one card, its button bar has no band, Share is raised. The podium is untouched.
- **Veto and knockout:** lit cards and a raised chat button; "OUT" is a shade lighter.
- **Chat:** the sheet has the card's face and its quick phrases are the same chips as everywhere.

## 4. Ranked, leaderboards and tournaments (`4-ranked-*.jpg`)

- **Searching, Match found:** the signed stages are kept. Side gutter 32, was 40, so the cards are 16 px wider. Cancel is raised.
- **Ranked result, four and eight player standings:** the gutter was 40 to 64 px and is 16. The Puzzles and Arcade changes fit
  on one line, names are larger, and the next game's bar is the page's colour rather than a box.
- **Tiers:** Back stands beside the title (the before picture's test page left it out). The box round all its cards is gone (a style meant for Compete's card was catching this page). Each tier's lines
  have room to stand on one or two lines rather than three.
- **Promoted:** only the button changed.
- **Leaderboards:** the chosen scope is navy metal on every board (it was cyan, or the board's category). Rows and the top three
  are lit cards. Back has no box.
- **Daily top 100, King of the Hill:** the same, and the chosen chip was white. Hill rows did not move.
- **Tournaments:** the event page's gutter is 16, was 40. "Tournament" and "Rules" stand beside Back, were centred.
- **Match report:** the page starts higher. The score is 48 px and the title 24, both smaller; its order and words are as they were.
- **Ranked roster** (new in the batch on 2 January, so its before is the page as it arrived): the title is the heavier cut of every page title. The side's
  rating is 24 px, was 28 on the taller phone, and its card's padding is 12 and 16. Every other size was on the scale already.
- **Left as they arrived that day:** match found with Accept and Decline, the tale of the tape and the duel score bar, which are
  signed mockups, and bans and picks in rooms, which is off (`ROOM_DRAFT_ON`). Bans and picks still has text at 11 and 12 px.

## 5. Profile, shop sheets, pass, settings and sign-in (`5-you-*.jpg`)

- **Profile, squad:** the squad page starts higher; its tiles are lit. In the light theme Captain Joulz's panel is navy, as in the dark
  one: his name was white on near-white.
- **Badges, Friends, a friend's profile, Customise:** the header is higher, the cards are lit, "Choose" is cyan like every way
  onward, search has its well. The player card on a friend's profile and at the end of sign-up is centred; it was to one side.
- **Settings, Account:** lit cards. "United Kingdom" shows whole (it ended in "…"). "Match my device" fits its switch (it was
  cut). "Account" is a page title on the left.
- **Sign-in and sign-up:** the gutter is 16, was 40, so the terms line takes two lines, not three. The name has its well; the
  steps and colours fill the width.
- **Terms:** the bar with I agree is the page's colour.
- **Shop, pass, Plus:** the pass level and Plus plans are lit. The buy sheet has the card's face and a metal button.

## 6. The frame round a game (`6-frame-*.jpg`)

The live header, timer, ticker, 3-2-1, Prepare to Duel, the round title and the answer reveal's layout are signed looks. They
were measured against the set and kept. What changed:

- **Answer reveal:** Solution and Yours, and Your run and Room, are the one switch (a white pill, and a white outline, before).
  Its score strip, text and pictures are the signed sizes.
- **Ready page:** small text that was 12 px is 13, and the scoring line that was 14 is 15, where the page is not already fitting
  them to the screen; the sheets show no visible move.
- **How to play:** the same sizes: 13 for labels, 15 for the lines, 20 and 24 for the goal.
- **Event ticker:** its weights are the set's own; nothing visible.
- **Live rounds:** no change. The ball and the scales are only caught at another moment.
- **The performance box** is each game's own signed object, so it is unchanged.
