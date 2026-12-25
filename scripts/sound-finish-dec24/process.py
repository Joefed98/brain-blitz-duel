"""Finish and box sounds (24 Dec 2026): level the ElevenLabs takes for review, on the house pipeline exactly
(scripts/sound-batch-2/process.py one_shot: trim to the attack, cut to target_ms with a 10 ms fade, ring out to the
natural decay up to 1.5 x target_ms where the cut would chop, levelled to the library's median for its length,
true peak at -1 dBFS or under, mono 44.1 kHz 96 kbps). Nothing here is wired and nothing goes in public/.
Usage: python3 -I scripts/sound-finish-dec24/process.py <originals dir> <generations.json> [workers]

Originals are not kept in the repo (house rule). <originals dir> holds <generation id>.mp3; <generations.json> lists
{id, session, prompt, created_at_unix_ms, credits}. takes.csv records each take's generation id, so an original can be
downloaded again from the ElevenLabs flow named in the review folder's README. A take already levelled from the same
generation is kept as it is; delete takes.csv and dropped.csv to do them all again.

Two takes a sound go to review. A take more than QUIET_DB under the library's level, or a finish cut to a blip, is dropped (dropped.csv keeps its
measures) and a re-make, asked for with plan.csv's prompt_louder, takes its place: the re-makes nearest the level first.
"""
import concurrent.futures, csv, importlib.util, json, os, shutil, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
REVIEW = os.path.join(ROOT, "docs", "sound-cues", "review-dec24")
_spec = importlib.util.spec_from_file_location("sound_batch_2", os.path.join(HERE, "..", "sound-batch-2", "process.py"))
B2 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B2)
B2.FIRST_EVENT_ONLY = set()
B2.SERIES = {}
FIELDS = ["file", "take", "sound", "slots", "category", "name", "target_ms", "ms", "lufs", "target_lufs", "true_peak",
          "events", "raw_ms", "generation", "session", "credits", "prompt"]
QUIET_DB = 6  # the first prompt's takes: further under the level than this is re-made
LEVEL_DB = 3  # a re-make must sit this near the level (the sound pipeline's own tolerance)
TAKES = 2


def review(r):
    """At level, and not cut to a blip (a finish under 40% of its asked length)."""
    return short(r) <= (QUIET_DB if r["prompt"] == "first" else LEVEL_DB) and (".finish." not in r["sound"] or int(r["ms"]) >= 0.4 * int(r["target_ms"]))


def short(r):
    return float(r["target_lufs"]) - float(r["lufs"])


def one(job):
    row, gen, which, src, out = job
    name = gen["id"] + ".mp3"
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copy(os.path.join(src, name), os.path.join(tmp, name))
        r = B2.one_shot({"file": name, "slot": row["file"], "pr": "", "category": row["category"],
                         "target_ms": row["target_ms"], "loop": "no"}, tmp, out)
    return {"file": "", "take": "", "sound": row["file"], "slots": row["slots"], "category": row["category"],
            "name": row["name"], "target_ms": row["target_ms"], "ms": r.get("ms"), "lufs": r.get("lufs"),
            "target_lufs": r.get("target"), "true_peak": r.get("truePeak"), "events": r.get("events"),
            "raw_ms": r.get("raw_ms"), "generation": gen["id"], "session": gen["session"], "credits": "", "prompt": which}


def read(name):
    path = os.path.join(REVIEW, name)
    return list(csv.DictReader(open(path, newline=""))) if os.path.exists(path) else []


def write(name, rows):
    with open(os.path.join(REVIEW, name), "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS)
        w.writeheader()
        w.writerows(rows)


def main():
    src, gens = sys.argv[1], json.load(open(sys.argv[2]))
    workers = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    takes = os.path.join(REVIEW, "takes")
    os.makedirs(takes, exist_ok=True)
    plan = read("plan.csv")
    missing = [g["id"] for g in gens if not os.path.exists(os.path.join(src, g["id"] + ".mp3"))]
    if missing:
        print("no original yet, left out:", missing)
    gens = sorted((g for g in gens if g["id"] not in missing), key=lambda g: g["created_at_unix_ms"])
    jobs = []
    for row in plan:
        again = [p for p in row["prompt_louder"].split(" | ") if p]
        for which, prompt in [("first", row["prompt"])] + [(f"louder {n}", p) for n, p in enumerate(again, 1)]:
            # The status listing cuts a long prompt at 200 characters, so match on the start; the plan's are unique.
            jobs += [(row, g, which) for g in gens if prompt.startswith(g["prompt"][:200])]
    ids = [g["id"] for _, g, _ in jobs]
    assert len(set(ids)) == len(ids), "a generation matched two planned prompts"
    assert len(ids) == len(gens), f"generations that match no planned prompt: {sorted({g['id'] for g in gens} - set(ids))}"

    with tempfile.TemporaryDirectory() as out:
        old = {r["generation"]: r for r in read("takes.csv") + read("dropped.csv")}
        for r in old.values():  # an unchanged take keeps its bytes; a dropped one keeps only its measures
            if r["file"] and os.path.exists(os.path.join(takes, r["file"])):
                shutil.copy(os.path.join(takes, r["file"]), os.path.join(out, r["generation"] + ".mp3"))
        have = lambda row, g: g["id"] in old and old[g["id"]]["target_ms"] == row["target_ms"] and (
            not old[g["id"]]["file"] or os.path.exists(os.path.join(out, g["id"] + ".mp3")))
        with concurrent.futures.ProcessPoolExecutor(workers) as ex:
            fresh = {r["generation"]: r for r in ex.map(one, [(row, g, w, src, out) for row, g, w in jobs if not have(row, g)])}
        kept, dropped = [], []
        for row in plan:
            mine = [{**(fresh.get(g["id"]) or old[g["id"]]), "prompt": w, "credits": round(g.get("credits") or 0, 2)}
                    for r, g, w in jobs if r is row]
            level = [r for r in mine if review(r)]
            first = [r for r in level if r["prompt"] == "first"]
            again = sorted((r for r in level if r["prompt"] != "first"), key=lambda r: max(short(r), 0))
            pick = (first + again)[:TAKES]
            for take, r in enumerate(pick, 1):
                kept.append({**r, "take": take, "file": f"{row['file']}.take{take}.mp3"})
            dropped += [{**r, "take": "", "file": ""} for r in mine if r not in pick]
            if len(pick) < TAKES:
                print(f"{row['file']}: {len(pick)} of {TAKES} takes at level")
        redo = [r["generation"] for r in kept if not os.path.exists(os.path.join(out, r["generation"] + ".mp3"))]
        by_id = {g["id"]: (row, g, w, src, out) for row, g, w in jobs}
        for i in redo:  # dropped before, picked now
            one(by_id[i])
        for f in os.listdir(takes):
            os.remove(os.path.join(takes, f))
        for r in kept:
            shutil.copy(os.path.join(out, r["generation"] + ".mp3"), os.path.join(takes, r["file"]))
    write("takes.csv", kept)
    write("dropped.csv", dropped)
    for r in fresh.values():
        print(f"{r['sound']:28} {r['prompt']:8} {r['raw_ms']:5} -> {r['ms']:5} ms  {r['lufs']:>6} (goal {r['target_lufs']}) tp {r['true_peak']}  events {r['events']}")
    print(len(kept), "takes of", len({r["sound"] for r in kept}), "sounds;", len(dropped), "dropped; credits",
          round(sum(g.get("credits") or 0 for g in gens), 1))


if __name__ == "__main__":
    main()
