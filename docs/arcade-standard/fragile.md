# Fragile on the arcade scoring standard (`fragileRev` 1)

**Fragile** (`fragile`, Speed, new 27 Dec 2026) comes from Joe's idea rounds (pitch `docs/design/new-games-dec26/` on #986, mockup on
#1005). Glass globes fill with light only while they are in the air. Flick them up, keep several up at once, and send each one through
the gold ring once it is full. It is a real-time run on the arcade play screen, as Landing Lights is for Attention: **category Speed is
a proposal for Joe**, and the name has not been searched (for Joe's adviser). **Practice only for now** (Joe, 27 Dec 2026).

The hall is pale ice and frosted glass: white frames, daylight through the roof, blue ice spikes, jewel-coloured globes and a gold ring.

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Banked (core) | 140 | straight line: floor(140 × globes through the ring ÷ the level's globes) |
| Juggled | 40 | 8 for each globe banked with its snowflake on, full at five |
| Unbroken | 20 | with at least half the globes banked and the run over: 20 less 5 for each globe broken |

No touch scores 0; any touch at least 1. The finish is a win when every globe is in or gone with fewer than four broken. Four broken do
not stop the round (Joe's rule that a round is played out): the rest can still be banked.

## Rules (the sim, `src/lib/arcade/fragile.ts`)

- A fixed 390 × 700 world, 60 ticks a second, 60 s, positions in 1/256 px integers.
- **Input** is one drag (k 7: the finger in world px and whether it is down), logged on the tick it applied.
- **The flick.** The finger's path meets a globe within 15 px of its glass: the globe goes up by a height the finger's speed sets, and
  sideways with it. For five ticks after the touch a faster finger still adds height, so the strength read is the flick's own, not its
  first tick's. A tap is a small push. A flick up off the rack launches the next globe.
- **The light.** A globe fills at 0.62 + 0.38 for each globe up, so five up fill three times as fast as one: risk is the way to go faster.
- **The ring** slides from side to side in a rail. A full (gold) globe that comes up through it is home. One with room left, or one that
  misses, bounces down off the rail.
- **The snowflake** marks a juggled globe. The group is every globe still filling that has been flicked again since the stand. While the
  group is at least the level's number (3, 4, 5, 5), each globe in it earns the mark over one second, an arm at a time. A globe that was
  only launched is not in the group, so a heap let fall earns nothing; and the mark pays only when its globe is banked.
- **The stand tips each globe** 1.2 to 2.2 px a tick to one side, so a finger going straight up and down the middle does not keep them.
- **Under the thumb** (34 px each side, 24 above and 110 below the touch) nothing is lost: a globe that reaches the floor there hops up
  110 px with half its light gone, and a knock there cracks nothing. A flick also takes what is up to 24 px under the finger's reach.
- **Cracks** (Normal up): two globes that meet hard crack; a second hard knock breaks them. Gold ones pass through the rest.
- **The fade** (Hard and Expert): a gold globe left 5 s or 4.5 s loses a quarter of its light. A thin ring of light shows its time.
- **Heavy glass** (Expert): five banded globes fall half as fast again and want a harder flick.

## Playing the arc

Look at the arrow before launching. Flick against the stand's sideways push to send the glass straight up. Send the next globe lower so the two land apart. A mark on the spikes shows where falling glass will land. It follows the actual wall bounce and updates after a collision. White corners show what the finger can reach. Green ones follow every catch, including both globes when a swipe saves two.

The count gives the number being juggled and the group size for a snowflake. Watch the arms grow, then lead the ring with the gold glass. During a run the small snowflakes at the top fill only as marked globes come home.

With a mouse, drag up from the stand. With keys, use the arrows to aim and hold Space while moving up to flick. A short lift gives a low shot. Move early to make room for a longer run up.

Deals with `fragileInputRev: 1` keep the downstroke, motion and release even when all three arrive between two frames. They use one position a tick. The original single-position control still plays unstamped inputs. Both produce the same kind of position log and replay through `fragileRev: 1`.

## Levels

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Globes | 14 | 18 | 22 | 25 |
| Kept up together to earn the snowflake | 3 | 4 | 5 | 5 |
| Ring, half width (px) | 64 | 54 | 48 | 44 |
| Ring's slide each way (px) | 30 | 75 | 105 | 125 |
| Hard knocks crack | no | yes | sooner | sooner still |
| Gold fades after | never | never | 5 s | 4.5 s |
| Heavy globes | 0 | 0 | 0 | 5 |

## After a run

The stand gives one point for trying even if no glass comes home. That is a minimum score, so banking the first globe replaces it. Select a globe in the answer panel to see its lifts, flight time and how it finished. A tick means home, a snowflake means home with the mark, a cross means broken and the clock means it was still in the air.

## The deal and the proof

200 seeds a level (`src/lib/duel/fragileDeal.server.ts`, built by `scripts/fragile-bringdown-deal.ts`); a round takes
[round seed % 200]. Each seed is kept only if the scripted player (`scripts/fragile-player.ts`) scores exactly 200 on it through the
server's own replay. **fragile-check proves all 800 again** on every run. Left out while building: Easy 0, Normal 0, Hard 79, Expert 118.

Bands of that player's four hands (medians over 24 seeds):

| | Random | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 1 | 105 | 200 | 200 |
| Normal | 1 | 62 | 147 | 200 |
| Hard | 1 | 44 | 125 | 188 |
| Expert | 1 | 33 | 112 | 168 |

The great hand here is one try; the proof takes the best of twelve. **Lazy play** (`scripts/fragile-lazy.ts`, 12 seeds a level): heaps
launched and left earn no juggling points on any deal, and the best of 24 ways of sweeping one finger up and down without looking
averages 25, 12, 6 and 6 against a beginner's 98, 63, 40 and 30 with aimed saves (fragile-check asks for under half).

## Bounds

A globe's glass is drawn within 2 px of the circle that collides (fragile-check). Glows, trails and sparks are light, not glass.
