# Stage 6 PR 8: check lines for Joe

PR 8 moves tournaments' rows, the Friends screens, the rated discs, the avatar button and the sign-up welcome onto
stage 6's card pieces. Three checks read the old markup (`data-nameplate`, `data-mini-card`, `data-player-card`,
`.pcard-*`) and fail on this branch until their lines change. **Approved by Joe on 5 Dec 2026 exactly as below and committed** (the marker carries the date). Each was applied
on a copy of the branch, run, and passed, then reverted:

| Check | On this branch, unchanged | With the lines below |
| --- | --- | --- |
| friends-ui-check | 7 fail | 60 passed, 0 failed |
| player-strips-check | 3 fail, then a TypeError | 22 passed |
| tournament-plates-check | 14 fail | 77 passed, 0 failed |

What the new lines assert, in words:

- **friends-ui-check**: a friend's and a request's row draw the ringed avatar (`data-card-size="disc"`) with the frame,
  its metal tone, the avatar and its colour (a disc has no card art, so that part goes); the profile and the invite
  link open the full card (`[data-card-open] [data-card-size="full"]`) with frame, card art, avatar, title, badges
  (`data-card-pin`) and number. Three lines that would now pass without testing anything (they looked for
  `data-mini-card`, which no longer exists) are pointed at `[data-card-size]`.
- **player-strips-check**: each standings row has one name area (`[data-card-kind]`): a band for the two accounts, a
  chip for the hidden player and the guest; your own row is tagged You on the band, with "(you)" kept in the button's
  accessible name; the hidden disc's style holds only its size (no colour). The source check looks for
  `PlayerPlate` and `PlayerCardSheet` and refuses the old components.
