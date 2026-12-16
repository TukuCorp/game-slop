import os,sys,threading,functools,http.server
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); O=sys.argv[1]
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=D); H.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_port}/first-game-workflow.html'; bad=[]
OLD=['Control room','Monsoon dam','Storm front','Fission','Superconductor','Arc flash','fal.','papercraft']
def ok(n,c,x=''):
    print('PASS' if c else 'FAIL',n,x); 
    if not c: bad.append(n)
with sync_playwright() as p:
    try: b=p.chromium.launch()
    except Exception: b=p.chromium.launch(channel='chrome')
    for name,vp,touch,scheme in [('phone',(393,852),True,'light'),('small',(360,700),True,'dark'),('pane',(720,900),False,'light'),('desktop',(1440,900),False,'light')]:
        c=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=touch,is_mobile=touch,color_scheme=scheme,permissions=['clipboard-read','clipboard-write'])
        g=c.new_page(); err=[]; g.on('pageerror',lambda e:err.append(str(e))); g.on('console',lambda m:err.append(m.text) if m.type=='error' and 'favicon' not in (m.location or {}).get('url','') else None)
        g.goto(U); g.wait_for_selector('#one')
        go=lambda sel:(g.tap(sel) if touch else g.click(sel))
        P=lambda:g.inner_text('#one')
        tiles=g.locator('.tile').count(); ok(name+' 43 skills',tiles==43,tiles)
        lit=g.locator('.tile.on').count(); ok(name+' count text',g.inner_text('#count').startswith(str(lit)+' of 43'),lit)
        ok(name+' starts on tune',g.locator('#t4').get_attribute('aria-selected')=='true' and g.locator('#t0 small').inner_text()=='live' and g.locator('#t2 small').inner_text()=='live' and g.locator('#t3 small').inner_text()=='live')
        ok(name+' status pills',g.locator('.status .pill').count()==5)
        go('#t0')
        W=lambda:g.locator('[data-g=worlds][aria-pressed=true]').count()
        D=lambda:g.locator('.cap[aria-checked=true]').count()
        ok(name+' defaults',W()==6 and D()==14 and g.locator('.cap').count()==14,(W(),D()))
        ok(name+' fossil wall drawn',g.locator('.wall>div').count()==3 and g.locator('.foes>div').count()==4)
        ok(name+' wall and enemies in prompt',all(x in P() for x in ['merit order','Coal train: Refills a row. Beaten by Nuclear.','Solar (good)','clean share','Near impossible']))
        ok(name+' pictures load',g.evaluate("[...document.images].every(i=>i.complete&&i.naturalWidth>0)"))
        for k in ['ny','asia']: go(f'[data-k={k}]')
        ok(name+' first and last stay',W()==6 and '1. New York, 1882' in P() and '6. Asia, coal belt' in P())
        go('[data-k=vietnam]'); ok(name+' remove level in order',W()==5 and 'Vietnam, 2020' not in P() and g.locator('.rise>div').count()==5)
        for k in ['denmark','niagara','europe']: go(f'[data-k={k}]')
        ok(name+' down to 2 levels',W()==2 and '2. Asia, coal belt' in P(),W())
        go('[data-u=fusion]'); ok(name+' drop out of prompt','- Fusion (' not in P()); go('[data-u=fusion]'); ok(name+' drop back in prompt','Fusion (gamble)' in P())
        go('[data-u=solar]'); ok(name+' solar out of prompt','- Solar (' not in P())
        for k in ['wind','hydro','nuclear','geo','bank','link','brown','curtail','trip','fusion','spike','neg','flip']: go(f'[data-u={k}]')
        ok(name+' min 3 drops',D()==3,D())
        go('[data-k=between]'); ok(name+' shift follows','short transition' in P() and 'tears open mid-rally' not in P()); go('[data-k=mid]')
        for k in ['niagara','denmark','europe','vietnam']: go(f'[data-k={k}]')
        g.fill('#detail','Grid code <b>x</b> & "q"'); ok(name+' detail in prompt','Grid code <b>x</b> & "q"' in P())
        for i in range(6):
            go(f'#t{i}')
            if i==1:
                L=g.locator('.phones a').evaluate_all("a=>a.map(x=>x.href)"); ok(name+' sketch links',[x.split('#')[-1] for x in L]==['bat','storm','tear'] and all('/artifact/' in x for x in L),L)
                ok(name+' sketch pictures',g.evaluate("[...document.querySelectorAll('.phones img')].filter(i=>i.complete&&i.naturalWidth>100).length")==3)
                ok(name+' sketch prompt asks for verdict','my verdict' in P() and 'games/energy-pilot/sketches' in P())
            if i==2: ok(name+' look locks drop shapes','keeps the same shape in all 6 eras' in P())
            if i==2: ok(name+' look uses drafts','docs/pilot/art' in P() and g.locator('.cast img').count()==14 and g.locator('.rows img').count()>=6)
            if i==3: ok(name+' engine is Phaser','Phaser 4.3.0' in P())
            g.screenshot(path=f'{O}/{name}-{i}.png',full_page=False)
            g.locator('#panel').screenshot(path=f'{O}/{name}-panel{i}.png')
            for j in range(g.locator('.check').count()):
                if g.locator(f'[data-c="{i}-{j}"]').get_attribute('aria-checked')!='true': go(f'[data-c="{i}-{j}"]')
            w=g.evaluate('document.documentElement.scrollWidth'); ok(f'{name} step{i} no overflow',w<=vp[0],w)
            small=g.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetHeight&&b.offsetHeight<43.5).map(b=>b.textContent.slice(0,20))"); ok(f'{name} step{i} targets',not small,small)
        ok(name+' line all live',g.locator('#scene .run').count()==11,g.locator('#scene .run').count())
        go('#copyall'); g.wait_for_timeout(150); t=g.evaluate('navigator.clipboard.readText()'); ok(name+' copy full','STEP 6: PUBLISH' in t and not any(x in t for x in OLD) and 'undefined' not in t and '${' not in t)
        g.evaluate('scrollTo(0,0)'); g.screenshot(path=f'{O}/{name}-done.png')
        g.reload(); g.wait_for_selector('#one'); ok(name+' remembered',g.locator('#scene .run').count()==11)
        go('#reset'); go('#reset'); go('#t0'); ok(name+' reset',W()==6 and D()==14)
        ok(name+' no errors',not err,err); c.close()
    b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(bool(bad))
