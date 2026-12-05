"""Bake gallery glaze maps from the owner's photographs; never modify a mesh.

Crop coordinates use EXIF-oriented 800x600 reference views. Mirrored photo
patches make repeat-safe maps without generated noise or painted-on speckles.
Broad lighting is partially removed, leaving the photographed glaze colors,
iron flecks and crystalline detail. Edge bands are also sampled from photos.
Run after the older procedural texture scripts, which these maps supersede.
Cups 2, 3 and 5 retain their previous glaze maps by request. Only the cup 2
resist and missing fifth cat mask are traced from their original photographs.
The Black Timber handle uses a reference-matched seamless albedo.
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter, ImageMath, ImageStat

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'image scans'
OUT = ROOT / 'textures'
SIZE = (2048, 1024)


def patch(file, box, flatten=True):
    image = ImageOps.exif_transpose(Image.open(SOURCE / file)).convert('RGB')
    image = image.resize((1600, 1200), Image.Resampling.LANCZOS)
    image = image.crop(tuple(round(v * 2) for v in box))
    if flatten:
        light = image.convert('L').filter(ImageFilter.GaussianBlur(48))
        median = ImageStat.Stat(light).median[0]
        factor = ImageMath.lambda_eval(
            lambda a: (a['median'] / (a['light'] + 1)) ** .75,
            median=median, light=light.convert('F'))
        image = Image.merge('RGB', [ImageMath.lambda_eval(
            lambda a: a['band'] * a['factor'],
            band=band.convert('F'), factor=factor).convert('L')
            for band in image.split()])
    return image


def tile(source, size=SIZE, columns=8, rows=2):
    # Mirror alternating photo patches; opposite edges agree. Patch density
    # follows the photographed grain scale rather than enlarging each fleck.
    w, h = size
    quarter = source.resize((w // columns, h // rows), Image.Resampling.LANCZOS)
    image = Image.new('RGB', size)
    for y in range(rows):
        for x in range(columns):
            part = ImageOps.mirror(quarter) if x % 2 else quarter
            if y % 2:
                part = ImageOps.flip(part)
            image.paste(part, (x * quarter.width, y * quarter.height))
    return image


def band(image, source, center, height):
    """Feather a photographed iron edge into the existing UV band position."""
    w, h = image.size
    strip = tile(source, (w, max(4, height)))
    mask = Image.new('L', strip.size)
    mask.putdata([round(255 * min(1, min(y, height - 1 - y) / max(1, height * .18)))
                  for y in range(height) for _ in range(w)])
    image.paste(strip, (0, round(center * h - height / 2)), mask)


def save(name, image, bump=False):
    image.save(OUT / (name + '.jpg'), quality=93, subsampling=0)
    if bump:
        gray = image.convert('L')
        smooth = gray.filter(ImageFilter.GaussianBlur(7))
        detail = ImageMath.lambda_eval(lambda a: 128 + (a['g'] - a['s']) * .65,
                                      g=gray.convert('F'), s=smooth.convert('F'))
        detail.convert('L').filter(ImageFilter.GaussianBlur(.45)).save(
            OUT / (name + '-bump.jpg'), quality=92)


# Purple crystalline glaze, dark fin and real terracotta underside.
purple = tile(patch('1_cup1/side2.jpeg', (440, 270, 625, 480)))
purple_edge = patch('1_cup1/side2.jpeg', (440, 209, 620, 231), False)
dark = tile(patch('1_cup1/side2.jpeg', (240, 300, 310, 375)))
# A separate seamless albedo, matched to the supplied Mayco SW220 reference,
# supersedes the old uniformly dark preview when available.
timber = OUT / 'black-timber-albedo.jpg'
if timber.exists():
    dark = Image.open(timber).convert('RGB').resize(SIZE, Image.Resampling.LANCZOS)
inside = purple.copy()
band(inside, purple_edge, .010, 46)
body = inside.copy()
# Keep the dark attachment stripe at its established cylindrical UV seam.
mask = Image.new('L', SIZE)
mask.putdata([round(255 * max(0, min(1, (58 - min(x, SIZE[0] - 1 - x)) / 10)))
              for _ in range(SIZE[1]) for x in range(SIZE[0])])
body = Image.composite(dark, body, mask)
save('purple-refined', body)
save('purple-interior', inside)
save('purple-floor', purple.resize((1024, 1024), Image.Resampling.LANCZOS))
save('dark-refined', dark, True)
# The warm crystal pools are glossier than the satin mineral matrix. Keep
# roughness in data space; do not use it as a displacement or geometry map.
roughness = Image.new('L', SIZE)
roughness.putdata([round(225 - 100 * max(0, min(1, (r - b - 8) / 42)))
                   for r, g, b in dark.getdata()])
roughness.filter(ImageFilter.GaussianBlur(1)).save(OUT / 'dark-refined-roughness.jpg', quality=92)
save('glaze-bump', purple.convert('L').filter(ImageFilter.GaussianBlur(1)))

# Trace the actual terracotta resist in side2, including the unequal rounded
# ears and concave forehead. Flood-fill holes caused by photographic glare.
source = ImageOps.exif_transpose(Image.open(SOURCE / '2_cup2/side2.jpeg')).convert('RGB')
source = source.resize((2400, 1800), Image.Resampling.LANCZOS).crop((1080, 630, 1540, 1040))
mask = Image.new('L', source.size)
mask.putdata([255 if r > g * 1.16 and r > b * 1.12 and min(r, g, b) < 140 else 0
              for r, g, b in source.getdata()])
mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
# Only the largest connected brown region belongs to the motif.
pixels = mask.load()
remaining = {(x, y) for y in range(mask.height) for x in range(mask.width) if pixels[x, y]}
largest = set()
while remaining:
    start = remaining.pop()
    component = {start}
    pending = [start]
    while pending:
        x, y = pending.pop()
        for q in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
            if q in remaining:
                remaining.remove(q)
                component.add(q)
                pending.append(q)
    if len(component) > len(largest):
        largest = component
mask = Image.new('L', source.size)
pixels = mask.load()
for q in largest:
    pixels[q] = 255
from PIL import ImageDraw
# A flash streak crosses the left ear/forehead and is connected to the
# background. Bridge it along the actual photographed forehead contour,
# rather than misinterpreting the white reflection as a cutout in the resist.
ImageDraw.Draw(mask).polygon([(99, 43), (127, 58), (155, 81), (181, 111),
                             (207, 131), (230, 139), (250, 138),
                             (250, 300), (95, 300)], fill=255)
exterior = mask.copy()
ImageDraw.floodfill(exterior, (0, 0), 128)
mask.putdata([0 if v == 128 else 255 for v in exterior.getdata()])
light = source.convert('L').filter(ImageFilter.GaussianBlur(14))
median = ImageStat.Stat(source, mask).median
color = Image.new('RGB', source.size)
color.putdata([tuple(round(max(0, min(255, c + max(-20, min(15, g - s))))) for c in median)
               for g, s in zip(source.convert('L').getdata(), light.getdata())])
color.putalpha(mask.filter(ImageFilter.GaussianBlur(.65)))
color.save(OUT / 'cat-resist-cup2.png')

# The fifth cat is the standing, raised-tail pose in side2, immediately beside
# the small sitting cat at the handle. Keep all four previous cat masks intact.
source = ImageOps.exif_transpose(Image.open(SOURCE / '3_cup3/side2.jpeg')).convert('RGB')
source = source.resize((2400, 1800), Image.Resampling.LANCZOS).crop((750, 710, 1200, 1310))
remaining = {(x, y) for y in range(source.height) for x in range(source.width)
             if max(source.getpixel((x, y))) < 119
             and max(source.getpixel((x, y))) - min(source.getpixel((x, y))) < 40}
largest = set()
while remaining:
    start = remaining.pop()
    component = {start}
    pending = [start]
    while pending:
        x, y = pending.pop()
        for q in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
            if q in remaining:
                remaining.remove(q)
                component.add(q)
                pending.append(q)
    if len(component) > len(largest):
        largest = component
mask = Image.new('L', source.size)
pixels = mask.load()
for q in largest:
    pixels[q] = 255
mask = mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
mask = mask.filter(ImageFilter.GaussianBlur(.45))
cat = Image.new('RGBA', source.size, (43, 43, 46, 255))
cat.putalpha(mask)
cat.save(OUT / 'cat-alert.png')
print('Baked cup 1 surfaces, cup 2 resist and fifth cat mask. Other glaze maps retained.')
