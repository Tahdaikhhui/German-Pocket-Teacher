"""Run after audio-routes.cjs. Structural and editorial screening, never certification."""
import collections, csv, gzip, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1])
def data(name):
    f=root/'data'/(name+'.json')
    return json.loads(f.read_bytes() if f.is_file() else gzip.decompress(f.with_suffix('.json.gz').read_bytes()))
def write(name, rows):
    with (out/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
def norm(s):
    return ' '.join(re.findall(r'\w+',s.casefold()))
def contains(text,term):
    return ' '+norm(term)+' ' in ' '+norm(text)+' '
audio=json.loads((out/'audio-routes.json').read_text())['rows']
by={(r['area'],r['id']):r for r in audio}
queue=collections.defaultdict(list)
for r in audio:
    if not r['normal']:queue[r['lang'],r['text']].append(str(r['id']))
if queue:write('unrecorded-examples',[dict(language=l,script=t,ids=' '.join(ids),count=len(ids),review='pending') for (l,t),ids in sorted(queue.items())])
units=[]
for u in data('foundation-v16')['units']+data('lessons.v2')['units']:
    level=u.get('level','Pre-A1')
    first=level=='Pre-A1'
    audio_row=by['foundation' if first else 'lesson',u['id']]
    text=audio_row['text']
    lines=[u['listening']] if first else u['reading']
    assert text==' '.join(x['de'] for x in lines) and all(x['en'] for x in lines)
    assert audio_row['normal'] and audio_row['slow'] and u['writing'] and u['speaking']
    seconds=sum(t[2] for t in audio_row['normal'])
    units.append(dict(level=level,id=u['id'],title=u['title'],goal=u['goal'],
                      words=len(text.split()),indexed_seconds=round(seconds,2),pace='paired' if not audio_row['slow'][0][3] else 'time stretch',
                      questions=len(u['questions']),bilingual_lines=len(lines),vocab=len(u.get('vocabulary',u.get('vocab'))),
                      script=text,focus=u['tip'] if first else u['listening'],
                      form=u['plan']['form'],output=u['speaking'],writing=u['writing'],
                      open_review='Check transfer and listening alignment with learners'))
write('lesson-review',units)
for level in ['Pre-A1','A1','A2','B1','B2']:
    group=[u for u in units if u['level']==level]
    print(level,len(group),'mean words',round(sum(u['words'] for u in group)/len(group),1),'checks',sum(u['questions'] for u in group))
def parts(m):
    r=[(m[k],m[q]) for k,q in [('lt','lq'),('lt2','lq2'),('ln','lnq'),('le','leq')] if q in m]
    for i,(text,qs) in enumerate(r):
        for j,q in enumerate(qs):
            yield f'r-{i}-{j}',text,q,''
    for i,t in enumerate(m['hoer_tracks']):
        assert t['s']==by['mock',t['f']]['text'] and by['mock',t['f']]['normal']
        assert len(t['q'])==len(t['evidence'])
        for j,q in enumerate(t['q']):
            yield f'h-{i}-{j}',t['s'],q,t['evidence'][j]
papers=[data(f'exams/{l}-{n}') for l in ['a1','a2'] for n in range(1,51)]
freq=collections.Counter(norm(q[0]) for m in papers for _,_,q,_ in parts(m))
exact=collections.Counter((norm(q[0]),tuple(sorted(map(norm,q[1]))),norm(q[1][q[2]])) for m in papers for _,_,q,_ in parts(m))
details=[]
audit=[]
for m in papers:
    level,n=m['lvl'],m['n']
    name=f'{level}-{n:02}'
    original=(root/'certification/original'/level)
    supplied=bool(list(original.glob(f'{level}-Mock-{n:02}-*.html')))
    assert supplied==(m.get('origin')!='structured_practice_variant')
    bank=next(row['keys'] for row in data('exam-keys-'+level) if row['n']==n)
    keys={}
    counts=collections.Counter()
    for k,passage,q,clue in parts(m):
        prompt,choices,answer=q[:3]
        assert 0<=answer<len(choices) and prompt and all(choices)
        keys[k]=answer
        chosen=choices[answer]
        if clue:assert contains(passage,clue)
        repeated=exact[norm(prompt),tuple(sorted(map(norm,choices))),norm(chosen)]>1
        direct=contains(passage,chosen)
        potential=len(set(map(norm,choices)))!=len(choices)
        counts['duplicates']+=potential
        counts['repeated']+=repeated
        counts['common']+=freq[norm(prompt)]>=25
        counts['indirect']+=not direct
        counts['listening']+=bool(clue)
        counts['binary']+=len(choices)==2
        details.append(dict(paper=name,item=k,prompt=prompt,practice_key=chosen,choices=' | '.join(choices),
                            evidence=clue,source_text=passage,exact_answer_in_text=direct,
                            repeated_option_set=repeated,same_prompt_count=freq[norm(prompt)],review='pending'))
    assert keys==bank and len(m['sw'])==2 and all(m[k] for k in ['spI','spC','spP','spF','spM'])
    audit.append(dict(paper=name,theme=m['theme'],basis='supplied base' if supplied else 'structured variant',
                      reading=len(keys)-counts['listening'],listening=counts['listening'],stored_keys_agree=True,
                      tracks=len(m['hoer_tracks']),binary_items=counts['binary'],repeated_question_sets=counts['repeated'],
                      high_frequency_prompts=counts['common'],duplicate_options=counts['duplicates'],
                      nonliteral_answers=counts['indirect'],reading_rationales=bool(m.get('readingRationales')),
                      writing_tasks=len(m['sw']),speaking_model=bool(m['spM']),
                      review='Check inferences, distractors and productive rubrics' if supplied else 'High template reuse. Check realism and transfer before treating as independent evidence.'))
write('paper-review',audit)
write('item-review',details)
print('papers',len(audit),'supplied bases',sum(v['basis']=='supplied base' for v in audit),'items',len(details))
for k in ['listening','duplicate_options','high_frequency_prompts','nonliteral_answers','reading_rationales','repeated_question_sets']:
    print(k,sum(x[k] for x in audit))
print('unique unrecorded examples',len(queue))
