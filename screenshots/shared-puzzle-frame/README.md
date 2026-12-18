# Puzzle frame comparison

The shared frame now leaves the category background visible right up to each game’s own artwork. The measured tray stays mounted for board finishes. The correction lives in `src/polish-layout/game-frame.css`. Keep this rule central when bringing in #730–735. Category owners retain all board, card, tile and control styles.

Each pair shows the same practice board in Chromium with the original tray rule enabled on the left and the central rule on the right. Open an image for the full viewport. The win and loss pictures use the app’s development finish trigger on that board. They exercise visual effects without simulating a completed round or changing a score. Clocks and live animations can advance slightly between captures.

**Quick comparisons** &nbsp; [390 × 844 play](390x844play.png) · [390 × 844 finishes](390x844finishes.png) · [375 × 667 play](375x667play.png) · [375 × 667 finishes](375x667finishes.png)

Number already suppressed the shared gradient and shadow on Kakuro. Word can hide the tray with its figure layout. The near-identical pairs are intentional. Word’s later head `caa21f49e8af2035903f2c4031fd0db7d4f8e70d` has identical application source to the one captured.

| Category | Sample | Branch snapshot |
|---|---|---|
| [Logic](#logic) | Box Six | #730 · `9fa2607c83f84a486ffaf0ad9ef96becd06316f4` |
| [Pattern](#pattern) | Chroma Lines | #731 · `e3ea9982f21dec948d32d1cda51e16342000ff12` |
| [Attention](#attention) | Labyrinth | #732 · `14dff36caeb6a18f97cdedc6fed0b11972988c3f` |
| [Number](#number) | Kakuro | #733 · `f6a5898b1f03458f649a6573bc17a545af4467d2` |
| [Speed](#speed) | Ascend | #734 · `22264e54b6a13dce1bf065c82b5e037775424690` |
| [Word](#word) | Lookout | #735 · `861ac0f1b2e48884dbba3d22549eb570fc6f8773` |

The browser compared measured boxes and centre hit targets across both CSS states. The transparent tray has no gradient, border, rounding or shadow and ignores pointer events. Repeat these checks on the final integrated heads after handover.

## Logic

### 390 × 844 · Play

Before | After
---|---
![Logic play before](730-sudoku-390x844-play-before.png) | ![Logic play after](730-sudoku-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Logic win before](730-sudoku-390x844-win-before.png) | ![Logic win after](730-sudoku-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Logic loss before](730-sudoku-390x844-loss-before.png) | ![Logic loss after](730-sudoku-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Logic play before](730-sudoku-375x667-play-before.png) | ![Logic play after](730-sudoku-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Logic win before](730-sudoku-375x667-win-before.png) | ![Logic win after](730-sudoku-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Logic loss before](730-sudoku-375x667-loss-before.png) | ![Logic loss after](730-sudoku-375x667-loss-after.png)

## Pattern

### 390 × 844 · Play

Before | After
---|---
![Pattern play before](731-flow-390x844-play-before.png) | ![Pattern play after](731-flow-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Pattern win before](731-flow-390x844-win-before.png) | ![Pattern win after](731-flow-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Pattern loss before](731-flow-390x844-loss-before.png) | ![Pattern loss after](731-flow-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Pattern play before](731-flow-375x667-play-before.png) | ![Pattern play after](731-flow-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Pattern win before](731-flow-375x667-win-before.png) | ![Pattern win after](731-flow-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Pattern loss before](731-flow-375x667-loss-before.png) | ![Pattern loss after](731-flow-375x667-loss-after.png)

## Attention

### 390 × 844 · Play

Before | After
---|---
![Attention play before](732-maze-390x844-play-before.png) | ![Attention play after](732-maze-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Attention win before](732-maze-390x844-win-before.png) | ![Attention win after](732-maze-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Attention loss before](732-maze-390x844-loss-before.png) | ![Attention loss after](732-maze-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Attention play before](732-maze-375x667-play-before.png) | ![Attention play after](732-maze-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Attention win before](732-maze-375x667-win-before.png) | ![Attention win after](732-maze-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Attention loss before](732-maze-375x667-loss-before.png) | ![Attention loss after](732-maze-375x667-loss-after.png)

## Number

### 390 × 844 · Play

Before | After
---|---
![Number play before](733-kakuro-390x844-play-before.png) | ![Number play after](733-kakuro-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Number win before](733-kakuro-390x844-win-before.png) | ![Number win after](733-kakuro-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Number loss before](733-kakuro-390x844-loss-before.png) | ![Number loss after](733-kakuro-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Number play before](733-kakuro-375x667-play-before.png) | ![Number play after](733-kakuro-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Number win before](733-kakuro-375x667-win-before.png) | ![Number win after](733-kakuro-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Number loss before](733-kakuro-375x667-loss-before.png) | ![Number loss after](733-kakuro-375x667-loss-after.png)

## Speed

### 390 × 844 · Play

Before | After
---|---
![Speed play before](734-numhunt-390x844-play-before.png) | ![Speed play after](734-numhunt-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Speed win before](734-numhunt-390x844-win-before.png) | ![Speed win after](734-numhunt-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Speed loss before](734-numhunt-390x844-loss-before.png) | ![Speed loss after](734-numhunt-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Speed play before](734-numhunt-375x667-play-before.png) | ![Speed play after](734-numhunt-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Speed win before](734-numhunt-375x667-win-before.png) | ![Speed win after](734-numhunt-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Speed loss before](734-numhunt-375x667-loss-before.png) | ![Speed loss after](734-numhunt-375x667-loss-after.png)

## Word

### 390 × 844 · Play

Before | After
---|---
![Word play before](735-wordsearch-390x844-play-before.png) | ![Word play after](735-wordsearch-390x844-play-after.png)

### 390 × 844 · Win

Before | After
---|---
![Word win before](735-wordsearch-390x844-win-before.png) | ![Word win after](735-wordsearch-390x844-win-after.png)

### 390 × 844 · Loss

Before | After
---|---
![Word loss before](735-wordsearch-390x844-loss-before.png) | ![Word loss after](735-wordsearch-390x844-loss-after.png)

### 375 × 667 · Play

Before | After
---|---
![Word play before](735-wordsearch-375x667-play-before.png) | ![Word play after](735-wordsearch-375x667-play-after.png)

### 375 × 667 · Win

Before | After
---|---
![Word win before](735-wordsearch-375x667-win-before.png) | ![Word win after](735-wordsearch-375x667-win-after.png)

### 375 × 667 · Loss

Before | After
---|---
![Word loss before](735-wordsearch-375x667-loss-before.png) | ![Word loss after](735-wordsearch-375x667-loss-after.png)
