/** Writes index.html: bun gallery.ts */
type Shot = [string, string];
type Dir = { name: string; tag?: string; shots: Shot[]; text: string[] };
type Feature = { id: string; title: string; lead: string; best: string; joulz: string; dirs: [Dir, Dir]; pick: string; film?: boolean; places: [string, string, string]; server: string[]; earned: string[]; bought: string[]; never: string };
const W = { Home: "home", "Career page": "career", "Match report": "report" };
const F: Feature[] = [
  { id: "seasons", title: "Seasons", lead: "The season machinery is mostly built: an eight-week clock, placement, rewards and the reset. What’s missing is the feeling. Today a season ends with a small notice.",
    best: "The best ranked games make the badge the prize. League of Legends and Rocket League give something at the end of a season that can never be won again, and Rocket League makes you win matches at a rank to earn its reward, not just touch it.",
    joulz: "Your tier emblem gets a plate. The plate says which season, and carries a stud for every ten Ranked wins, up to five. So two Volt players look different: one visited, one fought for it. A rating shows how good you are; the studs show you turned up.",
    dirs: [
      { name: "A. The emblem", tag: "My pick", shots: [["1a1", "Placement, three played"], ["1a2", "The season’s last day"]], text: ["Placement builds the emblem. Each match lights a fifth of the ring, and the range of tiers you might land in closes from both sides, so a loss is still progress.", "On the last day the emblem is struck once, with its plate, and you see exactly what is yours to keep and where the next season starts you."] },
      { name: "B. The story", shots: [["1b1", "The season page"], ["1b2", "The recap, last of five cards"]], text: ["The season is a climb you can look at any day: eight weeks, the tiers as ground, and three things still to play for.", "It ends as five cards you tap through: your climb, your best run, your game, your rival, then one to share."] } ],
    pick: "A first, because the emblem then does its job on every card, every Match found page and every report. B’s last card is the natural thing to put behind A’s Share button, so nothing is wasted.",
    places: ["In the final week only: days left, and what finishing here keeps.", "A cabinet of every season you finished. The current one is still being earned.", "The plate on your emblem, days left, and wins to the next stud."],
    server: ["Already there: the season clock, 5 then 3 placement matches, peak tier, rewards, the reset and the close.", "New: one row per player per season, written once at the close (final tier, rating, wins, matches, share of players below). Nothing old is rewritten.", "New: a “seen it” mark, so the ceremony plays once, and the placement range sent as tiers only. The hidden rating stays hidden."],
    earned: ["The emblem with its season plate and studs, the tier card art, the season frame, the title. All kept for good."],
    bought: ["How the ceremony looks: a different burst or sound when your emblem is struck."],
    never: "Tier, studs, plates, placement matches, a softer reset or protection from a loss." },
  { id: "rivals", title: "Rivals", lead: "Joulz already knows your record against everyone you have met live, and already offers a rematch for a few seconds. It just never makes a story of it.",
    best: "Chess.com puts your lifetime score beside an opponent you know, and fighting games settle arguments with “first to five”. Both turn a stranger into a name you remember.",
    joulz: "Fifth live meeting, over at least two days, and you are rivals. Nobody has to ask. Joulz rounds are identical for both players, so a rivalry here is unusually fair, and the record can say something true: you own Top Bins, Finn owns Hover.",
    dirs: [
      { name: "A. The record", shots: [["2a1", "Match found"], ["2a2", "The whole record"]], text: ["The Match found page keeps its layout and turns into a boxing card: the score between you, the last five, and the game each of you owns.", "One page holds the whole history: your lead match by match, and the games each of you wins."] },
      { name: "B. The bolt", tag: "My pick", shots: [["2b1", "Match found, at set point"], ["2b2", "The set is won"]], text: ["Rivals play sets, first to five wins. The winner takes the bolt and keeps it beside their name whenever you two meet, until they lose a set.", "A lead of 13–9 never changes hands. A bolt does, so the player who is behind always has something to play for tonight."] } ],
    pick: "B, with A’s record page behind it. Sets can be worked out from matches already stored, so the bolt starts with real history on day one.",
    places: ["Only when a rival is online. One line, one button.", "The Rivals tab opens on your biggest rival and the set you are in.", "What this match did to the rivalry, above the rating."],
    server: ["Already there: every match, the head-to-head count and the rematch window.", "New: a read that works out sets and the holder from the stored matches. No new table for it.", "New: a challenge that stays open for a day and starts a live match when you are both on, and a private mute for each rival.", "Kept: from the fourth match in a day the pair moves no rating and earns no Joules. The set still counts, and the page says so before you play.", "Kept: blocked, hidden, guest and deleted players never appear, nor anyone under 18 who isn’t your friend."],
    earned: ["The bolt. The Revenge badge that already exists."],
    bought: ["Your side of the Match found page: entrance effects, and a line you say when you win a set, picked from a safe list."],
    never: "The bolt, a set, a rematch, or seeing a rival’s weak games before a match when they can’t see yours." },
  { id: "mastery", title: "Mastery", lead: "There are 103 Ranked games, and today being brilliant at one of them shows up only as a best score.",
    best: "League’s champion mastery proved people chase progress in one thing they love. Its weakness is that hours played can stand in for skill. Sport does it better: a batting average can go down.",
    joulz: "Each game charges like a battery: five cells, each filled by one clear thing you did. No hours, no points, no decay. It joins up with what exists: the first three cells are the Practice stars, and the names Adept and Master are the ones already approved for the player card.",
    dirs: [
      { name: "A. Five cells", tag: "My pick", shots: [["3a1", "One game"], ["3a2", "Every game"]], text: ["Three Practice stars, then prove it against a real opponent, then win three times at 175 or better. The next step is always one sentence.", "The wall is the collection. A full game gets a platinum edge you can spot from across the room."] },
      { name: "B. Your average", shots: [["3b1", "One game"], ["3b2", "Your games as a table"]], text: ["The average of your last ten scores in a game, your place in the world and among friends. It moves both ways, so it stays alive after you have mastered the game.", "The career page’s Games tab becomes a sports table: average, best, won and lost."] } ],
    pick: "A first. B is lovely but needs scores to fill it, so I’d add it once trials have run for a season.",
    places: ["When one step from a new cell, and never two days running.", "Your four closest games, above Best scores.", "Five small cells under each game you just played."],
    server: ["A catch I found: with 103 games, any one of them turns up about once in 34 Mixed matches. Mastery through Ranked alone would be luck.", "So I added the trial: once a day per game, dealt and graded by the server, against a recorded run, no rating at stake.", "New: a mastery row per player per game, moved only by the server when a match or trial settles, and a trials table with one go a day.", "Direction B also needs a nightly count for places and shares."],
    earned: ["Cells, Adept and Master, and the line on your player card."],
    bought: ["Nothing here. Looks for a game (skins, boards) stay in the shop as they are, and never depend on mastery."],
    never: "Cells, stars, extra trials or a second go today." },
  { id: "moment", title: "Best moment", film: true, lead: "The report already names a best moment in words. Joulz also stores how every round was played, and can already play all 46 Ranked arcade games back. So the moment can be seen.",
    best: "Overwatch’s Play of the Game works because it is short, picked for you, and arrives while you still care. Rocket League’s players share goals because the replay is one tap away.",
    joulz: "No screen recording and no upload. The app replays the round from what is stored, finds the moment, slows down where it matters and adds the score. This clip is real: a stored round of Top Bins that scored 200, drawn by the app’s own replay code.",
    dirs: [
      { name: "A. The clip", tag: "My pick", shots: [["4a1", "Pick and share"], ["4a2", "What a friend sees"]], text: ["Six seconds, upright, with the players, the score and one line of caption. You can choose between three moments. Your opponent’s name is hidden unless you are friends.", "The link opens a page that plays it in the browser and offers the same deal, so a clip brings somebody straight into a game."] },
      { name: "B. The card", shots: [["4b1", "The card"], ["4b2", "Your collection"]], text: ["The same moment as one picture, with the ball’s whole flight drawn in. Numbered and dated. The frame is gold only when the moment won the match.", "Cards collect in an album, and you can pin one to your player card."] } ],
    pick: "A, with B’s picture as its cover. Making the card first gets sharing working on every phone; the clip then builds on it.",
    places: ["Once a week, your best one. Tap to play.", "Your three latest, playable.", "The purple card becomes the replay itself, and moves up under the score."],
    server: ["Already there: stored rounds, the replay, the list of what counts as a moment and how much, and the share sheet.", "New: a small row per kept moment (match, game, where it starts and ends, a public code). No video is ever stored.", "New: you may replay your own Ranked rounds, win or lose. Today a replay only opens for a room’s round winner.", "New: a public page for a shared code, which stops working if you delete the moment or your account.", "Risk: turning the replay into a video happens on the phone, and phones differ. Where it can’t, share the card and the link.", "Puzzles have no camera moment, so they show the solve speeded up. 11 of the 57 Ranked puzzles can do that today; the rest get the card."],
    earned: ["The moments themselves, and the number on each card."],
    bought: ["Caption styles, end cards and card frames, as looks only. Joulz Plus could keep more than the latest 50."],
    never: "The slow motion, the share button, or a clean clip. Sharing is free, and there is no paid way to remove the Joulz name." },
];
const ADDED: [string, string][] = [
  ["Studs on the emblem", "Ten Ranked wins each, five at most. Turning up is worth showing too."],
  ["The final week", "The last seven days have their own line on Home and in the report. A deadline is what makes a season a season."],
  ["The bolt", "One object that changes hands between two people."],
  ["The day-long challenge", "So a rivalry doesn’t depend on tapping Rematch within eight seconds."],
  ["The mastery trial", "One go a day at the game you love, without waiting for Ranked to deal it."],
  ["A link that plays", "A shared moment opens on the same deal, with no account needed."],
  ["One line on Home", "Four features could mean four new panels. Instead they share a single line, and only the most pressing one shows."],
];
const ORDER: [string, string, string][] = [
  ["1. Seasons, the emblem and the last day", "Medium", "The server is nearly done and Season 1 will end with only a notice if we don’t. It is also the only one with a deadline."],
  ["2. Rivals, the bolt", "Small to medium", "Built from matches already stored, so it feels alive on its first day."],
  ["3. Best moment, the card then the clip", "Large", "The best way to bring in new players, and the riskiest, because of video on phones. The card is a safe first half."],
  ["4. Mastery, the cells and the trial", "Large", "Needs new tables and a new way to play. Worth doing properly, after the other three."],
];
const ASK = ["Seasons: A, B, or A with B’s recap behind Share?", "Rivals: the bolt, the plain record, or both as I suggest?", "Mastery: happy with a trial that isn’t Ranked, once a day per game?", "Best moment: is it right to hide the opponent’s name unless you are friends?", "Is Seasons first the right order?"];
const TOP: Record<string, [string, string, string, string]> = {
  seasons: ["1a2", "Your emblem carries its season, and a stud for every ten wins.", "1b1", "The season as a climb, then a recap to share."],
  rivals: ["2a2", "The whole history between you, and who owns which game.", "2b2", "Sets, first to five wins. The winner holds the bolt."],
  mastery: ["3a1", "Five cells for each game, each filled by one thing you did.", "3b1", "The average of your last ten scores, and your place."],
  moment: ["4a1", "A six-second clip made from the stored round.", "4b1", "One picture with the whole flight drawn in."],
};
const img = (id: string, alt: string) => `<img src="shots/${id}.webp" width="390" height="844" alt="${alt}" loading="lazy">`;
const fig = ([id, cap]: Shot) => `<figure>${img(id, cap)}<figcaption>${cap}</figcaption></figure>`;
const list = (a: string[]) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const feature = (f: Feature, i: number) => `<section id="${f.id}"><h2>${i + 1}. ${f.title}</h2><p class="lead">${f.lead}</p>
<div class="think"><div><h3>What the best do</h3><p>${f.best}</p></div><div><h3>What suits Joulz</h3><p>${f.joulz}</p></div></div>
${f.film ? `<div class="film"><video src="frames/moment.mp4" poster="frames/moment-poster.webp" width="360" height="640" controls loop muted playsinline></video><div><h3>The clip, playing</h3><p>Six seconds, 720 by 1280, under 1 MB. Real time up to the strike, slow while the ball is in the air, then real time again.</p><p>It was made here with the same replay code the app uses, from a round stored for our tests. The names and the match around it are made up.</p></div></div>` : ""}
<div class="dirs">${f.dirs.map((d, k) => `<article id="${f.id}-${"ab"[k]}"><h3>${d.name}${d.tag ? `<span class="tag">${d.tag}</span>` : ""}</h3><div class="pair">${d.shots.map(fig).join("")}</div>${d.text.map((t) => `<p>${t}</p>`).join("")}</article>`).join("")}</div>
<p class="pick"><b>What I’d do.</b> ${f.pick}</p>
<h3 class="gap">Where it shows</h3><div class="places">${Object.entries(W).map(([n, k], j) => `<figure>${img(`${i + 1}${k}`, `${f.title} on the ${n}`)}<figcaption><b>${n}</b>${f.places[j]}</figcaption></figure>`).join("")}</div>
<div class="needs"><div><h3>Server and database</h3>${list(f.server)}</div><div><h3>Earned</h3>${list(f.earned)}<h3>Could be bought</h3>${list(f.bought)}<h3>Never sold</h3><p>${f.never}</p></div></div></section>`;
const top = (f: Feature) => { const t = TOP[f.id]!; return `<div class="vs"><h2>${f.title}</h2><div>${f.dirs.map((d, i) => `<a href="#${f.id}-${"ab"[i]}">${img(t[i * 2]!, `${f.title}, direction ${d.name}`)}<b>${d.name}</b>${d.tag ? `<span class="tag">${d.tag}</span>` : ""}<span>${t[i * 2 + 1]}</span></a>`).join("")}</div></div>`; };
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Joulz: making Ranked a sport</title>
<meta name="claude:search" content="Mockups for four Ranked features in the Joulz game app: seasons, rivals, single-game mastery and a shareable best moment. Two directions each at phone size, with where they appear, what the server needs, what is earned or bought, and a build order.">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
@font-face{font-family:Archivo;src:url(fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root{color-scheme:dark}*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:76px}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:#121825;color:#EEF2FF;font:400 17px/1.55 Archivo,system-ui,sans-serif;-webkit-text-size-adjust:100%}
main,header{max-width:1240px;margin:0 auto;padding:0 20px}header{padding-top:52px}h1,h2,h3,p,ul,figure{margin:0}
h1{max-width:15ch;font-size:clamp(38px,7vw,68px);font-weight:900;font-stretch:120%;line-height:1.04;text-wrap:balance}h2{font-size:clamp(30px,4.6vw,44px);font-weight:900;font-stretch:118%;line-height:1.1}h3{font-size:20px;font-weight:800;font-stretch:108%;line-height:1.3}
p{max-width:68ch;text-wrap:pretty}.lead{margin-top:12px;font-size:20px;line-height:1.5;color:#D6E0F4}header .lead{margin-top:18px}
nav{position:sticky;top:0;z-index:5;margin-top:26px;background:#121825f2;border-block:1px solid #2A375F}nav div{display:flex;gap:4px;max-width:1240px;margin:0 auto;padding:6px 12px;overflow-x:auto;scrollbar-width:none}nav a{flex:none;padding:11px 12px;border-radius:10px;color:#D6E0F4;font-size:15px;font-weight:700;text-decoration:none}nav a:hover{background:#22305A}a:focus-visible{outline:3px solid #22E4FF;outline-offset:2px}
section{padding:56px 0 20px}#pairs{padding-top:30px}section+section{border-top:1px solid #2A375F;margin-top:36px}
.tops{display:grid;grid-template-columns:1fr 1fr;gap:48px 40px;margin-top:26px}.vs h2{font-size:30px;margin-bottom:12px}.vs>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}.vs a{color:inherit;text-decoration:none}.vs img{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 0 0 1px #344674}.vs b{display:block;margin-top:10px;font-size:18px;font-weight:800;line-height:1.25}.vs .tag{display:inline-block;margin-top:6px}.vs span:last-child{display:block;margin-top:6px;color:#C6D3EA;font-size:15px;line-height:1.4}
.think div,.needs>div,.card{padding:18px;border-radius:16px;background:linear-gradient(168deg,#22305A,#121B38);box-shadow:inset 0 0 0 1px #344674}
.think{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:22px}.think h3{margin-bottom:6px}.think p{color:#C6D3EA}
.dirs{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:34px}.dirs article>h3{display:flex;align-items:center;gap:12px;margin-bottom:14px;font-size:25px;font-weight:900}.dirs p{margin-top:12px;color:#C6D3EA}.tag{padding:3px 10px;border-radius:8px;background:#EEF2FF;color:#121825;font-size:14px;font-weight:800;font-stretch:100%}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure img{display:block;width:100%;height:auto;border-radius:18px;box-shadow:0 0 0 1px #344674,0 16px 36px #0207147a}figcaption{margin-top:10px;font-size:15px;line-height:1.4;color:#C6D3EA}figcaption b{display:block;color:#EEF2FF;font-size:17px}
.pick{max-width:none;margin-top:28px;padding:16px 18px;border-radius:14px;background:#1C2A52}.gap{margin:34px 0 14px;font-size:25px;font-weight:900}
.places{display:grid;grid-template-columns:repeat(3,minmax(0,300px));gap:22px}.needs{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:30px}.needs ul{margin:8px 0 18px;padding-left:20px;color:#C6D3EA}.needs li+li{margin-top:7px}.needs p{margin-top:8px;color:#C6D3EA}
.film{display:grid;grid-template-columns:300px 1fr;align-items:center;gap:28px;margin-top:28px}.film video{display:block;width:100%;height:auto;border-radius:18px;background:#000;box-shadow:0 0 0 1px #344674}.film p{margin-top:10px;color:#C6D3EA}
.all{display:grid;grid-template-columns:320px 1fr;gap:40px;margin-top:26px;align-items:start}dl{margin:0}dt{font-size:18px;font-weight:800}dd{margin:2px 0 16px;color:#C6D3EA}
.order{display:grid;gap:12px;margin:24px 0 0;padding:0;list-style:none}.order li{display:grid;grid-template-columns:minmax(0,1.1fr) 130px minmax(0,1.5fr);gap:20px;align-items:baseline}.order span{color:#C6D3EA}.order i{font-style:normal;font-weight:700;color:#8FE9FF}
.ask{margin:18px 0 0;padding-left:22px;font-size:19px}.ask li+li{margin-top:10px}footer{max-width:1240px;margin:30px auto 0;padding:24px 20px 60px;color:#B0BCDA;font-size:15px;border-top:1px solid #2A375F}
@media (max-width:900px){.tops{grid-template-columns:1fr}.dirs{grid-template-columns:1fr;gap:44px}.needs{grid-template-columns:1fr}.all{grid-template-columns:1fr}.all figure{max-width:340px}.order li{grid-template-columns:1fr;gap:4px}}
@media (max-width:620px){section{padding-top:40px}.think,.film{grid-template-columns:1fr}.film video{max-width:320px;margin:0 auto}.pair,.places{display:flex;gap:12px;margin-inline:-20px;padding:2px 20px 6px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:20px;scrollbar-width:none}.pair figure,.places figure{flex:0 0 78%;max-width:320px;scroll-snap-align:start}}
</style></head><body>
<header><h1>Making Ranked a sport</h1><p class="lead">Four features, two directions each, drawn inside the real Home, career, Match found and match report pages. Nothing is built. Every picture tells one story: you beat Finn 2–1 on the last kick.</p></header>
<nav aria-label="Sections"><div><a href="#pairs">A or B</a>${F.map((f) => `<a href="#${f.id}">${f.title}</a>`).join("")}<a href="#together">Together</a><a href="#order">What first</a><a href="#ask">Your view</a></div></nav>
<main><section id="pairs" aria-label="The two directions for each feature"><p class="lead">A on the left, B on the right. Tap a picture for more about it.</p><div class="tops">${F.map(top).join("")}</div></section>
${F.map(feature).join("\n")}
<section id="together"><h2>All four, and what I added</h2><p class="lead">The risk is a report with four features shouting. This is all of them at once, in the order I’d want to read it: did I win, what it means between us, what I gained, the moment, then the games.</p><div class="all"><figure><img src="shots/all.webp" width="390" height="975" alt="One match report with the bolt, the season emblem, the replay and mastery cells" loading="lazy"><figcaption>The whole report, slightly taller than one screen</figcaption></figure><div><h3 style="margin-bottom:14px">Beyond the four you asked for</h3><dl>${ADDED.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></div></div></section>
<section id="order"><h2>What I’d build first</h2><ol class="order">${ORDER.map(([a, b, c]) => `<li class="card"><b>${a}</b><i>${b}</i><span>${c}</span></li>`).join("")}</ol></section>
<section id="ask"><h2>Your view</h2><ol class="ask">${ASK.map((a) => `<li>${a}</li>`).join("")}</ol></section></main>
<footer>Names, ratings, places and shares are made up. The Top Bins, Wavefront, Slipstream, Moon Climb, Orbit and Coral Pop pictures are real rounds from the app’s test recordings, drawn by its own replay code. Tier names and the Volt card art are the app’s current ones and still under review. Drawn at 390 by 844 in the dark theme; light, smaller phones and real devices are not checked yet.</footer>
</body></html>`;
await Bun.write(new URL("./index.html", import.meta.url).pathname, html);
if (/…/.test(html.replace(/<style>[\s\S]*?<\/style>/, ""))) console.log("ellipsis!");
console.log(html.length);
