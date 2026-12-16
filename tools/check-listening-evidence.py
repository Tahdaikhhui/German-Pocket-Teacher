"""Optional listening triage after transcription-queue.py --all-papers.

This checks for the words needed to answer a question. A missing phrase
in an automatic transcript is a reason to listen, never a verdict on a take.
"""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("directory", type=Path)
parser.add_argument("--transcripts", default="transcription-triage.csv")
args = parser.parse_args()
out = args.directory
numbers = "null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn".split()
for tens in "zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig".split():
    numbers += [tens] + [unit + "und" + tens for unit in ["ein"] + numbers[2:10]]


def normalize(value):
    tokens = re.findall("[0-9]+|[a-zäöüß]+", value.lower())
    return " " + " ".join(numbers[int(v)] if v.isdigit() and len(v) <= 2 else v for v in tokens) + " "


def read_csv(name):
    with (out / name).open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


routes = {r["id"]: r for r in json.loads((out / "audio-routes.json").read_text())["rows"] if r["area"] == "mock"}
results = {r["id"]: r for r in read_csv(args.transcripts) if r["activity"] == "mock"}
if set(routes) != set(results):
    raise ValueError("Use --all-papers and a complete set of transcripts from this audio snapshot.")
assets = {r["asset"]: r["sha256"] for r in read_csv("audio-assets.csv")}
verified = set()
rows = []
for level in ("a1", "a2"):
    for n in range(1, 51):
        paper = f"{level}-{n}"
        data = json.loads((root / "data" / "exams" / (paper + ".json")).read_text())
        for i, track in enumerate(data["hoer_tracks"]):
            key = track["f"]
            script = track["s"]
            record, route = results[key], routes[key]
            if script != record["script"] or script != route["text"] or len(route["normal"]) != 1:
                raise ValueError(f"Review changed script or multi-cut track {key}")
            file, start, duration, _ = route["normal"][0]
            path = "assets/study-audio/" + file
            if path not in verified:
                if hashlib.sha256((root / path).read_bytes()).hexdigest() != assets[path]:
                    raise ValueError(f"Changed asset {path}")
                verified.add(path)
            recognized = record["machine_transcript"]
            for j, (question, phrase) in enumerate(zip(track["q"], track["evidence"], strict=True)):
                if not phrase or normalize(phrase) not in normalize(script):
                    raise ValueError(f"Check the source evidence for {key} question {j + 1}")
                rows.append(dict(paper=paper.upper(), id=key, item=f"h-{i}-{j}", question=question[0],
                                 evidence=phrase, recognized_evidence=normalize(phrase) in normalize(recognized),
                                 script=script, machine_transcript=recognized, asset=path,
                                 start_s=start, duration_s=duration, sha256=assets[path], review="pending"))
with (out / "heard-evidence.csv").open("w", encoding="utf-8-sig", newline="") as target:
    writer = csv.DictWriter(target, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(sorted(rows, key=lambda row: row["recognized_evidence"]))
pending = [r for r in rows if not r["recognized_evidence"]]
print(len(rows), "phrases screened", len(pending), "unmatched across",
      len({r["id"] for r in pending}), "tracks. All linguistic decisions remain open.")
