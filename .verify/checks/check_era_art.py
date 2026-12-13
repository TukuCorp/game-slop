# Every era has its sheets as 1600x900 RGBA with clear corners, plus 8 mock-ups at the right size.
from PIL import Image
A='docs/pilot/art/'
want=[f'{e}-{s}' for e in('niagara','europe','vietnam','asia') for s in('clean','trouble','fossil')]+['denmark-trouble','ny-trouble','ny-mix']
for n in want:
    i=Image.open(A+f'eras/{n}.png'); assert i.size==(1600,900) and i.mode=='RGBA',(n,i.size,i.mode)
    assert i.getpixel((2,2))[3]<5,(n,'corner not clear'); open(A+f'eras/{n}.txt').close()
for n in('eras/ny','eras/europe','mockups/1-newyork','mockups/2-niagara','mockups/3-denmark','mockups/4-europe','mockups/5-vietnam','mockups/6-asia','mockups/7-tear'):
    assert Image.open(A+n+'.png').size==(1080,1920),n
print('sheets',len(want),'ok')
