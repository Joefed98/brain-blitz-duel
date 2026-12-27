/**
 * Which of this week's one-try hills have shown their puzzle on this phone (Joe, 27 Dec 2026; docs/leaderboards.md "King of
 * the Hill"). The server hears it from the round's own start; this is for a phone whose signal went before that, sent the
 * next time the deal is asked for. One week's games only, and put away with the player's records at sign-out.
 */
const KEY = "duelz-hill-shown:v1";

function read(week: string): string[] {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { week?: unknown; games?: unknown } | null;
    return kept?.week === week && Array.isArray(kept.games) ? kept.games.filter((g): g is string => typeof g === "string") : [];
  } catch {
    return [];
  }
}

export const hillShown = (game: string, week: string): boolean => read(week).includes(game);

export function noteHillShown(game: string, week: string): void {
  try {
    const games = read(week);
    if (!games.includes(game)) localStorage.setItem(KEY, JSON.stringify({ week, games: [...games, game] }));
  } catch {
    /* storage blocked: the server's own start is what counts */
  }
}
