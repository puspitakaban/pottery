from PIL import Image,ImageOps,ImageFilter,ImageDraw
from pathlib import Path
import math,random
root=Path(__file__).resolve().parent
out=root/'textures';out.mkdir(exist_ok=True)
refs=root.parent/'image scans'/'1_cup1'
def ref(name):
 im=ImageOps.exif_transpose(Image.open(refs/(name+'.jpeg')));im.thumbnail((1100,1100));return im
def tile(patch,size):
 # Mirrored tiles avoid discontinuous edges while retaining the photographed glaze.
 w,h=patch.size
 unit=Image.new('RGB',(w*2,h*2));unit.paste(patch,(0,0));unit.paste(ImageOps.mirror(patch),(w,0));unit.paste(ImageOps.flip(unit.crop((0,0,w*2,h))),(0,h))
 result=Image.new('RGB',size)
 for y in range(0,size[1],h*2):
  for x in range(0,size[0],w*2):result.paste(unit,(x,y))
 return result
W,H=2048,1024
side=ref('side2'); patch=side.crop((640,400,820,660))
def surface_detail(patch,base):
 gray=patch.convert('L');smooth=gray.filter(ImageFilter.GaussianBlur(16));clean=Image.new('RGB',patch.size)
 values=[]
 for v,bg in zip(gray.getdata(),smooth.getdata()):
  detail=max(-23,min(12,v-bg))
  values.append(tuple(max(0,min(255,c+detail)) for c in base))
 clean.putdata(values);return clean
patch=surface_detail(patch,(153,113,163))
# Fine vertical crystalline texture from a part without specular highlights.
body=tile(patch,(W,H));inside=body.copy();dark=tile(surface_detail(ref('side2').crop((335,420,420,520)),(46,39,32)),(W,H))
rand=random.Random(91)
for image,is_outer in [(body,True),(inside,False)]:
 pix=image.load()
 for x in range(W):
  seam=min(x,W-1-x)/W*2*math.pi
  for y in range(H):
   r,g,b=pix[x,y]
   # Brown-breaking edge and soft plum transition immediately below it.
   depth=22+3*math.sin(x*.027)+2*math.sin(x*.073)
   if y<depth+36:
    a=max(0,min(1,(depth+36-y)/36))
    if y<depth: target=(113,62,60)
    else: target=(102,49,99)
    grain=rand.randrange(-14,15)
    r,g,b=[int(c*(1-a)+(t+grain)*a) for c,t in zip((r,g,b),target)]
   if is_outer:
    # Glazed dark attachment stripe is on the wall, not a second overlaid mesh.
    boundary=.19+.008*math.sin(y*.055)+.004*math.sin(y*.14)
    alpha=max(0,min(1,(boundary-seam)/.012))
    if alpha:
     dr,dg,db=dark.getpixel((x,y));r,g,b=[int(c*(1-alpha)+d*alpha) for c,d in zip((r,g,b),(dr,dg,db))]
   pix[x,y]=(max(0,min(255,r)),max(0,min(255,g)),max(0,min(255,b)))
body.save(out/'purple-refined.jpg',quality=95)
inside.save(out/'purple-interior.jpg',quality=95)
tile(patch,(1024,1024)).save(out/'purple-floor.jpg',quality=95)
dark.save(out/'dark-refined.jpg',quality=95)
base=ref('bottom').crop((302,82,918,697)).resize((1024,1024),Image.Resampling.LANCZOS)
base.save(out/'cup1-base.jpg',quality=95)
# Low amplitude relief derived from the real mottling, not coarse random bumps.
bump=tile(patch,(W,H)).convert('L').filter(ImageFilter.GaussianBlur(.5))
bump.save(out/'glaze-bump.jpg',quality=94)
print('Prepared cup 1 photo-derived surface maps.')
