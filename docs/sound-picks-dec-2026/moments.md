# Lane D moments (5 Dec 2026)

Joe's picks for the moments that had no manifest slot (the `N###` rows of the whole-app sound audit). Each group's slots live in
`src/lib/fx/moments/group<n>.ts` (spread into the manifest by `index.ts`), their files in `public/sounds/<slot>.mp3`, their
cue-sheet rows in `docs/sound-cues/moments-group<n>.md`. The table below is filled by each group's pull request: N id, moment,
what was done (new slot + call site / replaced an existing slot's file / held for Joe) and why.

| N | moment | done | slot or file | note |
|---|---|---|---|---|
| N105 | Volume slider dragged | HELD | none | The same two sliders (`VolumeSliders`, the game menu's popover in `MuteToggle`) are N142 "Game menu: Sound effects and Music sliders" in group 4, so wiring both would sound twice. Joe: which of the two picks (N105 or N142) the sliders play. |
| N106 | Sheet opens / closes | NEW slot | `moment.ui.sheet` | In the design `Sheet`: on open, and a little quieter on close (not when another effect has just started, so a purchase or save keeps its own). The room settings sheet (N051, group 2) and the save-progress prompt (N112) are `quiet`; if N051 gets no open sound, remove `quiet` in `RoomSettingsSheet`. |
| N107 | Share: "Copied" | NEW slot | `moment.ui.copied` | `ShareResultButton`, as the label turns to "Copied". The lobby's own "Copy" in the room route is not wired (other groups edit that file). |
| N108 | Inline error message | NEW slot | `moment.ui.error` | Once as the line appears: shop confirm, bundle and coin-pack sheets, pass claim refused or test purchase refused, the sign-up flow (a wrong code too) and Settings → Account. |
| N109 | Friends notice | NEW slot | `moment.friends.notice` | Request sent, you are friends (both places), unblocked, new link made. Other Friends notices (declined, removed, blocked, link copied, invite sent) stay silent. |
| N110 | Back-in-shop notice | NEW slot | `moment.shop.backInShop` | `ShopBackNotice`, once per fresh batch. |
| N111 | Code sent / accepted / wrong code | NEW slot (one of the three) | `moment.account.codeSent` | One sound for a row of three: played where the code is sent (the inbox screen appears). A code accepted already has the brand logo / chime; a wrong code is N108's error line, so neither is doubled. |
| N112 | Save your progress prompt appears | NEW slot | `moment.account.savePrompt` | When the prompt is taken, sheet or pop-up; the prompt's sheet is quiet. |
| N113 | First-open onboarding swipes | NEW slot | `moment.onboarding.swipe` | `FirstOpen` `go()` on a real move (swipe, Next, arrow key). The onboarding itself is off until wave 3 (`FIRST_OPEN_ONBOARDING`). |
| N114 | Practice challenge completed | HELD | none | Same card as N017 "Practice 'Challenge done' card" (`ChallengeMoments`, group 1); wiring both would double it. Joe: which pick plays. |
| N115 | Gem unlocked / star total milestones | HELD | none | Nothing draws a gem unlock or a star-total milestone today (the server records `gem_unlocked`; the run's `gemsUnlocked` is not shown anywhere; "Star earned" is the reveal's, group 4). Joe: where it should show first. |
| N116 | Daily results appear / score line | HELD | none | The score line already ticks and pops through the kit's count-up (`FxCountUp` in `AsyncResults`, shared with challenges and the archive), and group 1's N048 covers the Daily reveals and results. A results sound would be a second sound. Joe: does it replace the count-up ticks (then they go `silent`)? |
| N117 | Friend challenge: rival 'finished' pings | HELD | none | The same pings as N020 "Friend-challenge rivals' 'finished' pings" (group 1). Joe: which pick plays. |
| N118 | Badge collection / title equipped | NEW slot (title part) | `moment.customise.title` | Customise's Save when only the card's badges or the title changed. The badge collection page is static (no moment). |
| N119 | Avatar / card / frame saved in Customise | NEW slot | `moment.customise.saved` | Customise's Save, when an avatar, card art, frame, name colour or game look saved without a refusal. |
| N120 | Item equipped with a loadout slot refused | NEW slot | `moment.customise.refused` | Customise's Save when anything is refused (its message shows). One sound a save: refused, else saved (N119), else title (N118). |
| N121 | Premium track unlocked (test purchase) | NEW slot | `moment.pass.premium` | `PassScreen` test purchase success. |
| N122 | Weekly challenge completed | HELD | none | No completion moment is drawn: the client only ever shows a finished row ("Done") when the pass is read. Joe: where it should sound (a toast when a pass read shows a newly completed row?). |
| N123 | Joules earned line | NEW slot | `moment.pass.joules` | `JoulesLine`, once as the "+170 Joules" line appears (testers only until the pass opens). |
| N124 | Item bought | NEW slot | `moment.shop.itemBought` | `ShopFront` as the purchase completes (the confirm sheet then closes quietly). |
| N125 | Bundle bought | NEW slot | `moment.shop.bundleBought` | `ShopFront`, before the bundle sheet closes. |
| N126 | Coin pack added (test purchase) | NEW slot | `moment.shop.coinPack` | `ShopFront` after the test pack is credited. |
| N127 | Coin balance changes | HELD | none | The balance changes on every purchase (N124-N126), sign-up reward, pass reward and prize, each with a sound of its own; a balance sound would double all of them, and the counter first draws a cached value. Joe: which changes (credits only?) get it. |
| N128 | Joulz Plus perk granted / Daily archive play | NEW slot (perk part) | `moment.plus.perk` | `PlusPart` test purchase success (the perks: 200 coins, 2 freezes). Starting an archive play is a round start and is not wired. |
| N129 | Tournament entered / prize paid | NEW slot (entered part) | `moment.tournament.entered` | `TournamentEvent` after a successful entry. A prize paid shows as the trophy moment (`TournamentHub`, the kit's sound), left as it is. |
| N130 | Leaderboards / tiers / board pages | HELD | none | A page, not a moment: nothing is drawn or changes at a point a sound can follow. Joe: what on those pages should sound (a rank change? opening a board?). |
| N131 | Friend request, accepted, challenge or room invite arrives | HELD | none | These arrive as web push notifications, which play the device's own notification sound (a page can't set it); nothing is drawn in the app when one arrives. Joe: an in-app toast for it, or leave it to the OS. |
| N132 | Daily streak / tournament starting reminders | HELD | none | Same: web push reminders, the OS plays its own sound. |
| N133 | Notification permission ask | NEW slot | `moment.push.ask` | `NotificationAsk` as it appears (or the iPhone how-to). Off until notifications are on (`PUSH_PUBLIC_KEY`). |
| N134 | Offline banner / back online | NEW slot | `moment.offline.change` | One file for both: when the browser reports the connection dropped or back (`installOfflinePractice`), never over a game or arcade play screen; 1 s play cap. |
| N135 | Error screen: "That one's on us" | NEW slot | `moment.error.screen` | `RouteErrorScreen`, once per error (silent if sound hasn't been unlocked by a tap yet). |
