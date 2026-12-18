# Gemstone (`matchup`): visible refill queue

**Signature:** a chute above the board shows the next gems that will fall into each column, so you choose a swap for what it will drop in and build the second line on purpose.

Mockup only: nothing under `src/` changes. Frames in `frames/`, the 8 s clip in `clip.mp4`, the 390×844 sheet in `sheet-390x844.png`, picture checks in `checks.json`. Every board is a real `matchupRev 15` state from a bot run (deal seed pinned to 4103; the win on 4106), drawn by main's own renderer (`src/lib/arcade/matchup.renderer.ts`) at live geometry. The new frames draw that world 78 css px shorter. The mockup draws the chute, stones, arrows, call and rival row on top, and takes specials off the board (they turn into plain gems of their colour). The bots play today's rules, so the new frames' counts are what today's play would score on the new split. `frames/gravity-try.webp` is the directional gravity gem I tried and dropped (see Decisions).

## Today's problem

Main deals `matchupRev 15` (rev 14's levels plus the 8 s Overcharge window). The board refills from fixed per-column queues the player never sees, so every cascade after the first line is luck. Bombs, crosses, stars and jackpot gems add more luck. A 4- or 5-line makes a special, the special goes off a few steps later, and the score jumps for reasons nobody could see coming (`today-moment`). The score also pays several times for clearing: Gems, Big lines and Ice all count it, beside the goals and chests. Two players on the same deal finish far apart for reasons neither can name.

## The exact rule (proposed `matchupRev 16`)

1. **The queue is shown.** Each column's next gems sit in a chute above the board: 3 per column on Easy and Normal, 2 on Hard and Expert. These are today's `queues[col]` from `heads[col]` on, unchanged, already seeded and stored. The nearest is at the bottom at full strength, the next at 74 %, the third at 42 %. The refill order is today's: the deepest empty cell takes the next gem.
2. **No specials.** A line of 4 or 5 clears like a line of 3. No bombs, crosses, stars or jackpot gems are made or dealt, and there is no cascade multiplier. Older stamps keep their specials.
3. **Kept as today:** colour goals, the treasure chests (bring them out of the bottom row), ice on the board (clear a line through it to break it), the 90 s round, the hint on Easy and Normal, and Overcharge (untouched; Joe decides later).
4. **Stones (Hard and Expert).** A grey stone never matches and blocks its cell. A line cleared next to it (orthogonally) breaks it. Stones are dealt from the seed: some on the board at the start, and a seeded share of the queue (more on Expert). You see a stone coming in the chute and can plan where it lands.
5. **Input** stays one swap of two adjacent cells, applied on the sim tick and replayed by the server as today.

## What's shown

- **The chute:** a velvet tray between the HUD pills and the board, 78 css px, one stack of slots over each column, with a chevron into it. Queued stones show as grey boulders.
- **Pills:** Score, Ice, Treasure n/6, **Chute n** (replaces Big lines).
- **The call:** when refill gems from the chute make a line in the same swap, the call counts them: `CHUTE +n`, "n queued gems made the line".
- The goals panel, ice, chests and finish plaque are today's.

## Controls

One thumb. Swap by drag or tap-tap, as today. Cells are 52 css px (over 44). The chute is read-only: there is nothing to tap in it. No tilt.

## Joe's standard

- **Easy to learn, hard to master.** The rule is still "swap two gems to make a line of three". The chute only adds something to look at; mastery is reading it two or three steps into a cascade.
- **One defining mechanic.** The cascade you build from the queue. Every special and bonus that competed with it is gone.
- **Skill not luck.** The queue already exists and is fixed per seed. Showing it turns the lucky second line into a chosen one, and with no specials nothing goes off unseen. Measured over 16 deals, the perfect bot gets 37–91 chute gems per run, and it does not read the chute. A reading player should beat it.
- **Harder levels add things.** Easy: 5 colours, 3 ahead, hint. Normal: 6 colours, the hint later. Hard: a 7th colour, only 2 ahead, and stones to break. Expert: an 8th colour and more stones. Each step adds something to read, not less time.
- **Satisfying to improve.** The Chute pill climbs as you learn to read deeper, and the call names it every time.
- **Replayable.** Today's deals and queues are kept, and each deal has many lines.
- **Visually distinctive yet Joulz.** Same board, gems, pills, goals panel and plaque. The chute is the one new piece, in the board's own velvet and gold.
- **Tense and competitive.** Same 90 s and the same deal for everyone in a room; chute counts compare directly.
- **A loser can name their mistake.** `new-loss` shows 1 of 6 goals and 21 chute gems: "I never read the queue". Today's loss can only say "time up".

## Levels

| Level | Time | Colours | Chute | Ice | Hint | Adds |
|---|---|---|---|---|---|---|
| Easy | 90 s | 5 | 3 ahead | 5 | 3 s | the read |
| Normal | 90 s | 6 | 3 ahead | 10 | 5 s | a 6th colour |
| Hard | 90 s | 7 (cyan heart) | 2 ahead | 18 | none | stones in the queue and on the board |
| Expert | 90 s | 8 (+ white pearl) | 2 ahead | 18 | none | more stones |

Colours, ice, goal ladders and hints are rev 14's live table (`MATCHUP_V14_LEVELS`). Chute depth and stones are new.

## Score: 200 (`matchupRev 16`)

| Part | Max | Count the server makes from the sim | Full at (Normal) |
|---|---|---|---|
| Colour goals | 65 | `floor(65 × met ÷ 5)`, met = colour goals whose count reached 0 | 5 of 6 |
| Chests home | 65 | `floor(65 × home ÷ 2)`, home = treasure chests brought out of the bottom row | 2 of 6 (live Normal's own full) |
| Gems cleared | 40 | `floor(40 × gems ÷ 320)`, gems = cells cleared (Overcharge window gems count twice, as today), capped | 320 gems |
| Chute gems | 30 | `floor(30 × chute ÷ 60)`, chute = gems that fell in from the queue during a swap and were cleared by a later step of that same swap | 60 chute gems |
| **Total** | **200** | | |

The remaining 70 is gems 40 + chute 30. Chute gems is a pure count: the sim knows which cells it filled from `queues[col]` in this swap, and which of them a later step of the same swap cleared. Nothing is "planned". On the mockup's runs: the win (deal 4106, perfect bot) is 6 goals, 2 chests, 472 gems and 62 chute gems = **200**; the near bot at 45 s is 44; the weak bot ends at 48. Hard and Expert fulls are provisional, to be set from a queue-reading bot: goals 2, chests 1, gems 220, chute 40. Ice and stones stay on the board but score nothing. Ice guards goal gems and chests; breaking a stone opens its column.

## Stamp and proof

- New stamp `matchupRev 16`, listed in `docs/history/` and `docs/arcade-standard/matchup.md`. Revs 1–15 replay and score exactly as today: legacy replay fixtures are appended once to `scripts/fixtures/replay-runs.json`, never rebuilt.
- The bank deals only seeds that a flawless bot held to human limits takes to 200 through the server replay, at every level. **Not yet shown:** today's bots don't read the queue. Over 16 deals the blind perfect bot met the new split's fulls (5 goals, 2 chests, 320 gems, 60 chute gems) on 3 of them. A queue-reading bot is needed before the bank can be proved.
- `arcade-standard-check`, `arcade-self-replay-check` (new entries appended at the end), `reveal-score-check`, `arcade-play-check`, `arcade-fx-check`.

## Multiplayer (race, ghost, live, Versus)

1. **Seed and inputs only.** The chute is today's seeded per-column queue, already in the state. Stones come from the same seed. Nothing in the new rules reads the clock or the device, so a ghost replay of another player's input log is exact, swap for swap.
2. **The rival at a glance** (`new-rival`): the header's race strip (main's RaceStrip: your dot larger and ringed in gold, theirs in their colour, a chequered flag), and one row under the board. That row shows their score, their chute count, their six goal gems (lit and ringed when met) and their chests home. Every number in it comes from the ghost's replay.
3. **Every part ticks up during play.** A goal is met, a chest comes home, gems clear and the chute count rises at the moment they happen, so the race strip and the opponent's score move live. Nothing waits for the end.
4. **Versus hook (named only, not built):** "Spike": push a stone into the top of the rival's chute, where they see it coming.
5. **Pays off early.** Chute gems count from the first swap: any swap whose refill makes a line scores. In the mockup's runs the near bot had 24 chute gems by 45 s.

## Risks

- **Board height.** The chute takes 78 css px, and the board here is squeezed to fit. On 375×667 the cells get smaller (about 44 px, the floor). Needs a phone look.
- **Read load.** 7 × 3 queued gems is a lot to read at speed. It may suit Normal and overwhelm Easy, which may want 2 ahead plus the hint.
- **Flatter feel.** No bombs or jackpot bursts means fewer big moments. The CHUTE call replaces them and may feel smaller.
- **Bank.** Every deal must be re-proved to 200 without specials, and some deals may leave the bank.

## Decisions taken

1. Chute 3 ahead on Easy and Normal, 2 on Hard and Expert: the depth is a level lever, beside the colours.
2. Directional gravity gems **dropped**. I drew one (`frames/gravity-try.webp`): a gem whose row falls sideways when it clears. It needs a second queue at the board's side, and there is no room for one (the board is full width). The band and arrow over the row clutter the gems. Sideways falls also make cascades harder to read, which works against the signature. It does not read clearly.
3. 4- and 5-lines make nothing. No cascade multiplier. The Big lines and Ice parts are gone.
4. Ice is kept as an obstacle that scores nothing: it gives you something to do (free the gems under it).
5. Stones are kept on Hard and Expert: they give you something to do (break them, and plan where a queued one lands).
6. Chute gems is the layer's count. Gems cleared keeps 40, so steady play still scores.
7. Overcharge is left as it is (it still doubles gems in its window).
8. Normal fulls: goals at 5 and chests at 2 (live Normal's own); chute at 60, about the blind perfect bot's median over 16 deals. Hard and Expert fulls are provisional.
9. The mockup pins the deal's seed itself (see "Kit issues" in the report): the kit's `dealSeed` did not give the same board twice.

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- **Easy: 3 gems ahead plus the hint.** Normal 3 ahead; Hard and Expert 2 ahead.
- **Stones on Hard and Expert.**
- **No 4-line reward**: 4- and 5-lines just clear, as drawn. Gravity gems stay dropped.
- Chute gems full at 60 on Normal, as drawn, to be revisited once a bot that reads the chute exists.
- Versus hook names are placeholders. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## today-play vs the real capture

- The board, pills and goals panel come from main's renderer at main's geometry. Positions match the live capture to about 5 px.
- The state is a bot run at 45 s, not the live screen's intro example, so the gems, scores and goals differ.
- The header is the real crop. The mockup draws the time bar in today's 5 timer steps. Gemstone has no score bug, so it is hidden.
- The stills have no particles, sound, hint glow or swap animation. The clip uses main's swap animation.

## Kept / cut / changed

| Extra in today's game | Verdict | Why |
|---|---|---|
| Refill queue (hidden today) | **Changed: shown** | the signature |
| Colour goals | Kept (65) | something to do: aim for a colour |
| Treasure chests | Kept (65) | something to do: bring them down |
| Ice | Kept, scores nothing | something to do: break it to free gems. Its 10-point part is cut: a second way to score clears |
| Hint (Easy, Normal) | Kept | helps learning |
| Overcharge window | Kept as is | Joe decides later |
| Stones (new, Hard/Expert) | Added | something to do: break them, place them |
| Bombs | Cut | unseen bursts; luck |
| Crosses (line clears) | Cut | same |
| Stars (colour clears) | Cut | same |
| Jackpot gems | Cut | pure collectable |
| Cascade multiplier | Cut | a second way to score; luck |
| Big lines part (10) | Cut | a second way to score clears |
| Ice part (10) | Cut | a second way to score clears |
| Gems part | Changed: 108 → 40 | still the base count |
| Treasure part | Changed: 36 → 65 | Joe's split |
| Goals part | Changed: 36 → 65 | Joe's split |
| Big lines pill | Changed → Chute pill | shows the layer |
| Directional gravity gems | Tried, not added | doesn't read clearly (see Decisions) |
