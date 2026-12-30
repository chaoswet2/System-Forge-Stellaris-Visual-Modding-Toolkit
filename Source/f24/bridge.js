// SPDX-License-Identifier: GPL-3.0-only
function path24(path){
 if(typeof path!=='string'||path.length>800||/[\\:*?"<>|\x00-\x1f]/.test(path)||path.split('/').some(s=>!s||/[. ]$/.test(s)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)))throw Error('Unsafe or unsupported file path — '+path);
 return path
}
const rel24=f=>(f.webkitRelativePath||f.name).replaceAll('\\','/').replace(/^[^/]+\//,'');
const title24=(src,key)=>src.match(new RegExp('^\\s*'+key+'\\s*=\\s*"([^"\\r\\n]+)"','mi'))?.[1]||'';
const depNames24=s=>[...s.matchAll(/^\s*dependencies\s*=\s*\{([^}]*)\}/gmi)].flatMap(x=>[...x[1].matchAll(/"([^"\n\r]+)"/g)].map(y=>y[1]));
const textFile24=p=>/\.(txt|gui|gfx|asset|mod|yml|yaml|csv|json|lua|shader|settings|xml|fxh|log|md)$/i.test(p);
function cleanName24(value){return String(value).replace(/[\x00-\x1f"\\]/g,' ').trim().slice(0,170)}
function indexScript24(src,path){
 const defs=[],stack=[];
 const tokens=[...src.matchAll(/"(?:[^"\\]|\\.)*"|#[^\n]*|[{}=]|[^\s{}="#]+/g)].filter(m=>m[0][0]!=='#');
 const val=i=>tokens[i]?.[0].replace(/^"|"$/g,'');
 let name='';
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i][0];
  if(t==='{'){if(!stack.length)name=val(i-1)==='='?val(i-2):'';stack.push(i)}
  else if(t==='}'){stack.pop();if(!stack.length&&name&&/^[\w.:-]+$/.test(name)&&!['spriteTypes','guiTypes','namespace','on_game_start_country'].includes(name))defs.push(name)}
  else if(stack.length===1&&val(i+1)==='='&&((t==='id'&&name?.endsWith('_event'))||(t==='key'&&(name==='special_project'||name?.includes('component_')))))name=val(i+2)
 }
 return defs
}
async function index24(files,mode){
 const key=(files[0]?.webkitRelativePath||'Mod').split('/')[0],desc=files.find(f=>rel24(f)==='descriptor.mod');
 const name=mode==='game'?'Stellaris':cleanName24((desc?title24(await desc.text(),'name'):'')||key);
 const paths=[],ids=[];
 for(const f of files){
  const p=rel24(f);if(!/^(common|interface|events|gfx|map|localisation|sound)\//i.test(p))continue;
  paths.push(p);
  if(mode!=='game'&&/^(common|events)\/.*\.txt$/i.test(p)&&!(f.size>8e6)){
   const category=p.startsWith('events/')?'events':p.split('/').slice(0,-1).join('/');
   for(const id of indexScript24(await f.text(),p))ids.push(category+'|'+id)
  }
 }
 return {key,name,mode,paths,ids}
}
function validFiles24(){
 const rows=tales.imported24?.files||[],seen=new Set();
 if(!Array.isArray(rows))throw Error('Invalid imported file manifest.');
 for(const r of rows){
  const p=path24(r.path).toLowerCase();
  if(seen.has(p))throw Error('Duplicate file '+p);
  seen.add(p);
  if(typeof r.text!=='string'&&typeof r.bytes!=='string')throw Error('Cannot read '+p)
 }
 return rows
}
async function import24(files){
 if(!files.length)return;
 const desc=files.find(f=>rel24(f)==='descriptor.mod');
 if(!desc&&!files.some(f=>/^(common|events|interface|gfx|localisation)\//i.test(rel24(f))))throw Error('Choose a single mod folder containing descriptor.mod or game content.');
 if(files.some(f=>/^common\/defines\/00_defines\.txt$/i.test(rel24(f)))&&!desc)throw Error('Use Dependencies → Scan game folder for your Stellaris installation.');
 const picked=files.filter(f=>!/(^|\/)\.[^/]+|(^|\/)(node_modules|__MACOSX|__pycache__)(\/|$)|\.(exe|com|bat|cmd|ps1|dll|so|lnk|sh)$/i.test(rel24(f)));
 if(picked.length>60000||picked.reduce((n,f)=>n+f.size,0)>96*1024*1024)throw Error('This build edits up to 96 MiB or 60,000 files. Scan a larger mod as a dependency.');
 const title=cleanName24(desc?title24(await desc.text(),'name'):'')||files[0].webkitRelativePath.split('/')[0];
 const copyName=cleanName24(title).slice(0,64)+' - Edited';
 const meta=metaFor(copyName);meta.folder=folderFrom(title).slice(0,32)+'_edited';
 const rows=[];
 for(const f of picked){
  const path=path24(rel24(f)),buf=new Uint8Array(await f.arrayBuffer());
  if(textFile24(path)){
   try{const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buf);if(!text.includes('\0')){rows.push({path,text});continue}}catch{}
  }
  rows.push({path,bytes:encodeArt(buf)})
 }
 if(!rows.length)throw Error('No editable mod files found.');
 const rootName=files[0].webkitRelativePath.split('/')[0];
 if(rootName.toLowerCase()===meta.folder.toLowerCase())meta.folder+='_copy';
 const before=saved();
 try{
  resetDesigns(meta);tales.imported24={title,rootName,files:rows};validFiles24();
  if(picked.some(f=>/^(common|events|gfx|interface)\//i.test(rel24(f))))await ingest(picked,'self');
  tales.deps24=depNames24(rows.find(r=>r.path==='descriptor.mod')?.text||'');
  checkAll()
 }catch(err){restore(before,true);throw err}
}
function binary24(str){const raw=atob(str),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes}
function merge24(out,root,folder){
 if(tales.imported24?.rootName?.toLowerCase()===folder.toLowerCase())throw Error('Pick a project folder ID different from the original mod folder.');
 const paths=new Map(Object.keys(out).map(p=>[p.toLowerCase(),p]));
 let descriptor=out[root+'descriptor.mod'];
 for(const r of validFiles24()){
  const full=root+r.path;
  if(r.path.toLowerCase()==='descriptor.mod'){
   if(r.text===undefined)throw Error('Convert descriptor.mod to UTF-8 before importing.');
   const extra=r.text.replace(/^\uFEFF/,'').replace(/^\s*(?:path|archive|name|version|supported_version|remote_file_id|picture)\s*=\s*(?:"[^"\r\n]*"|[^\r\n]*)/gmi,'').replace(/^\s*dependencies\s*=\s*\{[^}]*\}/gmi,'');
   if(/^\s*tags\s*=/mi.test(extra))descriptor=descriptor.replace(/^tags=.*$/m,'');
   descriptor+=extra.trim()+'\n';continue
  }
  const old=paths.get(full.toLowerCase());
  if(old){
   if(old===full&&/interface\/resource_groups\/(topbar|sectors)_other_resource_groups\.txt$/i.test(r.path)&&typeof r.text==='string'){
    const top=r.path.includes('topbar_'),re=top?/(name\s*=\s*"?RARE_RESOURCES"?[\s\S]*?\bresources\s*=\s*\{)([^}]*)(\})/:/(sectors_others_group\s*=\s*\{[\s\S]*?\bresources\s*=\s*\{)([^}]*)(\})/;
    if(!re.test(r.text))throw Error('Cannot safely merge '+r.path+'. Use the external UI option in Resources.');
    out[full]=r.text.replace(re,(_,a,b,c)=>a+b+autoResources().map(gameKey).filter(id=>!strip(b).split(/\s+/).includes(id)).map(id=>'\n\t\t'+id).join('')+'\n'+c);continue
   }
   throw Error('Generated file would overwrite '+r.path+'. Change the project folder ID or rename the imported file.')
  }
  out[full]=typeof r.text==='string'?r.text:binary24(r.bytes)
 }
 exportUI241(out,root);
 const deps=[...new Set((tales.deps24||[]).map(cleanName24).filter(Boolean))];
 if(deps.length)descriptor+='dependencies = {\n'+deps.map(x=>'    "'+x+'"').join('\n')+'\n}\n';
 out[root+'descriptor.mod']=descriptor;
 out[folder+'.mod']=descriptor+'path="mod/'+folder+'"\n';
 if(tales.imported24)out['START_HERE.txt']+='\nEdited copy. Disable the original mod before testing. Review permissions before sharing externally.\n'
}
function conflicts24(){
 const seen=new Map(),rows=[];
 for(const a of tales.scans24||[]){
  if(a.mode==='game')continue;
  for(const name of [...a.paths.map(x=>x.toLowerCase()),...a.ids]){
   if(seen.has(name)&&seen.get(name)!==a.key)rows.push(name+' · '+seen.get(name)+' / '+a.key);
   seen.set(name,a.key)
  }
 }
 return rows
}
function hints24(){
 const ids=new Set(((JSON.stringify([systems,designs(),tales.events,tales.sites,creations])+" "+(tales.imported24?.files||[]).filter(r=>r.text&&/\.txt$/i.test(r.path)).map(r=>r.text).join(" ")).match(/[\w.:-]+/g)||[]));
 return (tales.scans24||[]).filter(s=>s.mode==='mod').map(s=>({...s,used:[...new Set(s.ids.map(v=>v.split('|').at(-1)).filter(v=>v.length>4&&ids.has(v)))]}))
}
function audit24(add){
 if(ownKind('ethics').length&&!tales.ethicLayout241&&!tales.imported24?.files?.some(x=>x.path===layoutPath241))add('Warning','Ethic selection','Load customize_species_editors.gui in Dependencies for empire creation buttons.','links24');
 if(ownKind('ethics').length>4)add('Warning','Ethic selection','Only the first four missing buttons fit the automatic layout. Provide a custom interface for more.','links24');
 if(tales.olderMap24&&!data.ext&&!data.loose)add('Warning','Older bundled map','The built-in map changed in 0.24. Review coordinates and empire starts. Import the original scenario to use its geometry.','galaxy');
 if(tales.imported24)add('Info','Editable copy','Source files are included in the exported mod. Review the changes and disable the original mod when testing.','files24',0);
 for(const d of ownKind('projects').concat(ownKind('relics')))if(!tales.events.some(e=>e.choices.some(t=>t.projectAction===gameKey(d))))add('Warning',d.name,'No event choice grants this definition. Link it in Events or launch it with your own script.',d.kind,d);

 for(const a of tales.scans24||[])if(a.mode==='mod')for(const [i,r] of (tales.imported24?.files||[]).entries())if(r.path==='descriptor.mod'&&!(tales.deps24||[]).includes(a.name)&&depNames24(r.text||'').includes(a.name))add('Info',a.name,'A dependency from the original descriptor is currently omitted.','links24');
 for(const x of conflicts24().slice(0,50))add('Warning','Possible override',x,'links24');
 for(const s of hints24())if(s.used.length&&!(tales.deps24||[]).includes(s.name))add('Warning',s.name,'Possible dependency · '+s.used.slice(0,4).join(', '),'links24');
 const seen=new Map(),all=new Set(designs().map(gameKey));
 for(const [i,r] of (tales.imported24?.files||[]).entries()){
  if(!r.text)continue;
  if(/\.(txt|gui|gfx|asset)$/i.test(r.path)&&!balanced(r.text))add('Error',r.path,'Unmatched braces or quotation marks.','files24',i);
  if(!/^(common|events)\/.*\.txt$/i.test(r.path))continue;
  for(const id of indexScript24(r.text,r.path)){
   const key=r.path.split('/').slice(0,-1).join('/')+'|'+id;
   if(seen.has(key)||all.has(id))add('Warning',id,'Also defined in '+(seen.get(key)||'the visual editor')+'. Review the override.','files24',i);
   seen.set(key,r.path)
  }
 }
 for(const e of tales.events)for(const t of e.choices)if(t.projectAction&&!linkedAction24(t.projectAction))add('Error',e.name,'Select an existing relic, situation or special project.','events',e);
 for(const d of designs())if(schema24(d.kind))add('Info',d.name,'Experimental editor. Check the script and test in a new game.',d.kind,d)
}
function log24(text){
 const items=new Map(),keys=[];
 for(const d of designs())keys.push([gameKey(d),d.kind,d]);
 for(const s of systems)keys.push([s.key,'systems',s]);
 for(const [kind,rows] of Object.entries({events:tales.events,sites:tales.sites,mods:creations.mods,anomalies:creations.anomalies}))for(const d of rows)keys.push([scopedToken(d.id),kind,d]);
 for(const d of tales.events)keys.push([scopeText(taleID(d)),'events',d]);
 keys.sort((a,b)=>b[0].length-a[0].length);
 for(const raw of text.split(/\r?\n(?=\[)/)){
  const line=raw.replace(/^\[[\d:.\- ]+\]/,'').trim();if(!line)continue;
  if(items.has(line)){items.get(line).n++;continue}
  const link=keys.find(([id])=>line.includes(id));
  const file=(tales.imported24?.files||[]).findIndex(r=>line.replaceAll('\\','/').includes(r.path));
  let tip='Check the named file and line in your playset.';
  for(const [re,msg] of [[/missing zone slots/i,'Re-export the district with a zone slot before playing.'],[/invalid initializer/i,'Re-select a valid starting system in empire creation and save the empire.'],[/locali[sz]/i,'Check the translation key in the selected language.'],[/texture|icon|picture/i,'Check artwork paths and the icon assignment.'],[/token|unexpected/i,'Inspect the script around the reported line.'],[/name list/i,'Check the name pools and fallback names.']])if(re.test(line)){tip=msg;break}
  items.set(line,{line,link,file,tip,n:1})
 }
 return [...items.values()].sort((a,b)=>Number(!!b.link||b.file>=0)-Number(!!a.link||a.file>=0))
}

// The game reads icons from the resource directories and buttons from a fixed GUI layout.
const layoutPath241='interface/customize_species_editors.gui';
function layout241(text,ids){
 const start=text.search(/name\s*=\s*"empire_ethics_and_government_editor"/);
 const at=text.slice(start).search(/buttonType\s*=\s*\{\s*name\s*=\s*"ethic_militarist"/i);
 if(start<0||at<0)throw Error('No matching vanilla ethics panel. Use a Stellaris 4.6 empire designer layout.');
 const slots=[[16,93],[16,210],[210,93],[210,210]];
 const extra=ids.filter(id=>!text.includes('"'+id+'"')).slice(0,4).map((id,i)=>{
  const [x,y]=slots[i];
  return 'buttonType = {\n                name = "'+id+'"\n                spriteType = "GFX_'+id+'"\n                position = { x = '+x+' y = '+y+' }\n                clicksound = interface\n            }\n            '
 }).join('');
 return text.slice(0,start+at)+extra+text.slice(start+at)
}
function badge241(n,color){
 const data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=Math.hypot(u,v);
  if(r>.96)continue;
  const star=Math.sqrt(Math.abs(u))+Math.sqrt(Math.abs(v))<.86;
  const c=star?[250,255,242]:r>.83||Math.abs(r-.54)<.04?color:color.map(z=>Math.round(z*(.20+.12*(1-v))));
  data.set([...c,255],(y*n+x)*4)
 }
 return makeDDS({w:n,h:n,pixels:encodeArt(data)})
}
function exportUI241(out,root){
 const ids=ownKind('ethics').map(gameKey),gfx=[];
 const add=(name,path)=>gfx.push('    spriteType = { name = "GFX_'+name+'" texturefile = "'+path+'" }');
 const icon=(name,dir,size,color)=>{
  const path='gfx/interface/icons/'+dir+'/'+name+'.dds';
  if(!out[root+path])out[root+path]=badge241(size,color);
  add(name,path);return path
 };
 for(const id of ids){
  const path=icon(id,'ethics',32,[92,234,232]);
  add('ethics_'+id.slice(6),path);add('text_'+id,path)
 }
 if(ids.length){
  const path=root+layoutPath241,base=out[path]??tales.ethicLayout241;
  if(base)out[path]=layout241(base,ids)
 }
 for(const d of ownKind('authorities'))icon(gameKey(d),'governments/authorities',64,[96,180,228]);
 for(const d of [...ownKind('perks'),...ownKind('crises')])icon((d.kind==='crises'?'ap_':'')+gameKey(d),'ascension_perks',52,d.kind==='crises'?[255,111,92]:[244,193,96]);
 for(const d of ownKind('megas'))for(const suffix of ['','_site'])add(gameKey(d)+suffix+'_outliner_icon','gfx/interface/icons/megastructures/dyson_sphere.dds');
 if(gfx.length){
  const path=root+'interface/'+designPrefix()+'_forge_ui.gfx';
  if(out[path])throw Error('Generated interface filename conflicts with an imported file.');
  out[path]='spriteTypes = {\n'+gfx.join('\n')+'\n}\n'
 }
}
