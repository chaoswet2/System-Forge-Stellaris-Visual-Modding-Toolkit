let projectInfo=null;
function folderFrom(title){
 let part=title.trim().toLowerCase().replaceAll('ß','ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40).replace(/_+$/,'');
 if(!part)part='project_'+Array.from(title.trim()).slice(0,6).map(c=>c.codePointAt(0).toString(36)).join('');
 if(!/^[a-z]/.test(part)||blockedFolder(part))part='mod_'+part;
 return part.slice(0,44)
}
function blockedFolder(k){return /^(?:con|nul|prn|aux|com[0-9]|lpt[0-9]|editor|common|mod|events|localisation|map|shcos_regions|sf_galaxy|shcos_stories)$/i.test(k)}
function metaFor(title='Untitled project'){return {title,folder:folderFrom(title),version:'1.0.0',author:'',description:'',scenario:''}}
function verifyMeta(m){
 if(!m||typeof m!=='object')throw Error('Missing project information.');
 for(const [k,n] of [['title',80],['scenario',90],['author',80],['description',1200]]){
  if(typeof m[k]!=='string'||m[k].length>n||k!=='description'&&/["\\\x00-\x1f]/.test(m[k]))throw Error('Check the '+k+'. Use plain text without quotes or backslashes.')
 }
 if(!m.title.trim())throw Error('Enter a project name.');
 if(typeof m.folder!=='string'||!/^[a-z][a-z0-9_]{0,43}$/.test(m.folder)||blockedFolder(m.folder))throw Error('Choose a unique folder ID, starting with a lowercase letter. Use up to 44 letters, digits or underscores.');
 if(typeof m.version!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._+-]{0,23}$/.test(m.version))throw Error('Use a version like 1.0.0 or 0.3-beta.');
 return m
}
function looseAtlas(){return {loose:true,ext:false,map:{name:'No galaxy attached',solar_systems:[],hyperlanes:[]},reg:[],keys:['library'],regions:['System library'],eligible:[],pins:[],slotOf:new Map(),byID:new Map()}}
function resetDesigns(m,bundled=false){
 verifyMeta(m);
 const next=bundled?atlasBuild(null,null):looseAtlas();
 projectInfo=clone(m);useAtlas(next);systems=[];idx=0;selection=[];sources=[];cat=clone(vanilla);tales=blankTales();creations={mods:[],anomalies:[],next:1};primitiveSol=false;incoming=null;updateLibrary()
}
function detachAtlas(){useAtlas(looseAtlas());systems.forEach(s=>{s.region=0;s.id=null});primitiveSol=false;incoming=null;updateLibrary()}
function projectTitle(){return projectInfo?.title||(data.ext?data.map.name:'Regional galaxy')||'Imported project'}
function scenarioTitle(){return projectInfo?.scenario.trim()||projectTitle()}
function projectFile(fallback,tail){return projectInfo?projectInfo.folder+tail:fallback}
function localKey(id){return projectInfo?projectInfo.folder+'_'+id:'shcos_'+id}
function testNamespace(){return projectInfo?projectInfo.folder+'_sfcheck':'sfcheck'}
function scopedToken(v){
 if(!projectInfo)return v;
 const n=projectInfo.folder;
 if(/_(NAME|DESC)$/.test(v)&&systems.some(s=>s.key===v.slice(0,-5)))return scopedToken(v.slice(0,-5))+v.slice(-5);
 if(/^(sfchronicle|sfdig|sfcheck|sfsetup|sfarrival|shcosforge)$/.test(v))return n+'_'+(v==='shcosforge'?'anomaly':v);
 if(/^sf_(can_fire_|seen_event_|role_|world_|discovery_)/.test(v))return n+'_'+v;
 if(/^d_shcos_forge_/.test(v))return 'd_'+n+'_'+v.slice(14);
 if(/^shcos_region_/.test(v))return n+'_region_'+v.slice(13);
 if(/^NAME_Forge_/.test(v))return 'NAME_'+n+'_'+v.slice(11);
 if(!data.ext&&!data.loose&&v.startsWith('NAME_Shcos'))return 'NAME_'+n+'_landmark_'+v.slice(10);
 const id=v.replace(/_desc$/,'');
 if(authored('mods',v)||authored('anomalies',v)||taleFind('sites',v)||authored('mods',id)||authored('anomalies',id)||taleFind('sites',id))return n+'_'+v;
 if(v.startsWith('shcos_')&&[...systems,...original].some(p=>v===p.key||v===p.key+'_system'))return n+'_'+v.slice(6);
 return v
}
function scopeText(txt){
 if(!projectInfo)return txt;
 return txt.replace(/\b(?:shcosforge|sfchronicle|sfdig|sfcheck|sfsetup|sfarrival|(?:shcos_|NAME_Shcos|NAME_Forge_|d_shcos_forge_|sf_|sfa_|sfm_|sfd_)\w+)\b/g,scopedToken)
}
function scopeLocale(txt){
 return txt.split('\n').map(l=>l.replace(/^(\s*[\w.]+)(?=:)/,s=>scopeText(s))).join('\n')
}
function mapWithTitle(txt){
 if(!projectInfo)return txt;
 const key=/static_galaxy_scenario\s*=\s*\{/;
 const mask=txt.replace(/"(?:\\.|[^"\\])*"|#[^\n]*/g,v=>' '.repeat(v.length));
 const hit=key.exec(mask);if(!hit)throw Error('Could not locate the scenario header.');
 const start=hit.index+hit[0].length;
 const lex=/"(?:\\.|[^"\\])*"|#[^\n]*|[{}=]|[^\s{}="#]+/g;lex.lastIndex=start;
 let depth=1,token,a='',b='';
 const title='"'+scenarioTitle()+'"';
 while((token=lex.exec(txt))){
  const v=token[0];if(v[0]==='#')continue;
  if(depth===1&&a==='name'&&b==='=')return txt.slice(0,token.index)+title+txt.slice(lex.lastIndex);
  if(v==='{')depth++;if(v==='}'&&!--depth)break;
  a=b;b=v
 }
 return txt.slice(0,start)+'\n    name = '+title+txt.slice(start)
}
function namedMapJSON(txt){
 if(!projectInfo)return txt;
 const map=JSON.parse(txt);map.name=scenarioTitle();
 for(const s of map.solar_systems)if(s.initializer)s.initializer=scopedToken(s.initializer);
 return JSON.stringify(map)
}
function genericPack(selected=systems){
 const out={},root='sf_base/',{script,loc,de}=buildDefs(selected),deposits=customDefs(loc,selected);
 addStoryFiles(out,root);addDesignFiles(out,root);addArrivals(out,root,selected);
 if(deposits)out[root+'common/deposits/shcos_forge_orbital.txt']=deposits;
 if(selected.length){
  out[root+'common/solar_system_initializers/shcos_forge.txt']=script;
  for(const l of ['english','german'])out[root+'localisation/'+l+'/shcos_forge_l_'+l+'.yml']='\uFEFFl_'+l+':\n'+Object.entries(l==='german'?{...loc,...de}:loc).map(([k,v])=>' '+k+':0 "'+v+'"\n').join('');
  out['Editor/Orbital_yields.txt']=selected.map(s=>s.name+'\n'+(yieldText(totals(s).values)||'No assigned deposits')).join('\n\n')
 }
 return out
}
function namedPack(raw,stories=false,startsOnly=false){
 if(!projectInfo&&!startsOnly)return raw;
 const selected=startsOnly?systems.filter(isStart):systems;
 const m=verifyMeta(projectInfo||metaFor('Forge')),map=!startsOnly&&!stories&&!data.loose;
 const folder=m.folder+(startsOnly?'_starts':stories?'_stories':''),root=folder+'/',title=m.title+(startsOnly?' - Starting Systems':stories?' - Stories':'');
 const tags=[...(uploads().length?['"Graphics"']:[]),...(map?['"Galaxy Generation"']:[]),...(!stories&&systems.length?['"Solar Systems"']:[]),...(!stories&&designs().length?['"Gameplay"']:[]),...(storyCount()?['"Events"']:[])];
 const descriptor='version="'+m.version+'"\nname="'+title+'"\ntags={ '+tags.join(' ')+' }\nsupported_version="4.6.*"\n';
 const out={[folder+'.mod']:descriptor+'path="mod/'+folder+'"\n',[root+'descriptor.mod']:descriptor};
 for(const [file,source] of Object.entries(raw)){
  if(file.endsWith('.mod')||file==='TESTING.txt'||file==='START_HERE.txt'||file.endsWith('/Forge_project.json'))continue;
  if(file.startsWith('Editor/')){
   if(file.endsWith('.json'))out['Editor/'+m.folder+'_map.json']=namedMapJSON(source);
   else out[file]=file.endsWith('Regions.csv')?scopeText(source):source;
   continue
  }
  let rel=file.slice(file.indexOf('/')+1),text=source;
  if(source instanceof Uint8Array){out[root+rel]=source;continue}
  if(rel.startsWith('map/setup_scenarios/')){
   rel='map/setup_scenarios/'+m.folder+'.txt';
   text=mapWithTitle(scopeText(source))
  }else{
   rel=rel.replace('/shcos_l_','/shcos_landmarks_l_').replace(/\/(?:shcos_forge_|shcos_)/g,'/'+m.folder+'_');
   if(rel.endsWith('/shcos_forge.txt')||rel.endsWith('/'+m.folder+'_forge.txt'))rel='common/solar_system_initializers/'+m.folder+'_systems.txt';
   text=rel.endsWith('.yml')?scopeLocale(source):scopeText(source)
  }
  if(file.endsWith('/shcos_forge.txt')&&!systems.length)continue;
  if(rel.endsWith('.yml')&&!text.trim().includes('\n'))continue;
  if(Object.hasOwn(out,root+rel))throw Error('Duplicate export path '+rel);
  out[root+rel]=text
 }
 const meta=[title,'Version '+m.version,m.author?'By '+m.author:'',m.description].filter(Boolean).join('\n');
 out['Editor/'+m.folder+'_project.json']=saved();
 out['START_HERE.txt']=meta+'\n\nInstall '+folder+'.mod and '+folder+'/ together in the Stellaris user mod directory. Enable '+title+' in a playset. Use only one export of this project at a time.\n\n'+
  (map?'Choose the scenario named "'+scenarioTitle()+'" in a new game. Enable the dependencies used by your map.':'No galaxy is included. This mod leaves your existing map in place.')+
  (!stories&&selected.length?startingHelp(selected,map)+'\n\nSystem initializer IDs'+(!map&&selected.some(s=>!isStart(s))?'\nRegular designs must be placed by a map or script.':'')+'\n'+selected.map(s=>s.name+'  /  '+scopedToken(s.key)+(isStart(s)?'  /  Empire start':'')).join('\n'):'')+
  (startsOnly?'\n\nThis ZIP includes all starting systems and the project story files. Map-dependent stories may need the full map. The Editor folder contains your complete project backup.':'')+
  (stories?'\n\n'+creations.anomalies.map(d=>'anomaly = "'+scopedToken(d.id)+'"').concat(tales.sites.map(s=>'init_effect = { create_archaeological_site = '+scopedToken(s.id)+' }'),creations.mods.map(d=>'init_effect = { add_modifier = { modifier = '+scopedToken(d.id)+' days = -1 } }')).join('\n'):'')+
  '\n\nReopen Editor/'+m.folder+'_project.json to edit the project.\n\nReferenced sources\n'+(used(selected)||'No indexed external dependencies. Check custom scripts separately.')+'\n';
 if(!stories&&designs().length)out['START_HERE.txt']+='\n\nDESIGNS\n'+designs().map(d=>editors[d.kind]+'  /  '+d.name+'  /  '+gameKey(d)).join('\n')+'\nChoose traits, civics and origins in empire creation. Test with a new campaign. Authored text is shared between English and German localisation.\n'+(designs().some(d=>d.kind==='panels')?'GUI panels require manual integration. Read Editor/Panel_layouts.txt.':'');
 if(!stories&&designs().some(d=>d.kind==='trees'))out['Editor/Tradition_art.txt']='These are the exported tradition IDs. Use matching artwork for your game and UI mods. No third-party artwork is included.\n\n'+designs().filter(d=>d.kind==='trees').map(d=>{const loc={};scienceCode(d,loc);return Object.keys(loc).filter(k=>!k.endsWith('_desc')).map(k=>k+'   '+loc[k]).join('\n')}).join('\n\n');
 if(uploads().length)out['START_HERE.txt']+='\nProject artwork is included in this mod.\n';
 if(tales.media?.length||symbols().length)out['START_HERE.txt']+='\nScanned sources (check which ones your designs use)\n'+[...new Set([...(tales.media||[]),...symbols()].map(r=>r.source))].join('\n')+'\nScanned definitions and graphics are references. Enable the mods that supply them.\n';
 if(tales.events.length)out['TESTING.txt']=title+'\n\n'+scopeText(testReadme(folder,map)).replace('SYSTEM FORGE 0.8','SYSTEM FORGE 0.25.1').replace('Editor/Forge_project.json','Editor/'+m.folder+'_project.json');
 if(!stories&&!startsOnly)merge24(out,root,folder);return out
}

