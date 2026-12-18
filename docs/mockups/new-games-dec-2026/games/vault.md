# The Vault (proposed category: Attention, id `vault`)

**Goal:** pick a run of Tumblers locks by deduction and, between vaults, decide whether to bank what you carry or go deeper with it.

**Clip:** [vault.gif](../../../../screenshots/new-games-dec-2026/clips/vault.gif) ([mp4](../../../../screenshots/new-games-dec-2026/clips/vault.mp4)): four probes, the deduction lands, every pin clicks, the plug turns and the door swings open.
**Sheet:** [vault-sheet.png](../../../../screenshots/new-games-dec-2026/vault-sheet.png). Pictures: `screenshots/new-games-dec-2026/vault/`.

## Round 2: what changed

| Joe's ask | What is drawn |
| --- | --- |
| It must not feel like Charge & Bank | No tapping, no timing, no surge. The skill is now one deduction lock; the bank choice only comes between vaults. Verdict below. |
| Drop the mini-games for one lock with real deduction (Tumblers) | Dial and Echo are gone. Every vault is a Tumblers lock: a row of pins at hidden heights, drawn as a cutaway (springs, driver pins, key pins, the plug, the pick and tension wrench). |
| Bank or risk only between vaults | A choice screen after each opened vault (Play 2): the open vault and what you carry, then two equal cards over two equal buttons, **Bank 50** (cyan, left) and **Go deeper** (pink, right). Neither button is gold, so the drawing doesn't push either way. |
| Win: the door swings open in the world | Win: the round door hinged open on a lit vault, every pip banked, the plaque at the foot. The clip shows the swing. |
| Loss: alarm or the lock jams in the world | Loss: out of picks, the key pins go red, the housing outlined red, a JAMMED bar across the pins, the pick snapped in the keyway, the jammed pip in the track, red countdown 6 in the header. |
| Levels: more pins, more heights, fewer probes | Easy 3 pins, heights 1 to 4; Normal 4, 1 to 5; Hard 5, 1 to 6; Expert 6, 1 to 6 and a 10 s jam. Picks are 6, 6, 7, 7: the count goes up a little but falls well behind the size of the lock (see "Levels"). |
| Reveal: the true heights in place with your probes | The #745 B reveal, score at the top; the lock with every pin at its true height and the gap glowing on the line; under it a cyan "Lock" answer row and each probe in its pin's column, the right heights green. |
| New header, board centred, gradient, no "…", nothing under 10 px | Done on every state (shoot.mjs clean). |

## How it's played

A lock has 3 to 6 pins, each at a hidden height. Drag each pin up or down to a height, then press **Probe** (it uses one pick). The lock answers with two things:

- **Clicks:** how many pins are at the right height. A count, never which ones.
- **The binding pin:** the first wrong pin in the lock's hidden binding order binds. It lights orange with an arrow: it must go **higher** or **lower**. The arrow's shape says which, not only its colour.

The binding arrow crosses out the heights it rules out on that pin's rail (pink dot = still possible, cross = ruled out). The clicks are yours to read. All pins click: the plug turns and the vault opens.

**Between vaults** you choose: **Bank** (the loot is safe, it takes 5 s, and your spare picks stay behind) or **Go deeper** (you carry everything, and your spare picks add to the next lock's). Run out of picks and the lock jams: the alarm goes, what you carry is lost, and that vault reseals with new heights after the jam time. What you banked is safe. The last vault banks itself when you walk out.

**Why it's skilful.** Reading a click count across probes that change several pins at once is real deduction, and the binding arrow gives a hard fact to build on each time. A good prober opens a lock with picks to spare, and those spares are what make going deeper safer. The bank choice is a bet on your own next lock, which you can see before you choose.

**How it reaches 200** (puzzle standard, proposed `vaultRev` 2):

| Part | Points | How |
| --- | --- | --- |
| Haul banked | 150 | a straight line over the share of all prizes banked |
| Picks | 25 | full at the deal's par picks (the oracle's total), less for each extra |
| Speed | 25 | full by a set time, shrinking to 0 at the buzzer (each bank costs 5 s, each jam the jam time) |

If the clock runs out, loot still carried is lost; credit is the banked share, below 150. The drawn win is 184 (19 picks against par 18).

**Fairness.** Each lock's heights and binding order and each prize come from the room seed, the same for every player. There is no chance in a lock: the answers follow from your probes. The server replays the probes and the bank choices. The oracle must show every deal opens in its picks by a careful player.

## Levels

| Level | Vaults | Pins | Heights | Picks | Jam |
| --- | --- | --- | --- | --- | --- |
| Easy | 3 | 3 | 1 to 4 | 6 | 6 s |
| Normal | 4 | 4 | 1 to 5 | 6 | 6 s |
| Hard | 5 | 5 | 1 to 6 | 7 | 8 s |
| Expert | 5 | 6 | 1 to 6 | 7 | 10 s |

A quick simulation (a careful player who always probes a setting that fits everything said so far, but ignores what the binding order itself gives away) opened the lock within the picks: Easy 100 %, Normal 99 %, Hard 94 %, Expert 72 % of deals. A sharper player does better. These are numbers for a mockup, not tuning.

## Category

Drawn in Attention as asked. Honestly, with only the Tumblers lock left the skill is deduction, which is Logic, and Logic is where Safe Cracker and Codebreaker live.

## How close to games we have: verdict

- **Charge & Bank: no longer close.** Charge & Bank is real-time tapping into a meter and timing a bank against a seeded surge. The Vault now has no tapping and no timing; the bank decision sits between whole puzzles. It does not feel like Charge & Bank.
- **Codebreaker: too close.** A probe answered by "how many are right, not which" is Mastermind's exact-peg count, which is Codebreaker's core. The binding arrow and the heights (ordered numbers, so higher or lower means something) make it a different flavour, but a player would call it "Codebreaker with pins".
- **Safe Cracker: close in theme.** Both are "open the lock by working out the numbers" in a steel-door look. Safe Cracker reads printed clues and never probes, so the play differs, but two lock-themed number deductions side by side is one too many.
- **The bank layer is thin.** In the simulation a careful player rarely runs out of picks on Easy and Normal, so the bank choice seldom matters there; it only bites on Hard and Expert.

**Verdict: drop The Vault as its own game.** It has stopped being Charge & Bank, but it has become a second Codebreaker in Safe Cracker's clothes, with a bank choice that rarely changes anything below Hard. What is worth keeping is the **binding-pin arrow** (one hard "higher or lower" fact per guess): it could be tried as a Hard or Expert rule in Codebreaker, or as a later Safe Cracker level, rather than shipped as a new game.

## The one question and a stop rule

**The one question.** Does the binding arrow make probing feel different from Codebreaker, or do players just play Mastermind with numbers? **Stop if** testers describe it as "Codebreaker with pins", or if bots at four skill levels all bank on the same vaults (the choice is not live). On this drawing, the first already looks likely.

## Found while drawing

1. The reveal's title box is about 67 px wide at 375 × 667 (82 px at 390 × 844), so the reveal title had to be one short word ("Cracked") with the picks moved to the info row. This affects every game; a kit change for the lead.
2. Banking leaves the spare picks behind. This is what ties the bank choice to the lock skill; without it, banking is only a time cost.
3. The click count never says which pins clicked. If testers find that too hard, showing clicks per pin turns it into one quick higher-or-lower search per pin, which has no deduction left. Keep it a count.
