# Finish and box sounds, 24 Dec 2026: takes to pick from

Joe's picks of 25 Dec (`picks-2026-12-25.txt`, then `picks-round4.txt`, his words) are in the app on this branch: `docs/sound-cues/round-end.md`, wired by
`scripts/sound-finish-dec24/wire.py`, which writes `wired.json` (what plays in each game). Nothing is waiting for a pick.
`sound-manifest-check` rejects audio outside `public/`, so it is expected to fail on this branch because of this folder; no
exemption is being added.

## Round 4: the sounds Joe turned down

13 sounds, three takes each, written from his notes (`scripts/sound-finish-dec24/round4.py`; `round4/`, `round4.csv`): the Logic
and Strategy win stings, the Retro, Action and Strategy loss stings, and eight game finishes. Joe
picked from all 13 ("Much better", `picks-round4.txt`) and they are in the app: the Retro and Strategy losses use all three
takes, shared over their games, the rest the one he chose. Skid's first wording came back all ice crack, so it was written again.

- **Credits:** 118.5 for Round 4, 3,250.5 in all of the 20,000 allowed, by listed prices.

## Round 3: the sounds of each category and each game

Two kinds of sound, prompted two ways (`scripts/sound-finish-dec24/round3.py`), three takes each, prompt under each:

- **Category stings** (a win and a loss for each of 12 categories) are rewards, written from what the moment means to the
  player, in the category's character, in C major. A take that came back in another key is moved to C by up to two
  semitones (`moved` in `round3.csv`).
- **Game finishes** (a win and a loss for each of the 108 games) are the event in the game's signed finish, made for a game
  and not a film. 56 games keep their first-round win and nothing was spent on those, so Round 3 has 52 wins and 108 losses.
- **One loss sound a game.** A game has one `<id>.finish.loss` slot for all its ways to lose, so its prompt is what its
  loss pictures share.
- **Levels:** the house pipeline, at the library's level for the length; a loss is 3 dB softer on purpose. `round3.csv` has
  each take's measures. Of the 552 takes, 383 are within 1 dB of their level, 168 are 1 to 3 dB under and one is 6.8 dB
  under (`sudoku.finish.loss` take 3). They are measured, not listened to.
- **Weak takes:** 36 of the 552 measure very short, bassy, off key, cut off or quiet; the page says so under each. Every
  sound has at least two takes without a fault but four losses: `bullseye`, `freekick` and `fences` have none, `tripeaks` one.
- **Second wordings:** 21 sounds whose first takes measured badly have a reworded prompt (`AGAIN` in `round3.py`); each
  take shows the prompt it came from. ElevenLabs' daily limit stopped the last batches of extra takes.
- **Credits:** 1,612 for Round 3 (687 takes made, 552 kept), 3,132 in all of the 20,000 allowed, by listed prices.

## The first round, sorted

- **Kept:** the game wins whose prompt is the event in the signed finish and that sit within 3 dB of the library's level
  (`KEPT` in `round3.py`), in their own group with Hover's first as the measure of what good is.
- **Old:** the box and count sounds and the category stings made the literal way, the wins of the 52 games whose first
  prompt was not the signed event or whose takes were too quiet, and the one weak take of 12 kept games.

## Round 2: the proof round

Joe listened to a sample of Round 1 and its prompts were wrong: they described the object on screen, which gives film
foley. Round 2 writes each prompt from what the moment means to the player, as game reward audio. It covers the eight
sounds players hear most, three takes each, with the prompt under each: `round2/`, `round2.csv`. Joe approved all eight.

- **Credits:** 164 for Round 2 (88 takes made, 24 kept), 1,520 in all of the 20,000 allowed, by ElevenLabs' listed prices.
- **Key:** C major, where the game's own reward sounds sit (correct, complete, the count ding, the victory sting).
- **Wordings:** A and B came first. C and D were written after measuring them: the count did not climb, the loss sat too low
  for a phone, the prizes wanted more sparkle and Continue had no clear note.
