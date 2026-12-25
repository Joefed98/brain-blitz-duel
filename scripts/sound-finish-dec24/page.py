"""Build the review page for the finish and box sounds from round4.csv (shown first), round3.csv, round2.csv, plan.csv and takes.csv.
Order: Round 4 (the sounds Joe turned down, made again), Round 3, the first-round game finishes that were kept (KEPT in round3.py), Round 2 (in the app), then Old.
Usage: python3 -I scripts/sound-finish-dec24/page.py [standalone.html] [--share DIR]
Writes docs/sound-cues/review-dec24/index.html (plays takes/*.mp3 beside it). With a path, also writes a copy there with
every take inside the file, for sending on its own. With --share, also writes DIR/index.html and DIR/t/<row><a|b>.mp3 (r2- and r3-<row><a|b|c>.mp3 for the later rounds):
the same page with short file names, for publishing as a private artifact.
"""
import base64, csv, json, os, re, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from round2 import ROUND2  # noqa: E402
from round3 import CATEGORY, KEPT  # noqa: E402
from round4 import SOUNDS as AGAIN  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REVIEW = os.path.join(HERE, "..", "..", "docs", "sound-cues", "review-dec24")
KEEP_DB = 3  # a kept first-round take sits within this of the library's level for its length; the rest go to Old
IN_APP = "Round 2: the performance box, in the app on this branch"
KEPT_GROUP = "Kept from Round 1: game finishes that fit (Hover is the reference)"
SHARED = {"arrive": "The box arrives", "count": "The score counts up", "landWin": "The count lands on a win",
          "landLoss": "The count lands on a loss", "continue": "The Continue press"}

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Joulz finish and box sounds</title>
<meta name="claude:search" content="Sound review page for the Joulz games: Round 4 at the top, 13 win and loss sounds made again from notes, three takes each with their prompts, then the earlier rounds with the takes now in the app marked. Play each take, pick one or neither, add a note, and copy the picks as text. Dark, one column, made for a phone. Also: sound picker, audio takes, win and loss stings.">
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
<h1>Finish and box sounds</h1>
<p>Play each take, then choose one or Neither. Your picks and notes are saved in this browser as you go. When you are done, press Copy picks and paste the list back to Claude.</p>
<p><b>Round 4 is at the top:</b> the 13 sounds you turned down, made again from your notes, three takes each with the prompt under them. You have picked from all of them, so nothing here is waiting for you.</p>
<p>Each sound says which take is now in the app. Change a pick or a note there and it will be in the list you copy. Use Show to jump to a group.</p>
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
const ready = new Map(), loading = new Map(), packs = new Map();
const get = (url, as) => fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r[as](); });
// Round 3's takes come six sounds to a file: "pack.json#take", each take as base64.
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
  if (s.app) r.append(el("div", "app", s.app));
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


