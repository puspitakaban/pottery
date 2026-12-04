"""Package ES modules and textures into a double-clickable local HTML viewer."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parent
def uri(text): return 'data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()
assets={p.name:'data:image/'+('png' if p.suffix=='.png' else 'jpeg')+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'textures').iterdir()}
model=(root/'model.js').read_text().replace("new URL('./textures/'+file,import.meta.url).href","ASSETS[file]").replace("'./cups.js'","'cups'").replace("'./purple.js'","'purple'")
model="import {ASSETS} from 'assets';\n"+model
imports={
 'three/core':uri((root/'vendor/three.core.min.js').read_text()),
 'three':uri((root/'vendor/three.module.min.js').read_text().replace('./three.core.min.js','three/core')),
 'controls':uri((root/'vendor/OrbitControls.js').read_text()),
 'room':uri((root/'vendor/RoomEnvironment.js').read_text()),
 'model':uri(model),
 'cups':uri("import {ASSETS} from 'assets';\n"+(root/'cups.js').read_text().replace("new URL('./textures/'+file,import.meta.url).href","ASSETS[file]")),
 'purple':uri("import {ASSETS} from 'assets';\n"+(root/'purple.js').read_text().replace("new URL('./textures/'+file,import.meta.url).href","ASSETS[file]")),
 'assets':uri('export const ASSETS='+json.dumps(assets)+';')
}
viewer=(root/'viewer.js').read_text().replace("'./vendor/OrbitControls.js'","'controls'").replace("'./vendor/RoomEnvironment.js'","'room'").replace("'./model.js'","'model'")
html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="./style.css">','<style>'+(root/'style.css').read_text()+'</style>')
html=html.replace('{"imports":{"three":"./vendor/three.module.min.js"}}',json.dumps({'imports':imports}))
html=html.replace('<script type="module" src="./viewer.js"></script>','<script type="module">'+viewer+'</script>')
html=html.replace('href="?cup=', 'href="pottery.html?cup=').replace('class="wordmark" href="./"','class="wordmark" href="pottery.html"')
(root/'pottery.html').write_text(html)
print('Built self-contained pottery.html')
