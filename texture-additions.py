"""Reproducible procedural glaze approximations from observed photo colors."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import random, math
r=random.Random(54)
out=Path(__file__).resolve().parent/'textures'
W,H=1536,768
for name,base,dots in [('bowl-glaze',(175,175,145),21000),('pumpkin-glaze',(216,208,188),29000),('stem-glaze',(25,24,26),13000),('bowl-clay',(173,150,111),20000)]:
    cloud=Image.new('L',(96,48));cloud.putdata([r.randrange(70,185) for _ in range(96*48)])
    cloud=cloud.resize((W,H),Image.Resampling.BICUBIC)
    im=Image.new('RGB',(W,H));px=im.load();cp=cloud.load()
    for y in range(H):
        v=1-y/(H-1)
        for x in range(W):
            d=(cp[x,y]-128)*.23+r.gauss(0,2)
            color=[c+d for c in base]
            if name=='bowl-glaze':
                edge=max(0,min(1,(v-.89)/.09+.11*math.sin(x*.045)))
                color=[c*(1-edge)+q*edge for c,q in zip(color,(114,69,43))]
            if name=='pumpkin-glaze':
                line=(.5+.5*math.cos(x/W*math.tau*10))**14
                color=[c-line*q for c,q in zip(color,(34,39,40))]
            px[x,y]=tuple(max(0,min(255,int(c))) for c in color)
    d=ImageDraw.Draw(im,'RGBA')
    for _ in range(dots):
        x=r.randrange(W);y=r.randrange(H);radius=r.choices([.5,.8,1.2,1.8],[25,40,25,10])[0]
        color=(55,36,22,r.randrange(50,165)) if name!='stem-glaze' else (157,144,125,r.randrange(20,70))
        d.ellipse((x-radius,y-radius,x+radius,y+radius*r.uniform(.8,2.4)),fill=color)
    im.save(out/(name+'.jpg'),quality=92)
grain=Image.new('L',(768,384));grain.putdata([r.randrange(100,155) for _ in range(768*384)])
grain.filter(ImageFilter.GaussianBlur(.4)).save(out/'ceramic-grain.jpg',quality=88)
print('Created bowl, pumpkin and stem glaze maps.')
speckle=Image.open(out/'speckle.jpg')
speckle.crop((0,0,speckle.width,int(speckle.height*.90))).resize(speckle.size,Image.Resampling.BICUBIC).save(out/'speckle-clean.jpg',quality=94)
(out/'speckle-clean-bump.jpg').write_bytes((out/'speckle-bump.jpg').read_bytes())
