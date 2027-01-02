# The brief for one game's page (Ranked review, 2 Jan 2027)

Joe's aim: every game great, fun, exciting, challenging and skilful, unique, with a signature mechanic that is memorable, premium to look at, easy to
understand and to read at a glance. Be honest and independent. **Do not be kind: a game that is merely fine is not there yet.** Change no game:
write only under `scripts/ranked-review/` and `docs/ranked-review-jan2/`. Evidence first, opinion second, and never claim anything about a real phone.
Ranked always plays **Normal**, so Normal matters most; Easy, Hard and Expert are Practice and rooms.

## Order of work for a game (`<type>` is its id)
1. **Look before reading anything.** `bun scripts/ranked-review/look.ts <type> --way=none --levels=normal` (nobody plays) and view the 1 s and 10 s pictures.
   Write down what a newcomer would think the goal is, what is the hero, what is the danger, what to touch. Only then read the help (`game-guide`,
   the intro's own words in the picture) and the sim. What you got wrong is the answer to question 1.
2. **Players.** Write `scripts/ranked-review/players/<type>.ts`: default export `Players` (`lib.ts`) with a `beginner`, `good` and `master`, and `rules`:
   two or more one-sentence strategies with no skill in them ("always drop straight down", "hold the button the whole run", "tap the nearest").
   Reuse the repo's players for the CURRENT stamp where they exist (look for `scripts/*players*`, `*bots*`, `*oracle*`, `*-player.ts`, `*-proof*`,
   `scripts/arcade-skill-bands/bots/`), with human limits: a beginner reacts in about 0.38 s, slips often, looks a little way ahead and does NOT know
   the game's hidden idea; good 0.23 s; master 0.16 s and knows it all. `arcade((puzzle, rng, level) => (t, state) => event|null)` plays tick by
   tick; `fromEvents(puzzle, events)` takes a log. Check the field that stamps the deal: an old-stamp bot is no evidence.
   `bun scripts/ranked-review/skill.ts <type> --deals=24` runs all levels side by side, graded by the server, and saves `data/<type>.json`. It also prints
   how many boards there are to learn, how the score builds every 5 s, and what a master's log scores blind on another deal. Keep it to about a
   minute (fewer deals for a slow master; say how many).
3. **Hands.** `scripts/ranked-review/hands/<type>.ts` (see `hands/rally.ts`, `hands.ts`): real touch events on the running game, 5 or more gestures: the
   plain one, a very quick one, one that starts off the hero, two in quick succession, a slightly crooked swipe, one on the edge. Compare what was
   recorded with what the thumb meant. `bun scripts/ranked-review/hands.ts <type>`. Ticks late include the test rig's own delay (about 2 to 7), so
   only call it lag when it is well above other games or the reason is in the code (say where).
4. **Play it in the browser at all four levels** with your players: `bun scripts/ranked-review/look.ts <type> --who=good --jobs=1`, and `--who=beginner
   --levels=normal --tag=beg`. View the pictures (join them with `sheet.py` to read many at once; then open one or two at full size). Check text under
   12 px, things overlapping, things lost against the background, what the last ten seconds look like, whether the finish feels like something.
   Ends saying "Score pending" on the very first run are the dev server waking up: run it again.
5. **Picture.** Copy the best honest mid-play frame (390x844 at 2x, a moment a good player would meet, NOT the prettiest possible) to
   `docs/ranked-review-jan2/pics/<type>.jpg`.
6. **Page.** `docs/ranked-review-jan2/games/<type>.md`, exactly this shape (the builder adds the picture and the skill table, so don't repeat every figure):

```
name: Hover
stamp: hoverRev 17 (rebuilt 1 Jan, in the batch)
signature: one line, or "none"
verdict: one or two blunt sentences
fix: the smallest change that would make it great, one or two sentences
list: ready | tuning | design
marks: fun 6, skill 7, clarity 5, look 8, feel 7, overall 6
---
**1. Clear in ten seconds?** …
**2. Signature.** …
**3. Does skill pay?** … (spread on Normal; what a beginner does not know)
**4. By heart, or by one rule?** … (the rule's score against the good player's)
**5. Levels.** …
**6. Controls.** …
**7. Reads at a glance?** …
**8. Premium?** …
**9. Faults.** … (real ones, with where: file:line or picture)
**10. Exciting?** … (does tension rise; the moment a player would talk about)
**What is wrong.** …
**The smallest change that would make it great.** … (concrete: numbers, what is on screen; for a design change, what you would prototype first)
**How this was measured.** … (one or two lines; what is NOT known)
```
   Plain British English, short sentences, no marketing, no names of files except in 9 and the last line. Say "computer player", never "player", for a bot.

## The scale (use all of it)
4 or less: would hurt Ranked. 5: works, forgettable. 6: fine. 7: good, a reason to come back. 8: great, ready. 9: among the best phone games of its
kind. 10: nobody gets one. Overall is a judgement, not an average: a game with no memorable idea cannot be over 6, a game a one-line rule beats cannot
be over 5. `ready` needs 8 or more overall. `tuning` means numbers, sizes, sounds or drawing only. `design` means a rule or a mechanic must change.

## Sharing the machine
Four cores, several people. One heavy job at a time each: `look.ts` with `--jobs=1`, one `skill.ts` at a time. Don't start another dev server (5190 is up) and don't stop that one.
Don't commit or push; the session lead does. Don't touch other games' files. Your pictures go in your own folder under the default `--out`.
