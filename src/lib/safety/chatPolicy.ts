/**
 * Who may type in chat (safety, 10 Nov 2026; docs/moderation.md "Chat rules"): the one place that decides, from the
 * context and the player, whether a player types freely or picks from the quick phrases (quickPhrases.ts).
 *
 * - A room proves nothing (security fixes, 26 Dec 2026): a code, a link or a public room can bring anyone, so everyone
 *   picks quick phrases unless every other player there is their friend.
 * - Where strangers meet (rated matches, wave 3; tournaments, wave 4): under-18s and guests get quick phrases only;
 *   adults with an account type, when every other player there is an adult with an account too.
 * - Friends (wave 2 B1, docs/friends.md): friends type to each other wherever they meet, under-18s included. The caller
 *   says so with `{ friends: true }` after asking the server whether every other player in the chat is the player's
 *   friend; the "friends" context is a chat of friends only. A guest has no friends to prove.
 *
 * src/lib/duel/chatAudience.server.ts asks for every message; the server enforces the answer (a phone only shows it).
 */

/** Where the chat is. */
export type ChatContext = "room" | "rated" | "tournament" | "friends";

/** What the policy needs to know about the player (from accountAgeFlags / the profile on the server). */
export interface ChatPlayer {
  /** No account (a Supabase anonymous user with no profile). */
  isGuest: boolean;
  /** An account whose holder is 13–17 (accounts' isUnder18). Unknown: treat as under 18. */
  isUnder18: boolean | null;
}

export type ChatMode = "type" | "quick_phrases";

/** Contexts made of friends only: free typing for all. A room is not one (it may hold anyone with its code). */
export const FRIEND_CONTEXTS: readonly ChatContext[] = ["friends"];

/** What the caller knows about who the player is chatting with. */
export interface ChatCompany {
  /** Everyone else in this chat is the player's friend (the server checked; a block ends a friendship). */
  friends?: boolean;
  /** Everyone else in this chat is an adult with an account. False: an adult gets quick phrases too. */
  adults?: boolean;
}

/** Whether `player` types freely or picks quick phrases in `context`. */
export function chatPolicy(context: ChatContext, player: ChatPlayer, company: ChatCompany = {}): ChatMode {
  if (FRIEND_CONTEXTS.includes(context)) return "type";
  // Guests have no friends (accounts only), so a guest never types here on the strength of this.
  if (company.friends === true && !player.isGuest) return "type";
  if (player.isGuest || context === "room" || company.adults === false) return "quick_phrases";
  if (player.isUnder18 !== false) return "quick_phrases";
  return "type";
}

/** The policy for every player of a match at once (a stranger's context gives each their own answer). */
export function chatPolicies(context: ChatContext, players: readonly ChatPlayer[]): ChatMode[] {
  return players.map((player) => chatPolicy(context, player));
}
