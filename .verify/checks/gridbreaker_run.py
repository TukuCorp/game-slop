"""Natural bot run of Gridbreaker on a phone: the bat follows the lowest ball and cards are taken by tapping them, no other help.
Up to 3 runs to reach a win, as a player would. Fails if pacing, errors, card picks or the ending are wrong."""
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
    except Exception: b=pw.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--mute-audio'])
    def ctx(phone):
        c=b.new_context(viewport={'width':393,'height':852} if phone else {'width':1440,'height':900},device_scale_factor=2 if phone else 1,has_touch=phone,is_mobile=phone)
        p=c.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
        p.goto(URL,timeout=120000); p.wait_for_function("()=>window.__GB_TEST__&&GB._game&&GB._game.scene.isActive('TitleScene')",timeout=240000); p.wait_for_timeout(1500); return p,errs
    # natural bot run, phone, no test calls except reading state/balls and setting bat
    p,e=ctx(True); p.screenshot(path=OUT+'/n-title.png')
    TAP="""()=>{const c=GB._playScene.cardPick,r=document.querySelector('canvas').getBoundingClientRect();if(!c||!GB._playScene.pickReady())return null;
      const s=c.spots[c.stage==='swap'?c.spots.length-1:0];return {x:r.x+s.x/1080*r.width,y:r.y+s.y/1920*r.height,stage:c.stage}}"""
    tries=[]
    for attempt in range(3):
        p.evaluate(G+".startGame()"); t0=time.time(); log=[]; last=None; shots=0; picks=0
        while time.time()-t0<1200:
            s=st(p); k=(s.get('scene'),s.get('era'),s.get('stageBeat'))
            if k!=last:
                log.append((round(time.time()-t0),)+k+(s.get('lives'),s.get('score'),s.get('bestVolley'))); last=k
                p.wait_for_timeout(300); p.screenshot(path=f"{OUT}/n-{shots:02d}-{k[1]}-{k[2]}.png"); shots+=1
            if s.get('scene')!='PlayScene': break
            if s.get('cardPick'):
                t=p.evaluate(TAP)
                if t:
                    if picks<3: p.screenshot(path=f"{OUT}/n-pick-{picks}.png")
                    p.touchscreen.tap(t['x'],t['y']); picks+= t['stage']=='pick'; p.wait_for_timeout(500)
                else: p.wait_for_timeout(80)
                continue
            p.evaluate("""()=>{const g=window.__GB_TEST__;const b=g.getBalls().filter(q=>q.vy>0).sort((a,c)=>c.y-a.y)[0]||g.getBalls()[0]; if(b) g.setBatX(b.x+((Date.now()/300|0)%3-1)*70);}""")
            p.wait_for_timeout(45)
        end=st(p); tries.append((log[-1][0],bool(end.get('win')),picks))
        if end.get('win') or e: break
    res['bot']=log; res['bot_err']=e; res['state_end']=end; res['tries']=tries; p.context.close()
    b.close()
json.dump(res,open(OUT+'/res.json','w'),indent=0,default=str); print(json.dumps(res,default=str))
L=res['bot']; end=L[-1]
assert not res['bot_err'], res['bot_err']
assert end[1]=='EndScene' and res['state_end'].get('win'), tries
assert tries[-1][2]==11, f'{tries[-1][2]} card picks'
assert 420<=end[0]<=1080, f'run length {end[0]}s'
beats=[(a[2],a[3],b[0]-a[0]) for a,b in zip(L,L[1:])]
assert len(beats)==18, beats
low={'wall':12,'challenge':6,'boss':8}
bad=[x for x in beats if x[2]<low[x[1]]]
assert not bad, bad
print(f'OK win in {end[0]}s, 18 beats, 11 cards picked by touch, tries {tries}')
