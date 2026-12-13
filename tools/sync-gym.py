"""Refresh legacy sentence questions and build accurate dictionary links without changing IDs."""
from pathlib import Path
import gzip
import json
import random
import re

root = Path(__file__).resolve().parents[1] / "data"


def read(name):
    return json.loads(gzip.decompress((root / (name+".json.gz")).read_bytes()))


def cue(de):
    hints = [
        ("obwohl", "Obwohl signals a contrast with what you would expect. Say the two parts separately."),
        ("weil", "Weil introduces the reason. Find the finite verb at the end of that clause."),
        ("wenn", "Find the wenn clause. Which event or condition does the other part depend on?"),
        ("dass", "Find the clause introduced by dass. Look for its finite verb near the end."),
        ("aber", "Aber marks a contrast. Retell both parts, keeping the change of direction."),
        ("deshalb", "Deshalb signals a consequence. Which part describes the result?"),
        ("trotzdem", "Trotzdem introduces an unexpected result. Compare the two ideas."),
        ("nicht", "Find nicht. What exactly does it negate? Try saying the positive version."),
        ("keine?|keinen|keinem|keiner", "Find the form of kein. Name the noun it negates and turn the sentence into a positive statement."),
        ("bitte", "Identify what the speaker wants. Say the request aloud with a short pause around bitte."),
        ("gestern", "Gestern anchors the action in the past. Retell it as if it were happening today."),
        ("morgen", "Use the context to distinguish morgen, tomorrow, from the noun Morgen, morning."),
        ("heute", "Heute means today. Replace it with morgen and decide whether the verb also needs to change."),
        ("könnte|könnten|könntest", "Notice the umlaut in the conditional form of können. What would change if you used the present tense?"),
    ]
    for token, tip in hints:
        if re.search(r"\b(?:"+token+r")\b",de,re.I):
            return tip
    if de.endswith("?"):
        return "Find the word that tells you what information is missing. Try answering the question in a full sentence."
    return "Read the German in short groups. Find the main verb and what goes with it. Hide the text and reconstruct the message."


def clean(text):
    return text.casefold().strip(" .!?,")


ref = read("reference.v2")["sentences"]
sources = {s["id"]:s for s in ref}
entries = read("lexicon.v2")["entries"]
words = {clean(x["de"]):x for x in entries}
for level in ("A1","A2","B1","B2"):
    name = "gym-"+level
    bank = read(name)
    refreshed = linked = 0
    for q in bank["questions"]:
        if q["mode"] in ("sentence","sentence-typed"):
            s = sources[q["source_id"]]
            assert s["level"] == level
            refreshed += (q["german"],q["english"]) != (s["de"],s["en"])
            q.update(german=s["de"],english=s["en"],reference_english=s["en"],
                     topic=s["topic"],explanation=cue(s["de"]),
                     editorial_status="source-aligned-independent-review-pending")
            if q["options"]:
                # Scope distractors to this level and similar length. No recycled old translations.
                pool = [x for x in ref if x["level"]==level and clean(x["en"])!=clean(s["en"])]
                random.Random(q["id"]).shuffle(pool)
                pool.sort(key=lambda x:abs(len(x["en"].split())-len(s["en"].split())))
                choices = list(dict.fromkeys(x["en"] for x in pool))[:len(q["options"])-1]
                choices.insert(q["correct"],s["en"])
                assert len(choices) == len(q["options"])
                q["options"] = choices
        else:
            form=q["german"]
            if q["mode"]=="article":
                form=q["options"][q["correct"]]+" "+form
            x=words.get(clean(form))
            if not x:
                continue
            if clean(q["reference_english"] or q["english"]) not in {clean(x["en"]),*[clean(v) for v in re.split(r"[/;]",x["en"])]}:
                continue
            linked+=1
            q["entryId"]=x["id"]
            q["context"]=x["example"]
            if q["mode"] not in ("article","pair"):
                if x.get("plural"):
                    q["explanation"]="Say the noun with its article. Compare the plural form “"+x["plural"]+"”."
                elif x["pos"]=="verb":
                    q["explanation"]="Notice the verb form in the example. Try it with a different subject."
                else:
                    q["explanation"]="Read the example aloud, then use the expression in a different situation."
    print(level,refreshed,"sentence pairs corrected",linked,"vocabulary links")
    (root/(name+".json.gz")).write_bytes(gzip.compress(json.dumps(bank,ensure_ascii=False,separators=(",",":")).encode(),mtime=0))
