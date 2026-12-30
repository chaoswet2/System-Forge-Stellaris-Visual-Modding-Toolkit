let creations={mods:[],anomalies:[],next:1};
const makerStats=[
 ['planet_jobs_society_research_produces_mult','Society from jobs'],['planet_jobs_physics_research_produces_mult','Physics from jobs'],['planet_jobs_engineering_research_produces_mult','Engineering from jobs'],['planet_jobs_energy_produces_mult','Energy from jobs'],['planet_jobs_minerals_produces_mult','Minerals from jobs'],['planet_jobs_food_produces_mult','Food from jobs'],['planet_jobs_produces_mult','All job output'],['planet_researchers_produces_mult','Researcher output'],['pop_environment_tolerance','Habitability'],['pop_happiness','Happiness'],['planet_orbital_bombardment_damage','Bombardment damage'],['planet_max_districts_mult','Maximum districts'],['planet_stability_add','Stability'],['planet_amenities_add','Amenities'],['planet_housing_add','Housing'],['planet_max_districts_add','District slots'],['district_generator_max_add','Generator slots'],['district_farming_max_add','Farming slots']
];
const makerIcons=['lush','natural_beauty','dangerous_wildlife','hazardous_weather','strong_magnetic_field','weak_magnetic_field','mineral_rich','mineral_poor','unstable_tectonics','wild_storms','tidal_locked'];
const makerPics=['metropolis','microscopic_life','satellite_in_orbit','ocean','frozen','alien_nature','alien_ruins','alien_wildlife','ancient_alien_temple','asteroid_field','black_hole','crashed_station','gas_giant','mining_station','physics_research','space_debris','toxic','unidentified_ship'];
const prizeTypes=['','society_research','engineering_research','physics_research','energy','minerals','food','alloys','unity','consumer_goods','exotic_gases','rare_crystals','volatile_motes','sr_dark_matter','sr_zro','sr_living_metal'];
function authored(k,id){if(k==='sites')return taleFind(k,id);return (k==='mods'||k==='anomalies')&&creations[k].find(d=>d.id===id)}
function contentCount(){return (tales.imported24?.files.length||0)+storyCount()+designs().length+uploads().length}
function storyCount(){return creations.mods.length+creations.anomalies.length+tales.sites.length+tales.events.length}
function statValue(r){return Number((r.value/(!makerStats.some(x=>x[0]===r.key)||r.key.endsWith('_add')?1:100)).toFixed(6))}
function storyChoice(){return {text:'Fascinating.',prize:'',amount:100,mod:'',days:-1,deposit:'',script:''}}
function newCreation(k){
 return k==='mods'?{id:'',name:'',desc:'',icon:'lush',frame:1,stats:[{key:makerStats[0][0],value:10}]}:
 {id:'',name:'',desc:'',num:creations.next,level:3,pic:'microscopic_life',title:'',result:'',choices:[storyChoice()]}
}
function creationIssue(k,d){
 const testText=(v,n=4200)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
 const days=x=>Number.isSafeInteger(x)&&(x===-1||x>=1&&x<=2147483647);
 if(!d||typeof d.id!=='string'||!d.id.startsWith(k==='mods'?'sfm_':'sfa_')||!/^[a-z][a-z0-9_]{4,63}$/.test(d.id))return 'Use letters, numbers and underscores in the ID.';
 if(!testText(d.name,100)||!testText(d.desc))return 'Enter a name and a description.';
 if(k==='mods'){
  if(!iconOK('mods',d.icon)||![1,2,3].includes(d.frame))return 'Choose an icon and frame.';
  if(!Array.isArray(d.stats)||!d.stats.length||d.stats.length>40)return 'Add at least one modifier effect.';
  let seen=new Set();
  for(let r of d.stats){
   if(typeof r.key!=='string'||!idOK.test(r.key)||['icon','icon_frame','desc'].includes(r.key))return 'Check the effect key.';
   if(seen.has(r.key))return 'Use each effect only once.';
   seen.add(r.key);
   if(!Number.isFinite(r.value)||Math.abs(r.value)>1000000||!statValue(r))return 'Enter a nonzero effect value up to 1,000,000.';
  }
 }else{
  if(!Number.isInteger(d.num)||d.num<1||d.num>=100000||!Number.isInteger(d.level)||d.level<1||d.level>10||!pics().includes(d.pic))return 'Check the event ID, picture and level (1–10).';
  if(!testText(d.title,140)||!testText(d.result))return 'Enter the event title and research result.';
  if(!Array.isArray(d.choices)||!d.choices.length||d.choices.length>4)return 'Choose one to four responses.';
  for(const [i,t] of d.choices.entries()){
   try{checkLink(t)}catch(e){return e.message}
   const p='Response '+(i+1)+' — ';
   if(!testText(t.text,200))return p+'enter a button label.';
   if(!knownResources().includes(t.prize)||t.prize&&(!Number.isSafeInteger(t.amount)||t.amount<1||t.amount>1000000000))return p+'enter a positive whole reward amount.';
   if(typeof t.mod!=='string'||t.mod&&(!idOK.test(t.mod)||!cat.mods.includes(t.mod)||!days(t.days)))return p+'choose a listed modifier and a duration of −1 or a positive day count.';
   if(typeof t.deposit!=='string'||t.deposit&&(!idOK.test(t.deposit)||!cat.deposits.includes(t.deposit)&&!featureById(t.deposit)))return p+'choose a listed deposit.';
   if(typeof t.script!=='string'||!balanced(t.script)||t.script.length>10000)return p+'check custom effect braces and quotes.';
  }
 }
 return ''
}
function validateCreations(warn){
 const ids=new Set(),events=new Set();
 if(!creations||!Array.isArray(creations.mods)||!Array.isArray(creations.anomalies)||!Number.isInteger(creations.next)||creations.next<1||creations.next>100000)throw Error('Invalid custom definitions.');
 for(const k of ['mods','anomalies'])for(const d of creations[k]){
  const msg=creationIssue(k,d);if(msg)throw Error(msg);
  for(const key of [d.id,d.id+'_desc']){
   if(ids.has(key)||Object.hasOwn(db.mods,key)||Object.hasOwn(db.anomalies,key))throw Error('Conflicting definition or localisation key '+key);
   ids.add(key)
  }
  if(k==='anomalies'){
   if(events.has(d.num)||d.num>=creations.next)throw Error('Conflicting event number.');
   events.add(d.num);
   if(d.choices.some(t=>t.script.trim()))warn.add('Test advanced anomaly effects in Stellaris.');
  }else if(d.stats.some(r=>!makerStats.some(([key])=>key===r.key)))warn.add('Check custom effect keys for '+d.name+'.');
 }
}
function contentRefs(k,id){
 let refs=[];
 for(const s of systems){
  if(k==='mods'&&s.starMods.some(m=>m.id===id))refs.push(s.name+' A');
  const all=[...s.suns,...s.bodies.flatMap(b=>[b,...b.moons])];
  for(const b of all)if(k==='mods'?b.mods?.some(m=>m.id===id):b.anomaly===id)refs.push(s.name+' / '+(b.name||'star'));
 }
 if(k==='mods')for(const a of creations.anomalies)if(a.choices.some(t=>t.mod===id))refs.push(a.name+' (response)');
 if(k==='mods')refs.push(...referencesTo(k,id),...ownKind('decisions').filter(x=>x.modifier===id).map(x=>x.name));return [...new Set(refs)]
}
function saveCreation(k,d,oldID=''){
 const ix=creations[k].findIndex(x=>x.id===oldID);
 if(oldID&&(ix<0||d.id!==oldID))throw Error('This definition has changed. Reopen it.');
 const error=creationIssue(k,d);if(error)throw Error(error);
 if(!oldID&&[...cat.mods,...cat.anomalies].some(id=>id===d.id||id===d.id+'_desc'||id+'_desc'===d.id))throw Error('That ID is taken. Change the ID suffix.');
 const prior=creations;
 creations=clone(prior);
 if(oldID)creations[k][ix]=clone(d);
 else{creations[k].push(clone(d));if(k==='anomalies')creations.next++}
 try{validateCreations(new Set())}catch(e){creations=prior;throw e}
 if(!oldID)cat[k].push(d.id)
}
function deleteCreation(k,id){
 const refs=contentRefs(k,id);
 if(refs.length)throw Error('Remove its assignments first. Used by '+refs.slice(0,4).join(', ')+'.');
 creations[k]=creations[k].filter(x=>x.id!==id);cat[k]=cat[k].filter(x=>x!==id)
}
function storyFiles(content=creations){
 const mods=[],anoms=[],events=['namespace = shcosforge',''],loc={},out={};
 for(const d of [...content.mods,...content.anomalies]){
  loc[d.id]=d.name;loc[d.id+'_desc']=d.desc
 }
 for(const d of content.mods){
  mods.push(d.id+' = {',...d.stats.map(r=>'    '+r.key+' = '+statValue(r)),'    icon = "'+(textureOK(d.icon)?d.icon:'gfx/interface/icons/planet_modifiers/pm_'+d.icon+'.dds')+'"','    icon_frame = '+d.frame,'}','')
 }
 for(const d of content.anomalies){
  const eid='shcosforge.'+d.num,pic=pictureID(d.pic);
  anoms.push(d.id+' = {','    desc = '+d.id+'_desc','    picture = '+pic,'    level = '+d.level,'    spawn_chance = { base = 0 }','    on_success = {','        1 = { max_once = no anomaly_event = '+eid+' }','    }','}','');
  loc[eid+'.name']=d.title;loc[eid+'.desc']=d.result;
  events.push('ship_event = {','    id = '+eid,'    title = '+eid+'.name','    desc = '+eid+'.desc','    picture = '+pic,'    is_triggered_only = yes','');
  d.choices.forEach((t,i)=>{
   const key=eid+'.'+('abcd'[i]);loc[key]=t.text;
   events.push('    option = {','        name = '+key);
   if(t.prize)events.push('        owner = { add_resource = { '+t.prize+' = '+t.amount+' } }');
   if(t.next)events.push('        owner = { '+callEvent(t)+' }');
   if(t.mod||t.deposit||t.script.trim()||t.site){
    events.push('        from = {');
    if(t.site)events.push('            create_archaeological_site = '+t.site);
    if(t.mod)events.push('            add_modifier = { modifier = '+t.mod+' days = '+t.days+' }');
    if(t.deposit)events.push('            add_deposit = '+t.deposit);
    if(t.script.trim())events.push(...t.script.trim().split(/\r?\n/).map(x=>'            '+x));
    events.push('        }')
   }
   events.push('    }')
  });
  events.push('}','')
 }
 if(mods.length)out['common/static_modifiers/shcos_forge_modifiers.txt']=mods.join('\n');
 if(anoms.length){
  out['common/anomalies/shcos_forge_anomalies.txt']=anoms.join('\n');
  out['events/shcos_forge_events.txt']=events.join('\n')
 }
 const encode=v=>v.replaceAll('\\','\\\\').replaceAll('"','\\"').replace(/\r\n?|\n/g,'\\n').replaceAll('\t',' ');
 if(Object.keys(loc).length)for(const l of ['english','german'])out['localisation/'+l+'/shcos_forge_stories_l_'+l+'.yml']='\uFEFFl_'+l+':\n'+Object.entries(loc).map(([k,v])=>' '+k+':0 "'+encode(v)+'"\n').join('');
 return out
}
function addStoryFiles(out,root){
 addArtwork(out,root);
 for(const [p,v] of Object.entries({...storyFiles(),...taleFiles()}))out[root+p]=v
}
function storyPack(){
 if(!storyCount())throw Error('Create and save a definition first.');
 validateCreations(new Set());validateTales();
 const root='shcos_stories/',descriptor='name="System Forge - Custom Stories"\nversion="0.8"\nsupported_version="4.6.*"\ntags={ "Events" }\n';
 const out={'shcos_stories.mod':descriptor+'path="mod/shcos_stories"\n',[root+'descriptor.mod']:descriptor};
 addStoryFiles(out,root);out['TESTING.txt']=testReadme(root.slice(0,-1),false);
 out['Editor/Forge_project.json']=saved();
 out['START_HERE.txt']='Install the .mod file and shcos_stories folder together. Enable this pack only when the full Forge map mod is disabled. See TESTING.txt for each event schedule and its console check. Use these examples inside a planet or moon initializer in your own mod. Use one anomaly per world. Check all mod and DLC dependencies.\n\n'+creations.anomalies.map(d=>'# '+d.name+'\nanomaly = "'+d.id+'"').join('\n')+'\n\n'+creations.mods.map(d=>'# '+d.name+'\ninit_effect = { add_modifier = { modifier = '+d.id+' days = -1 } }').join('\n')+'\n';
 if(out['START_HERE.txt'])out['START_HERE.txt']+='\n'+tales.sites.map(s=>'# '+s.name+'\ninit_effect = { create_archaeological_site = '+s.id+' }').join('\n')+'\n'+tales.events.map(e=>'# '+e.name+' ('+e.when+')\ncountry_event = { id = '+taleID(e)+' }').join('\n');
 return namedPack(out,true)
}
