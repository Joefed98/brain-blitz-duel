# The big moments of a room and match (December 2026)

Mockups and film only. No app code is changed. Open `index.html`: it has the "today" sheet, links to one page per moment, and `10-whole-match.html`, which plays the recommended set end to end for a room of 2 and a room of 8.

| Moment | Recommended | Also shown |
| --- | --- | --- |
| Room starting | A House lights down, 1.6 s | B Plug in |
| Prepare to Duel | A Walk-on, 6 s | B Live circuit, C The cut |
| Round title | A Follow spot, 3 s then 1.2 s | B The run, C Category cut |
| Final round | C The Captain calls it, 4 s | A Lights out, B Overload |
| Game to result | A Blackout, 1.1 s then 0.6 s | B The take, C Shutters |
| Lead change | A The light moves, 2 s then 0.9 s | B Overtake |
| Hidden scores | A Sealed, 3.5 s | B Charging |
| Rated: match found | A Found you, 1.5 s | B Lock on |
| Rated: rank change | A The forge, 3.6 s | B The climb |

Not redesigned: the round intro, the 3-2-1 countdown, Standings, the winner reveal and match finish. The new moments end on, or start from, those screens' own first and last frames.

Joe approved the recommended set as it stands on 24 December 2026, including Captain Joulz calling the final round in every match. [`BUILD-NOTES.md`](BUILD-NOTES.md) says how to build it, including the seven points settled after the films.

## Things to know

- The players, scores, ratings and room code in the films are made up. The room is set to total score; a placings room would show the gap in places.
- Rated has no "match found" screen on the live path today (`src/routes/rated.tsx` goes straight to the room), so that one is new.
- The Captain's landing ships as about 40 small pictures. A phone that hasn't got them in time shows the same screen, words and timing without him.
- Reduce Motion clips are the held states with 120 ms cross-fades. Battery saver clips hold the lights still and turn the line effects off.
- No sound was made. The cue lists use the app's existing cue names where one exists.
- Nothing was tried on a phone. `source/cost.json` is script and layout time with the processor slowed six times, not graphics time.

## Making it again

From the repo root, with `S` a scratch folder: `bun source/today.ts` and `today-rated.ts` film the app as it is; `captain-render.ts` and `pack.py` make the stills; `python3 source/jobs.py > $S/jobs.txt` then `bun source/film.ts $S/jobs.txt $S/clips 1/1` films the scenes; `strips.ts` and `assets.py` make the strips; `match.py` joins the whole match; `build.py` writes the pages from `content.py`.