- **tournament-plates-check**: the row's band carries the card art, the frame's edge, the avatar, the name in its
  colour, the You tag and the tier emblem; **badges move to the full card only** (the band never drew them: "the
  card's badges stay on the full card, not the band"); the sheet's line is `[data-card-sheet-line]`; the podium's
  account is the ringed avatar (frame, tone, avatar and colour); the hidden and guest podium lists add
  `[data-card-size]` to what they must not hold.

Each changed block carries the marker `Changed with Joe's approval, 5 Dec 2026 (stage 6 PR 8: …)`; the date goes in when
approved.

## The exact lines (before → after)

```diff
diff --git a/scripts/friends-ui-check.tsx b/scripts/friends-ui-check.tsx
index b5c1e9817..7226afcbc 100644
--- a/scripts/friends-ui-check.tsx
+++ b/scripts/friends-ui-check.tsx
@@ -341,14 +341,15 @@ const ACCOUNT = {
   const list = await mount(() => React.createElement(screens.FriendsList, { onBack: () => {}, onOpen: () => {}, onAdd: () => {} }));
   await settle(60);
-  const priya = $(`[data-friend='${uid(1)}'] [data-mini-card]`);
+  // Changed with Joe's approval, 5 Dec 2026 (stage 6 PR 8: friends draw the ringed avatar in rows and the opened full card).
+  const priya = $(`[data-friend='${uid(1)}'] [data-card-size='disc']`);
   check(
-    priya?.getAttribute("data-frame") === "frame.gold" && priya.getAttribute("data-avatar") === "pinball" && priya.getAttribute("data-avatar-colour") === "7" && priya.getAttribute("data-card-art") === "card-art.bolt-stripes",
-    "a friend's row draws their mini card: frame, card art, avatar and colour",
+    priya?.getAttribute("data-frame") === "frame.gold" && priya.getAttribute("data-tone") === "gold" && priya.getAttribute("data-avatar") === "pinball" && priya.getAttribute("data-avatar-colour") === "7",
+    "a friend's row draws their ringed avatar: frame metal, avatar and colour",
   );
-  check(!!priya?.querySelector(".pcard-mini-av svg") && !!priya.querySelector(".pcard-svg svg"), "the mini card draws the avatar over the card's ends");
-  check($(`[data-friend-request] [data-mini-card]`)?.getAttribute("data-frame") === "frame.silver", "a request's row draws the sender's mini card");
-  check(!$(`[data-friend='${uid(4)}'] [data-mini-card]`) && !!$(`[data-friend='${uid(4)}'] .fr-badge`), "a friend whose card couldn't be read keeps their colour and initial");
+  check(!!priya?.querySelector("[data-card-avatar] .jzcard-av svg"), "the disc draws the avatar inside the frame's ring");
+  check($(`[data-friend-request] [data-card-size='disc']`)?.getAttribute("data-frame") === "frame.silver", "a request's row draws the sender's ringed avatar");
+  check(!$(`[data-friend='${uid(4)}'] [data-card-size]`) && !!$(`[data-friend='${uid(4)}'] .fr-badge`), "a friend whose card couldn't be read keeps their colour and initial");
   check(calls.filter((c) => c.fn === "overview").length === 1 && !calls.some((c) => c.fn === "profile"), "the list asks once (the cards come with it), never once a friend");
-  check(!$("[data-friends-section='blocked'] [data-mini-card]") && !$("[data-friends-section='blocked'] [data-player-card]"), "blocked players show no card");
+  check(!$("[data-friends-section='blocked'] [data-card-size]"), "blocked players show no card");
   const settingRow = $("[data-friends-show-online]");
   check(settingRow?.classList.contains("fr-setting-row") === true && settingRow.textContent?.includes("which room you’re in.") === true, "Show when I'm online: the wrapping row, the whole description");
@@ -358,10 +359,10 @@ const ACCOUNT = {
   const prof = await mount(() => React.createElement(screens.FriendProfileView, { playerId: uid(2), onBack: () => {} }));
   await settle(80);
-  const pc = $("[data-player-card]");
+  const pc = $("[data-card-open] [data-card-size='full']");
   check(
     pc?.getAttribute("data-frame") === "frame.gold" && pc.getAttribute("data-card-art") === "card-art.bolt-stripes" && pc.getAttribute("data-avatar") === "apex",
-    "a friend's profile draws their full card (frame, card art, avatar)",
+    "a friend's profile opens their full card (frame, card art, avatar)",
   );
-  check(pc?.querySelector("[data-card-title]")?.textContent === "Rookie" && pc.querySelector("[data-card-badge='friendly']") !== null, "with their title and badges");
+  check(pc?.querySelector("[data-card-title]")?.textContent === "Rookie" && pc.querySelector("[data-card-pin='friendly']") !== null, "with their title and badges");
   check(pc?.querySelector("[data-card-pill]")?.textContent === "#0002", "and their player number");
   prof.root.unmount();
@@ -370,5 +371,5 @@ const ACCOUNT = {
   const blocked = await mount(() => React.createElement(screens.FriendProfileView, { playerId: uid(2), onBack: () => {} }));
   await settle(80);
-  check(!$("[data-player-card]") && !$("[data-mini-card]"), "a blocked player's profile shows no card");
+  check(!$("[data-card-size]"), "a blocked player's profile shows no card");
   blocked.root.unmount();
 
@@ -376,5 +377,5 @@ const ACCOUNT = {
     React.createElement(screens.InviteLanding, { owner: { ...card(5, "Kai"), look: lookOf("frame.bronze", "hover", 5) } as never, onSignUp: () => {}, onSignIn: () => {} }),
   );
-  check($("[data-player-card]")?.getAttribute("data-frame") === "frame.bronze", "an invite link shows its owner's card");
+  check($("[data-card-open] [data-card-size='full']")?.getAttribute("data-frame") === "frame.bronze", "an invite link shows its owner's card");
   owner.root.unmount();
 
diff --git a/scripts/player-strips-check.tsx b/scripts/player-strips-check.tsx
index 850b95cba..11d15f6c3 100644
--- a/scripts/player-strips-check.tsx
+++ b/scripts/player-strips-check.tsx
@@ -116,6 +116,9 @@ live.setBigEventsBackend({
 });
 
-/** Every node matching `sel` in `row` sits outside the shared strip. */
-const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$(row, sel).every((n) => !n.closest("[data-nameplate]"));
+// Changed with Joe's approval, 5 Dec 2026 (stage 6 PR 8: rows draw the card band for an account and the chip for a guest or hidden player).
+/** A row's name area: stage 6's band (an account) or chip (a guest, a hidden player). */
+const PLATE = "[data-card-kind]";
+/** Every node matching `sel` in `row` sits outside the name area. */
+const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$(row, sel).every((n) => !n.closest(PLATE));
 
 {
@@ -123,15 +126,15 @@ const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$
   await settle();
   const rows = $$(el, "[data-standing]");
-  check(rows.length === 4 && rows.every((r) => $$(r, "[data-nameplate]").length === 1), "standings: every row draws one shared nameplate strip");
-  check(rows.map((r) => r.querySelector("[data-nameplate]")?.getAttribute("data-nameplate")).join() === "card,card,hidden,plain", "standings: accounts on their card strip, the hidden player and the guest on their own kinds");
-  check(rows.every((r) => outside(r, "[data-place]")) && rows.every((r) => !/\d–\d|pts/.test(r.querySelector("[data-nameplate]")?.textContent ?? "")), "standings: the place, record and points sit outside the strip");
+  check(rows.length === 4 && rows.every((r) => $$(r, PLATE).length === 1), "standings: every row draws one name area");
+  check(rows.map((r) => r.querySelector(PLATE)?.getAttribute("data-card-size")).join() === "band,band,chip,chip" && rows.map((r) => r.querySelector(PLATE)?.getAttribute("data-card-kind")).join() === "card,card,hidden,guest", "standings: accounts on their card band, the hidden player and the guest on chips of their own kinds");
+  check(rows.every((r) => outside(r, "[data-place]")) && rows.every((r) => !/\d–\d|pts/.test(r.querySelector(PLATE)?.textContent ?? "")), "standings: the place, record and points sit outside the name area");
   const hiddenRow = rows[2]!;
   const disc = hiddenRow.querySelector("[data-hidden-disc]");
-  check(!!disc && disc.textContent === "" && !(disc as unknown as HTMLElement).getAttribute("style") && hiddenRow.querySelector("[data-nameplate]")!.textContent === "Hidden player" && $$(hiddenRow, "svg").length === 0, "a hidden player: “Hidden player” on a plain neutral disc, no initial, colour or cosmetics");
-  check(rows[0]!.querySelector("[data-nameplate]")!.textContent!.includes("Ann_1 (you)"), "you: your own row by name, marked (you)");
+  check(!!disc && disc.textContent === "" && !/swatch|background|colou?r/.test((disc as unknown as HTMLElement).getAttribute("style") ?? "") && hiddenRow.querySelector(PLATE)!.textContent === "Hidden player" && $$(hiddenRow, "svg").length === 0, "a hidden player: “Hidden player” on a plain neutral disc, no initial, colour or cosmetics");
+  check(rows[0]!.querySelector(PLATE)!.textContent!.includes("Ann_1") && !!rows[0]!.querySelector(`${PLATE} [data-you-tag]`) && (rows[0]!.querySelector("[data-open-card]")?.getAttribute("aria-label") ?? "").includes("Ann_1 (you)"), "you: your own row by name, tagged You (“(you)” in its accessible name)");
   check(rows.map((r) => !!r.querySelector("[data-open-card]")).join() === "true,true,false,false", "only an account's row opens a card; hidden and guest rows open nothing");
   await act(async () => (rows[1]!.querySelector("[data-open-card]") as unknown as HTMLElement).click());
   await settle();
-  check(!!document.querySelector("[data-card-sheet]") && (document.body.textContent ?? "").includes("1–1 · 2 pts"), "a tap opens the player's full card in NameplateSheet, with their record under it");
+  check(!!document.querySelector("[data-card-sheet]") && (document.body.textContent ?? "").includes("1–1 · 2 pts"), "a tap opens the player's full card in PlayerCardSheet, with their record under it");
   check(calls.event === 1, `the event page: one call brings every row's plate (${calls.event})`);
   await act(async () => root.unmount());
@@ -141,7 +144,7 @@ const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$
   await settle();
   const [played, bye] = $$(el, "[data-bracket-match]");
-  check(!!played && $$(played, "[data-nameplate]").length === 2 && outside(played, "[data-side-score]"), "bracket: both players' strips, ticks and games won outside them");
-  check(played!.querySelector('[data-side="b"] [data-nameplate]')?.getAttribute("data-nameplate") === "hidden" && !played!.querySelector('[data-side="b"] [data-open-card]'), "bracket: a hidden player's side is “Hidden player” and opens nothing");
-  check(!!bye && $$(bye, "[data-nameplate]").length === 1 && (bye.textContent ?? "").includes("Bye"), "bracket: a bye's empty side has no strip");
+  check(!!played && $$(played, PLATE).length === 2 && outside(played, "[data-side-score]"), "bracket: both players' strips, ticks and games won outside them");
+  check(played!.querySelector(`[data-side="b"] ${PLATE}`)?.getAttribute("data-card-kind") === "hidden" && !played!.querySelector('[data-side="b"] [data-open-card]'), "bracket: a hidden player's side is “Hidden player” and opens nothing");
+  check(!!bye && $$(bye, PLATE).length === 1 && (bye.textContent ?? "").includes("Bye"), "bracket: a bye's empty side has no strip");
   check(calls.event === 2, `the bracket page: one more call, no card fetched per row (${calls.event})`);
   await act(async () => root.unmount());
@@ -151,6 +154,6 @@ const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$
   await settle();
   const rows = $$(el, "[data-hall-row]");
-  check(rows.length === 2 && rows[0]!.querySelector("[data-nameplate]")?.getAttribute("data-nameplate") === "card" && !!rows[0]!.querySelector("[data-open-card]"), "hall of fame: the winner's strip, opening their card");
-  check(rows[1]!.querySelector("[data-nameplate]")?.getAttribute("data-nameplate") === "hidden" && !rows[1]!.querySelector("[data-open-card]") && $$(rows[1]!, "svg").length === 0, "hall of fame: a hidden winner stays “Hidden player” with no cosmetics");
+  check(rows.length === 2 && rows[0]!.querySelector(PLATE)?.getAttribute("data-card-kind") === "card" && !!rows[0]!.querySelector("[data-open-card]"), "hall of fame: the winner's strip, opening their card");
+  check(rows[1]!.querySelector(PLATE)?.getAttribute("data-card-kind") === "hidden" && !rows[1]!.querySelector("[data-open-card]") && $$(rows[1]!, "svg").length === 0, "hall of fame: a hidden winner stays “Hidden player” with no cosmetics");
   check(calls.hall === 1, `the hall of fame: one call (${calls.hall})`);
   await act(async () => root.unmount());
@@ -158,5 +161,5 @@ const outside = (row: HTMLElement, sel: string) => $$(row, sel).length > 0 && $$
 
 const src = readFileSync("src/components/tournaments/BigEventLive.tsx", "utf8");
-check(/NameplateStrip/.test(src) && /NameplateSheet/.test(src) && !/PlayerStrip/.test(src), "the live part draws W4a's shared NameplateStrip and NameplateSheet, W4c's own strip gone");
+check(/PlayerPlate/.test(src) && /PlayerCardSheet/.test(src) && !/<NameplateStrip|<NameplateSheet|PlayerStrip/.test(src), "the live part draws stage 6's shared PlayerPlate and PlayerCardSheet, the old strips gone");
 check(!/getPublicCard|publicCardsFor|nameplatesFor|economy\.functions/.test(src), "the live part never fetches a card per row (the plates come with the page's call)");
 check(!existsSync("src/design/identity/PlayerStrip.tsx") && !existsSync("src/lib/identity/playerStrip.server.ts") && !existsSync("src/lib/identity/playerStrip.ts"), "W4c's own strip and its server half are removed");
@@ -174,4 +177,4 @@ if (failures.length) {
   process.exit(1);
 }
-console.log("PASS: every player shows as W4a's shared nameplate strip, cosmetics only in the name area, hidden players open nothing, one call a page.");
+console.log("PASS: every player shows as stage 6's PlayerPlate (band or chip), cosmetics only in the name area, hidden players open nothing, one call a page.");
 process.exit(0);
diff --git a/scripts/tournament-plates-check.tsx b/scripts/tournament-plates-check.tsx
index 27ec8cfb8..edd927eb5 100644
--- a/scripts/tournament-plates-check.tsx
+++ b/scripts/tournament-plates-check.tsx
@@ -225,5 +225,7 @@ const { act } = await import("react");
 const { createRoot } = await import("react-dom/client");
 const { PlateRow } = await import("../src/components/tournaments/TournamentEvent");
-const { NameplateSheet, useNameplateSheet } = await import("../src/design/identity");
+// Changed with Joe's approval, 5 Dec 2026 (stage 6 PR 8: the rows draw PlayerPlate, the podium the ringed avatar, the tap PlayerCardSheet).
+const { useNameplateSheet } = await import("../src/design/identity");
+const { cardPlayerFromNameplate, PlayerCardSheet } = await import("../src/design/identity/card");
 type PlateView = import("../src/lib/identity/plates").PlateView;
 
@@ -259,5 +261,5 @@ function Board({ plate, you = false }: { plate: PlateView; you?: boolean }) {
     null,
     React.createElement("ol", null, React.createElement(PlateRow, { place: 1, plate, isMe: you, sub: "3 wins", value: "6", valueLabel: "6 points", onOpen: openRow, data: { "data-arena-row": 1 } })),
-    React.createElement(NameplateSheet, { player: open?.plate ?? null, onClose: close }, open?.line),
+    React.createElement(PlayerCardSheet, { player: open ? cardPlayerFromNameplate(open.plate) : null, onClose: close }, open?.line),
   );
 }
