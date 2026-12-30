const econKind=d=>['buildings','districts','jobs'].includes(d.kind);
const jobRefs=id=>designs().filter(d=>d.jobs?.some(r=>r.id===id));
const econSets={research:'research',government:'government',unity:'unity',industrial:'manufacturing',mining:'resource',generator:'resource',farming:'resource',urban:'amenity'};
const basicJobs='miner technician farmer foundry artisan entertainer healthcare trader culture_worker soldier roboticist physicist biologist engineer bureaucrat clerk enforcer gas_refiner chemist translucer'.split(' ');
const econArt={jobs:basicJobs,buildings:['building_research_lab_1','building_mineral_purification_plant','building_institute','building_capital','building_energy_grid'],districts:['district_mining','district_city','district_generator','district_farming']};
function newEconomy(kind){
 const j=kind==='jobs';
 return {kind,key:'',name:'',desc:'',icon:econArt[kind][0],upkeep:[],produces:j?[{id:'minerals',amount:4}]:[],...j?{group:'worker',plural:''}:{days:360,housing:0,set:'research',cost:[{id:'minerals',amount:400}],requires:[],jobs:[]}}
}
function validateEconomy(d){
 const job=d.kind==='jobs',id=x=>typeof x==='string'&&idOK.test(x)&&x.length<180,txt=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x);
 if(!txt(d.desc,3500)||!id(d.icon))throw Error('Provide a description and valid icon ID.');
 if(job){
  if(!['worker','specialist'].includes(d.group)||!txt(d.plural,110))throw Error('Enter a plural job name and select a job category.');
 }else{
  if(!Object.hasOwn(econSets,d.set)||!Number.isInteger(d.days)||d.days<1||d.days>100000||!Number.isInteger(d.housing)||d.housing<0||d.housing>1000000)throw Error('Use whole days (1–100,000) and nonnegative whole housing.');
  if(!Array.isArray(d.requires)||new Set(d.requires).size!==d.requires.length||d.requires.some(x=>!id(x)))throw Error('Choose a different technology in each prerequisite row.');
 }
 for(const p of job?['produces','upkeep']:['cost','produces','upkeep','jobs']){
  const a=d[p];if(!Array.isArray(a)||a.some(r=>!r||!id(r.id)||!Number.isFinite(r.amount)||r.amount<=0||r.amount>10000000||(p==='jobs'?!Number.isInteger(r.amount):roundYield(r.amount)!==r.amount))||new Set(a.map(r=>r.id)).size!==a.length)throw Error('Check '+p+'. Use distinct IDs and positive amounts up to 10 million. Workforce must be whole. Resources allow three decimal places.')
 }
}
function economyFiles(d,loc){
 const id=gameKey(d),j=d.kind==='jobs',key=j?'job_'+id:id;
 loc[key]=d.name;loc[key+'_desc']=d.desc;if(d.kind==='districts')loc['mod_'+key+'_max_add']='Maximum '+d.name+' districts';
 if(j){loc[key+'_plural']=d.plural;loc['mod_'+key+'_add']=d.plural;loc['mod_'+key+'_per_pop']=d.plural+' per $VALUE$ Pops'}
 return {[j?'pop_jobs':d.kind]:economyScript(d)}
}
function economyScript(d){
 const j=d.kind==='jobs',b=d.kind==='buildings',lines=[gameKey(d)+' = {'],add=x=>lines.push('    '+x);
 if(j){
  add('category = '+d.group);add('is_capped_by_modifier = yes');
  add('swappable_data = { default = { icon = '+d.icon+' building_icon = '+(d.group==='worker'?'building_mineral_purification_plant':'building_research_lab_1')+' condition_string = '+d.group.toUpperCase()+'_JOB_TRIGGER } }');
  add('possible_pre_triggers = { has_owner = yes is_being_purged = no is_being_assimilated = no is_sapient = yes }');
  add('possible_precalc = can_fill_'+d.group+'_job');
  if(d.group==='specialist')add('possible = { complex_specialist_job_check_trigger = yes }');
  add('weight = { weight = @'+d.group+'_job_weight }')
 }else{
  add('icon = '+d.icon);add('base_buildtime = '+d.days);
  if(b){add('can_build = yes');add('category = '+econSets[d.set]);add('building_sets = { '+d.set+' }')}
  else{add('is_uncapped = { always = '+(capacitySources(gameKey(d)).length?'no':'yes')+' }');add('zone_slots = { slot_empty }')}
  add('potential = { '+(b?'':'uses_district_set = standard ')+'exists = owner owner = { is_gestalt = no } }');
  if(d.requires.length)add('prerequisites = { '+d.requires.map(id=>'"'+id+'"').join(' ')+' }');
  if(d.jobs.length||d.housing){
   add('planet_modifier = {');if(d.housing)add('    planet_housing_add = '+d.housing);
   for(const r of d.jobs)add('    job_'+r.id+'_add = '+r.amount);add('}')
  }
 }
 add('resources = {');add('    category = planet_'+d.kind);
 for(const p of ['cost','produces','upkeep'])if(d[p]?.length)add('    '+p+' = { '+d[p].map(r=>r.id+' = '+r.amount).join(' ')+' }');
 add('}');return lines.join('\n')+'\n}'
}
function economyFields(d,field,pair,handlers){
 const j=d.kind==='jobs',b=d.kind==='buildings',opts=a=>a.map(x=>[x,friendly(x)]);
 const art=textureList().map(r=>r.id).filter(p=>p.toLowerCase().includes('/icons/'+d.kind+'/')&&/\/\w+\.dds$/i.test(p)).map(p=>p.split('/').pop().slice(0,-4));
 let h=field(d,'desc','Description','designText','area');
 const image=field(d,'icon','Icon ID','ecoIcon').replace('<input ','<input list="ecoArt" ')+'<datalist id="ecoArt">'+[...new Set([...econArt[d.kind],...art])].map(a=>'<option value="'+esc(a)+'"></option>').join('')+'</datalist>';
 h+=pair(image,j?field(d,'group','Stratum','ecoGroup',opts(['worker','specialist'])):field(d,'days','Build time · days','ecoDays','number'));
 if(j)h+=field(d,'plural','Plural name','ecoPlural')+'<p>Monthly values per 100 workforce. This job needs a building or district to provide positions.</p>';
 else h+=pair(field(d,'housing','Housing · raw units','ecoHousing','number'),b?field(d,'set','Building set','ecoSet',opts(Object.keys(econSets))):'<p>Standard worlds only</p>')+'<p>Available to regular, non-gestalt empires.</p>'+requireFields(d,handlers);
 const resources='energy minerals food alloys consumer_goods unity physics_research society_research engineering_research trade exotic_gases rare_crystals volatile_motes sr_zro sr_dark_matter sr_living_metal nanites'.split(' ');
 resources.push(...projectResources());for(const row of records('stock'))if(!resources.includes(row.id))resources.push(row.id);
 const pool=[...new Set([...designs().filter(x=>x.kind==='jobs').map(gameKey),...basicJobs,...media().filter(r=>r.type==='job').map(r=>r.id)])];
 for(const [p,label] of Object.entries({jobs:'Job capacity · workforce',cost:'Construction cost',produces:'Monthly production',upkeep:'Monthly upkeep'})){
  if(!d[p])continue;
  const isJob=p==='jobs',ids=isJob?pool:resources;
  h+='<hr><div class="row"><strong>'+label+'</strong>'+sButton('plus'+p,isJob?'＋ Job':'＋ Resource','lib')+'</div><datalist id="bank'+p+'">'+ids.map(id=>'<option value="'+esc(id)+'">'+esc(isJob?designs().find(x=>gameKey(x)===id)?.name||friendly(id):resourceName(id))+'</option>').join('')+'</datalist>';
  if(isJob)h+='<p>100 workforce gives one full unit of output. Select a saved job or enter its ID without job_.</p>';
  if(isJob)h+=quickLinks16(d,handlers,'jobs');
  d[p].forEach((r,i)=>{
   const a=p+i;
   h+='<div class="digAward quantity">'+field(r,'id',isJob?'Job ID':'Resource ID',a).replace('<input ','<input list="bank'+p+'" ')+field(r,'amount',isJob?'Workforce':'Amount',a+'amount','number')+sButton('cut'+a,'Remove','danger')+'</div>';
   handlers.push(()=>$('cut'+a).onclick=()=>{d[p].splice(i,1);drawDesign()})
  });
  handlers.push(()=>$('plus'+p).onclick=()=>{d[p].push({id:ids.find(id=>!d[p].some(x=>x.id===id))||'',amount:isJob?100:1});drawDesign()})
 }
 return h+'<p>External IDs need their source mod enabled. Check spelling before exporting.</p>'
}
function monthly16(d){
 const net=new Map(),unknown=[];
 function count(x,n){for(const p of ['produces','upkeep'])for(const r of x[p])net.set(r.id,(net.get(r.id)||0)+n*r.amount*(p==='upkeep'?-1:1))}
 count(d,1);
 for(const r of d.jobs||[]){
  const j=designs().find(a=>a.kind==='jobs'&&gameKey(a)===r.id);
  if(j)count(j,r.amount/100);else unknown.push(r.id)
 }
 return {net:[...net].map(([id,v])=>({id,amount:Math.round(v*100000)/100000})),unknown}
}
function previewDesign(d){
 if(extraKind(d))return extraPreview(d);
 const k=d.kind,find=id=>designs().find(x=>gameKey(x)===id)?.name||friendly(id)||'Select an ID';
 let h='<div class="eyebrow">LIVE PREVIEW &nbsp; / &nbsp; '+editors[k]+'</div><h2>'+esc(d.name||'Untitled')+'</h2><small>'+esc(gameKey(d))+'</small><p style="white-space:pre-wrap">'+esc(d.desc||'')+'</p>';
 const line=(a,v)=>'<div class="flow"><span>'+esc(String(a))+'</span><strong class="'+(String(v).startsWith('-')?'minus':'')+'">'+esc(String(v))+'</strong></div>';
 const part=(title,body)=>body?'<section><b>'+esc(title)+'</b>'+body+'</section>':'';
 const stats=x=>x.stats.map(r=>line(effectTable(d)[r.key]||r.key,(r.value>0?'+':'')+r.value+(r.key.endsWith('_add')?'':'%'))).join('');
 const linked=(label,a)=>part(label,a.map(x=>line(x.name,editors[x.kind])).join(''));
 h+=previewArt(d.icon,k)+(k==='origins'?previewArt(d.pic,'event'):'');
 if(k==='trees'){
  d.nodes.forEach((x,i)=>{
   const parent=shapes[d.shape][i-1];
   h+=part((!i?'Adopt':i===6?'Finish':i)+' · '+x.name,'<small>'+(!i?'Start here':i===6?'All five unlocked'+(d.perk?' · +1 ascension perk slot':''):'↳ '+esc(d.nodes[parent].name))+'</small>'+stats(x))
  });return h
 }
 if(econKind(d)){if(k==='districts'){const sources=capacitySources(gameKey(existing||d));h+=sources.length?linked('Capacity from deposits',sources):line('Capacity','Uncapped until linked in Deposits')}
  const res=(a,sign)=>a.map(r=>line(resourceName(r.id),sign?(r.amount>0?'+':'')+r.amount:r.amount)).join('');
  if(k==='jobs')h+=line('Stratum',friendly(d.group))+linked('Employed by',jobRefs(gameKey(existing||d)))+'<small>Per 100 workforce</small>';
  else h+=line('Construction',d.days+' days')+line(k==='buildings'?'Building set':'Worlds',k==='buildings'?friendly(d.set):'Standard')+line('Housing',d.housing)+part('Build cost',res(d.cost))+part('Workforce',d.jobs.map(r=>line(find(r.id),r.amount)).join(''));
  h+=part('Direct production',res(d.produces))+part('Upkeep',res(d.upkeep));
  const {net,unknown}=monthly16(d);
  h+=part(unknown.length?'Partial monthly balance':'Monthly balance',res(net,true)+'<small>'+(k==='jobs'?'Per 100 workforce':'Full staffing')+' · before modifiers'+(unknown.length?'. Excludes external jobs — '+esc(unknown.join(', ')):'')+'</small>')
 }else if(k==='tech'){
  h+=line(friendly(d.area)+' · Tier '+d.tier,friendly(d.category))+line('Research cost',d.cost)+line(d.rare?'Rare · draw weight':'Draw weight',d.weight)+part('Effects',stats(d))+linked('Unlocks',techRefs(gameKey(existing||d)))
 }else{
  h+=line('Available to',(k==='traits'?species14:auth14)[d.group])+line('Random selection',d.random?'Yes':'No');
  if(k==='origins')h+=line('Start',systems.find(x=>x.key===d.system)?.name||'Normal selection')+line('Opening event',tales.events.find(x=>x.id===d.event)?.name||'None');
  else h+=line('Point cost',d.cost);
  h+=part('Effects',stats(d))
 }
 if(d.requires)h+=part('Required technology',d.requires.length?d.requires.map(id=>line(find(id),'◆')).join(''):'<small>None</small>');
 return h
}

function quickLinks16(d,handlers,kind){
 const jobs=kind==='jobs',choices=designs().filter(x=>x.kind===kind&&x!==existing);
 if(!choices.length)return '';
 let html='<div class="tools"><small>From this project</small>';
 choices.forEach((x,i)=>{
  const key=gameKey(x),id='pick'+kind+i;
  html+='<button type="button" class="lib" id="'+id+'" title="'+esc(key)+'">＋ '+esc(x.name)+'</button>';
  handlers.push(()=>$(id).onclick=()=>{
   const ids=jobs?d.jobs.map(r=>r.id):d.requires;
   if(ids.includes(key))return studioError(x.name+' is already listed.');
   const blank=ids.indexOf('');
   if(jobs){if(blank<0)d.jobs.push({id:key,amount:100});else d.jobs[blank].id=key}
   else d.requires[blank<0?ids.length:blank]=key;
   drawDesign()
  })
 });
 return html+'</div>'
}
