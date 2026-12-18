# The Vault (proposed category: Attention, id `vault`)

**Goal:** crack a run of vaults and decide, after each, whether to bank what you carry or risk the next.

**How it's played.** A run is four to seven vaults. Each is a short lock, and a lock tests a different skill:
- **Dial** (precision and timing): a needle sweeps; tap to stop it inside the lit notch.
- **Echo** (memory): lamps flash a sequence; tap it back.
- **Tumblers** (deduction): three clue cards, set the three tumblers so every clue is true.

Loot you carry is at risk. When a vault opens you see the next lock and its prize, then choose: **Bank** (walk the loot to the deposit, which costs 4 s, and it is safe) or **Next vault** (carry on with it all at risk). Fail a lock and the alarm goes: you lose what you are carrying, 6 s, and retry that vault. What you banked is safe.

**Why it's skilful.** Each lock is a small skill test, and the choice on top is about knowing yourself. You can see the next lock before you commit. A steady hand banks before a hard echo; a confident one carries on. Banking costs time, so a player who banks every vault is slow, and one who never banks loses everything to one bad dial.

**How it reaches 200** (puzzle standard, `vaultRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Haul banked | 150 | a straight line over the loot banked, full at every vault banked |
| Speed | 25 | full by 75 s, shrinking to 0 at the buzzer (each bank costs 4 s, so over-banking costs this) |
| Clean | 25 | less 12.5 for each alarm |

A perfect player opens every vault and banks once, at the end. Everyone else decides how far to trust themselves, and that is the game. If the clock runs out, loot still carried is lost; credit is the banked share, up to 130.

**Fairness.** The vault order, each lock's settings (needle speed and notch, echo sequence, clue cards and code) and each prize are dealt from the seed, identical for every player. There are no random events: the only risk is your own hand. The locks that need timing record each tap's tick, like Ascend's and Chain's tap logs, and the server replays them. The oracle proves every deal can reach 200.

**Levels.**

| Level | Vaults | Locks | Notch and echo | Alarm |
| --- | --- | --- | --- | --- |
| Easy | 4 | Dial, Echo | wide notch, 4 lamps | 6 s |
| Normal | 5 | Dial, Echo, Tumblers | medium notch, 5 lamps | 6 s |
| Hard | 6 | all three | narrow notch, 6 lamps, faster needle | 8 s |
| Expert | 7 | all three, two in a row without a Bank option | narrow, 7 lamps | 10 s |

**Category.** Attention (focus, memory, precision under pressure), with Speed as the alternative. Not Logic, because Safe Cracker is already there.

**How close to a game we have: Safe Cracker and Charge & Bank.** Safe Cracker overlaps only in one of the three locks (Tumblers), and that lock is a small, timed version. Charge & Bank is the real overlap: both have "unbanked loot is at risk, bank to make it safe". The difference is where the risk comes from. In Charge & Bank it is a seeded surge you can only time. In The Vault it is your own skill at a lock you can see. Plainly: the bank decision is the same shape, so if both ship, The Vault's identity has to be the locks. Of the nine, this is the one with the most overlap risk. Keep for a test, not a commitment.

**The one question.** Does the bank-or-risk choice change what players do, or does everyone bank at the same point? **Stop if** the bots at four skill levels all bank on the same vaults, because then the decision is not live and the game is only three mini-games in a row.

**Found while drawing.** (1) Only one button per screen can be gold. On the between-vaults screen the drawing makes Next vault gold and Bank plain, which nudges players towards risk; making neither gold is the alternative, and Joe should pick. (2) The figure shows loot in units, not points; how units become the 150 isn't drawn. (3) The Echo lock is drawn as one lamp per step, each flashing once (a permutation); allowing repeats needs two tap numbers on a lamp.
