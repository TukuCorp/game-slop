"""Natural bot run of Gridbreaker: the bat follows the lowest ball, no other help. Fails if pacing, errors or the ending are wrong."""
import sys, time, json, os, functools, threading, http.server
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=os.path.join(ROOT,'games','energy-pilot')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
G="window.__GB_TEST__"
def st(p): return p.evaluate(G+".getState()")
res={}
with sync_playwright() as pw:
    try: b=pw.chromium.launch(args=['--use-angle=d3d11','--enable-gpu','--autoplay-policy=no-user-gesture-required'])
    except Exception: b=pw.chromium.launch(channel='chrome')
    def ctx(phone):
        c=b.new_context(viewport={'width':393,'height':852} if phone else {'width':1440,'height':900},device_scale_factor=2 if phone else 1,has_touch=phone,is_mobile=phone)
        p=c.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
        p.goto(URL); p.wait_for_function('()=>!!window.__GB_TEST__'); p.wait_for_timeout(1500); return p,errs
    # natural bot run, phone, no test calls except reading state/balls and setting bat
    p,e=ctx(True); p.screenshot(path=OUT+'/n-title.png')
    p.evaluate(G+".startGame()"); t0=time.time(); log=[]; last=None; shots=0; lives=[]
    while time.time()-t0<600:
        p.evaluate("""()=>{const g=window.__GB_TEST__;const b=g.getBalls().filter(q=>q.vy>0).sort((a,c)=>c.y-a.y)[0]||g.getBalls()[0]; if(b) g.setBatX(b.x+((Date.now()/300|0)%3-1)*70);}""")
        s=st(p); k=(s.get('scene'),s.get('era'),s.get('stageBeat'))
        if k!=last:
            log.append((round(time.time()-t0),)+k+(s.get('lives'),s.get('score'),s.get('bestCombo'))); last=k
            p.wait_for_timeout(900); p.screenshot(path=f"{OUT}/n-{shots:02d}-{k[1]}-{k[2]}.png"); shots+=1
        if s.get('scene')!='PlayScene': break
        p.wait_for_timeout(45)
    res['bot']=log; res['bot_err']=e; res['state_end']=st(p); p.context.close()
    b.close()
json.dump(res,open(OUT+'/res.json','w'),indent=0,default=str); print(json.dumps(res,default=str))
L=res['bot']; end=L[-1]
assert not res['bot_err'], res['bot_err']
assert end[1]=='EndScene' and res['state_end'].get('win'), end
assert 300<=end[0]<=540, f'run length {end[0]}s'
beats=[(a[2],a[3],b[0]-a[0]) for a,b in zip(L,L[1:])]
assert len(beats)==18, beats
low={'wall':18,'challenge':6,'boss':22}
bad=[x for x in beats if x[2]<low[x[1]]]
assert not bad, bad
print(f'OK win in {end[0]}s, 18 beats, shortest boss {min(x[2] for x in beats if x[1]=="boss")}s')
