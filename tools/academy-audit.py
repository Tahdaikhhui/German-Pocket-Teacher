"""Read the shipped bundles. Fail on missing evidence, invalid checks or gaps."""
import gzip
import json
import re
from pathlib import Path
from collections import Counter
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]


def read(name):
    file = root / "data" / (name + ".json")
    if file.is_file():
        return json.loads(file.read_text())
    return json.loads(gzip.decompress(file.with_suffix(".json.gz").read_bytes()))


def unique(items):
    assert all(x["id"] for x in items)
    assert len(items) == len(set(x["id"] for x in items))


def multiple(q):
    options = q["options"]
    assert len(options) == len(set(options)) >= 2, q
    assert 0 <= q["correct"] < len(options), q


def count(items, *fields):
    return len({tuple(str(x[k]).strip().casefold() for k in fields) for x in items})


clips = json.loads((root / "js/academy-clips.js").read_text().split("=",1)[1].strip().rstrip(";"))
modules = read("academy")["modules"]
unique(modules)
units = read("lessons.v2")["units"]
assert [u["id"] for u in units] == [u["id"] for u in read("catalog.v2")["units"]]
all_units = read("foundation-v16")["units"] + units
unique(all_units)
coverage = []
for m in modules:
    level = m["level"]
    prefix = "start" if level == "Pre-A1" else level
    coverage.extend(f"{prefix}-{i:02}" for i in range(m["first"],m["last"]+1))
    assert m["de"] != m["error"] and m["tip"] and m["goal"]
    assert m["de"] in clips["de"] and m["model"] in clips["de"]
    assert m["en"] in clips["en"] and m["prompt"] in clips["en"]
assert coverage == [u["id"] for u in all_units]
assert len([m for m in modules if m["final"]]) == 5
for u in all_units:
    for k in ["writing","speaking","goal","listening","questions"]:
        assert u[k], (u["id"],k)
    for k in ["sound","outcome","evidence","form"]:
        assert u["plan"][k], (u["id"],k)
    for q in u["questions"]:
        multiple(q)
        assert q.get("feedback") or q.get("explanation")
for u in units:
    assert all(u[k] for k in ["example","explanation","reading","mistake","revision","vocabulary"])
    assert (root / "lessons" / u["id"] / "index.html").is_file()
print(len(all_units), "units", len(modules), "modules", sum(len(u["questions"]) for u in all_units), "checks")
print("Level counts", Counter(u.get("level","Pre-A1") for u in all_units))
scenes=read("scenarios")
unique(scenes)
assert all(len(x["rounds"])==2 for x in scenes)
print(len(scenes),"scenarios",sum(len(x["rounds"]) for x in scenes),"rounds")
for skill in ["reading","listening","speaking","writing"]:
    items = read(skill + "-v10")["items"]
    unique(items)
    if skill in ["reading","listening"]:
        for x in items:
            for q in x["questions"]:
                assert q["answer"] in q["options"] and len(q["options"])==len(set(q["options"]))
                assert q["explanation"] and q["evidence"]>=0
                for i in {q["evidence"],q.get("also",q["evidence"])}:
                    line = re.split(r"(?<=[.!?])\s+",x["de"])[i]
                    if skill=="reading":
                        assert line in clips["de"], line
        print(skill, len(items), "texts",count(items,"de"),"distinct",sum(len(x["questions"]) for x in items),"checks")
    else:
        print(skill,len(items),"activities")
lex = read("lexicon.v2")["entries"]
unique(lex)
for x in lex:
    assert x["de"] and x["en"] and x["example"]["de"] and x["example"]["en"], x["id"]
    if x.get("edition")==31:
        for l in ["de","en"]:
            assert x["example"][l] in clips[l]
print("Lexicon",len(lex),count(lex,"de"),"distinct spellings",Counter(x["kind"] for x in lex))
print("New example audio",sum(x.get("edition")==31 for x in lex), "pairs")
ref=read("reference.v2")
grammar=ref["grammar"]
unique(grammar)
for g in grammar:
    assert g["note"] and g["example"] and g["translation"]
    if g.get("practice"):
        multiple(g["practice"])
print(len(grammar),"grammar topics", count(grammar,"example"),"distinct examples",sum(bool(g.get("practice")) for g in grammar),"existing choice checks",len(ref["sentences"]),"reference sentences")
patterns=read("patterns-v10")["items"]
print(len(patterns),"pattern variants",count(patterns,"sourceId"),"source IDs", count(patterns,"de"),"distinct outputs")
gym=sum((read("gym-"+l)["questions"] for l in ["A1","A2","B1","B2"]),[])
usage = read("usage31")
speech = read("speech-map")
print("Additional context cues", {k:len(v) for k,v in usage.items()})
sentences = {x["id"]:x for x in ref["sentences"]}
cards = {x["id"]:x for x in lex}
for x in lex:
    if x.get("edition")==31:
        assert x["related"] and set(x["related"]) <= {v["de"] for v in lex}
for q in gym:
    if q["mode"].startswith("sentence"):
        s = sentences[q["source_id"]]
        assert (s["de"],s["en"],s["level"]) == (q["german"],q["english"],q["level"])
        if q["options"]:
            assert q["options"][q["correct"]] == s["en"]
    if q.get("entryId"):
        assert q["context"] == cards[q["entryId"]]["example"]
        for lang in ["de","en"]:
            text = q["context"][lang]
            assert (text in usage[lang] or text in clips[lang] or text in speech["recordings"][lang]
                    or (lang=="de" and text in speech["core"])), text
    if q["options"]:
        multiple(q)
