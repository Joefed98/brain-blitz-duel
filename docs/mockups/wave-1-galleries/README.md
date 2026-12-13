# Wave 1 galleries: the competitive look of Joulz

Mockups only, for Joe to pick Wave 1 screen by screen. Nothing here is app code; nothing under `src/` or `supabase/`
changed.

- **Open `index.html`**: every screen and direction with its pictures. Each page is one HTML file with its CSS and JS
  inline; images and Archivo (OFL, `assets/OFL-Archivo.txt`) are copies from `public/` in `assets/`; no network.
- **Pictures**: `screenshots/wave-1-galleries/`, 390×844 for phones and 1920×1080 for the TV pages, drawn in each
  page's final state (as reduced motion shows it). Screen 6 has a picture per moment (`-tier`, `-division`, `-drop`).
- **Motion**: open a page to see it move (Replay in its label). Everything is transforms and opacity, light, and every
  animation runs only *from* its start, so under reduced motion every element simply stands in its final place.
- **Rebuild**: `python3 _build/build.py` writes the pages and `index.html`; `node _build/shots.mjs [prefix]` draws the
  pictures (headless Chromium) and reports any text cut sideways (none) and page errors (none).

Built on what exists: the `--jz-*` tokens, Archivo's width axis for scores, one gold action per screen, cyan for live,
green tick and red cross for wins and losses, Joules in lime with the bolt, the tier words from
`src/lib/words/tiers.ts` and their `--jz-tier-*` colours, the approved emblems, stage 6's full and mini cards (card
art, frame metal, avatar ringed in the metal), stage 8's versus backdrop and Arc, today's rated flow (best of 3,
Mixed, the 20 s grace, the hidden finish). No name is cut with "…": names fit (down to 10 px) or take two lines.

The data is one consistent story: NovaByte (Volt II, 1,342) beats Marlowe (Volt II, 1,377) 2–1 in ranked best of 3,
Mixed: Strikeout 168–142, Apex 131–177, Meteor 189–160, rating +16 to 1,358. Figures marked *illustrative* below are
not read by the app today.

## Final picks (Joe, 13 Dec 2026): these are what Wave 1 builds

Round 3's pages are at the top of `index.html` (`r3-*.html`); their pictures are in
`screenshots/wave-1-galleries/round-3/`, each phone screen at 375×667 and 390×844 (sizes in the file names). Earlier
rounds stay as they were. Build starts after the fix batch merges.

| Screen | Final | Page | Cost (sessions, rough) |
|---|---|---|---|
| 1 Home | **1 A**, the rank card with one big PLAY | `01-home-a` | 2 |
| 2 Match found | **A, the cut**, with Joe's change: both cards the same size, the opponent's card moved down so no part of either card comes within 24 px of the gold line. The layout is worked out for the screen: the line runs through the gap between the cards, and both cards shrink together when the screen is short (measured clearance: 33.6 px at 375×667 with 133×199 cards, 32.5 px at 390×844 with 156×234 cards). The ring shrinks to stay clear of the line, and “VS” keeps at least 8 px from both cards, its type shrinking first (measured: 14.9 px clear at 27 px type on 375×667, 25.5 px at 32 px on 390×844) | `r3-found` (states found, accepted) | 2 + 2 for the server's accept step |
| 3 Tale of the tape | **A's layout on B's background** (the versus backdrop with each player's colour from their side), 4 s, counting into game 1; the TV tape on the same background | `r3-found` (state tape), `r3-tape-tv` | 1 for the stats read (season record, form, best game) + 1 TV |
| 4 Score bug | **B's bar with the sided line** over round 2's **30 px slot**, always reserved, so the arena never moves and is never shorter than round 2's. Overcharge is the one event that fills the slot: OVERCHARGE in big gold capitals (Archivo 800, 28 px on a 30 px line) with “Double points · 8s” beside it on one line, held for the 8 s window. Every other event is round 2's sided line, fading after 2 s. TV: the bar and the full feed beside the game (`r2-bug-tv`) | `r3-bug` | 2 + 1 TV |
| 5 Match report | **5 A**, the scoreline | `05-report-a` | 2 |
| 6 Rank moments | **6 A**, the forge | `06-rank-a` | 1–2 |
| 7 Career | **As drawn in round 2**, with a slight gradient behind each tab, from tokens only: Overview `--jz-tier-volt`, Games `--jz-cyan`, Rivals `--jz-tier-storm`, at most 12 % over `--jz-bg` at the top, fading out by three quarters down. The lowest text contrast on the lightest point is 6.1:1 (`--jz-text-3`); red is used only in bars and crosses | `r3-career` | 3 |

**Total: about 19–20 sessions** (2 + 4 + 2 + 3 + 2 + 1–2 + 3), the accept step and the two TV pages included.

The gradients behind the career tabs and Overcharge's gold capitals in the event slot are new named exceptions for DESIGN.md (section 2's
list and section 9) when they are built.

