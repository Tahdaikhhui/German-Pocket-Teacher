"""Export gh-pages to a fresh directory for root hosting, e.g. Cloudflare Pages or Netlify."""
import argparse
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--origin", help="Root HTTPS origin for canonical links and the sitemap")
args = parser.parse_args()
out = args.output.resolve()
canonical = "https://tahdaikhhui.github.io/German-Pocket-Teacher/"
if args.origin:
    import re
    if not re.fullmatch(r"https://[a-zA-Z0-9.-]+/?", args.origin):
        parser.error("Supply an HTTPS hostname only")
    canonical = args.origin.rstrip("/") + "/"
if root in out.parents or out.exists():
    parser.error("Choose a new output directory outside the working tree")
out.mkdir(parents=True)
for file in root.rglob("*"):
    path = file.relative_to(root)
    if path.parts[0] in {".git", "tools", ".github", "node_modules"} or not file.is_file():
        continue
    target = out / path
    target.parent.mkdir(exist_ok=True, parents=True)
    if file.name in {"robots.txt","sitemap.xml"} or file.suffix in {".html", ".js", ".css"}:
        target.write_text(file.read_text(encoding="utf-8").replace("https://tahdaikhhui.github.io/German-Pocket-Teacher/","__CANONICAL_ROOT__").replace("/German-Pocket-Teacher/", "/").replace("__CANONICAL_ROOT__",canonical), encoding="utf-8")
    else:
        shutil.copyfile(file, target)
print(f"Root build ready in {out}")
