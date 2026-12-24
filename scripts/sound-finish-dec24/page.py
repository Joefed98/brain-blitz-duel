"""Build the review page for the finish and box sounds from plan.csv and takes.csv.
Usage: python3 -I scripts/sound-finish-dec24/page.py [standalone.html]
Writes docs/sound-cues/review-dec24/index.html (plays takes/*.mp3 beside it). With a path, also writes a copy there with
every take inside the file, for sending on its own.
"""
import base64, csv, json, os, re, sys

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
<title>Joulz finish and box sounds: pick a take</title>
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
.what, .quiet { color:var(--text2); font-size:14px; }
.takes { display:flex; flex-wrap:wrap; gap:8px; margin:10px 0; align-items:center; }
button, select, input { font:inherit; color:var(--text); background:var(--surface); border:1px solid var(--line); border-radius:10px; min-height:44px; padding:8px 14px; }
button { cursor:pointer; }
button:focus-visible, select:focus-visible, input:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
button.playing { border-color:var(--cyan); color:var(--cyan); }
button[aria-pressed="true"] { background:var(--gold); border-color:var(--gold); color:var(--bg); font-weight:700; }
.gap { flex-basis:100%; height:0; }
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
function play(btn, src) {
  const same = on === btn;
  stop();
  if (same) return;
  on = btn; btn.classList.add("playing");
  player.src = src;
  player.play().catch(() => { if (on === btn) stop(); });
}
function tally() {
  const n = SOUNDS.filter((s) => saved[s.id] && saved[s.id].pick).length;
  $("count").textContent = `${n} of ${SOUNDS.length} picked`;
}
function row(s) {
  const r = el("div", "row"); r.dataset.id = s.id;
  r.append(el("div", "name", s.name), el("div", "what", s.what));
  const t = el("div", "takes");
  for (const k of s.takes) {
    const b = el("button", "", `\\u25B6 Take ${k.n}`);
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
draw(); tally();
</script>
</body>
</html>
"""


def build(embed):
    plan = list(csv.DictReader(open(os.path.join(REVIEW, "plan.csv"), newline="")))
    takes = {}
    for t in csv.DictReader(open(os.path.join(REVIEW, "takes.csv"), newline="")):
        takes.setdefault(t["sound"], []).append(t)
    sounds = []
    for i, p in enumerate(plan):
        if p["file"] not in takes:
            continue
        group = "Every game" if i < 5 else "Category wins and losses" if i < 29 else f"{p['category']} games: wins"
        ks = []
        for t in takes[p["file"]]:
            path = os.path.join(REVIEW, "takes", t["file"])
            src = "takes/" + t["file"]
            if embed:
                src = "data:audio/mpeg;base64," + base64.b64encode(open(path, "rb").read()).decode()
            ks.append({"n": int(t["take"]), "src": src, "quiet": float(t["lufs"]) < float(t["target_lufs"]) - QUIET_DB})
        # The description is the prompt's own words; the shared style words after them are left out. Takes made from
        # different prompts are described one by one.
        again = p["prompt_louder"].split(" | ")
        words = [re.split(r" (?:Emphatic|Quiet|Low|Premium), ", p["prompt"] if t["prompt"] == "first" else again[int(t["prompt"].split()[1]) - 1])[0]
                 for t in takes[p["file"]]]
        what = words[0] if len(set(words)) == 1 else " ".join(f"Take {n}: {w}" for n, w in enumerate(words, 1))
        sounds.append({"id": p["file"], "group": group, "name": SHARED.get(p["name"], p["name"]), "what": what, "takes": ks})
    data = json.dumps(sounds, ensure_ascii=False).replace("</", "<\\/")
    return PAGE.replace("__DATA__", data), sounds


html, sounds = build(False)
open(os.path.join(REVIEW, "index.html"), "w").write(html)
if len(sys.argv) > 1:
    open(sys.argv[1], "w").write(build(True)[0])
print(len(sounds), "sounds,", sum(len(s["takes"]) for s in sounds), "takes on the page")
