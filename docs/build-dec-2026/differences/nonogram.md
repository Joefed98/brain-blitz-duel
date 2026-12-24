# Mosaic (`nonogram`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (start and mid-play), and the finish and box on both levels at 390x844.
Sheets were made with the session's own side-by-side tool; `scripts/shots/signed-compare.ts` had not landed.

## Play screen (`look/start-mid-play.png`)

1. The wall's waves are drawn in code: the same rows, colours, pitch and curve, but which small tiles catch the light differs.
2. A line filled past its numbers still turns its numbers a soft red. The picture shows no such state.

## Finish (`finish/finishes.png`)

1. **No dark bands behind matched column numbers.** The finish pictures show one down from the top of the screen behind every
   matched column; the look has none, and the look wins.
2. A row that was not matched but has some tiles keeps them flat in the shadow; the pictures only show empty unfinished rows.
3. Crosses still on the board fade out on the win and grey with their wells on the loss. The pictures show a board without any.
4. The old loss showed the finished picture faintly and ringed wrong tiles. The signed loss shows neither, so both are gone;
   the answer screen still shows them.

## Performance box (`box/performance.png`)

1. Its height on the screen is the shared box host's, not the picture's (36 px higher there).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.
