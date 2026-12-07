/**
 * Short screens (the 375 × 667 class): the reveal's rows go compact and the score band's arc is 150 px there (164 on a
 * taller phone). The same query as AnswerReveal's SHORT_REVEAL_QUERY, here so ArcadeReveal can read it without
 * importing AnswerReveal (which imports it); results-meter-check proves the two are the same.
 */
export const SHORT_REVEAL_QUERY = "(max-height: 720px)";
