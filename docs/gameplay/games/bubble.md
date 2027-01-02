# Coral Pop

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `bubble` | Arcade · Strategy | `bubbleRev=15` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Strategy**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Read the coral roots holding the reef together, plan a shot and rescue six treasure chests by bringing down the sections supporting them. This is the agreed next design following the [revision 15 build](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/arcade/bubble.ts). The changes still need implementation and testing.

## Keep

**Agreed** · 90 seconds. Fire into the hanging reef. Three or more touching bubbles of the same colour pop. Unsupported clusters fall. Clear the reef to finish early. The reef descends after a set number of shots. Reaching the danger line ends the run.

**Agreed** · **Treasure** — Chests cannot be matched. Free them by removing the support so they fall. Keep identical starting reefs and ammunition sequences for everyone. Decisions about aiming, swapping and using earned ammunition can change each player’s board.

## Cut

**Agreed** · Remove universal Overcharge, separate bank-shot points and consecutive-pop points. Banking off a wall still helps reach awkward supports. A run of successful matches earns a useful shot.

**Agreed** · Remove pre-placed special ammunition from the queue. Keep ordinary colour order fixed by the deal. Remove the separate reef-clear and speed awards in favour of shot efficiency on clearance.

## Change

**Agreed** · **Stage 1** — Play with roots, predictable collapse, ammunition swapping and chest rescue. Check players can tell which part will fall.

**Agreed** · **Stage 2** — Add swinging double roots and all three earned specials, Joker, Mine and Torpedo after the falling section is predictable.

**Agreed** · **Reef collapse** — Show the coral roots supporting each section. While aiming, subtly highlight the section a successful shot would affect and preview the outcome. A swing must have a predictable landing position. Shot strength continues to control projectile speed. Do not vary the swing distance with shot strength.

| Status | Formation | Result of cutting a support |
|---|---|---|
| **Agreed** | Single root | The entire section loses its support and falls. |
| **Agreed** | Double root | The section swings around the remaining root, changing the available shooting angles. Remove its last support to drop it. |
| **Agreed** | Interconnected roots | Several sections support one another. A well-placed shot can start a chain of collapses. |

**Agreed** · **Example** — Two chests hang in a group of 20 bubbles. A wall rebound reaches the last connection. Matching the bubbles at that support drops the group and frees both chests. The same shot can meet both the Mine and Torpedo earning conditions. The rebound has no separate point value.

## Add

**Agreed** · **Bubble swap** — Before firing, the player can exchange the current ordinary bubble with the next one. This lets a player save a useful colour for the opening created by the first shot. Show the resulting order clearly.

**Agreed** · **Earned special ammunition** — Store up to one of each type and activate it manually. Special shots cannot destroy chests and award no points of their own. They help remove supports and rescue treasure.

| Status | Ammunition | Earn it by | Effect |
|---|---|---|---|
| **Agreed** | Joker | Making five consecutive successful matches | Match any colour. |
| **Agreed** | Mine | Dropping at least ten bubbles with one shot | Explode a small surrounding area. |
| **Agreed** | Torpedo | Rescuing two treasure chests | Pierce a line of bubbles along the chosen path. |

## Controls

**Agreed** · Drag to aim, release to fire and drag further for a faster shot on the same path. Keep the trajectory guide, speed feedback, visible ammunition preview and rebounds off the side walls. On desktop keep pointer controls, arrows or WASD to aim and Space or Enter to fire.

## Levels

| Status | Level | Colours | Challenge |
|---|---|---:|---|
| **Agreed** | Easy | 3 | Single roots and generous aiming help. |
| **Agreed** | Normal | 5 | Introduce double roots and swinging sections. Include the full core mechanics. |
| **Agreed** | Hard | 5 | Interconnected supports and tighter shooting angles. |
| **Agreed** | Expert | 6 | Complex chain collapses and difficult chest positions. |

**Trial** · The reef comes down every 10, 10, 9 and 8 shots on Easy, Normal, Hard and Expert. Full shot efficiency takes 14, 16, 20 and 22 shots. (`bubbleRev` 17, 2 January 2027; Stage 1 had 10, 8, 7 and 7, and 16, 20, 24 and 26.)

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Original reef bubbles cleared | 120 | Popped and dropped original bubbles count equally, once each. Fired ammunition never increases the scoring pool. |
| **Agreed** | Treasure rescued | 60 | Ten points for each of the six chests freed by falling. |
| **Agreed** | Shot efficiency | 20 | Only available on a full clear. Fewer shots earn more, up to 20. |
| **Agreed** | **Total** | **200** | Clear all original bubbles, rescue all six chests and meet the full efficiency target. |

**Agreed** · A large collapse helps by saving shots. Track the identity of original bubbles through swings and collapses. The agreed 120 / 60 / 20 split replaces Astra’s proposed separate awards for direct pops and dropped bubbles.

## At time or failure

**Agreed** · Clear the reef to finish early. Stop on the danger line or expiry. Keep original bubble and rescue credit. Efficiency requires a full clear. A shot in the air at expiry still counts.

## Stage 2 as built

**Trial** · 2 January 2027, `bubbleRev` 17 ([scoring page](../../arcade-standard/bubble.md)). How the details left open below were settled:

- **Support.** A cluster hangs still from two roots. With one left it swings up to two bubbles across, towards that root, and stops against the wall or the first bubble it meets. With none it falls. Shot strength never changes the distance.
- **Order.** Pop, then fall, then swing. Three of a colour that meet across the bump pop, and the order starts again. The reef steps down after all of it.
- **Earning.** A seat earns only while it is empty: nothing is saved up behind a full one. A special shot can earn the next one if it drops ten or frees the chest that was wanted. It never adds to the run of matches or breaks it. A shot that matches nothing ends the run.
- **Counting.** Special shots cost nothing under the shot target and do not bring the reef down.
- **Mine** 62 px around where it lands (the nearest ring of bubbles and half the next). **Torpedo** six bubbles, or up to a chest.
- **Storing** cannot skip the structure: none of the three harms a chest, and each seat holds one.

## Open details

**Agreed** · **Open for testing** — Define the exact root match and support rules, how swinging sections settle if obstructed, the order of simultaneous collapses and descent, and whether a shot released before the buzzer can finish. Set the shot-efficiency curve for each deal, the counting of special shots, the Mine radius, Torpedo reach and what happens when the same reward is earned with its slot full. Test whether specials can earn further specials and how the match streak resets. Check mobile and desktop controls, clear previews, late rescues and whether storing specials can bypass all structural decisions. Use a new gameplay stamp and preserve earlier replays. Prove a human-feasible 200 on every updated deal through server replay.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Score Attack  /  Parallel reefs. Possible extra bubbles from rival collapses.

**Trial** · Strong Ranked candidate. Excellent for Rooms, Weekend Cup and Knockout. Exceptional Score Attack potential. Use independent parallel play. A future interactive mode could send extra bubbles to an opponent after a large collapse. That attack remains a proposal.
