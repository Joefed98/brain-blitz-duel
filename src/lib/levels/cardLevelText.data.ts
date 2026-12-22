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
      "goal": "Get all 32 cards home in few moves, in two minutes.",
      "how": [
        "32 cards (Ace to 8), 5 free cells.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 32 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 32 for all of it, up to 130. Efficiency: for a finish: all of it in the deal’s fewest moves (par) or under, falling to nothing at one and a half times par, up to 50. Speed: for a finish: all of it within 60 s, falling to nothing at the buzzer, up to 20. Total 200."
    },
    "hard": {
      "goal": "Get all 40 cards home in few moves, in two minutes.",
      "how": [
        "40 cards (Ace to 10), 3 free cells.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 40 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 40 for all of it, up to 130. Efficiency: for a finish: all of it in the deal’s fewest moves (par) or under, falling to nothing at one and a half times par, up to 50. Speed: for a finish: all of it within 33 s, falling to nothing at the buzzer, up to 20. Total 200."
    },
    "expert": {
      "goal": "Get all 48 cards home in few moves, in two minutes.",
      "how": [
        "48 cards (Ace to Queen), 2 free cells, only the deals solved in 38 moves or fewer.",
        "Undo and Reset cost one move each, as often as you like."
      ],
      "intro": "Move all 48 cards home; bonuses for few moves and speed. Up to 200.",
      "score": "Cards home: every card home scores; all 48 for all of it, up to 130. Efficiency: for a finish: all of it in the deal’s fewest moves (par) or under, falling to nothing at one and a half times par, up to 50. Speed: for a finish: all of it within 40 s, falling to nothing at the buzzer, up to 20. Total 200."
    }
  },
  "mahjong": {
    "easy": {
      "goal": "Clear all 56 tiles in pairs.",
      "how": [
        "56 tiles in 4 layers; 2 faces appear four times, so pick which pair to take carefully.",
        "A shuffle costs 2.",
        "Hints are free: the Hint button lights one good move, and it lights by itself after 8 s without a move."
      ],
      "intro": "Clear pairs of the 56 tiles; bonuses for no shuffles and speed. Up to 200.",
      "score": "Pairs: clear the 28 pairs, each worth the same, up to 150. No shuffles: the same again for each pair, all of it lost on your first shuffle; each shuffle costs 2, up to 20. Speed: clear the board within 70 s for all of it, falling to 0 at the buzzer, up to 30. Total 200."
    },
    "hard": {
      "goal": "Clear all 80 tiles in pairs.",
      "how": [
        "80 tiles in 5 layers; 18 faces appear four times, so pick which pair to take carefully.",
        "A shuffle costs 10."
      ],
      "intro": "Clear pairs of the 80 tiles; bonuses for no shuffles and speed. Up to 200.",
      "score": "Pairs: clear the 40 pairs, each worth the same, up to 150. No shuffles: the same again for each pair, all of it lost on your first shuffle; each shuffle costs 10, up to 20. Speed: clear the board within 79 s for all of it, falling to 0 at the buzzer, up to 30. Total 200."
    },
    "expert": {
      "goal": "Clear all 88 tiles in pairs in 110 seconds.",
      "how": [
        "88 tiles in 6 layers; 22 faces appear four times, so pick which pair to take carefully.",
        "A shuffle costs 15."
      ],
      "intro": "Clear pairs of the 88 tiles; bonuses for no shuffles and speed. Up to 200.",
      "score": "Pairs: clear the 44 pairs, each worth the same, up to 150. No shuffles: the same again for each pair, all of it lost on your first shuffle; each shuffle costs 15, up to 20. Speed: clear the board within 100 s for all of it, falling to 0 at the buzzer, up to 30. Total 200."
    }
  },
  "tripeaks": {
    "easy": {
      "goal": "Clear the three peaks, one up or down from the discard, in 90 seconds.",
      "how": [
        "90 seconds and 23 stock cards; the easiest deals.",
        "Playable cards glow; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 5 for each of the 28 peak cards; a parked card counts once you play it, up to 140. Longest run: 3 for each card in your longest run, up to ten, up to 30. Stock par: clear all 28 in the deal’s stock par or fewer draws for all of it, 3 off for each draw over, up to 30. Total 200."
    },
    "hard": {
      "goal": "Clear the three peaks, one up or down from the discard, in 45 seconds.",
      "how": [
        "45 seconds and 18 stock cards; deals with fewer ways through.",
        "No glow: find the playable cards yourself; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 5 for each of the 28 peak cards; a parked card counts once you play it, up to 140. Longest run: 3 for each card in your longest run, up to ten, up to 30. Stock par: clear all 28 in the deal’s stock par or fewer draws for all of it, 3 off for each draw over, up to 30. Total 200."
    },
    "expert": {
      "goal": "Clear the three peaks, one up or down from the discard, in 32 seconds.",
      "how": [
        "32 seconds and 14 stock cards; the deals with the fewest ways through.",
        "No glow: find the playable cards yourself; an Ace goes with a King and a Two.",
        "Park one card a game: your run carries on, and you play it back like any other card."
      ],
      "intro": "Clear the peaks in long runs, with few stock cards. Up to 200.",
      "score": "Cards cleared: 5 for each of the 28 peak cards; a parked card counts once you play it, up to 140. Longest run: 3 for each card in your longest run, up to ten, up to 30. Stock par: clear all 28 in the deal’s stock par or fewer draws for all of it, 3 off for each draw over, up to 30. Total 200."
    }
  },
  "fivehands": {
    "easy": {
      "goal": "Draft five poker hands, then pick a column, in 120 seconds.",
      "how": [
        "120 seconds for your 20 cards and the column; decks where good hands come readily.",
        "Take up a card and the squares that suit it best are marked."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50), up to 200. Total 200."
    },
    "hard": {
      "goal": "Draft five poker hands, then pick a column, in 75 seconds.",
      "how": [
        "75 seconds for your 20 cards and the column; decks whose cards pull between hands.",
        "No squares are marked; the hands are worth the same as on Normal."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50), up to 200. Total 200."
    },
    "expert": {
      "goal": "Draft five poker hands, then pick a column, in 60 seconds.",
      "how": [
        "60 seconds for your 20 cards and the column; decks that ask you to give hands up.",
        "No squares are marked; the hands are worth the same as on Normal."
      ],
      "intro": "Make poker hands in five rows, then pick a column. Up to 200.",
      "score": "Hand points: your five rows’ hands plus the column you pick, complete hands only (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50), up to 200. Total 200."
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
