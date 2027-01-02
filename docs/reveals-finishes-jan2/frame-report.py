"""Report every observed interval. Keep each order, even when the results disagree."""
import csv
import json
import statistics as st
import sys
from pathlib import Path


def gaps(record, window):
    for t, ms, phase, age, length in record["gaps"]:
        if window == "live" and phase == "live" and 900 < t - record["started"] < 5100:
            yield t - record["started"], ms
        if window == "finish" and phase == "finish" and 0 <= age <= length:
            yield age, ms
        if window == "reveal" and 0 <= t - record["clickAt"] < 8000:
            yield t - record["clickAt"], ms


def stats(values):
    if not values:
        return "missing"
    p95 = sorted(values)[int(0.95 * len(values))]
    return " / ".join(f"{v:.1f}" for v in [st.mean(values), st.median(values), p95])


def report(folder, out):
    issues = []
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["game", "window", "build", "pass", "elapsed_ms", "gap_ms"])
    print("| Game | Window | Before | After | Mean change | Frames before / after |")
    print("| --- | --- | --- | --- | --- | --- |")
    for game in sorted({path.stem[3:] for path in folder.glob("??-*.json")}):
        arms = {
            name: {path.stem[1]: json.loads(path.read_text())
                   for path in sorted(folder.glob(f"{letter}?-{game}.json"))}
            for name, letter in [("before", "b"), ("after", "a")]
        }
        if arms["before"].keys() != arms["after"].keys():
            issues.append(f"{game} missing run")
        for number in arms["before"].keys() & arms["after"].keys():
            a, b = [arm[number] for arm in arms.values()]
            if a.get("moment") != b.get("moment") or a.get("gradeScore") != b.get("gradeScore"):
                issues.append(f"{game} pass {number} has a different outcome, duration or grade")
        for window in ["live", "finish", "reveal"]:
            pair = []
            for build, arm in arms.items():
                values = []
                for number, record in arm.items():
                    series = list(gaps(record, window))
                    if not series:
                        issues.append(f"{game} {build} {number} missing {window}")
                    for t, ms in series:
                        values.append(ms)
                        writer.writerow([game, window, build, number, round(t, 2), round(ms, 2)])
                pair.append(values)
            before, after = pair
            change = "missing"
            if before and after:
                delta = st.mean(after) - st.mean(before)
                change = f"{delta:+.2f}"
                if window != "live" and delta > 0:
                    issues.append(f"{game} {window} slower by {change} ms")
            print(f"| {game} | {window} | {stats(before)} | {stats(after)} | {change} | {len(before)} / {len(after)} |")
    if issues:
        print("\n### Open measurements\n")
        for issue in issues:
            print(f"- {issue}")


if __name__ == "__main__":
    with Path(sys.argv[2]).open("w") as output:
        report(Path(sys.argv[1]), output)
