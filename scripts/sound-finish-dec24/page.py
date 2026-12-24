"""Build the review page for the finish and box sounds from round2.csv (shown first), plan.csv and takes.csv.
Usage: python3 -I scripts/sound-finish-dec24/page.py [standalone.html] [--share DIR]
Writes docs/sound-cues/review-dec24/index.html (plays takes/*.mp3 beside it). With a path, also writes a copy there with
every take inside the file, for sending on its own. With --share, also writes DIR/index.html and DIR/t/<row><a|b>.mp3 (r2-<row><a|b|c>.mp3 for Round 2):
the same page with short file names, for publishing as a private artifact.
"""
import base64, csv, json, os, re, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from round2 import ROUND2  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REVIEW = os.path.join(HERE, "..", "..", "docs", "sound-cues", "review-dec24")
QUIET_DB = 6  # a take this far under the library's level for its length is marked on the page
SHARED = {"arrive": "The box arrives", "count": "The score counts up", "landWin": "The count lands on a win",
          "landLoss": "The count lands on a loss", "continue": "The Continue press"}

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Joulz finish and box sounds</title>
<meta name="claude:search" content="Sound review page for the Joulz games: eight Round 2 sounds with three takes and their prompts, then 137 Round 1 sounds with two takes each, grouped by slot. Play each take, pick one or neither, add a note, and copy the picks as text. Dark, one column, made for a phone. Also: sound picker, audio takes, win and loss stings.">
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
<h1>Finish and box sounds</h1>
<p>Play each take, then choose one or Neither. Your picks and notes are saved in this browser as you go. When you are done, press Copy picks and paste the list back to Claude.</p>
<p><b>Round 2 is at the top:</b> the eight sounds players hear most, three takes each. Each prompt now starts from what the moment means to the player, not from what is on the screen, and is shown in full. Round 1 is below it, with any picks you had made.</p>
<p>Nothing here is in the game yet.</p>
<label>Show <select id="filter"></select></label>
<div id="list"></div>
<textarea id="out" hidden readonly aria-label="Your picks"></textarea>
</main>
<div class="bar"><div><span id="count" role="status"></span><button id="copy">Copy picks</button></div></div>
<script>
const SOUNDS = __DATA__;
const KEY = "joulz-finish-sounds-dec24";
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
const ready = new Map(), loading = new Map();
function load(src) {
  if (!web || src.startsWith("data:")) { ready.set(src, src); return Promise.resolve(src); }
  if (!loading.has(src)) loading.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => { const u = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); ready.set(src, u); return u; })
    .catch((e) => { loading.delete(src); throw e; }));
  return loading.get(src);
}
const near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); for (const k of e.target.takes) load(k.src).catch(() => {}); } }, { rootMargin: "800px" });
async function play(btn, src) {
  const same = on === btn;
  stop();
  if (same) return;
  on = btn; btn.classList.add("playing");
  try {
    const url = ready.get(src) || await load(src);
    if (on !== btn) return;
    player.src = url;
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
  const t = el("div", "takes");
  for (const k of s.takes) {
    const b = el("button", "", `\\u25B6 Take ${k.n}`);
    b.dataset.label = b.textContent;
    b.setAttribute("aria-label", `Play take ${k.n} of ${s.name}`);
    b.onclick = () => play(b, k.src);
    t.append(b);
  }
  t.append(el("span", "gap"));
  const picks = [...s.takes.map((k) => [String(k.n), `Pick ${k.n}`]), ["neither", "Neither"]].map(([v, label]) => {
    const b = el("button", "", label); b.dataset.pick = v;
    b.setAttribute("aria-label", `${label}, ${s.name}`);
    b.onclick = () => { const e = saved[s.id] ||= {}; e.pick = e.pick === v ? "" : v; keep(); show(); };
    t.append(b); return b;
  });
  const show = () => picks.forEach((b) => b.setAttribute("aria-pressed", String((saved[s.id] || {}).pick === b.dataset.pick)));
  show(); r.append(t);
  const quiet = s.takes.filter((k) => k.quiet).map((k) => k.n);
  if (quiet.length) r.append(el("div", "quiet", `Take ${quiet.join(" and ")} came out quieter than the rest of the game's sounds.`));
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


def build(embed=False, share=None):
    plan = list(csv.DictReader(open(os.path.join(REVIEW, "plan.csv"), newline="")))
    takes = {}
    for t in csv.DictReader(open(os.path.join(REVIEW, "takes.csv"), newline="")):
        takes.setdefault(t["sound"], []).append(t)

    def source(folder, file, short):
        path = os.path.join(REVIEW, folder, file)
        if share:
            shutil.copyfile(path, os.path.join(share, "t", short))
            return "t/" + short
        if embed:
            return "data:audio/mpeg;base64," + base64.b64encode(open(path, "rb").read()).decode()
        return f"{folder}/{file}"

    sounds = []
    second = {}
    for t in csv.DictReader(open(os.path.join(REVIEW, "round2.csv"), newline="")):
        second.setdefault(t["sound"], []).append(t)
    for i, (key, ts) in enumerate(second.items(), 1):
        prompts = {}
        for t in ts:
            prompts.setdefault((t["prompt"], t["made"]), []).append(t["take"])
        sounds.append({"id": key, "order": -1, "group": "Round 2: the eight sounds players hear most", "slot": key, "name": ROUND2[key][0],
                       "what": f"What it tells the player: \u201c{ROUND2[key][1]}\u201d",
                       "takes": [{"n": int(t["take"]), "src": source("round2", t["file"], f"r2-{i}{'abc'[int(t['take']) - 1]}.mp3"), "quiet": False} for t in ts],
                       "prompts": [{"takes": ("Takes " if len(n) > 1 else "Take ") + " and ".join(n), "text": p, "made": m} for (p, m), n in prompts.items()]})
    for i, p in enumerate(plan):
        if p["file"] not in takes:
            continue
        slot = p["slots"].strip("()")
        if i < 5:
            order, group = 0, "Round 1, the box and the count: every game"
            slot += "" if i == 0 else " (new slot)"
        elif i < 29:
            order, group = (1, "Round 1, win finish: one per category") if ".win" in p["file"] else (2, "Round 1, loss finish: one per category")
        else:
            order, group = 3, f"Round 1, win finish: {p['category']} games"
        ks = []
        for t in takes[p["file"]]:
            src = source("takes", t["file"], f"{i + 1}{'ab'[int(t['take']) - 1]}.mp3")
            ks.append({"n": int(t["take"]), "src": src, "quiet": float(t["lufs"]) < float(t["target_lufs"]) - QUIET_DB})
        # The description is the prompt's own words; the shared style words after them are left out. Takes made from
        # different prompts are described one by one.
        again = p["prompt_louder"].split(" | ")
        words = [re.split(r" (?:Emphatic|Quiet|Low|Premium), ", p["prompt"] if t["prompt"] == "first" else again[int(t["prompt"].split()[1]) - 1])[0]
                 for t in takes[p["file"]]]
        what = words[0] if len(set(words)) == 1 else " ".join(f"Take {n}: {w}" for n, w in enumerate(words, 1))
        sounds.append({"id": p["file"], "order": order, "group": group, "slot": slot, "name": SHARED.get(p["name"], p["name"]), "what": what, "takes": ks})
    sounds.sort(key=lambda s: s["order"])
    data = json.dumps(sounds, ensure_ascii=False).replace("</", "<\\/")
    return PAGE.replace("__DATA__", data), sounds


args = sys.argv[1:]
html, sounds = build()
open(os.path.join(REVIEW, "index.html"), "w").write(html)
if "--share" in args:
    at = args.index("--share")
    out = args[at + 1]
    del args[at:at + 2]
    os.makedirs(os.path.join(out, "t"), exist_ok=True)
    open(os.path.join(out, "index.html"), "w").write(build(share=out)[0])
if args:
    open(args[0], "w").write(build(embed=True)[0])
print(len(sounds), "sounds,", sum(len(s["takes"]) for s in sounds), "takes on the page")
