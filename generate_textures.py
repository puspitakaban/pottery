"""Rebuild procedural glaze textures and photo-derived cat silhouettes (Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import random, math
ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'textures'
OUT.mkdir(exist_ok=True)
R = random.Random(216)
W,H = 2048,1024

for key,base,grain,dots in [
    ('purple',(148,103,153),12,36000),
    ('turquoise',(105,164,170),9,16000),
    ('speckle',(188,201,198),10,19000),
    ('brown',(103,68,49),7,13000),
    ('clay',(114,66,44),13,26000),
    ('dark',(44,35,30),9,10000)]:
    noise=Image.effect_noise((W,H),grain).convert('L')
    cloud=Image.new('L',(64,32)); cloud.putdata([R.randrange(70,180) for _ in range(64*32)])
    cloud=cloud.resize((W,H),Image.Resampling.BICUBIC)
    pixels=[]
    for n,c in zip(noise.getdata(),cloud.getdata()):
        d=(n-128)*0.47+(c-128)*0.15
        pixels.append(tuple(max(0,min(255,int(v+d))) for v in base))
    im=Image.new('RGB',(W,H)); im.putdata(pixels); draw=ImageDraw.Draw(im,'RGBA')
    for _ in range(dots):
        x=R.randrange(W); y=R.randrange(H)
        radius=R.choices([0.5,0.8,1.1,1.7,2.4],[25,35,25,12,3])[0]
        if key=='speckle': color=(67,42,28,R.randrange(45,145))
        elif key=='purple': color=(57,28,69,R.randrange(20,90))
        else: color=(43,28,19,R.randrange(12,70))
        draw.ellipse((x-radius,y-radius,x+radius,y+radius*R.uniform(1,2)),fill=color)
    if key in ['purple','turquoise']:
        # Iron breaking at the upper lip, irregular across the circumference.
        for x in range(W):
            depth=int(15+6*math.sin(x*.017)+4*math.sin(x*.079))
            for y in range(depth+20):
                a=max(0,1-y/(depth+20))
                if R.random()<a*.85:
                    draw.point((x,y),fill=(100,53,35,int(180*a)))
    if key=='speckle':
        for x in range(W):
            edge=int(H*.94+4*math.sin(x*.02)+2*math.sin(x*.08))
            draw.line((x,edge,x,H), fill=(46,43,41,255),width=1)
    im.save(OUT/(key+'.jpg'),quality=94)
    bump=Image.effect_noise((1024,512),13).filter(ImageFilter.GaussianBlur(.5))
    bump.save(OUT/(key+'-bump.jpg'),quality=90)

# Extract the actual painted motifs, rather than inventing a different cat design.
# Crop coordinates refer to EXIF-oriented 900px reference previews.
references=ROOT.parent/'image scans'/'3_cup3'
for name,photo,box in [
    ('cat-walk','side5.jpeg',(319,306,539,471)),
    ('cat-prowl','side3.jpeg',(388,236,700,552)),
    ('cat-sit','side4.jpeg',(553,168,757,430)),
    ('cat-sit-reverse','side2.jpeg',(505,280,646,474))]:
    src=ImageOps.exif_transpose(Image.open(references/photo)); src.thumbnail((900,900))
    crop=src.crop(box).convert('RGB'); cw,ch=crop.size
    region=Image.new('L',(cw,ch),255)
    if name=='cat-sit-reverse':
        region=Image.new('L',(cw,ch),0)
        boundary=[(539,288),(548,305),(565,302),(569,292),(574,311),(572,333),(584,345),(596,366),(605,405),(612,422),(626,420),(638,408),(639,426),(626,440),(605,440),(601,453),(581,461),(562,457),(547,463),(522,459),(520,439),(526,418),(523,386),(518,362),(519,341),(530,321),(534,300)]
        ImageDraw.Draw(region).polygon([(x-box[0],y-box[1]) for x,y in boundary],fill=255)
    candidate=set()
    for y in range(ch):
        for x in range(cw):
            r,g,b=crop.getpixel((x,y))
            if max(r,g,b)<119 and max(r,g,b)-min(r,g,b)<40 and region.getpixel((x,y)):
                candidate.add((x,y))
    components=[]
    while candidate:
        seed=candidate.pop(); comp=[seed]; stack=[seed]
        while stack:
            x,y=stack.pop()
            for p in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
                if p in candidate: candidate.remove(p); comp.append(p); stack.append(p)
        components.append(comp)
    mask=Image.new('L',(cw,ch)); m=mask.load()
    for p in max(components,key=len): m[p]=255
    mask=mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    mask=mask.filter(ImageFilter.GaussianBlur(.45))
    rgba=Image.new('RGBA',(cw,ch),(43,43,46,255)); rgba.putalpha(mask)
    rgba.save(OUT/(name+'.png'))
print('Wrote glaze maps, bump maps, and four photo-derived cat masks.')
