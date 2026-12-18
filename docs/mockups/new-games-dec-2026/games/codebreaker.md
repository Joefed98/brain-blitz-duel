# Codebreaker (Logic, `codebreaker`)

**Goal:** crack the hidden colour code in as few tries as you can.

## Round 2: what changed

- **Gold dot and ring told apart by shape, not colour.** Every mark is now drawn in the one gold colour, so shape is the only difference: a **solid dot** is the right colour in the right place, a **hollow ring** (thick outline, empty middle) is the right colour in the wrong place, and a **short dash** is nothing. The marks are bigger (about 11 to 15 px across instead of 8), and a key with the same three shapes sits at the foot of the ledger.
- **Readable at Expert.** The ledger now fills the stage edge to edge, the colour tray is one row at every level (it was two at Expert), and pegs fill their row height. At 375 × 667 Expert pegs are about 29 px across (round 1: about 22 px); at 390 × 844 they are about 39 px.
- **In-world finishes.** Win: the brass lid's padlock springs open, the code is shown, the winning row is outlined in gold and the board's rim lights. Loss: the padlock stays shut in red, the code is shown, the ledger dims under a red rim. Both carry the small finish plaque; the dock keeps its size and offers "See the answer".
- **New shared header and reveal.** Header #739 (Hybrid A) with the game's motif in the ring and the red countdown (Play 2 at 9 s, Loss at 4 s). The reveal (#745 option B, score at the top) shows the answer on the one big ledger: the code under the open lid, and every peg of every row marked in place (solid dot: right place; ring: right colour, wrong place; faded peg: not in the code).
- **Clip:** [codebreaker.gif](../../../../screenshots/new-games-dec-2026/clips/codebreaker.gif) ([mp4](../../../../screenshots/new-games-dec-2026/clips/codebreaker.mp4)). Normal, about 8 s: try 4 is placed peg by peg and checked (the marks pop in one at a time), then try 5 cracks it and the lid opens.
- **Name clash, a later change (not done now; nothing under `src/` was touched).** `docs/challenges/catalogue.md` and `src/lib/duel/practiceChallenges.data.ts` already call a Cryptogrid (`codeword`, `codeword.speed`) practice challenge "Codebreaker". Cryptogrid is retired, so that challenge should be renamed in a later change to free the name; suggested title **"Cipher Breaker"** (or "Letter Breaker"). Only its display title changes, never its id.

**How it's played.** A lidded row hides the code. You fill a row from the colour tray and press Check. Each try comes back with a solid dot for every peg that is the right colour in the right place and a hollow ring for every peg that is the right colour in the wrong place, both in the same gold so the shape alone tells them apart. It never says which pegs. Old rows stay on the board as the evidence. Crack it before the tries run out.

**Why it's skilful.** Every try is a question. A good guess (section 8: position and membership clues, reward efficiency and speed) splits the remaining codes as evenly as it can; a lazy one wastes a row. The skill is picking the guess that tells you most, then reading two kinds of mark together.

**How it reaches 200** (puzzle standard, `codebreakerRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Cracked | 150 | the code is solved inside the tries |
| Tries | 25 | full at par, shrinking to 0 at the try limit (par is what the oracle needs from the standard opening) |
| Speed | 25 | full by 40 s, shrinking to 0 at the buzzer |

Not cracked: up to 120 for the best row's marks (solid dot 1, ring 0.5, over the pegs), plus up to 10 for how early. Capped at 130.

**Fairness.** The code is dealt once from the room seed on the server, the same for every player. The phone never holds the code; the server scores every try and sends back only the dots. Every deal is proved crackable within par by the oracle, so 200 is always reachable.

**Levels** (the pictures show each).

| Level | Pegs | Colours | Repeats | Tries |
| --- | --- | --- | --- | --- |
| Easy | 3 | 4 | no | 7 |
| Normal | 4 | 6 | yes | 8 |
| Hard | 5 | 7 | yes | 9 |
| Expert | 6 | 8 | yes | 9 |

**How close to a game we have: Safe Cracker.** Both are "find the code", so a player could call them cousins. The difference is where the clues come from. Safe Cracker hands you every clue up front and you deduce the dials on paper; a wrong try costs a life and tells you nothing. Codebreaker gives you nothing up front and you earn each clue by guessing. One is deduction, the other is probing. They feel different in the hand, so I'd keep it.

**The one question.** Does reading two kinds of mark (right place, right colour only) produce real deduction, or do people guess until the dots run out? **Stop if** the oracle's best opening shows a typical player's 4th try is already forced (the game is solved by try 4 at Normal), or the standard opening cracks Expert in 5 tries or fewer, because then the tries limit is decoration.

**Two things to settle first.** (1) The name clash with the retired Cryptogrid challenge (see Round 2 above): rename that challenge to "Cipher Breaker" in a later change before this game ships. (2) Colour is never the only signal: each peg carries a small shape, and the marks differ by shape (solid dot, hollow ring, dash) in one colour, so the game works for colour-blind players (drawn in the pictures).
