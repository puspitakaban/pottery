"""Bake supplied cup4 photographs into UV maps (Pillow only).

The photos have no calibrated camera poses: exterior view order is approximate.
Manual control points are in a 1400x1050 EXIF-oriented reference frame.
Glare is retouched with neighboring pixels from the same source photograph;
no procedural glaze, generated pixels, or other object's photos are used.
"""
from pathlib import Path
from math import sin, cos, pi, atan2
from PIL import Image, ImageOps, ImageDraw, ImageFilter, ImageMath

ROOT=Path(__file__).resolve().parent
SOURCE=ROOT/'image scans'/'4_cup4'
if not SOURCE.exists(): SOURCE=ROOT.parent/'image scans'/'4_cup4'
OUT=ROOT/'textures'
SIZE=(3072,1024)

def photo(view):
    im=ImageOps.exif_transpose(Image.open(SOURCE/f'cup4_{view}.jpeg')).convert('RGB')
    return im.resize((2800,2100),Image.Resampling.LANCZOS)

def retouch(im, patches):
    # Feathered cloning removes flash blobs; retain fine photographic detail.
    for box, shift in patches:
        mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
        d.rectangle(tuple(int(v*2) for v in box),fill=255)
        mask=mask.filter(ImageFilter.GaussianBlur(24))
        donor=im.transform(im.size,Image.Transform.AFFINE,(1,0,shift*2,0,1,0),Image.Resampling.BICUBIC)
        im=Image.composite(donor,im,mask)
    return im

def soften_lighting(im):
    # Partial low-frequency exposure correction; never invent surface detail.
    l=im.convert('L').filter(ImageFilter.GaussianBlur(85)).convert('F')
    factor=ImageMath.lambda_eval(lambda a:(90/(a['l']+1))**.40, l=l)
    bands=[ImageMath.lambda_eval(lambda a:a['b']*a['f'],b=b.convert('F'),f=factor).convert('L') for b in im.split()]
    return Image.merge('RGB',bands)

def remap(im,size,point,nx=128,ny=48):
    w,h=size;mesh=[]
    for j in range(ny):
        for i in range(nx):
            x0=round(i*w/nx);x1=round((i+1)*w/nx);y0=round(j*h/ny);y1=round((j+1)*h/ny)
            quad=[]
            for x,y in [(x0,y0),(x0,y1),(x1,y1),(x1,y0)]:
                sx,sy=point(x/w,y/h);quad.extend((sx*2,sy*2))
            mesh.append(((x0,y0,x1,y1),tuple(quad)))
    return im.transform(size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)

views=[
    ('side2',(731,710,245,231,365,820),[((651,320,734,530),110),((851,380,890,563),-70)]),
    ('side3',(755,765,309,258,396,903),[((800,594,863,650),-70),((592,552,718,783),120),((593,365,688,426),110),((945,368,1005,805),-80)]),
    ('side4',(730,735,302,265,325,870),[((599,451,694,690),120),((595,286,692,374),120),((878,316,941,667),-100)])
]
images=[];weights=[]
for index,(name,control,patches) in enumerate(views):
    im=soften_lighting(retouch(photo(name),patches))
    ct,cb,rt,rb,yt,yb=control
    def delta(u):return atan2(sin(2*pi*(u-index/3)),cos(2*pi*(u-index/3)))
    def sample(u,v):
        a=delta(u);t=v
        c=ct*(1-t)+cb*t;r=rt*(1-t)+rb*t
        return c+r*sin(a),(yt-20*sin(a)**2)*(1-t)+(yb-20*sin(a)**2)*t
    images.append(remap(im,SIZE,sample))
    row=Image.new('F',(SIZE[0],1));row.putdata([max(0,cos(delta(x/SIZE[0])))**4+.000001 for x in range(SIZE[0])])
    weights.append(row.resize(SIZE))
# Weighted overlaps plus repeat-safe periodic seam; all RGB comes from photos.
result=[]
for channel in range(3):
    bands=[im.getchannel(channel).convert('F') for im in images]
    result.append(ImageMath.lambda_eval(lambda a:(a['x']*a['a']+a['y']*a['b']+a['z']*a['c'])/(a['a']+a['b']+a['c']),x=bands[0],y=bands[1],z=bands[2],a=weights[0],b=weights[1],c=weights[2]).convert('L'))
outer=Image.merge('RGB',result)
outer.save(OUT/'cup4-photo-outer.jpg',quality=94,subsampling=0)
# A dedicated narrow strip follows the rounded lip's cross section.
outer.crop((0,8,SIZE[0],42)).resize((3072,96),Image.Resampling.LANCZOS).save(OUT/'cup4-photo-rim.jpg',quality=94,subsampling=0)

im=retouch(photo('top'),[((901,453,943,590),-70),((816,500,855,618),-65)])
# Match wall UV v=0 at floor, v=1 at rim. Bottom and rim ellipses
# come from the actual top photograph; retain the photographed inner glaze.
def interior(u,v):
    a=2*pi*u;t=1-v
    cx=722*(1-t)+746*t;cy=607*(1-t)+575*t
    rx=143*(1-t)+225*t;ry=140*(1-t)+209*t
    return cx+rx*cos(a),cy-ry*sin(a)
remap(im,(2048,768),interior).save(OUT/'cup4-photo-inner.jpg',quality=94,subsampling=0)
# Planar floor/base UVs. Coordinates outside their disks are never displayed.
remap(im,(1024,1024),lambda u,v:(722+(u-.5)*274,607+(v-.5)*270),64,64).save(OUT/'cup4-photo-floor.jpg',quality=94,subsampling=0)
base=photo('bottom')
remap(base,(1536,1536),lambda u,v:(685+(u-.5)*582,525+(v-.5)*593),64,64).save(OUT/'cup4-photo-base.jpg',quality=94,subsampling=0)
print('Baked cup4 outer, interior, floor and base from supplied photographs.')
