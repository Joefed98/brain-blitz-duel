# The combined header line: mock-ups for Joe's approval (stage 2a, 30 Nov 2026)

No app code changes here. These are mock-ups drawn on the live app (real CSS, Archivo, the timer bar, the approved score bug and the race
strip's own dots), made by `scripts/shots/header-line-mockups.ts`. **Joe's rule: games and boards never shrink.** Every one of the 40
mock-ups below was measured: the header stays 60 px, the world's box does not move (`regionMoved` false in `report.json`), the strip takes no
height (it sits inside the round line), and nothing overlaps or is cut. `report.json` has every box.

## The sheets (open these)

`sheet-375x667-dark.png`, `sheet-390x844-dark.png`, `sheet-375x667-light.png`, `sheet-390x844-light.png`: ten states each. Single shots are in `shots/`.
Game screens stay dark in the light theme (DESIGN.md: the light theme reaches the navigation only), so the light sheets differ from the dark
ones only in the timer bar's track and the page behind the sheet.

## The line, state by state

The left cell is 140 px wide at 375 and 147 px at 390 (the avatar steps aside at these widths). Row 1 is the name, row 2 is the round line.

| # | State | Row 2 reads | Strip |
|---|---|---|---|
| 0 | Today (main) | ● ▮▮▮ Round 2 of 6 | none |
| 1 | Normal round, a course game (Apex) | ● **2/6** | every racer, 155 px at 375 / 163 px at 390 |
| 2 | Normal round, a score game (Breaker) | ● 2/6 | every racer (their scores), same widths |
| 3 | Overcharge active | **Double points · 6s** in gold (the whole line) | your own dot only, 87 / 94 px; the score's fine line glows brighter |
| 4 | Final round, a course game | ● **FINAL ROUND** (#539's gold tag) | your own dot only, 95 / 103 px; #539's gold hairline under the header |
| 5 | Final round, a score game | ● FINAL ROUND | empty: the track and the flag, no dots |
| 6 | Final round and Overcharge | Double points · 6s | your own dot only; the gold hairline stays |
| 7 | A puzzle (Box Six) | ● Logic, Round 2 of 6 | none; the right side reads the place ("2nd") |
| 8 | Ring timer look | ● 2/6 | your own dot only, 99 / 107 px |
| 9 | Chip timer look | ● 2/6 | your own dot only, 87 / 95 px |

The score bug is as approved: a live score is a gold number with its fine line filling towards 200 and nothing under it; a game whose canvas
shows the score reads the room place in quiet text. The category stripe stays at the left of the name and the round line.

## What needs Joe's yes

1. **One rule for the strip:** other players' dots show only when the strip has about 120 px (the normal round with the Bar timer: 155 / 163 px).
   Anywhere narrower, only your own dot shows: the final round (as Joe set), Overcharge, and the Ring and Chip timer looks. Five rivals in
   87–99 px bunch into a smear (tried; state 3, 8 and 9 first drew them and looked crowded), so this is the clean way. Rivals come back when the line frees up.
2. **Overcharge takes the whole line for its 8 s** ("Double points · 6s", counting down in whole seconds, in gold), then the line comes back. In a final round
   the gold hairline under the header still says FINAL ROUND while Overcharge holds the text (state 6).
3. **"2/6" in a room, and the level mark hidden in a room.** Rooms are always Normal, so the four level bars say nothing there and cost 28 px;
   hiding them in room rounds is what gives the strip its width. Practice, the Daily and any other round keep today's level mark and wording.
   A puzzle keeps "Logic, Round 2 of 6" (no strip, so it fits).
4. **A score game in the final round draws an empty track and the flag** (quiet, keeps the slot's footprint). If you would rather it drew nothing, say so.
5. **The strip's own 22 px row goes** (what is on main from #534 for Apex): the slot moves into the round line, where it takes no height. That is my
   follow-up PR; stage 3's PR 2 then feeds it racers. Its widths are what the sheets show (they are the free space to the next thing, so
   they follow the header, not the other way round). Stage 3 measured 157 / 172 px; mine are 155 / 163 px because I stop 8 px short of
   the score block's cell at both widths.

Not on main yet and drawn as their PRs describe: Overcharge (#535's hook `useOvercharge`) and the FINAL ROUND tag and gold hairline (#539).
