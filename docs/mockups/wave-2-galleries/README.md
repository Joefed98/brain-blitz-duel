# Wave 2 galleries: ranked play's depth

Mockups only, for Joe to pick Wave 2 screen by screen. Nothing here is app code: nothing under `src/` or `supabase/`
changed. Never merged.

- **Open `index.html`**: every screen and direction with its pictures. Each page is one HTML file with its CSS and JS
  inline. The tokens are `src/design/tokens.css` itself, inlined at build time, so every `--jz-*` value is the app's.
  Images and Archivo (OFL, `assets/OFL-Archivo.txt`) are copies from `public/` in `assets/`: emblems, avatars, card
  art, game tiles. Nothing loads from the network.
- **Pictures**: `screenshots/wave-2-galleries/`. Each phone page is drawn at 375×667 and 390×844 (the size is in the
  file name), once per state. Screens 2, 3 and 4 also have 1920×1080 TV pages (`-tv`), because the room TV shows the
  draft and the live game. The roster is a profile screen, so it has no TV page. Pictures show each page's final state,
  as reduced motion shows it.
- **Words and art**: tier words from `src/lib/words/tiers.ts`, with divisions from `TIER_DEFS` (Volt II from 1,250,
  Volt I from 1,400) and the `--jz-tier-*` colours. Player colours are `--jz-player-7` (NovaByte) and `--jz-player-4`
  (Kez), and group borders use the `--group-*` tokens. No text is cut with "…": names shrink to fit (never under
  10 px) or take two lines.
- **Rebuild**: `python3 _build/build.py` writes the pages and `index.html`. `node _build/shots.mjs [prefix]` draws the
  pictures in headless Chromium and fails if it finds a page or console error, text under 10 px, text cut sideways or
  off the bottom, a "…", or a network request. The last run was clean on all 21 round 1 pages and 78 pictures, and on the 5 round 2 pages and 19 pictures.

## Round 2, final: Joe's picks, with his changes (13 Dec 2026)

Joe's rule for this wave: it is an esports-style game. Build only what is necessary; every screen must be the best it
can be in look, use of space and what it shows; drop anything that isn't useful. The round 2 pages are `r2-*.html`,
first in `index.html`. Their pictures, and only the changed ones, are in `screenshots/wave-2-galleries/round-2/`.
Round 1's pages and pictures stay as they were. Joe's round 2 review made three more changes (below), and with them the picks are final. The build waits for its turn after Wave 1.

| Screen | Joe's pick | Cost (sessions) |
|---|---|---|
| 1 Roster | **A**, with a Puzzles \| Arcade switch at the top in place of the sort chips. Sorted by rating only; no Best score (that lives on the career page). | **4–5**: 1–2 for the screen, plus 3 for per-game ratings in the engine |
| 2 Draft | **B** on the phone, with Roster C's scouting line on top. **A** on the TV (round 1's `02-draft-a-tv`, unchanged). Ranked 1v1 only; rooms never draft. | **6**: 1 for the phone, 4 for the server's draft step (ranked 1v1 only), 1 TV |
| 3 Ghosts | **A**, ranked: the opponent's ghost only, no label, the hero's shape and size in the opponent's player colour. A season-best ghost is for practice and solo only. TV: the game at 60 % of the width, full height, with C's splits beside it as each player's gap to the leader over the last 5 stretches. | **5–7**: 1–2 for the phone, 1 TV, 2–3 for the live ghost on Wave 0's live server, 1 for the season-best ghost in practice and solo |
| 4 Tug-of-war | **The rope, TV only**: none on the phone. On the TV the game takes 60 % of the width at full height; one panel beside it holds the scores, the rope, the series and the lead changes. | **1**: the TV page alone |

