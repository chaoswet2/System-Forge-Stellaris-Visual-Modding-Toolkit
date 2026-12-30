const nativeMap=data;
let incoming=null,atlasUndo=[];
function readScenario(txt){
 if(typeof txt!=='string'||!txt.includes('static_galaxy_scenario'))throw Error('Choose a Paint a Galaxy scenario TXT.');
 const blocks=[],lanes=[],stack=[],lex=/"(?:[^"\\]|\\.)*"|#[^\n]*|[{}=]|[^\s{}="#]+/g;
 let token,prev='',prev2='',count=0,mapName='';
 while((token=lex.exec(txt))){
  const v=token[0];if(v[0]==='#')continue;
  const here=stack.at(-1),key=prev==='='?prev2:'';
  if(v==='{'){
   if(!here&&key==='static_galaxy_scenario')count++;
   const node={key,at:token.index,fields:new Map(),children:new Map()};
   if(here)here.children.set(key,node);
   stack.push(node);
  }else if(v==='}'){
   if(!here)throw Error('Unexpected closing brace in the map.');
   stack.pop();here.end=token.index;
   if(stack.at(-1)?.key==='static_galaxy_scenario'){
    const f=here.fields;
    if(here.key==='system'){
     const p=here.children.get('position')?.fields;
     if(!p||!f.has('id'))throw Error('System without position or ID.');
     const w=here.children.get('spawn_weight');
     blocks.push({weight:w?{block:true,at:w.at,end:w.end}:here.scalarWeight,id:Number(f.get('id')),coordinate:{x:500-Number(p.get('x')),y:500+Number(p.get('y'))},name:f.get('name')||null,initializer:f.get('initializer')||null,spawn_type:here.children.has('spawn_weight')?'enabled':'disabled',locked:here.children.has('effect')||here.children.has('spawn_weight')||f.has('spawn_weight'),end:here.end,effect:here.children.get('effect')?.end})
    }else if(here.key==='add_hyperlane')lanes.push({a:Number(f.get('from')),b:Number(f.get('to'))});
   }
   if(here.key==='static_galaxy_scenario')mapName=here.fields.get('name')||'Imported galaxy'
  }else if(here&&key){
   here.fields.set(key,v.replace(/^"|"$/g,''));
   if(key==='spawn_weight')here.scalarWeight={block:false,at:token.index,end:lex.lastIndex}
  }
  prev2=prev;prev=v
 }
 if(stack.length||count!==1||!blocks.length)throw Error('The TXT must contain one complete static galaxy scenario.');
 return {name:mapName,solar_systems:blocks,hyperlanes:lanes}
}
function verifyGalaxy(m){
 if(!m||!Array.isArray(m.solar_systems)||!m.solar_systems.length||m.solar_systems.length>20000)throw Error('Select a Paint a Galaxy map with 1–20,000 stars.');
 const seen=new Set();
 for(const s of m.solar_systems){
  if(!Number.isSafeInteger(s.id)||s.id<0||seen.has(s.id)||![s.coordinate?.x,s.coordinate?.y].every(x=>Number.isFinite(x)&&Math.abs(x)<100000)||[s.name,s.initializer].some(x=>x!=null&&typeof x!=='string'))throw Error('Check star IDs, coordinates and names.');
  seen.add(s.id)
 }
 for(const list of [m.hyperlanes||[],m.wormholes||[]])if(!Array.isArray(list)||list.some(e=>!seen.has(e.a)||!seen.has(e.b)))throw Error('A connection references a missing star.');
 if(m.name!=null&&typeof m.name!=='string')throw Error('Check the map name.')
}
function sameChart(a,b){
 if(a.solar_systems.length!==b.solar_systems.length)return false;
 const other=new Map(b.solar_systems.map(s=>[s.id,s]));
 const edges=m=>(m.hyperlanes||[]).map(e=>[Math.min(e.a,e.b),Math.max(e.a,e.b)].join('_')).sort().join('/');
 return a.solar_systems.every(s=>{
  const t=other.get(s.id);
  return t&&Math.abs(t.coordinate.x-s.coordinate.x)<=1&&Math.abs(t.coordinate.y-s.coordinate.y)<=1&&(!s.initializer||s.initializer===t.initializer)
 })&&edges(a)===edges(b)
}
function atlasBuild(json,txt,custom){
 const ext=!!(json||txt),parsed=txt?readScenario(txt):null;
 if(parsed)verifyGalaxy(parsed);
 if(json)verifyGalaxy(json);
 if(parsed&&json&&!sameChart(json,parsed))throw Error('The JSON and TXT have different stars, positions, initializers or hyperlanes. Choose exports from the same map.');
 const map=json||parsed||nativeMap.map,ss=map.solar_systems,N=ss.length;
 const byID=new Map((parsed?.solar_systems||[]).map(s=>[s.id,s]));
 const protectedIDs=new Set((map.wormholes||[]).flatMap(e=>[e.a,e.b]));
 for(const p of map.fallen_empire_zones||[])for(const v of [p.origin,...(p.connections||[])])protectedIDs.add(v);
 const eligible=ext?ss.map((s,i)=>i).filter(i=>{
  const s=ss[i],block=byID.get(s.id);
  return ![s,block].some(v=>v&&(v.name||v.locked||v.initializer||v.spawn_type&&v.spawn_type!=='disabled'))&&!protectedIDs.has(s.id)
 }):nativeMap.eligible;
 const reg=custom?.reg??(ext?Array(N).fill(0):nativeMap.reg.slice()),regions=custom?.regions??(ext?['Unassigned']:nativeMap.regions.slice()),keys=custom?.keys??(ext?['unassigned']:nativeMap.keys.slice());
 if(!Array.isArray(reg)||!Array.isArray(regions)||!Array.isArray(keys)||reg.length!==N||regions.length<1||regions.length>200||keys.length!==regions.length||regions.some(n=>typeof n!=='string'||!n.trim()||n.length>100)||keys.some(n=>typeof n!=='string'||!/^[a-z0-9_]+$/.test(n))||new Set(keys).size!==keys.length||reg.some(i=>!Number.isInteger(i)||i<0||i>=regions.length))throw Error('Invalid region list.');
 return {map,txt:ext?txt:nativeMap.txt,json:json||null,ext,byID,eligible,reg,regions,keys,pins:ext?[]:nativeMap.pins.map(p=>({...p,region:reg[p.id]})),slotOf:new Map(ss.map((s,i)=>[s.id,i]))}
}
function useAtlas(m){
 data=m;stars=m.map.solar_systems;original=m.pins;allowed=new Set(m.eligible);pins=original.map(x=>({...x}));atlasUndo=[]
}
function packAtlas(){
 if(data.loose)return {loose:true};
 return {json:data.json||null,txt:data.ext?data.txt:null,reg:data.reg,regions:data.regions,keys:data.keys}
}
function prepareAtlas(m){
 const free=new Set(m.eligible);
 if(free.size<systems.length)throw Error('This map has only '+free.size+' open positions for '+systems.length+' designs. Reserved and named stars are protected.');
 const spots=systems.map(s=>{
  if(m.map.solar_systems.some(t=>t.initializer===s.key||t.name?.toLowerCase()===s.name.toLowerCase()))throw Error(s.name+' already exists on the map. Use the original map or rename your design and its initializer.');
  const old=stars[s.id]?.id,idx=m.slotOf.get(old);
  if(free.has(idx)){free.delete(idx);return idx}return null
 });
 return spots.map(x=>{if(x!==null)return x;const v=free.values().next().value;free.delete(v);return v})
}
function applyAtlas(m,spots){
 useAtlas(m);systems.forEach((s,i)=>{s.id=spots[i];s.region=m.reg[s.id]});primitiveSol=false
}
function importScenario(){
 if(!data.txt)throw Error('To export a playable map, attach the original Paint a Galaxy scenario TXT in Galaxy. Your JSON and placements can already be saved.');
 const edit=[],assigned=new Map(mapDesigns().map(s=>[s.id,s]));
 stars.forEach((s,i)=>{
  const b=data.byID.get(s.id),a=assigned.get(i),r=data.reg[i],flag=r?'set_star_flag = shcos_region_'+data.keys[r]:'';
  if(!a&&!flag)return;
  let fields=a?' name = "'+a.name+'" initializer = '+a.key+' ':'';
  const fx=(a?'set_star_flag = painted_galaxy_custom_initializer ':'')+flag;
  if(b.effect!=null)edit.push([b.effect,' '+fx+' ']);else fields+=' effect = { '+fx+' } ';
  if(fields)edit.push([b.end,fields])
 });
 let end=data.txt.length,parts=[];
 for(const [at,v] of edit.sort((a,b)=>b[0]-a[0])){parts.push(data.txt.slice(at,end),v);end=at}
 parts.push(data.txt.slice(0,end));return parts.reverse().join('')
}
function regionCSV(){
 const placed=new Map(mapDesigns().map(s=>[s.id,s.name])),seat=playerSeat();if(seat)placed.set(seat.id,seat.name+' (player start)');
 return 'Paint ID,Region,Flag,Design\n'+stars.map((s,i)=>[s.id,'"'+data.regions[data.reg[i]].replaceAll('"','""')+'"',data.ext&&!data.reg[i]?'':'shcos_region_'+data.keys[data.reg[i]],placed.get(i)||''].join(',')).join('\n')
}
function mapPayload(){
 if(data.loose)throw Error('Attach a map first.');if(!data.json&&data.ext)throw Error('This map was loaded from TXT alone. Add the original JSON for Paint a Galaxy export.');
 const m=clone(data.map);
 for(const p of [...original,...mapDesigns()])Object.assign(m.solar_systems[p.id],{name:p.name,initializer:p.key});
 if(primitiveSol&&!data.ext){const sol=m.solar_systems.find(s=>s.name==='Sol'&&s.initializer==='sol_system_initializer');if(sol)sol.initializer='pre_ftl_init_sol'}
 return namedMapJSON(playerMapJSON(JSON.stringify(m)))
}
function customMapFiles(out,root){
 out['Editor/Regions.csv']=regionCSV();
 if(!data.ext)return;
 const desc='version="0.8"\nname="System Forge - Imported Galaxy"\ntags={ "Galaxy Generation" }\nsupported_version="4.6.*"\n';
 out['sf_galaxy.mod']=desc+'path="mod/sf_galaxy"\n';
 out[root+'descriptor.mod']=desc;
 out[root+'map/setup_scenarios/sf_galaxy.txt']=reservePlayer(importScenario());
 if(data.json)out['Editor/Paint_a_Galaxy.json']=mapPayload();
 out['START_HERE.txt']='Install sf_galaxy.mod and sf_galaxy together in the Stellaris user mod directory. Enable Paint a Galaxy and the mods required by your original scenario and custom designs. Disable other copies of this scenario. Select the original scenario name when starting a new campaign. Reopen Editor/Forge_project.json to continue in System Forge.\n\nSources of referenced IDs\n'+used()+'\n'
}
function selectFreeRegion(s){
 if(!choices(s).length){s.region=data.regions.findIndex((r,i)=>choices({region:i}).length)}
 if(s.region<0)throw Error('No empty positions left on this map.')
}
