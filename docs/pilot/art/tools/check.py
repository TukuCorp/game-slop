# Contact view: each sheet on loud magenta, plus every cell at 40 px on a dark and a light strip.
import sys
from PIL import Image
for n in sys.argv[1:]:
    im=Image.open(f'_look/art/{n}.png'); print(n, im.size, im.mode, 'corner alpha', im.convert('RGBA').getpixel((2,2))[3])
    im=im.convert('RGBA'); w,h=im.size
    out=Image.new('RGBA',(800,h*800//w+100),(255,0,255,255))
    s=im.resize((800,h*800//w)); out.alpha_composite(s)
    y=s.height
    for k,bg in enumerate([(16,18,28,255),(120,170,215,255)]):
        out.paste(bg,(0,y+50*k,800,y+50*k+50))
        for i in range(8):
            c=im.crop((i%4*w//4,i//4*h//2,(i%4+1)*w//4,(i//4+1)*h//2)); b=c.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox()
            if not b: continue
            c=c.crop(b); c.thumbnail((40,40)); out.alpha_composite(c,(30+i*95,y+50*k+5))
    out.convert('RGB').save(f'_look/shots/chk-{n}.png')
