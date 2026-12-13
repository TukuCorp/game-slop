# Stop 1 review pictures: six eras side by side, and every sprite of each era on its own background.
from PIL import Image
A='_look/art/'; D='docs/pilot/art/'; O='_look/review/'
import os; os.makedirs(O,exist_ok=True)
CLEAN='sun turbine wave atom geo battery pylon fusion'.split(); FOSS='coal oil gas plant train smog slick contract'.split()
TR='bulb valve switch flame coin magnet shatter'.split(); BIT='sun turbine wave atom coal oil gas train'.split(); MIX='geo battery pylon fusion plant smog slick contract'.split()
ORDER=CLEAN+TR+FOSS
ERAS=[('ny','1-newyork'),('niagara','2-niagara'),('denmark','3-denmark'),('europe','4-europe'),('vietnam','5-vietnam'),('asia','6-asia')]
BG={e:(A+e+'-2.png' if e in('ny','europe') else D+e+'.png') for e,_ in ERAS}
def sheets(e):
    if e=='ny': return [(D+'sprites-1bit.png',BIT),(A+'ny-mix.png',MIX),(A+'ny-trouble.png',TR)]
    if e=='denmark': return [(D+'clean.png',CLEAN),(D+'fossil.png',FOSS),(A+'denmark-trouble.png',TR)]
    return [(A+e+'-clean.png',CLEAN),(A+e+'-fossil.png',FOSS),(A+e+'-trouble.png',TR)]
def sprites(e):
    got={}
    for f,names in sheets(e):
        im=Image.open(f).convert('RGBA'); w,h=im.size
        for i,n in enumerate(names):
            c=im.crop((i%4*w//4,i//4*h//2,(i%4+1)*w//4,(i//4+1)*h//2))
            got[n]=c.crop(c.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox())
    return got
if __name__=='__main__':
    row=Image.new('RGB',(6*540+5*12,960),'white')
    for k,(e,n) in enumerate(ERAS):
        bg=Image.open(BG[e]).convert('RGB'); row.paste(bg.resize((540,960)),(k*552,0))
        pg=bg.resize((1080,1920)).crop((0,400,1080,1480)).convert('RGBA'); sp=sprites(e)
        for i,s in enumerate(ORDER):
            c=sp[s].copy(); c.thumbnail((150,150)); pg.alpha_composite(c,(i%6*180+90-c.width//2,i//6*235+125-c.height//2))
            c=sp[s].copy(); c.thumbnail((40,40)); pg.alpha_composite(c,(8+i*46+23-c.width//2,1010-c.height//2))
        pg.convert('RGB').save(O+n+'.png')
    row.save(O+'0-six-eras.png')
    m=Image.new('RGB',(1620,1080))
    for k,(_,n) in enumerate(ERAS): m.paste(Image.open(O+n+'.png').resize((540,540)),(k%3*540,k//3*540))
    m.save('_look/shots/pages.png')
