/**
 * Players who may type in a check's room (26 Dec 2026): typed chat is for friends with accounts (docs/moderation.md
 * "Chat rules"), so a check that is about something else in chat makes its players accounts and the sender's friends.
 * `undo` puts everyone back as the guests they were. The rule itself is security-room-audience-check's.
 */
export function befriend(q: (sql: string) => string, me: string, everyone: readonly string[]): { undo: () => void } {
  const ids = [...new Set([me, ...everyone])];
  const guests = ids.filter((id) => q(`SELECT count(*) FROM public.profiles WHERE user_id = '${id}'`) === "0");
  if (guests.length) {
    const rows = guests.map((id) => `('${id}', 'Typist_${id.slice(-3)}', 'typist_${id.slice(-3)}', 3, DATE '1990-01-01')`);
    q(`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES ${rows.join(", ")}`);
  }
  const pairs = ids.filter((id) => id !== me).map((id) => `(least('${me}'::uuid, '${id}'::uuid), greatest('${me}'::uuid, '${id}'::uuid))`);
  q(`INSERT INTO public.friendships (user_low, user_high) VALUES ${pairs.join(", ")} ON CONFLICT DO NOTHING`);
  return {
    undo: () => {
      q(`DELETE FROM public.friendships WHERE user_low = '${me}' OR user_high = '${me}'`);
      if (guests.length) q(`DELETE FROM public.profiles WHERE user_id IN (${guests.map((id) => `'${id}'`).join(", ")})`);
    },
  };
}
