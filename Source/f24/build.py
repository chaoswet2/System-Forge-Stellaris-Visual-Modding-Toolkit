from pathlib import Path
import os
output=Path(os.environ.get('FORGE_OUT','/mnt/data'))
output.mkdir(parents=True,exist_ok=True)
import json,re,base64
from guides import render_guides,guides
from mapgen import starter

bundle={"shcos_regions.mod":'name="Regional galaxy"\npath="mod/shcos_regions"\nsupported_version="4.6.*"\n',"shcos_regions/descriptor.mod":'name="Regional galaxy"\nsupported_version="4.6.*"\n'}
index=Path('f24/index.json').read_text()
js='const [providers,db]='+index+',vanilla=Object.fromEntries(Object.entries(db).map(([k,v])=>[k,Object.keys(v)])),bundle='+json.dumps(bundle)+';\n'+''.join((starter() if f.endswith('starter.js') else Path(f).read_text())+'\n' for f in ['f24/starter.js','f24/engine.js','f24/resources.js','f24/astro.js','f24/export.js','f24/life.js','f24/content.js','f24/rewards.js','f24/tales.js','f24/compat.js','f24/gates.js','f24/atlas.js','f24/projects.js','f24/position.js','f24/start.js','f24/discovery.js','f24/art.js','f24/progress.js','f24/economy.js','f24/deposit.js','f24/groups.js','f24/weapons25.js','f24/editors24.js','f24/bridge.js','f24/makers.js','f24/design.js','f24/forge-core.js'])
js=js.replace('const data={','let data={',1)+'\nuseAtlas(atlasBuild(null,null));\n'
Path('f24/forge-testcore.js').write_text(js)
js+=Path('f24/makers-ui.js').read_text()+'\n'+Path('f24/compat-ui.js').read_text()+'\n'+Path('f24/art-ui.js').read_text()+'\n'+Path('f24/science-ui.js').read_text()+'\n'+Path('f24/designer.js').read_text()+'\n'+Path('f24/resource-ui.js').read_text()+'\n'+Path('f24/controls.js').read_text()+'\n'+Path('f24/forge-ui.js').read_text()+'\n'+Path('f24/menu.js').read_text()+'\n'+Path('f24/studio.js').read_text()+'\n'+Path('f24/atlas-ui.js').read_text()+'\n'+Path('f24/catalog.js').read_text()+'\n'+Path('f24/gate-ui.js').read_text()+'\n'+Path('f24/work.js').read_text()+'\n'+Path('f24/project-ui.js').read_text()+'\n'+Path('f24/release.js').read_text()
js+='\n'+Path('f24/bridge-ui.js').read_text()
js+='\n'+Path('f24/visual25.js').read_text()+'\nconst lessons25='+json.dumps(guides)+';\n'+Path('f24/tutorial25.js').read_text()
assert '</script' not in js.lower()
Path('f24/forge-all.js').write_text(js)
(output/'System_Forge_0.25.1.html').write_text(Path('f24/template.html').read_text().replace('__LICENSE__',__import__('html').escape(Path('f24/LICENSE').read_text())).replace('<!--GUIDES-->',render_guides()).replace('/*CODE*/',js))
