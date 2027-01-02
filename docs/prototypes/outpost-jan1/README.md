# Outpost: a rough playable page, 1 January 2027

For Joe's phone, to judge by thumb before anything is built. Docs only: nothing in the app imports it. Built from the Outpost section of `docs/build-dec-2026/races-final-dec31.md`.

![Planning, upgrading, the bridge up, and the result](preview.jpg)

## The round

- **Two minutes, six waves.** Before each one there is a short pause and a strip showing the next wave: which enemies, how many, which road. Nothing later is shown.
- **Go early** pays a coin for each second left, and points if the wave then does no damage.
- **Build, upgrade or sell at any time**, in the fight too. A sale pays 60%, or everything in the same pause.
- **The bridge** is the one tool in the fight. Raise it and the enemies short of it bunch up; it holds for 4 to 5 seconds a wave. Flyers ignore it.
- **Dealt from the seed:** the waves, the shop, the valley (six spots, two or three on high ground, and the roads meeting before the river, after it, or only at the base) and one twist, shown before the start.

**Score, out of 200:** base health kept 100, enemies stopped 60, coins left 20, waves sent early and held clean 20.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Towers in the shop | 4 | 5 | 5 | 5 |
| First coins, then wages a wave | 150, 55 | 140, 55 | 130, 50 | 135, 50 |
| First pause, then the others | 14 s, 9 s | 12 s, 8.5 s | 11 s, 7 s | 10 s, 6 s |
| Enemies | Troops, Bikes, Tanks | + Flyers | + Shields | + Medics |
| Roads in a wave | one | one | one | both |
| Coins left for the full 20 | 130 | 130 | 120 | 110 |

## The towers

Two paths each, two steps a path. The first step you buy settles the path.

| Tower | Cost | Does | Works with | Path one | Path two |
|---|---|---|---|---|---|
| Bolt | 50 | fast shots, ground and air, weak on armour | Radar, Acid | Piercing: through armour | Triple: fires faster |
| Lance | 80 | one huge shot, breaks armour | the bridge, with Skewer | Skewer: hits all in its line | Heavy: more damage |
| Mortar | 75 | blasts a group, ground only | the bridge | Cluster: wider blast | Skyburst: hits flyers |
| Arc | 75 | jumps from one to the next | Frost: double on chilled | Long arc: more jumps | Overload: stops them briefly |
| Flame | 60 | fire, armour is no help | Tar: double on tar | Blue flame: hotter | Wildfire: spreads |
| Frost | 45 | slows all in reach | Arc | Glacier: slows more | Shatter: chilled take more from all |
| Tar | 45 | tar on the road, slows | Flame, Bolt | Deep tar: wider, slower | Acid: melts armour |
| Radar | 40 | towers near it fire faster | anything beside it | Fire control: faster still | Salvage: kills pay more |

**Enemies:** Troops come in a crowd, Bikes are fast, Tanks shrug off small shots, Flyers ignore the river and the bridge, Shields halve hits on those beside them, Medics heal those beside them.

**Twists:** Savings, Movers, Rain, Sale, Strong winch, Tailwind, Old guard, Bounty, Clear skies, Steel is short.

## Made-up players

They see only what a player sees and act at a human pace. 60 deals a level, none of them used for tuning.

| Average score | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 106 | 67 | 45 | 36 |
| Good | 162 | 140 | 130 | 143 |
| Master | 197 | 190 | 186 | 178 |

The middle 80% on Normal: beginner 7 to 130, good 96 to 184, master 169 to 200.

What each skill is worth to the master:

| | Normal | Expert |
|---|---|---|
| Master | 190 | 178 |
| never upgrades | 163 | 160 |
| ignores the next wave | 177 | 168 |
| never uses the bridge | 181 | 169 |

## Would a learned set of moves win?

`learned.mjs` tries 352 fixed shopping lists on 14 Normal deals, then plays the best three on 40 deals they never saw. They averaged **166, 158 and 146**, against the master's 191 on the same deals. They reached 185 on 13, 11 and 4 of the 40; the master did on 31.

So a list does not win every round, but the best one is a decent player and has a good day about one round in three. Two things did most to hold lists back: less starting money, and tougher enemies in the valley where both roads share one bridge, where lists had been winning half their rounds.

## Is 200 possible?

Giving the master up to ten tries a deal, over 20 deals a level, 200 was reached on **Easy 20, Normal 19, Hard 14 and Expert 9**. The rest were not proved either way: most came within 5 points, the lowest best was 144. All 80 best rounds replay to the same score.

The page deals only from a list of 40 deals a level on which the master did reach 200 (`deals.js`). A real build would need the same proof before dealing.

## The files

| | |
|---|---|
| `index.html`, `style.css`, `game.js`, `draw.js` | the page |
| `sim.js` | the rules |
| `players.mjs` | the made-up players: `node players.mjs 60 all beginner+good+master 80001` |
| `learned.mjs` | the learned list: `node learned.mjs normal` |
| `reach.mjs`, `deals.mjs` | whether 200 can be reached, and the deals the page plays |
| `shots.mjs` | plays the page by touch in a phone-sized browser |
| `art.ts` | paints the pictures from the app's own Outpost models |

To play it here, serve this folder (`python3 -m http.server`) and open it. The font is a copy of the app's. The sounds it played were copies of `public/sounds/outpost.*.mp3`; they were taken out when the real game was built (2 Jan 2027), so this folder plays silently.
