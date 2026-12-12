"""Export gh-pages to a fresh directory for root hosting, e.g. Cloudflare Pages or Netlify."""
import argparse
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
out = parser.parse_args().output.resolve()
if root in out.parents or out.exists():
    parser.error("Choose a new output directory outside the working tree")
out.mkdir(parents=True)
for file in root.rglob("*"):
    path = file.relative_to(root)
    if path.parts[0] in {".git", "tools", ".github", "node_modules"} or not file.is_file():
        continue
    target = out / path
    target.parent.mkdir(exist_ok=True, parents=True)
    if file.suffix in {".html", ".js", ".css"}:
        target.write_text(file.read_text(encoding="utf-8").replace("/German-Pocket-Teacher/", "/"), encoding="utf-8")
    else:
        shutil.copyfile(file, target)
print(f"Root build ready in {out}")
