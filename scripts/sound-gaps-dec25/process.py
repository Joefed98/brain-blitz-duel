"""Level the sound-gap takes for review, on the house pipeline (as PR 892's round 3 did: trim to the first sound, cut the tail,
level to the library's median for the length, true peak -1 dBFS or under), and measure what a listener would mind.
  python3 -I scripts/sound-gaps-dec25/process.py <originals dir> <wave> [slot ...]
Naming slots redoes only those and keeps the rest of the wave.
<originals dir> holds <generation id>.mp3 (not kept in the repo; the flow is named in the review README).
Writes docs/sound-cues/review-gaps/wave<n>/*.mp3 and wave<n>.csv. Nothing here is wired and nothing goes in public/.
"""
import concurrent.futures, csv, importlib.util, json, os, shutil, sys

os.environ.setdefault("OMP_NUM_THREADS", "1")  # one thread a worker: more of them fight over the cores
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from waves import ALSO, ENDS_LOUD, LOOPS, WAVES  # noqa: E402

REVIEW = os.path.join(HERE, "..", "..", "docs", "sound-cues", "review-gaps")
FIELDS = ["file", "slot", "take", "ms", "lufs", "target_lufs", "true_peak", "end_db", "low", "in_c", "moved", "faults", "generation", "credits", "prompt"]

KEEP = 3
LOUDER = {("3c", "rated.promote.top500"): 1.5, ("3d", "rated.promote.lightning"): 1.5, ("3d", "rated.promote.top500"): 2.5,
          ("6b", "ricochet.fallWhistle"): -4}  # wave, slot: LU over or under the house level. Each promotion lands above the tier below it; the fall is a light breath under the hit.


def notes(power, f):
    """How much of 200 Hz to 4 kHz is notes, not crackle: what stands well clear of the semitones around it, by semitone."""
    import numpy as np
    band = (f > 200) & (f < 4000)
    n = np.round(69 + 12 * np.log2(f[band] / 440)).astype(int)
    n -= n.min()
    power, wide = np.bincount(n, power[band]), np.bincount(n)
    level = power / wide
    around = np.array([np.median(level[max(0, i - 6):i + 7]) for i in range(len(level))])
    return np.where(level > 4 * around, power - around * wide, 0).sum() / power.sum()


def house():
    spec = importlib.util.spec_from_file_location("sound_batch_2", os.path.join(HERE, "..", "sound-batch-2", "process.py"))
    B2 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(B2)
    return B2


def loop(slot, gen, x, path):
    """A take the model made to loop: kept whole at the house's loop level, with how well its end meets its start."""
    import numpy as np
    P, SR = B2.P, B2.SR
    env = np.array([np.sqrt((x[i:i + 441] ** 2).mean()) for i in range(0, len(x) - 440, 441)])
    hit = int(env.argmax())
    while env[hit] > env.max() / 30 and hit > 0:
        hit -= 1
    x = np.roll(x, -hit * 441)  # it has no beginning, so it starts on its ring
    P.level(x - x.mean(), path, True)
    y = B2.fix.load(path)[0]
    lufs, tp = B2.fix.ebur(np.concatenate([y, y]), SR)
    m = y.mean(1)
    power, f = np.abs(np.fft.rfft(m)) ** 2, np.fft.rfftfreq(len(m), 1 / SR)
    low = power[f < 200].sum() / power.sum()
    n = SR // 20
    print(slot, gen["id"], "join", B2.measure.join(y, SR), "end/start dB", round(20 * np.log10(np.sqrt((m[-n:] ** 2).mean()) / np.sqrt((m[:n] ** 2).mean())), 1))
    return {"slot": slot, "ms": round(len(m) / SR * 1000), "lufs": round(float(lufs), 1), "target_lufs": -16.8, "true_peak": round(float(tp), 1), "end_db": "",
            "low": round(float(low), 2), "in_c": "", "moved": 0, "faults": " ".join(n for n, bad in (("quiet", lufs < -20.3), ("boomy", low > 0.7)) if bad),
            "generation": gen["id"], "credits": round(gen["credits"], 2), "prompt": gen["prompt"]}


