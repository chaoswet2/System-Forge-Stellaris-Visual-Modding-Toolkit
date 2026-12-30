// Homeworld is a property of the actual body so moving or renaming it is safe.
function worldRows(s){return bodyList(s).filter(r=>!r.path.startsWith('s'))}
function startingWorld(s){return s&&worldRows(s).find(r=>r.v.startWorld===true)?.v}
function isStart(s){return !!startingWorld(s)}
function mapDesigns(){return systems.filter(s=>!isStart(s))}
function homeConflict(b){
 if(inhabited(b))return 'remove assigned inhabitants';
 if(b.anomaly&&b.anomaly!=='none')return 'remove the anomaly';
 if(lookup('classes',b.cls).tag!=='Colonizable'&&Object.hasOwn(db.classes,b.cls))return 'choose a habitable class';
 if(!idOK.test(b.cls))return 'choose a planet class';
 return ''
}
function validateStart(s,warn){
 const rows=worldRows(s);
 if(rows.some(({v})=>v.startWorld!=null&&typeof v.startWorld!=='boolean')||
    ['adaptClimate','vanillaStart','noNeighbors'].some(k=>s[k]!=null&&typeof s[k]!=='boolean'))
  throw Error('Invalid empire start settings in '+s.name);
 if(rows.filter(({v})=>v.startWorld).length>1)throw Error('Choose a single homeworld for '+s.name);
 const b=startingWorld(s);if(!b)return;
 const error=homeConflict(b);
 if(error)throw Error(b.name+' — '+error+' or turn off Empire starting system.');
 if([s,...rows.map(r=>r.v)].some(x=>/\b(?:home_planet|starting_planet|usage)\s*=/.test(strip(x.extra))))throw Error(s.name+' — remove manual home planet or usage entries in Advanced script. Forge sets these for you.');
 if(!Object.hasOwn(db.classes,b.cls))warn.add(b.name+' — verify that your mod allows a homeworld of this class.');
 if(s.adaptClimate&&b.style)warn.add(b.name+' — this landscape needs '+b.cls+'. Match the empire climate to that class or keep the designed class.');
 if(oreEntries(b).length)warn.add(b.name+' — orbital resources on the homeworld may be inaccessible.');
 if(s.vanillaStart)warn.add(s.name+' — the standard resource setup can replace deposits. Assigned anomalies are revealed separately at game start.');
 if(b.size<10)warn.add(b.name+' is unusually small for an empire capital. Check its size.')
}
function startEffects(s){
 const a=['every_neighbor_system = {','    set_star_flag = empire_cluster','    every_neighbor_system = { set_star_flag = empire_cluster }','}'];
 if(s.vanillaStart)a.push('generate_home_system_resources = yes');
 return a
}
function startNeighbors(s,out){
 if(s.noNeighbors)return;
 for(const [n,id] of [[2,'neighbor_t1'],[1,'neighbor_t1_first_colony']]){
  out.push('    neighbor_system = {','        trigger = { num_guaranteed_colonies >= '+n+' }','        hyperlane_jumps = { min = 1 max = 3 }','        initializer = "'+id+'"','    }')
 }
}
function startingHelp(list,withMap=false){
 const starts=list.filter(isStart);
 if(!starts.length)return '';
 return (withMap?seatHelp():'')+'\n\nEMPIRE CREATION\nCreate or edit an empire. In the homeworld settings, select a starting solar system below. Set the star and planet names in empire creation too if you want to keep those names. Choose a matching climate for a fixed class. Use a standard origin for testing. Some origins and scenarios control the start. Forge does not place another copy on the map.\n'+
 starts.map(s=>s.name+'  /  '+startingWorld(s).name+'  /  '+(s.adaptClimate?'Empire climate':startingWorld(s).cls)+'  /  '+(s.vanillaStart?'Standard resources':'Designed resources')+(arrivals(s).length?'\n    '+arrivalText(s):'')).join('\n')
}
function startPack(){
 checkAll();
 const list=systems.filter(isStart);
 if(!list.length)throw Error('Choose a homeworld in at least one system first.');
 return namedPack(genericPack(list),false,true)
}
function updateStartPanel(){
 const s=sys(),b=startingWorld(s),rows=worldRows(s);
 $('startPanel').className=b?'enabled':'';
 $('startState').textContent=b?'★ '+b.name:'Off';
 $('startSettings').hidden=!b;
 const choices=[new Option('Off · regular system','',false,!b)];
 for(const {v,label,path} of rows){
  const why=homeConflict(v);
  const title=label+' · '+v.cls.replace(/^pc_/,'')+(why?' — '+why:'');
  const o=new Option(title,path,false,v===b);
  o.disabled=!!why&&v!==b;o.title=title;choices.push(o)
 }
 $('homeChoice').replaceChildren(...choices);
 $('homeChoice').disabled=!rows.length;
 if(b)$('startDiscoveries').textContent=arrivalText(s);
 $('homeClass').value=s.adaptClimate?'ideal':'fixed';
 $('startResources').checked=!!s.vanillaStart;
 $('startNeighbors').checked=!s.noNeighbors;
 const msg=$('homeHint');
 msg.className=b&&homeConflict(b)?'bad':'';
 msg.textContent=!b?(rows.some(r=>!homeConflict(r.v))?'Pick a planet or moon to list this system alongside Sol.':'Add a habitable planet or moon without assigned inhabitants or an anomaly.'):
  homeConflict(b)?b.name+' — '+homeConflict(b)+'.':
  'Choose “'+s.name+'” in empire creation. '+(s.adaptClimate?'The empire sets the homeworld class.':'Match the empire climate to '+b.cls+'.')+(data.loose?' Attach a galaxy to set a fixed position.':'');
 seatMenu('playerStart');$('seatHint').textContent=seatInfo();
 $('resourceHint').textContent=s.vanillaStart?'Stellaris can replace deposits and block random anomalies.':'Keeps designed deposits. No standard resource package is requested.';
 const count=systems.filter(isStart).length;
 $('exportStarts').hidden=!count;
 $('exportStarts').textContent='Export starts ZIP ('+count+')';
 $('mapLabel').textContent=playerSeat()===s?'Map position · Player start':b?'Map position · Standby':'Map position'
}
function wireStarts(){
 wirePlayerSeat();
 $('homeChoice').onchange=e=>{
  const rows=worldRows(sys()),path=e.target.value,target=rows.find(r=>r.path===path)?.v;
  if(path&&(!target||homeConflict(target))){updateStartPanel();return}
  for(const {v} of rows)delete v.startWorld;
  if(target){
   target.startWorld=true;
   if(sys().playerSlot===undefined&&systems.some(s=>s!==sys()&&isStart(s)&&s.playerSlot!==undefined))sys().playerSlot=false
  }
  else delete sys().playerSlot;
  render();forgeStatus(target?sys().name+' added to empire creation. Save your project to keep this choice.':'Regular system restored.')
 };
 for(const [id,k] of [['homeClass','adaptClimate'],['startResources','vanillaStart'],['startNeighbors','noNeighbors']]){
  $(id).onchange=e=>{sys()[k]=k==='adaptClimate'?e.target.value==='ideal':k==='noNeighbors'?!e.target.checked:e.target.checked;render();forgeStatus('Unsaved starting system settings.')}
 }
 $('exportStarts').onclick=safe(()=>{
  if(playerSeat()&&!confirm('This ZIP omits the galaxy and fixed position. Choose Export mod ZIP to play at the selected coordinates. Continue without a map?'))return;
  if(!approve())return;
  const files=startPack(),name=Object.keys(files).find(f=>f.endsWith('.mod')&&!f.includes('/')).slice(0,-4);
  download(name+'.zip',zip(files));forgeStatus('Exported starting systems with project stories and no map. Enable just this version for testing.')
 })
}
