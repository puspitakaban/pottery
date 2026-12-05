# PK's Potteries

Five ceramic cups from a summer pottery class, rebuilt as interactive 3D models,
plus a glaze studio where you can finish a piece yourself: add resist stickers,
wax the foot, dip it in glaze, dry, peel, and fire it.

## What you need

- A modern browser (Chrome, Edge, Firefox or Safari) with WebGL.
- Node.js 18 or newer — only if you want to run the local server.

There are **no dependencies to install and no API keys or environment variables**.
Everything, including Three.js and the fonts, is in this repository.

## Run it

Either way works.

**With the local server**

```bash
git clone <this-repo>
cd pottery
npm run dev
```

Then open <http://localhost:4180/> — that is the gallery.
The glaze studio is at <http://localhost:4180/glaze.html>, or follow the
"the studio" link in the intro text.

Use a different port with `PORT=8080 npm run dev`.

**Without any server**

Double-click `pottery.html`. It is a single self-contained file with every
model, texture and font inlined, so it opens straight from disk.

Note that `index.html` itself will *not* work by double-clicking: it loads
JavaScript modules, which browsers block on `file://`. Use `npm run dev` or
`pottery.html`.

## How to use it

- **Gallery** (`index.html`) — pick a piece from the buttons or the arrows.
  Drag to rotate, or use the arrow keys; `Home` resets the view.
- **Studio** (`glaze.html`) — eight steps across the top. Choose a shape, place
  stickers (click to place, drag to move), set the wax height, pick a glaze and
  dip, wait for it to dry, peel the stickers off, fire it, and save a JPEG.

## Deploying

Upload the whole folder to any static host; there is no build step and no
server-side code. Or upload `pottery.html` on its own.

## Rebuilding `pottery.html`

After changing any source file:

```bash
python3 build-standalone.py
```

That inlines the current HTML, CSS, JavaScript and textures into `pottery.html`.
It needs Python 3 and no extra packages.

## Layout

| File | What it is |
| --- | --- |
| `index.html`, `viewer.js`, `style.css` | the gallery page |
| `glaze.html`, `glaze.js`, `glaze.css` | the glaze studio |
| `model.js`, `cups.js`, `purple.js` | the 3D geometry for the five pieces |
| `textures/`, `fonts/`, `vendor/` | image maps, webfonts, and Three.js |
| `serve.mjs` | the static dev server behind `npm run dev` |
| `build-standalone.py` | builds `pottery.html` |
| `exports/` | the same pieces as standalone `.glb` files |
