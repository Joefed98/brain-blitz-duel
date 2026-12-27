/**
 * Quick phrases for a chat message: what a message becomes under the chat's mode (chatPolicy.ts). Every room's messages
 * go through it on the server (src/lib/duel/chatAudience.server.ts), rated matches (wave 3, W3b) included.
 */
import type { ChatMode } from "@/lib/safety/chatPolicy";
import { QUICK_PHRASES, quickPhraseText } from "@/lib/safety/quickPhrases";

export type RatedChatAnswer = { ok: true; text: string } | { ok: false; message: string };

export const QUICK_PHRASES_ONLY_MESSAGE = "In ranked matches, pick one of the quick phrases.";

/** The quick phrase a message is (by id or its exact text), or null. */
export function asQuickPhrase(text: string): string | null {
  return quickPhraseText(text.trim()) ?? QUICK_PHRASES.find((p) => p.text === text.trim())?.text ?? null;
}

/** What a message becomes under a chat mode: free text as typed, or a quick phrase (by id or its exact text). */
export function ratedChatMessage(mode: ChatMode, text: string): RatedChatAnswer {
  if (mode === "type") return { ok: true, text };
  const phrase = asQuickPhrase(text);
  return phrase ? { ok: true, text: phrase } : { ok: false, message: QUICK_PHRASES_ONLY_MESSAGE };
}
