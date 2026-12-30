let primitiveSol=false;
const populationTypes=[['none','No assigned inhabitants'],['primitive','Pre-FTL civilization'],['presapient','Pre-sapients']];
const techAges=[['random','Random age'],['stone_age','Stone Age'],['bronze_age','Bronze Age'],['iron_age','Iron Age'],['late_medieval_age','Late Medieval Age'],['renaissance_age','Renaissance Age'],['steam_age','Steam Age'],['industrial_age','Industrial Age'],['machine_age','Machine Age'],['atomic_age','Atomic Age'],['early_space_age','Early Space Age']];
const civSpecies=[['random','Generate species'],['human','Human']];
const upliftClasses=[['random','Generate species'],['MAM','Mammalian'],['REP','Reptilian'],['AVI','Avian'],['ART','Arthropoid'],['MOL','Molluscoid'],['FUN','Fungoid'],['PLANT','Plantoid','plantoids'],['LITHOID','Lithoid','lithoids'],['AQUATIC','Aquatic','aquatics'],['TOX','Toxoid','toxoids'],['INF','Infernal','infernals']];
function initLife(b){b.life??='none';b.lifeAge??='random';b.civKind??='random';b.uplift??='random'}
function inhabited(b){return b.life==='primitive'||b.life==='presapient'}
function hasCivilization(s){return s.bodies.some(b=>[b,...b.moons].some(x=>x.life==='primitive'))}
function lifeWarnings(b){
 if(!inhabited(b))return [];
 const w=[];
 if(lookup('classes',b.cls).tag!=='Colonizable')w.push('Choose a habitable class or verify that your mod allows a population here.');
 if(b.anomaly&&b.anomaly!=='none')w.push('The assigned anomaly may conflict with inhabitants. Reset it to block random anomalies automatically.');
 if(b.life==='primitive'&&oreEntries(b).length)w.push('Orbital resources on an occupied planet may be inaccessible. Consider moving them to another body.');
 if(b.life==='primitive'&&!b.keepDeposits&&deposits(b).length)w.push('Clearing natural deposits can remove surface features. Check the deposit settings.');
 return w
}
function validateLife(b,warn){
 for(const [k,list] of [['life',populationTypes],['lifeAge',techAges],['civKind',civList()],['uplift',upliftClasses]])
  if(!list.some(row=>row[0]===b[k]))throw Error('Invalid population settings on '+b.name);
 for(const msg of lifeWarnings(b))warn.add(b.name+' — '+msg)
}
function fixedCivilization(age){
 const index=techAges.findIndex(item=>item[0]===age),late=index>=7;
 const civics=late?['increasing_urbanization','atmospheric_pollution']:index<=2?['secret_of_fire','the_wheel']:['landed_nobility','flat_world_theory'];
 const symbol=age==='late_medieval_age'?'medieval_age':age;
 return ['create_country = {','    type = primitive','    name = random','    species = last_created_species','    origin = origin_default_pre_ftl','    day_zero_contact = no','    authority = random','    ethos = random','    civics = { civic = civic_'+civics[0]+' civic = civic_'+civics[1]+' }','    flag = {','        icon = { category = "pre_ftl" file = "preftl_'+symbol+'.dds" }','        background = { category = "backgrounds" file = "new_dawn.dds" }','        colors = { "turquoise" "green" "null" "null" }','    }','}','last_created_country = {','    set_graphical_culture = '+(late?'industrial_01':'preindustrial_01'),'    set_country_flag = '+age,'    set_pre_ftl_age = '+age,'}']
}
function lifeLines(b){
 if(!inhabited(b))return [];
 const a=b.anomaly&&b.anomaly!=='none'?[]:['prevent_anomaly = yes'];
 if(b.life==='presapient'){
  a.push('save_event_target_as = pre_sapient_planet');
  const any='spawn_presapient_species_randomizer_effect = yes';
  const [,label,dlc]=upliftClasses.find(row=>row[0]===b.uplift);
  const preset='create_generic_presapient_species = { UPLIFT_TO = '+b.uplift+' }';
  if(dlc)a.push('if = {','    limit = { has_'+dlc+' = yes }','    '+preset,'}','else = { '+any+' }');
  else a.push(b.uplift==='random'?any:preset);
  return a
 }
 // Default origin keeps random origin effects from transforming the designed world.
 a.push('set_default_origin = yes');
 if(b.civKind==='random'&&b.lifeAge==='random')return [...a,'generate_pre_ftls_on_planet = yes'];
 const custom=ownKind('species').find(x=>gameKey(x)===b.civKind);
 if(custom)a.push(gameKey(custom)+'_create = yes');
 else if(b.civKind==='human')a.push('create_species = {','    name = NAME_Human','    plural = NAME_Human_plural','    class = "HUM"','    portrait = "human"','    homeworld = THIS','    traits = { trait = trait_organic trait = trait_adaptive trait = trait_nomadic trait = trait_wasteful }','}');
 else a.push('create_pre_ftl_species = yes');
 if(b.lifeAge==='random')a.push('create_pre_ftl_empire = yes');
 else a.push(...fixedCivilization(b.lifeAge));
 return [...a,'setup_pre_ftl_planet = yes','pre_ftl_clean_up_effect = yes']
}
function lifeBox(b){
 const menuLife=(key,label,rows)=>'<label for="'+key+'">'+label+'</label><select id="'+key+'">'+options(rows,b[key])+'</select>';
 let h=menuLife('life','Inhabitants',populationTypes);
 if(b.life==='primitive'){
  h+=menuLife('lifeAge','Starting age',techAges)+menuLife('civKind','Species',civList());
  h+='<p>Stellaris creates the country, population and buildings at game start. '+(b.civKind==='human'?'Uses the human portrait and traits. For Earth in Sol, use Map position.':b.civKind==='random'?'The game chooses a species and its traits.':'Uses your saved organic species.')+'</p>'
 }else if(b.life==='presapient'){
  h+=menuLife('uplift','Species family',upliftClasses.map(([k,t,d])=>[k,t+(d?' · DLC':'')]));
  h+='<p>Creates upliftable pops without a country. Stellaris picks the name, portrait and trait.'+(upliftClasses.find(row=>row[0]===b.uplift)[2]?' If the relevant DLC is missing, a random available family is used.':'')+'</p>'
 }
 return '<div class="lifePanel'+(inhabited(b)?' populated':'')+'">'+h+'<div id="lifeNotes">'+lifeNotes(b)+'</div></div>'
}
function lifeNotes(b){return lifeWarnings(b).map(t=>'<p class="lifeAlert">'+esc(t)+'</p>').join('')}
function hookLife(b){
 for(const key of ['life','lifeAge','civKind','uplift']){
  const input=$(key);if(!input)continue;
  input.onchange=()=>{b[key]=input.value;render();forgeStatus('Updated inhabitants on '+b.name+'. Save project to keep your changes.')}
 }
}
function populateRandom(s,policy,seed){
 if(!['primitive','presapient','either'].includes(policy))return;
 const eligible=s.bodies.filter(b=>lookup('classes',b.cls).tag==='Colonizable'&&!b.anomaly);
 if(!eligible.length)return;
 let v=13;for(const c of seed+s.key+'life')v=(Math.imul(v,31)+c.charCodeAt(0))>>>0;
 eligible[v%eligible.length].life=policy==='either'?((v>>>10)%2?'primitive':'presapient'):policy
}
function mappedSol(txt,doc){
 if(!primitiveSol)return [txt,doc];
 const map=JSON.parse(doc),i=map.solar_systems.findIndex(s=>s.name==='Sol'&&s.initializer==='sol_system_initializer');
 if(i<0)throw Error('No standard Sol slot found.');
 map.solar_systems[i].initializer='pre_ftl_init_sol';
 const lines=txt.split('\n'),pos=lines.findIndex(l=>l.includes('system = { id = "'+i+'"')&&l.includes('initializer = sol_system_initializer '));
 if(pos<0)throw Error('The Sol initializer is missing from this scenario.');
 lines[pos]=lines[pos].replace('initializer = sol_system_initializer ','initializer = pre_ftl_init_sol ');
 return [lines.join('\n'),JSON.stringify(map)]
}
