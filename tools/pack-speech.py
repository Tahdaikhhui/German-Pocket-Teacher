"""Bundle existing cue maps without changing the recording keys or offsets."""
import gzip
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def table(name):
    text = (root / "js" / name).read_text(encoding="utf8")
    return json.loads(text[text.index("{"):text.rindex("}") + 1])


tables = {
    "recordings": table("journey-clips.js"),
    "core": table("sound-core.js"),
}
raw = json.dumps(tables, ensure_ascii=False, separators=(",", ":")).encode()
(root / "data/speech-map.json.gz").write_bytes(gzip.compress(raw, mtime=0))