**Total: about 16–19 sessions, final** (round 1's picks were 15–18). The live ghost needs Wave 0's live server first.

**Changes, screen by screen**

1. **Roster** (`r2-roster`, states arcade and puzzles). The switch picks the pool, and the server already keeps a
   Puzzles and an Arcade rating apart. The rating card shows that pool's rating, division and points to the next
   division. Every game below is sorted by its own rating, with tier word, wins–losses and division bar. There are no
   sort chips, no strongest or weakest tags and no Best score.
   *Not stored today*: per-game ratings in either pool (the engine keeps Puzzles, Arcade and 11 categories). The
   Puzzles pool's 1,296 and every game rating on both sides are illustrative.
2. **Draft** (`r2-draft`, states ban, pick and done). From the top: the two players, then the scouting line ("Your
   edge: Meteor +115, Blockzone +89. Theirs: Gemstone −196, Grappler −143."). Under it are B's five slots and one row
   a game: your rating, Kez's and the edge. A tag shows only once a game is taken. The action is at the foot. The TV
   is round 1's A, the board. The draft is ranked 1v1 only: rooms deal as today and never draft.
   *Not stored today*: the draft itself (bans, picks, turn clock) and per-game ratings for the edge.
3. **Ghosts** (`r2-ghost`, and `r2-ghost-tv`, states behind and ahead). In a ranked match the screen shows **only the
   opponent's ghost**: Kez's live run, the hero's own drawing at the hero's size, see-through, in Kez's player colour
   (`--jz-player-4`), with no label. The line under the score bar says how far ahead Kez is on the course
   ("Kez 2.1 s ahead"). There is no season-best ghost and no "Season best" line in ranked: **a season-best ghost
   (your own best run, in your player colour) is for practice and solo play only**. On the TV the game is the biggest
   thing on screen, full height and 1,152 of the 1,920 px. The panel beside it holds the clock, both players with
   score and series, and each player's gap to the leader over the **last 5 stretches**. The leader's cell reads
   "Leads" in gold, so a lead change shows as the gold moving across.
   **Ghosts move in near real time.** A live rival's ghost runs on the live server's 10-a-second inputs (Wave 0's
   joulz-live Durable Object). Between updates the phone runs the rival's game from their inputs, the same
   deterministic sim, so the ghost moves every frame. It never steps the way today's recorded ghost polls, every 2 s
   (`GHOST_TRACK_POLL_MS` in `src/lib/rated/recordedGhost.ts`). A recorded ghost (your own best, or a recorded
   opponent) has its whole input log before the round and plays it smoothly from the first frame. In a ranked match
   against a recorded opponent, the hidden final 20 % still applies: their ghost and score hide for that stretch.
   *Not stored today*: per-stretch split times. These are derived from the two input logs (a replay) and never stored.
4. **Tug-of-war** (`r2-tug-tv`, states early, swing and hidden). There is no rope on the phone: its score bug
   already shows both scores and the gap, and a rope would shrink the arena. On the TV the game is the biggest thing
   on screen, full height and 1,152 of the 1,920 px. One panel beside it, with no empty blocks, holds the clock, both
   scores, the rope, the series (each game's tile, score and result, with the live game ringed) and the last 5 lead
   changes with their clock times. In the final 20 % the rope and Kez's score hide (`HIDDEN_FINISH_SHARE`). The lead
   changes stop at the 20 % mark, ending on a "Hidden for the final 20 %" row. The series stays.
   *Not stored today*: lead changes. They are counted live from the published score, display only.

**Round 2 pictures** (19, in `screenshots/wave-2-galleries/round-2/`; the ghost and TV pictures were re-taken after Joe's review):

- `r2-roster-{375x667,390x844}-{arcade,puzzles}.png` (4)
- `r2-draft-{375x667,390x844}-{ban,pick,done}.png` (6)
- `r2-ghost-{375x667,390x844}-{behind,ahead}.png` (4)
- `r2-ghost-tv-{behind,ahead}.png` (2)
- `r2-tug-tv-{early,swing,hidden}.png` (3)

The checker ran clean on all five round 2 pages: no errors, no network, no text under 10 px, nothing cut.

## Round 1

## The one match

The same invented match runs through all four screens. **NovaByte** (Volt II, 1,358 Arcade) plays **Kez** (Volt I,
1,412) in a ranked best of 3, All arcade.

- **The draft** (screen 2). NovaByte is lower rated, so they ban first. They ban Gemstone, Kez's strongest game.
  Kez bans Blockzone, Kez's own weakest. NovaByte picks Meteor and Kez picks Grappler. The decider is drawn from
  the three games left (Orbit, Roofbound, Hover), and Orbit comes up.
- **Game 1, Meteor**: 176–158 to NovaByte.
- **Game 2, Grappler** (screen 3): 142–171 to Kez. NovaByte races their own season-best Grappler run, 176, as a ghost.
- **Game 3, Orbit** (screen 4, the tug-of-war): 164–151 to NovaByte. Kez leads early, NovaByte takes the lead at 0:41,
  and the final 20 % is hidden.
- **Result**: NovaByte wins 2–1. Their rating goes up 19 to 1,377 and Kez's goes down 14.

The roster (screen 1) is NovaByte's own: seven ranked arcade games, with Meteor strongest and Hover weakest.

## Picks, costs and figures the app doesn't store

Costs are build sessions, rough. Each includes the phone screen with its checks (theme-check and no-wrap-check at
every size, reduced motion). "TV" is the extra for the room TV page.

| Screen | My pick | Cost (sessions) |
|---|---|---|
| 1 Roster and per-game ratings | **A, the ladder list** | **4–5**: 1–2 for the screen, plus 3 for per-game ratings in the engine |
| 2 Draft | **A, the board**, with B's sequence strip as the TV page | **6–7**: 1–2 for the screen, 4 for the server's draft step, 1 TV |
| 3 Ghosts | **A, the shadow**, with C's splits in the TV's right wing | **3–4**: 1 for the season-best lookup, 1–2 for the shadow and the gap line, 1 TV |
| 4 Tug-of-war | **A, the rope** | **1.5–2**: 1 on Wave 1's bar, 0.5–1 TV |

**Total: about 15–18 sessions.**

### 1. The ranked roster and per-game ratings: pick **A, the ladder list**

| | Idea | Cost |
|---|---|---|
| **A** | Your Arcade rating on top, then each ranked game as a row: its own rating, tier word, division bar and win–loss, strongest first, with sort chips | **4–5** |
| B | The roster wall: each game a card on its tile art, with its rating, emblem and best score, filtered by group | 4–5 (the same reads; the cards are a little more layout) |
| C | The scouting report: your rating and the opponent's for every game, as a butterfly chart with the edge in points | 5–6 (the opponent's per-game ratings are one more read, and showing them is a privacy call for Joe) |

Why A: it is the quickest to read and the cheapest. C is the best idea for the draft, so the draft's board (2 A)
already shows both ratings under each tile. The scouting report then needs no screen of its own.

**Not stored today:**

- **Per-game ratings and their tiers are the big one.** The engine keeps Puzzles, Arcade and the 11 categories (the
  six puzzle categories and five arcade groups) and the Joulz Rating, not one per game (`docs/rated/README.md`,
  "Pools"). Per-game ratings mean more Glicko-2 rows per player, a migration, the engine writing them after each
  match, and ratings-check targets for them. That is the 3 sessions above.
- **The cheaper alternative is to show the group rating on each row.** Meteor would show Retro's rating, for example.
  That costs about 1 session, but a group's games would share a number.
- **Win–loss and games played per game are not stored as figures.** They can be counted from stored rated matches
  with one read.
- **Best score per game exists**: the career's best scores.
- **All of Kez's per-game ratings are illustrative.**

### 2. The draft: pick **A, the board**

| | Idea | Cost |
|---|---|---|
| **A** | All seven games on one board with both ratings under each, a big turn banner with a 15 s ring, a red slash for a ban, a ring in the picker's colour for a pick | **6–7** (1–2 for the screen, 4 for the server, 1 for the TV) |
| B | The sequence strip: five slots (your ban, Kez's ban, your pick, Kez's pick, the decider) fill across the top, over a list of the games with both ratings and the edge | 6–7 |
| C | Split sides: your lane and Kez's lane in your colours, with bans and picks moving out of the pool in the middle to the side of whoever took them | 7 (more motion to build and check) |

Why A: every choice is visible in one glance and the turn is unmissable. B's strip is the best TV page, because five
big slots read from the sofa, so the pick takes A on the phone and B on the TV.

**Not stored today**: the draft doesn't exist at all.

- **Rated matches deal now.** The games come from the room seed through the room settings (`choicePicks`,
  `dealRoomRounds`), straight from the queue.
- **The draft needs a server step.** Its order would be lower rating first: ban, ban, pick, pick, then a seeded
  decider. Each turn is 15 s, and a timed-out turn bans or picks at random. Both phones and the TV stay in sync, and
  the deal must take the picks in order. Bans, picks and the decider would be stored on the match.
- **Joe's calls**: whether a timed-out turn counts as a departure, and the pool size per format (7 here). A best of 5
  needs more steps.
- **The 15 s turn and the ban order are proposals.**

### 3. Ghosts, racing a recorded run: pick **A, the shadow**

| | Idea | Cost |
|---|---|---|
| **A** | Your season-best run plays in the world as a pale, see-through hero tagged "Your best · 176". It is never solid and never hides a hook. The 30 px line under the bar gives the gap in seconds and metres | **3–4** |
| B | Nothing in the world: three course lanes in the slot (You, Best, Kez) with the gap to your best beside them | 3 |
| C | Your best run's line drawn as a dotted path through the hooks, with a split against it after every stretch, speedrun style | 4–5 (splits per stretch are a new figure from the replay) |

Why A: racing is what makes a ghost fun, so you need to see it. Stage 3's course ghosts already draw a ghost in
Grappler's world (`courseGhosts.ts` and its renderer), and the server already makes a position track from a stored run
(`ghostTrack.server.ts`). C's splits suit the TV's wing, where nobody is playing.

**Not stored today:**

- **Recorded runs.** Today a recorded run's ghost is only the opponent's, in a match against a recorded run. Racing
  your own season best needs a lookup of your best stored rated run of that game this season (one read). The run is
  stored; the lookup is new.
- **The gap.** The gap in seconds and metres is worked out during play from the two tracks and is never stored.
  Splits per stretch (C) come from the replay stepper and are not stored either.
- **Kez's live position.** Kez on B's rail is stage 3's live course ghost, which exists.
- **The hidden final 20 %.** It hides the opponent, not your own best, so the shadow runs to the end.

### 4. The tug-of-war bar: pick **A, the rope**

| | Idea | Cost |
|---|---|---|
| **A** | One bar under the scores, each end tinted in its player's colour, a centre mark, and a knot that slides toward the leader with the gap inside it. A 50-point lead pulls it to the end | **1.5–2** |
| B | The edge tug: a thin vertical bar beside the world, leaning toward the leader | 3 (the world gives up 22 px, so the arena layout and its checks change for every arcade game) |
| C | Charge cells: five cells each side of a gold bolt light by the lead, with games won at the ends | 2–2.5 |

Why A: it is Wave 1's gap bar given a knot. It sits in the same place, so the arena never moves. It is display only,
on the live score that arcade stages already publish once a second for the rated header (`liveScore.ts`). In the final
20 % it greys out with Kez's score (`HIDDEN_FINISH_SHARE`), the same rule in every direction.

**Not stored today**: the TV wing's lead changes, biggest lead and "took the lead at 0:41". These can be counted live
from the published score (display only) but are never stored. The 50-point span is a proposal. "CATCHES 14" in the
Orbit HUD is placeholder text.

## Picks in one line each

Round 1 (my picks, superseded by Joe's in round 2 above):

1. Roster: **A**, the ladder list (per-game ratings are new in the engine).
2. Draft: **A**, the board, with **B**'s strip on the TV.
3. Ghosts: **A**, the shadow, with **C**'s splits on the TV.
4. Tug-of-war: **A**, the rope.

Round 2 (Joe's final): 1 **A** with the Puzzles | Arcade switch · 2 **B** on the phone, **A** on the TV · 3 **A**, the
opponent's ghost only in ranked (season best for practice and solo), last 5 splits to the leader on the TV · 4 the rope,
**TV only**. Both TV pages: the game full height at 60 % of the width.