## Round 2: picks before Joe's final changes (Joe, 13 Dec 2026)

Round 2's pages are at the top of `index.html` (`r2-*.html`); their pictures are in
`screenshots/wave-1-galleries/round-2/`, one per state. Round 1's pages and pictures are unchanged below.

| Screen | Final | Build cost (sessions, rough) |
|---|---|---|
| 1 Home | **1 A**, the rank card with one big PLAY (round 1, unchanged) | 2 |
| 2+3 Match found | **One screen, two directions to choose from** (`r2-found-a`, `r2-found-b`): 03 A's split with 02 B's cards, 02 A's ring and tick, Accept / Decline, then 03 B's tale of the tape for about 4 s, counting into game 1. **A, the cut**: four frames joined by a soft gold flash. **B, the cards travel**: the cards slide and shrink into the tape's header and the gold diagonal swings upright into its centre line. TV: the tale of the tape (`r2-tape-tv`). My pick: **A** | A: 2 for the screens + 2 for the server's accept step + 1 for the tape's stats read (season record, form, best game) + 1 TV = **6**. B: +1–2 for the shared-element motion = **7–8** |
| 4 Score bug | **B's top bar** (names, scores, the gap bar, game n of 3), nothing ever over the arena, one event at a time in a 30 px slot under the bar that is always reserved, so the arena never moves; it fades after 2 s. Two directions for the line: **A, the caption strip** (full width, the player's colour on its edge) and **B, the sided line** (on the side of the player it belongs to, with an icon). TV: B's bar over the game, A's full feed in the left wing, the series in the right (`r2-bug-tv`). My pick: **B** | 2 for the bar and the line (either direction) + 1 TV = **3** |
| 5 Match report | **5 A**, the scoreline (round 1, unchanged) | 2 |
| 6 Rank moments | **6 A**, the forge (round 1, unchanged) | 1–2 |
| 7 Career | **One direction** (`r2-career`): C's top (four stats, Overview / Games / Rivals) over A's rating chart, best-score tiles and Against friends. Overview: the chart, the top four bests, the friends' bars. Games: every best with its star. Rivals: each friend's record, tier, last meeting and result | 3 (rating history and friend records are two new reads; bests exist) |

**Total: about 17–19 sessions** (2 + 6 + 3 + 2 + 1–2 + 3), plus 1–2 if 2+3 goes with B.

Notes on round 2:
- **2+3**: the accept step is still the server's biggest piece (today the queue goes straight into the match); a decline
  counting towards `RATED_ABORT_COOLDOWN` is Joe's call. The tape's 4 s fits inside today's Prepare to Duel time if the
  round intro starts at "Game 1 of 3".
- **4**: the slot is part of the header, so the arena is laid out once below it and an event only fills or empties
  the slot. A combo, a lead change or Overcharge replaces the line before it (one at a time; the newest wins). The
  hidden finish still blanks Marlowe's score, the gap bar and Marlowe's events for the last 20 %.
- **7**: "See all" on Overview opens the Games or Rivals tab. Games' Puzzles and Arcade chips filter in place.

## Round 1: recommendation per screen, and what each direction costs

Costs are build sessions, rough, for the phone screen with its checks (theme-check and no-wrap-check at every size,
reduced motion). "TV" is extra and assumes the room TV (stage 3) carries rated matches.

### 1. Home as a game client — pick **A, the rank card**

| | Idea | Cost |
|---|---|---|
| **A** | The hero becomes the rank card (emblem, rating, bar to the next division), one big PLAY with the mode as chips, today's three, the rival line | **2 sessions.** Every read exists (W3a's tier view, stage 10's today's three and rival line); it replaces 10.2's adaptive hero for players with rated play on. |
| B | A client lobby: your full card centre stage on its own art, a mode switch, PLAY docked above the tab bar | 3–4. A new page layout; "playing now" needs a live count read (*illustrative*). |
| C | A broadcast: a LIVE ticker, the rank in a charge ring, the rival as a lower third, today's three as a schedule | 3. The ticker needs a feed of moments to read from (*illustrative*). |

Why A: it is the most "competitive client" for the least change; your rank is the first thing you see and PLAY is
the one gold thing. Worth taking B's docked PLAY later if PLAY scrolls away on small phones.

### 2. Match found and accept — pick **A, the face-off ring**

| | Idea | Cost |
|---|---|---|
| **A** | Your mini card above, theirs below, the 10 s as a cyan ring, the opponent's accept as a tick | **1 session for the screen + 2 for the server's accept step.** |
| B | A broadcast banner with a draining bar, both full cards with VS, the seconds inside Accept | 1 + 2 (same server work). |
| C | Avatars joined by stage 1's Arc, a huge countdown over ten pips | 1 + 2 (same server work). |

