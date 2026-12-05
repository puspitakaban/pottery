# Pottery models for a website

Five editable, photo-guided 3D models: purple fin cup, turquoise leaf cup,
speckled cat mug, brown tumbler and speckled small cup. A previous ceramic
pumpkin model is also retained in the source and exports.
Original photos and earlier drafts are untouched.

## View locally

Double-click **pottery.html** for the viewer without installing anything.
Keep the `exports` folder beside it for GLB downloads.

Or run `npm run dev` in this directory, then open http://localhost:4180/.
No dependency installation or API key is needed. Drag to rotate; arrow keys
also turn the model. Home resets; zoom is disabled.

## Put it in your website

Upload this directory to static hosting. `index.html`, the three model source
files, `viewer.js`, `style.css`, `vendor`, `textures`, and `exports` must stay
together. The included Three.js libraries load locally.

The page is a title, a short written introduction, and below it a slider through
the five pieces: arrows either side of the model and the piece names as the
slider's markers, with captions underneath.

Choose a specific object with `?object=1` through `?object=5`.
Use `&embed=1` to hide the title, narrative and controls when embedding, leaving the model alone:

```html
<iframe
  src="/pottery/index.html?object=1&embed=1"
  title="Rotatable purple ceramic cup"
  style="width:100%;height:520px;border:0"
  loading="lazy">
</iframe>
```

Alternatively use a standalone textured GLB with your existing 3D viewer:

| Object | File |
| --- | --- |
| Purple cup | exports/purple-cup.glb |
| Turquoise cup | exports/turquoise-cup.glb |
| Cat mug | exports/cat-mug.glb |
| Brown tumbler | exports/brown-tumbler.glb |
| Small cup (legacy filename retained) | exports/speckled-bowl.glb |
| Pumpkin | exports/ceramic-pumpkin.glb |

## Edit and rebuild

`model.js` contains the small cup and pumpkin, shared parameters, and object list.
`purple.js` preserves the refined purple cup. `cups.js` contains the other three
cups. Each builder returns a named Three.js group with real mesh geometry.
The vessel interiors are hollow; these are not flat photo planes.

Run `npm run export` after changing geometry or textures. Run `npm run check`
after exporting. Run `python3 build-standalone.py` to refresh `pottery.html`.
`texture-additions.py` rebuilds the procedural bowl, pumpkin and stem maps
using Pillow. Existing photo-sampled purple textures and cat masks are included.
`turquoise-textures.py` rebuilds the turquoise handle and rim glaze maps.

Cup1's body and handle are rebuilt from the new IMG_8333–IMG_8336 references:
wider flat base, inward-tapering straight walls, narrower rounded opening, and
a shorter nearly semicircular fin centered on the wall. Its root follows the
body taper and the fin has a slight upward tendency. The body is shortened in
the latest revision while the handle's height, reach and thickness are retained.

Other latest revisions include a lower turquoise handle root and a gradual
leaf-shaped taper into a small rounded tip, with the original root width retained;
a thin pointed cat mug rim and corrected handle attachment; a shorter tumbler
with straight sides, two opposing dents and a rounded rim; a small cup with a soft rounded
rim transition and broad recessed foot ring; and a slimmer pumpkin stalk with
a shallower top socket. The small cup retains the speckled-bowl.glb filename.
The turquoise paddle's buried rear face stays outside the drinking cavity.

Cup4 now uses the supplied exterior, top and underside photographs as surface
textures, including its real brown glaze and pale flecks. Separate UV maps cover
the outside, rounded rim, inside wall, interior floor and base. The body geometry
is unchanged. Exterior camera poses are uncalibrated, so view placement around
the circumference is approximate and some photographed lighting remains.

Run `python3 photo-texture-cup4.py` with Pillow to rebake these maps from
`image scans/4_cup4` (the parent folder is also searched in the website copy).
The script removes major glare with feathered copies of nearby photo pixels
and blends overlapping views; it does not synthesize a procedural glaze.
The other gallery models use the surface materials described below.

## Gallery surface materials

The active site is at the repository root. `index.html` and `viewer.js` run the
five-piece gallery; `glaze.html`, `glaze.css` and `glaze.js` run the interactive
studio. Both use the same builders: `purple.js` for Half moon, `cups.js` for
Sly fox, Cats and Wonky cup, and `model.js` for Regular tea and the object list.
`textures/` contains surface maps; `exports/` contains standalone GLBs.
`pottery.html` is the generated, self-contained gallery. `website-models/`,
`3d-objects/`, `cup1-refined/` and `_archive/` preserve earlier deliveries.

`photo-surface-textures.py` rebuilds photo-sampled purple glaze maps and their
fine surface detail. Cups two, three and five retain their previous color and
glaze maps; the brown cup retains its photo maps. These changes preserve vessel
and handle geometry, normals and UVs.

Half moon's handle is matched to the supplied Mayco SW220 Black Timber
reference: a dark brown/black satin matrix, bronze-brown mottling and glossier
crystal patches. `black-timber-albedo.jpg` is a reference-matched generated
seamless approximation, not a scan of the actual handle. Its derivative color,
roughness and subtle bump maps are named `dark-refined*`. The original generated
source is retained in `generated_images/`. Manufacturer reference:
https://www.maycocolors.com/product/sw220-black-timber/

Sly fox retains its previous turquoise, rim, handle and terracotta maps.
`cat-resist-cup2.png` traces the actual resist outline in
`image scans/2_cup2/side2.jpeg`, with its photographed flash streak removed from
the silhouette. The conforming decal sits on -X, exactly opposite the +X paddle;
the vessel and paddle meshes remain unchanged. The finish stays nonmetallic.

The cat mug retains all four earlier photo-traced silhouettes and adds the fifth
raised-tail pose from `3_cup3/side2.jpeg` as `cat-alert.png`. Its five decals use
smaller widths, a shared baseline and 1.21-radian center spacing, with a larger
gap at the handle roots. Only the surface decals change size and position.

After rebuilding surface maps, run `npm run export`, `npm run check` and
`python3 build-standalone.py`. GLB exports include clearcoat and the Black Timber
roughness map. The browser uses fine bump maps; these are not displacement maps
and do not change any silhouette.

These are visual reconstructions, not photogrammetric scans. Absolute scale,
hidden geometry, handle thicknesses, glaze patterns and decal spacing are
approximated. Details are recorded in COMPONENTS.md. Models are roughly
28k–78k triangles each; GLB files embed their maps and need no external texture files.

Validation: JavaScript syntax, finite mesh
attributes, triangle indices, GLB lengths, buffer/accessor bounds, and embedded
image signatures are checked by `npm run check`. Vessel and handle geometry
attributes were also compared byte-for-byte against the pre-surface revision.
