const clocks=[['monthly','As soon as conditions are met · check monthly'],['yearly','Check every year'],['start','At the start of a new campaign'],['linked','When another story calls this event']];
const gateFields={
 ...modGates,
 role:['Playing as a named empire','role'],earth:['Owns Earth'],world:['Owns a Forge planet or moon','world'],system:['Owns a Forge system','system'],sol:['Owns the Sol system'],capital:['Earth is the capital'],planetFlag:['Owns a planet with this flag','id'],systemFlag:['Owns a system with this flag','id'],
 years:['Years since game start · at least','number'],colonies:['Owned planets · at least','number'],tech:['Has researched a technology','tech'],ethic:['Has this ethic','ethic'],auth:['Uses this authority','auth'],civic:['Has an active civic','civic'],origin:['Has this origin','origin'],perk:['Has this ascension perk','perk'],war:['At war'],subject:['Is a subject empire'],gestalt:['Is a gestalt empire'],countryFlag:['Has this country flag','id'],globalFlag:['This global flag is set','id'],done:['Has already received this event','event']
};
const gateRows=d=>d.rules||[];
const gateLabel=d=>clocks.find(x=>x[0]===d.when)?.[1]||'';
const flagSeen=d=>'sf_seen_event_'+d.num;
const roleFlag=name=>'sf_role_'+name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
const gateName=d=>'sf_can_fire_'+d.num;
function taggedWorld(v){return typeof v.sfWorld==='string'&&/^sf_world_[a-z0-9]{6,32}$/.test(v.sfWorld)}
function worldChoices(create=false){
 const list=[];
 for(const s of systems)for(const {v,label} of bodyList(s)){
  if(!v.cls)continue;
  if(create&&!taggedWorld(v))v.sfWorld='sf_world_'+Math.random().toString(36).slice(2,12)+Math.random().toString(36).slice(2,10);
  if(taggedWorld(v))list.push([v.sfWorld,s.name+' / '+label])
 }
 return list
}
function gateOptions(kind,d,create=false){
 if(kind==='world')return worldChoices(create);
 if(kind==='system')return systems.map(s=>[s.key,s.name]);
 if(kind==='event')return tales.events.filter(e=>e.id!==d.id).map(e=>[e.id,e.name]);
 return []
}
function ruleText(r,d){
 const [title,type]=gateFields[r.type],name=gateOptions(type,d).find(a=>a[0]===r.value)?.[1]||r.value;
 return (r.not?'Not · ':'')+title+(type?' — '+name:'')+(hasAmount(r)?' '+r.op+' '+r.amount:'')+(hasScope19(r)?' · '+contexts[r.scope][0]:'')
}
function gateSummary(d){
 return [gateLabel(d),d.once?'Once per empire':'Repeatable',...(gateRows(d).length?[(d.match==='any'?'Any of ':'All of ')+gateRows(d).map(r=>ruleText(r,d)).join(' / ')]:[])].join(' · ')
}
function checkRules(d){
 if(!clocks.some(([v])=>v===d.when)||!Array.isArray(gateRows(d))||gateRows(d).length>24||!['all','any',undefined].includes(d.match)||!['human','normal','ai','inherit',undefined].includes(d.audience)||![true,false,undefined].includes(d.once))throw Error('Check event timing and conditions.');
 const seen=new Set();
 for(const r of gateRows(d)){
  if(!r||!Object.hasOwn(gateFields,r.type)||typeof r.value!=='string'||typeof r.not!=='boolean')throw Error('Invalid event condition.');
  const [label,type]=gateFields[r.type],v=r.value;
  if(Object.hasOwn(modGates,r.type))validateModRule(r);else if(type==='role'){
   if(!/^[a-zA-Z0-9][A-Za-z0-9 ._'-]{0,59}$/.test(v))throw Error('Enter an empire role using letters A–Z, numbers, spaces or simple punctuation.');
   if(d.audience==='ai'&&!r.not)throw Error('AI empires cannot pick player roles. Choose a country flag instead.');
  }else if(type==='number'){
   if(!/^\d{1,6}$/.test(v))throw Error(label+' needs a nonnegative whole number.');
  }else if(['world','system','event'].includes(type)){
   if(!gateOptions(type,d).some(([x])=>x===v))throw Error(label+' needs an existing target. Edit the conditions for '+d.name+'.')
  }else if(type&&(!idOK.test(v)||v.length>150))throw Error('Choose a valid entry for “'+label+'”.');
  const key=Object.hasOwn(modGates,r.type)?modClause(r):r.type+'|'+v;
  if(seen.has(key))throw Error('Remove the duplicate condition for '+label+'.');seen.add(key)
 }
 if(d.audience==='inherit'&&d.when!=='linked')throw Error('Choose a standard empire audience for a scheduled event.');
 if(d.match!=='any'&&gateRows(d).filter(r=>r.type==='role'&&!r.not).length>1)throw Error('An empire can pick one role. Select Any to accept multiple roles.');
 if(['monthly','yearly'].includes(d.when)&&!d.once&&!gateRows(d).length)throw Error('A repeatable automatic event needs a condition. Otherwise it will fire every check.');
}
function checkAllRules(){
 const tags=worldChoices().map(v=>v[0]);
 if(tags.length!==new Set(tags).size)throw Error('Two worlds have the same event tag.');
 const roles=new Map();
 for(const d of tales.events){
  checkRules(d);
  for(const r of gateRows(d))if(r.type==='role'){
   const key=roleFlag(r.value);if(roles.has(key)&&roles.get(key)!==r.value)throw Error('Use consistent spelling for '+r.value+'.');
   roles.set(key,r.value)
  }
 }
 return [...roles]
}
function conditionLine(r){
 const v=r.value;
 const keyword={tech:'has_technology',civic:'has_valid_civic',auth:'has_authority',ethic:'has_ethic',origin:'has_origin',perk:'has_ascension_perk',countryFlag:'has_country_flag',globalFlag:'has_global_flag'};
 let clause;
 switch(r.type){
  case 'role':clause='has_country_flag = '+roleFlag(v);break;
  case 'earth':clause='any_owned_planet = { has_planet_flag = planet_earth }';break;
  case 'capital':clause='capital_scope = { has_planet_flag = planet_earth }';break;
  case 'world':case 'planetFlag':clause='any_owned_planet = { has_planet_flag = '+v+' }';break;
  case 'system':case 'systemFlag':case 'sol':clause='any_system_within_border = { has_star_flag = '+(r.type==='sol'?'sol':r.type==='system'?v+'_system':v)+' }';break;
  case 'years':clause='years_passed >= '+Number(v);break;
  case 'colonies':clause='num_owned_planets >= '+Number(v);break;
  case 'war':clause='is_at_war = yes';break;
  case 'subject':clause='is_subject = yes';break;
  case 'gestalt':clause='is_gestalt = yes';break;
  case 'done':clause='has_country_flag = '+flagSeen(taleFind('events',v));break;
  default:clause=Object.hasOwn(modGates,r.type)?modClause(r):keyword[r.type]+' = '+v;
 }
 return r.not?'NOT = { '+clause+' }':clause
}
function gateLines(d){
 const lines=[],aud=d.audience||(d.when==='linked'?'inherit':'human');
 if(aud!=='inherit')lines.push('is_country_type = default');
 if(aud==='human'||aud==='ai')lines.push('is_ai = '+(aud==='human'?'no':'yes'));
 if(d.once)lines.push('NOT = { has_country_flag = '+flagSeen(d)+' }');
 const all=gateRows(d).map(conditionLine);
 if(all.length&&d.match==='any')lines.push('OR = {',...all.map(x=>'    '+x),'}');
 else lines.push(...all);
 return lines.length?lines:['always = yes']
}
function gatedBody(b){
 return taggedWorld(b)&&tales.events.some(d=>gateRows(d).some(r=>r.type==='world'&&r.value===b.sfWorld))
}
function eventHooks(out,loc){
 if(!tales.events.length)return;
 const roles=checkAllRules(),triggers=[],actions=[],router=['namespace = sfsetup',''],test=['namespace = sfcheck',''];
 const starts=tales.events.filter(d=>d.when==='start');
 const direct=starts.filter(d=>!gateRows(d).some(r=>r.type==='role')),roleStarts=starts.filter(d=>!direct.includes(d));
 const legacy=direct.filter(d=>!d.audience||d.audience==='human');
 const others=direct.filter(d=>!legacy.includes(d));
 const entries=[];
 if(roles.length)entries.push('sfsetup.1');
 if(legacy.length)entries.push('sfchronicle.10000');
 if(others.length)entries.push('sfsetup.2');
 if(entries.length)actions.push('on_game_start_country = { events = { '+entries.join(' ')+' } }');
 for(const [clock,hook] of [['monthly','on_monthly_pulse_country'],['yearly','on_yearly_pulse_country']]){
  const ids=tales.events.filter(d=>d.when===clock).map(taleID);
  if(ids.length)actions.push(hook+' = {','    events = {',...ids.map(id=>'        '+id),'    }','}')
 }
 if(others.length)router.push('country_event = {','    id = sfsetup.2','    hide_window = yes','    is_triggered_only = yes','    trigger = { is_country_type = default }','    immediate = {',...others.map(d=>'        country_event = { id = '+taleID(d)+' days = 1 }'),'    }','}','');
 if(roles.length){
  loc['sfsetup.1.title']='Choose your empire for this story';
  loc['sfsetup.1.desc']='Which role does your empire play in this campaign? This choice only affects System Forge events. Your empire name, government and borders stay the same.';
  loc['sfsetup.1.skip']='None of these empires.';
  router.push('country_event = {','    id = sfsetup.1','    title = sfsetup.1.title','    desc = sfsetup.1.desc','    picture = GFX_evt_ship_in_orbit','    is_triggered_only = yes','    trigger = { is_ai = no is_country_type = default }');
  [...roles,[null,'None']].forEach(([flag,name],i)=>{
   const key=flag?'sfsetup.1.role'+i:'sfsetup.1.skip';if(flag)loc[key]=name;
   router.push('    option = {','        name = '+key,'        hidden_effect = {',...roles.map(([v])=>'            remove_country_flag = '+v));
   if(flag)router.push('            set_country_flag = '+flag);
   if(roleStarts.length)router.push('            if = {','                limit = { NOT = { has_country_flag = sf_role_selected } }',...roleStarts.map(d=>'                country_event = { id = '+taleID(d)+' days = 1 }'),'            }');
   router.push('            set_country_flag = sf_role_selected','        }','    }')
  });
  router.push('}','')
 }
 for(const d of tales.events){
  const key=gateName(d),probe='sfcheck.'+d.num;
  triggers.push(key+' = {',...gateLines(d).map(s=>'    '+s),'}','');
  loc[probe+'.title']='Test — '+d.name;
  loc[probe+'.yes']='This empire qualifies. The story still needs its scheduled check or a link from another event.';
  loc[probe+'.no']='This country does not meet the requirements. Check the empire type and conditions in TESTING.txt.';
  test.push('country_event = {','    id = '+probe,'    picture = GFX_evt_alien_ruins','    title = '+probe+'.title','    is_triggered_only = yes','    desc = { trigger = { '+key+' = yes } text = '+probe+'.yes }');
  const diagnose=(cond,tag,msg)=>{
   const locID=probe+'.'+tag;
   loc[locID]=msg;
   test.push('    desc = { trigger = { '+key+' = no '+cond+' } text = '+locID+' }')
  };
  if(d.once)diagnose('has_country_flag = '+flagSeen(d),'seen','This event has already fired for your empire. The once-per-empire rule prevents it from firing again.');
  if(d.match!=='any')gateRows(d).forEach((r,i)=>{
   const hint=r.type==='earth'&&!r.not?'Your empire must own Earth. Occupying it or holding the Sol starbase does not qualify.':r.type==='role'&&!r.not?'Select your story role using event sfsetup.1 in the console.':'Check your empire and the listed requirements.';
   diagnose('NOT = { '+conditionLine(r)+' }','missing'+i,'Unmet requirement — '+ruleText(r,d)+'. '+hint)
  });
  test.push('    desc = { trigger = { '+key+' = no } text = '+probe+'.no }','    option = { name = OK }','}','')
 }
 out['common/scripted_triggers/shcos_forge_conditions.txt']=triggers.join('\n');
 if(actions.length)out['common/on_actions/shcos_forge_start.txt']=actions.join('\n')+'\n';
 if(router.length>2)out['events/shcos_forge_setup.txt']=router.join('\n');
 out['events/shcos_forge_tests.txt']=test.join('\n')
}
function misharRules(){return [{type:'role',value:'Mishar Empire',not:false},{type:'earth',value:'',not:false}]}
function misharPreset(){
 return {...blankTale('events'),name:'Beneath a Foreign Sun',pic:'ocean',desc:'For generations the Mishar knew Earth through old diplomatic dispatches. Today a courier brought the first official letter from the new planetary administration. It contained a single question. What should become of the old embassies?',when:'monthly',once:true,audience:'human',match:'all',rules:misharRules(),choices:[{...basePrize(),text:'Open the archives to Mishar and human historians.',prize:'society_research',amount:350},{...basePrize(),text:'Turn the embassies into a shared memorial.',prize:'unity',amount:250}]}
}
function testReadme(root,full){
 const lines=['SYSTEM FORGE 0.8   /   STELLARIS 4.6','', 'Copy '+root+'.mod and the entire '+root+' folder together into your Stellaris user mod directory. Enable the local mod in a playset. Use a new campaign for startup events and role selection. Enable one Forge export at a time.',full?'This is a full map. Read START_HERE.txt for map requirements.':'This is a story pack. It uses your current map. It does not create planets or place systems.','', 'Automatic events run on their selected schedule. A linked event needs a call from another story. A once-only event records a flag on the recipient empire. Checking a trigger does not grant any reward.'];
 const roles=checkAllRules();
 if(roles.length)lines.push('','Human players choose their story role at game start. This is a manual choice. No empire names are compared. To reopen the choice in a non-Ironman test save, use the country console command event sfsetup.1 with no object selected.',...roles.map(([flag,name])=>'  '+name+'  /  '+flag));
 if(tales.events.some(d=>gateRows(d).some(r=>r.type==='earth')))lines.push('','Earth uses the planet_earth flag. Your empire must own the planet. Occupation or owning the Sol starbase alone does not count. A replacement Sol must keep the flag.');
 if(!full&&tales.events.some(d=>gateRows(d).some(r=>['world','system'].includes(r.type))))lines.push('','WARNING: Forge planet and system conditions need the matching tagged map. Use the full map ZIP to include it.');
 lines.push('','EVENTS','In a non-Ironman game, run the listed check command with no object selected to see whether your current country qualifies. A positive result is not a new trigger. It does not replay a missed day-one event.');
 for(const d of tales.events)lines.push('',d.name+'  /  '+taleID(d),gateSummary(d),'Check command    event sfcheck.'+d.num);
 lines.push('','FILES','common/on_actions schedules events. common/scripted_triggers contains conditions. events contains the actual event scripts and diagnostic events. localisation contains text. Only needed folders are included. Editor/Forge_project.json reopens the project in System Forge.');
 return lines.join('\n')+'\n'
}
