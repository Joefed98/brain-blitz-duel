# Stage 6 PR 7: check lines for Joe's approval

PR 7 puts stage 6's pieces into rooms and results: chips in rows, discs in chat and pings, mini cards on the podium,
the full card in the sheet. Names are never cut. Three checks were written for the old strip and PlayerCard, and they
fail on PR 7 as they stand. This branch holds the proposed lines. Nothing is merged until Joe approves; each changed
line carries "Proposed for Joe's approval, 4 Dec 2026 (stage 6 PR 7 …)" and becomes "Changed with Joe's approval, <date>"
once approved.

## 1. identity-everywhere-check

Every row: before → after.

| Before | After | Why |
| --- | --- | --- |
| the two accounts draw their card strip (`[data-card-strip]`) | the two accounts draw their chip (`[data-card-size='chip'][data-card-kind='card']`) | rows draw stage 6's chip |
| every cosmetic: card art, frame, name colour on the strip | **split in two**: the chip rings the avatar in the Gold frame's metal (`data-tone="gold"` on its disc); **and** every cosmetic on the full card: card art, frame, name colour (new line, in the sheet) | the chip shows the avatar and the frame's metal only; card art and name colour are on the full card a tap opens |
| the tier emblem and badges on the strip | the tier emblem on the chip; **and** the tier emblem and badges on the full card (new line, in the sheet) | the chip shows no pins (gallery v3); the badges are still proved, on the full card |
| a 16-character name, ellipsised when it must be (`data-ellipsis`) | a 16-character name, never cut (no `data-ellipsis`, no "…") | Joe, 4 Dec 2026: no "…" anywhere |
| the under-18 is shown with their card inside the room (`[data-card-strip]`) | the same, on the chip selector | selector only |
| a guest keeps colour and initial (`[data-nameplate='plain'] [data-player-badge]`) | the same, `[data-card-kind='guest'] [data-player-badge]` | selector only |
| scores, places and arrows sit outside every strip (`.pcard-strip, .nameplate`) | … outside every chip (`.jzcard-chip`) | selector only |
| a tap opens the full card (PlayerCard) in the shared sheet (`.pcard:not(.pcard-strip)`) | … (FullCard), `[data-card-size='full']` | selector only |
| the round leaderboard draws the account strips | … the account chips | selector only |
| round scores sit outside every strip | … outside every chip | selector only |
| the accounts on the podium are full cards (PlayerCard) | the accounts on the podium are mini cards (1st at 96 px, 2nd at 56 px) | the podium draws mini cards (plan v3); a full card in the sheet on tap |
| a guest on the podium keeps colour and initial, opening nothing (`[data-nameplate='plain']`) | the same, `[data-card-size='mini'][data-card-kind='guest']` | selector only |
| an account's chat line draws their mini card (`[data-mini-card][data-card-art='card-art.grid']`) | an account's chat line draws their disc, ringed in their frame's metal | chat draws the disc (plan v3) |

Nothing is dropped. The card art, name colour and badges that the old strip carried are now checked on the full card.
Result on this branch: 87 checks, all pass (85 before; two lines added).

## 2. card-art-fit-check

| Before | After | Why |
| --- | --- | --- |
| "no text cut off (the name's ellipsis is the one allowed cut)" | no text cut off, names included: at most two lines, no "…", never past the row, on the cards and on chips in rows 150, 200 and 320 px wide | Joe, 4 Dec 2026 |
| the name's floor 13 px | **12 px** | **a loosening**: a two-line name, and the full card's single line, go to 12 px to fit 16 characters; other lines stay at 12, the number and constellation at 11 |
| cards rendered as static markup | cards mounted by React in the browser (`clientPage`, `player-card-client.tsx`), so the name's fit is measured as in the app | the static markup never ran FitName |
| (none) | the widest username (16 W's) on every mini height and a 240 px full card in every frame; a 16-character guest name with spaces in every kind | proves the worst case |

One exception the check allows: a name over 16 characters (none the app accepts; only older stored names and check
fixtures) may go to 10 px rather than take a third line. card-art-fit-check uses no such name.

## 3. celebrations-check (fixture)

`scripts/fixtures/celebrations-off.json` re-recorded (`bun scripts/celebrations-browser.ts --record-off`). Only markup
changed, on five screens: podium, standings, final2, lobby3, reveal150. Strips became chips, discs or mini cards;
`truncate` became `break-words` on the final screen's title. Every line in `celebrations-browser.ts` is unchanged.

## Questions for Joe

1. Approve the three changes? **Recommended: yes.** Nothing is dropped: the old strip's cosmetics are checked on the
   full card.
2. The name's floor goes from 13 px to 12 px. **Recommended: yes.** At 13 px, the widest 16-character names don't fit
   on a 240 px full card or two lines of a 56 px mini card.