def take(job):
    import numpy as np
    global B2
    if "B2" not in globals():
        B2 = house()
    P, SR = B2.P, B2.SR
    wave, slot, (_, _, _, asked, most, reward), gen, src, path = job
    x = P.decode(os.path.join(src, gen["id"] + ".mp3"))[0]
    if slot in LOOPS:
        return loop(slot, gen, x, path)
    peak = np.abs(x).max()
    x = x[max(0, np.nonzero(np.abs(x) > 0.02 * peak)[0][0] - SR // 1000):]
    whole = len(x)
    x = x[:np.nonzero(np.abs(x) > peak * 10 ** (-45 / 20))[0][-1] + 1]
    finished = whole - len(x) > 0.1 * SR  # silence follows, so a loud ending is how the sound ends
    level = lambda: np.array([np.sqrt((x[i:i + 441] ** 2).mean()) for i in range(0, max(1, len(x) - 440), 441)])
    env = level()
    if (late := np.nonzero(env > env.max() / 8)[0][0]) > 10 and late * 10 < 0.4 * asked * 1000:  # a faint lead-in
        x = x[(late - 4) * 441:]
    finished = finished and len(x) <= int(most / 1000 * SR)
    x = x[:int(most / 1000 * SR)]
    env = level()
    end_db = 20 * np.log10(env[-6:].mean() / env.max() + 1e-6)
    power = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    low = power[f < 200].sum() / power.sum()
    band = (f > 200) & (f < 4000)
    note = np.round(69 + 12 * np.log2(f[band] / 440)).astype(int) % 12
    fit = lambda k: power[band][np.isin((note + k) % 12, [0, 2, 4, 5, 7, 9, 11])].sum() / power[band].sum()
    in_c, moved = fit(0), 0
    # Crackle spreads over every note, so it reads as "off key" when there is no key to be off. Only a sound with notes in it is judged or moved.
    tuned = notes(np.abs(np.fft.rfft(x, max(len(x), SR))) ** 2, np.fft.rfftfreq(max(len(x), SR), 1 / SR)) >= 0.25
    if reward and tuned and in_c < 0.9:  # moved to C major, where the app's other rewards sit, by the least that does it
        moved = max((0, -1, 1, -2, 2), key=lambda k: fit(k) - 0.05 * abs(k))
        in_c = fit(moved)
        x = B2.shift(x, moved)
    x[:44] *= np.linspace(0, 1, 44)
    n = min(len(x), int((0.12 if end_db > -30 else 0.02) * SR))
    x[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))
    ms = len(x) / SR * 1000
    if len(x) < 0.25 * SR:  # libmp3lame breaks on very short clicks
        x = np.concatenate([x, np.zeros(int(0.25 * SR) - len(x))])
    usual = P.target_lufs
    P.target_lufs = lambda *a, **k: usual(*a, **k) + LOUDER.get((wave, slot), 0)
    P.level(x, path, False, max_short=3)
    lufs, tp = B2.fix.ebur(B2.fix.load(path)[0], SR)
    target = P.target_lufs(len(x) / SR, False)
    P.target_lufs = usual
    faults = [n for n, bad in (("quiet", target - lufs > 3.5), ("blip", ms < 0.3 * asked * 1000 and asked > 0.5), ("chopped", end_db > -8 and not finished and slot not in ENDS_LOUD),
                               ("boomy", low > 0.7), ("off key", reward and tuned and in_c < 0.8), ("crackle", reward and not tuned)) if bad]
    return {"slot": slot, "ms": round(ms), "lufs": round(float(lufs), 1), "target_lufs": round(float(target), 1), "true_peak": round(float(tp), 1),
            "end_db": round(float(end_db), 1), "low": round(float(low), 2), "in_c": round(float(in_c), 2) if reward and tuned else "", "moved": moved,
            "faults": " ".join(faults), "generation": gen["id"], "credits": round(gen["credits"], 2), "prompt": gen["prompt"]}


def main(src, wave, *only):
    every, also = json.load(open(os.path.join(HERE, "generations.json"))), {i for ids in ALSO.get(wave, {}).values() for i in ids}
    gens = [g for g in every if g["wave"] == wave or g["id"] in also]
    out = os.path.join(REVIEW, f"wave{wave}")
    kept = [r for r in csv.DictReader(open(os.path.join(REVIEW, f"wave{wave}.csv"), newline="")) if r["slot"] not in only] if only else []
    if not only:
        shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out, exist_ok=True)
    slots = only or tuple(WAVES[wave]["sounds"])
    jobs = [(wave, slot, spec, g, src, os.path.join(out, g["id"] + ".mp3")) for slot, spec in WAVES[wave]["sounds"].items() if slot in slots for g in gens if g["slot"] == slot]
    with concurrent.futures.ProcessPoolExecutor(4) as ex:
        done = list(ex.map(take, jobs))
    rows = []
    for slot in slots:
        mine, extra = ([r for r in done if r["slot"] == slot and (r["generation"] in also) == e] for e in (False, True))
        if len(mine) > KEEP:  # the clean ones, then the newest wording
            mine = sorted(reversed(mine), key=lambda r: (bool(r["faults"]), r["low"] > 0.5))
        for n, r in enumerate(mine[:KEEP] + extra, 1):
            rows.append({"file": f"{slot}.take{n}.mp3", "take": n, **r})
            os.rename(os.path.join(out, r["generation"] + ".mp3"), os.path.join(out, rows[-1]["file"]))
        for r in mine[KEEP:]:
            os.remove(os.path.join(out, r["generation"] + ".mp3"))
    order = list(WAVES[wave]["sounds"])
    rows = sorted(kept + rows, key=lambda r: (order.index(r["slot"]), int(r["take"])))
    with open(os.path.join(REVIEW, f"wave{wave}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS)
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        if r["slot"] not in slots:
            continue
        print(f"{r['file']:36} {r['ms']:5} ms {r['lufs']:6} / {r['target_lufs']:6} tp {r['true_peak']:5} end {r['end_db']:6} low {r['low']:4} C {r['in_c']} {r['moved']} {r['faults']}")
    print(len(done), "takes made,", len(rows), "on the page; credits", round(sum(r["credits"] for r in done), 1))


if __name__ == "__main__":
    main(*sys.argv[1:])
