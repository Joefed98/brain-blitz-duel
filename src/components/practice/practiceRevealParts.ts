/**
 * What follows a practice round: the reveal (with every game's reveal art), the first game's win, the result of a run kept
 * offline and their buttons. Apart from practiceRoundParts.ts since Dec 2026: Play waited for all of it before the round
 * could start. practiceRound.tsx fetches it once the round's own screens are here, long before it is drawn.
 */
export { AnswerReveal, NoClockReveal } from "@/components/duel/AnswerReveal";
export { FirstGameWin } from "@/components/games/FirstGameWin";
export { SaveDemoButton } from "@/components/duel/SaveDemoButton";
export { OfflineRunResult } from "@/components/offline/OfflineRunResult";
export { ChallengeAFriendButton } from "@/components/challenge/ChallengeAFriend";
