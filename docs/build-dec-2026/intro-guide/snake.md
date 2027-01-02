# Meteor (`snake`)

Arcade · Retro · 60 s clock · Easy, Normal, Hard, Expert · written for `snakeRev` 19 (the rush), 1 January 2027

## 1. How to play

The words players read are in the app: `src/lib/duel/instructions.ts`, `snake`. They were written with the rush and nothing in them
changes here. The numbers behind them are in `docs/arcade-standard/snake.md`.

## 2. Intro demo

Normal deal, 17.8 s, then loops. One unbroken flight, so the demo itself moves as the game does.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | Two swipes, down then left, and the comet reaches its first star | Swipe to turn | 3.5 |
| 2. Lanes | Up one lane and along another, one star and off the edge to the next | Lanes are twice as fast | 2.7 |
| 3. Gold | The gold star and the sure one are both out. It takes the gold in time, then the sure one and the next | Gold goes soon. Is it worth it? | 3.3 |
| 4. Skim | Past its own old tail, then close down a wall of rocks and through the gap between two more, in a burst | Skim a rock or your tail for speed | 4.2 |
| 5. Wormhole | Into a wormhole and out of its twin, right beside the next star | In one, out of its twin | 1.9 |
| 6. Tail | Round into its own tail. It stops for 1 s, the shield goes and the tail is halved | Your tail grows. Don't hit it | 2.3 |

**Recorded:** `scripts/fixtures/staged-demos/snake.json`, by `scripts/staged-demos/games/snake.ts`. It replaces the `snakeRev` 18 demo of the
loops. It reaches players when it is saved (`SAVE.md`).

## 3. Rules page lines (`docs/gameplay/games/snake.md`)

None.

## For Joe

Nothing.