def build(embed=False, share=None):
    plan = list(csv.DictReader(open(os.path.join(REVIEW, "plan.csv"), newline="")))
    takes = {}
    for t in csv.DictReader(open(os.path.join(REVIEW, "takes.csv"), newline="")):
        takes.setdefault(t["sound"], []).append(t)
    packs = {}

    def source(folder, file, short):
        path = os.path.join(REVIEW, folder, file)
        if share and folder == "round3":
            pack = f"t/r3-pack{(int(re.search(r'-(\d+)', short)[1]) + 5) // 6:02}.json"
            packs.setdefault(pack, {})[short[:-4]] = base64.b64encode(open(path, "rb").read()).decode()
            return f"{pack}#{short[:-4]}"
        if share:
            shutil.copyfile(path, os.path.join(share, "t", short))
            return "t/" + short
        if embed:
            return "data:audio/mpeg;base64," + base64.b64encode(open(path, "rb").read()).decode()
        return f"{folder}/{file}"

    def rows(name):
        by = {}
        for t in csv.DictReader(open(os.path.join(REVIEW, name), newline="")):
            by.setdefault(t["sound"], []).append(t)
        return by.items()

    def prompts(ts):
        by = {}
        for t in ts:
            by.setdefault((t["prompt"], t.get("made", "")), []).append(t["take"])
        return [{"takes": ("Takes " if len(n) > 1 else "Take ") + (", ".join(n[:-1]) + " and " if len(n) > 1 else "") + n[-1], "text": p, "made": m}
                for (p, m), n in by.items()]

    sounds = []
    wired = json.load(open(os.path.join(REVIEW, "wired.json")))
    picked = dict(re.findall(r"^([\w.]+): take (\d)", open(os.path.join(REVIEW, "picks-2026-12-25.txt")).read(), re.M))
    picked.update(re.findall(r"^([\w.]+): take (\d)", open(os.path.join(REVIEW, "picks-round4.txt")).read(), re.M))
    mixed = {"r3.chargebank.finish.win": "Takes 2 and 3", "r3.breaker.finish.loss": "Takes 1 and 3"}

    def app(key):
        """What of this sound plays in the app now."""
        if key in mixed:
            return f"In the app: {mixed[key]} played together."
        if key.startswith("r2."):
            kept = {"box.loss": "takes 1 and 2, in turn", "continue": "take 3"}.get(key[3:], "all three takes, in turn")
            retro = {"count.loop": 3, "count.200": 2}.get(key[3:])
            return f"In the app: {kept}." + (f" Retro games always play take {retro}." if retro else "")
        if key.removeprefix("r3.") in AGAIN:
            return "You turned this down: Round 4 replaced it."
        who, _, how = re.sub(r"^r[34]\.", "", key).split(".")
        if who in CATEGORY:
            by = {}
            for g, (cat, t) in wired["stings"][how].items():
                if cat == who:
                    by.setdefault(t, []).append(games[g]["name"])
            return "In the app: " + "; ".join(f"take {t} in {', '.join(by[t])}" for t in sorted(by)) + "." if by else ""
        return f"In the app: take {picked[key]}." if key in picked and f"{who}.{how}" in wired["own"] else ""

    games = {p["file"].split(".")[0]: p for p in plan[29:]}
    cats = {p["file"].split(".")[0]: p["name"] for p in plan[5:29]}
    place = {c: i for i, c in enumerate(dict.fromkeys(p["category"] for p in games.values()))}
    for i, (slot, ts) in enumerate(rows("round4.csv"), 1):
        who, _, how = slot.split(".")
        name = f"{re.sub(' (win|loss)$', '', cats[who])}: {how} sting" if who in CATEGORY else f"{games[who]['name']}: {how} finish"
        sounds.append({"id": "r4." + slot, "order": (-1, who not in CATEGORY), "group": "Round 4: made again from your notes", "slot": slot, "name": name, "app": app("r4." + slot),
                       "what": f"You said: \u201c{AGAIN[slot][1]}\u201d", "prompts": prompts(ts),
                       "takes": [{"n": int(t["take"]), "src": source("round4", t["file"], f"r4-{i}{'abc'[int(t['take']) - 1]}.mp3"), "quiet": False, "flag": " and ".join(v for k, v in FAULTS.items() if k in t["faults"])} for t in ts]})
    for i, (slot, ts) in enumerate(rows("round3.csv"), 1):
        who, _, how = slot.split(".")
        if who in CATEGORY:
            order, name = (0, how == "loss"), f"{re.sub(' (win|loss)$', '', cats[who])}: {how} sting"
            group = f"Round 3: a {how} sting for each category"
            what = "Plays for this category's games." if how == "win" else "Plays for this category's games, 3 dB softer than a win."
        else:
            g = games[who]
            order, name = (1, place[g["category"]], list(games).index(who), how == "loss"), f"{g['name']}: {how} finish"
            group = f"Round 3: {g['category']} games"
            what = "Its win is in the Kept group." if how == "loss" and who in KEPT else ""
        sounds.append({"id": "r3." + slot, "order": order, "group": group, "slot": slot, "name": name, "what": what, "app": app("r3." + slot), "prompts": prompts(ts),
                       "takes": [{"n": int(t["take"]), "src": source("round3", t["file"], f"r3-{i}{'abc'[int(t['take']) - 1]}.mp3"), "quiet": False, "flag": " and ".join(v for k, v in FAULTS.items() if k in t["faults"])} for t in ts]})
    for i, (key, ts) in enumerate(rows("round2.csv"), 1):
        sounds.append({"id": key, "order": (3,), "group": IN_APP, "slot": key, "name": ROUND2[key][0], "app": app(key),
                       "what": f"What it tells the player: \u201c{ROUND2[key][1]}\u201d", "prompts": prompts(ts),
                       "takes": [{"n": int(t["take"]), "src": source("round2", t["file"], f"r2-{i}{'abc'[int(t['take']) - 1]}.mp3"), "quiet": False} for t in ts]})
    for i, p in enumerate(plan):
        if p["file"] not in takes:
            continue
        slot, who = p["slots"].strip("()"), p["file"].split(".")[0]
        if i < 5:
            order, group = 0, "Old: the box and the count"
        elif i < 29:
            order, group = 1, "Old: category stings"
        else:
            order, group = 2, "Old: game wins"
        # The description is the prompt's own words; the shared style words after them are left out. Takes made from
        # different prompts are described one by one.
        again = p["prompt_louder"].split(" | ")
        halves = {"kept": [], "old": []}
        for t in takes[p["file"]]:
            short = float(t["target_lufs"]) - float(t["lufs"])
            words = re.split(r" (?:Emphatic|Quiet|Low|Premium), ", p["prompt"] if t["prompt"] == "first" else again[int(t["prompt"].split()[1]) - 1])[0]
            halves["kept" if i >= 29 and who in KEPT and short <= KEEP_DB else "old"].append(
                ({"n": int(t["take"]), "src": source("takes", t["file"], f"{i + 1}{'ab'[int(t['take']) - 1]}.mp3"), "quiet": short > KEEP_DB}, words))
        for half, ks in halves.items():
            if not ks:
                continue
            words = [w for _, w in ks]
            what = words[0] if len(set(words)) == 1 else " ".join(f"Take {k['n']}: {w}" for k, w in ks)
            if half == "old" and halves["kept"]:
                what = "Its other take was kept; this one is too quiet. " + what
            sounds.append({"id": p["file"] + (" (old take)" if half == "old" and halves["kept"] else ""), "slot": slot, "name": SHARED.get(p["name"], p["name"]), "what": what, "app": app(p["file"]) if i >= 29 and half == "kept" else "",
                           "order": (2, who != "hover") if half == "kept" else (4, order), "group": KEPT_GROUP if half == "kept" else group, "takes": [k for k, _ in ks]})
    for pack, held in packs.items():
        open(os.path.join(share, pack), "w").write(json.dumps(held, indent=0))
    sounds.sort(key=lambda s: s["order"])
    data = json.dumps(sounds, ensure_ascii=False).replace("</", "<\\/")
    return PAGE.replace("__DATA__", data), sounds


FAULTS = {"quiet": "quiet", "blip": "very short", "chopped": "cut off at the end", "boomy": "low, so it may be weak on a phone speaker", "off key": "out of key"}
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