function reviseMetadata(m){
 verifyMeta(m);
 const before=projectInfo?.folder||'shcos';
 if(m.folder!==before){
  const changes=new Map();
  for(const s of systems){
   const key=s.key;
   if(key.startsWith(before+'_')&&/^(custom_\d+|gen_[a-z0-9_]+|sky_\d+|aster_vale)$/.test(key.slice(before.length+1))){
    changes.set(key,m.folder+key.slice(before.length))
   }
  }
  const keys=systems.map(s=>changes.get(s.key)||s.key);
  if(new Set(keys).size!==keys.length||keys.some(k=>stars.some(b=>b.initializer===k)))throw Error('The new folder ID would duplicate a system ID. Choose another folder ID.');
  for(const d of designs())if(['resources','traits','species','names','districts','features','worlds','authorities','ethics','relics','projects','situations'].includes(d.kind))replaceLinks20(d,(d.kind==='districts'?'district':d.kind==='traits'?'trait':extraPrefixes[d.kind])+'_'+m.folder+'_'+d.key);
  const renameTech=new Map(designs().filter(d=>d.kind==='tech').map(d=>[gameKey(d),'tech_'+m.folder+'_'+d.key]));
  const renamedJobs=new Map(designs().filter(d=>d.kind==='jobs').map(d=>[gameKey(d),m.folder+'_'+d.key]));
  for(const d of designs())for(const row of d.jobs||[])row.id=renamedJobs.get(row.id)||row.id;
  for(const d of designs())if(d.techID)d.techID=renameTech.get(d.techID)||d.techID;
  for(const d of designs())if(Array.isArray(d.requires))d.requires=d.requires.map(id=>renameTech.get(id)||id);
  for(const d of designs())for(const r of designRules(d))r.value=(extraPrefixes[d.kind]||r.type)+'_'+m.folder+'_'+d.key;
  for(const d of designs())if(d.kind==='origins'&&changes.has(d.system))d.system=changes.get(d.system);
  for(const s of systems)s.key=changes.get(s.key)||s.key;
  for(const d of tales.events)for(const r of gateRows(d))if(r.type==='system'&&changes.has(r.value))r.value=changes.get(r.value)
 }
 projectInfo=m;updateLibrary()
}
