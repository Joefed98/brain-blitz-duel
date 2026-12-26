# New game mockups, second five

Mockups only, for Joe to choose from. No app code, no game registered, never to be merged.

- **The gallery**: `index.html` (or on a phone: https://claude.ai/artifact/HcvsJd82VcPEFxib8gJvqC). Five games in order of confidence: One More Flip, Who Blows First, Solar Surf, One Match, Knock One Out. Each has a six-frame storyboard with the thumb under each frame, the design page, the look, and an honest note.
- **The rough playable page**: `play/index.html`. All five controls in plain shapes, four levels each. `#flip`, `#bombs`, `#surf`, `#match` and `#words` open a game straight away. On a phone: https://claude.ai/artifact/NJ7ebXE1ea8EF5tAWnncNE.

The pitches are numbers 34, 6, 33, 36 and 26 in `docs/design/new-games-dec26/README.md` on `claude/new-game-ideas-dec26`.

## What is known and what is not

- **Nobody has played these.** The scores in the gallery come from programs that play like a beginner, a good player and a great one, 100 deals a level. They show that skill counts. They cannot show that a game is fun.
- **Reaching 200.** The best test player reached 200 on all 100 deals at every level in One More Flip, Who Blows First, One Match and Knock One Out. In **Solar Surf it did not**: 65, 86, 71 and 19 of 100, from Easy to Expert (lowest 193, 180, 160 and 96). That needs settling before any build.
- **One Match and Knock One Out**: their test players are given a hit rate and a vocabulary, so their scores are weaker evidence than the others.
- **One More Flip** runs 53 to 58 seconds, just under the 60 to 90 asked for.
- **Solar Surf** is drawn from the side in the pictures and flat, straight on, in the rough page. The rules are the same.
- The rough page uses ordinary floating-point maths. A real build would need the arcade engine’s whole-number physics, a version stamp and the server replay.
- The names have not been searched. The word list is the open one the app already uses (SCOWL), and the licence question is still open.

## How the pictures are made

Everything is built from code: no generated pictures. The rider and surfer are the signed Captain Joulz.

1. `source/states.cjs` plays fixed deals by the real rules and saves the moments the pictures show, so every number on a screen is true.
2. `source/base.py` is the shared kit; `flip.py`, `bombs.py`, `surf.py`, `match.py`, `words.py` and `boxes.py` render the scenes and the performance boxes in Blender. `movesb.py` holds the Captain’s poses.
3. `finish.py` grades them, `screens.cjs` adds the header, numbers and thumb marks in Chromium, and `pack.py` shrinks them into `frames/`.
4. `gallery.py` holds all the words and writes `index.html`.

`base.py` and `movesb.py` use the Captain’s rig and Blender’s Python module, which are not in this folder: set `RIG`, `SCULPT_CACHE`, `OUT`, `FONT`, `FONT2` and `STATES`. `DRAFT=1` renders quick half-size versions.
