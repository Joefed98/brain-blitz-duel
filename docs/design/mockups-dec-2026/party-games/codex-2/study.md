# What survives sixteen players?

[Return to the games](README.md)

I started with a very specific seat. Someone has handed me a phone in the middle of a noisy room. I can’t hear the tutorial. What do I look at, what can I do to a friend, and how long before I’m useful again?

This is a comparative design study of familiar game modes from existing knowledge, followed by numerical tests of these proposals. Publisher pages and secondary references were inaccessible from this workspace. The titles and modes below identify the comparisons. I haven’t verified current audience counts, run those games here or observed a real group. The sixteen-player conclusions are hypotheses.

## What I’d borrow and where it breaks

| Reference | What a crowd gets for free | What changes on one TV |
|---|---|---|
| Fall Guys · Jump Club and team rounds | You can see the obstacle coming round to a friend. The half-second before a collision is long enough to shout. | Independent cameras normally keep you in frame. Put every seat on a fixed pad for the opener. A miss should play the joke and return you on the next sweep. |
| Super Mario Party Jamboree · Koopathlon | A large online field has one intelligible story in the race positions, even when the individual tasks are busy. | Private minigames would split the room’s attention sixteen ways. Four crew positions below one stunt give the same public race a much smaller reading load. |
| Mario Kart World · Knockout Tour | A 24-racer field becomes a series of local dramas at the moving cutoff. The interesting question is who is just about to make it. | Being cut early works poorly when friends are still playing across the sofa. In Vault Rush the critical line is 60. On 52 you’re deciding whether to push past seven. Every hand still has a job. |
| Among Us · crew tasks, meetings and ghosts | A simple job gives cover to a social decision. Even a ghost can finish a task. | Its familiar 15-seat scale is close. Long discussions with one dominant voice would lose this audience. Give each person a six-second private choice and let all four lifts expose the room at once. |
| Jackbox · Quiplash | Writing privately, then looking up to hear the reveal, gives the host control of the room’s eyes. Audience votes widen participation. | With sixteen friends, half the room shouldn’t be just an audience. Going Up gives every phone the same decisive verb. No typing, judging queue or reading aloud. |
| Rocket League · standard team play | The ball, a committed run-up and an own goal make a short replay immediately legible. | One ball and sixteen cars would starve most people of touches. In Power Grab the cargo travels above several heads. In Soup Sumo, the attacker’s slide explains a self-inflicted exit. |

The larger online games show how to focus a crowd. Smaller local and phone games show how to focus an audience. The shared TV has to do both jobs. I’d keep the active camera locked, keep every seat number upright, and reserve close-ups for the replay. The host gets the handover. The players get the whole floor during play.

## The new bottlenecks

**Following a body.** With sixteen individually coloured figures there are 120 possible pairs. Four crews of four leave 24 same-colour pairs. Colour can take you to the right group, but these are still 24 opportunities for confusion. The persistent number is the decisive cue. A player looking for 13 knows the other mint candidates are 1, 5 and 9. This is counting, not evidence of recognition speed.

**One shared object.** A single carrier split evenly across sixteen people gets just 3.75 seconds of possession in a minute. Several people might get none. That’s why I cut the bomb and kept several stacks. At the other extreme, sixteen permanent tails in Live Wire can create up to 120 opposing pairs to monitor. Storm limits human lines to three and ends each at the hit.

**Losses per minute.** A 60-second survival round where the first player exits at second five can cost that friend 55 seconds. Soup Sumo caps the swim at three seconds and lets you steer it. A cloud gets one aimed strike. A player can miss a lift for four seconds, yet still see who tricked them. The aim is a visible cause and an immediate next decision.

## Test 1 · Does a quiet lift exist?

I simulated 50,000 reveals at each size. Each phone independently chose one of four lifts uniformly. For each reveal I counted occupied lifts with exactly one rider and checked whether one occupied lift was strictly emptier than all the other occupied lifts. A lone occupied lift was counted as the sole minimum.

| Players | Mean number of solo lifts | One minimum load | All four evenly full |
|---:|---:|---:|---:|
| 4 | 1.68 | 20.2% | 9.3% |
| 8 | 1.06 | 58.9% | 4.0% |
| 12 | 0.51 | 69.5% | 2.2% |
| 16 | 0.21 | 74.2% | 1.4% |

At sixteen, “be alone” would usually give nobody a payoff. **Reward relative crowding.** At four, honour ties and let several solos fly. Give the overloaded lift the funniest squash. The same joke can work at both sizes for opposite reasons. Friends will coordinate and bluff, so the uniform-choice baseline is deliberately simple.

## Test 2 · Can fourth still win?

I compared two ways to carry a runaway night into Vault Rush. The leader won all five games and the order never changed. Each table row covers 12,000 simulated finals. Each thumb independently scored 0, 4, 7 or 10 with probabilities 10%, 20%, 40% and 30%. Those are test assumptions. Each launch added the crew mean. Stop together at 60 or after twelve launches, splitting a tied win equally.

| Players | Starting banks | First wins | Second | Third | Fourth | Mean launches |
|---:|---|---:|---:|---:|---:|---:|
| 4 | 15 / 10 / 5 / 0 | 59.3% | 26.9% | 10.7% | 3.1% | 6.85 |
| 4 | 10 / 8 / 7 / 5 | 35.8% | 26.9% | 21.1% | 16.2% | 7.21 |
| 16 | 15 / 10 / 5 / 0 | 79.2% | 18.0% | 2.6% | 0.2% | 7.22 |
| 16 | 10 / 8 / 7 / 5 | 46.8% | 26.0% | 18.3% | 9.0% | 7.75 |

I’d use the second spread. The leader has earned a meaningful advantage. Fourth can take the lead in one launch. Our model gives each thumb equal skill. Real crews will share timing cues, make correlated mistakes and deliberately play safe when close. That is precisely where I’d watch a live room.

**Uneven rooms matter.** I also started everyone level on 7.5 and ran 30,000 finals for each of three uneven splits with the same release probabilities. The largest crew’s win share was 19.7% with 2 / 1 / 1 / 1, 22.2% with 3 / 2 / 2 / 2 and 22.3% with 4 / 3 / 3 / 3. A mean equalises expected points, but the smaller crews have more volatile results. A race to the top can favour them. Before adding a correction I’d try a five-person night, rotate the pair each time and compare it with equal crews. Don’t sell the uneven format as competitive until tested.

## What would change my mind

1. Start with four, then five, then sixteen real phones. After a glance down, ask each person to call their number’s position. If two people repeatedly take more than two seconds, enlarge the number first and test a short matching pulse on the TV and phone. Include a colour-blind check.
2. Film one full lift reveal. Count heads up before the doors open. Try a unanimous pick and a 13 / 1 / 1 / 1 split. A landing that hides a number is a failed camera test. Test whether four friends can simply agree to spread evenly forever.
3. Run a TV in both game mode and ordinary picture mode. Add 150 ms on the phone path. Compare intended releases with the replay. If players blame the device, widen the ten window and lengthen its warning before changing the payout.
4. Put the same crew last in three rehearsed finals. Listen for them calling a plan. If they stop caring, try a tighter head start. If nobody cares about the earlier deposits, restore some of the gap. The useful measure after the trophy is how many people tap rematch without the host asking.
