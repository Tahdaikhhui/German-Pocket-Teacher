"""Refresh the mock catalogue after editing mock scripts or bundled audio."""
import json
import math
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
index = (root / "js/study-audio-index.js").read_text(encoding="utf-8")
bank = json.loads(index.split("export const clips=", 1)[1].strip().removesuffix(";"))["de"]
neural_index = root / "js/neural-audio-index.js"
neural = json.loads(neural_index.read_text(encoding="utf-8").split("export const neuralClips=",1)[1].strip().removesuffix(";"))["de"] if neural_index.is_file() else {}
supplement = root / 'js/journey-clips.js'
if supplement.is_file():
    bank.update(json.loads(supplement.read_text().split("export const recordings=",1)[1].strip().removesuffix(";"))["de"])
audio = root / "assets/study-audio"

def indexed(script):
    clip = neural.get(script.strip(), {}).get("normal") or bank.get(script.strip())
    if not isinstance(clip, list) or len(clip) != 3:
        return False
    name, offset, length = clip
    return (isinstance(name, str) and re.fullmatch(r"[\w.-]+\.mp3", name)
            and (audio / name).is_file()
            and isinstance(offset, (int, float)) and math.isfinite(offset) and offset >= 0
            and isinstance(length, (int, float)) and math.isfinite(length) and length > 0)

papers = {}
for level in ("a1", "a2"):
    for number in range(1, 51):
        ident = f"{level}-{number}"
        mock = json.loads((root / f"data/exams/{ident}.json").read_text(encoding="utf-8"))
        assert mock["lvl"] == level.upper() and mock["n"] == number
        tracks = mock["hoer_tracks"]
        papers[ident] = {"indexed": sum(bool(indexed(t["s"])) for t in tracks), "total": len(tracks)}
dest = root / "data/mock-audio-coverage.json"
dest.write_text(json.dumps({"papers": papers}, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"{sum(0 < r['indexed'] == r['total'] for r in papers.values())} of {len(papers)} mocks fully indexed; the browser still checks actual decoding.")
