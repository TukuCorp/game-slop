
# python -X utf8 _look/gen.py name:size[:ref] ...   runs banana.py one at a time, skips finished files
import os,subprocess,sys,time
from PIL import Image
B='C:/Users/tukum/.claude/skills/banana/scripts/banana.py'; os.makedirs('_look/art',exist_ok=True); bad=0
for job in sys.argv[1:]:
    p=job.split(':'); n,size=p[0],p[1]; ref=p[2] if len(p)>2 else None; out=f'_look/art/{n}.png'
    if os.path.exists(out): print('SKIP',n,flush=True); continue
    for t in (1,2):
        t0=time.time(); c=[sys.executable,'-X','utf8',B,'image','--prompt',f'@_era/prompts/v2/{n}.txt','--out',out,'--size',size]
        if ref: c+=['--ref']+ref.split(',')
        r=subprocess.run(c,capture_output=True,text=True,encoding='utf-8',errors='replace')
        print(n,'rc',r.returncode,round(time.time()-t0),'s',(r.stdout.strip() or r.stderr.strip())[-400:],flush=True)
        if r.returncode==0 or 'timeout' not in (r.stdout+r.stderr): break
    if r.returncode==2: print('STOPPED',n); sys.exit(2)
    bad+=r.returncode!=0
sys.exit(bool(bad))
