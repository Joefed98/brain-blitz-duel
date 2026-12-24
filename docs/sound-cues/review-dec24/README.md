# Finish and box sounds, 24 Dec 2026: takes to pick from

Plan and cost: 137 sounds, two takes each, estimated at 3,340 ElevenLabs credits of the 20,000 allowed. Made: 220 takes
of all 137 sounds for 888 credits (the price ElevenLabs lists on each take; the estimate tool quotes about three times that).

Open `index.html` in a browser to play the takes and pick. **Nothing here is wired**, and nothing is in `public/`.

## What is covered

| Sounds | Takes | For |
| --- | --- | --- |
| 5 shared | 2 each | the box arriving (fits every `<id>.box`), the count, the count landing on a win and on a loss, the Continue press |
| 24 category stings | 2 each | a win and a loss for each of 12 categories, for `<id>.finish.win` / `<id>.finish.loss` |
| 108 game wins | 2 each for 54 games, 1 each for 54 | each game's own `<id>.finish.win` |

- **12 categories, not 11:** the code has 11, with the Joulz games inside Action and Strategy; `docs/build-dec-2026/` lists
  Joulz as its own, so it has its own pair here.
- **One take only** for the Joulz, Action, Retro, Sports, Cards & Board and Strategy games and the six Number games (the
  first 54 rows after the category stings in `plan.csv`). Their first batch was refused because ElevenLabs' queue was
  full. Nothing was made or charged, and it was not sent again, because the brief says never to retry a generation call.
- **No slot yet** for the count, the two landings and the Continue press. The files use proposed names
  (`shared.box.count`, `shared.box.landWin`, `shared.box.landLoss`, `shared.box.continue`); the wiring session adds the slots.

## Levels

Each take goes through the house pipeline (`scripts/sound-batch-2/process.py`): trimmed to its attack, mono 44.1 kHz
96 kbps, true peak at -1 dBFS or under, levelled to the library's median for its length. 103 takes are within 1 dB of
that level, 84 are 1 to 6 dB under and 33 are more than 6 dB under: a sharp hit with a long quiet tail reaches the peak limit first.
The page marks those 33. Losses are levelled like wins; to make them sit lower, set the slot's `volume` when wiring.
No take has been listened to: all of this is measured.

## Files

- `index.html`: the review page. `plan.csv`: every sound, its slots and prompt. `takes.csv`: every take, its measures and
  its ElevenLabs generation id. `takes/`: the 220 levelled takes, `<sound>.take1.mp3` / `.take2.mp3`.
- `scripts/sound-finish-dec24/`: `plan.py` (the prompts), `process.py` (levelling), `page.py` (the page).
- The originals are not in the repo (house rule). They are in the ElevenLabs flow `9Pmo1Fl4yVJtLLADRL38`, by generation id.
