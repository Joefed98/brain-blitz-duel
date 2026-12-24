"""Finish and box sounds (24 Dec 2026): level the ElevenLabs takes for review, on the house pipeline exactly
(scripts/sound-batch-2/process.py one_shot: trim to the attack, cut to target_ms with a 10 ms fade, ring out to the
natural decay up to 1.5 x target_ms where the cut would chop, levelled to the library's median for its length,
true peak at -1 dBFS or under, mono 44.1 kHz 96 kbps). Nothing here is wired and nothing goes in public/.
Usage: python3 -I scripts/sound-finish-dec24/process.py <originals dir> <generations.json> [workers]

Originals are not kept in the repo (house rule). <originals dir> holds <generation id>.mp3; <generations.json> lists
{id, session, prompt, created_at_unix_ms, credits}. takes.csv records each take's generation id, so an original can be
downloaded again from the ElevenLabs flow named in the review folder's README. A take already levelled from the same
generation is kept as it is; delete takes.csv to do them all again.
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
          "events", "raw_ms", "generation", "session", "credits"]


def one(job):
    row, take, gen, src = job
    name = f"{row['file']}.take{take}.mp3"
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copy(os.path.join(src, gen["id"] + ".mp3"), os.path.join(tmp, name))
        r = B2.one_shot({"file": name, "slot": row["file"], "pr": "", "category": row["category"],
                         "target_ms": row["target_ms"], "loop": "no"}, tmp, os.path.join(REVIEW, "takes"))
    return {"file": name, "take": take, "sound": row["file"], "slots": row["slots"], "category": row["category"],
            "name": row["name"], "target_ms": row["target_ms"], "ms": r.get("ms"), "lufs": r.get("lufs"),
            "target_lufs": r.get("target"), "true_peak": r.get("truePeak"), "events": r.get("events"),
            "raw_ms": r.get("raw_ms"), "generation": gen["id"], "session": gen["session"],
            "credits": round(gen.get("credits") or 0, 2)}


def main():
    src, gens = sys.argv[1], json.load(open(sys.argv[2]))
    workers = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    os.makedirs(os.path.join(REVIEW, "takes"), exist_ok=True)
    plan = list(csv.DictReader(open(os.path.join(REVIEW, "plan.csv"), newline="")))
    missing = [g["id"] for g in gens if not os.path.exists(os.path.join(src, g["id"] + ".mp3"))]
    if missing:
        print("no original yet, left out:", missing)
    gens = [g for g in gens if g["id"] not in missing]
    jobs, unused = [], {g["id"] for g in gens}
    for row in plan:
        # The status listing cuts a long prompt at 200 characters, so match on the start; the plan's starts are unique.
        mine = [g for g in gens if row["prompt"].startswith(g["prompt"][:200])]
        for take, g in enumerate(sorted(mine, key=lambda g: g["created_at_unix_ms"]), 1):
            jobs.append((row, take, g, src))
            unused.discard(g["id"])
    assert not unused, f"generations that match no planned sound: {sorted(unused)}"
    assert len({j[2]["id"] for j in jobs}) == len(jobs), "a generation matched two planned sounds"
    path = os.path.join(REVIEW, "takes.csv")
    done = {r["file"]: r for r in csv.DictReader(open(path, newline=""))} if os.path.exists(path) else {}

    def kept(row, take, g):
        name = f"{row['file']}.take{take}.mp3"
        r = done.get(name)
        same = r and r["generation"] == g["id"] and r["target_ms"] == row["target_ms"]
        return r if same and os.path.exists(os.path.join(REVIEW, "takes", name)) else None

    todo = [j for j in jobs if not kept(*j[:3])]
    with concurrent.futures.ProcessPoolExecutor(workers) as ex:
        fresh = {r["file"]: r for r in ex.map(one, todo)}
    res = [fresh.get(f"{j[0]['file']}.take{j[1]}.mp3") or kept(*j[:3]) for j in jobs]
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS)
        w.writeheader()
        w.writerows(res)
    for r in fresh.values():
        print(f"{r['file']:38} {r['raw_ms']:5} -> {r['ms']:5} ms  {r['lufs']:>6} (goal {r['target_lufs']}) tp {r['true_peak']}  events {r['events']}")
    print(len(res), "takes of", len({r["sound"] for r in res}), "sounds; credits", round(sum(float(r["credits"]) for r in res), 1))


if __name__ == "__main__":
    main()
