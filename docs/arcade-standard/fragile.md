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

## Rev 2 (30 Dec 2026): the kinder touch, and a hall that sits back

New rounds are dealt on `fragileRev` 2: the same 800 seeds, globes, ring, light, cracks, levels and parts. Only the way a touch is
read changed. A stored revision 1 round steps, replays and scores exactly as before (every function without a revision is revision 1;
`scripts/fixtures/fragile-rev1.json` holds 16 runs recorded on the tree before the change).

| | Revision 1 | Revision 2 |
|---|---|---|
| A finger put down on a globe | nothing until it lifts | bounces it on that tick (215 px), never slowing one going up faster |
| The swipe after the touch | six ticks, height only, and it forgot where the glass was touched | nine ticks: height, direction, and the side it was touched on |
| Reach past the glass | 15 px | 24 px for a fresh touch that has caught nothing yet, and only for the lowest falling globe in it; 15 px for the rest |
| A touch or flick that met nothing | lost | waits 6 ticks for a falling globe to reach it |
| A globe on the spikes | breaks at once | balances 4 ticks (67 ms), and a touch then saves it |
| A stroke that saves a globe low over the stand | also brings up the next one | leaves the stand alone; the touch's next stroke can use it |
| A flick at the stand before the next globe is there | lost | kept for the last 8 ticks of the wait |

Means over 12 seeds a level: a beginner gains 3 to 10 points, a good player 8 to 22; the best blind sweep stays under
half a beginner (30, 17, 6 and 5) and heaps still earn nothing, because a held finger gets the kinder reach once at most.

**The proof.** `scripts/fragile-polish-check.ts` proves all 800 seeds at 200 on revision 2 through the server's replay (the player has
more tries there: Hard and Expert want another way of building the group on a few deals), and each rule above beside revision 1.

**The picture (both revisions, display only).** The hall's detail is softened, its round snowflakes (as big as a globe) all but go,
and the middle is a deeper ice blue with the sides still pale. Globes have a thick dark glass edge, fuller colour and a real shadow. A
globe near the floor beats red and closes brackets on the spot it will land, walls included. The finger shows its press and its
flick. While a gold globe is up the rail shows the ring's edge 40 ticks on, with chevrons to it. A first crack is a black star edged in
white with a beating red rim; a break sends up the shield it cost, in half; a globe home rings the ring and brings up the count.

## Bounds

A globe's glass is drawn within 2 px of the circle that collides (fragile-check). Glows, trails and sparks are light, not glass.

## Rev 3 (2 Jan 2027): the level pace

Rooms deal `fragileRev` 3: rev 2's rules on `FRAGILE_PACE_LEVELS`. Easy has fewer globes, lighter and slower to fall, and a wider ring; Normal is unchanged; Hard falls a little faster through a narrower ring; Expert has 22 globes, three heavy ones and a faster ring. Every board is proved to reach 200 by `fragile-pace-check`. Rounds on older stamps replay as they did.

## Rev 4 (2 Jan 2027): the level pace, second lap

Rooms deal `fragileRev` 4: rev 2's rules on `FRAGILE_PACE2_LEVELS`. Easy is 7 globes that fall slower into a wider ring; Hard is 20 globes, Expert 21, both lighter with a wider ring (Expert has four heavy globes) and a gold globe that lasts 6 seconds. Normal is unchanged. Every seed (`fragilePace2Deal.server.ts`, `bun scripts/fragile-pace-deal.ts --lap=2`) is proved to reach 200 by `fragile-pace-check`. Rounds on older stamps replay as they did.