@@ -269,11 +271,11 @@ await section("strip", async () => {
   const li = $("[data-arena-row]")!;
   const button = li.querySelector("button[data-open-card]") as HTMLElement | null;
-  const area = li.querySelector("[data-nameplate='card'] [data-card-strip]") as HTMLElement | null;
-  check(!!button && !!area && button.contains(area as Node), "the row opens the card (a button round the shared strip, never the strip itself)");
-  check(!!area?.querySelector(".pcard-svg") && area?.getAttribute("data-card-art") === "card-art.grid" && area?.getAttribute("data-frame") === "frame.gold", "the card art band with the frame over it, from the plate");
-  check(area?.getAttribute("data-avatar") === "captain-joulz" && !!area?.querySelector(".pcard-av svg"), "the avatar inside the name area");
-  check(area?.getAttribute("data-name-colour") === "name-colour.gold-leaf" && area?.querySelector("[data-card-name]")?.textContent === "Ana_Gold (you)", "the username in its name colour, the viewer's own row saying (you)");
-  check(!!area?.querySelector("[data-card-tier='volt'] [data-jz='emblem']"), "the rated emblem inside the name area");
-  check(area?.querySelector("[data-card-badges]")?.getAttribute("data-card-badges") === "friendly", "the card's badges inside the name area");
+  const area = li.querySelector("[data-card-size='band'][data-card-kind='card']") as HTMLElement | null;
+  check(!!button && !!area && button.contains(area as Node), "the row opens the card (a button round the card band, never the band itself)");
+  check(!!area?.querySelector("[data-card-window] .jzcard-art") && area?.getAttribute("data-card-art") === "card-art.grid" && area?.getAttribute("data-frame") === "frame.gold" && !!area?.querySelector("[data-card-frame]"), "the card art band with the frame's edge over it, from the plate");
+  check(!!area?.querySelector("[data-card-avatar] .jzcard-av svg"), "the avatar inside the name area");
+  check(area?.querySelector("[data-card-name]")?.getAttribute("data-name-colour") === "name-colour.gold-leaf" && area?.querySelector("[data-card-name]")?.textContent === "Ana_Gold" && area?.querySelector("[data-you-tag]")?.textContent === "You" && (button?.getAttribute("aria-label") ?? "").includes("Ana_Gold (you)"), "the username in its name colour, the viewer's own row tagged You (“(you)” in its accessible name)");
+  check(!!area?.querySelector("img[data-card-tier='volt']"), "the rated emblem inside the name area");
+  check(!area?.querySelector("[data-card-pin]"), "the card's badges stay on the full card, not the band");
   const place = li.querySelector(".tn-place")!;
   const points = li.querySelector(".tn-points")!;
@@ -284,8 +286,8 @@ await section("strip", async () => {
   check(host.innerHTML === before, "an unchanged re-render leaves the DOM as it was (working rule 6)");
   await act(async () => void button?.click());
-  const full = document.querySelector("[data-card-sheet] [data-player-card]");
-  check(!!full && full.getAttribute("data-frame") === "frame.gold" && full.getAttribute("data-card-art") === "card-art.grid" && full.getAttribute("data-name-colour") === "name-colour.gold-leaf", "a tap opens the player's full card in a sheet");
-  check(!!full?.querySelector("[data-card-badge='friendly']") && full?.querySelector("[data-card-title]")?.textContent === "Rookie", "the full card has their badges and title");
-  check(document.querySelector("[data-card-sheet] .nameplate-sheet-line")?.textContent === "1st · 6 points", "the sheet's line is the row's place and points");
+  const full = document.querySelector("[data-card-sheet] [data-card-open] [data-card-size='full']");
+  check(!!full && full.getAttribute("data-frame") === "frame.gold" && full.getAttribute("data-card-art") === "card-art.grid" && full.querySelector("[data-card-name]")?.getAttribute("data-name-colour") === "name-colour.gold-leaf", "a tap opens the player's full card in a sheet");
+  check(!!full?.querySelector("[data-card-pin='friendly']") && full?.querySelector("[data-card-title]")?.textContent === "Rookie", "the full card has their badges and title");
+  check(document.querySelector("[data-card-sheet] [data-card-sheet-line]")?.textContent === "1st · 6 points", "the sheet's line is the row's place and points");
   await draw(React.createElement("ol", null));
   await draw(React.createElement(Board, { plate: TOP }));
@@ -297,7 +299,7 @@ await section("a hidden under-18", async () => {
   await draw(React.createElement(Board, { plate: HIDDEN }));
   const li = $("[data-arena-row]")!;
-  const el = li.querySelector("[data-nameplate='hidden']") as HTMLElement;
+  const el = li.querySelector("[data-card-kind='hidden']") as HTMLElement;
   const disc = el.querySelector("[data-hidden-disc]") as HTMLElement | null;
-  check(!!disc && (disc.textContent ?? "") === "" && !disc.getAttribute("style") && !el.querySelector("[data-initial], [data-player-badge]"), "a hidden under-18: a plain neutral disc, no initial and no colour");
+  check(!!disc && (disc.textContent ?? "") === "" && !/swatch|background|colou?r/.test(disc.getAttribute("style") ?? "") && !el.querySelector("[data-card-initial], [data-player-badge]"), "a hidden under-18: a plain neutral disc, no initial and no colour");
   check(!el.querySelector("svg") && !el.querySelector("img") && !el.querySelector("[data-jz='emblem']") && !el.querySelector("[data-frame]"), "a hidden under-18: no card art, frame, avatar, emblem or badges");
   check(el.textContent === HIDDEN_PLAYER_NAME && li.hasAttribute("data-hidden-player"), "a hidden under-18 shows Hidden player");
@@ -311,7 +313,7 @@ await section("a guest", async () => {
   await draw(React.createElement(Board, { plate: GUEST_PLATE }));
   const li = $("[data-arena-row]")!;
-  const el = li.querySelector("[data-nameplate='plain']") as HTMLElement;
+  const el = li.querySelector("[data-card-kind='guest']") as HTMLElement;
   check(el.querySelector("[data-player-badge]")?.getAttribute("data-player-badge") === "9", "a guest keeps colour and initial");
-  check(!el.querySelector("[data-card-strip]") && !el.querySelector("img") && !el.querySelector("[data-jz='emblem']") && !el.querySelector("[data-frame]"), "a guest: no card art, frame, avatar, emblem or badges");
+  check(!el.querySelector("[data-card-window]") && !el.querySelector("img") && !el.querySelector("[data-jz='emblem']") && !el.querySelector("[data-frame]"), "a guest: no card art, frame, avatar, emblem or badges");
   check(el.textContent?.includes("Gus") === true, "a guest shows Gus");
   check(!li.querySelector("button"), "a guest's row opens nothing (the shared nameplate rule: only a card opens)");
@@ -371,5 +373,5 @@ const eventView = (id: string, kind: string) =>
   ({ id, kind, status: "live", startsAt: Date.now() - 60_000, endsAt: Date.now() + 600_000, rounds: 5, pickLabel: "Mixed", title: "Test" }) as never;
 
-/** One board in a memory router (ArenaLive navigates to its duel), with its own NameplateSheet. */
+/** One board in a memory router (ArenaLive navigates to its duel), with its own PlayerCardSheet. */
 async function drawBoard(which: "arena" | "scoreAttack") {
   const ev = eventView(which === "arena" ? board.arena.eventId : board.scoreAttack.eventId, which === "arena" ? "arena" : "score_attack");
@@ -398,5 +400,5 @@ for (const which of ["arena", "scoreAttack"] as const) {
     const hidden = steps.find((x) => x.hasAttribute("data-hidden-player"));
     const guest = steps.find((x) => x.textContent?.includes("Gus"));
-    const account = steps.find((x) => !!x.querySelector("[data-mini-card]"));
+    const account = steps.find((x) => !!x.querySelector("[data-card-size='disc']"));
 
     // A hidden player: "Hidden player", no initial, colour, card art or username, nothing to open.
@@ -408,6 +410,6 @@ for (const which of ["arena", "scoreAttack"] as const) {
     check(
       !!hidden &&
-        playerPart.every((x) => !x.matches("[data-player-badge], [data-initial], [data-mini-card], [data-card-art], [data-frame], [data-avatar], [data-avatar-colour], [data-card-strip], [data-jz='emblem'], svg, img")) &&
-        !hidden.querySelector(".tn-pod-foot [data-player-badge], .tn-pod-foot [data-mini-card], .tn-pod-foot [data-card-art]"),
+        playerPart.every((x) => !x.matches("[data-player-badge], [data-initial], [data-card-size], [data-card-art], [data-frame], [data-avatar], [data-avatar-colour], [data-card-window], [data-jz='emblem'], svg, img")) &&
+        !hidden.querySelector(".tn-pod-foot [data-player-badge], .tn-pod-foot [data-card-size], .tn-pod-foot [data-card-art]"),
       `${label}: a hidden player's podium place has no colour, card art, frame, avatar or emblem (the medal alone under it)`,
     );
@@ -420,17 +422,17 @@ for (const which of ["arena", "scoreAttack"] as const) {
     const badge = guest?.querySelector("[data-player-badge]") as HTMLElement | null;
     check(badge?.getAttribute("data-player-badge") === "9" && (badge?.textContent ?? "").includes("G"), `${label}: a guest's podium place keeps colour and initial`);
-    check(!!guest && !guest.querySelector("[data-mini-card], [data-card-art], [data-frame], [data-card-strip]"), `${label}: a guest's podium place has no card`);
+    check(!!guest && !guest.querySelector("[data-card-size], [data-card-art], [data-frame], [data-card-window]"), `${label}: a guest's podium place has no card`);
     check(!!guest && !guest.querySelector("button, [data-open-card]"), `${label}: a guest's podium place opens nothing`);
 
-    // An account: the mini card from the board's own plate, no other call or fetch.
-    const mini = account?.querySelector("[data-mini-card]") as HTMLElement | null;
+    // An account: the ringed avatar from the board's own plate, no other call or fetch.
+    const mini = account?.querySelector("[data-card-size='disc']") as HTMLElement | null;
     check(
-      mini?.getAttribute("data-card-art") === "card-art.grid" && mini?.getAttribute("data-frame") === "frame.gold" && mini?.getAttribute("data-avatar") === "captain-joulz" && mini?.getAttribute("data-avatar-colour") === "7",
-      `${label}: an account's mini card is the board plate's card art, frame and avatar`,
+      mini?.getAttribute("data-tone") === "gold" && mini?.getAttribute("data-frame") === "frame.gold" && mini?.getAttribute("data-avatar") === "captain-joulz" && mini?.getAttribute("data-avatar-colour") === "7" && !!mini?.querySelector("[data-card-avatar] .jzcard-av svg"),
+      `${label}: an account's ringed avatar is the board plate's frame and avatar`,
     );
     const boardCall = which === "arena" ? "arenaBoard" : "scoreAttackBoard";
     check(calls.length > 0 && calls.every((c) => c === boardCall) && fetches === 0, `${label}: the podium fetches nothing of its own (only ${boardCall}; calls ${calls.join(", ") || "none"}, fetches ${fetches})`);
     await act(async () => void (account?.querySelector("button[data-open-card]") as HTMLElement | null)?.click());
-    check(document.querySelector("[data-card-sheet] [data-player-card]")?.getAttribute("data-frame") === "frame.gold", `${label}: a tap on an account's podium card opens their full card`);
+    check(document.querySelector("[data-card-sheet] [data-card-size='full']")?.getAttribute("data-frame") === "frame.gold", `${label}: a tap on an account's podium card opens their full card`);
 
     // Nobody twice: the rows start after the podium.
@@ -447,5 +449,5 @@ setTournamentsBackend(null);
 await section("wiring", async () => {
   const screen = readFileSync("src/components/tournaments/TournamentEvent.tsx", "utf8");
-  check((screen.match(/<PlateRow\b/g) ?? []).length === 2 && (screen.match(/plate=\{r\.plate\}/g) ?? []).length === 2 && /<NameplateStrip player=\{plate\}/.test(screen) && !/jz-row-title">\{r\.isMe \? "You" : r\.name\}/.test(screen), "both boards draw every row through the shared NameplateStrip");
+  check((screen.match(/<PlateRow\b/g) ?? []).length === 2 && (screen.match(/plate=\{r\.plate\}/g) ?? []).length === 2 && /<PlayerPlate player=\{cardPlayerFromNameplate\(plate\)\}/.test(screen) && !/<NameplateStrip/.test(screen) && !/jz-row-title">\{r\.isMe \? "You" : r\.name\}/.test(screen), "both boards draw every row through the shared PlayerPlate");
   check(!existsSync("src/components/tournaments/TournamentPlate.tsx") && !/TournamentPlate|tn-plate/.test(screen + readFileSync("src/polish-layout/tournaments.css", "utf8")), "TournamentPlate and its styles are gone (one strip in the app)");
   check(!/tournamentsBackend\(\)\.then\(\(b\) => b\?\.(publicCard|cardBadges)|getPublicCard|cardBadgesFn/.test(screen), "the rows fetch nothing: their plates come with the board (one call per page)");
```

## Pending: the Friends rows on the card band (Joe, 5 Dec 2026)

Joe asked for the Friends rows to draw the card band, not the ringed disc. That changes three of the lines approved above. **These three replacements are not committed** (friends-ui-check fails 3 on the branch until they are). Applied, run and reverted: 60 passed, 0 failed. The band now also carries `data-avatar` and `data-avatar-colour`, as the disc and full card do, so the row line can still check the avatar, and it now checks the card art too.

```diff
diff --git a/scripts/friends-ui-check.tsx b/scripts/friends-ui-check.tsx
index fa51e24b5..45c35feff 100644
--- a/scripts/friends-ui-check.tsx
+++ b/scripts/friends-ui-check.tsx
@@ -342,10 +342,10 @@ const ACCOUNT = {
   await settle(60);
-  // Changed with Joe's approval, 5 Dec 2026 (stage 6 PR 8: friends draw the ringed avatar in rows and the opened full card).
-  const priya = $(`[data-friend='${uid(1)}'] [data-card-size='disc']`);
+  // Changed with Joe's approval, <date> (stage 6 PR 8: friends' rows draw the card art band, Joe's rule of 5 Dec 2026).
+  const priya = $(`[data-friend='${uid(1)}'] [data-card-size='band']`);
   check(
-    priya?.getAttribute("data-frame") === "frame.gold" && priya.getAttribute("data-tone") === "gold" && priya.getAttribute("data-avatar") === "pinball" && priya.getAttribute("data-avatar-colour") === "7",
-    "a friend's row draws their ringed avatar: frame metal, avatar and colour",
+    priya?.getAttribute("data-frame") === "frame.gold" && priya.getAttribute("data-tone") === "gold" && priya.getAttribute("data-card-art") === "card-art.bolt-stripes" && priya.getAttribute("data-avatar") === "pinball" && priya.getAttribute("data-avatar-colour") === "7",
+    "a friend's row draws their card band: frame metal, card art, avatar and colour",
   );
-  check(!!priya?.querySelector("[data-card-avatar] .jzcard-av svg"), "the disc draws the avatar inside the frame's ring");
-  check($(`[data-friend-request] [data-card-size='disc']`)?.getAttribute("data-frame") === "frame.silver", "a request's row draws the sender's ringed avatar");
+  check(!!priya?.querySelector("[data-card-window] .jzcard-art") && !!priya.querySelector("[data-card-avatar] .jzcard-av svg") && priya.querySelector("[data-card-name]")?.textContent === "Priya", "the band draws the card art edge to edge, the avatar in the frame's ring and the name along the bottom");
+  check($(`[data-friend-request] [data-card-size='band']`)?.getAttribute("data-frame") === "frame.silver", "a request's row draws the sender's card band");
   check(!$(`[data-friend='${uid(4)}'] [data-card-size]`) && !!$(`[data-friend='${uid(4)}'] .fr-badge`), "a friend whose card couldn't be read keeps their colour and initial");
```
