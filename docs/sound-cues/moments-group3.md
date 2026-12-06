# Sound cues: Lane D moments, group 3 (app screens and chrome)

5 Dec 2026. Joe's picks for the app-chrome moments that had no manifest slot (the `N###` rows of the whole-app sound audit,
`docs/sound-picks-dec-2026/moments.md`): sheets, the shop, friends, sign-up, onboarding, notifications, offline and the error
screen. Each file is Joe's processed pick (`public/sounds/moment.<area>.<name>.mp3`), a slot in
`src/lib/fx/moments/group3.ts`, played with `playCueSlot` from the one place the moment is drawn. They sit in the `core` group
(fetched by the first tap). Mute, the sound-effects volume and the demo hush apply as to any effect. One sound a moment: a
moment that has a sound of its own keeps it alone (the sheets of the room settings and the save-progress prompt are quiet,
a sheet that closes just after another effect started is quiet, a tap's UI sound is dropped when these start on the press).

| Cue | Trigger | Length |
|---|---|---|
| `moment.ui.sheet` | N106: a sheet opens, and (a little quieter) closes, in the design `Sheet` (settings, chat, shop confirm, nameplate, friend options, board picker…). Not the room settings sheet or the save-progress prompt; not a close just after another effect. | 0.49 s |
| `moment.ui.copied` | N107: Share's button turns to "Copied" after the clipboard fallback (`ShareResultButton`). | 0.26 s |
| `moment.ui.error` | N108: an inline error line appears: the shop's confirm, bundle and coin-pack sheets, a refused pass claim or test purchase, the sign-up flow (a wrong code, a refused name, a failed send) and Settings → Account. | 0.48 s |
| `moment.friends.notice` | N109: the Friends notice for a request sent, "You and … are friends", an unblock and a new invite link made. | 0.64 s |
| `moment.shop.backInShop` | N110: the "back in the shop" notice for a wishlisted item (`ShopBackNotice`). | 0.80 s |
| `moment.account.codeSent` | N111: the sign-in code is on its way: the inbox screen appears (`SignUpFlow`). A code accepted has the brand sounds; a wrong code the error line's. | 0.47 s |
| `moment.account.savePrompt` | N112: the Save your progress prompt appears, sheet or pop-up (`SaveProgressPrompt`). | 0.70 s |
| `moment.onboarding.swipe` | N113: a first-open onboarding screen moves, by swipe, Next or an arrow key (`FirstOpen`; off until wave 3). | 0.55 s |
| `moment.customise.title` | N118: Customise saved the card's badges or the title only. | 0.25 s |
| `moment.customise.saved` | N119: Customise saved an avatar, card art, frame, name colour or game look. | 0.80 s |
| `moment.customise.refused` | N120: Customise's save was refused for a slot, avatar, badge or title. | 0.48 s |
| `moment.pass.premium` | N121: the premium track unlocked (a tester's test purchase, `PassScreen`). | 1.47 s |
| `moment.pass.joules` | N123: the "+170 Joules" line appears on a result (`JoulesLine`). | 0.80 s |
| `moment.shop.itemBought` | N124: a shop item bought (`ShopFront`). | 1.00 s |
| `moment.shop.bundleBought` | N125: a bundle bought. | 1.36 s |
| `moment.shop.coinPack` | N126: a (test) coin pack added. | 2.18 s |
| `moment.plus.perk` | N128: Joulz Plus started, its perks granted (`PlusPart`, a tester's test purchase). | 1.19 s |
| `moment.tournament.entered` | N129: a tournament entered (`TournamentEvent`). | 1.20 s |
| `moment.push.ask` | N133: the notification permission ask (or the iPhone Home Screen how-to) appears (`NotificationAsk`; off until notifications are on). | 0.74 s |
| `moment.offline.change` | N134: the connection drops (the offline banner) or comes back, never over a game screen (`installOfflinePractice`). | 0.80 s |
| `moment.error.screen` | N135: the error screen "That one’s on us" appears (`RouteErrorScreen`). | 1.00 s |
