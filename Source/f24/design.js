const editors={...extraEditors,buildings:'Building',districts:'District',jobs:'Job',tech:'Technology',trees:'Tradition tree',traits:'Species trait',civics:'Civic',origins:'Origin',panels:'GUI panel'};
const icons14={traits:['industrious','intelligent','adaptive','strong','agrarian','fleeting'],civics:['technocracy','beacon_of_liberty','distinguished_admiralty','police_state','meritocracy'],origins:['origins_default','origins_great_mosaic','origins_golden_generation','origin_red_giant','origin_cosmic_dawn']};
const species14={BIOLOGICAL:'Biological',LITHOID:'Lithoid','BIOLOGICAL LITHOID':'Biological and lithoid',MACHINE:'Machine',ROBOT:'Robot','MACHINE ROBOT':'Machine and robot'};
const auth14={regular:'Standard empires',auth_imperial:'Imperial',auth_democratic:'Democratic',auth_dictatorial:'Dictatorial',auth_oligarchic:'Oligarchic',auth_corporate:'Corporate',auth_hive_mind:'Hive mind',auth_machine_intelligence:'Machine intelligence',any:'Any authority'};
const traitEffects={miner_jobs_bonus_workforce_mult:'Miner workforce',farmer_jobs_bonus_workforce_mult:'Farmer workforce',physicist_jobs_bonus_workforce_mult:'Physicist workforce',engineer_jobs_bonus_workforce_mult:'Engineer workforce',biologist_jobs_bonus_workforce_mult:'Biologist workforce',logistic_growth_mult:'Logistic growth',leader_lifespan_mult:'Leader lifespan',army_damage_mult:'Army damage',pop_amenities_usage_mult:'Amenities use',species_empire_size_mult:'Empire size from species',pop_environment_tolerance:'Habitability'};
const countryEffects={country_unity_produces_mult:'Unity production',country_naval_cap_mult:'Naval capacity',country_war_exhaustion_mult:'War exhaustion',country_claim_influence_cost_mult:'Claim influence cost',army_damage_mult:'Army damage',army_health:'Army health',all_technology_research_speed:'Research speed',leader_lifespan_mult:'Leader lifespan',country_starbase_capacity_add:'Starbase capacity',country_edict_fund_add:'Edict fund',country_scientist_cap_add:'Scientist capacity',country_commander_cap_add:'Commander capacity',country_official_cap_add:'Official capacity'};
const designs=()=>tales.workshop??[];
const designPrefix=()=>projectInfo?.folder||'shcos';
function gameKey(d){if(d.kind==='jobs')return designPrefix()+'_'+d.key;return ({...extraPrefixes,buildings:'building',districts:'district',tech:'tech',trees:'tradition',traits:'trait',civics:'civic',origins:'origin',panels:'panel'})[d.kind]+'_'+designPrefix()+'_'+d.key}
function effectTable(d){return d.kind==='traits'?traitEffects:countryEffects}
function checkDesign(d){
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const ok=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
 if(!d||!Object.hasOwn(editors,d.kind)||!ok(d.name,90)||typeof d.key!=='string'||!/^[a-z][a-z0-9_]{0,47}$/.test(d.key))throw Error('Enter a name and a short ID using lowercase letters, digits and underscores.');
 if(extraKind(d))return checkExtra(d);if(econKind(d))return validateEconomy(d);if(researchKind(d))return validateScience(d);
 const linked=id=>typeof id==='string'&&(!id||!!taleFind('events',id));
 if(d.kind==='panels'){
  if(!int(d.w,180,1200)||!int(d.h,100,900)||!Array.isArray(d.items)||!d.items.length)throw Error('Set panel width to 180–1200, height to 100–900 and add an element.');
  for(const a of d.items){
   if(!a||!['label','icon','button'].includes(a.type)||!ok(a.text,500)||!int(a.x,0,d.w-1)||!int(a.y,0,d.h-1)||!int(a.width,10,d.w-a.x)||!int(a.height,10,d.h-a.y))throw Error('Give every element text and keep its box inside the panel.');
   if(a.type!=='label'&&(!idOK.test(a.sprite)||!a.sprite.startsWith('GFX_')))throw Error('Use a GFX_ sprite ID.');
   if(a.type==='button'&&(!linked(a.event)||!a.event))throw Error('Choose a saved event for each button. A linked event works best.')
  }
  return
 }
 const tr=d.kind==='traits',origin=d.kind==='origins';
 if(!ok(d.desc,3500)||!iconOK(d.kind,d.icon)||typeof d.random!=='boolean'||!Object.hasOwn(tr?species14:auth14,d.group))throw Error('Check description, icon and availability.');
 if(!origin&&!int(d.cost,tr?-20:1,tr?20:10))throw Error(tr?'Trait points must be between −20 and 20.':'Choose 1–10 civic points.');
 if(!Array.isArray(d.stats)||new Set(d.stats.map(r=>r.key)).size!==d.stats.length)throw Error('Combine repeated effects in one row.');
 for(const r of d.stats)if(!Object.hasOwn(effectTable(d),r.key)||!int(r.value,-10000,10000)||!r.value)throw Error('Use a nonzero whole value between −10,000 and 10,000.');
 if(origin&&(!pics().includes(d.pic)||!linked(d.event)||typeof d.system!=='string'||d.system&&!systems.some(s=>isStart(s)&&s.key===d.system)))throw Error('Check the opening event and starting system for '+d.name+'. Choose an existing start or clear the link in Origins.');
}
function checkDesigns(){
 if(!Array.isArray(designs()))throw Error('Invalid editor collection.');
 const seen=new Set();
 for(const d of designs()){checkDesign(d);const id=gameKey(d);if(seen.has(id))throw Error('Duplicate ID '+id);seen.add(id)}
 techGraph(designs());
}
function linkedDesigns(id){return designs().filter(d=>d.event===id||d.items?.some(a=>a.event===id)).map(d=>d.name)}
function designScript(d){
 const id=gameKey(d),tr=d.kind==='traits',origin=d.kind==='origins';
 if(extraKind(d))return Object.values(extraCode(d)).join("\n");if(econKind(d))return economyScript(d);if(researchKind(d))return Object.values(scienceCode(d)).join('\n\n');
 if(d.kind==='panels')return drawPanelCode(d);
 const icon=tr?'traits/trait_':origin?'origins/':'governments/civics/civic_';
 const lines=[id+' = {','    icon = "'+(textureOK(d.icon)?d.icon:'gfx/interface/icons/'+icon+d.icon+'.dds')+'"'];
 if(!origin)lines.push('    cost = '+d.cost);
 if(tr)lines.push('    category = normal','    allowed_archetypes = { '+d.group+' }','    randomized = '+(d.random?'yes':'no'));
 else{
  if(origin){
   lines.push('    is_origin = yes','    picture = '+pictureID(d.pic));
   if(d.system)lines.push('    initializers = { '+d.system+' }','    max_once_global = yes')
  }
  const who=d.group==='regular'?'ethics = { NOT = { value = ethic_gestalt_consciousness } } authority = { NOT = { value = auth_corporate } }':d.group==='any'?'always = yes':'authority = { value = '+d.group+' }';
  lines.push('    potential = { '+who+' }','    possible = { }','    random_weight = { base = '+(d.random?10:0)+' }');
  if(!origin)lines.push('    ai_weight = { base = '+(d.random?10:0)+' }')
 }
 if(d.stats.length)lines.push('    modifier = {',...d.stats.map(r=>'        '+r.key+' = '+(r.key.endsWith('_add')?r.value:r.value/100)),'    }');
 return [...lines,'}'].join('\n')
}
function drawPanelCode(d){
 const id=gameKey(d),lines=['containerWindowType = {','    name = "'+id+'"','    position = { x = 0 y = 0 }','    size = { width = '+d.w+' height = '+d.h+' }'];
 d.items.forEach((a,i)=>{
  const key=id+'_'+i;
  lines.push('    '+({label:'instantTextBoxType',icon:'iconType',button:'effectButtonType'})[a.type]+' = {','        name = "'+key+'"','        position = { x = '+a.x+' y = '+a.y+' }');
  if(a.type==='label')lines.push('        font = "cg_16b"','        maxWidth = '+a.width,'        maxHeight = '+a.height,'        text = "'+key+'"');
  else lines.push('        quadTextureSprite = "'+a.sprite+'"');
  if(a.type==='button')lines.push('        buttonText = "'+key+'"','        effect = '+key+'_click');
  lines.push('    }')
 });
 return [...lines,'}'].join('\n')
}
function addDesignFiles(out,root){
 exportGroups(out,root);
 if(!designs().length)return;
 checkDesigns();
 const n=designPrefix(),loc={},open=[],clicks=[],panels=[];
 for(const d of designs()){
  const id=gameKey(d);
  if(extraKind(d))extraExport(out,root,d);
  if(extraKind(d)||researchKind(d)||econKind(d)){
   for(const [dir,txt] of Object.entries(extraKind(d)?extraCode(d,loc):econKind(d)?economyFiles(d,loc):scienceCode(d,loc))){
    if(dir==='@events'){out[root+'events/'+gameKey(d)+'.txt']=txt;continue}
    const path=root+'common/'+dir+'/'+n+'_'+dir.replaceAll('/','_')+'.txt';out[path]=(out[path]||'')+txt+'\n\n'
   }
   continue
  }
  if(d.kind==='panels'){
   panels.push(designScript(d));
   d.items.forEach((a,i)=>{
    const key=id+'_'+i;
    if(a.type!=='icon')loc[key]=a.text;
    if(a.type==='button')clicks.push(key+'_click = {\n    potential = { exists = from }\n    allow = { always = yes }\n    effect = { from = { country_event = { id = '+taleID(taleFind('events',a.event))+' } } }\n}')
   });continue
  }
  const path=root+'common/'+(d.kind==='traits'?'traits/':'governments/civics/')+n+'_'+d.kind+'.txt';
  out[path]=(out[path]||'')+designScript(d)+'\n\n';
  loc[id]=d.name;loc[id+'_desc']=d.desc;
  if(d.kind==='origins'&&d.event)open.push('        if = { limit = { has_origin = '+id+' } country_event = { id = '+taleID(taleFind('events',d.event))+' days = 1 } }')
 }
 if(open.length){
  out[root+'common/on_actions/'+n+'_origin_setup.txt']='on_game_start_country = { events = { '+n+'_beginnings.1 } }\n';
  out[root+'events/'+n+'_origin_setup.txt']='namespace = '+n+'_beginnings\ncountry_event = {\n    id = '+n+'_beginnings.1\n    hide_window = yes\n    is_triggered_only = yes\n    immediate = {\n'+open.join('\n')+'\n    }\n}\n'
 }
 if(clicks.length)out[root+'common/button_effects/'+n+'_clicks.txt']=clicks.join('\n\n');
 if(panels.length){
  out[root+'interface/'+n+'_panels.gui']='guiTypes = {\n'+panels.join('\n\n')+'\n}\n';
  out['Editor/Panel_layouts.txt']='GUI layout prototype. Standalone definitions do not open by themselves. In a separate working copy of a compatible interface file, insert the chosen container block inside the target window, adjust its position and test it in game. Avoid overwriting other mods. Check sprite availability, native dimensions and button scopes.\n\n'+panels.join('\n\n')
 }
 for(const l of ['english','german'])out[root+'localisation/'+l+'/'+n+'_designer_l_'+l+'.yml']='\uFEFFl_'+l+':\n'+Object.entries(loc).map(([k,v])=>' '+k+':0 '+JSON.stringify(v.replace(/\r/g,''))).join('\n')+'\n'
}
function designRules(d){
 if(!['civics','origins','tech','buildings','districts','ethics','authorities','megas','perks'].includes(d.kind))return [];
 return tales.events.flatMap(e=>gateRows(e).filter(r=>(r.type==='tech'?'tech':r.type==='auth'?'authorities':r.type+'s')===d.kind&&r.value===gameKey(d)))
}
