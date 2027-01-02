"""Saves the finish and box sounds and the older short effects at 64 kbps, matched for loudness, so the offline download
fits its 68 MB (Joe, 31 Dec 2026). docs/sound-cues/smaller-dec31.md has what was done and how to put an original back.
Usage: python3 encode.py <originals dir> <out dir> <files.json> <report.json>

<files.json> is a list of file names. Per file: mono at 64 kbps (a stereo file at 96 kbps, joint), its own sample rate, CBR
with the LAME gapless tag (fix.py's writer), its exact length kept. Loudness is measured as measure.py does (ebur128, 1 s of silence
either side) and a gain is applied until the new file is within 0.1 LU of the old; the true peak may not pass the old
file's or -1 dBFS, whichever is higher. A file that can't be matched within 0.3 LU, whose length would change, or that gets
no smaller is left as it was, and the report says why. A sound the peak holds back goes through
fix.py's transparent limiter. Sounds under ebur128's floor are matched on RMS instead."""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sound-audit-nov-2026"))
import lametag  # noqa: E402
from fix import MAX_DISTORTION, distortion_db, limit, load, write  # noqa: E402
from measure import lufs, rms_db  # noqa: E402

FLOOR = -60.0


def level(x, sr):
    i, tp = lufs(x, sr)
    return (i if i > FLOOR else None), tp


def one(job):
    try:
        return save(job)
    except (subprocess.CalledProcessError, IndexError, ValueError) as e:  # too short to encode or measure
        half = os.path.join(job[1], job[2])
        if os.path.exists(half):
            os.unlink(half)
        return {"file": job[2], "from": os.path.getsize(os.path.join(job[0], job[2])), "kept": f"too short ({type(e).__name__})"}


def save(job):
    src, out, name = job
    a = os.path.join(src, name)
    b = os.path.join(out, name)
    x, sr, ch, kbps = load(a)
    rate = 64 if ch == 1 else 96
    r = {"file": name, "from": os.path.getsize(a), "ch": ch, "kbps": [kbps, rate]}
    if kbps <= rate or not len(x):
        return {**r, "kept": "already as small"}
    want, tp0 = level(x, sr)
    ceiling = max(tp0, -1.0) + 0.05
    gain = 0.0
    best = None
    for _ in range(5):
        write(b, x * 10 ** (gain / 20), sr, sr, rate)
        y, sr2, ch2, _k = load(b)
        got, tp = level(y, sr2)
        off = (got - want) if want is not None and got is not None else rms_db(y) - rms_db(x)
        if tp <= ceiling and (best is None or abs(off) < abs(best[0])):
            best = (off, gain, tp, open(b, "rb").read(), y)
        if tp > ceiling:
            gain -= tp - ceiling + 0.02
            if best is not None:
                break
        elif abs(off) <= 0.1:
            break
        else:
            gain -= off
    limited = False
    if (best is None or abs(best[0]) > 0.3) and want is not None:
        # The peak is in the way: the library's own transparent limiter (fix.py), while what it shaves stays 14 dB under.
        gain = 0.5
        for _ in range(6):
            lin = x * 10 ** (gain / 20)
            lim = limit(lin, sr)
            if len(lim) != len(x) or distortion_db(lin, lim) > -MAX_DISTORTION:
                break
            write(b, lim, sr, sr, rate)
            y, sr2, _c, _k = load(b)
            got, tp = level(y, sr2)
            off = (got if got is not None else -99) - want
            if tp <= ceiling and (best is None or abs(off) < abs(best[0])):
                best, limited = (off, gain, tp, open(b, "rb").read(), y), True
            if abs(off) <= 0.1 or tp > ceiling:
                break
            gain -= off
    os.unlink(b)
    if best is None or abs(best[0]) > 0.3:
        return {**r, "kept": "loudness can't be matched", "off": None if best is None else round(best[0], 2)}
    off, gain, tp, data, y = best
    if len(y) != len(x):
        return {**r, "kept": f"length {len(x)} -> {len(y)}"}
    if len(data) >= r["from"]:
        return {**r, "kept": "no smaller"}
    open(b, "wb").write(data)
    n = len(x)
    X, Y = (np.abs(np.fft.rfft(v.mean(1))) ** 2 for v in (x, y))
    f = np.fft.rfftfreq(n, 1 / sr)
    hi = f > 9000
    err = y - x * 10 ** (gain / 20)
    tail = slice(int(n * 0.7), n)
    return {**r, "to": len(data), "off": round(off, 2), "gain": round(gain, 2), "lufs": want, "peak": [tp0, tp],
            "limited": limited, "secs": round(n / sr, 3), "bright": round(float(X[hi].sum() / max(X.sum(), 1e-20)), 4),
            "brightLost": round(float(10 * np.log10((Y[hi].sum() + 1e-12) / (X[hi].sum() + 1e-12))), 2),
            "noise": round(rms_db(err) - rms_db(x), 2),
            "tailNoise": round(rms_db(err[tail]) - rms_db(x[tail]), 2), "tailLevel": round(rms_db(x[tail]) - rms_db(x), 2)}


if __name__ == "__main__":
    src, out, files, report = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    names = json.load(open(files))
    with ProcessPoolExecutor(4) as ex:
        rows = list(ex.map(one, [(src, out, n) for n in names], chunksize=8))
    json.dump(rows, open(report, "w"), indent=0)
    done = [r for r in rows if "to" in r]
    print(f"{len(done)} of {len(rows)} saved smaller, {sum(r['from'] for r in done) / 1048576:.2f} -> {sum(r['to'] for r in done) / 1048576:.2f} MB")
    for r in rows:
        if "kept" in r:
            print("kept", r["file"], r["kept"], r.get("off", ""))