- **Count-up:** takes 1 and 2 are a rising run played twice, to fill the box's 700 ms count; take 3 is one pluck stepped up
  two octaves by the pipeline's own pitch shift.
- **Levels:** at the library's level for their length, within 0.2 dB. The loss is set 3 dB softer on purpose.
- **Lengths:** the win box 1.3 to 1.4 s, 200 1.2 to 1.4 s, everything else about 1 s or less.
- **Not made:** a landing of its own for 150.

## Round 1

274 takes, two for each of 137 sounds. 335 were made in all, for 1,356 ElevenLabs credits of the 20,000 allowed (the
price ElevenLabs lists on each take); 61 were dropped (see Levels).

## Open the page

```bash
git clone --depth 1 --filter=blob:none --sparse --branch claude/finish-sounds-dec24 https://github.com/Joefed98/brain-blitz-duel.git ~/joulz-sound-review
```

```bash
git -C ~/joulz-sound-review sparse-checkout set docs/sound-cues/review-dec24
```

On a Mac:

```bash
open ~/joulz-sound-review/docs/sound-cues/review-dec24/index.html
```

On Windows, in the Ubuntu (WSL) terminal:

```bash
explorer.exe "$(wslpath -w ~/joulz-sound-review/docs/sound-cues/review-dec24/index.html)"
```

## What is covered

| Sounds | Takes | For |
| --- | --- | --- |
| 5 shared | 2 each | the box arriving (fits every `<id>.box`), the count, the count landing on a win and on a loss, the Continue press |
| 24 category stings | 2 each | a win and a loss for each of 12 categories, for `<id>.finish.win` / `<id>.finish.loss` |
| 108 game wins | 2 each | each game's own `<id>.finish.win` |

- **12 categories, not 11:** the code has 11, with the Joulz games inside Action and Strategy; `docs/build-dec-2026/` lists
  Joulz as its own, so it has its own pair here.
- **No slot yet** for the count, the two landings and the Continue press. The files use proposed names
  (`shared.box.count`, `shared.box.landWin`, `shared.box.landLoss`, `shared.box.continue`). These first-round files are retired;
  Round 2's play in the app under `docs/sound-cues/round-end.md`'s names.

## Levels

Each take goes through the house pipeline (`scripts/sound-batch-2/process.py`): trimmed to its attack, mono 44.1 kHz
96 kbps, true peak at -1 dBFS or under, levelled to the library's median for its length. 172 takes are within 1 dB of
that level, 50 are 1 to 3 dB under, 52 are 3 to 6 dB under and none is more than 6 dB under. A sharp hit with a long quiet
tail reaches the peak limit first, so the 42 takes that came out more than 6 dB under were made again from a fuller
prompt; the re-makes kept are all within 1.3 dB. One take that was only a 0.3 s blip was replaced too. `dropped.csv` lists
the 61 takes left out: those 43, and 18 re-makes that were still quiet or not needed.
Losses are levelled like wins; to make them sit lower, set the slot's `volume` when wiring.
Joe has heard a sample of Round 1. The levels, keys and lengths here are measured, not judged by ear.

## Files

- `index.html`: the review page. `plan.csv`: every sound, its slots, its prompt and any re-make prompts. `takes.csv`: every take, its measures and
  its ElevenLabs generation id. `dropped.csv`: the same for the takes left out. `takes/`: the 274 levelled takes, `<sound>.take1.mp3` / `.take2.mp3`.
- `round3/`: the Round 3 takes. `round3.csv`: their prompts, measures and generation ids.
- `round2/`: the 24 Round 2 takes. `round2.csv`: their prompts, measures and generation ids.
- `scripts/sound-finish-dec24/`: `round3.py` and `round2.py` (each round's prompts and levelling), `plan.py` (the prompts), `process.py` (levelling), `page.py` (the page).
- The originals are not in the repo (house rule). They are in the ElevenLabs flow `9Pmo1Fl4yVJtLLADRL38`, by generation id.
