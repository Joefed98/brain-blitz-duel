/** Writes index.html: bun gallery.ts */
import { existsSync } from "node:fs";
import { SETS } from "./sheets";
type Shot = [string, string];
interface Feature { id: string; title: string; lead: string; took: string[]; screens: Shot[]; places: Shot[]; small: string[] }
const F: Feature[] = [
  { id: "seasons", title: "Seasons", lead: "Your season is told once as a short story. From then on it opens straight to the finish card.",
    took: ["<b>The finish card is Codex’s.</b> One large emblem in its dial, your tier, and four facts. It is the story’s last page and the season’s home afterwards.", "<b>One live target.</b> “5 more points for a new best” replaces the three gaps. It names the nearest of a new best, the next tier and last season’s finish.", "<b>I drew the four pages before the card,</b> so you can see the whole story. They were only described before.", "When you share the card, your rival’s name is left off."],
    screens: [["1a", "While it runs"], ["1b", "The story’s last page"], ["1c", "Every time after that"]], places: [["1home", "In the final week"], ["1career", "Every season you have played"], ["1report", "How close a new best is"]], small: ["1a", "1b", "1c", "1s1", "1s2", "1s3", "1s4"] },
  { id: "rivals", title: "Rivals", lead: "You are on the left on every page, your number is gold, and the match is explained by the game that swung it.",
    took: ["<b>Season by season.</b> The split sits under the overall record, before and after the match, and in the Rivals tab.", "<b>The swing.</b> If the match went to a last game, that game swung it. If not, it is the game the winner won by most.", "<b>Both tiers light the page before a match:</b> yours on the left, theirs on the right.", "“You lead by four” and the two-colour bar are gone, because the score already says it."],
    screens: [["2a", "Before the match"], ["2b", "After it"]], places: [["2home", "When your rival is online"], ["2career", "The Rivals tab"], ["2report", "The record and the swing"]], small: ["2a", "2b"] },
  { id: "mastery", title: "Mastery", lead: "Each game page opens with the next thing to do, in words.",
    took: ["<b>The next goal is the headline,</b> with exactly what counts under it.", "<b>What drops out next.</b> The oldest score is drawn hollow and named, so the average never seems to move for no reason.", "<b>No friends, no friends row.</b> The third page shows it: only the count towards 100 players is left.", "The “Today’s trial” button is gone while the trial is undecided."],
    screens: [["3a", "Enough players for a Top %"], ["3c", "Not enough yet"], ["3e", "No friends in this game"]], places: [["3home", "When you are close"], ["3career", "Your closest games"], ["3report", "Under each game you played"]], small: ["3a", "3c", "3e", "3d", "3b"] },
  { id: "moment", title: "Best moment", lead: "Every moment leads with why it mattered. The opponent is hidden until you choose otherwise.",
    took: ["<b>Why it mattered is the title:</b> a first 200, the end of a losing run, a win from behind. Three 200s in the collection now read differently.", "<b>Hidden by default</b> in the clip, its captions, its end card and the page a link opens. The switch appears only if the opponent is a friend.", "<b>A result card for puzzles with no replay.</b> It has no play button, and says why.", "I wrote “First 200 in Top Bins” and not “First perfect score”, because you can have a first in every game."],
    screens: [["4a", "The clip"], ["4b", "The collection"], ["4d", "A puzzle with no replay"], ["4c", "What a shared link opens"]], places: [["4home", "Once a week"], ["4career", "Your latest three"], ["4report", "The moment, ready to play"]], small: ["4a", "4b", "4d", "4c"] },
];
const TIERS: Shot[] = [["tier-spark", "Spark"], ["tier-charge", "Charge"], ["1c", "Volt"], ["tier-surge", "Surge"], ["tier-storm", "Storm"], ["tier-lightning", "Lightning"], ["tier-top500", "Top 500"]];
const STORE: [string, string, string][] = [
  ["Rivals", "Every match and its scores. The record, the season split and the game that swung it all come from these.", "A row for each live challenge, and a mark that its match is friendly."],
  ["Mastery", "Every Ranked score and Practice star. The games list, averages, last ten scores and your place among friends all come from these.", "For a Top %: one row for each player and game, refreshed daily."],
  ["Seasons", "Your rating, your tier and every match. The page while a season runs needs only these.", "One row for each player and season, written when it closes: tier, points, share of players below, best run, rival, moment, and whether the story has been seen."],
  ["Best moment", "Every round. The clip is drawn again from it on the phone, so no video is stored.", "A row for each kept moment, with why it mattered. A row for each shared link, which you can turn off."],
];
const pic = (dir: string, id: string, alt: string, small = false) => { const f = `${dir}/${id}${small ? "-s" : ""}.webp`; if (!existsSync(new URL(f, import.meta.url).pathname)) throw new Error(f); return `<button type="button" data-full="${f}"><img src="${f}" width="${small ? 375 : 390}" height="${id === "all" ? (small ? 995 : 995) : small ? 667 : 844}" alt="${alt}" loading="lazy"></button>`; };
const fig = ([id, c]: Shot, small = false, b = "") => `<figure>${pic("shots", id, b ? `${b}: ${c}` : c, small)}<figcaption>${b ? `<b>${b}</b>` : ""}${c}</figcaption></figure>`;
const PL = ["Home", "Career page", "Match report"], WHO: [string, string][] = [["claude", "Mine, round two"], ["codex", "Codex"], ["shots", "Final"]];
const cmp = (f: Feature) => SETS[f.id]!.rows.map(([t, ...ids]) => `<h4>${t}</h4><div class="cmp">${ids.map((id, i) => `<figure${i === 2 ? ' class="fin"' : ""}>${pic(WHO[i]![0], id, `${f.title}, ${t.toLowerCase()}: ${WHO[i]![1]}`)}<figcaption>${WHO[i]![1]}</figcaption></figure>`).join("")}</div>`).join("");
const section = (f: Feature) => `<section id="${f.id}"><h2>${f.title}</h2><p class="lead">${f.lead}</p>
<div class="pair"><div>${cmp(f)}<p class="open"><button type="button" class="link" data-full="sheets/${f.id}.webp">Open the full sheet, both sizes</button></p></div><div><h3>What changed</h3><ul>${f.took.map((x) => `<li>${x}</li>`).join("")}</ul></div></div>
<h3>The final pages</h3><div class="row">${f.screens.map((s) => fig(s)).join("")}</div>
${f.id === "seasons" ? `<h3>The story, played once</h3><div class="row">${([["1s1", "The climb"], ["1s2", "The best run"], ["1s3", "The moment"], ["1s4", "The rival"]] as Shot[]).map((s) => fig(s)).join("")}</div><h3>The background in every tier</h3><div class="row">${TIERS.map((s) => fig(s)).join("")}</div>` : ""}
${f.id === "mastery" ? `<h3>Build this part first: the games list under Career</h3><div class="row">${([["3d", "On the first day"], ["3b", "Once games pass 100 players"]] as Shot[]).map((s) => fig(s)).join("")}</div>` : ""}
${f.id === "moment" ? `<h3>The clip, playing</h3><div class="film"><video src="frames/moment.mp4" poster="frames/moment-poster.webp" width="360" height="640" controls loop muted playsinline></video><p>Six seconds, drawn by the app’s own replay code from a stored Top Bins round that really scored 200. The opponent’s name isn’t in it anywhere.</p></div>` : ""}
<h3>Where it shows</h3><div class="row">${f.places.map((p, i) => fig(p, false, PL[i])).join("")}</div>
<h3>At 375 by 667</h3><div class="row sm">${[...f.small.map((id): Shot => [id, NAMES[id]!]), ...f.places.map(([id], i): Shot => [id, PL[i]!])].map((s) => fig(s, true)).join("")}</div></section>`;
const NAMES: Record<string, string> = Object.fromEntries([...F.flatMap((f) => f.screens), ["1s1", "The climb"], ["1s2", "The best run"], ["1s3", "The moment"], ["1s4", "The rival"], ["3d", "Games list, first day"], ["3b", "Games list, later"]]);
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Joulz: Ranked features, final set</title>
<meta name="claude:search" content="Final mockups for four Ranked features in the Joulz game app: seasons, rivals, single-game mastery and a shareable best moment. Each compares Claude's round two, Codex's version and the final, at two phone sizes, with what the build needs.">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
@font-face{font-family:Archivo;src:url(fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}html{scroll-behavior:smooth;scroll-padding-top:70px}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:#0B0F1C;color:#F1F4FA;font:400 17px/1.55 Archivo,system-ui,sans-serif;-webkit-text-size-adjust:100%}
h1,h2,h3,h4,p,ul,ol,figure{margin:0}main,header{max-width:1200px;margin:0 auto;padding:0 20px}
.top{background:linear-gradient(125deg,transparent 20%,#ffffff12 45.9%,transparent 46%),radial-gradient(60% 100% at 72% 20%,#a87a2acc,#a87a2a44 50%,transparent 84%),radial-gradient(46% 80% at 104% 90%,#12758acc,transparent 80%),#0B0F1C}
header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);align-items:center;gap:44px;padding-block:44px}
h1{font-size:clamp(38px,5vw,60px);font-weight:900;font-stretch:120%;line-height:1.05;text-wrap:balance}h2{font-size:clamp(32px,4.6vw,46px);font-weight:900;font-stretch:118%;line-height:1.1}h3{margin:46px 0 14px;font-size:23px;font-weight:800;line-height:1.25}h4{margin:24px 0 10px;font-size:18px;font-weight:800}h4:first-child{margin-top:0}
p{max-width:66ch;color:#CFD6E6;text-wrap:pretty}.lead{margin-top:12px;font-size:20px;line-height:1.45;color:#E6EAF4}
.lineup{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.lineup a{color:inherit;font-size:15px;font-weight:800;text-align:center;text-decoration:none}.lineup img{margin-bottom:8px}
img{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 0 0 1px #ffffff2b}button{display:block;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:inherit;cursor:zoom-in}button:focus-visible,a:focus-visible{outline:3px solid #4FD8EA;outline-offset:3px;border-radius:16px}
nav{position:sticky;top:0;z-index:5;background:#0B0F1Cf4;border-block:1px solid #2A3350}nav div{display:flex;gap:4px;max-width:1200px;margin:0 auto;padding:5px 12px;overflow-x:auto;scrollbar-width:none}nav a{flex:none;padding:11px 12px;border-radius:10px;color:#E6EAF4;font-size:15px;font-weight:700;text-decoration:none}nav a:hover{background:#1D2742}
section{padding:54px 0 26px}section+section{border-top:1px solid #2A3350;margin-top:30px}
.pair{display:grid;grid-template-columns:minmax(0,680px) minmax(0,1fr);gap:44px;margin-top:28px;align-items:start}.pair h3{margin-top:0}
.cmp{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.cmp figcaption{text-align:center}.fin img{box-shadow:0 0 0 2px #E9C46A}.fin figcaption{color:#F3D58A;font-weight:800}
.open{margin-top:14px}.link{width:auto;min-height:44px;color:#6BE0EF;font-weight:700;text-decoration:underline;text-underline-offset:4px}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px}.sm{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
figcaption{margin-top:9px;font-size:15px;line-height:1.4;color:#CFD6E6}figcaption b{display:block;color:#F1F4FA;font-size:17px}
ul,ol{padding-left:20px}li{max-width:64ch;color:#E1E6F1}li+li{margin-top:12px}li b{color:#fff}
.film{display:grid;grid-template-columns:260px minmax(0,1fr);align-items:center;gap:28px}.film video{display:block;width:100%;height:auto;border-radius:16px;background:#000}
.all{display:grid;grid-template-columns:320px 1fr;gap:44px;margin-top:24px;align-items:start}
.store{display:grid;gap:12px;margin-top:20px}.store div{display:grid;grid-template-columns:150px 1fr 1fr;gap:20px;padding:18px 20px;border-radius:16px;background:#151D33;box-shadow:inset 0 0 0 1px #2F3A5C}.store h4{margin:0;font-size:19px}.store p{font-size:16px;line-height:1.5}.store b{display:block;color:#fff}
.ask{margin-top:18px;font-size:19px}footer{max-width:1200px;margin:24px auto 0;padding:22px 20px 60px;border-top:1px solid #2A3350}footer p{max-width:80ch;font-size:15px}
dialog{width:min(1290px,100vw);max-width:none;height:100dvh;max-height:none;margin:auto;padding:0;border:0;overflow:auto;background:#05070E;color:#fff}dialog::backdrop{background:#05070Ef0}dialog img{width:auto;max-width:100%;margin:0 auto;border-radius:0;box-shadow:none}dialog button{position:sticky;z-index:1;top:0;width:100%;min-height:48px;background:#05070Ee8;font-weight:800;text-align:center;cursor:pointer}
@media (max-width:900px){header{grid-template-columns:1fr;gap:26px}.pair,.all{grid-template-columns:1fr;gap:26px}.all figure{max-width:340px}.store div{grid-template-columns:1fr;gap:8px}}
@media (max-width:620px){header{padding-block:32px}.lineup{gap:8px}.lineup a{font-size:12.5px}.lineup img,.cmp img{border-radius:9px}.cmp{gap:7px}.cmp figcaption{font-size:13px}section{padding-top:42px}.row{display:flex;gap:12px;margin-inline:-20px;padding:3px 20px 8px;overflow-x:auto;scroll-snap-type:x proximity;scroll-padding:20px}.row figure{flex:0 0 74%;scroll-snap-align:start}.row.sm figure{flex-basis:52%}.film{grid-template-columns:1fr}.film video{max-width:300px}}
</style></head><body>
<div class="top"><header><div><h1>Ranked features, the final set</h1><p class="lead">My four designs, with the parts you chose from Codex. Each section starts with three pictures side by side: mine, Codex’s and the final. Tap any picture to see it full size.</p></div><div class="lineup">${([["1b", "seasons"], ["2a", "rivals"], ["3a", "mastery"], ["4a", "moment"]] as Shot[]).map(([id, h]) => `<a href="#${h}"><img src="shots/${id}.webp" width="390" height="844" alt="">${F.find((f) => f.id === h)!.title}</a>`).join("")}</div></header></div>
<nav aria-label="Sections"><div>${F.map((f) => `<a href="#${f.id}">${f.title}</a>`).join("")}<a href="#together">Together</a><a href="#build">For the build</a><a href="#ask">Your view</a></div></nav>
<main>${F.map(section).join("\n")}
<section id="together"><h2>All four on one report</h2><div class="all"><figure>${pic("shots", "all", "One match report with the rival, the season, the clip and mastery")}</figure><div><p>Each feature takes one line or one panel, and the rating stays the main thing on the page.</p><p style="margin-top:14px">Home and the match report keep the app’s own signed backgrounds. The tier colour is on the career page and on the new pages, so it stays special.</p></div></div></section>
<section id="build"><h2>For the build</h2><h3>Three facts to hold to</h3><ul><li><b>Save a season’s closing figures at the close, before the next season starts.</b> The share of players below you is overwritten, so it can’t be worked out later. This can go in ahead of any screen.</li><li><b>The daily trial is undecided.</b> Nothing here depends on it.</li><li><b>Order:</b> Rivals and the Mastery games list first, then Seasons, then Best moment.</li></ul>
<h3>What each needs stored</h3><div class="store">${STORE.map(([t, a, b]) => `<div><h4>${t}</h4><p><b>Already there</b>${a}</p><p><b>New</b>${b}</p></div>`).join("")}</div></section>
<section id="ask"><h2>Your view</h2><ol class="ask"><li>Do the four final designs pass?</li><li>Should a friendly Challenge match count in the rivals record? I suggest not: friendlies get their own count, so the record can’t be padded.</li></ol></section></main>
<footer><p>Mockups only. Names, ratings and places are made up. The clip and most game pictures in the collection come from stored test rounds; Crowns and Gemstone use the games’ own posters. Codex’s pictures are from its second opinion, unchanged. Not seen on a real phone, and only the dark theme is drawn.</p></footer>
<dialog aria-label="Full size picture"><button type="button">Close</button><img alt=""></dialog>
<script>const d=document.querySelector("dialog"),im=d.querySelector("img");document.addEventListener("click",e=>{const b=e.target.closest("[data-full]");if(b){im.src=b.dataset.full;im.alt=b.querySelector("img")?.alt||b.textContent;d.showModal();d.scrollTop=0}else if(d.contains(e.target))d.close()});</script>
</body></html>`;
if (/…/.test(html)) throw new Error("ellipsis");
await Bun.write(new URL("index.html", import.meta.url).pathname, html); console.log("index.html", html.length);
