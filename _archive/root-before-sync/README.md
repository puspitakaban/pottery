# Four pottery objects

Photo-guided, editable reconstructions of folders 1–4. Relative dimensions,
handmade silhouettes, hollow interiors, rounded rims, glazed walls, and exposed
clay bases. Local Three.js dependencies are included; no API key or build needed.

Double-click `pottery.html` for the self-contained viewer (no server required).
Alternatively, run `node serve.mjs` here, then open http://localhost:4173.
Choose a cup at the top. Drag or use arrow keys to rotate; Home resets.
Front, Inside, and Base buttons provide alternate views. Zoom is disabled.

Individual links: `?cup=1`, `?cup=2`, `?cup=3`, `?cup=4`.
`exports/cup1.glb` through `cup4.glb` are standalone textured 3D models for other
viewers and tools. Each can also be downloaded from the viewer.

## Components and inferences

1. Purple: nearly straight cylinder, slightly flared iron-brown rim, purple interior,
   broad solid vertical dark fin handle. Handle depth is inferred from oblique views.
2. Turquoise: short, slightly tapered cylinder, brown-breaking rim, a solid
   rising leaf-shaped thumb handle (no loop opening), terracotta cat-head motif.
3. Cats: taller barrel-shaped body, pale speckled glaze, oval loop handle,
   exposed dark base strip. Four actual cat silhouettes extracted from the supplied
   side photographs are wrapped around the wall. Their spacing and perspective
   correction are approximate. The underside was not photographed and is inferred.
4. Brown: handleless, tapered tumbler with a subtly uneven rim and rounded base.

Axes: Y up; handles point +X. All vessels have approximately unit top radius.
Absolute scale and relative size between cups cannot be recovered from these
uncalibrated photos. Glaze maps are procedural approximations of the observed
surface, not scanned albedo; small asymmetries are procedural.

Edit dimensions and geometry in `model.js`. Surface assets are in `textures/`.
`generate_textures.py` rebuilds textures using Pillow and the original local
reference folders. `node export-models.mjs` rebuilds GLBs. `npm run check`
checks JavaScript syntax. Original photos are untouched and are not bundled.

Serve this folder over HTTP or upload its contents to static hosting such as
GitHub Pages. For direct local opening, use `pottery.html`; `index.html` requires
HTTP because it uses separate ES module files.

Validation completed: JavaScript syntax, all four models' finite geometry and
index ranges, GLB headers and lengths, buffer/accessor bounds, and embedded image
signatures. Browser visual validation was unavailable because local file access
and the local preview server were blocked in the execution environment.
