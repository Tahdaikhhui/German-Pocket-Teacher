#!/usr/bin/env python3
"""Prepare the full V20.9 static archive for repository-based GitHub Pages.
Run in the cloned repo: python prepare_pages.py --source /path/to/archives
No network, external packages, or credentials required.
"""
import argparse, pathlib, zipfile, re, json, shutil, hashlib
P=pathlib.Path
PREFIX='/German-Pocket-Teacher/'

def main():
 p=argparse.ArgumentParser();p.add_argument('--source',required=True,type=P);p.add_argument('--output',type=P,default=P('docs'));a=p.parse_args()
 src=a.source; out=a.output
 if out.exists(): raise SystemExit(f'Refusing to overwrite {out}; choose a new empty output path.')
 if src.is_file(): zips=[src]
 else: zips=sorted(src.glob('GPT-V20.9-Part-*.zip'))
 if len(zips) not in (1,8): raise SystemExit('Supply the full ZIP or all eight split archives.')
 names=set(); total=0; largest=0
 for archive in zips:
  with zipfile.ZipFile(archive) as z:
   for info in z.infolist():
    if info.is_dir():continue
    rel=P(info.filename)
    if rel.is_absolute() or '..' in rel.parts or '\\' in info.filename or info.filename in names:raise SystemExit('Unexpected or duplicate path: '+info.filename)
    names.add(info.filename);total+=info.file_size;largest=max(largest,info.file_size)
 if len(names)!=955 or 'index.html' not in names or sum(n.endswith('.mp3') for n in names)!=416:raise SystemExit('Expected original 955-file complete edition (416 MP3s).')
 if largest>=100*1024*1024:raise SystemExit('Individual file exceeds GitHub file limit.')
 out.mkdir(parents=True)
 for archive in zips:
  with zipfile.ZipFile(archive) as z:z.extractall(out)
 # Prefix quoted internal absolute paths only. Preserve external URLs and IPA strings.
 roots=sorted((x.name for x in out.iterdir()),key=len,reverse=True)
 regex=re.compile(r'''(?<=["'`(])/(?!/)(?=(?:'''+ '|'.join(map(re.escape,roots))+r''')(?=[/"'`?\s)#]))''')
 changed=[]
 for f in out.rglob('*'):
  if f.suffix not in ('.html','.js','.css','.json'):continue
  text=f.read_text(encoding='utf-8');new=regex.sub(PREFIX,text)
  if f.suffix in ('.html','.js'):
   new=re.sub(r'''((?:href|src|action)=["'])/(["'])''',lambda m:m[1]+PREFIX+m[2],new)
  if f.suffix=='.js':
   # Known computed routes, slash shortcut and URL pathname parsing require different handling.
   new=new.replace('href="/\'+','href="'+PREFIX+"'+")
   new=new.replace("url:'/'+x.href.replace(/^\\//,''),", "url:x.href.startsWith('"+PREFIX+"')?x.href:'"+PREFIX+"'+x.href.replace(/^\\//,''),")
   new=new.replace("(page)=>'/'+page", "(page)=>'"+PREFIX+"'+page")
   new=new.replace("weak?'/'+weak", "weak?'"+PREFIX+"'+weak")
   new=new.replace("daily:'/',", "daily:'"+PREFIX+"',")
   new=new.replace("'server.','/','Study desk'", "'server.','"+PREFIX+"','Study desk'")
   new=new.replace("web server.','/','Study desk'", "web server.','"+PREFIX+"','Study desk'")
   new=new.replace("'Study dashboard','/',", "'Study dashboard','"+PREFIX+"',")
   if f.relative_to(out).as_posix()=='js/core.js':
    new=new.replace('location.pathname.replace(',f"location.pathname.replace(/^\\/German-Pocket-Teacher(?=\\/|$)/,'').replace(",1)
   if f.relative_to(out).as_posix()=='js/premium-ui-v16.js':
    new=new.replace(r'/^\/assets\/human-voice\/',r'/^\/German-Pocket-Teacher\/assets\/human-voice\/')
  if new!=text:f.write_text(new,encoding='utf-8');changed.append(f.relative_to(out).as_posix())
 (out/'.nojekyll').write_text('')
 # Netlify headers are not honored by Pages; keep original metadata and note this in deployment guide.
 print(json.dumps({'source_files':len(names),'audio_files':416,'source_bytes':total,'modified_text_files':len(changed),'output_files':sum(x.is_file() for x in out.rglob('*')),'base_path':PREFIX},indent=2))

if __name__=='__main__':main()
