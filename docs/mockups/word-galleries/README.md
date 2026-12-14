# Word galleries (mockups only)

**Signed off by Joe, 14 Dec 2026.** All eight Word games are approved as shown: round 3 for every game, plus the final round's larger docked wheel for Roundabout. This folder is the build reference; nothing here ships.

Open `index.html`. Everything is inline or in `assets/`; nothing loads from the network. Pictures are in `screenshots/word-galleries/`.

| Game | Signed-off page | Picture |
|---|---|---|
| Roundabout | `final-roundabout.html` | `final/roundabout-today-vs-final.webp` |
| Strikeout | `r3-strikeout.html` | `round-3/strikeout-today-vs-round-3.webp` |
| Swapword | `r3-swapword.html` | `round-3/swapword-today-vs-round-3.webp` |
| Forage | `r3-forage.html` | `round-3/forage-today-vs-round-3.webp` |
| Nucleus | `r3-nucleus.html` | `round-3/nucleus-today-vs-round-3.webp` |
| Slider | `r3-slider.html` | `round-3/slider-today-vs-round-3.webp` |
| Lookout | `r3-lookout.html` | `round-3/lookout-today-vs-round-3.webp` |
| Interlock | `r3-interlock.html` | `round-3/interlock-today-vs-round-3.webp` |

Each round-3 page also carries round 2's frames that round 3 kept unchanged (finishes, Roundabout's grown wheel, Nucleus' charge, Lookout's bonus line). Cryptogrid is retiring and is left out.

Version stamps the build will need (from the reviews): Strikeout `strikeoutRev` (first letters given), Forage `wordHuntRev` (letter values, the lit-board bonus, taller Hard and Expert boards, a deal proving every tile usable), Nucleus `wordsmithRev` (Charge), Lookout `wordSearchRev` (leftover letters spelling the bonus word, Expert without letter-count chips, plus a generator change). Roundabout's Expert bank must stay at 10 columns or fewer, or it needs a new `wheelRev`. Swapword, Slider and Interlock are display only.
