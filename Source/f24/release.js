const undoStack=[],redoStack=[];
let lastStamp24=0,current20=saved(),pending20,saveTimer20,revision20=0;
function historyButtons(){
 $('undo20').disabled=!undoStack.length;$('redo20').disabled=!redoStack.length
}
function trim20(rows){
 let left=48*1024*1024;
 for(let i=rows.length-1;i>=0;i--){left-=rows[i].length;if((left<0&&i!==rows.length-1)||rows.length-i>30){rows.splice(0,i+1);break}}
}
function record20(){
 const text=saved();if(text===current20)return;
 undoStack.push(current20);trim20(undoStack);redoStack.length=0;current20=text;historyButtons();scheduleBackup()
}
function restore20(text){
 const focus=sys()?.key;
 restore(text,true);refreshWorkspace(workView);
 const ix=systems.findIndex(x=>x.key===focus);
 if(ix>=0&&workView==='systems'){idx=ix;selection=[];render()}
 current20=saved();historyButtons()
}
function travel20(forward=false){
 record20();const a=forward?redoStack:undoStack,b=forward?undoStack:redoStack;
 if(!a.length)return;
 const old=current20;restore20(a.at(-1));a.pop();b.push(old);trim20(b);historyButtons();scheduleBackup();
 forgeStatus(forward?'Change reapplied.':'Change undone.')
}
function scheduleBackup(){
 if(typeof clearTimeout==='undefined')return;
 clearTimeout(saveTimer20);saveTimer20=setTimeout(()=>backup20(),800)
}
function backupDB20(){
 return new Promise((ok,bad)=>{
 const req=indexedDB.open('SystemForgeSnapshots',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'stamp'});
 req.onerror=()=>bad(req.error);req.onsuccess=()=>ok(req.result)
 })
}
function storage20(row){
 return backupDB20().then(db20=>new Promise((resolve,reject)=>{
  const t=db20.transaction('projects',row?'readwrite':'readonly'),store=t.objectStore('projects');let result=[];
  if(row){store.put(row);const ids=store.getAllKeys();ids.onsuccess=()=>{for(const key of ids.result.slice(0,-8))store.delete(key)}}
  else {const q=store.getAll();q.onsuccess=()=>result=q.result.reverse()}
  t.oncomplete=()=>{db20.close();resolve(result)};t.onabort=()=>{db20.close();reject(t.error)}
 }))
}
async function backup20(){
 const rev=++revision20;
 try{
  const stamp=Math.max(Date.now(),lastStamp24+1);lastStamp24=stamp;await storage20({stamp,title:projectTitle(),text:current20});
  if(rev===revision20)$('autos20').textContent='Local backup · '+new Date(stamp).toLocaleTimeString()
 }catch{$('autos20').textContent='Automatic backup unavailable · use Save project'}
}
async function recovery20(){
 let rows;
 try{rows=await storage20()}catch{throw Error('This browser blocked local backups. Use Save project and Open project.')}
 if(!rows.length)return forgeStatus('No backups yet in this browser.');
 $('recoveryRows').innerHTML=rows.map(({title,stamp},i)=>'<div class="shelfBox"><b>'+esc(title)+'</b><p>'+esc(new Date(stamp).toLocaleString())+'</p>'+sButton('rb'+i,'Restore','main')+' '+sButton('dl'+i,'Download JSON')+'</div>').join('');
 rows.forEach((r,i)=>{
  $('dl'+i).onclick=()=>download('Forge_backup_'+r.stamp+'.json',r.text);
  $('rb'+i).onclick=safe(()=>{if(!confirm('Restore this backup? Undo returns to the current project.'))return;record20();const old=current20;restore20(r.text);undoStack.push(old);redoStack.length=0;historyButtons();$('recoverDialog').close();scheduleBackup()})
 });
 $('recoverDialog').showModal()
}
$('cancelRecover').onclick=()=>$('recoverDialog').close();
$('undo20').onclick=safe(()=>travel20());$('redo20').onclick=safe(()=>travel20(true));$('recovery20').onclick=safe(recovery20);historyButtons();
if(document.addEventListener){
 let busy=false;
 const capture=()=>{try{record20()}catch(e){$('autos20').textContent='Could not snapshot · '+e.message}};
 const defer=e=>{
  if(['undo20','redo20','recovery20'].includes(e.target?.id)||busy)return;
  clearTimeout(pending20);pending20=setTimeout(capture,e.type==='input'?450:15)
 };
 for(const name of ['click','change','input','pointerup','close','drop'])document.addEventListener(name,defer,true);
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('dialog[open]'))return;
  const key=e.key.toLowerCase();if(!['z','y'].includes(key))return;
  if(e.target.matches('input,textarea,[contenteditable=true]'))return;
  e.preventDefault();busy=true;try{travel20(key==='y'||e.shiftKey)}finally{busy=false}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden){capture();clearTimeout(saveTimer20);if(undoStack.length)backup20()}});
 window.addEventListener('pagehide',()=>{capture();if(undoStack.length){clearTimeout(saveTimer20);backup20()}});
 if(!('indexedDB' in window))$('autos20').textContent='Local storage unavailable · save manually'
}
function audit20(){
 const rows=[],ids=new Map(),add=(level,label,text,k,obj)=>rows.push({level,label,text,k,obj});
 const issue=(label,id,k,x)=>{if(ids.has(id))add('Error',label,'Duplicate script ID '+id+' also belongs to '+ids.get(id),k,x);else ids.set(id,label)};
 const check=(fn,name,k,x)=>{try{fn()}catch(e){add('Error',name,e.message,k,x)}};
 const built=new Set(designs().map(gameKey));
 const conflicts=new Map();
 for(const x of symbols()){
  if(['countryFlag','planetFlag','systemFlag','globalFlag','variable'].includes(x.type))continue;
  const key=x.type+'|'+x.id,old=conflicts.get(key);
  if(old&&old!==x.source)add('Warning',x.id,'Defined in '+old+' and '+x.source+'. Check load order.','graphics');
  conflicts.set(key,x.source)
 }
 const scanIds=new Set([...symbols().map(x=>x.id),...media().map(x=>x.id)]);
 const allowedTech=new Set([...gateCatalog.tech,...scanIds,...built]);
 const allowedStock=new Set([...oreKeys(),...knownResources()]);
 const knownJob=new Set([...basicJobs,...vanillaJobs20,...built,...scanIds]);
 function reference(id,known,name,k,obj){
  if(!id||known.has(id))return;
  const internal=id.startsWith(designPrefix()+'_')||Object.values(extraPrefixes).concat(['tech','trait','civic','origin','building','district']).some(p=>id.startsWith(p+'_'+designPrefix()+'_'));
  add(internal?'Error':'Warning',name,(internal?'Missing project reference · ':'Unknown external ID · ')+id,k,obj)
 }
 for(const s of systems){
  issue(s.name,s.key,'systems',s);
  for(const note of orbitalCautions(s))add('Warning',s.name,note,'systems',s);
  for(const {b} of indexOrbits(s))if(b.moons.length&&b.moons.reduce((sum,m)=>sum+m.gap,0)>=Math.max(b.gap,25))add('Warning',s.name,'Check the outer moon orbit around '+b.name+'.','systems',s);
  for(const {v,label} of bodyList(s)){
   for(const id of deposits(v)){
    const d=featureById(id);
    if(!d&&id.startsWith('d_'+designPrefix()+'_')&&!cat.deposits.includes(id))add('Error',label,'Missing project deposit · '+id,'systems',s);
    if(d&&v.cls&&Object.hasOwn(db.classes,v.cls)&&(d.mode==='surface')!==(lookup('classes',v.cls).tag==='Colonizable'))add('Warning',label,d.name+(d.mode==='surface'?' needs a colony for its effects.':' may be inaccessible on a colonizable world.'),'systems',s);
   }
   if(v.cls&&!cat.classes.includes(v.cls))add('Warning',label,'Scan the mod supplying '+v.cls,'systems',s);
   for(const m of v.customOre||[])reference(m.key,allowedStock,label,'systems',s)
  }
 }
 for(const d of designs()){
  const id=gameKey(d),k=d.kind;
  issue(d.name,id,k,d);check(()=>checkDesign(d),d.name,k,d);
  if(scanIds.has(id))add('Warning',d.name,'Overrides a scanned definition · '+id,k,d);
  for(const ref of d.requires||[])reference(ref,allowedTech,d.name,k,d);
  for(const x of d.jobs||[])reference(x.id,knownJob,d.name,k,d);
  if(k==='features')for(const x of d.caps)reference(x.id,new Set(districtChoices().map(a=>a[0])),d.name,k,d);
  for(const a of [d.cost,d.upkeep,d.produces])if(Array.isArray(a))for(const x of a)reference(x.id,allowedStock,d.name,k,d);
  for(const v of [d.price,d.reward])reference(v,allowedStock,d.name,k,d);
  if(k==='tech'&&!d.stats.length&&!techRefs(id).length&&!designRules(d).length)add('Info',d.name,'No project unlocks or bonuses yet.',k,d);
  if(k==='jobs'&&!jobRefs(id).length)add('Info',d.name,'No building or district supplies this job.',k,d);
  if(k==='resources'&&!d.icon)add('Info',d.name,'Using the automatic crystal icon.',k,d);
  if(k==='resources'&&d===autoResources()[0])add('Info',d.name,'Exports shared top bar and sector lists. Only one mod can supply these files. Scan compatible lists before export or use an external UI patch.',k,d);
  if(k==='panels')add('Info',d.name,'Requires manual integration into a game window.',k,d);
  if(k==='species'){
   reference(d.list,new Set([...built,...scanIds,...vanillaLists20]),d.name,k,d);
   for(const t of listNames(d.traits))reference(t,new Set([...built,...scanIds,...vanillaTraits20]),d.name,k,d)
  }
 }
 for(const k of ['mods','anomalies','sites','events'])for(const x of tales[k]||creations[k]){
  issue(x.name,x.id,k,x);
  if(k==='events'){
   check(()=>checkRules(x),x.name,k,x);
   for(const r of x.rules||[]){
    if(r.type==='tech')reference(r.value,allowedTech,x.name,k,x);
    if(r.type==='stock')reference(r.value,allowedStock,x.name,k,x);
    if(r.type==='mega')reference(r.value,new Set([...cat.megas,...ownKind('megas').flatMap(x=>[gameKey(x),gameKey(x)+'_site'])]),x.name,k,x);
    if(['trigger','variable'].includes(r.type)&&!records(r.type).some(y=>y.id===r.value))add('Warning',x.name,'Verify external '+r.type+' · '+r.value,k,x)
   }
  }else if(!(k==='sites'?referencesTo(k,x.id):contentRefs(k,x.id)).length)add('Warning',x.name,'No assignment or story link.',k,x)
 }
 check(()=>{for(const note of checkAll())add('Warning','Project',note)},'Project');
 if(data.ext&&!data.txt)add('Error','Galaxy','Import the matching scenario TXT before exporting.','galaxy');
 if(!systems.length&&!contentCount()&&data.loose)add('Info','New project','Create a system or definition before export.');
 else if(!rows.some(r=>r.level==='Error'))check(()=>{
  const files=outputs();
  for(const [path,value] of Object.entries(files)){
   if(typeof value!=='string'||path.startsWith('Editor/'))continue;
   if(/\.(txt|gui|gfx)$/.test(path)&&path.includes('/')&&!balanced(value))add('Error',path,'Unbalanced script braces.');
   if(path.endsWith('.yml')&&!value.startsWith('\uFEFF'))add('Error',path,'Missing localisation encoding marker.')
  }
 },'Export preview');
 audit24(add);
 for(const name of sources)add('Info',name,'Scanned source. Confirm the required playset and load order.','graphics');
 return rows
}
function validation20(){
 const rows=audit20(),count=l=>rows.filter(r=>r.level===l).length;
 $('forgeShelf').innerHTML='<div class="shelfBox"><div class="row"><h2>Project validation</h2>'+sButton('run20','Validate project','main')+'</div><p>'+count('Error')+' errors · '+count('Warning')+' warnings · '+count('Info')+' notes</p><p>Checks saved definitions and exports locally. Mod installation, scope and gameplay still need in-game testing.</p></div>'+(!count('Error')?'<div class="shelfBox" style="color:#7de3ca">✓ No blocking issues detected</div>':'')+rows.map((r,i)=>'<div class="shelfBox"><div class="row"><strong style="color:'+({Error:'#ff987e',Warning:'#f1ca83',Info:'#85c9f5'})[r.level]+'">'+r.level+' · '+esc(r.label)+'</strong>'+(r.k?sButton('go20'+i,'Open','lib'):'')+'</div><p>'+esc(r.text)+'</p></div>').join('');
 logBox24();$('run20').onclick=validation20;
 rows.forEach((r,i)=>{if(r.k)$('go20'+i).onclick=()=>{
  if(r.k==='files24'){filePick24=r.obj||0;return openDesk('files24')}if(r.k==='systems'){idx=systems.indexOf(r.obj);selection=[];targetSun=0}
  openDesk(r.k);
  if(editors[r.k])editDesign(r.k,r.obj);else if(['events','sites'].includes(r.k))startTale(r.k,r.obj);else if(['anomalies','mods'].includes(r.k))startCreation(r.k,r.obj)
 }})
}
let chartMode20='tech',from20=0,to20=1,choice20=0;
function visual20(){
 const tech=chartMode20==='tech',items=tech?ownKind('tech'):tales.events;
 const rows=items.map((d,i)=>[i,d.name]),links=[];
 if(!items[from20])from20=0;if(!items[to20])to20=items.length>1?1:0;
 const source=items[from20],choices=source?.choices||[];if(!choices[choice20])choice20=0;
 items.forEach((d,i)=>{
  if(tech)for(const id of d.requires){const j=items.findIndex(x=>gameKey(x)===id);if(j>=0)links.push([j,i])}
  else d.choices.forEach((c,n)=>{const j=items.findIndex(x=>x.id===c.next);if(j>=0)links.push([i,j,n])})
 });
 const depths=items.map(()=>0);
 for(let pass=0;pass<items.length;pass++){let changed=false;for(const [a,b] of links)if(depths[b]<=depths[a]){depths[b]=depths[a]+1;changed=true}if(!changed)break}
 const cols=[],pos=depths.map(level=>{cols[level]=(cols[level]||0)+1;return [18+264*level,22+95*(cols[level]-1)]});
 const ids=items.map(d=>tech?gameKey(d):d.id);
 const layout=tales.layout25?.[chartMode20]||{};
 pos.forEach((v,i)=>{const a=layout[ids[i]];if(Array.isArray(a)&&a.length===2&&a.every(n=>Number.isFinite(n)&&n>=0&&n<=50000))pos[i]=a.slice()});
 const width=Math.max(540,...pos.map(v=>v[0]+380)),height=Math.max(330,...pos.map(v=>v[1]+216));
 const lines=links.map(([a,b,n],j)=>{
  const [x,y]=pos[a],[u,v]=pos[b];return '<path id="edge25x'+j+'" d="M'+(x+192)+' '+(y+28)+' C '+(x+239)+' '+(y+28)+' '+(u-46)+' '+(v+28)+' '+(u-6)+' '+(v+28)+'" fill="none" stroke="#52cbb5" stroke-width="2" marker-end="url(#end20)"><title>'+esc(tech?'Prerequisite':items[a].choices[n].text)+'</title></path>'
 }).join('');
 const node=items.map((d,i)=>'<button class="node20" id="node20'+i+'" style="left:'+pos[i][0]+'px;top:'+pos[i][1]+'px;border-color:'+(i===from20?'#70e1c4':i===to20?'#ecc689':'#33536b')+'"><small>'+esc(tech?d.area+' · T'+d.tier:gateLabel(d))+'</small><br>'+esc(d.name)+'</button>').join('');
 const select=(id,label,pairs,value)=>'<div><label for="'+id+'">'+label+'</label><select id="'+id+'">'+options(pairs,value)+'</select></div>';
 $('forgeShelf').innerHTML='<div class="shelfBox"><div class="row"><h2>Visual links</h2>'+sButton('switch20',tech?'Show event chains':'Show technologies','lib')+'</div><p>'+(tech?'Technology prerequisites flow from left to right. Only project technologies are shown.':'Connect one response to its next event. A new link replaces the existing destination for that response.')+'</p>'+(items.length>=2?'<div class="grid">'+select('from20',tech?'Required technology':'First event',rows,from20)+select('to20',tech?'Unlocks':'Next event',rows,to20)+'</div>'+(!tech?select('choice20','Response',choices.map((x,i)=>[i,x.text]),choice20):'')+'<div class="tools">'+sButton('link20','Connect','main')+sButton('unlink20','Disconnect')+'</div>':'<p>Create at least two entries to connect them.</p>')+sButton('newNode20',tech?'＋ Technology':'＋ Event','lib')+'</div>'+tools25(items,links,tech)+'<div id="view25" style="overflow:auto;max-height:62vh"><div id="board25" class="chart20"  style="width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'"><defs><marker id="end20" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="#52cbb5"/></marker></defs>'+lines+'</svg>'+node+handles25(pos)+'</div></div>';
 $('switch20').onclick=()=>{chartMode20=tech?'events':'tech';from20=choice20=0;to20=1;visual20()};
 $('newNode20').onclick=()=>tech?editDesign('tech'):startTale('events');
 items.forEach((d,i)=>$('node20'+i).onclick=()=>tech?editDesign('tech',d):startTale('events',d));
 board25(items,ids,pos,links,tech);
 if(items.length<2)return;
 $('from20').onchange=e=>{from20=+e.target.value;choice20=0;visual20()};$('to20').onchange=e=>{to20=+e.target.value;visual20()};
 if(!tech)$('choice20').onchange=e=>{choice20=+e.target.value;visual20()};
 const apply=add=>safe(()=>{
  if(from20===to20)throw Error('Choose different entries.');
  const end=items[to20],id=tech?gameKey(items[from20]):end.id;
  if(tech){
   const old=end.requires;if(add===old.includes(id))throw Error(add?'Already connected.':'No link between these entries.');
   end.requires=add?[...old,id]:old.filter(x=>x!==id);try{techGraph(designs())}catch(e){end.requires=old;throw e}
  }else{
   const c=items[from20].choices[choice20],old=c.next;
   if(!add&&old!==id)throw Error('Select the current destination before disconnecting.');
   if(add&&old&&old!==id&&!confirm('Replace the existing event link?'))return;
   c.next=add?id:'';try{validateTales()}catch(e){c.next=old;throw e}
  }
  record20();visual20();forgeStatus(add?'Connected.':'Disconnected.')
 });
 $('link20').onclick=apply(true);$('unlink20').onclick=apply(false)
}
