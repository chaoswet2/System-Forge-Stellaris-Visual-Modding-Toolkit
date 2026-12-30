// SPDX-License-Identifier: GPL-3.0-only
// Fields are [property, visible label, default, minimum/options, maximum].
const number24=(p,label,value,min=1,max=1000000)=>[p,label,value,min,max];
const choice24=(p,label,values)=>[p,label,values[0],values];
const buff24=[['stat','Empire bonus','country_unity_produces_mult','stats'],number24('strength','Bonus (%)',10,-100,1000)];
const tech24=['techID','Required technology (optional)','','tech'];
const event24=['event','Follow-up event (optional)','','events'];
const pay24=[['yieldID','Resource','energy','stock'],number24('quantity','Amount',100)];
const ethics24=['ethicID','Required ethic (optional)','','ethic'];
const schemas24={
 relics:['Relic','r','Choose this relic on an event response to give it to the player. The empire bonus applies while owned. Activation grants a one-time payout.',[...buff24,number24('unity','Unity to activate',1000),number24('duration','Cooldown (days)',3600),...pay24,event24]],
 projects:['Special project','sp','Launch from an event response. Research takes place at the capital and rewards the owner when complete.',[choice24('area','Research field',['society','physics','engineering']),number24('points','Research cost',1000),...pay24,event24]],
 worlds:['Planet class','pc','Uses the look of an existing world. Save it, then choose its class on a planet or moon in Systems. Does not add random spawns or species preferences.',[choice24('appearance','World model',['continental','ocean','desert','arid','tropical','alpine','tundra','arctic','savannah']),choice24('climate','Climate',['wet','dry','cold']),choice24('settle','Colonizable',['yes','no']),number24('low','Minimum size',12,1,100),number24('high','Maximum size',24,1,100)]],
 components:['Ship component','sfpart','Build a utility module or weapon. Add construction costs and monthly upkeep. Leave technology blank for immediate availability.',[choice24('size','Slot size',['small','medium','large']),choice24('effect','Ship bonus',['ship_armor_add','ship_shield_add','ship_hull_add']),number24('strength','Bonus points',100),number24('power','Power use',10,0),number24('alloys','Alloy cost',15),tech24]],
 megas:['Megastructure','mega','A stellar construction site and a finished structure. Monthly production begins after the upgrade. Uses the existing game models.',[number24('days','Days per stage',900),number24('alloys','Alloys per stage',2500),tech24,...pay24]],
 leaders:['Leader trait','leader_trait','A council trait for the selected leader class. The empire bonus applies while serving on the council.',[choice24('role','Leader class',['commander','scientist','official']),number24('weight','Draw weight',50),...buff24]],
 ethics:['Ethic','ethic','Define an ethic on an existing axis. For a selectable button load customize_species_editors.gui in Dependencies. Additional buttons use the corners of the vanilla ethics panel.',[choice24('axis','Ethic axis',['mil','col','xen','spi']),choice24('side','Opposite pole',['no','yes']),number24('points','Ethic point cost',1,1,3),...buff24]],
 authorities:['Authority','auth','Choose how a non-gestalt empire selects rulers. Additional authority buttons may need a UI patch.',[choice24('vote','Election type',['democratic','oligarchic','none']),number24('term','Years between elections (ignored for none)',10,1,100),...buff24]],
 governments:['Government type','gov','Stellaris chooses an eligible government by weight. Select its authority and optional ethic.',[['authorityID','Authority','auth_democratic','auth'],ethics24,['title','Ruler title','President','label'],number24('weight','Selection weight',100)]],
 armies:['Army','army','Create a recruitable assault army. A combat rating of 100 matches a standard assault army.',[number24('attack','Damage (%)',100),number24('health','Health (%)',100),number24('morale','Morale (%)',100),number24('days','Recruitment days',90),number24('minerals','Mineral cost',100),tech24]],
 personalities:['AI personality','sfai','Applies to matching regular empires. Restrict its use with an ethic. A value of 100 means normal behaviour.',[ethics24,number24('aggression','Aggressiveness (%)',100,0,500),number24('tradeRate','Trade willingness (%)',100,0,500),number24('bravery','Bravery (%)',100,0,500),number24('spending','Military spending (%)',100,0,500),number24('weight','Selection weight',50)]],
 perks:['Ascension perk','ap','Choose when the perk becomes available. Its follow-up event fires when selected.',[number24('prior','Other perks required',1,0,7),tech24,...buff24,event24]],
 hazards:['Galaxy crisis','hazard','Creates a timed emergency for all regular empires. Each can spend energy to avoid a temporary penalty. Choose an event to conclude the emergency. This creates a scripted disaster without invading fleets.',[number24('year','Years after campaign start',100,1,1000),number24('duration','Duration in days',720,1,36000),choice24('effect','Penalty',['country_naval_cap_mult','country_unity_produces_mult','all_technology_research_speed']),number24('severity','Penalty (%)',20,1,90),number24('cost','Energy to avert the penalty',2000),event24]],
 crises:['Player crisis','crisis','Experimental Nemesis-style player path. Creates an ascension perk, objectives and escalating levels. Uses existing menace objectives. The final event defines the ending.',[number24('prior','Other perks required',2,0,7),choice24('objective','Menace objectives',['Conquest','Destruction','Both']),number24('levels','Number of levels',3,2,5),number24('interval','Menace per level',1000),...buff24,event24]],
};
const schema24=k=>Object.hasOwn(schemas24,k);
function defaults24(k){return {kind:k,name:'',key:'',desc:'',...Object.fromEntries(schemas24[k][3].map(([p,,v])=>[p,v]))}}
function options24(kind){
 if(kind==='stats')return Object.entries(countryEffects).filter(([id])=>id.endsWith('_mult')||id==='all_technology_research_speed');
 if(kind==='events')return [['','None'],...tales.events.map(e=>[e.id,e.name])];
 const k={tech:'tech',auth:'authorities',ethic:'ethics',stock:'resources'}[kind],mine=ownKind(k);
 const items=[...mine.map(gameKey),...(kind==='stock'?[...knownResources(),...oreKeys()]:[...(gateCatalog[kind]||[]),...records(kind).map(x=>x.id)])];
 return [...(kind==='tech'||kind==='ethic'?[['','None']]:[]),...[...new Set(items.filter(Boolean))].map(id=>[id,mine.find(d=>gameKey(d)===id)?.name||friendly(id)])]
}
function fields24(d,field,pair){
 const rows=schemas24[d.kind][3].map(([p,label,,type])=>{
  const mode=typeof type==='number'?'number':Array.isArray(type)?type.map(x=>[x,friendly(x)]):type==='label'?'text':options24(type);
  if(Array.isArray(mode)&&!mode.some(x=>x[0]===d[p]))mode.unshift([d[p],d[p]+' (unresolved)']);
  return field(d,p,label,'opt24'+p,mode)
 });
 let h='';while(rows.length)h+=pair(rows.shift(),rows.shift()||'');return h
}
function validate24(d){
 if(d.kind==='components')checkPart25(d);
 for(const [p,label,,type,max] of schemas24[d.kind][3]){
  if(d.kind==='components'&&(p==='alloys'||(d.family!=='utility'&&['effect','strength'].includes(p))))continue;
  const v=d[p];
  if(typeof type==='number'?(!Number.isInteger(v)||v<type||v>max):Array.isArray(type)?!type.includes(v):type==='label'?typeof v!=='string'||!v.trim()||v.length>90:!options24(type).some(x=>x[0]===v))throw Error(d.name+' — check '+label+(max?' ('+type+' to '+max+')':'')+'.')
 }
 if(d.kind==='worlds'&&d.low>d.high)throw Error('Minimum size exceeds maximum size.')
}
function preview24(d){
 const rows=schemas24[d.kind][3].filter(([p])=>d[p]!=='').map(([p,label,,type])=>{
  const v=d[p],name=typeof type==='string'&&type!=='label'?options24(type).find(a=>a[0]===v)?.[1]:v;
  return '<div class="row"><small>'+esc(label)+'</small><b>'+esc(name??v)+'</b></div>'
 });
 return '<div class="shelfBox"><h3>'+esc(d.name||schemas24[d.kind][0])+'</h3><p>'+esc(d.desc)+'</p>'+rows.join('')+(d.kind==='crises'?'<p>'+Array.from({length:Math.min(5,d.levels)},(_,i)=>'Level '+(i+1)+' · '+i*d.interval+' menace').join(' → ')+'</p>':'')+'</div>'
}
function linkedAction24(id){
 const d=designs().find(x=>gameKey(x)===id);
 if(!d)return '';
 if(d.kind==='relics')return 'add_relic = '+id;
 if(d.kind==='projects')return 'capital_scope = { enable_special_project = { name = '+id+' location = this owner = root } }';
 if(d.kind==='situations')return 'start_situation = { type = '+id+' target = this }';
 return ''
}
function script24(d,L){
 const id=gameKey(d),k=d.kind,files={},block=(dir,key,lines)=>{files[dir]=(files[dir]||'')+key+' = {\n    '+lines.filter(Boolean).join('\n    ')+'\n}\n'};
 const tech=d.techID?'prerequisites = { "'+d.techID+'" }':'',effect=d.stat+' = '+(d.strength/100),gift='add_resource = { '+d.yieldID+' = '+d.quantity+' }',ev=d.event&&taleFind('events',d.event),fire=ev?'country_event = { id = '+taleID(ev)+' }':'',eth=d.ethicID?'has_ethic = '+d.ethicID:'';
 const bonus='modifier = { '+effect+' }',chance='ai_weight = { weight = 1 }';
 const label=(key,name)=>{L[key]=name;L[key+'_desc']=d.desc};
 if(k==='relics')block('relics',id,['activation_duration = '+d.duration,'portrait = GFX_relic_dragon_trophy','resources = { category = relics cost = { unity = '+d.unity+' } }','triggered_country_modifier = { potential = { always = yes } '+effect+' }','possible = { NOT = { has_modifier = relic_activation_cooldown } }','active_effect = { '+gift+' '+fire+' add_modifier = { modifier = relic_activation_cooldown days = '+d.duration+' } }',chance]);
 if(k==='projects')block('special_projects','special_project',['key = "'+id+'"','cost = '+d.points,'tech_department = '+d.area+'_technology','timelimit = -1','picture = GFX_evt_star_chart','event_scope = country_event','on_success = { owner = { '+gift+' '+fire+' } }','on_fail = { }']);
 if(k==='worlds')block('planet_classes',id,['entity = "'+d.appearance+'_planet"','entity_scale = 1','icon = GFX_planet_type_'+d.appearance,'icon_large = GFX_planet_type_'+d.appearance+'_big','climate = "'+d.climate+'"','initial = no','spawn_odds = 0','planet_size = { min = '+d.low+' max = '+d.high+' }','colonizable = '+d.settle,d.settle==='yes'?'district_set = standard':'']);
 if(k==='components')return componentCode25(d,L);
 if(k==='megas'){
  for(const done of [false,true]){
   const key=done?id:id+'_site';L[key+'_DESC']=d.desc;L[key+'_MEGASTRUCTURE_DETAILS']=d.desc;label(key,d.name+(done?'':' · Construction site'));
   block('megastructures',key,['entity = "'+(done?'dyson_sphere_phase_01_entity':'construction_platform_entity')+'"','construction_entity = "construction_platform_entity"','portrait = GFX_megastructure_construction_background','build_time = '+d.days,tech,done?'upgrade_from = { '+id+'_site }':'placement_rules = { planet_possible = { is_star = yes } }','resources = { category = megastructures cost = { alloys = '+d.alloys+' } '+(done?'produces = { '+d.yieldID+' = '+d.quantity+' }':'')+' }',chance])
  }
 }
 if(k==='leaders')block('traits',id,['inline_script = { script = trait/icon CLASS = '+d.role+' ICON = GFX_leader_trait_corvette_focus RARITY = common COUNCIL = yes TIER = none }','leader_class = { '+d.role+' }','councilor_modifier = { '+effect+' }','selectable_weight = { weight = '+d.weight+' }']);
 if(k==='ethics')block('ethics',id,['cost = '+d.points,'category = "'+d.axis+'"','category_value = '+(d.side==='yes'?3+d.points:3-d.points),'category_opposite = '+d.side,'country_modifier = { '+effect+' }','random_weight = { base = 0 }']);
 if(k==='authorities')block('governments/authorities',id,['election_type = '+d.vote,d.vote==='none'?'':'election_term_years = '+d.term,'ruler_council_position = councilor_ruler_'+(d.vote==='none'?'dictatorial':d.vote),'color = { 68 152 165 255 }','possible = { ethics = { NOT = { value = ethic_gestalt_consciousness } } }','country_modifier = { '+effect+' }','random_weight = { base = 0 }']);
 if(k==='governments'){
  L[id+'_title']=d.title;
  block('random_names','empire_name_format',['random_weight = { factor = 0 modifier = { add = 1 has_government = "'+id+'" } }','format = "{AofB{<democratic_gen> [This.GetCapitalSystemNameOrRandom]}}"','noun = "{[This.GetCapitalSystemNameOrRandom]}"','prefix_format = "{AofBpfx{[This.GetCapitalSystemNameOrRandom] <democratic_gen>}}"']);
  block('governments',id,['ruler_title = '+id+'_title','ruler_title_female = '+id+'_title','possible = { has_authority = '+d.authorityID+' '+eth+' }','weight = { base = '+d.weight+' }'])
 }
 if(k==='armies')block('armies',id,['damage = '+d.attack/100,'health = '+d.health/100,'morale = '+d.morale/100,'morale_damage = 1','collateral_damage = 1','war_exhaustion = 1','time = '+d.days,'icon = GFX_army_type_assault',tech,'resources = { category = armies cost = { minerals = '+d.minerals+' } upkeep = { energy = 1 } }',chance]);
 if(k==='personalities'){
  label('personality_'+id,d.name);
  block('personalities',id,['allow = { is_country_type = default '+eth+' }','weight_modifier = { weight = '+d.weight+' }','aggressiveness = '+d.aggression/100,'trade_willingness = '+d.tradeRate/100,'bravery = '+d.bravery/100,'military_spending = '+d.spending/100,'colony_spending = 1','armor_ratio = 0.4','shields_ratio = 0.4','hull_ratio = 0.2','weapon_preferences = weapon_type_energy'])
 }
 if(k==='hazards'){
  const action=id+'_response',impact=id+'_impact';
  label(impact,d.name);L[id+'_pay']='Spend '+d.cost+' energy to protect our empire.';L[id+'_accept']='Weather the disruption.';
  block('static_modifiers',impact,[d.effect+' = '+(-d.severity/100)]);
  files.on_actions='on_yearly_pulse_country = { events = { '+id+'.1 } }';
  files['@events']='namespace = '+id+'\n\n';
  block('@events','country_event',['id = '+id+'.1','title = '+id,'desc = '+id+'_desc','picture = GFX_evt_star_chart','is_triggered_only = yes','trigger = { is_country_type = default years_passed >= '+d.year+' NOT = { has_country_flag = '+action+' } }','immediate = { set_country_flag = '+action+' }','option = { name = '+id+'_pay trigger = { resource_stockpile_compare = { resource = energy value >= '+d.cost+' } } add_resource = { energy = -'+d.cost+' } '+(ev?'country_event = { id = '+taleID(ev)+' days = '+d.duration+' }':'')+' }','option = { name = '+id+'_accept add_modifier = { modifier = '+impact+' days = '+d.duration+' } '+(ev?'country_event = { id = '+taleID(ev)+' days = '+d.duration+' }':'')+' }'])
 }
 if(k==='perks'||k==='crises'){
  const path=k==='crises',perk=path?'ap_'+id:id;label(perk,d.name);
  block('ascension_perks',perk,['possible = { num_ascension_perks >= '+d.prior+' '+(d.techID?'has_technology = '+d.techID:'')+' }',path?'potential = { has_nemesis = yes is_player_crisis = no }':'',path?'on_enabled = { activate_crisis_progression = '+id+' }':fire?'on_enabled = { '+fire+' }':'',path?'':bonus,'ai_weight = { weight = 0 }']);
  if(path){
   const names=[],obj=d.objective==='Both'?'crisobj_conquer_worlds crisobj_destroy_enemy_ships':d.objective==='Conquest'?'crisobj_conquer_worlds':'crisobj_destroy_enemy_ships';
   for(let i=0;i<Math.max(0,Math.min(5,d.levels));i++){
    const level=id+'_level_'+(i+1),p='menp_'+level;names.push(level);label(level,d.name+' '+(i+1));label(p,d.name+' '+(i+1));
    block('crisis_levels',level,['required_crisis_currency = '+i*d.interval,'perks = { '+p+' }',fire&&i===d.levels-1?'on_unlock = { owner = { '+fire+' } }':'']);
    block('menace_perks',p,['swappable_data = { default = { portrait = GFX_crisis_1_perk_1 } }',bonus])
   }
   block('crisis_paths',id,['crisis_currency = "menace"','levels = { '+names.join(' ')+' }','objectives = { '+obj+' }'])
  }
 }
 return files
}
