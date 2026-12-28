"""Build the review page for the sound gaps from each wave's csv, newest wave first.
  python3 -I scripts/sound-gaps-dec25/page.py [--share DIR]
Writes docs/sound-cues/review-gaps/index.html (plays the takes beside it). With --share, also writes DIR/index.html and one DIR/wave<n>.json
of takes a wave, for publishing as a private artifact. The page is PR 892's (scripts/sound-finish-dec24/page.py) with these sounds.
"""
import base64, csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from waves import EARLIER, LOOPS, WAVES  # noqa: E402

ROOT = os.path.join(HERE, "..", "..")
REVIEW = os.path.join(ROOT, "docs", "sound-cues", "review-gaps")
FAULTS = {"quiet": "quiet", "blip": "very short", "chopped": "cut off at the end", "boomy": "low, so it may be weak on a phone speaker", "off key": "out of key"}  # "crackle" in the csv is no fault: those sounds are meant to be electric
INTRO = "<b>Music for Swerve and Vertigo, two takes each.</b> They are set to the loudness of the app's other music and play round and round until you tap again, so listen for the join. Your picks for the other tracks, and for every sound effect, are saved."
SHOW = []  # every wave is picked (docs/sound-cues/review-gaps/picks.md)
MUSIC = json.load(open(os.path.join(HERE, "music.json")))  # the takes music.py made, in review-gaps/music/


