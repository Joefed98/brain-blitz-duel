/**
 * Lane D's moments, group 3 (app screens and chrome; 5 Dec 2026, docs/sound-picks-dec-2026/moments.md): the sounds Joe picked for moments that had
 * no manifest slot, each `moment.<area>.<name>` with its file in public/sounds. Spread into the manifest by ./index.ts.
 * Cue table: docs/sound-cues/moments-group3.md. Each is played from the one place its moment is drawn (`playCueSlot`).
 */
import type { SoundEntry } from "../manifest";

export const GROUP3_MOMENTS = {
  // N106: a sheet opens or closes (the design Sheet; the room settings sheet and the save-progress prompt have their own).
  "moment.ui.sheet": { channel: "effects", frequency: 0, ms: 488, url: "/sounds/moment.ui.sheet.mp3", gapMs: 150 },
  // N107: Share's "Copied" (the clipboard fallback).
  "moment.ui.copied": { channel: "effects", frequency: 0, ms: 255, url: "/sounds/moment.ui.copied.mp3" },
  // N108: an inline error message (shop refusal, pass claim refused, sign-up and account errors).
  "moment.ui.error": { channel: "effects", frequency: 0, ms: 475, url: "/sounds/moment.ui.error.mp3", gapMs: 300 },
  // N109: Friends notice (request sent, you are friends, unblocked, new link made).
  "moment.friends.notice": { channel: "effects", frequency: 0, ms: 639, url: "/sounds/moment.friends.notice.mp3" },
  // N110: the back-in-the-shop notice for a wishlisted item.
  "moment.shop.backInShop": { channel: "effects", frequency: 0, ms: 800, url: "/sounds/moment.shop.backInShop.mp3" },
  // N111: the sign-in code has been sent (the inbox screen appears).
  "moment.account.codeSent": { channel: "effects", frequency: 0, ms: 465, url: "/sounds/moment.account.codeSent.mp3" },
  // N112: the Save your progress prompt appears (sheet or pop-up).
  "moment.account.savePrompt": { channel: "effects", frequency: 0, ms: 697, url: "/sounds/moment.account.savePrompt.mp3" },
  // N113: the first-time welcome moves on (a card of the choice, or Keep this name).
  "moment.onboarding.swipe": { channel: "effects", frequency: 0, ms: 545, url: "/sounds/moment.onboarding.swipe.mp3", gapMs: 200 },
  // N118: a title (or the card's badges) saved in Customise.
  "moment.customise.title": { channel: "effects", frequency: 0, ms: 250, url: "/sounds/moment.customise.title.mp3" },
  // N119: an avatar, card art, frame or looks saved in Customise.
  "moment.customise.saved": { channel: "effects", frequency: 0, ms: 800, url: "/sounds/moment.customise.saved.mp3" },
  // N120: Customise's save refused (a slot, avatar, badge or title the server wouldn't equip).
  "moment.customise.refused": { channel: "effects", frequency: 0, ms: 480, url: "/sounds/moment.customise.refused.mp3" },
  // N121: the premium track unlocked (a tester's test purchase).
  "moment.pass.premium": { channel: "effects", frequency: 0, ms: 1474, url: "/sounds/moment.pass.premium.mp3" },
  // N123: the "+170 Joules" line appears on a result.
  "moment.pass.joules": { channel: "effects", frequency: 0, ms: 800, url: "/sounds/moment.pass.joules.mp3" },
  // N124: a shop item bought.
  "moment.shop.itemBought": { channel: "effects", frequency: 0, ms: 1000, url: "/sounds/moment.shop.itemBought.mp3" },
  // N125: a bundle bought.
  "moment.shop.bundleBought": { channel: "effects", frequency: 0, ms: 1362, url: "/sounds/moment.shop.bundleBought.mp3" },
  // N126: a (test) coin pack added.
  "moment.shop.coinPack": { channel: "effects", frequency: 0, ms: 2179, url: "/sounds/moment.shop.coinPack.mp3" },
  // N128: Joulz Plus started (its perks granted).
  "moment.plus.perk": { channel: "effects", frequency: 0, ms: 1192, url: "/sounds/moment.plus.perk.mp3" },
  // N129: a tournament entered.
  "moment.tournament.entered": { channel: "effects", frequency: 0, ms: 1200, url: "/sounds/moment.tournament.entered.mp3" },
  // N133: the notification permission ask appears.
  "moment.push.ask": { channel: "effects", frequency: 0, ms: 735, url: "/sounds/moment.push.ask.mp3" },
  // N134: the connection drops (the offline banner) or comes back.
  "moment.offline.change": { channel: "effects", frequency: 0, ms: 800, url: "/sounds/moment.offline.change.mp3", gapMs: 1000 },
  // N135: the error screen "That one’s on us".
  "moment.error.screen": { channel: "effects", frequency: 0, ms: 1000, url: "/sounds/moment.error.screen.mp3" },
} satisfies Record<string, SoundEntry>;
