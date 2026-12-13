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
  off the bottom, a "…", or a network request. The last run was clean on all 21 pages and 78 pictures.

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

1. Roster: **A**, the ladder list (per-game ratings are new in the engine).
2. Draft: **A**, the board, with **B**'s strip on the TV.
3. Ghosts: **A**, the shadow, with **C**'s splits on the TV.
4. Tug-of-war: **A**, the rope.
