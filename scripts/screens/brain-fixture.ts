/**
 * Stage 10 PR 10.6's brain profile fixtures (scripts/screens/brain-s10.ts, scripts/shots/brain-shots.ts,
 * brain-profile-check): the gallery's figures. Nine families with two or more Normal bests (Logic's mean 168 against a
 * median of 131 … Action's 98 against 112), Strategy with one game played and Sports with none ("Play 2 to show"), and
 * the medians as the server answers them: every family, some (Strategy and Sports under 20 players), or none yet.
 */
const best = (n: number) => ({ best: n, star: n >= 175, starScore: n >= 175 ? n : null });

export const BRAIN_PROGRESS = {
  games: {
    sudoku: { classic: best(184) },
    tower: { classic: best(162) },
    tubes: { classic: best(158) },
    unblock: { classic: best(170) },
    blockparty: { classic: best(152) },
    wordsmith: { classic: best(150) },
    tilegrid: { classic: best(134) },
    hover: { classic: best(145) },
    breaker: { classic: best(133) },
    balance: { classic: best(130) },
    target: { classic: best(112) },
    reaction: { classic: best(116) },
    numhunt: { classic: best(100) },
    mahjong: { classic: best(124) },
    freecell: { classic: best(110) },
    matchup: { classic: best(140) },
    symscan: { classic: best(140) },
    spotdiff: { classic: best(126) },
    skyline: { classic: best(104) },
    ricochet: { classic: best(92) },
  },
  stars: 1,
  gems: [],
  noteSeen: true,
  freshStartAt: null,
};

/** Every family's median (each with 20 or more players behind it). */
export const BRAIN_MEDIANS = {
  medians: { logic: 131, pattern: 126, word: 128, retro: 117, number: 124, speed: 119, cards: 122, strategy: 120, attention: 125, action: 112, sports: 115 },
  refreshedAt: "2026-10-26T09:23:00.000Z",
};

/** Strategy's and Sports' medians not shown yet (fewer than 20 players behind them). */
export const BRAIN_MEDIANS_SOME = {
  medians: { logic: 131, pattern: 126, word: 128, retro: 117, number: 124, speed: 119, cards: 122, attention: 125, action: 112 },
  refreshedAt: "2026-10-26T09:23:00.000Z",
};
