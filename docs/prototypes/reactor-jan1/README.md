# The Reactor: three ideas for a comeback (1 January 2027)

Ideas to play, not a build. No app code, no check and no fixture is changed. **Nothing here has been tried on a phone. Joe does that.**

![The three ideas, two moments each: Hold the Fire, Load the Core, Slam](screens.jpg)

| | Play it | In one line |
| --- | --- | --- |
| Bold | [Hold the Fire](https://claude.ai/artifact/XT3Vc4yZCxowH5RRBhYUUM) | The core is one living fire and your thumb pushes it about |
| Middle | [Load the Core](https://claude.ai/artifact/EyT1cm8o3msEjEjDMLszGK) | Drag rods into seven cells that heat each other |
| Modest | [Slam](https://claude.ai/artifact/VDgcjfiPQBtXJ36UzQ81Vu) | Five rods climb. Hold them back, then slam them in a roll |

The pages are private to Joe. Each has Play, Same deal again, New deal, and **Watch the master test player**, which is the quickest way to see what the idea is about.

**I would build Hold the Fire**, if pushing the fire feels good under your thumb. If it doesn’t, Slam.

## Today’s Reactor, honestly

Played on joulz.uk (Practice, Normal, `reactorRev` 3) by scripted touches on the real screen, and with the repo’s own test players. I also read the sim, the levels and the drawing code.

**What it is.** A thermostat. Gauges drift, you hold a key to push each one back to the middle, and now and then you tap a row of tiles in the order they light up.

**What a good player does that a beginner does not.** Rides the gold stripe at the top of the safe band instead of the safe middle, and gets the gauges ready before Peak Demand. That is about all.

**Why it falls short.**

- **One rule nearly plays it.** A one-thumb script that only knew “hold the key of whatever is furthest off, tap the gold tile” scored **152** on the live game. Aiming for the gold stripe, the thing the game wants you to learn, it scored less: **127**.
- **Little room at the top.** On Normal the repo’s test players score 173 (average), 192.5 (good), 197.5 (great) and 200 (near perfect).
- **Alarms aren’t a decision.** The tile to tap is lit. The script got 25 out of 25.
- **Nothing to plan, and the peaks never move.** They come at 15, 32 and 50 seconds every round.
- **You watch the gauges, not the reactor.** The best-looking thing on the screen is the one thing you never touch.
- It is a lot to read in the first ten seconds.

So each idea below makes the core itself the thing you play, and has to pass the test that today’s game fails: **can one simple rule carry you?**

## The scores

Made-up players, medians out of 200. Lowest and highest in brackets.

| | Beginner | Good | Master | One simple rule, master’s hands | Master’s moves learned by heart | Mindless |
| --- | --- | --- | --- | --- | --- | --- |
| **Hold the Fire** (20 deals) | 50.5 (28–78) | 87.5 (54–106) | **174** (42–190) | **94.5** | 15 | scribble 30, hands off 30.5 |
| **Load the Core** (40 deals) | 27 (3–65) | 142 (97–183) | **177.5** (136–200) | **182** | 16.5 | round and round 7, hands off 0 |
| **Slam** (40 deals) | 28.5 (8–68) | 108 (76–172) | **165** (105–200) | **118** | 9 | left to right 9 or 1, hands off 0 |

How to read it:

- **Players** see late, aim a little off and need time to think; a better player has less of each and a better plan. They are scripts, so treat the gaps as a guide, not a promise.
- **One simple rule** has the master’s eyes and hands but no plan (20 deals, Slam 40). Well below the master means understanding pays. Level with the master means only speed does.
- **By heart** replays the master’s touches from deal 1, blind, on every deal. The median is low everywhere, so a learned set of moves does not win. (On deal 1 itself it still scores what the master did.)
- Mindless rows for Hold the Fire are from 10 deals.

## 1. Hold the Fire (bold)

**What you do.** The core is one fire. Gold makes power, and when half the core is gold it surges and pays double. Left alone the fire climbs to white, and white for about 0.7 of a second breaches the floor: you lose a lamp and that patch is slag for the round. Four breaches is a meltdown. One thumb:

- **a slow stroke carries** the fire along with it
- **a quick rub fans** a cool patch hotter
- **a push off the edge** throws that fire away

**First ten seconds.** You touch the fire and it moves. One big number says how much of the core is gold.

**What a master does.** Shaves the top off a hot patch before it turns white and lays it into the dark beside it, so nothing is wasted. Keeps an even spread, because a pile goes white first. Reads the red rings (a flare breaks out there 1.2 seconds later) and clears room. Throws fire away only when the whole core is running hot. Then holds the surge, where every second is a risk.

**What is dealt.** Where the fuel is rich, the starting fire, and where and when every flare breaks out.

**Score.** Power 160, lamps left 40. Lamps only pay if you last the round, and never more than half your power points, so sitting still earns little.

**Live match.** One core, one line down the middle, a thumb each. Push your heat over the line into the other half: a gift if they can spread it, a breach if they can’t.

**Weakest points.**

- It lives or dies on how the stroke feels, and only a phone can say.
- The master tries strokes in its head for a second ahead. A person may not reach that, so the top scores need real players.
- It swings more from deal to deal than the others. The same master scored 42 on one deal (a meltdown) and 190 on five.
- Your thumb covers part of what you’re reading.
- It is the biggest build: the fire has to be redone in whole numbers so the server can replay it.

## 2. Load the Core (middle)

**What you do.** Drag fuel rods from a tray of three into seven cells. A cell’s heat is three for each of its own bars and one for each bar next door. 7, 8 and 9 are gold and pay 1, 2 and 4. At 10 the cell is white, and it blows if you leave it. Bars burn away, so you keep loading. The marked cell pays ×4, and the next one is shown 2 seconds early. Six gold cells at once pay double. A blue drop cools a cell and its neighbours.

**First ten seconds.** Drop a rod and watch the cells around it change colour. But there are four or five rules to take in, the most of the three.

**What a master does.** Has the next marked cell sitting on 9 as the mark arrives, moves rods between cells instead of waiting for new ones, and holds six gold cells for double.

**What is dealt.** The starting core, the order of the rods, and the order of the marked cells.

**Score.** Power 170, lamps left 30.

**Live match.** Two cores and one shared tray, so taking the rod you need also takes it from them.

**Weakest points.** The simple rule “always make the drop that pays most now” does as well as my master (182 against 177.5). To be fair, that rule weighs up every possible drop, which a person can’t do at speed. Still, it says quick sums win here, not planning. It is also a puzzle with a clock more than a reactor about to blow.

## 3. Slam (modest)

**What you do.** Five rods climb by themselves. Hold a pad to hold that rod back; let go to slam it down. Slam in the gold and a later slam pays more, most of all on the brink. Each slam in the gold kicks the rods beside it up. Slam those before the light fades and the roll pays ×2, ×4, ×7, ×12. Leave a rod at the top for 0.4 of a second and it blows.

**First ten seconds.** Tap a tall rod and it slams. The first ×2 comes almost by accident.

**What a master does.** Holds two rods back while the others catch up, then lets go in the right order, so each kick lifts the next rod into the gold: all five in one roll.

**What is dealt.** The starting heights, each rod’s speed (new every six seconds), and the surges, shown 1.4 seconds ahead.

**Score.** Power 130, full rolls 30 (3 each, up to ten), lamps left 40.

**Live match.** Your full roll kicks the other player’s rods, so your best moment is their worst.

**Weakest points.** Tapping whatever is tall, with quick hands, still gets 118. It is the closest to today’s game, and the closest to other tapping games we have. Holding one rod while you slam another needs two thumbs.

I raised what rolls pay after the first run: at ×2, ×3, ×4, ×5, plain tapping earned 85% of the master’s power. Now it earns about 70%.

## Which one, and why

**Hold the Fire.**

- **Understanding is what pays.** With the same eyes and hands, the simple rule scores 94.5 and the master 174. That is the widest gap of the three and the opposite of today’s game.
- **The easiest to read.** More gold is good, white is bad, and the thing you touch is the thing you watch.
- **The moment to show a friend:** the whole core gold, paying double, one patch going white under your thumb.
- **The best live match**, because one shared core makes the other player the danger.

Its risk is the feel, which these numbers can’t tell us. So play it first. If pushing the fire isn’t fun within a minute, build **Slam**: a much smaller job, it reuses today’s tubes and pads, and it has a proper skill to learn in the roll. I would leave Load the Core.

## Before a build

These are rough pages, so still to do for whichever is picked:

- Whole-number physics with server replay. The pages use ordinary decimals.
- Proof that 200 can be reached on every deal. Not shown here: the best on Hold the Fire was 190.
- The four levels. The pages play at one.
- Scoring on the arcade standard, then tuned from real scores.
- Hold the Fire: fairer deals, so a hard one costs less.

## How this was checked

- The made-up players above, plus the simple-rule players.
- Each page opened in Chromium at 390×844 and 375×667, with no page errors. Scripted touches: two rods held and one let go (Slam), a rod dragged from the tray to the middle cell (Load the Core), the thumb followed (Hold the Fire).
- None of the repo’s own checks were run, since no code they read has changed.
- `node_modules` was missing at the start of the session. Nothing was installed, so today’s game was played on the live site, not a local copy.

## Files

`hold-the-fire/`, `load-the-core/` and `slam/` are the built pages. In `src/`:

- `node build.cjs` builds the pages
- `node players.cjs [slam|fire|load] [deals] [player]` runs the made-up players (Hold the Fire’s master takes a few seconds a deal)
- `node onerule.cjs slam|load|fire [deals]` runs the simple-rule players
