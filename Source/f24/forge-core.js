const clone=x=>JSON.parse(JSON.stringify(x));
const idOK=/^[A-Za-z_][A-Za-z0-9_]*$/;
const demo=()=>({name:'Aster Vale',key:'shcos_aster_vale',star:'sc_k',region:0,id:null,belts:'',extra:'',effect:'',bodies:[
 body('Flint','pc_molten',12,32,55),body('Mistral','pc_continental',18,29,148),body('Coronet','pc_gas_giant',29,44,297,true,[body('Lumen','pc_frozen',7,14,30,false,[],'d_physics_2')]),body('Outpost','pc_barren_cold',14,41,231,false,[],'d_minerals_3')]});
function body(name,cls,size,gap,angle,ring=false,moons=[],deposit=''){return newBody({name,cls,size,gap,angle,ring,moons,deposit,effect:'',extra:'',keepDeposits:true})}
let systems=[upgrade(demo())],idx=0,selection=[],sources=[],cat=clone(vanilla);
function sys(){return systems[idx]}
function chosen(){let s=sys();return !selection.length?s:selection.length===1?s.bodies[selection[0]]:s.bodies[selection[0]].moons[selection[1]]}
function choices(s){if(data.loose)return [null];let taken=new Set([...original,...systems.filter(t=>t!==s)].map(p=>p.id));return data.eligible.filter(i=>data.reg[i]===s.region&&!taken.has(i))}
function roll(s){if(data.loose){s.id=null;s.region=0;return}const c=choices(s).filter(i=>i!==s.id);if(c.length)s.id=c[Math.floor(Math.random()*c.length)];else if(data.loose?s.id!==null||s.region!==0:!choices(s).includes(s.id))throw Error('Region full')}
systems[0].id=choices(systems[0])[0];
function strip(t){return t.replace(/"(?:[^"\\]|\\.)*"|#[^\n]*/g,' ')}
function balanced(t){let n=0;if(strip(t).includes('"'))return false;for(const c of strip(t)){if(c==='{')n++;if(c==='}'&&--n<0)return false}return n===0}
function scan(t){
 const keys=new Set();let dep=0;const tok=strip(t).match(/[a-zA-Z_][\w.:-]*|[={}@]/g)||[];
 for(let i=0;i<tok.length;i++){
  const a=tok[i];if(a==='{')dep++;else if(a==='}')dep=Math.max(0,dep-1);
  else if(dep===0&&idOK.test(a)&&tok[i+1]==='='&&tok[i+2]==='{'&&tok[i-1]!=='@')keys.add(a);
 }return [...keys]
}
const folders={anomalies:'anomalies',star_classes:'stars',planet_classes:'classes',deposits:'deposits',scripted_effects:'effects',static_modifiers:'mods',archaeological_site_types:'sites',megastructures:'megas'};
async function ingest(files,mode='mod'){
 const report=await index24(files,mode);
 let add=Object.fromEntries(Object.keys(cat).map(k=>[k,[]])),n=0;
 for(const f of files){
  let path=f.webkitRelativePath||f.name;const m=path.match(/(?:^|\/)common(?: [^/]+)?\/(anomalies|star_classes|planet_classes|deposits|scripted_effects|static_modifiers|archaeological_site_types|megastructures)\/[^/]+\.txt$/i);
  if(!m)continue;
  if(/placeholder|dummy_classes/i.test(path))continue;
  const k=folders[m[1].toLowerCase()];const keys=scan(await f.text()).filter(id=>k!=='stars'||!/binary|trinary|quaternary|paired_/i.test(id));add[k].push(...keys);n++;
 }
 const detected=await scanSystems20(files);const extra=await scanSymbols(files);const found=await scanAssets(files);const groupCount=await scanGroups(files);if(!found&&!n&&!extra.n&&!detected.n&&!groupCount&&!report.paths.length)throw Error('Choose a mod root containing common, interface or gfx.');
 if(detected.n){tales.systemIndex=detected.rows;for(const row of detected.rows)add[row.k].push(row.id);const multiples=new Set(detected.rows.filter(x=>x.k==='pairs').map(x=>x.id));add.stars=add.stars.filter(x=>!multiples.has(x))}
 if(extra.n||tales.symbols)tales.symbols=extra.list;
 for(let k in add)cat[k]=[...new Set([...cat[k],...add[k]])];
 verifyLocal();updateLibrary();tales.scans24=[...(tales.scans24||[]).filter(x=>x.key!==report.key),report];const tag=(files[0].webkitRelativePath||'Mod').split('/')[0];
 if(!sources.includes(tag))sources.push(tag);return tag+(groupCount?' · '+groupCount+' resource lists':'')+' · '+extra.n+' script entries · '+found+' graphics and research entries · '+n+' files read  ·  '+Object.values(add).flat().length+' IDs read. Unclassified static modifiers require manual scope checks.';
}
function checkAll(){
 if(projectInfo)verifyMeta(projectInfo);validFiles24();
 if(systems.some(s=>s.playerSlot!==undefined&&typeof s.playerSlot!=='boolean')||systems.filter(s=>s.playerSlot&&isStart(s)).length>1)throw Error('Choose a single player start in Galaxy.');
 const seen=new Set(original.map(p=>p.key)),warn=new Set(),names=new Set([...stars,...original].map(x=>(x.name||'').toLowerCase()));
 verifyLocal();checkSymbols(symbols());checkArt();verifyMedia(media());validateCreations(warn);validateTales();checkDesigns();
 for(const d of tales.sites)for(const issue of siteCautions(d))warn.add(d.name+' — '+issue);
 function textOK(v){return typeof v==='string'&&v.trim()&&v.length<=70&&!/["\\\r\n\x00-\x1f]/.test(v)}
 function checkID(k,v){if(k==='deposits'&&featureById(v))return;if(!idOK.test(v))throw Error('Invalid ID in '+k+' — '+v);if(!cat[k].includes(v))warn.add('Unlisted ID '+v)}
 function script(x){for(let k of ['extra','effect']){if(typeof x[k]!=='string'||!balanced(x[k]))throw Error('Check braces and quotes in '+x.name);if(x[k].trim())warn.add('Check custom script in the game.')}}
 function walk(bs,level=0){
  let radius=0;if(!Array.isArray(bs)||level>1&&bs.length)throw Error('Invalid moon hierarchy.');
  for(let b of bs){
   if(!textOK(b.name))throw Error('Give every body a plain name without quotes or backslashes.');
   checkID('classes',b.cls);script(b);checkExtras(b,checkID,warn);validAnomaly(b,checkID,warn);
   for(let v of deposits(b))checkID('deposits',v);
   if(![b.size,b.gap,b.angle].every(Number.isInteger)||b.size<1||b.size>100||b.gap<1||b.gap>999||b.angle<0||b.angle>359)throw Error('Check size (1–100), gap (1–999) and angle (0–359) for '+b.name);
   radius+=b.gap;walk(b.moons,level+1);
  }
 }
 for(let s of systems){
  if(!textOK(s.name)||!/^[A-Za-z0-9][A-Za-z0-9 ._'-]*$/.test(s.name)||names.has(s.name.toLowerCase()))throw Error('Use a unique English map name with no special characters. Check '+s.name);
  names.add(s.name.toLowerCase());
  if(!idOK.test(s.key)||seen.has(s.key)||stars.some(x=>x.initializer===s.key))throw Error('Use a unique initializer ID for '+s.name);
  seen.add(s.key);checkAstro(s,checkID,warn,textOK);script(s);checkStation(s,checkID,warn);

  if(data.loose?s.id!==null||s.region!==0:!choices(s).includes(s.id))throw Error('Select an available slot in '+s.name);
  for(let a of belts(s))if(!Number.isInteger(a)||a<1||a>999)throw Error('Use positive integer belt radii separated by commas.');
  if(belts(s).length)warn.add('Belt graphics only. Add individual asteroids as bodies.');
  if(indexOrbits(s).some(q=>q.d>300))warn.add('Check the large outer orbit in game.');walk(s.bodies);validateStart(s,warn);
 }
 return [...warn]
}
const deposits=b=>b.deposit.split(/[,\s]+/).filter(Boolean);
const belts=s=>s.belts.trim()?s.belts.split(',').map(a=>Number(a.trim())):[];
function buildDefs(selected=systems){
 let currentSystem;const de={};
 let loc={},out=[];function named(key,name){let k='NAME_Forge_'+key;loc[k]=name;return '"'+k+'"'}
 function extra(v,p){if(v.trim())out.push(...v.trim().split('\n').map(l=>p+l))}
 function effects(x,p){
  const parts=x.bodies?x.megas.map(z=>'spawn_megastructure = { type = "'+z.id+'" orbit_angle = '+z.angle+' orbit_distance = '+z.radius+' }'):applyBody(x);
  if(x.bodies&&isStart(x))parts.unshift(...startEffects(x));
  if(x.startWorld)parts.unshift('prevent_anomaly = yes','generate_empire_home_planet = yes');
  if(!parts.length&&!x.effect.trim())return;
  out.push(p+'init_effect = {',...parts.map(z=>p+'    '+z));
  extra(x.effect,p+'    ');out.push(p+'}')
 }
 function emit(b,k,moon=false,depth=0){
  const p='    '.repeat(1+depth+(moon?1:0)),q=p+'    ';
  out.push(p+(moon?'moon':'planet')+' = {',q+'name = '+named(k,b.name),q+'class = '+(b.startWorld&&currentSystem.adaptClimate?'ideal_planet_class':b.cls),q+'size = '+b.size,q+'orbit_distance = '+b.gap,q+'orbit_angle = '+b.angle,q+'has_ring = '+(b.ring?'yes':'no'));
  const discovery=revealAtStart(currentSystem,b);
  const flags=[...(gatedBody(b)?[b.sfWorld]:[]),...(discovery?[arrivalFlag(b.anomaly)]:[])];
  if(flags.length)out.push(q+'flags = { '+flags.join(' ')+' }');
  if(b.startWorld){
   out.push(q+(currentSystem.adaptClimate?'home_planet':'starting_planet')+' = yes',q+'deposit_blockers = none',q+'modifiers = none')
  }else{
   if(b.anomaly&&!discovery)out.push(q+anomalyLine(b));
   if(b.natural)out.push(q+'modifiers = none')
  }
  effects(b,q);extra(b.extra,q);b.moons.forEach((v,i)=>emit(v,k+'_m'+i,true,depth));out.push(p+'}')
 }
 for(let s of selected){
  currentSystem=s;
  const home=startingWorld(s);
  out.push(s.key+' = {','    name = '+named(s.key,s.name),'    class = '+s.star,'    flags = { '+(home?'empire_home_system ':'')+s.key+'_system'+(hasCivilization(s)?' primitive_system':'')+' }');
  if(home){
   out.push('    usage = custom_empire');
   loc[s.key+'_NAME']=s.name;
   const n=countS(s);
   loc[s.key+'_DESC']=['','Single star','Binary system','Trinary system'][n]+' / Homeworld – '+home.name+(s.adaptClimate?' (empire preference)':'');
   de[s.key+'_DESC']=['','Einzelstern','Doppelsternsystem','Dreifachsternsystem'][n]+' / Heimatwelt – '+home.name+(s.adaptClimate?' (Klimapräferenz)':'')
  }
  belts(s).forEach(a=>out.push('    asteroid_belt = { type = rocky_asteroid_belt radius = '+a+' }'));
  effects(s,'    ');emitStars(s,out,named,emit);if(home)startNeighbors(s,out);extra(s.extra,'    ');out.push('}','')
 }
 return {script:out.join('\n'),loc,de};
}
function outputs(){
 checkAll();
 if(data.loose){
  if(!systems.length&&!contentCount())throw Error('Add at least one design before exporting. You can save the project while it is empty.');
  return namedPack(genericPack())
 }
 pins=original.concat(mapDesigns().map(s=>({id:s.id,name:s.name,key:s.key,region:s.region,fixed:false})));
 const {script,loc,de}=buildDefs(),root=data.ext?'sf_galaxy/':'shcos_regions/',out=data.ext?{}:{...bundle};
 if(!data.ext)for(const path of ['shcos_regions.mod',root+'descriptor.mod'])out[path]=out[path].replace(/^version="[^"]+"/m,'version="0.8"');
 addStoryFiles(out,root);addDesignFiles(out,root);addArrivals(out,root,systems);
 const defs=customDefs(loc);
 if(defs)out[root+'common/deposits/shcos_forge_orbital.txt']=defs;
 out[root+'common/solar_system_initializers/shcos_forge.txt']=script;
 for(let l of ['english','german'])out[root+'localisation/'+l+'/shcos_forge_l_'+l+'.yml']='\uFEFFl_'+l+':\n'+Object.entries(l==='german'?{...loc,...de}:loc).map(([k,v])=>' '+k+':0 "'+v+'"\n').join('');
 if(!data.ext){
 [out[root+'map/setup_scenarios/shcos_regions.txt'],out['Editor/Regional_map.json']]=mappedSol(reservePlayer(scenario()),playerMapJSON(project()));out['Editor/Forge_project.json']=saved();
 out['START_HERE.txt']='Regional galaxy. Install the folder and matching descriptor together.\n';
 out['START_HERE.txt']+='\n\nDefinition sources for selected non-vanilla IDs\n'+(used()||'No indexed mod IDs selected.')+'\nThese are sources, not a resolved load order. Also check custom script, event requirements and other dependencies.\n';
 out['Editor/Orbital_yields.txt']=systems.map(s=>s.name+(isStart(s)?'  /  Empire start':'  /  Slot '+s.id)+'\n'+(yieldText(totals(s).values)||'No assigned deposits')+'\n'+totals(s).rows.map(e=>'    '+e.label+'  ·  '+stationName(e.station)+'  ·  '+yieldText(e.yields)+'  ·  '+e.id).join('\n')).join('\n\n');
 }
 customMapFiles(out,root);out['Editor/Forge_project.json']=saved();
 if(primitiveSol)out['START_HERE.txt']+='\nSol uses pre_ftl_init_sol. Stellaris chooses the starting era of human civilization.\n';
 const population=systems.flatMap(s=>bodyList(s).filter(({v})=>inhabited(v)).map(({v,label})=>s.name+'  /  '+label+'  ·  '+(v.life==='primitive'?'Pre-FTL  ·  '+techAges.find(a=>a[0]===v.lifeAge)[1]+'  ·  '+civList().find(a=>a[0]===v.civKind)[1]:'Pre-sapients  ·  '+upliftClasses.find(a=>a[0]===v.uplift)[1])));
 if(primitiveSol)population.unshift('Sol  /  Earth  ·  Pre-FTL  ·  Vanilla Sol age roll  ·  Human');
 if(population.length)out['Editor/Inhabitants.txt']=population.join('\n');
 if(storyCount())out['START_HERE.txt']+='\nCustom definitions included. Do not enable the separate definitions pack at the same time.\n'+[...creations.anomalies,...creations.mods,...tales.events,...tales.sites].map(x=>x.id+'  '+x.name).join('\n')+'\n';
 if(tales.events.length)out['TESTING.txt']=testReadme(root.slice(0,-1),true);
 if(!projectInfo&&systems.some(isStart))out['START_HERE.txt']=out['START_HERE.txt'].replace('with a random starting system','with your selected starting system')+startingHelp(systems,true);
 return namedPack(out);
}
function saved(){return JSON.stringify({format:'system-forge-25',project:projectInfo,atlas:packAtlas(),tales,creations,primitiveSol,systems,cat:Object.fromEntries(Object.keys(vanilla).map(k=>[k,cat[k].filter(id=>!(k==='classes'&&worldIDs24.includes(id))&&!Object.hasOwn(db[k],id)&&!authored(k,id))])),sources},null,2)}
function restore(text,internal=false){
 const d=JSON.parse(text);if(!d||!['shcos-forge-1','shcos-forge-2','shcos-forge-3','shcos-forge-4','shcos-forge-5','shcos-forge-6','shcos-forge-7','shcos-forge-8','system-forge-9','system-forge-10','system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format)||!Array.isArray(d.systems)||!Array.isArray(d.sources)||!d.sources.every(t=>typeof t==='string')||!d.cat||!Object.values(d.cat).every(a=>Array.isArray(a)&&a.every(v=>typeof v==='string'&&idOK.test(v))))throw Error('Choose a Forge project JSON.');
 const old=[systems,cat,sources,creations,tales,data,stars,original,allowed,pins,atlasUndo,projectInfo];try{
 projectInfo=['system-forge-9','system-forge-10','system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format)&&d.project!=null?verifyMeta(d.project):null;
 const a=['shcos-forge-7','shcos-forge-8','system-forge-9','system-forge-10','system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format)?d.atlas:null;
 if(a?.loose&&!projectInfo)throw Error('Missing project name.');useAtlas(a?.loose?looseAtlas():atlasBuild(a?.json||null,a?.txt||null,a));
 tales=['shcos-forge-7','shcos-forge-8','system-forge-9','system-forge-10','system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format)?d.tales:blankTales();
 if(!['system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format))upgradeChapters(tales.sites);
 systems=d.systems.map(upgrade);
 if(!data.ext&&!data.loose&&!['system-forge-24','system-forge-25'].includes(d.format)){
  tales.olderMap24=true;
  const occupied=new Set(systems.map(s=>s.id));
  for(const s of systems)if(!allowed.has(s.id)){
   const replacement=data.eligible.find(i=>!occupied.has(i)&&data.reg[i]===s.region)??data.eligible.find(i=>!occupied.has(i));
   if(replacement===undefined)throw Error('The previous map has too many occupied slots.');
   s.id=replacement;s.region=data.reg[replacement];occupied.add(replacement)
  }
 }
 cat=Object.fromEntries(Object.keys(vanilla).map(k=>[k,[...new Set([...vanilla[k],...(d.cat[k]||[])])]]));sources=d.sources;
 creations=['shcos-forge-6','shcos-forge-7','shcos-forge-8','system-forge-9','system-forge-10','system-forge-12','system-forge-13','system-forge-14','system-forge-15','system-forge-16','system-forge-17','system-forge-18','system-forge-19','system-forge-20','system-forge-21','system-forge-22','system-forge-23','system-forge-24','system-forge-25'].includes(d.format)?d.creations:{mods:[],anomalies:[],next:1};
 for(const k of ['mods','anomalies'])for(const x of creations[k]){if(cat[k].includes(x.id))throw Error('Duplicate custom definition.');cat[k].push(x.id)}
 for(const x of tales.sites){if(cat.sites.includes(x.id))throw Error('Duplicate custom site.');cat.sites.push(x.id)}
 verifyLocal();updateLibrary();if(!internal)checkAll()}catch(e){[systems,cat,sources,creations,tales,data,stars,original,allowed,pins,atlasUndo,projectInfo]=old;updateLibrary();throw e}
 primitiveSol=!data.loose&&!data.ext&&d.primitiveSol===true;idx=0;selection=[]
}
const table=Array.from({length:256},(_,c)=>{for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0});
function zip(files){
 const enc=new TextEncoder(),raw=[],dir=[];let offset=0,len=0;
 function hdr(...pairs){const bytes=new Uint8Array(pairs.reduce((n,[x])=>n+x,0));let i=0;for(let [n,v] of pairs)for(let k=0;k<n;k++){bytes[i++]=v&255;v>>>=8}return bytes}
 if(Object.keys(files).length>65534)throw Error("Too many files for a standard ZIP.");for(const [name,text] of Object.entries(files)){
  path24(name);
  let path=enc.encode(name),b=text instanceof Uint8Array?text:enc.encode(text),crc=0xffffffff;
  for(let a of b)crc=table[(crc^a)&255]^(crc>>>8);crc^=0xffffffff;
  let shared=[[2,20],[2,2048],[2,0],[2,0],[2,33],[4,crc],[4,b.length],[4,b.length],[2,path.length],[2,0]];
  let a=hdr([4,0x04034b50],...shared),c=hdr([4,0x02014b50],[2,20],...shared,[2,0],[2,0],[2,0],[4,0],[4,offset]);
  raw.push(a,path,b);dir.push(c,path);len+=c.length+path.length;offset+=a.length+path.length+b.length
 }
 return new Blob([...raw,...dir,hdr([4,0x06054b50],[2,0],[2,0],[2,dir.length/2],[2,dir.length/2],[4,len],[4,offset],[2,0])],{type:'application/zip'})
}
