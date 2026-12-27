/** Writes index.html: bun gallery.ts */
import { existsSync } from "node:fs";
type Shot = [string, string];
interface Feature { id: string; n: number; title: string; lead: string; notes: string[]; screens: Shot[]; places: Shot[] }
const F: Feature[] = [
  { id: "seasons", n: 1, title: "Seasons", lead: "The season as a story. One page to follow it while it runs, then five cards when it ends, the last one to share.",
    screens: [["1a", "The season page"], ["1b", "The last card"]],
    notes: ["The last card has no graph now. The emblem takes the space, with its three division lights under it.", "The season page keeps its line, because that is where you follow the climb.", "The studs from round one are gone. The new emblems already carry three lights, and two rows of lights would be hard to read."],
    places: [["1home", "In the final week only"], ["1career", "Every season you have played"], ["1report", "Days left, and how close your season best is"]] },
  { id: "rivals", n: 2, title: "Rivals", lead: "The clean layout, holding the plain record. No bolt and no sets.",
    screens: [["2a", "Before the match"], ["2b", "After it, and from the career page"]],
    notes: ["Before: the score between you, the last five, and the game each of you owns.", "After: who leads, the games each of you wins, this season, and when you first met.", "On the small phone the last row of the record, this season and first met, is left out."],
    places: [["2home", "When your rival is online"], ["2career", "The Rivals tab"], ["2report", "What the match did to the record"]] },
  { id: "mastery", n: 3, title: "Mastery", lead: "The clean page for each game with your standing, and one row that shows how far you have got.",
    screens: [["3a", "One game"], ["3b", "All your games"]],
    notes: ["The row is the three Practice stars the app already has, then two cells you earn in Ranked. Proven is 175 or better once. Master is three wins at 175 or better.", "The same row, drawn small, sits under the game’s name everywhere, so progress reads the same in every place.", "“Top 5%” starts once you have five scores in a game. Until then it says how many you have."],
    places: [["3home", "When you are one step away"], ["3career", "Your closest games"], ["3report", "Under each game you just played"]] },
  { id: "moment", n: 4, title: "Best moment", lead: "The clip from the stored round, and a collection that shows your different games.",
    screens: [["4a", "Pick and share the clip"], ["4b", "Your collection"], ["4c", "What a friend’s link opens"]],
    notes: ["Every picture in the collection here is a clip you can play. The gold edge marks a moment that won the match.", "All 46 Ranked arcade games can make a clip today. Only 11 of the 57 Ranked puzzles can, so the rest would show a still picture.", "The third page comes with the clip: it is what the shared link opens."],
    places: [["4home", "Once a week, your best one"], ["4career", "Your latest three"], ["4report", "The moment plays in the report"]] },
];
const GROUND: Shot[] = [["1b", "Volt"], ["ground-spark", "Spark"], ["ground-charge", "Charge"], ["ground-surge", "Surge"], ["ground-storm", "Storm"], ["ground-lightning", "Lightning"], ["ground-top500", "Top 500"]];
const STORE: { t: string; none?: string; rows: [string, string, string][]; have: string; plan: string }[] = [
  { t: "Seasons", rows: [["A record of each finished season", "One row for each player and season, written once when the season closes", "Final tier, rating, the share of players below, won and lost, longest run, best game, main rival, moment of the season"], ["That the story has been seen", "A date on that same row", "So the cards open once. Today only players who earned a reward have such a mark"]],
    have: "The tier and rating after every Ranked match, the peak tier, the rewards and every game’s scores. The season page needs only these.",
    plan: "The share of players is overwritten each time the standings run, so it can’t be worked out later. If a season closes before this row exists, that number is lost. The row should go in first, before any screen." },
  { t: "Rivals", rows: [["A challenge to a rival", "One row for each challenge", "Who asked, who was asked, when, when it runs out, and how it ended. Today’s friend challenge is a set of rounds played apart, not a live match"]],
    have: "Every match between two players, with each game’s scores. The record, the last five, the games each wins, this season and first met all come from these, over your whole history from day one.",
    plan: "Only the Challenge button needs storage. Everything else needs one new read, so it can ship without a new table. Blocked, hidden, guest and deleted players stay out, as they do today." },
  { t: "Mastery", rows: [["Your standing in a game", "One row for each player and game, refreshed by a daily job", "Average of the last ten scores, how many scores, place, share of players, and last week’s average for the arrow"], ["Proven and Master", "One row for each player and game", "Wins so far at 175 or better, and the date each was reached, so neither is ever taken away"], ["The daily trial, if you want it", "One row for each go: player, game and day", "The deal, the recorded run faced, the score and the result"]],
    have: "The three Practice stars with their dates, and the score of every Ranked game with the version of the game it was played on.",
    plan: "An average should start again when a game’s scoring changes, or old and new scores would be mixed. The stored version makes that possible." },
  { t: "Best moment", rows: [["A kept moment", "One row for each moment", "Player, match, game, what kind of moment, where it starts and ends, the caption, and whether it is pinned"], ["A shared link", "One row for each link", "Its public code, whether the opponent’s name shows, and whether it has been turned off"]],
    have: "Every round’s deal and what the player did in it. The video is drawn again from that on the phone, so no video is ever stored. The other 46 Ranked puzzles keep too little to play back, so they get a still picture.",
    plan: "Two rules change. You would be able to replay your own Ranked rounds, won or lost: today a replay shows only the round winner’s. And a round with a kept moment must never be cleaned up." },
];
const ASK = ["Seasons: should the background take its colour from the player’s tier, or stay grey, gold and cyan for everyone?", "Rivals: should a match started with Challenge move your rating, or only count in the record?", "Mastery: do you want the daily trial? Without it, Proven and Master come from Ranked alone, and one game comes up about once in 34 Mixed matches.", "Best moment: should the opponent’s name be hidden on a shared clip unless you are friends?"];
const pic = (id: string, alt: string, small = false) => { const f = `shots/${id}${small ? "-s" : ""}.webp`; if (!existsSync(new URL(f, import.meta.url).pathname)) throw new Error(f); return `<img src="${f}" width="${small ? 375 : 390}" height="${small ? 667 : 844}" alt="${alt}" loading="lazy">`; };
const fig = ([id, c]: Shot, small = false, b = "") => `<figure>${pic(id, c, small)}<figcaption>${b ? `<b>${b}</b>` : ""}${c}</figcaption></figure>`;
const PL = ["Home", "Career page", "Match report"];
const section = (f: Feature) => `<section id="${f.id}"><h2>${f.n}. ${f.title}</h2><p class="lead">${f.lead}</p>
<div class="main n${f.screens.length}"><div class="row">${f.screens.map((s) => fig(s)).join("")}</div><ul class="notes">${f.notes.map((x) => `<li>${x}</li>`).join("")}</ul></div>
${f.id === "seasons" ? `<h3>The background, tried in every tier</h3><p>Graphite grey with two lights in it: the emblem’s own colour behind the emblem, and cyan at the foot. For Volt that gives your grey, gold and cyan. Where the emblem is already blue or rose, the second light is gold.</p><div class="row seven">${GROUND.map((g) => fig(g)).join("")}</div><div class="cmp"><div class="row two">${fig(["ground-storm-fixed", "Grey, gold and cyan for everyone"])}${fig(["ground-storm", "The tier’s own colour"])}</div><p>The same Storm player, both ways. This is the choice to make.</p></div>` : ""}
${f.id === "moment" ? `<div class="film"><video src="frames/moment.mp4" poster="frames/moment-poster.webp" width="360" height="640" controls loop muted playsinline></video><div><h3>The clip, playing</h3><p>Six seconds, upright, drawn by the app’s own replay code from a real stored round of Top Bins that scored 200. The match and names around it are made up.</p></div></div>` : ""}
<h3>Where it shows</h3><div class="row three">${f.places.map((p, i) => fig(p, false, PL[i])).join("")}</div>
<h3>On the small phone, 375 by 667</h3><div class="row small">${[...f.screens, ...f.places.map(([id], i): Shot => [id, PL[i]!])].map((s) => fig(s, true)).join("")}</div></section>`;
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Joulz: Ranked features, round two</title>
<meta name="claude:search" content="Second round of mockups for four Ranked features in the Joulz game app: seasons, rivals, single-game mastery and a shareable best moment. One design for each at two phone sizes, where each appears, and what the database would need to store.">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
@font-face{font-family:Archivo;src:url(fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}html{scroll-behavior:smooth;scroll-padding-top:76px}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:#1B1F28;color:#F1F4FA;font:400 17px/1.55 Archivo,system-ui,sans-serif;-webkit-text-size-adjust:100%}
h1,h2,h3,p,ul,ol,figure{margin:0}main,header{max-width:1240px;margin:0 auto;padding:0 20px}
.top{background:radial-gradient(60% 90% at 78% 30%,#8a6a2688,transparent 74%),radial-gradient(50% 80% at 104% 100%,#1c8ba088,transparent 72%),linear-gradient(162deg,#59616f,#363d49 44%,#1B1F28)}
header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);align-items:center;gap:40px;padding-block:44px}
h1{font-size:clamp(38px,5vw,60px);font-weight:900;font-stretch:120%;line-height:1.05;text-wrap:balance}h2{font-size:clamp(30px,4.6vw,44px);font-weight:900;font-stretch:118%;line-height:1.1}h3{margin:44px 0 14px;font-size:23px;font-weight:900;font-stretch:108%;line-height:1.25}h3+p{margin-bottom:16px}
p{max-width:68ch;color:#CFD6E3;text-wrap:pretty}.lead{margin-top:12px;font-size:20px;line-height:1.45;color:#E4E9F2}
.lineup{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.lineup a{color:inherit;font-weight:800;font-size:15px;text-align:center;text-decoration:none}.lineup img{margin-bottom:8px}
img{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 0 0 1px #ffffff24}
nav{position:sticky;top:0;z-index:5;background:#1B1F28f4;border-block:1px solid #3A4250}nav div{display:flex;gap:4px;max-width:1240px;margin:0 auto;padding:6px 12px;overflow-x:auto;scrollbar-width:none}nav a{flex:none;padding:11px 12px;border-radius:10px;color:#E4E9F2;font-size:15px;font-weight:700;text-decoration:none}nav a:hover{background:#323A48}a:focus-visible{outline:3px solid #22E4FF;outline-offset:2px}
section{padding:52px 0 26px}section+section{border-top:1px solid #3A4250;margin-top:30px}
.main{display:grid;grid-template-columns:minmax(0,680px) minmax(0,1fr);gap:40px;margin-top:26px;align-items:start}.main .row{grid-template-columns:1fr 1fr}.main.n3{grid-template-columns:1fr}.main.n3 .row{grid-template-columns:repeat(3,minmax(0,330px))}
.row{display:grid;gap:18px}.three{grid-template-columns:repeat(3,minmax(0,330px))}.small{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.seven{grid-template-columns:repeat(7,1fr);gap:10px}.two{grid-template-columns:repeat(2,1fr)}
figcaption{margin-top:9px;font-size:15px;line-height:1.4;color:#CFD6E3}figcaption b{display:block;color:#F1F4FA;font-size:17px}
.notes{margin:0;padding-left:20px}.notes li{max-width:62ch;color:#E4E9F2}.notes li+li{margin-top:12px}
.cmp{display:grid;grid-template-columns:minmax(0,560px) 1fr;align-items:center;gap:30px;margin-top:30px}
.film{display:grid;grid-template-columns:280px 1fr;align-items:center;gap:28px;margin-top:40px}.film video{display:block;width:100%;height:auto;border-radius:16px;background:#000}.film h3{margin-top:0}
.all{display:grid;grid-template-columns:330px 1fr;gap:40px;margin-top:24px;align-items:start}
.store{margin-top:26px;padding:20px;border-radius:18px;background:#262C38;box-shadow:inset 0 0 0 1px #3F4857}.store h3{margin:0 0 12px}.store dl{display:grid;gap:10px;margin:0}.store dl div{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1fr) minmax(0,1.4fr);gap:18px;padding:12px 0;border-top:1px solid #3F4857}.store dt{font-weight:800}.store dd{margin:0;color:#CFD6E3;font-size:16px;line-height:1.45}.store dd:last-child{color:#F1F4FA}.store p{max-width:none;margin-top:12px}.store p b{color:#F1F4FA}
.ask{margin:18px 0 0;padding-left:24px;font-size:19px}.ask li{max-width:70ch}.ask li+li{margin-top:12px}footer{max-width:1240px;margin:24px auto 0;padding:22px 20px 60px;border-top:1px solid #3A4250}footer p{max-width:none;font-size:15px;color:#B9C1CF}
@media (max-width:900px){header{grid-template-columns:1fr;gap:26px}.main,.all,.cmp{grid-template-columns:1fr;gap:24px}.all figure{max-width:340px}.store dl div{grid-template-columns:1fr;gap:3px}.seven,.small{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:-20px;padding:2px 20px 6px;scroll-padding:20px;scrollbar-width:none}.seven figure,.small figure{flex:0 0 200px;scroll-snap-align:start}}
@media (max-width:620px){header{padding-block:32px}.lineup{gap:8px}.lineup a{font-size:12.5px}.lineup img{border-radius:9px}section{padding-top:40px}.main .row,.main.n3 .row,.three{display:flex;gap:12px;margin-inline:-20px;padding:2px 20px 6px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:20px;scrollbar-width:none}.main .row figure,.three figure{flex:0 0 80%;scroll-snap-align:start}.small figure{flex-basis:72%}.seven figure{flex-basis:56%}.two{gap:12px}.film{grid-template-columns:1fr}.film video{max-width:300px;margin:0 auto}}
</style></head><body>
<div class="top"><header><div><h1>Ranked features, round two</h1><p class="lead">One design for each feature, built from your picks, with the new Flight emblems. Both players have 16-character names on every page.</p></div><div class="lineup">${([["1b", "seasons", "Seasons"], ["2b", "rivals", "Rivals"], ["3a", "mastery", "Mastery"], ["4a", "moment", "Best moment"]] as const).map(([i, h, t]) => `<a href="#${h}">${pic(i, t)}${t}</a>`).join("")}</div></header></div>
<nav aria-label="Sections"><div>${F.map((f) => `<a href="#${f.id}">${f.title}</a>`).join("")}<a href="#together">Together</a><a href="#store">What to store</a><a href="#ask">Your view</a></div></nav>
<main>${F.map(section).join("\n")}
<section id="together"><h2>All four on one report</h2><div class="all"><figure><img src="shots/all.webp" width="390" height="981" alt="One match report with the rivalry, the season, the clip and mastery" loading="lazy"></figure><div><p class="lead" style="margin-top:0">Did I win, what it means between us, what I gained, the moment, then the games.</p><p style="margin-top:14px">It is about one and a half phone screens tall on a normal phone, so it scrolls under the buttons.</p></div></div></section>
<section id="store"><h2>What needs storing</h2><p class="lead">Checked against the database as it stands on the batch branch. Only what is missing today is listed as new.</p>${STORE.map((s) => `<div class="store"><h3>${s.t}</h3><dl>${s.rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd><dd>${c}</dd></div>`).join("")}</dl><p><b>Already stored.</b> ${s.have}</p><p><b>For the plan.</b> ${s.plan}</p></div>`).join("")}</section>
<section id="ask"><h2>Your view</h2><p class="lead">What do you think of each design? These four choices also change what gets built.</p><ol class="ask">${ASK.map((a) => `<li>${a}</li>`).join("")}</ol></section></main>
<footer><p>Ratings, places and shares of players are made up. The emblems are cut from Codex’s round-two sheets (PR 1009), so they show the Flight shapes as picked; final files will be sharper, and the app’s tier colours will need to follow them. Moments shown in the collection are real rounds from the app’s test recordings. Dark theme only; nothing has been tried on a real phone.</p></footer>
</body></html>`;
await Bun.write(new URL("./index.html", import.meta.url).pathname, html);
if (/…/.test(html)) console.log("ellipsis!"); console.log(html.length);
