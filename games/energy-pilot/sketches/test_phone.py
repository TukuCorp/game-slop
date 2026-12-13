
# Phone check of the tabbed sketches page: python -X utf8 games/energy-pilot/sketches/test_phone.py
import functools,http.server,os,sys,threading
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); O=os.path.abspath('_look/shots'); os.makedirs(O,exist_ok=True); bad=[]
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=D); H.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_port}/index.html'
def ok(n,c,x=''):
    print('PASS' if c else 'FAIL',n,x)
    if not c: bad.append(n)
BAT="()=>{const s=__SKETCH,t=s.getState?s.getState():s.getStats();return t.batX??t.paddleX}"
with sync_playwright() as p:
    try: b=p.chromium.launch()
    except Exception: b=p.chromium.launch(channel='chrome')
    for name,w,h in [('phone',393,740),('small',360,600),('land',740,360)]:
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2); g=c.new_page(); err=[]
        g.on('pageerror',lambda e:err.append(str(e))); g.on('console',lambda m:err.append(m.text) if m.type=='error' and 'favicon' not in str(m.location) else None)
        g.goto(U)
        cdp=c.new_cdp_session(g)
        for k in ['bat','storm','tear']:
            g.tap('#t-'+k); g.wait_for_timeout(700)
            f=g.frames[-1]; f.wait_for_selector('canvas')
            bx=f.locator('canvas').bounding_box(); ok(f'{name} {k} board fits',bx['x']>=-1 and bx['x']+bx['width']<=w+1 and bx['y']+bx['height']<=h+1,{q:round(v) for q,v in bx.items()})
            x0=f.evaluate(BAT); X=bx['x']+bx['width']*.35; Y=bx['y']+bx['height']*.93
            T=lambda t,x:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':Y}]})
            T('touchStart',X)
            for i in range(1,9): T('touchMove',X+i*bx['width']*.04); g.wait_for_timeout(16)
            g.wait_for_timeout(80); x1=f.evaluate(BAT); T('touchEnd',X)
            ok(f'{name} {k} thumb drag moves bat',x0 is not None and x1-x0>40,(x0,x1))
            g.screenshot(path=f'{O}/{name}-{k}.png')
            if name=='phone':
                f.locator('canvas').screenshot(path=f'{O}/canvas-{k}.png')
        ok(name+' no errors',not err,err); c.close()
    # torn layer must not be stretched when the board is exactly 400x710 at 1x
    g=b.new_page(viewport={'width':400,'height':710}); g.goto(U.replace('index','screen-tear')); g.wait_for_timeout(700)
    lum=g.evaluate("""()=>new Promise(r=>{__SKETCH.triggerTear();setTimeout(()=>{const c=document.querySelector('canvas').getContext('2d');r(Math.max(...[20,40,60,80].flatMap(x=>[380,420,460,500].map(y=>c.getImageData(x,y,1,1).data[0]))))},70)})""")
    ok('tear layer not stretched',lum<60,lum)
    g=b.new_page(viewport={'width':1440,'height':900}); g.goto(U+'#tear'); g.wait_for_timeout(500); ok('hash opens tear',g.frames[-1].url.endswith('screen-tear.html'))
    b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(bool(bad))
