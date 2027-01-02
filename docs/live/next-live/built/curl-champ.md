# Live Curl Champ: built beside drawn

2 January 2027. `curl-champ-390.webp` and `curl-champ-375.webp` show all 24 drawn states, the drawing on the left and the built screen on the right, at 390 × 844 and
375 × 667. The built ones are the app's own room screens in Chromium with the live server in the page (`bun scripts/live-curlchamp-sheets.ts`). Nothing here has been
on a phone.

**How late the rival is drawn:** their aim and their running stone are 0.41 s behind in the middle on a good line (20 ms there and back), 0.43 at 40 and 80 ms, 0.47 at 150 ms and
0.45 on a line that stalls; never more than 0.52. Nobody plays while the other's stone runs, and your turn begins as it stops in your picture, so it costs nobody anything. Your
own stone is on its way within two frames of your finger lifting. No stone ever jumps and the picture never goes back (`live-curlchamp-feel-check`).

## Every difference from the drawings

**In what they say**

1. The stones, the scores and where things lie are a real match's, so they are not the drawing's.
2. The card's help with a throw is Practice's own guide, word for word, with "Stone 2 of 3" for its "of 4". So where a drawing says one thing ("Stop inside the lit red"), the built
   picture says what the guide says of that ice.
3. "For the match" and "Level. One stone each" open the turn for four seconds; then the card goes back to helping with the throw. The drawings show one moment.
4. While the rival's stone is in their hand and no aim has come yet, the card says "They're taking aim". Not drawn.
5. Words for moments nobody drew: "Yours has stopped. Waiting for Marlowe's"; "Marlowe is nearer. They choose who throws first"; who throws first once it is chosen; an opening level and
   thrown again, or settled by a toss; "Out of time"; the first and the second of a pair of extra stones, looked at; "Level again".

**In what is drawn**

6. The header is every live game's: the two scores stand where they do in live Rally, a few pixels from the drawing's.
7. The rival has no figure: their stone slides out by itself. (The drawings show none either, but Practice has the Captain deliver, and he still delivers and sweeps yours.)
8. The red ring stays where the rival aimed while their stone runs to it. The drawing has it only before.
9. The red edge as the clock runs out is on your own clock only, and goes down a second at a time.
10. The pill that turns the curl over, and "Throw first", use the app's own button colours.
11. The replay's view of a throw shows no aim: the other player's was never stored, and yours is gone once it is thrown.
12. On a phone as small as 375 × 667 the line "Dots are stones, numbers the points so far" is left out, so that everything above it fits.

**Not drawn, and built**

13. The room's TV: the sheet lies on its side, in both players' colours, and the picture goes along with the stone. Above it each player's total and the shot clock; under it whose stone it
    is, or what an end came to. Its result has the same chart as the phone's.
