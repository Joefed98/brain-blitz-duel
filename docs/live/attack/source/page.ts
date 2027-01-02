/** The page: three options to play against scripted rivals, or to watch. Bundled whole into ../index.html by build.ts. */
import { BF_INPUT_DROP } from "@/lib/arcade/blockfall";
import { BF_VIEW } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout, blockzonePadAt } from "@/lib/arcade/blockzoneNeon.renderer";
import { BlockzoneHands } from "@/lib/live/games/blockzone/hands";
import { Phone, type Who } from "./phone";
import { Rival, SKILLS } from "./rival";
import { Play, SCENES } from "./scenes";
import { INPUT_THROW, newMatch, places, roundScores, step, type Ev, type In, type Match, type Option } from "./sim";

declare const FACES: string[];
const CAST: Who[] = ["You", "Marlowe", "Priya", "Sam", "Kofi"].map((name, i) => ({ name, face: FACES[i]! }));
const TEXT: Record<Option, { name: string; kind: string; line: string; how: [string, string][] }> = {
  throw: { name: "Throw", kind: "Bold", line: "Save your attack, then choose when to hit.", how: [["Clear rows", "to light your six lights."], ["Throw", "with the button or a swipe up. All six lights hit for eight rows."], ["Hit?", "You get 3 seconds. Each row you clear takes one off."]] },
  trade: { name: "Trade", kind: "My pick", line: "Good clears hit at once. Answer them or take them.", how: [["Clear 2, 3 or 4", "at once to send 1, 2 or 4 rows. Clear piece after piece for one more each time."], ["Hit?", "You get 3 seconds. Clear 2 or more at once to cancel, and what is left over goes back."]] },
  bell: { name: "The bell", kind: "Modest", line: "Every 15 seconds, whoever is behind gets the difference.", how: [["Clear more rows", "than your rival before each bell."], ["Behind?", "Dotted walls show what the bell would send: four rows at most."], ["Hit?", "You get 3 seconds to cancel, then they land."]] },
};
const q = new URLSearchParams(location.search), app = document.getElementById("app")!;
let option: Option = (q.get("o") as Option) in TEXT ? (q.get("o") as Option) : "trade", seats = 2, skill = 0, sound = true;
let phones: Phone[] = [], match: Match | null = null, rivals: Rival[] = [], play: Play | null = null, scene = 0, presses: In[] = [], count = 0, paused = true, ended = 0, auto: Rival | null = null;

app.innerHTML = `<nav class="bar" aria-label="Options"></nav><main class="stage"></main>`;
const bar = app.querySelector<HTMLElement>(".bar")!, stage = app.querySelector<HTMLElement>(".stage")!;
const ratio = Math.min(3, window.devicePixelRatio || 1) > 2 ? 2 : window.devicePixelRatio || 1;

/* ---------- sound: a few plain tones, so a hit is heard as well as seen */
let audio: AudioContext | null = null;
function tone(from: number, to: number, ms: number, kind: OscillatorType, vol: number, after = 0): void {
  if (!sound || !audio) return;
  const t = audio.currentTime + after / 1000, o = audio.createOscillator(), g = audio.createGain();
  o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + ms / 1000);
}
function hear(ev: Ev[], me: number): void {
  for (const e of ev) {
    if (e.k === "clear" && e.seat === me) for (let i = 0; i < e.rows; i++) tone(520 * 1.19 ** i, 560 * 1.19 ** i, 140, "triangle", 0.16, i * 45);
    if (e.k === "send" && e.from === me) { tone(300, 1300, 320, "sawtooth", 0.07); tone(180, 60, 260, "sine", 0.3, 420); }
    if (e.k === "send" && e.to === me) { tone(880, 620, 130, "square", 0.05); tone(880, 620, 130, "square", 0.05, 170); }
    if (e.k === "cancel" && e.seat === me) tone(700, 1500, 160, "triangle", 0.18);
    if (e.k === "land" && e.seat === me) { tone(130, 38, 340, "sine", 0.5); tone(90, 40, 200, "sawtooth", 0.12); }
    if (e.k === "bell") { tone(1320, 1300, 900, "sine", 0.16); tone(1980, 1960, 600, "sine", 0.07); }
  }
}

