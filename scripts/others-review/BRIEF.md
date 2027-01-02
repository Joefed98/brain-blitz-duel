# The brief for one game's page (the 61 games outside Ranked, 2 Jan 2027)

Same review, same standard, same tools as the Ranked roster's. **Read `scripts/ranked-review/BRIEF.md` first: its order of work, its page's ten points and its
scale all apply here**, with the changes below. Read two finished pages for the tone and depth wanted: `docs/ranked-review-jan2/games/orbit.md` and
`docs/ranked-review-jan2/games/sudoku.md`. CLAUDE.md's rules hold: change no game, no check, no app code.

What Joe wants from every Joulz game: fun within the first ten seconds, easy to understand and read at a glance, hard to master, skill that clearly separates a
beginner, a good player and a master, great controls on a phone, its own memorable mechanic, a premium look, and dealt fresh so it cannot be learned by heart.
**He would rather retire a weak game than carry it. Be honest and hard. Do not be kind.**

## Where things go
Write ONLY these, for your own games: `scripts/others-review/players/<type>.ts` · `scripts/others-review/hands/<type>.ts` (arcade) ·
`scripts/others-review/touches/<type>.ts` (puzzles) · `docs/others-review-jan2/games/<type>.md` · `docs/others-review-jan2/pics/<type>.jpg`.
The tools write `docs/others-review-jan2/data/<type>.json` themselves (never by hand). Scratch files go in the scratchpad. No commits, no pushes, no `git stash`/`checkout`.

## The tools (run from the repo root; always `export RR_OUT=/tmp/claude-0/s/106498915691/scratchpad/look` first; pictures land in `$RR_OUT/<type>/`)
- `bun scripts/ranked-review/skill.ts <type> --deals=24` : beginner, good, master and the no-skill rules, four levels, scored by the server. **Never under 20 deals a
  level.** `--nosave` while you tune; `--who=rules --merge` to redo the rules only; `--levels=normal` for a quick look. Under 110 s: run it in the background if longer.
- Players files import from `"../../ranked-review/lib"`, `"../../ranked-review/kit-players"`, `"../../ranked-review/arcade-kit"`, `"../../ranked-review/sports-kit"`;
  copy the style of `scripts/ranked-review/players/orbit.ts`, `tripeaks.ts`, `onematch.ts`. A puzzle with a fairness kit works with no players file, and the lead is already running
  those (see `data/<type>.json`): to add rules, write a file that spreads `kitPlayers(type)!` and adds to `rules` (`sendSteps` in kit-players.ts submits timed steps as a phone does).
- `bun scripts/ranked-review/look.ts <type> --jobs=1 [--levels=normal] [--way=none|half|win] [--who=good] [--size=375x667] [--tag=x]` : the real app, pictures. Puzzles: this one.
- `bun scripts/ranked-review/arcade-look.ts <type> --part=none|good|beginner|levels [--size=375x667]` : arcade games, a whole round in pictures.
  If a 3D game draws too slowly: `slow-look.ts` / `slow-hands.ts` (same use, page clock slowed).
- `bun scripts/ranked-review/hands.ts <type>` : real touches on an arcade game. `bun scripts/others-review/touch.ts <type>` : real touches on a puzzle board (with no touches file it
  prints the board's tappable parts; see the `Touch` interface).
- `python3 scripts/ranked-review/sheet.py <out.jpg> <width each> <pictures…>` : join pictures to view many at once. View what you shoot: a picture nobody looked at is no evidence.
- The dev server on 5190 restarts itself when it runs out of memory; the tools wait for it. **Never start or stop it.** Give a browser command `timeout 280` or run it in the background;
  two browsers and three sim workers run at a time across everybody, so a wait is normal. Do other games' reading and players meanwhile.

## What is asked beyond the Ranked brief
1. **No-skill players, all four kinds wherever they can exist**: *tap everything* (fast, blind, all over the play area, the whole round), *hold one input* (or never touch), *repeat one rule* (the best
   one-sentence rule you can think of: try two or three, you are trying to BREAK the game), and *follow the game's own hint* (glow, ghost, lit square, arrow, suggested move; if the game has none, say
   so). Give them a plausible human tap rate (up to 6 taps a second) and, for a rule that needs aim or timing, also a version with the good player's hands.
   A rule that reads the answer, the seed or hidden state is not a rule. If one matches or beats the good player on any level, say so plainly with the numbers.
2. **Both screens**: look at real play at 390x844 and at 375x667 (Normal at least). Say what is cut, tiny, covered or crowded on the smaller one.
3. **Touches lost**: at least five gestures, including two quick taps on different targets (90 ms apart), a tap that slides 10 to 14 px, a second finger while the first is down, and the edge.
4. **Boards repeat**: `data/<type>.json` → `variety` has the lead's count (distinct boards in up to 400 deals, and the store size worked out from the repeats; if your game is not in yet, run
   `bun scripts/others-review/variety.ts <type>`). Say how many boards there are and whether knowing one by heart would pay. Find the store in the code if there is one.
5. Beginners must not know the game's hidden idea. A kit that plays toward the known answer measures pace and care only: say so on the page.

## The page: `docs/others-review-jan2/games/<type>.md`
```
name: Hover
stamp: hoverRev 17 (rebuilt 1 Jan) — read it off the dealt puzzle
signature: one line, or "none"
summary: one or two blunt sentences (bold at the top of the page)
wrong: what is wrong, in two short lines' worth (at most 45 words)
noskill: PAYS | PARTLY | NO. then one or two sentences with the numbers, best rule against good player on Normal (and any level where it wins)
touches: NONE LOST | LOST. then what is lost, in one sentence
repeats: YES | NO. then how many boards on Normal and whether learning them pays, in one sentence
fix: the ONE change to make first, one or two concrete sentences
verdict: ready | keep | tuning | design | retire
ranked: yes | after the fix | no. then why in a few words
marks: fun 6, skill 7, clarity 5, look 8, feel 7, overall 6
---
**1. Clear in ten seconds?** …   (the same ten points and closing paragraphs as the Ranked brief, in the same words)
```
Header lines are one line each, no line breaks inside. The builder adds the picture, the table of scores and the head's lines, so don't repeat every figure in the body.

**Verdicts.** `ready`: 8 or more overall, nothing that must change first, belongs in Ranked now. `keep`: does its job outside Ranked as it stands; not worth work before others. `tuning`: numbers, sizes,
sounds, drawing or words only. `design`: a rule or mechanic must change, and there is an idea here worth the work. `retire`: no idea of its own, or a better game in the app already does this, or it would
take a new game to save it. Use `retire` when you mean it: name the game that already does its job better.

**Keep to the same scale as the 49 Ranked games** (overall): Minefield 3 (a blind rule beats it), Gemstone 4, Apex 4, Box Six 5, Trio 5, Orbit 5, Curl Champ 5, Blockzone 5, Pinball 6, Grappler 6, Free Cell 6,
Exact 6, Hover 7, Bonk 7, Pipeline 7, Breaker 7, Gridlock 7, Vertigo 7, One Match 8 (the best of them). No idea of its own: 6 at most. Beaten or matched by a one-line rule: 5 at most.

Write plain British English in short sentences: no jargon, no marketing, no dashes as punctuation. Say what was measured and what is judgement. Nothing is claimed about a real phone.

## Report back to the lead (short)
For each game: id, overall, verdict, the three Normal medians, the best no-skill rule's Normal median, anything you could not measure, and any doubt about your own figures.
