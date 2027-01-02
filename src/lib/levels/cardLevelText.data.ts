/**
 * The Cards & Board levels' words (the overhaul's stage 3, 15 Nov 2026), written by scripts/cards-level-text.ts (do not
 * edit by hand): for each game and level, its goal, what changes (shown under HOW), the intro's SCORE line and the "?"
 * help's SCORE text (from the level's own spec). Plain data, so the phone loads no game code for it.
 */
export interface CardLevelText {
  goal: string;
  how: readonly string[];
  intro: string;
  score: string;
}

export const CARD_LEVEL_TEXT: Readonly<Record<string, Readonly<Record<"easy" | "hard" | "expert", CardLevelText>>>> = {
  "freecell": {
    "easy": {
      "goal": "Get all 28 cards home in few moves, in two minutes.",
      "how": [
        "28 cards (Ace to 7), 5 free cells.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 28 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 28 for all of it, up to 90. Efficiency: for a finish: all of it in up to a quarter more moves than the deal’s par, falling to nothing at one and a half times par, up to 40. Speed: for a finish: all of it within 15 s, falling to nothing at 60 s, up to 70. Total 200."
    },
    "hard": {
      "goal": "Get all 40 cards home in few moves, in two minutes.",
      "how": [
        "40 cards (Ace to 10), 4 free cells.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 40 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 40 for all of it, up to 90. Efficiency: for a finish: all of it in up to a quarter more moves than the deal’s par, falling to nothing at one and a half times par, up to 40. Speed: for a finish: all of it within 36 s, falling to nothing at 85 s, up to 70. Total 200."
    },
    "expert": {
      "goal": "Get all 44 cards home in few moves, in two minutes.",
      "how": [
        "44 cards (Ace to Jack), 2 free cells.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 44 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 44 for all of it, up to 90. Efficiency: for a finish: all of it in up to a quarter more moves than the deal’s par, falling to nothing at one and a half times par, up to 40. Speed: for a finish: all of it within 42 s, falling to nothing at 112 s, up to 70. Total 200."
    }
  },
  "mahjong": {
    "easy": {
      "goal": "Lift both bridges and clear all 48 tiles in 110 seconds.",
      "how": [
        "All four gold-capped tiles are free from the start: lift the bridge whose tiles you can match.",
        "2 faces appear four times, so pick which pair to take carefully.",
        "Hints are free: the Hint button lights one good pair, and it lights by itself after 8 s without a pair."
      ],
      "intro": "Lift both bridges and clear all 48 tiles, with a big bonus for speed. Up to 200.",
      "score": "Pairs: clear the 24 pairs, 6 each, up to 144. Speed: clear the board within 50 s for all of it, falling to 0 at the 110 s buzzer, up to 56. Total 200."
    },
    "hard": {
      "goal": "Lift both bridges and clear all 48 tiles in 75 seconds.",
      "how": [
        "All four gold-capped tiles have something in their way, so choose which bridge to dig for first.",
        "7 faces appear four times, so pick which pair to take carefully.",
        "No hints. Undo and Reset are free."
      ],
      "intro": "Lift both bridges and clear all 48 tiles, with a big bonus for speed. Up to 200.",
      "score": "Pairs: clear the 24 pairs, 6 each, up to 144. Speed: clear the board within 48 s for all of it, falling to 0 at the 75 s buzzer, up to 56. Total 200."
    },
    "expert": {
      "goal": "Lift both bridges and clear all 48 tiles in 65 seconds.",
      "how": [
        "The gold-capped tiles are buried deepest, and lifting the wrong bridge first can leave you stuck until you undo.",
        "9 faces appear four times, so pick which pair to take carefully.",
        "No hints. Undo and Reset are free."
      ],
      "intro": "Lift both bridges and clear all 48 tiles, with a big bonus for speed. Up to 200.",
      "score": "Pairs: clear the 24 pairs, 6 each, up to 144. Speed: clear the board within 46 s for all of it, falling to 0 at the 65 s buzzer, up to 56. Total 200."
    }
  },
  "tripeaks": {
    "easy": {
      "goal": "Clear the three peaks, one up or down from the discard, in 90 seconds.",
      "how": [
        "90 seconds and 23 stock cards; runs pay from the third card.",
        "Playable cards glow; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 4 for each of the first 15 peak cards; a parked card counts once you play it, up to 60. Long runs: from the fifth card of a run each card pays 3 more than the last, up to 21 (on Easy from the third card, up to 9), up to 80. Stock target: clear all 28 within the deal’s stock target for all of it, 8 off for each draw over, up to 60. Total 200."
    },
    "hard": {
      "goal": "Clear the three peaks, one up or down from the discard, in 55 seconds.",
      "how": [
        "55 seconds and 18 stock cards; runs pay from the fifth card.",
        "No glow: find the playable cards yourself; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 4 for each of the first 15 peak cards; a parked card counts once you play it, up to 60. Long runs: from the fifth card of a run each card pays 3 more than the last, up to 21 (on Easy from the third card, up to 9), up to 80. Stock target: clear all 28 within the deal’s stock target for all of it, 8 off for each draw over, up to 60. Total 200."
    },
    "expert": {
      "goal": "Clear the three peaks, one up or down from the discard, in 40 seconds.",
      "how": [
        "40 seconds and 14 stock cards; runs pay from the fifth card.",
        "No glow: find the playable cards yourself; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 4 for each of the first 15 peak cards; a parked card counts once you play it, up to 60. Long runs: from the fifth card of a run each card pays 3 more than the last, up to 21 (on Easy from the third card, up to 9), up to 80. Stock target: clear all 28 within the deal’s stock target for all of it, 8 off for each draw over, up to 60. Total 200."
    }
  },
  "fivehands": {
    "easy": {
      "goal": "Draft five poker hands, then pick a column, in 120 seconds.",
      "how": [
        "120 seconds for your 20 cards and the column; decks where good hands come readily.",
        "Take up a card and the squares that suit it best are marked."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Finishing quickly adds more. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50); all of it at 200 hand points, up to 150. Speed: name your column within 30 s for all of it, falling to nothing at 75 s, times your share of the 200 hand points, up to 50. Total 200."
    },
    "hard": {
      "goal": "Draft five poker hands, then pick a column, in 75 seconds.",
      "how": [
        "75 seconds for your 20 cards and the column; decks whose cards pull between hands.",
        "No squares are marked; the hands are worth the same as on Normal."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Finishing quickly adds more. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50); all of it at 200 hand points, up to 150. Speed: name your column within 30 s for all of it, falling to nothing at 75 s, times your share of the 200 hand points, up to 50. Total 200."
    },
    "expert": {
      "goal": "Draft five poker hands, then pick a column, in 60 seconds.",
      "how": [
        "60 seconds for your 20 cards and the column; decks that ask you to give hands up.",
        "No squares are marked; the hands are worth the same as on Normal."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Finishing quickly adds more. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50); all of it at 200 hand points, up to 150. Speed: name your column within 30 s for all of it, falling to nothing at 75 s, times your share of the 200 hand points, up to 50. Total 200."
    }
  },
  "pyramid": {
    "easy": {
      "goal": "Clear the pyramid in pairs that add to 13.",
      "how": [
        "6 rows: 21 cards, 31 in the stock; 3 passes through it; 1 or 3 Kings in the pyramid.",
        "A picked card's partners glow.",
        "Hints are free: the Hint button lights one good move, and it lights by itself after 8 s without a move."
      ],
      "intro": "Clear the 6-row pyramid in pairs to 13; bonuses for a clear and speed. Up to 200.",
      "score": "Pyramid cards: remove the 21 pyramid cards, each worth the same, up to 140. Cleared: remove all 21, up to 15. Speed: clear it within 20 s for all of it, falling to 0 at the buzzer, up to 25. Pyramid pairs: pairs made of two pyramid cards, all of it at 9, up to 20. Total 200."
    },
    "hard": {
      "goal": "Clear the pyramid in pairs that add to 13.",
      "how": [
        "8 rows: 36 cards, 16 in the stock; one pass through it; 2 or 4 Kings in the pyramid.",
        "No glow and no hints: find each card's partner yourself."
      ],
      "intro": "Clear the 8-row pyramid in pairs to 13; bonuses for a clear and speed. Up to 200.",
      "score": "Pyramid cards: remove the 36 pyramid cards, each worth the same, up to 140. Cleared: remove all 36, up to 15. Speed: clear it within 35 s for all of it, falling to 0 at the buzzer, up to 25. Pyramid pairs: pairs made of two pyramid cards, all of it at 16, up to 20. Total 200."
    },
    "expert": {
      "goal": "Clear the pyramid in pairs that add to 13.",
      "how": [
        "9 rows: 45 cards, 7 in the stock; one pass through it; 3 Kings in the pyramid.",
        "No glow and no hints: find each card's partner yourself."
      ],
      "intro": "Clear the 9-row pyramid in pairs to 13; bonuses for a clear and speed. Up to 200.",
      "score": "Pyramid cards: remove the 45 pyramid cards, each worth the same, up to 140. Cleared: remove all 45, up to 15. Speed: clear it within 42 s for all of it, falling to 0 at the buzzer, up to 25. Pyramid pairs: pairs made of two pyramid cards, all of it at 21, up to 20. Total 200."
    }
  }
};