The real cost is the same for all three: today's queue goes straight into the match, so an accept step needs W3b's
queue to hold both players for 10 s, re-queue the one who accepted when the other declines or times out, and decide
whether a decline counts towards `RATED_ABORT_COOLDOWN` (Joe's call).

### 3. VS screen — pick **A, the split**

| | Idea | Cost |
|---|---|---|
| **A** | A gold diagonal, each side in its player's colour, full cards, the head-to-head in the gap, game 1 under a gold rule | **1–2 sessions** (StageBackdrop's versus mode and W3b's head-to-head exist) **+ 1 for TV.** |
| B | Tale of the tape: a stat table read across (rating, tier, season record, win rate, best game, form) | 2–3 + 1 TV. Season record, form and "best game" need a stats read over rated match history. |
| C | The two full cards fly in and fan, a VS seal, the last seven meetings | 1–2 + 1 TV. The last seven meetings are one read over stored matches. |

### 4. Score bug and event feed — pick **C on the phone, A on the TV**

| | Idea | Cost |
|---|---|---|
| A | A TV sports bug (avatar, tag, score each side, series dots, cyan edge on the leader) with toasts under it | 2 sessions + 1 TV. |
| B | A tug-of-war bar between the scores, combo words over the arena, a quiet pill feed | 2–3 + 1 TV. Words over the arena break the "nothing over the play area" rule for some games; it needs a per-game safe strip. |
| **C** | Today's header made for a duel: your score big, theirs small, the gap as a chip (cyan up, red down), one event line | **1–2 sessions.** The smallest change to the 60 px header and the safest while you play. |

Why the mix: on the phone, the player is playing; C shows the gap and one line and keeps the arena clear. On the TV,
nobody is playing, so A's bug, toast feed and series wings make it feel like a broadcast. Every event shown is one the
app already knows (lead changes from the live scores, combo callouts from lane C, Overcharge's window); the hidden
finish still blanks the opponent's score and the gap for the last 20 %.

### 5. Match report — pick **A, the scoreline**

| | Idea | Cost |
|---|---|---|
| **A** | 2–1 big between the avatars, the games as rows, the best moment, the rating counting up with its bar | **2 sessions.** The best moment needs one rule to choose it (biggest swing, a 200, a perfect run) from stored results. |
| B | A timeline: each game a node with a lead line, the best moment pinned where it happened | 3–4. Lead lines need score samples over time: arcade runs can be replayed for them; puzzles have only drafts. |
| C | A stat sheet: totals, best game, longest combo, time in the lead | 3–4. Combo and time in the lead are new stored figures (*illustrative*). |

### 6. Rank-up and rank-down — pick **A, the forge**

| | Idea | Cost |
|---|---|---|
| **A** | Today's three moments made bigger: the old emblem breaks and the new one strikes in under the tier's rays; a division lights one pip; the drop is calm, with the way back and the season peak | **1–2 sessions**, on stage 7's `TierMoment` and its sound slots. |
| B | Every move on the whole ladder: the avatar climbs, a new tier's rung lights, a Peak tag stays on a drop | 2. Reuses `/tiers`' ladder. |
| C | It happens on your card: a new tier flips the card to its tier art; a division pulses the card's tier line; a drop is a note under the card | 2–3. Needs the seven tier arts (stage 6 PR 3b). Its "art kept for 2 more matches" follows the floor grace: a proposal, not a rule today. |

Kept from stage 7: no red and never "demoted" on a drop; the full screen only for a new tier. "Top 24 % of rated
players" is *illustrative* (W3a keeps a share for Storm's cap only).

### 7. Career profile — pick **A, the rating chart first**

| | Idea | Cost |
|---|---|---|
| **A** | The rating over the season with the tier lines and the peak, best scores as tiles with stars, a win–loss bar per friend | **2–3 sessions.** History and peak from stored rated matches, bests from `practice_progress`, friend records from rated matches between friends (one new read). |
| B | The season as a story: three numbers, milestones on a timeline, the top five games as bars | 3. Milestones need a rule per kind (placed, new tier, a 200, the peak). |
| C | A stats dashboard: Overview, Games, Rivals tabs, a table of every game with a ranked W–L | 4. Per-game ranked records are a new stored figure. |

## Round 1 picks in one line each

1. Home: **A**, the rank card with one big PLAY.
2. Match found: **A**, the face-off ring (the server's accept step is most of the cost).
3. VS: **A**, the split, with its TV page.
4. Score bug: **C** on the phone, **A** on the TV.
5. Match report: **A**, the scoreline.
6. Rank moments: **A**, the forge.
7. Career: **A**, the rating chart first.

Together: about 10–13 sessions for the phone screens, plus 2 for the accept step and 2–3 for the TV pages (VS, score bug, and the report if wanted).
