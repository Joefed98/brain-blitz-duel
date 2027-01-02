"""Joe's picks of 25 December 2026 (docs/sound-cues/review-dec24/picks-2026-12-25.txt, then picks-round4.txt) into the app.

  bun scripts/sound-finish-dec24/finishes.ts > finishes.json
  python3 scripts/sound-finish-dec24/wire.py finishes.json

`finishes.json` is each game's finish length by result (ms, with a Retro game's marquee), as the game modules declare it.
Copies every picked take to public/sounds/, mixes the two pairs Joe asked for, shares each category's stings over its games,
and writes the manifest's lines and round-end.md's tables. Run again after a new list of picks.
"""
import csv, json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan

ROOT = os.path.join(HERE, "..", "..")
REVIEW = os.path.join(ROOT, "docs", "sound-cues", "review-dec24")
SOUNDS = os.path.join(ROOT, "public", "sounds")
MANIFEST = os.path.join(ROOT, "src", "lib", "fx", "manifest.ts")
DOC = os.path.join(ROOT, "docs", "sound-cues", "round-end.md")

CATEGORY = {game: cat for cat, games in plan.GAMES.items() for game in games}
# "On top of one another" (Joe): both takes from the same start.
PAIRS = {("chargebank", "win"): (2, 3), ("breaker", "loss"): (1, 3)}
# Joe's words for each category: the takes in use, his favourites first.
STINGS = {
    "win": {"number": (1, 2, 3), "speed": (1, 2, 3), "attention": (1, 2, 3), "word": (2, 1, 3), "pattern": (3, 1, 2),
            "joulz": (1, 2, 3), "retro": (1, 2, 3), "sports": (1, 2, 3), "cards": (1, 2, 3), "action": (1, 2, 3), "logic": (2,), "strategy": (1,)},
    "loss": {"number": (1, 2, 3), "speed": (1, 2), "attention": (1, 2, 3), "word": (1, 2, 3), "pattern": (1, 2, 3),
             "logic": (1, 2, 3), "joulz": (1, 2, 3), "sports": (1, 2, 3), "cards": (1, 2, 3), "retro": (1, 2, 3), "action": (1,), "strategy": (1, 2, 3)},
}
# The stings whose Round 3 takes he turned down: these are Round 4's.
ROUND4 = {("win", "logic"), ("win", "strategy"), ("loss", "retro"), ("loss", "action"), ("loss", "strategy")}
# Action's third win is for "the more intense action games": the siege, the rock field and the chased run.
INTENSE = ("bastion", "swerve", "flip")
# The review's kept take of each box sound, by number (Joe's round 2 picks).
BOX = {"box.win": ("win", (1, 2, 3)), "box.loss": ("loss", (1, 2)), "count.loop": ("count", (1, 2, 3)), "count.land": ("land", (1, 2, 3)),
       "count.200": ("perfect", (1, 2, 3)), "part": ("part", (1, 2, 3)), "line": ("line", (1, 2, 3)), "continue": ("continue", (3,))}


def lengths(name):
    with open(os.path.join(REVIEW, name), newline="") as f:
        return {r["file"]: int(r["ms"]) for r in csv.DictReader(f)}


def picks():
    """{(game, result): (folder, file)} for every take Joe chose."""
    out = {}
    for line in open(os.path.join(REVIEW, "picks-2026-12-25.txt")):
        m = re.match(r"(r3\.)?([a-z]+)\.finish\.(win|loss): take (\d)", line)
        if m and m[2] in CATEGORY:
            out[m[2], m[3]] = ("round3" if m[1] else "takes", f"{m[2]}.finish.{m[3]}.take{m[4]}.mp3")
    for line in open(os.path.join(REVIEW, "picks-round4.txt")):
        m = re.match(r"r4\.([a-z]+)\.finish\.(win|loss): take (\d)", line)
        if m and m[1] in CATEGORY:
            out[m[1], m[2]] = ("round4", f"{m[1]}.finish.{m[2]}.take{m[3]}.mp3")
    return out