def group(wave, name):
    if wave == "1b":
        return "Wave 1 again, from your notes"
    if wave == "2b":
        return "Trio, made new"
    if wave == "3b":
        return "Promotion, tier by tier"
    if wave == "3c":
        return "Promotion, from your notes"
    if wave == "3d":
        return "Promotion, all electricity"
    if wave == "6b":
        return "Wave 6 again, from your notes"
    if wave == "5b":
        return "Wave 5 again, from your notes"
    if wave == "4b":
        return "Wave 4 again, from your notes"
    if wave == "3":
        return "Wave 3: the player card" if name.startswith("Player card") else "Wave 3: ranked matches"
    return f"Wave {wave}: {name.split(':')[0]}"


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Joulz sound gaps</title>
<meta name="claude:search" content="Sound review page for the Joulz app, wave by wave. Play the takes of each new sound, pick one or neither, add a note, and copy the picks as text. Now showing the last one, Moon Climb's fall made again from notes. Dark, one column, made for a phone. Also: sound picker, audio takes.">
<style>
:root { color-scheme: dark; --bg:#04060C; --surface:#101A33; --line:#223058; --text:#EEF2FF; --text2:#B5C6DD; --gold:#E2C07A; --cyan:#22E4FF; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--text); font:16px/1.45 system-ui, sans-serif; }
main { max-width:900px; margin:0 auto; padding:20px 16px 120px; }
h1 { font-size:26px; line-height:1.2; margin:0 0 8px; }
h2 { font-size:20px; margin:32px 0 10px; }
p { margin:0 0 10px; color:var(--text2); }
.row { border-top:1px solid var(--line); padding:14px 0; }
.name { font-weight:700; }
.what, .quiet, .slot, .prompt { color:var(--text2); font-size:14px; }
.prompt { border-left:2px solid var(--line); padding-left:10px; margin:0 0 8px; }
.app { color:var(--gold); font-size:14px; }
.prompt b { color:var(--text); }
.slot { font-family:ui-monospace, monospace; font-size:13px; overflow-wrap:anywhere; }
.takes { display:flex; flex-wrap:wrap; gap:8px; margin:10px 0; align-items:center; }
button, select, input { font:inherit; color:var(--text); background:var(--surface); border:1px solid var(--line); border-radius:10px; min-height:44px; padding:8px 14px; }
button { cursor:pointer; }
button:focus-visible, select:focus-visible, input:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
button.playing { border-color:var(--cyan); color:var(--cyan); }
button[aria-pressed="true"] { background:var(--gold); border-color:var(--gold); color:var(--bg); font-weight:700; }
.gap { flex-basis:100%; height:0; }
select { max-width:100%; }
input.note { width:100%; }
.bar { position:fixed; left:0; right:0; bottom:0; background:var(--surface); border-top:1px solid var(--line); }
.bar div { max-width:900px; margin:0 auto; padding:10px 16px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
.bar span { flex:1 1 150px; }
textarea { width:100%; height:200px; margin-top:12px; font:13px/1.4 ui-monospace, monospace; color:var(--text); background:var(--surface); border:1px solid var(--line); border-radius:10px; padding:10px; }
</style>
</head>
<body>
<main>
<h1>Sound gaps</h1>
<p>Play each take, then choose one or Neither. Your picks and notes are saved in this browser as you go. When you are done, press Copy picks and paste the list back to Claude.</p>
<p>__INTRO__</p>
<p>None of this music is in the app yet.</p>
<label>Show <select id="filter"></select></label>
<div id="list"></div>
<textarea id="out" hidden readonly aria-label="Your picks"></textarea>
</main>
<div class="bar"><div><span id="count" role="status"></span><button id="copy">Copy picks</button></div></div>
<script>
const SOUNDS = __DATA__;
const KEY = "joulz-sound-gaps-dec25";
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { /* no storage: picks last until the page closes */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* as above */ } tally(); };
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const player = new Audio();
let on = null;
const stop = () => { player.pause(); if (on) on.classList.remove("playing"); on = null; };
player.addEventListener("ended", stop);
// On the web each take is fetched whole before it plays, a little ahead of the scroll, so a tap starts it at once.
const web = location.protocol.startsWith("http");
const ready = new Map(), loading = new Map(), packs = new Map();
const get = (url, as) => fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r[as](); });
// On the web a wave's takes come in one file: "pack.json#take", each take as base64.
function bytes(src) {
  const [file, take] = src.split("#");
  if (!take) return get(src, "arrayBuffer");
  if (!packs.has(file)) packs.set(file, get(file, "json").catch((e) => { packs.delete(file); throw e; }));
  return packs.get(file).then((p) => Uint8Array.from(atob(p[take]), (c) => c.charCodeAt(0)));
}
function load(src) {
  if (!web || src.startsWith("data:")) { ready.set(src, src); return Promise.resolve(src); }
  if (!loading.has(src)) loading.set(src, bytes(src)
    .then((b) => { const u = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); ready.set(src, u); return u; })
    .catch((e) => { loading.delete(src); throw e; }));
  return loading.get(src);
}
const near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); for (const k of e.target.takes) load(k.src).catch(() => {}); } }, { rootMargin: "800px" });
async function play(btn, src, loop) {
  const same = on === btn;
  stop();
  if (same) return;
  on = btn; btn.classList.add("playing");
  try {
    const url = ready.get(src) || await load(src);
    if (on !== btn) return;
    player.src = url; player.loop = !!loop;
    await player.play();
    btn.textContent = btn.dataset.label;
  } catch (e) {
    if (on !== btn || e.name === "AbortError") return;
    stop(); btn.textContent = `${btn.dataset.label}: did not play, tap again`;
  }
}
function tally() {
  const n = SOUNDS.filter((s) => saved[s.id] && saved[s.id].pick).length;
  $("count").textContent = `${n} of ${SOUNDS.length} picked`;
}
function row(s) {
  const r = el("div", "row"); r.dataset.id = s.id;
  r.takes = s.takes; near.observe(r);
  r.append(el("div", "name", s.name), el("div", "slot", s.slot), el("div", "what", s.what));
  if (s.app) r.append(el("div", "app", s.app));
  const t = el("div", "takes");
  for (const k of s.takes) {
    const b = el("button", "", s.free ? "\\u25B6 Play" : k.n === "old" ? "\\u25B6 Old" : `\\u25B6 Take ${k.n}`);
    b.dataset.label = b.textContent;
    b.setAttribute("aria-label", `Play take ${k.n} of ${s.name}`);
    b.onclick = () => play(b, k.src, s.loop);
    t.append(b);
  }
  t.append(el("span", "gap"));
  const picks = [...s.takes.map((k) => [String(k.n), s.free ? "Use it" : k.n === "old" ? "Keep old" : `Pick ${k.n}`]), ["neither", "Neither"]].map(([v, label]) => {
    const b = el("button", "", label); b.dataset.pick = v;
    b.setAttribute("aria-label", `${label}, ${s.name}`);
    b.onclick = () => { const e = saved[s.id] ||= {}; e.pick = e.pick === v ? "" : v; keep(); show(); };
    t.append(b); return b;
  });
  const show = () => picks.forEach((b) => b.setAttribute("aria-pressed", String((saved[s.id] || {}).pick === b.dataset.pick)));
  show(); r.append(t);
  const quiet = s.takes.filter((k) => k.quiet).map((k) => k.n);
  if (quiet.length) r.append(el("div", "quiet", `Take ${quiet.join(" and ")} came out quieter than the rest of the app's sounds.`));
  for (const k of s.takes) if (k.flag) r.append(el("div", "quiet", `Take ${k.n} measures ${k.flag}.`));
  for (const p of s.prompts || []) { const d = el("p", "prompt"); d.append(el("b", "", `${p.takes} prompt: `), p.text); if (p.made) d.append(` (Made from ${p.made}.)`); r.append(d); }
  const n = el("input", "note"); n.placeholder = "Note (optional)"; n.setAttribute("aria-label", `Note for ${s.name}`);
  n.value = (saved[s.id] || {}).note || "";
  n.oninput = () => { (saved[s.id] ||= {}).note = n.value; keep(); };
  r.append(n);
  return r;
}
const groups = [...new Set(SOUNDS.map((s) => s.group))];
$("filter").append(new Option("Everything", ""), ...groups.map((g) => new Option(g, g)));
function draw() {
  stop();
  const only = $("filter").value;
  $("list").replaceChildren(...groups.filter((g) => !only || g === only).flatMap((g) => [el("h2", "", g), ...SOUNDS.filter((s) => s.group === g).map(row)]));
}
$("filter").onchange = draw;
$("copy").onclick = async () => {
  const text = SOUNDS.filter((s) => saved[s.id] && (saved[s.id].pick || saved[s.id].note)).map((s) => {
    const { pick, note } = saved[s.id];
    return `${s.id}: ${pick === "neither" ? "neither" : pick ? "take " + pick : "no pick"}${note ? " (" + note + ")" : ""}`;
  }).join("\\n") || "No picks yet.";
  $("out").value = text; $("out").hidden = false;
  try { await navigator.clipboard.writeText(text); $("copy").textContent = "Copied"; }
  catch { $("out").focus(); $("out").select(); $("copy").textContent = "Select and copy above"; }
  setTimeout(() => { $("copy").textContent = "Copy picks"; }, 2500);
};
// A new version of the page reloads it: carry the picks over even where the browser keeps no storage.
window.claude?.hot?.snapshot(() => saved);
const start = (d) => { if (d && !Object.keys(saved).length) saved = { ...d }; draw(); tally(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start();
</script>
</body>
</html>
"""


def build(share=None):
    sounds = []
    for wave in SHOW:
        spec, pack, by = WAVES[wave], {}, {}
        for t in csv.DictReader(open(os.path.join(REVIEW, f"wave{wave}.csv"), newline="")):
            by.setdefault(t["slot"], []).append(t)

        def source(path, key):
            if not share:
                return os.path.relpath(path, REVIEW)
            pack[key] = base64.b64encode(open(path, "rb").read()).decode()
            return f"wave{wave}.json#{key}"

        for slot, (name, when, *_) in spec["sounds"].items():
            ts = by[slot]
            words = {}
            for t in ts:
                words.setdefault(t["prompt"], []).append(t["take"])
            sounds.append({"id": f"w{wave}.{slot}", "slot": slot, "name": name, "what": when,
                           "group": group(wave, name), "loop": slot in LOOPS,
                           "prompts": [{"takes": "The" if len(words) == 1 else "Take " + " and ".join(n), "text": p} for p, n in words.items()],
                           "takes": [{"n": int(t["take"]), "src": source(os.path.join(REVIEW, f"wave{wave}", t["file"]), t["file"][:-4]), "quiet": False,
                                      "flag": " and ".join(v for k, v in FAULTS.items() if k in t["faults"])} for t in ts]})
            if slot in EARLIER.get(wave, {}):
                w, n = EARLIER[wave][slot]
                file = f"{slot}.take{n}.mp3"
                sounds[-1]["takes"].append({"n": "old", "src": source(os.path.join(REVIEW, f"wave{w}", file), "old." + file[:-4]), "quiet": False, "flag": ""})
        for slot, (name, when, file) in spec["free"].items():
            sounds.append({"id": f"w{wave}.{slot}", "slot": slot, "name": name, "what": f"{when} This would reuse a sound the app already has ({file}), at no cost.",
                           "group": group(wave, name), "free": True, "prompts": [],
                           "takes": [{"n": 1, "src": source(os.path.join(ROOT, "public", "sounds", file), slot), "quiet": False, "flag": ""}]})
        if share:
            json.dump(pack, open(os.path.join(share, f"wave{wave}.json"), "w"), indent=0)
    for m in MUSIC:
        if m.get("picked"):
            continue
        pack, takes = {}, []
        for n in (1, 2):
            key, path = f"{m['track']}.take{n}", os.path.join(REVIEW, "music", f"{m['track']}.take{n}.mp3")
            pack[key] = base64.b64encode(open(path, "rb").read()).decode()
            takes.append({"n": n, "src": f"music-{m['track']}.json#{key}" if share else os.path.relpath(path, REVIEW), "quiet": False, "flag": ""})
        sounds.append({"id": f"music.{m['track']}", "slot": "", "name": m["name"], "what": m["what"], "group": "Music", "loop": True,
                       "prompts": [{"takes": "The", "text": m["prompt"]}], "takes": takes})
        if share:
            json.dump(pack, open(os.path.join(share, f"music-{m['track']}.json"), "w"), indent=0)
    order = list(dict.fromkeys(s["group"] for s in sounds))
    sounds.sort(key=lambda s: order.index(s["group"]))
    return PAGE.replace("__INTRO__", INTRO).replace("__DATA__", json.dumps(sounds, ensure_ascii=False).replace("</", "<\\/")), sounds


html, sounds = build()
open(os.path.join(REVIEW, "index.html"), "w").write(html)
if "--share" in sys.argv:
    out = sys.argv[sys.argv.index("--share") + 1]
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, "index.html"), "w").write(build(out)[0])
print(len(sounds), "sounds,", sum(len(s["takes"]) for s in sounds), "takes on the page")
