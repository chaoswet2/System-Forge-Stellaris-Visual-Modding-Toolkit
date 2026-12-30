const intro14={...extraTips,jobs:'Create a worker or specialist for regular empires. Save the job first, then assign workforce in Buildings or Districts.',buildings:'Choose a compatible building set. Add required technologies below, or leave the list empty for immediate access in eligible zones.',districts:'Make a district for standard worlds with direct jobs and housing. This simple district has no specialization slots.',tech:'Set the research cost, tier, draw weight and prerequisites. Add country effects below.',trees:'Create five traditions plus adoption and completion bonuses. Choose a layout to connect the entries automatically.',traits:'Set species eligibility, point cost and bonuses or drawbacks. Negative costs return points.',civics:'Choose an authority, civic cost and country effects. Standard empires exclude gestalts and corporations.',origins:'Give an empire a backstory, country effects, an optional starting system and a first-day event.',panels:'Experimental GUI layouts. Drag labels, icons and event buttons. The ZIP includes interface code and a manual integration guide. Panels do not open automatically.'};
function designShelf(k){
 const list=designs().filter(d=>d.kind===k);
 $('forgeShelf').innerHTML='<div class="shelfBox"><div class="row"><h2>'+editors[k]+' editor</h2>'+sButton('newDesign','＋ New '+editors[k].toLowerCase(),'main')+'</div><p>'+intro14[k]+'</p><p>Save project to continue editing. Use Export mod ZIP to include these files.</p></div>'+list.map((d,i)=>'<div class="shelfBox"><h3>'+esc(d.name)+'</h3><p>'+esc(d.kind==='panels'?d.items.length+' elements':d.desc)+'</p><code>'+esc(gameKey(d))+'</code><div class="tools">'+sButton('de'+i,'Edit')+sButton('dc'+i,'Duplicate')+sButton('dd'+i,'Delete','danger')+'</div></div>').join('');
 $('newDesign').onclick=()=>editDesign(k);
 list.forEach((d,i)=>{
  $('de'+i).onclick=()=>editDesign(k,d);
  $('dc'+i).onclick=()=>editDesign(k,d,true);
  $('dd'+i).onclick=()=>{if(externalLinks20(d).length)return forgeStatus('Remove the links to this definition first.',true);if(d.kind==='jobs'&&jobRefs(gameKey(d)).length)return forgeStatus('Remove the job from its buildings or districts first.',true);if(d.kind==='tech'&&techRefs(gameKey(d)).length)return forgeStatus('Remove this prerequisite from the dependent designs first.',true);if(designRules(d).length)return forgeStatus('Remove the event condition referring to '+d.name+' first.',true);if(confirm('Delete '+d.name+'?')){tales.workshop=designs().filter(x=>x!==d);updateLibrary();render();showShelf();forgeStatus('Removed '+d.name)}}
 })
}
function makeLayer(type,i){
 return {type,x:14,y:Math.min(50+i*42,200),width:type==='icon'?32:146,height:30,text:type==='label'?'New label':type==='icon'?'Icon':'Open event',sprite:type==='icon'?'GFX_unread_bg':'GFX_standard_button_142_34',event:''}
}
function editDesign(k,source,copy=false){
 studioKind=k;existing=source&&!copy?source:null;
 draft=source?clone(source):extraKind({kind:k})?newExtra(k):econKind({kind:k})?newEconomy(k):["tech","trees"].includes(k)?newScience(k):{kind:k,name:'',key:'',...(k==='panels'?{w:460,h:280,items:[{...makeLayer('label',0),text:'Panel title',y:16}]}:{cost:k==='traits'?2:1,group:k==='traits'?'BIOLOGICAL':'regular',icon:icons14[k][0],desc:'',pic:'metropolis',random:false,stats:[],event:'',system:''})};
 if(copy){draft.name+=' copy';draft.key=''}
 if(k==='components')initComponent25(draft);
 autoKey=!draft.key;draftStart=JSON.stringify(draft);drawDesign()
}
function drawDesign(active=0){
 const d=draft,k=d.kind,pan=k==='panels',tr=k==='traits',orig=k==='origins',top=$('studio').scrollTop,handlers=[];
 function field(o,p,name,id=p,mode='text',cb){
  const select=Array.isArray(mode),v=o[p],a=' id="'+id+'"',num=mode==='number';
  handlers.push(()=>{$(id)[select?'onchange':'oninput']=e=>{o[p]=num?Number(e.target.value):e.target.value;if(cb)cb();preview()}});
  return '<div><label for="'+id+'">'+name+'</label>'+(select?'<select'+a+'>'+options(mode,v)+'</select>':mode==='area'?'<textarea'+a+'>'+esc(v)+'</textarea>':'<input'+a+' type="'+mode+'" value="'+esc(v)+'">')+'</div>'
 }
 const pair=(a,b)=>'<div class="grid">'+a+b+'</div>',eventOptions=[['','Choose event'],...tales.events.map(e=>[e.id,e.name])];
 let h='<p class="tip">'+intro14[k]+'</p>'+pair(field(d,'name','Name','designName','text',()=>{if(autoKey){d.key=folderFrom(d.name).slice(0,40);$('designID').value=d.key}}),field(d,'key','Script ID suffix','designID','text',()=>autoKey=false));
 if(extraKind(d))h+=extraFields(d,field,pair,handlers);else if(econKind(d))h+=economyFields(d,field,pair,handlers);else if(researchKind(d))h+=scienceFields(d,field,pair,handlers);
 else if(!pan){
  h+=field(d,'desc',orig?'Origin story':'Description','designText','area');
  h+=pair(field(d,'group',tr?'Species type':'Available to','designGroup',Object.entries(tr?species14:auth14)),field(d,'icon','Icon · built-in or project','designIcon',artOptions(k)));
  h+=orig?pair(field(d,'system','Starting system','designSystem',[['','Normal selection'],...systems.filter(isStart).map(s=>[s.key,s.name])]),field(d,'pic','Illustration','designPic',pics().map(x=>[x,friendly(x)]))):field(d,'cost',tr?'Trait point cost':'Civic point cost','designCost','number');
  if(orig)h+=field(d,'event','Opening event · optional','designEvent',[['','None'],...eventOptions.slice(1)])+'<p class="tip">Create a linked event in Events. It runs one day after the start if its conditions pass. A linked system must have a homeworld. For fixed coordinates also select it as Player start in Galaxy.</p>';
  h+='<label class="check"><input id="designRandom" type="checkbox" '+(d.random?'checked':'')+'> Allow random selection</label><hr><div class="row"><strong>Effects</strong>'+sButton('plusStat','＋ Effect','lib')+'</div><p>Use a minus sign for penalties. Enter 15 for 15%.</p>';
  const table=effectTable(d);
  d.stats.forEach((r,i)=>{
   h+='<div class="digAward quantity">'+field(r,'key','Effect','effect'+i,Object.entries(table),()=>drawDesign())+field(r,'value',r.key.endsWith('_add')?'Amount':'Percent','value'+i,'number')+sButton('cut'+i,'Remove','danger')+'</div>';
   handlers.push(()=>$('cut'+i).onclick=()=>{d.stats.splice(i,1);drawDesign()})
  });
  handlers.push(()=>{
   $('designRandom').onchange=e=>{d.random=e.target.checked;preview()};
   $('plusStat').onclick=()=>{const key=Object.keys(table).find(x=>!d.stats.some(r=>r.key===x));if(!key)return studioError('All available effects are listed.');d.stats.push({key,value:key.endsWith('_add')?1:10});drawDesign()}
  })
 }else{
  h+=pair(field(d,'w','Panel width','panelW','number'),field(d,'h','Panel height','panelH','number'))+'<div class="tools">'+['label','icon','button'].map(x=>sButton('new'+x,'＋ '+friendly(x),'lib')).join('')+'</div><div style="overflow:auto"><div id="canvas14" style="position:relative;background:#08131e;border:1px solid #477884"></div></div><p class="tip">Drag to place. Box sizes for sprites are preview guides. Stellaris uses the sprite’s own size. Supply an available GFX ID for each sprite.</p>';
  const a=d.items[active];
  if(a){
   h+='<div class="row"><strong>'+friendly(a.type)+' '+(active+1)+'</strong>'+sButton('removeLayer','Remove','danger')+'</div>'+field(a,'text',a.type==='icon'?'Editor label':'Text','layerText');
   if(a.type!=='label')h+=field(a,'sprite','Sprite ID','layerSprite').replace('<input ','<input list="spriteBank" ')+'<datalist id="spriteBank">'+media().filter(r=>r.type==='sprite'&&r.id.startsWith('GFX_')).map(r=>'<option value="'+esc(r.id)+'">'+esc(r.source)+'</option>').join('')+'</datalist>';
   if(a.type==='button')h+=field(a,'event','Event to fire','layerEvent',eventOptions);
   h+=pair(field(a,'x','X','posX','number'),field(a,'y','Y','posY','number'))+pair(field(a,'width','Width','layerW','number'),field(a,'height','Height','layerH','number'));
   handlers.push(()=>$('removeLayer').onclick=()=>{d.items.splice(active,1);drawDesign()})
  }
  handlers.push(()=>{for(const x of ['label','icon','button'])$('new'+x).onclick=()=>{d.items.push(makeLayer(x,d.items.length));drawDesign(d.items.length-1)}})
 }
 h+='<details><summary>Preview script</summary><pre id="designPreview"></pre></details>';
 if(!pan)h='<div class="liveWrap"><div>'+h+'</div><aside id="liveDesign"></aside></div>';
 studioScreen((existing?'Edit ':'New ')+editors[k].toLowerCase(),h,sButton('designCancel','Cancel')+sButton('designSave','Save '+editors[k].toLowerCase(),'main'));
 function preview(){
  $('designPreview').textContent=scopeText(designScript(d));
  if(!pan){$('liveDesign').innerHTML=previewDesign(d);return}
  const box=$('canvas14');box.style.width=d.w+'px';box.style.height=d.h+'px';
  box.innerHTML=d.items.map((a,i)=>'<button id="layer'+i+'" style="position:absolute;touch-action:none;cursor:move;overflow:hidden;padding:0;left:'+a.x+'px;top:'+a.y+'px;width:'+a.width+'px;height:'+a.height+'px;background:'+(a.type==='button'?'#215356':'#132d42')+';border-color:'+(active===i?'#86f4ce':'#365975')+'">'+esc(a.type==='icon'?'◆':a.text)+'</button>').join('');
  d.items.forEach((a,i)=>{
   const el=$('layer'+i);const art=uploads().find(x=>x.role==='sprite'&&artInfo(x).ref===a.sprite);if(art){el.style.background='center / contain no-repeat url('+thumb17(art)+')';if(a.type==='icon')el.textContent=''}
   el.onpointerdown=e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId);const x=e.clientX-a.x,y=e.clientY-a.y;
    el.onpointermove=m=>{a.x=Math.max(0,Math.min(d.w-a.width,Math.round(m.clientX-x)));a.y=Math.max(0,Math.min(d.h-a.height,Math.round(m.clientY-y)));el.style.left=a.x+'px';el.style.top=a.y+'px'};
    el.onpointerup=el.onpointercancel=()=>drawDesign(i)
   };el.onclick=e=>{if(!e.detail)drawDesign(i)}
  })
 }
 handlers.forEach(fn=>fn());preview();$('studio').scrollTop=top;
 $('designCancel').onclick=closeStudio;
 $('designSave').onclick=studioTry(()=>{
  checkDesign(d);
  if(designs().some(x=>x!==existing&&gameKey(x)===gameKey(d)))throw Error('Choose a unique script ID.');
  if(k==='tech'){
   const old=existing&&gameKey(existing),next=gameKey(d);
   const refs=x=>x.requires.map(id=>id===old?next:id);
   const group=[...designs().filter(x=>x!==existing&&Array.isArray(x.requires)),d];
   techGraph(group.map(x=>({...x,requires:refs(x)})));
   group.forEach(x=>x.requires=refs(x))
  }
  if(existing&&k==='jobs')for(const x of jobRefs(gameKey(existing)))for(const r of x.jobs)if(r.id===gameKey(existing))r.id=gameKey(d);
  if(existing&&d.kind==='features'&&existing.mode!==d.mode&&externalLinks20(existing).length)throw Error('Remove assignments before changing the deposit type.');
  if(existing&&gameKey(existing)!==gameKey(d))replaceLinks20(existing,gameKey(d));
  if(existing)for(const r of designRules(existing))r.value=gameKey(d);
  const savedDesign=clone(d);tales.workshop=existing?designs().map(x=>x===existing?savedDesign:x):[...designs(),savedDesign];updateLibrary();
  draft=null;$('studio').close();render();showShelf();forgeStatus('Saved '+d.name+'. Use Save project to keep your changes.')
 })
}
