const media=()=>[...(tales.media||[]),...artMedia()];
const textureOK=x=>typeof x==='string'&&/^gfx\/(?:[\w .()+-]+\/)*[\w .()+-]+\.(?:dds|png|tga)$/i.test(x)&&!x.includes('..');
function verifyMedia(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||!['sprite','texture','tech','tradition','job'].includes(r.type)||typeof r.source!=='string'||typeof r.id!=='string'||(r.type==='texture'?!textureOK(r.id):!idOK.test(r.id))||r.path&&!textureOK(r.path)))throw Error('Invalid scanned graphics or definition index.')
}
function spriteRows(text){
 const result=[],stack=[],tokens=text.replace(/^\uFEFF/,'').match(/"(?:\\.|[^"\\])*"|#[^\n]*|[{}=]|[^\s{}="#]+/g)||[];
 let prev='',before='';
 for(const v of tokens){
  if(v.startsWith('#'))continue;
  const key=prev==='='?before.toLowerCase():'';
  if(v==='{')stack.push({kind:key});
  else if(v==='}'){
   const r=stack.pop();
   if(r&&/spritetype$/.test(r.kind)&&r.name&&idOK.test(r.name))result.push({type:'sprite',id:r.name,path:textureOK(r.texturefile)?r.texturefile:''})
  }else if(stack.length&&['name','texturefile'].includes(key))stack.at(-1)[key]=v.replace(/^"|"$/g,'').replace(/\\+/g,'/');
  before=prev;prev=v
 }
 return result
}
async function scanAssets(files){
 const result=new Map((tales.media||[]).map(r=>[r.type+'|'+r.source+'|'+r.id,r]));let n=0;
 for(const f of files){
  const p=(f.webkitRelativePath||f.name).replaceAll('\\','/'),source=p.split('/')[0];
  const add=r=>{result.set(r.type+'|'+source+'|'+r.id,{...r,source});n++};
  if(/\.gfx$/i.test(p))for(const r of spriteRows(await f.text()))add(r);
  const texture=p.match(/(?:^|\/)(gfx\/.*\.(?:dds|png|tga))$/i)?.[1];
  if(textureOK(texture))add({type:'texture',id:texture});
  const m=p.match(/(?:^|\/)common(?: [^/]+)?\/(technology|traditions|tradition_categories|pop_jobs)\/[^/]+\.txt$/i);
  if(m)for(const id of scan(await f.text()))add({type:m[1].toLowerCase()==='technology'?'tech':m[1].toLowerCase()==='pop_jobs'?'job':'tradition',id})
 }
 if(n)tales.media=[...result.values()];
 return n
}
function pictureID(v){return v.startsWith('GFX_')?v:'GFX_evt_'+v}
function pics(){return [...new Set([...makerPics,...media().filter(r=>r.type==='sprite'&&r.id.startsWith('GFX_')&&(/^GFX_(evt_|event_|origin_)/i.test(r.id)||/event_pictures/i.test(r.path||''))).map(r=>r.id.startsWith('GFX_evt_')?r.id.slice(8):r.id)])]}
function textureList(){
 const rows=new Map();
 for(const r of media()){
  const id=r.type==='texture'?r.id:r.path;
  if(id&&textureOK(id))rows.set(id,{id,source:r.source})
 }
 return [...rows.values()]
}
function artOptions(k){
 const roots={mods:'planet_modifiers',traits:'traits',civics:'governments/civics',origins:'origins'};
 const rows=k==='mods'?makerIcons:icons14[k];
 return [...rows.map(x=>[x,friendly(x)]),...textureList().filter(r=>r.id.toLowerCase().includes('/icons/'+roots[k]+'/')).map(r=>[r.id,r.id.split('/').pop()+' · '+r.source])]
}
function iconOK(k,v){return (k==='mods'?makerIcons:icons14[k]).includes(v)||textureOK(v)&&artOptions(k).some(([x])=>x===v)}
function techIcons(){
 return [...new Set(['tech_basic_science_lab_1','tech_space_exploration','tech_colonization_1','tech_power_plant_1','tech_mining_1',...textureList().filter(r=>/\/icons\/technologies\/\w+\.dds$/i.test(r.id)).map(r=>r.id.split('/').pop().slice(0,-4))])]
}
const branches={physics:['computing','field_manipulation','particles'],society:['biology','statecraft','new_worlds','military_theory','psionics','archaeostudies'],engineering:['materials','industry','voidcraft','propulsion']};
const shapes={tree_12_11:[0,0,1,1,2],tree_11_111:[0,1,0,3,4]};
const researchKind=d=>d.kind==='tech'||d.kind==='trees';
const nodes15=d=>d.kind==='trees'?d.nodes:[d];
function validateScience(d){
 const int=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h;
 const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s);
 if(!valid(d.desc,3500))throw Error('Write a description.');
 if(d.kind==='tech'){
  if(!Object.hasOwn(branches,d.area)||!branches[d.area].includes(d.category)||!int(d.cost,1,1000000000)||!int(d.tier,1,5)||!int(d.weight,1,100000)||!techIcons().includes(d.icon))throw Error('Check area, category, icon, tier (1–5), cost and draw weight.');
  if(!Array.isArray(d.requires)||new Set(d.requires).size!==d.requires.length||d.requires.some(id=>typeof id!=='string'||!idOK.test(id)||id===gameKey(d)))throw Error('Use distinct prerequisite IDs. A technology cannot require itself.')
 }else if(!Object.hasOwn(shapes,d.shape)||!Array.isArray(d.nodes)||d.nodes.length!==7||typeof d.perk!=='boolean'||d.nodes.some(x=>!valid(x.name,100)||!valid(x.desc,1800)))throw Error('Fill in all seven names and descriptions, including adoption and completion.');
 for(const item of nodes15(d)){
  if(!Array.isArray(item.stats)||new Set(item.stats.map(x=>x.key)).size!==item.stats.length||item.stats.some(x=>!Object.hasOwn(countryEffects,x.key)||!int(x.value,-10000,10000)||!x.value))throw Error('Choose unique effects and nonzero whole amounts from −10,000 to 10,000.')
 }
}
function techGraph(list){
 const byId=new Map(list.filter(d=>d.kind==='tech').map(d=>[gameKey(d),d])),open=new Set(),done=new Set();
 function visit(id){
  if(!byId.has(id)||done.has(id))return;
  if(open.has(id))throw Error('Circular prerequisites involving '+byId.get(id).name+'.');
  open.add(id);byId.get(id).requires.forEach(visit);open.delete(id);done.add(id)
 }
 byId.forEach((v,k)=>visit(k))
}
function techRefs(id){return designs().filter(d=>d.requires?.includes(id)||d.techID===id)}
function scienceCode(d,loc={}){
 const id=gameKey(d);loc[id]=d.name;loc[id+'_desc']=d.desc;
 const mods=(item,perk=false)=>{
  const rows=item.stats.map(x=>'        '+x.key+' = '+(x.key.endsWith('_add')?x.value:x.value/100));
  if(perk)rows.push('        ascension_perks_add = 1');
  return rows.length?['    modifier = {',...rows,'    }']:[]
 };
 if(d.kind==='tech')return {technology:[id+' = {','    area = '+d.area,'    category = { '+d.category+' }','    cost = '+d.cost,'    tier = '+d.tier,...(d.rare?['    is_rare = yes']:[]),'    weight = '+d.weight,'    icon = '+d.icon,...(d.requires.length?['    prerequisites = { '+d.requires.join(' ')+' }']:[]),...mods(d),'}'].join('\n')};
 const keys=d.nodes.map((a,i)=>'tr_'+designPrefix()+'_'+d.key+'_'+(i===0?'adopt':i===6?'finish':i));
 const traditions=d.nodes.map((node,i)=>{
  const key=keys[i],parent=shapes[d.shape][i-1];loc[key]=node.name;loc[key+'_desc']=node.desc;
  return [key+' = {',...(parent?['    possible = { has_tradition = '+keys[parent]+' }']:[]),...mods(node,i===6&&d.perk),'}'].join('\n')
 }).join('\n\n');
 return {tradition_categories:[id+' = {','    desc = { trigger = { always = yes } text = '+id+'_desc }','    tree_template = "'+d.shape+'"','    adoption_bonus = '+keys[0],'    finish_bonus = '+keys[6],'    traditions = { '+keys.slice(1,6).join(' ')+' }','    ai_weight = { factor = 10 }','}'].join('\n'),traditions}
}
