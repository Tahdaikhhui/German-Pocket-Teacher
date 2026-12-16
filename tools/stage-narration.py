"""Stage licensed, reviewed pairs outside the published tree. No model or network access.
Usage: python tools/stage-narration.py requests.json empty-output-directory
Requires ffmpeg, NumPy, soundfile. See AUDIO-CONTINUITY.md for the input format.
"""
from pathlib import Path
import hashlib,json,subprocess,sys,tempfile,os
import numpy as np
import soundfile as sf

def require(condition,message):
    if not condition: raise ValueError(message)

def digest(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def inspect(path,source):
    info=sf.info(path)
    require(info.channels==1 and info.samplerate>=24000,'Use mono audio at 24 kHz or above')
    if source:require(info.format=='WAV' and info.subtype.startswith('PCM_'),'Use a PCM WAV master')
    require(0.18<=info.duration<=180, 'Check duration')
    x,hz=sf.read(path,dtype='float32')
    require(np.isfinite(x).all() and np.max(np.abs(x))<(.96 if source else .995),'Check peak/headroom')
    hop=round(.02*hz)
    p=np.add.reduceat(x*x,np.arange(0,len(x),hop))/hop
    active=np.flatnonzero(p>1e-5)
    require(len(active)>=5 and active[0]<=15 and len(p)-1-active[-1]<=21,'Silent or excessive edge silence')
    require(np.diff(active).max()<=60,'Review long pause')
    db=float(10*np.log10(p[active].mean()))
    require(-26<=db<=-14,'Check speech level')
    return dict(duration=round(info.duration,6),active_dbfs=round(db,2),peak=round(float(np.max(np.abs(x))),5),sha256=digest(path))

def stage(request,output):
    require(not output.exists() and Path(__file__).resolve().parents[1] not in output.resolve().parents,'Choose a new, non-site destination')
    specs=json.loads(request.read_text(encoding='utf8'))
    require(type(specs)==list and specs,'Expected a list of approved pairs')
    result=[]
    seen=set()
    with tempfile.TemporaryDirectory(dir=output.parent) as td:
        tmp=Path(td)
        for s in specs:
            for k in ['lookup','language','source_text','voice','provenance','license','reviewer','review_date','normal','slow']:
                require(isinstance(s.get(k),str) and s[k].strip(),f'Missing {k}')
            require(s['language'] in ['de','en'] and s['narration']=='female','Verify language and narration')
            require(s.get('rights_verified') is True and s.get('linguistic_review')=='approved','Document rights and language review first')
            key=(s['language'],s['lookup'])
            require(key not in seen,'Duplicate text key')
            seen.add(key)
            require(s['source_text']==s['lookup'].removeprefix('@letter/').split('\n',1)[-1] or s['lookup'].startswith('@letter/'),'Script differs from runtime lookup')
            meta={k:s[k] for k in ['lookup','language','source_text','voice','provenance','license','reviewer','review_date','narration','linguistic_review']}
            for pace in ['normal','slow']:
                file=(request.parent/s[pace]).resolve()
                m=inspect(file,True)
                require(m['sha256']==s[pace+'_sha256'],'Reviewed master has changed')
                target=tmp/(pace+'.mp3')
                subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(file),'-map_metadata','-1','-c:a','libmp3lame','-b:a','128k',str(target)],check=True)
                v=inspect(target,False)
                require(abs(v['duration']-m['duration'])<=0.08,'Encoder length changed')
                name='reviewed-'+s['language']+'-'+v['sha256'][:20]+'-'+pace+'.mp3'
                target.rename(tmp/name)
                meta[pace]={**v,'master_sha256':m['sha256'],'file':name}
            require(1.06<=meta['slow']['duration']/meta['normal']['duration']<=1.65,'Check the slow take')
            require(abs(meta['slow']['active_dbfs']-meta['normal']['active_dbfs'])<3,'Match playback levels')
            meta['release']='pending in-player comparison'
            result.append(meta)
        (tmp/'takes.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
        os.rename(tmp,output)
if __name__=='__main__':stage(Path(sys.argv[1]),Path(sys.argv[2]))
