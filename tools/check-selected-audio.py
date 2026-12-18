"""Join the two browser exports to the decoded manifest. Run from the reports directory."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import hashlib
import itertools
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
reports = Path(sys.argv[1])
inventory = defaultdict(list)
hashes = {}
with (reports / "audio-manifest.csv").open(encoding="utf-8-sig", newline="") as f:
    for r in csv.DictReader(f):
        asset = r['asset']
        if asset not in hashes:
            hashes[asset] = hashlib.sha256((root / asset).read_bytes()).hexdigest()
        if hashes[asset] != r['sha256']:
            raise ValueError('Manifest no longer matches ' + asset)
        duration = None if 'native-examples/' in asset else round(float(r['duration_s']), 6)
        inventory[(Path(asset).name, float(r['start_s']), duration, r['language'])].append(r)


def matches(components, text):
    if len(components) == 1:
        return components[0] == text
    a, b = components
    return text in (a+' '+b, a+' „'+b+'“', a+' “'+b+'”', a.removesuffix('.')+', '+b)


def resolve(cues, lang, text):
    if not cues:
        raise ValueError(('missing', lang, text))
    options = []
    for file, start, length, stretch in cues:
        hits = inventory[(Path(file).name, start, None if length is None else round(length,6), lang)]
        if not hits:
            raise ValueError(('not in decoded manifest', text, file, start, length))
        options.append(hits)
    for selection in itertools.product(*options):
        if matches([p['lookup'] for p in selection], text):
            return selection
    raise ValueError(('transcript mismatch', text, [[p['lookup'] for p in group] for group in options]))


def activity(row):
    return float(row['duration_s']) - (int(row['lead_ms']) + int(row['tail_ms']))/1000


used = Counter()
suspicious = {}
counts = Counter()


def check(area, item):
    lang, text = item['lang'], item['text'].strip()
    for speed in ('normal','slow'):
        rows = resolve(item[speed], lang, text)
        counts[area,lang,speed] += 1
        if speed == 'normal':
            normal = rows
        for i, row in enumerate(rows):
            used[row['id']] += 1
            flags = []
            if area != 'exam' and speed == 'normal':
                active = activity(row)
                if active < .28:
                    flags.append('brief activity')
                if active > 0 and len(row['source_text'].split()) >= 4 and len(row['source_text'].split())/active > 4.2:
                    flags.append('high word rate')
            if speed == 'slow' and not item[speed][i][3] and activity(row) <= activity(normal[i]):
                flags.append('slow take no longer than normal')
            if flags:
                suspicious[row['id']] = dict(reason=' | '.join(flags), **row)


cards = json.loads((reports / 'card-audio.json').read_bytes())
for name, deck in cards.items():
    cache = set()
    for key, area, de, en in deck['rows']:
        for lang, ix in [('de',de),('en',en)]:
            prompt = deck['prompts'][ix]
            if prompt['lang'] != lang:
                raise ValueError((key, lang))
            if ix not in cache:
                check(name, prompt)
                cache.add(ix)
    print(name, len(deck['rows']), 'placements,', len(cache), 'distinct prompts at both speeds')
routes = json.loads((reports / 'audio-routes.json').read_bytes())['rows']
for row in routes:
    section = 'exam' if row['area'] in {'mock','advanced','assessment','speaking model'} else 'course'
    check(section, row)
print(len(routes), 'course and exam rows at both speeds')
print(len(used), 'selected source cues verified against', len(hashes), 'file hashes')
print('Distinct prompt checks', dict(counts))
print('Review candidates', Counter(r['reason'] for r in suspicious.values()))
with (reports / 'selected-review.csv').open('w', encoding='utf-8-sig', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=['reason', *r.keys()])
    writer.writeheader()
    writer.writerows(suspicious.values())
