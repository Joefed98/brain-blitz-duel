# Safe Cracker · Choose your clues

**Verdict: strong.** Reading a clue is no longer free: every slip is sealed and you hold three keys. "④ is even" is true and legal to open, but it is the weakest slip on the card, and opening it means the code can no longer be pinned before the first try.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 3`, with `puzzleScoreRev 3` and `speedPar 1`):
- A cream clue card on its clip above the steel vault door.
- Brass drums with up and down arrows, the Tries lamps and the wheel, and the gold Try bar.
- After a try, each clue gets today's tick or cross.
- Every clue on the card is needed: the generator drops any card where one clue can be left out.

**The upgrade** keeps all of that.
- **New:** each clue line shows what it is about, with its number (or its word, "even", "less") under a brass seal.
- **New:** a brass key counter on the card's top edge ("3 keys"). Tapping a slip spends a key and breaks its seal. At 0 the counter greys out.
- A try ticks or crosses only the slips you opened. Sealed slips show nothing, so a try never leaks a sealed clue.

## The rule

- The card holds more slips than the code needs. The keys are fewer than the slips.
- On Normal: five slips and three keys. Exactly one set of three slips pins the code to one answer.
- A slip, once opened, stays open. Opening order does not matter, only which slips.
- Tries work as today (three on Normal). With weak slips you can still crack it, by guessing among the codes left.

**Cut:** the spare-try points. Today a finish scales its speed points by the try (all on the first, 8 ÷ 15 on the second, none on the third), and the clean crack bonus (10) loses 2.5 for each wrong try. Both pay for tries you did not need. They go. A wrong try now costs only a lamp and time.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: every clue slip is sealed, and you hold three keys. Each line shows what it is about; a key breaks its seal. Which three to open is the puzzle. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: open the dials’ total first. It ties all four dials together; the two “minus ③” slips then pin ①, ③ and ④, and the total gives ②. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: open “④ is even”. Legal and true, but it halves one dial and ties it to nothing: with this slip, the best pair of keys left still leaves six codes for three tries. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: total, ④ − ③ and ① − ③ open, the other two slips never broken. 6 1 2 0 on the first try; the door swings as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. “④ is even”, the total and the 5 gap were opened, twelve codes fit them, and three tries could not find 6 1 2 0. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): every slip unsealed, with the three that lock the code ringed gold, so the player sees which keys mattered. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (code 6 1 2 0). The fourth slip, "② is less than ①", is swapped for "① − ③ = 4" (also true of 6 1 2 0), so the card has a spare slip worth choosing.
- Every set of opened slips was counted with today's `safeSolutions` (`source/live/games/safe.ts` lists them):
  - total, ④ − ③, ① − ③: **1 code**, the only set of three that locks it;
  - total, ① − ③, the 5 gap: 2 codes;
  - any three with "④ is even": 6 codes or more (with the total and the 5 gap: 12).
- Proved for this card by full count. A generator for the twist is not built.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 3 dials, four simple slips, three keys: one slip is spare, and any three that cover every dial lock it. |
| Normal | 4 dials, five slips, three keys: exactly one set of three locks the code. |
| Hard | 5 dials of 0 to 15, eight slips, four keys, two tries. **New:** a slip shows only the dials it names, not its kind ("① ▣ ④" could be a sum, a gap or an order). |
| Expert | 6 dials of 0 to 15, ten slips, five keys, one try. **New:** two slips are chained: one opens only after the other, so the order of keys matters too. |

## Scoring (new stamp `safeRev 1` (new key), puzzle standard)

- **Today:** speed 40 (full by 30 s, scaled by the try) + clean crack 10 (−2.5 a wrong try).
- **Finish:** 150 + speed up to 30 (full by 30 s; not scaled by the try) + **sharp picks 20**: 20 when the slips you opened leave one code, 10 when they leave two, 0 for three or more. The server counts the codes from the opened slips in the answer.
- **Unfinished:** up to 120 by dials right beyond the free one (today's share), + up to 10 early (at most 130).
- **Older stamps:** `depthRev` 1 to 3 replay as today.

## Solver and proof

- `generateSafe` / `generateSafeLevel` (`src/lib/duel/safe.server.ts`) already draw a code, pick clues from `candidatesFor` and count answers with `safeSolutions`.
- With the twist, the generator deals slips + keys and keeps a card only if:
  - every set of slips the size of the keys is counted with `safeSolutions`, and **exactly one** set (Normal, Hard, Expert) leaves one code;
  - the whole card also leaves one code (so the reveal has one answer);
  - each slip that is not in the locking set leaves at least four codes in its best set, so a weak pick really costs.
- Five slips and three keys is ten sets to count; Expert's ten slips and five keys is 252. Both are quick on the server.
- The locking set and the code stay server-only. The phone gets the slips' forms; a slip's number arrives when its key is spent (a server call, like today's grade).

## Multiplayer

- **Seed and moves only:** the seed deals the card; the answer adds the opened slips (in order) to today's tries.
- **Rival progress at a glance:** keys left and tries left, as lamps.
- **The first 20 seconds:** opening keys is three taps; the race starts there, not on the dials.

## Decisions for Joe

1. **Opening a slip is a server call.** The number has to stay hidden until it is opened, or a player could read it from the page. Recommended: yes, one small call per key (as the grade is).
2. **Normal's spare slip count.** Five slips for three keys (two spare), or six for three? Recommended: five on Normal, so the card stays the size of today's.
3. **Sharp picks at two codes left.** 10 of 20, or 0? Recommended: 10, since a 50 % guess is a real risk already.