/* ---------- what is on the page */
const tabs = (): void => {
  bar.innerHTML = (Object.keys(TEXT) as Option[]).map((o) => `<button type="button" data-o="${o}" aria-pressed="${o === option}">${TEXT[o].name}</button>`).join("") + `<button type="button" class="more" data-more>${play ? "Stop" : paused ? "Resume" : "Menu"}</button>`;
  const more = bar.querySelector<HTMLElement>("[data-more]")!;
  if (paused && (!match || match.over)) more.textContent = "Watch";
};
const over = (): void => { stage.querySelectorAll(".sheet,.say,.count").forEach((e) => e.remove()); };
function build(n: number, two = false): void {
  phones.forEach((p) => p.root.remove()); phones = [];
  const box = stage.getBoundingClientRect(), wide = two && box.width >= 800;
  stage.toggleAttribute("data-wide", wide);
  const W = wide ? 390 : Math.min(480, Math.floor(box.width)), H = Math.min(844, Math.floor(box.height)), room = box.height - (wide ? 124 : 92), fit = play ? Math.min(1, room / H) : 1;
  for (const me of wide ? [0, 1] : [0]) phones.push(new Phone(stage, W, H, me, CAST, ratio));
  // Watching, the whole phone is made smaller to leave room for the words, so it is still laid out as it is played.
  stage.style.setProperty("--fit", String(fit));
  for (const p of phones) { p.root.style.transform = fit < 1 ? `scale(${fit})` : ""; if (wide) { p.root.style.marginBottom = `${-H * (1 - fit)}px`; p.root.style.marginInline = `${(-W * (1 - fit)) / 2}px`; } }
  phones[0]!.throwKey.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); push({ k: INPUT_THROW, a: 0 }); });
  pointers(phones[0]!);
}
const seg = (label: string, key: string, list: [string, string][], now: string): string => `<div class="pick"><span>${label}</span><span>${list.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === now}">${t}</button>`).join("")}</span></div>`;
function card(): void {
  over(); paused = true;
  const t = TEXT[option], going = match && !match.over && !play;
  stage.insertAdjacentHTML("beforeend", `<div class="sheet"><div class="card"><h1>${t.name}</h1><p>${t.line}</p><ol>${t.how.map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join("")}</ol>${seg("Players", "seats", [["2", "2"], ["5", "5"]], String(seats))}${seg("Rivals", "skill", [["0", "Easy"], ["1", "Fair"], ["2", "Sharp"]], String(skill))}${seg("Sound", "sound", [["1", "On"], ["0", "Off"]], sound ? "1" : "0")}<div class="go"><button type="button" data-watch>Watch it</button><button type="button" class="gold" data-play>${going ? "Resume" : "Play"}</button></div><p class="keys">Drag to move, tap to turn, flick down to drop. Keys: arrows, space, C holds${option === "throw" ? ", F throws" : ""}.</p></div></div>`);
  tabs();
}
function ready(): void { play = null; match = null; match = newMatch(option, seats, 7); build(seats); phones[0]!.draw(match); match = null; card(); }
function start(): void {
  over(); play = null; ended = 0; paused = false; presses = [];
  const seed = Number(q.get("seed")) || (Math.random() * 1e9) | 0;
  match = newMatch(option, seats, seed);
  rivals = Array.from({ length: seats - 1 }, (_, i) => new Rival(seed + 31 * i, SKILLS[skill]!, i % 2));
  build(seats); count = 180; stage.insertAdjacentHTML("beforeend", `<div class="count"></div>`); tabs();
}
function watch(i = 0): void {
  over(); scene = i % SCENES[option].length; play = new Play(SCENES[option][scene]!); match = play.m; paused = false; ended = 0; count = 0;
  build(match.seats.length, match.seats.length === 2);
  stage.insertAdjacentHTML("beforeend", `<div class="say" aria-live="polite"></div>`); tabs();
}
function result(): void {
  const m = match!, at = places(m), score = roundScores(m), first = at.indexOf(1), draw = at.filter((p) => p === 1).length > 1, outs = m.seats.filter((s) => s.out).length;
  const why = m.seats.length === 2 && outs ? `${m.seats[0]!.out ? "Your" : "Marlowe’s"} well filled up` : draw ? "Level on points and stacks" : m.seats[first]!.score === Math.max(...m.seats.filter((_, i) => i !== first).map((s) => s.score)) ? "Level on points, so the lower stack wins" : outs ? outs === m.seats.length - 1 ? "The last well standing" : "Still in at the buzzer, with the most points" : "More points at the buzzer";
  over(); paused = true;
  const nth = ["1st", "2nd", "3rd", "4th", "5th"];
  stage.insertAdjacentHTML("beforeend", `<div class="sheet"><div class="card" data-result><h1>${draw && at[0] === 1 ? "A draw" : m.seats.length === 2 ? (first === 0 ? "You won" : "Marlowe won") : `You came ${nth[at[0]! - 1]}`}</h1><p>${why}</p><table><thead><tr><th></th><th>Rows sent</th><th>Landed</th><th>Round score</th></tr></thead><tbody>${m.seats.map((s, i) => ({ s, i })).sort((a, b) => at[a.i]! - at[b.i]!).map(({ s, i }) => `<tr${i ? "" : " data-me"}><td><span><span class="face"><img alt="" src="${CAST[i]!.face}"></span>${CAST[i]!.name}</span></td><td>${s.sent}</td><td>${s.landed}</td><td class="sc">${score[i]}</td></tr>`).join("")}</tbody></table><div class="go"><button type="button" data-watch>Watch it</button><button type="button" class="gold" data-play>Play again</button></div></div></div>`);
  tabs();
}

/* ---------- hands: Blockzone's own, plus a swipe up */
const push = (p: In): void => { if (!paused && !play && !count && p) presses.push(p); };
const hands = new BlockzoneHands((p) => push(p)), OWN = blockzoneLayout(BF_VIEW.width, BF_VIEW.height);
function pointers(phone: Phone): void {
  const { L } = phone, k = OWN.s / L.s; let from: { x: number; y: number; id: number } | null = null;
  // Its pads stand where this phone's layout puts them: a press on one is handed over as a press on its own.
  const at = (e: PointerEvent): [number, number] => { const r = phone.root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top - 52, pad = blockzonePadAt(L, x, y); return pad && from && blockzonePadAt(L, from.x, from.y) === pad ? (pad === "hold" ? [OWN.hold.x + OWN.hold.w / 2, OWN.hold.y + OWN.hold.h / 2] : [OWN.back.x, OWN.back.y]) : [x * k, y * k + 5000]; };
  phone.root.addEventListener("pointerdown", (e) => { if (play || paused || from) return; const r = phone.root.getBoundingClientRect(); from = { x: e.clientX - r.left, y: e.clientY - r.top - 52, id: e.pointerId }; phone.root.setPointerCapture(e.pointerId); hands.down(...at(e), e.timeStamp); });
  phone.root.addEventListener("pointermove", (e) => { if (from?.id === e.pointerId) hands.move(...at(e), e.timeStamp); });
  phone.root.addEventListener("pointerup", (e) => {
    if (from?.id !== e.pointerId) return;
    const r = phone.root.getBoundingClientRect(), dx = e.clientX - r.left - from.x, dy = e.clientY - r.top - 52 - from.y, up = option === "throw" && dy < -45 && -dy > Math.abs(dx) * 1.4;
    if (up) { hands.cancel(); push({ k: INPUT_THROW, a: 0 }); } else hands.up(...at(e), e.timeStamp);
    from = null;
  });
  phone.root.addEventListener("pointercancel", () => { from = null; hands.cancel(); });
}
addEventListener("keydown", (e) => {
  if (play || paused) { if (e.key === "Escape" && match && !match.over) { play ? ready() : resume(); } return; }
  if (e.key === "Escape" || e.key === "p") return card();
  if ((e.key === "f" || e.key === "Enter") && !e.repeat) { push({ k: INPUT_THROW, a: 0 }); e.preventDefault(); return; }
  if (hands.key(e.key, true, e.repeat)) e.preventDefault();
});
addEventListener("keyup", (e) => { if (e.key === "ArrowDown") hands.key(e.key, false); });
function resume(): void { over(); paused = false; if (count) stage.insertAdjacentHTML("beforeend", `<div class="count"></div>`); tabs(); }
app.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button"); if (!b) return;
  audio ??= new AudioContext(); void audio.resume();
  const d = b.dataset;
  if (d["o"]) { option = d["o"] as Option; ready(); }
  else if (d["seats"]) { seats = Number(d["seats"]); ready(); }
  else if (d["skill"]) { skill = Number(d["skill"]); ready(); }
  else if (d["sound"]) { sound = d["sound"] === "1"; card(); }
  else if (d["watch"] !== undefined) watch();
  else if (d["play"] !== undefined) match && !match.over && !play ? resume() : start();
  else if (d["more"] !== undefined) play || (match && !match.over && !paused) ? (play ? ready() : card()) : match && !match.over ? resume() : watch();
  b.blur();
});
document.addEventListener("visibilitychange", () => { if (document.hidden && match && !match.over && !paused && !play) card(); });
let size = ""; addEventListener("resize", () => { const now = `${innerWidth}x${innerHeight}`; if (now === size || !match) return void (size = now); size = now; build(match.seats.length, !!play && match.seats.length === 2); phones.forEach((p) => p.draw(match!)); });

/* ---------- the clock: 60 steps a second, one press a step */
function tick(): void {
  if (paused || !match) return;
  if (count) { count--; const n = Math.ceil(count / 60), c = stage.querySelector(".count"); if (c) c.textContent = n ? String(n) : ""; if (!count) c?.remove(); return; }
  if (match.over) { if (ended++ > 80 && !play) result(); if (play && ended > 80) watch(scene + 1); return; }
  const m = match, inputs: In[] = play ? play.inputs() : m.seats.map((_, i) => (i ? rivals[i - 1]!.press(m, i) : auto ? auto.press(m, 0) : (presses.shift() ?? null)));
  match = step(m, inputs);
  if (play) { play.m = match; const say = stage.querySelector(".say"), [a, b] = play.line, html = `<b>${a}</b><span>${b}</span>`; if (say && say.innerHTML !== html) say.innerHTML = html; if (play.done) return watch(scene + 1); }
  else hands.tick(match.seats[0]!.well);
  hear(match.ev, 0);
  phones.forEach((p) => p.hear(match!));
  // Out with others still playing: the rest is played out at once, so the places are real.
  if (!play && match.seats[0]!.out && !match.over && ended++ > 110) { while (!match.over) { const now: Match = match; match = step(now, now.seats.map((_, i) => (i ? rivals[i - 1]!.press(now, i) : null))); } ended = 80; }
}
let last = 0, owed = 0;
const frame = (now: number): void => {
  if (!(window as never as { still?: boolean }).still) { owed = Math.min(6, owed + ((now - last) * 60) / 1000); last = now; while (owed >= 1) { owed--; tick(); } if (match && !paused) phones.forEach((p) => p.draw(match!)); }
  requestAnimationFrame(frame);
};
/** For the page's own test and the clips (test.ts, clips.ts). */
Object.assign(window, { attack: { get match() { return match; }, get play() { return play; }, get paused() { return paused; }, get phones() { return phones; }, watch, start, step: (n = 1, draw = true) => { for (let i = 0; i < n; i++) tick(); if (match && draw) phones.forEach((p) => p.draw(match!)); }, bot: (i: number) => { auto = i < 0 ? null : new Rival(5, SKILLS[i]!, 1); }, drop: () => push({ k: BF_INPUT_DROP, a: 0 }) } });
void document.fonts.ready.then(() => { if (q.has("watch")) { option = (q.get("watch") as Option) in TEXT ? (q.get("watch") as Option) : option; watch(Number(q.get("scene")) || 0); } else ready(); requestAnimationFrame((t) => { last = t; frame(t); }); });
