# Regression: at exactly 400x710 the torn layer was stretched, so its white bricks covered the board.
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); g=b.new_page(viewport={'width':400,'height':710})
    g.goto((Path(__file__).parent/'screen-tear.html').resolve().as_uri()); g.wait_for_timeout(700)
    lum=g.evaluate("""()=>new Promise(r=>{__SKETCH.triggerTear();setTimeout(()=>{const c=document.querySelector('canvas').getContext('2d');r(Math.max(...[20,40,60,80].flatMap(x=>[380,420,460,500].map(y=>c.getImageData(x,y,1,1).data[0]))))},70)})""")
    b.close()
assert lum<60, f'tear layer stretched: brightness {lum}'
print('PASS tear layer not stretched', lum)
