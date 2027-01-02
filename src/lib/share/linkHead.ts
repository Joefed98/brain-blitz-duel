import { APP_NAME, APP_URL } from "@/lib/brand";

/**
 * What a shared link says about itself before it is opened (27 Dec 2026): each kind of invitation its own title, line and
 * address. The root's head (LINK_PREVIEW) covers the rest, the picture included; a page's own og:url matters because
 * chat apps show the preview of the address named there, so an invitation that named "/" previewed as the plain app.
 * Nothing here says who sent it or what they scored: the head is made without asking the server.
 */
export interface LinkWords {
  title: string;
  description: string;
}

const NO_SIGN_UP = "Free, no sign-up, 18 or over.";

export const LINK_WORDS = {
  room: {
    title: `Join a ${APP_NAME} room`,
    description: `A live game with friends: everyone plays the same rounds at the same time. Open the link, pick a name and you’re in. ${NO_SIGN_UP}`,
  },
  oneGame: {
    title: `Can you beat my score on ${APP_NAME}?`,
    description: `One short game, the same one your friend played. Play in your own time: they don’t need to be online. ${NO_SIGN_UP}`,
  },
  challenge: {
    title: `You’ve been challenged on ${APP_NAME}`,
    description: `Play the same rounds your friend played and see who scores more. Play in your own time: they don’t need to be online. ${NO_SIGN_UP}`,
  },
  moment: {
    title: `A best moment on ${APP_NAME}`,
    description: `See the moment, then play the same game yourself. ${NO_SIGN_UP}`,
  },
  daily: {
    title: `Today’s ${APP_NAME} Daily`,
    description: `One Daily Puzzle and one Daily Arcade, the same for everyone, one go each. New at midnight. ${NO_SIGN_UP}`,
  },
} as const satisfies Record<string, LinkWords>;

/** The head's tags for one of them at `path` (with its code: that is the link that was shared). */
export function linkHead(kind: keyof typeof LINK_WORDS, path: string) {
  const { title, description } = LINK_WORDS[kind];
  return [
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: `${APP_URL}${path}` },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}
