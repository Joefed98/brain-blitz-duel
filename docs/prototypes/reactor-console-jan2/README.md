# The Reactor: the order machine (2 January 2027)

A rough page to play, not a build. No app code, no check and no fixture is changed. **Nothing here has been tried on a phone. Joe does that.**

**[Play it](https://claude.ai/artifact/2pdMvrgw4oDZnncaTF5rT6)** (private to Joe). The switch on the card changes between **One Thumb** and **Two Hands**. "Watch the master test player" is the quickest way to see what it becomes.

![One Thumb: a first order, an order that follows another needle, Peak Demand, the Shutdown. Two Hands: two at once, a full board](screens.jpg)

## The game

A machine at the top prints paper orders on to three gauges: Heat, Power, Pressure. "Pressure 38%" puts a bracket at 38 on that gauge. **Get the needle in the bracket, then slam the rods in, and the order is done.** Every order, however odd, is still "needle in the bracket".

One fire drives all three gauges:

- **A bigger fire lifts all three needles.**
- **Pushing the fire toward a machine lifts that needle and drops the other two.**
- **One slam carries out every order whose needle is in.** One pays ×1, two pay ×2, all three pay ×5.

So the question is never "how do I set this?" but "**which of these orders can one fire meet at once?**" 70, 60 and 45 can go together. 85, 20 and 50 can't.

### The two ways to work it

Same orders, same pay.

- **One Thumb.** Hold the core and the fire grows by itself. It goes where your thumb goes. Lift your thumb and the rods slam in. The climb doesn't wait, so you have to catch the moment. Your other thumb can cool the fire if you overshoot.
- **Two Hands.** Your left thumb holds the rods back on a lever, and how far back is how big the fire is. Your right thumb pushes the fire about. Let go of the lever to slam.

### How the minute builds

| | |
| --- | --- |
| 0 s | One order at a time, with wide brackets |
| 7 s | Two standing |
| 14 s | Three. Red tickets start soon after: let one run out and you lose a lamp |
| 16 s | Orders that depend on each other: "Same as Heat", "20 over Power". That bracket moves with the other needle |
| 24 s | A second printer: two orders on every gauge, six standing. Now you choose |
| 26 s | Orders that move |
| 40 s | Peak Demand: double pay, and the fire grows faster |
| 52 s | **Shutdown.** The board clears. One last order on all three gauges, eight seconds, **one slam** |

The core has a mood too. Embers show which way it pulls the fire. It starts at 7 seconds, gets stronger, and swings hardest in the Shutdown, so a place you remember is never quite right.

### What makes it a skill

- **Seeing the set.** Six brackets, and you have to spot three that fit one fire. This is what the master is best at.
- **Landing them together.** All three needles have to arrive at the same moment.
- **Precision.** Dead centre pays half as much again.
- **Letting go of things.** A beginner does the next order. A good player does two. A master leaves an order to burn because it spoils the other three, unless it is red.

### What is dealt from the seed

Each gauge's list of orders, which are red, moving or dependent, the core's moods, and the Shutdown. Everyone gets the same lists. A quicker operator gets further down them.

### Score out of 200

Orders 150, Shutdown 30, Lamps left 20 (four each, never more than half your order points).

## Where the three ideas went

- **Hold the Fire:** it is the heart of this. The fire is the one thing you touch, and the gauges now give you a reason to push it somewhere exact.
- **Slam:** letting go to slam, and the big pay for several at once.
- **Load the Core: left out.** It was the one idea where quick sums did as well as planning, and it needs the most explaining. The fire already does what its cells did: you can't raise one without touching the others.

## The scores

Made-up players, 40 deals, medians out of 200, lowest and highest in brackets.

| | One Thumb | Two Hands |
| --- | --- | --- |
| Beginner | 45 (19–95) | 46 (21–85) |
| Good | 100 (55–122) | 97 (62–145) |
| **Master** | **172** (107–200) | **177** (94–200) |
| Good player's hands, master's judgement | 157.5 (99–197) | 164 (88–200) |

One simple rule, with the master's eyes and hands:

| Rule | One Thumb | Two Hands |
| --- | --- | --- |
| Always the oldest order | 78 (54–117) | 75.5 (40–108) |
| Always the lowest mark | 55 (37–69) | 51.5 (26–79) |
| Always the oldest two | 88 (57–142) | 81 (44–137) |
| Always the lowest two | 95 (55–135) | 96 (70–155) |
| **Always the highest two (the best rule)** | **118** (71–176) | **121** (63–178) |
| The oldest on every gauge | 86 (31–149) | 92 (45–155) |
| The lowest on every gauge | 103.5 (54–176) | 102.5 (64–143) |
| The highest on every gauge | 109.5 (57–196) | 95 (42–169) |

And with no eyes at all:

| | One Thumb | Two Hands |
| --- | --- | --- |
| Master's touches from deal 1, by heart, on 40 other deals | 22 (3–55) | 33.5 (16–72) |
| Hold, let go, hold, let go | 12.5 (3–44) | 20 (7–66) |
| Hands off | 0 | 0 |

- **Judgement is what pays.** Give the good player the master's judgement and nothing else, and they go from 100 to 157.5.
- **The best single rule is over 50 points short of the master.** On today's Reactor one rule scored 152. These rules are also given a lot: each finds the perfect spot for its orders every time.
- **The last 20 seconds are worth about 60% of the master's score**, counting the Shutdown and lamps.
- They are scripts. Treat the gaps as a guide, not a promise.

Every deal's score is in `scores-one.json`, `scores-two.json` and `scores-four.json`.

### What the measuring changed

- **Any three orders used to fit one fire,** so "the lowest on every gauge" tied with the master. Now a push moves the needles less, and some orders really do rule each other out.
- **A "limit" order that lowered the red line** made things worse. It stopped full boards, which is where judgement pays. It is out.
- **Four Rods, tried and dropped.** Four gauges climbed by themselves and you held some back, much like today's layout. The rule "hold two, go on the third" scored 142 and the master 137.5. That is today's problem again. It is not on the page; the code is in `src/four.js`.

## Which I prefer

**One Thumb.** You can learn it in one sentence, it works with one hand, and the climb you can't stop is where the excitement is. Two Hands feels more like a control room and gives more control, but more control means less suspense, and it always needs both hands. The scores don't separate them, so your thumb decides.

## As a live match

**One order machine, two operators.** You each have your own core, but the same orders stand in front of both of you, and the first to slam takes them.

- You see the other player's needles as faint marks on your own gauges. You have two needles in and are waiting for the third. They are one second from taking one of them. Do you slam now for ×2 or wait for ×5?
- A full board throws a gust at the other player's fire.
- A red ticket that nobody does costs you both a lamp, so each of you waits for the other to deal with it.
- The Shutdown is the same order for both. Closest wins it.

This needs the live server. Nothing of it is on the page.

## What I am unsure of

- **The feel.** Whether the fire follows your thumb well, and whether the needles climb at the right speed, only a phone can say.
- **Six brackets at once.** The master compares every set in a fifth of a second. A person may only ever see pairs, and then the top scores are out of reach. If it is too much, the second printer should start later.
- **Your eyes and your thumb are in different places.** You watch the gauges and push the fire below them. I think that is the skill, but it may feel like rubbing your tummy and patting your head.
- **Ten seconds.** The first orders come with a prompt ("Hold the core", "Push the fire", "It's in: let go!"). I can't test whether that is enough.
- **Small phones.** At 375×667 the gauges are short and the later brackets are only a few millimetres tall.
- **Luck of the deal.** The same master scored from 107 to 200 on One Thumb. Some deals simply offer more full boards.
- **The Shutdown.** One slam may feel cruel rather than thrilling. Good players get most of it.
- **Lamps hardly matter to a good player.** No made-up player ever lost all five. It may need more danger.
- **The colours.** Red means Heat, a red ticket and "too hot". It may confuse.
- **Two Hands** has the lever on the left only.

## Before a build

- The sim in whole numbers, so the server can replay it. It uses ordinary decimals now. There is only one fire with a place and a size, so this is a much smaller job than Hold the Fire.
- Proof that 200 can be reached on every deal. It was reached on some deals here, not shown for all.
- Fairer deals, the four levels, and scoring on the arcade standard.

## How this was checked

- The made-up players above.
- `src/play-test.cjs` opened the page in Chromium at 390×844 and 375×667 and played both ways with real multi-touch events: hold, push, cool with a second finger, lever, let go, score card. All 23 lines pass, with no page errors.
- None of the repo's own checks were run, since no code they read has changed.

## Files

`index.html` is the built page. In `src/`, with the shared look and kit read from `../reactor-jan1/src/`:

- `orders.js` the order machine, `one.js` the reactor and its players (both ways), `draw.js` everything seen and heard, `four.js` the dropped idea
- `node build.cjs` builds the page
- `node players.cjs [one|two|four] [deals] [--json]` runs the made-up players (40 deals take under a minute)
- `node play-test.cjs` plays the built page by touch
