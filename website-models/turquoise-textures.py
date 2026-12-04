"""Keep the turquoise glaze consistent while mapping iron breaks to real edges."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import math,random
root=Path(__file__).resolve().parent/'textures'
source=Image.open(root/'turquoise.jpg').convert('RGB')
base=source.crop((0,int(source.height*.13),source.width,int(source.height*.86))).resize((1536,768),Image.Resampling.BICUBIC)
r=random.Random(27)
for name,centers,width in [('turquoise-handle',[0,.5,1],40),('turquoise-rim',[.18,.82],64)]:
    im=base.copy();d=ImageDraw.Draw(im,'RGBA');w,h=im.size
    for x in range(w):
        wave=2.5*math.sin(x*.026)+1.5*math.sin(x*.077)
        for center in centers:
            for offset in range(-width,width+1):
                y=round(center*(h-1)+offset+wave)
                if 0<=y<h:
                    a=max(0,1-abs(offset)/width)**.7
                    if r.random()<.85:d.point((x,y),fill=(102+r.randrange(18),56+r.randrange(17),31+r.randrange(16),int(220*a)))
    im.save(root/(name+'.jpg'),quality=94)
    (root/(name+'-bump.jpg')).write_bytes((root/'turquoise-bump.jpg').read_bytes())
print('Created edge-mapped turquoise handle and rim textures.')
