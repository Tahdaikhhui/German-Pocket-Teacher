"""Join the two browser exports to the decoded manifest. Run from the reports directory."""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import csv
import hashlib
import itertools
import json
import re

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('reports', type=Path)
parser.add_argument('--baseline-routes', type=Path, help='Earlier audio-routes.json to compare exam assignments')
args = parser.parse_args()
reports = args.reports
inventory = defaultdict(list)
hashes = {}
with (reports / "audio-manifest.csv").open(encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    columns = reader.fieldnames
    for r in reader:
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
                # Separators, standalone dashes and ellipses are pauses, not spoken words.
                words = re.findall(r"[^\W_]+(?:[’'][^\W_]+)*", row['source_text'])
                if active > 0 and len(words) >= 4 and len(words) / active > 4.2:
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
exam_areas = {'mock', 'advanced', 'assessment', 'speaking model'}
if args.baseline_routes:
    before = json.loads(args.baseline_routes.read_bytes())['rows']
    old = [r for r in before if r['area'] in exam_areas]
    new = [r for r in routes if r['area'] in exam_areas]
    if not old or old != new:
        raise ValueError('Exam scripts or selections changed since the baseline')
    print(len(new), 'exam rows unchanged at both speeds')
for row in routes:
    section = 'exam' if row['area'] in exam_areas else 'course'
    check(section, row)
print(len(routes), 'course and exam rows at both speeds')
print(len(used), 'selected source cues verified against', len(hashes), 'file hashes')
print('Distinct prompt checks', dict(counts))
print('Review candidates', Counter(r['reason'] for r in suspicious.values()))
with (reports / 'selected-review.csv').open('w', encoding='utf-8-sig', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=['reason', *columns])
    writer.writeheader()
    writer.writerows(suspicious.values())