print(sum(q["mode"].startswith("sentence") for q in gym),"aligned sentence exercises",sum("entryId" in q for q in gym),"context links")
print(len(gym),"gym variants",count(gym,"source_id"),"source IDs",count(gym,"german"),"distinct German strings")
print(len(read("certification-mocks")),"online papers")
print("New audio cue counts", {k:len(v) for k,v in clips.items()})
locs=ElementTree.parse(root/"sitemap.xml").findall(".//{*}loc")
for loc in locs:
    target=root / loc.text.split("/German-Pocket-Teacher/")[1] / "index.html"
    assert ('rel="canonical" href="'+loc.text+'"') in target.read_text()
print(len(locs),"indexed addresses with canonical destinations")

# Integrated C1 lessons and the B1/B2 four-skill workshops have their own
# release bundle. Older course IDs must stay stable for existing progress.
seminars = read("seminars")
expected = [f"C1-{n:02}" for n in range(1, 41)] + [
    f"B{level}-W{n}" for level in (1, 2) for n in range(1, 5)
]
assert list(seminars) == expected
index = (root / "js/seminar-index.js").read_text()
assert re.findall(r'id: "([^"]+)"', index) == expected
assert not set(expected).intersection(u["id"] for u in all_units)
for key, unit in seminars.items():
    assert len(unit["questions"]) == 2 and unit["write"] and unit["speak"] and unit["model"]
    for q in unit["questions"]:
        multiple(q)
        assert q["feedback"] and q["meaning"] and q["text"].count(q["phrase"]) == 1
    assert re.fullmatch(r"seminar-\d\d\.mp3", unit["clip"])
    assert (root / "assets/study-audio" / unit["clip"]).stat().st_size > 30000
    if key.startswith("C1-") and int(key[-2:]) % 5 == 0:
        assert unit["extension"] and len(unit["questions"][1]["text"].split()) >= 100
questions = [q for s in seminars.values() for q in s["questions"]]
assert count(questions, "text") == count(questions, "prompt") == 96
assert count(seminars.values(), "clip") == count(seminars.values(), "model") == 48
print("40 C1 lessons, 8 B1/B2 workshops and 96 evidence checks")
# A task, answer key and rationale for every lesson, with stable progress IDs.
from hashlib import sha256

apply = read("apply")
lessons = {u["id"] for u in all_units} | {key for key in seminars if key.startswith("C1-")}
assert len(lessons) == 159 and lessons == set(apply)
for field in ("line", "cue", "reason"):
    assert count(apply.values(), field) == len(lessons), field
for key, task in apply.items():
    assert task["line"].count("___") == 1 and task["cue"].strip(), key
    assert len(task["reason"].split()) >= 5, key
    answers = task["answers"]
    assert answers and len(set(a.strip().casefold() for a in answers)) == len(answers), key
    assert all(a.strip() == a and 0 < len(a) <= 100 and "_" not in a for a in answers), key
print(len(lessons), "independent exercises with distinct cues and explanations")

orientation = read("orientation")
papers = read("practice-papers")
assert list(orientation) == ["A1", "A2", "B1", "B2", "C1"]
assert set(papers) == {f"{level}-{i}" for level in ["B1", "B2", "C1"] for i in [1, 2]}
scripts, items, samples = {}, [], []
for level, stage in orientation.items():
    assert [q["skill"] for q in stage] == ["Read", "Listen", "Language", "Language"]
    assert set(q["correct"] for q in stage) == {0, 1, 2}
    for q in stage:
        assert q["source"].strip() and q["unit"] in lessons and q["unit"].startswith(level + "-"), q
    assert stage[1]["clip"] == "evaluate-" + level.lower()
    scripts[stage[1]["clip"]] = stage[1]["source"]
    items.extend(stage)
for code, paper in papers.items():
    level = code.split("-")[0]
    assert paper["level"] == level and paper["title"].strip()
    assert paper["clip"] == "evaluate-" + code.lower()
    scripts[paper["clip"]] = paper["listening"]
    minimum, target = {"B1": (90, 60), "B2": (115, 120), "C1": (150, 180)}[level]
    for field in ["reading", "listening"]:
        assert len(paper[field].split()) >= minimum, (code, field)
    qs = paper["questions"]
    assert len(qs) == 8
    for group in [qs[:4], qs[4:]]:
        assert {q["correct"] for q in group} == {0, 1, 2}, code
    items.extend(qs)
    for field in ["writing", "speaking"]:
        section = paper[field]
        samples.append(section)
        rubric = section["rubric"]
        assert len(rubric) == len(set(rubric)) == 3 and all(x.strip() for x in rubric)
        assert section["task"].strip() and len(section["model"].split()) >= 20
    assert .9 * target <= len(paper["writing"]["model"].split()) <= 1.1 * target, code
assert count(samples, "task") == count(samples, "model") == 12
assert len({p[f] for p in papers.values() for f in ("reading", "listening")}) == 12
assert len(items) == count(items, "prompt") == count(items, "why") == 68
for q in items:
    multiple(q)
    assert len(q["options"]) == 3 and all(s.strip() for s in q["options"])
    assert q["prompt"].strip() and len(q["why"].split()) >= 5
manifest = json.loads((root / "tools/evaluation-audio.json").read_text())
assert len(scripts) == 11 and set(scripts) == set(manifest)
for clip, script in scripts.items():
    audio = (root / "assets/study-audio" / (clip + ".mp3")).read_bytes()
    assert len(audio) > 30000
    assert sha256(script.encode()).hexdigest() == manifest[clip]["script"], clip
    assert sha256(audio).hexdigest() == manifest[clip]["file"], clip
print("5 placement rounds, 6 practice papers, 68 rationales, 12 models and 11 paired audio scripts")
