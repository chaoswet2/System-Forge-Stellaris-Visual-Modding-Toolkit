function blankTales(){return {events:[],sites:[],next:1}}
let tales=blankTales();
const taleFind=(k,id)=>tales[k]?.find(d=>d.id===id);
const taleID=d=>'sfchronicle.'+d.num;
const chapterID=(d,i)=>'sfdig.'+(d.num*10+i+1);
const followID=t=>taleFind('events',t.next);
function optionsIn(k,d){return k==='sites'?d.chapters:d.choices}
function referencesTo(k,id){
 const refs=k==='events'?linkedDesigns(id):[];if(k==='events')for(const e of tales.events)if(gateRows(e).some(r=>r.type==='done'&&r.value===id))refs.push(e.name+' (condition)');
 if(k==='sites')for(const s of systems)for(const {v,label} of bodyList(s))if(v.site===id)refs.push(s.name+' / '+label);
 for(const [kind,list] of [['events',tales.events],['sites',tales.sites],['anomalies',creations.anomalies]]){
  for(const t of list)if(optionsIn(kind,t).some(x=>kind==='sites'&&k==='mods'?x.rewards.some(r=>r.kind==='modifier'&&r.id===id):(k==='sites'?x.site:k==='mods'?x.mod:x.next)===id))refs.push(t.name)
 }
 return [...new Set(refs)]
}
function checkLink(t){
 if(t.next&&(!followID(t)||!Number.isInteger(t.delay)||t.delay<0||t.delay>36000))throw Error('Choose a saved follow-up event and a delay from 0 to 36,000 days.');
 if(t.site&&!taleFind('sites',t.site))throw Error('Choose a saved dig site.')
}
function validateTales(){
 if(!tales||!Array.isArray(tales.events)||!Array.isArray(tales.sites)||!Number.isInteger(tales.next)||tales.next<1||tales.next>9999)throw Error('Invalid event collection.');
 const nums=new Set(),ids=new Set(),text=(s,n=4200)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s);
 for(const k of ['events','sites'])for(const d of tales[k]){
  const site=k==='sites';
  if(!Number.isInteger(d.num)||d.num<1||d.num>=tales.next||nums.has(d.num)||d.id!==(site?'sfd_':'sfe_')+d.num||ids.has(d.id)||Object.hasOwn(db.sites,d.id))throw Error('Duplicate or invalid story ID.');
  ids.add(d.id);nums.add(d.num);
  if(!text(d.name,100)||!text(d.desc)||!pics().includes(d.pic))throw Error('Write a title and description, then select an illustration.');
  if(!site)checkRules(d)
  const a=optionsIn(k,d);
  if(!Array.isArray(a)||!a.length||a.length>(site?6:4))throw Error('Check the number of chapters or responses.');
  for(const [i,t] of a.entries()){
   if(site&&(!text(t.title,140)||!text(t.body)||!Number.isInteger(t.difficulty)||t.difficulty<1||t.difficulty>10))throw Error('Chapter '+(i+1)+' needs a title, text and difficulty from 1 to 10.');
   if(site){
    if(!text(t.text,200))throw Error('Chapter '+(i+1)+' needs a player button label.');
    checkChapter(t,i,d)
   }else if(!text(t.text,200)||!knownResources().includes(t.prize)||t.prize&&(!Number.isSafeInteger(t.amount)||t.amount<1||t.amount>1000000000))throw Error('Check label and reward '+(i+1)+'. Use positive whole amounts.');
   if(t.mod)throw Error('Unexpected modifier field in '+d.name+'.');
   checkLink(t)
  }
 }
 for(const a of creations.anomalies)for(const t of a.choices)checkLink(t);
 const seen=new Set(),done=new Set();
 function visit(d){
  if(done.has(d.id))return;
  if(seen.has(d.id))throw Error('This chain loops back to '+d.name+'. End one branch or choose a different event.');
  seen.add(d.id);for(const t of d.choices)if(t.next)visit(followID(t));seen.delete(d.id);done.add(d.id)
 }
 checkAllRules();tales.events.forEach(visit)
}
function connectTale(k,d,old){
 const prev=tales,was=old&&taleFind(k,old);
 tales=clone(tales);
 try{
  if(was)tales[k][tales[k].findIndex(x=>x.id===old)]=clone(d);
  else{
   if(k==='sites'&&cat.sites.includes(d.id))throw Error('This site ID is already in your catalog.');
   tales[k].push(clone(d));tales.next++
  }
  validateTales()
 }catch(e){tales=prev;throw e}
 if(k==='sites'&&!was)cat.sites.push(d.id)
}
function removeTale(k,id){
 const uses=referencesTo(k,id);if(uses.length)throw Error('Remove the link from '+uses.join(', ')+' first.');
 tales[k]=tales[k].filter(d=>d.id!==id);if(k==='sites')cat.sites=cat.sites.filter(x=>x!==id)
}
function callEvent(t){return 'country_event = { id = '+taleID(followID(t))+(t.delay?' days = '+t.delay:'')+' }'}
function taleFiles(){
 const out={},loc={},start=[],ev=['namespace = sfchronicle',''],dig=['namespace = sfdig',''],sites=[];
 for(const d of tales.events){
  const id=taleID(d);
  loc[id+'.title']=d.name;loc[id+'.desc']=d.desc;
  ev.push('country_event = {','    id = '+id,'    title = '+id+'.title','    desc = '+id+'.desc','    picture = '+pictureID(d.pic),'    is_triggered_only = yes');
  ev.push('    trigger = { '+gateName(d)+' = yes }','    immediate = { set_country_flag = '+flagSeen(d)+' }');
  d.choices.forEach((t,i)=>{
   const key=id+'.choice'+(i+1);loc[key]=t.text;
   ev.push('    option = {','        name = '+key);
   if(t.projectAction)ev.push('        '+linkedAction24(t.projectAction));
   if(t.prize)ev.push('        add_resource = { '+t.prize+' = '+t.amount+' }');
   if(t.next)ev.push('        '+callEvent(t));
   ev.push('    }')
  });
  ev.push('}','');if(d.when==='start'&&(!d.audience||d.audience==='human')&&!gateRows(d).some(r=>r.type==='role'))start.push(id)
 }
 if(start.length){

  ev.push('country_event = {','    id = sfchronicle.10000','    hide_window = yes','    is_triggered_only = yes','    trigger = { is_ai = no is_country_type = default }','    immediate = {',...start.map(id=>'        country_event = { id = '+id+' days = 1 }'),'    }','}')
 }
 for(const d of tales.sites){
  loc[d.id]=d.name;loc[d.id+'_desc']=d.desc;
  sites.push(d.id+' = {','    desc = '+d.id+'_desc','    picture = '+pictureID(d.pic),'    stages = '+d.chapters.length,'    weight = 0','    allow = { exists = leader leader = { leader_class = scientist } }','    visible = { default_site_visible_trigger = yes }');
  d.chapters.forEach((t,i)=>{
   const id=chapterID(d,i);
   sites.push('    stage = {','        difficulty = '+t.difficulty,'        icon = GFX_archaeology_runes_E'+(i+1),'        event = '+id,'    }');
   loc[id+'.name']=t.title;loc[id+'.desc']=t.body;loc[id+'.a']=t.text;
   dig.push('fleet_event = {','    id = '+id,'    title = '+id+'.name','    desc = '+id+'.desc','    picture = '+pictureID(d.pic),'    location = from','    archaeology = yes','    is_triggered_only = yes','    immediate = { fromfrom = { set_site_progress_locked = yes } }','    after = { fromfrom = { set_site_progress_locked = no } }','    option = {','        name = '+id+'.a');
   for(const effect of chapterEffects(t))dig.push('        '+effect);
   if(t.next)dig.push('        owner = { '+callEvent(t)+' }');
   dig.push('    }','}','')
  });
  sites.push('    on_roll_failed = {','        from = { standard_archaeological_site_on_roll_failed = { RANDOM_EVENTS = no_events } }','    }','}','')
 }
 if(tales.events.length)out['events/shcos_forge_chronicles.txt']=ev.join('\n');
 if(sites.length){
  out['common/archaeological_site_types/shcos_forge_sites.txt']=sites.join('\n');
  out['events/shcos_forge_excavations.txt']=dig.join('\n')
 }
 eventHooks(out,loc);
 const encode=v=>v.replaceAll('\\','\\\\').replaceAll('"','\\"').replace(/\r\n?|\n/g,'\\n').replaceAll('\t',' ');
 if(Object.keys(loc).length)for(const l of ['english','german'])out['localisation/'+l+'/shcos_forge_chapters_l_'+l+'.yml']='\uFEFFl_'+l+':\n'+Object.entries(loc).map(([k,v])=>' '+k+':0 "'+encode(v)+'"\n').join('');
 return out
}