def mix(game, how):
    """Two takes from one start, levelled by the house pipeline as one sound."""
    import numpy as np
    import round3 as R3
    B2 = R3.house()
    P, SR = B2.P, B2.SR
    a, b = (P.decode(os.path.join(REVIEW, "round3", f"{game}.finish.{how}.take{t}.mp3"))[0] for t in PAIRS[game, how])
    x = np.zeros(max(len(a), len(b)))
    x[:len(a)] += a
    x[:len(b)] += b
    # MP3 padding at the ends goes, as every take's did.
    loud = np.nonzero(np.abs(x) > np.abs(x).max() * 10 ** (-45 / 20))[0]
    x = x[max(0, loud[0] - SR // 1000):loud[-1] + 1]
    x[:44] *= np.linspace(0, 1, 44)
    n = int(0.03 * SR)
    x[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))
    base = P.target_lufs
    P.target_lufs = lambda s, l: base(s, l) - (R3.LOSS_DB if how == "loss" else 0)
    path = os.path.join(SOUNDS, f"{game}.finish.{how}.mp3")
    try:
        P.level(x, path, False, max_short=R3.MAX_SHORT)
    finally:
        P.target_lufs = base
    lufs, tp = B2.fix.ebur(B2.fix.load(path)[0], SR)
    print(f"mixed {game}.finish.{how}: {len(x) / SR * 1000:.0f} ms, {lufs:.1f} LUFS, {tp:.1f} dBTP")
    return round(len(x) / SR * 1000)


def body(path):
    """When a sound is as good as over, ms: from here its tail is 26 dB under its loudest, unheard beneath the next sound."""
    import numpy as np, subprocess
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "44100", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    env = np.array([np.sqrt((x[i:i + 882] ** 2).mean()) for i in range(0, len(x) - 881, 441)])
    return int(np.nonzero(env > env.max() * 10 ** (-26 / 20))[0][-1]) * 10 + 20


def share(how, said, finish, long):
    """Which take each game's sting is: shared evenly, Joe's favourites first, only where it fits after the game's own sound."""
    out, none = {}, []
    for cat, takes in STINGS[how].items():
        used = {t: 0 for t in takes}
        room = {g: finish[g][how] - said.get((g, how), 0) for g in plan.GAMES[cat]}
        fits = lambda g: [t for t in takes if long[f"{cat}.finish.{how}.take{t}.mp3"] <= room[g]
                          and not (cat == "action" and how == "win" and (t == 3) != (g in INTENSE))]
        for g in sorted(room, key=lambda g: (len(fits(g)), list(room).index(g))):  # the hardest to place choose first
            can = fits(g)
            if not can:
                none.append(g)
                continue
            t = min(can, key=lambda t: (used[t], takes.index(t)))
            used[t] += 1
            out[g] = (cat, t)
    return out, none


def document(own, stings, long):
    """round-end.md's rows for the finishes and their stings; the words above them are written by hand."""
    out = []
    for line in open(DOC).read().split("\n"):
        m = re.match(r"\| `([a-z]+)\.(finish|sting)\.(win|loss)` \| ([^|]*?): its ", line)
        if not m:
            out.append(line)
            continue
        g, kind, how, name = m.groups()
        if kind == "sting":
            continue
        ms = own.get((g, how))
        file = f"its own file{', two takes mixed' if (g, how) in PAIRS else ''}" if ms else "silent until Joe picks a take"
        out.append(f"| `{g}.finish.{how}` | {name}: its {how} finish begins | {file} | {(ms or 1400) / 1000:.1f} s |")
        if g in stings[how]:
            cat, t = stings[how][g]
            out.append(f"| `{g}.sting.{how}` | {name}: its {how} finish sound dies away, before the box | the {plan.CATEGORY[cat][0]} {how} sting, take {t} "
                       f"| {long[f'{cat}.finish.{how}.take{t}.mp3'] / 1000:.1f} s |")
    open(DOC, "w").write("\n".join(out))


def main(finishes):
    raw = json.load(open(finishes))
    finish = {g: raw[g] for g in CATEGORY}
    said = {}
    r1, r2, r3, r4 = lengths("takes.csv"), lengths("round2.csv"), lengths("round3.csv"), lengths("round4.csv")
    long = {**r3, **{f: ms for f, ms in r4.items() if (f.split(".")[2], f.split(".")[0]) in ROUND4}}
    chosen, own = picks(), {}
    for (g, how), (folder, file) in chosen.items():
        shutil.copy(os.path.join(REVIEW, folder, file), os.path.join(SOUNDS, f"{g}.finish.{how}.mp3"))
        own[g, how] = {"round4": r4, "round3": r3, "takes": r1}[folder][file]
    for pair in PAIRS:
        own[pair] = mix(*pair)
    for g, how in own:
        said[g, how] = min(own[g, how], body(os.path.join(SOUNDS, f"{g}.finish.{how}.mp3")))
    lines, stings, silent = {}, {}, {}
    entry = lambda cue, ms, url, more="": f'  "{cue}": {{ channel: "effects", frequency: 0, ms: {ms}, url: {json.dumps(url) if url else "null"}{more} }},'
    for g in CATEGORY:
        for how in ("win", "loss"):
            ms = own.get((g, how))
            lines[f"{g}.finish.{how}"] = entry(f"{g}.finish.{how}", ms or 3000, f"/sounds/{g}.finish.{how}.mp3" if ms else None)
    for how in ("win", "loss"):
        stings[how], silent[how] = share(how, said, finish, long)
        for g, (cat, t) in stings[how].items():
            file = f"sting.{cat}.{how}{t}.mp3"
            shutil.copy(os.path.join(REVIEW, "round4" if (how, cat) in ROUND4 else "round3", f"{cat}.finish.{how}.take{t}.mp3"), os.path.join(SOUNDS, file))
            lines[f"{g}.sting.{how}"] = entry(f"{g}.sting.{how}", long[f"{cat}.finish.{how}.take{t}.mp3"], f"/sounds/{file}", f", afterMs: {said.get((g, how), 0)}")
    box = []
    for old in [f for f in os.listdir(SOUNDS) if f.startswith("shared.box.")]:
        os.remove(os.path.join(SOUNDS, old))
    for sound, (name, takes) in BOX.items():
        for t in takes:
            cue = f"shared.box.{name}" + (str(t) if len(takes) > 1 else "")
            shutil.copy(os.path.join(REVIEW, "round2", f"r2.{sound}.take{t}.mp3"), os.path.join(SOUNDS, f"{cue}.mp3"))
            box.append(entry(cue, r2[f"r2.{sound}.take{t}.mp3"], f"/sounds/{cue}.mp3"))

    src = open(MANIFEST).read().split("\n")
    src = [l for l in src if not re.match(r'  "[a-z]+\.sting\.(win|loss)":', l)]
    out, boxed = [], False
    for l in src:
        m = re.match(r'  "([a-z.]+[0-9]?)": \{', l)
        cue = m[1] if m else ""
        if cue.startswith("shared.box."):
            if not boxed:
                out += box
            boxed = True
        elif re.fullmatch(r"[a-z]+\.finish\.(win|loss)", cue) and cue in lines:
            out.append(lines[cue])
            if (s := cue.replace(".finish.", ".sting.")) in lines:
                out.append(lines[s])
        else:
            out.append(l)
    open(MANIFEST, "w").write("\n".join(out))
    document(own, stings, long)
    json.dump({"own": {f"{g}.{h}": ms for (g, h), ms in own.items()}, "stings": stings, "silent": silent, "finish": finish, "said": {f"{g}.{h}": ms for (g, h), ms in said.items()}},
              open(os.path.join(REVIEW, "wired.json"), "w"), indent=1)
    for how in ("win", "loss"):
        print(how, len(stings[how]), "stings;", "no room for one:", silent[how])
        for cat, takes in STINGS[how].items():
            print("  ", cat, {t: [g for g, v in stings[how].items() if v == (cat, t)] for t in sorted(takes)})
    print("own finish sounds:", len(own))


if __name__ == "__main__":
    main(sys.argv[1])
