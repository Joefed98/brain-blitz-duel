# Codebreaker (Logic, `codebreaker`)

**Goal:** crack the hidden colour code in as few tries as you can.

**How it's played.** A lidded row hides the code. You fill a row from the colour tray and press Check. Each try comes back with a gold dot for every peg that is the right colour in the right place and a hollow ring for every peg that is the right colour in the wrong place. It never says which pegs. Old rows stay on the board as the evidence. Crack it before the tries run out.

**Why it's skilful.** Every try is a question. A good guess (section 8: position and membership clues, reward efficiency and speed) splits the remaining codes as evenly as it can; a lazy one wastes a row. The skill is picking the guess that tells you most, then reading two kinds of dot together.

**How it reaches 200** (puzzle standard, `codebreakerRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Cracked | 150 | the code is solved inside the tries |
| Tries | 25 | full at par, shrinking to 0 at the try limit (par is what the oracle needs from the standard opening) |
| Speed | 25 | full by 40 s, shrinking to 0 at the buzzer |

Not cracked: up to 120 for the best row's dots (gold dot 1, ring 0.5, over the pegs), plus up to 10 for how early. Capped at 130.

**Fairness.** The code is dealt once from the room seed on the server, the same for every player. The phone never holds the code; the server scores every try and sends back only the dots. Every deal is proved crackable within par by the oracle, so 200 is always reachable.

**Levels** (the pictures show each).

| Level | Pegs | Colours | Repeats | Tries |
| --- | --- | --- | --- | --- |
| Easy | 3 | 4 | no | 7 |
| Normal | 4 | 6 | yes | 8 |
| Hard | 5 | 7 | yes | 9 |
| Expert | 6 | 8 | yes | 9 |

**How close to a game we have: Safe Cracker.** Both are "find the code", so a player could call them cousins. The difference is where the clues come from. Safe Cracker hands you every clue up front and you deduce the dials on paper; a wrong try costs a life and tells you nothing. Codebreaker gives you nothing up front and you earn each clue by guessing. One is deduction, the other is probing. They feel different in the hand, so I'd keep it.

**The one question.** Does reading two kinds of dot (right place, right colour only) produce real deduction, or do people guess until the dots run out? **Stop if** the oracle's best opening shows a typical player's 4th try is already forced (the game is solved by try 4 at Normal), or the standard opening cracks Expert in 5 tries or fewer, because then the tries limit is decoration.

**Two things to settle first.** (1) `docs/challenges/catalogue.md` and `practiceChallenges.data.ts` already use the title "Codebreaker" for a Cryptogrid challenge (`codeword.speed`). Cryptogrid is retired, so that challenge should be retitled before this name is used. (2) Colour alone must never be the only signal: each peg also carries a small shape so the game works for colour-blind players (drawn in the pictures).
