# Cup 1 — revision 2

Open pottery.html directly for the rotatable model. Use Front, Inside and Base
to inspect it. exports/cup1.glb is the standalone textured model.

Changes from the first version: gently pinched body with a wider bottom edge,
lower body-to-diameter ratio, finer rounded lip, higher and asymmetrical solid
fin, dark attachment stripe integrated into the glaze, photo-derived purple
surface mottling, a purple interior, and the photographed clay underside.

Dimensions are relative. The handle thickness and its slight cupping remain
estimates from oblique photos. Glaze maps use cropped surface samples from the
reference photos and are approximate, particularly under different lighting.
The body and separately attached fin are separate meshes, as modeled components.

Edit dimensions and geometry in model.js. Run node export-models.mjs to rebuild
the GLB; python3 build-standalone.py rebuilds pottery.html. Photo texture rebuilding
uses Pillow and the original ../image scans/1_cup1 folder.

Code and export structure are checked. Interactive browser rendering could not
be verified because local browser access was blocked in this environment.
