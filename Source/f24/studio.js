let studioKind='',draft=null,existing='',draftStart='',autoKey=false;
const prefixFor=k=>k==='mods'?'sfm_':'sfa_';
function studioError(msg=''){$('studioNote').textContent=msg}
function studioTry(fn){return ()=>{try{studioError();fn()}catch(e){studioError(e.message)}}}
function sButton(id,label,cls=''){return '<button type="button" class="'+cls+'" id="'+id+'">'+esc(label)+'</button>'}
function studioScreen(title,html,actions){
 $('studioBody').onchange=null;$('studioBody').oninput=null;$('studioTitle').textContent=title;$('studioBody').innerHTML=($('tour25').hidden===false&&studioKind===workView?lessonCard25(workView):'')+html;$('studioActions').innerHTML=actions;studioError();
 if(!$('studio').open)$('studio').showModal();
 $('studio').scrollTop=0
}
function placing(k){if(!systems.length)return false;return k==='anomalies'||selection.length>0}
function placeName(k){return k==='anomalies'&&!selection.length?'star '+comps[targetSun]:chosen().name}
function discardOK(){return !draft||JSON.stringify(draft)===draftStart||confirm('Discard unsaved definition changes?')}
function closeStudio(){if(discardOK()){draft=null;$('studio').close()}}
function placeCreation(k,id){
 if(!placing(k))throw Error('Select a planet or moon to apply a planet modifier.');
 if(k==='anomalies'&&anomalyTarget().anomaly&&!['none',id].includes(anomalyTarget().anomaly)&&!confirm('Replace the anomaly currently assigned to '+placeName(k)+'?'))return;
 selectItem(k,id);draft=null;$('studio').close();
 forgeStatus('Assigned '+authored(k,id).name+' to '+placeName(k)+'. Save project to keep your changes.')
}
function studioHome(){
 draft=null;
 let h='<p>Create definitions once and reuse them across systems. You are editing <b>'+esc(!systems.length?projectTitle():selection.length?chosen().name:sys().name+' · star '+comps[targetSun])+'</b>. Save project keeps the full collection.</p><div class="shelf">';
 for(const k of ['mods','anomalies']){
  const mod=k==='mods';
  h+='<section><div class="row"><strong>'+(mod?'Planet modifiers':'Anomalies')+' · '+creations[k].length+'</strong>'+sButton('new'+k,'＋ New','lib')+'</div>';
  if(!creations[k].length)h+='<p>'+(mod?'Combine bonuses and penalties. Place on a body or unlock through an anomaly.':'Write a discovery, its research result and up to four responses.')+'</p>';
  creations[k].forEach((d,i)=>{
   const key=k+i,refs=contentRefs(k,d.id);
   h+='<div class="fact"><strong>'+esc(d.name)+'</strong><br><code>'+esc(d.id)+'</code><p>'+esc(mod?d.stats.length+' effects':'Level '+d.level+' · '+d.choices.length+' responses')+' · '+refs.length+' uses</p><div class="row">'+sButton('edit'+key,'Edit')+(placing(k)?sButton('use'+key,'Assign','lib'):'')+sButton('del'+key,'Delete','danger')+'</div></div>'
  });
  h+='</section>'
 }
 h+='</div><div class="sample"><div class="row"><strong>Something Beneath the Waves</strong>'+sButton('sampleWaves','Load Ethanum example','lib')+'</div><p>A level 4 discovery and a linked biosphere modifier. Loading this example leaves your worlds untouched. Assign the anomaly to Ethanum when ready.</p></div><p>Export mod ZIP includes these definitions and their placements. Definitions ZIP works separately from the map and includes placement examples. Enable only one package. English and German localisation use the same text you enter.</p>';
 studioScreen('Custom content',h,sButton('storyZip','Export definitions ZIP','main')+sButton('studioDone','Done'));
 $('storyZip').disabled=!contentCount();$('storyZip').onclick=studioTry(()=>{download(projectFile('Forge_definitions.zip','_stories.zip'),zip(storyPack()));studioError('Saved definitions and project. This ZIP does not place anything on the map.')});
 $('studioDone').onclick=closeStudio;$('sampleWaves').onclick=studioTry(loadWaves);
 for(const k of ['mods','anomalies']){
  $('new'+k).onclick=()=>startCreation(k);
  creations[k].forEach((d,i)=>{
   const key=k+i;
   $('edit'+key).onclick=()=>startCreation(k,d);
   if(placing(k))$('use'+key).onclick=studioTry(()=>placeCreation(k,d.id));
   $('del'+key).onclick=studioTry(()=>{if(confirm('Delete '+d.name+' from this project?')){deleteCreation(k,d.id);catalog();render();studioHome()}})
  })
 }
}
function loadWaves(){
 const m={...newCreation('mods'),id:'sfm_ethane_biosphere',name:'Ethane Biosphere',desc:'Rafts of microscopic cells drift between the warm upwellings. The cells split and rejoin with every tide.',icon:'dangerous_wildlife',frame:1,stats:[{key:'planet_jobs_society_research_produces_mult',value:15}]};
 const a={...newCreation('anomalies'),id:'sfa_beneath_the_waves',name:'Something Beneath the Waves',desc:'Each time the tide turns on this moon, a narrow band of methane disappears from the atmosphere. The missing gas never reaches the surface sensors.',level:4,pic:'ocean',title:'A Sea That Breathes',result:'We sent a probe below the waves of [From.GetName]. It surfaced coated in a silver film. Under magnification, the film separated into millions of tiny chambers, each swelling as it absorbed methane. When the tide turned, they all divided at once. The band on our survey map was the edge of a colony.',choices:[
 {...storyChoice(),text:'Leave a buoy to follow the colony.',prize:'society_research',amount:350,mod:m.id},
 {...storyChoice(),text:'Recover samples for the gas refineries.',prize:'exotic_gases',amount:50}
 ]};
 if(authored('anomalies',a.id))throw Error('The example is already in your collection. Use Assign beside the anomaly.');
 const old=creations,mods=cat.mods.slice();
 if(authored('mods',m.id)&&!confirm('Use your existing Ethane Biosphere definition for this example?'))return;
 try{if(!authored('mods',m.id))saveCreation('mods',m);saveCreation('anomalies',a)}
 catch(e){creations=old;cat.mods=mods;throw e}
 catalog();render();studioHome();studioError('Example loaded. Assign only the anomaly to let the player discover the modifier.')
}
function startCreation(k,item){
 studioKind=k;existing=item?.id||'';draft=item?clone(item):newCreation(k);autoKey=!item;
 draftStart=JSON.stringify(draft);drawCreation()
}
function drawCreation(keep=false){
 const top=$('studio').scrollTop,k=studioKind,d=draft,mod=k==='mods',prefix=prefixFor(k);
 const field=(id,label,v,attrs='')=>'<label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+esc(v)+'" '+attrs+'>';
 const area=(id,label,v,max=4200)=>'<label for="'+id+'">'+label+'</label><textarea id="'+id+'" maxlength="'+max+'">'+esc(v)+'</textarea>';
 const sel=(id,label,rows,v)=>'<label for="'+id+'">'+label+'</label><select id="'+id+'">'+options(rows,v)+'</select>';
 const names=a=>a.map(v=>[v,friendly(v)]);
 let h=field('mkName','Name',d.name,'maxlength="100"')+'<details><summary>Script ID · generated automatically</summary><label for="mkID">ID suffix</label><div class="idline"><code>'+prefix+'</code><input id="mkID" maxlength="60" value="'+esc(d.id.slice(4))+'" '+(existing?'disabled':'')+'></div></details>'+area('mkDesc',mod?'Description':'Discovery text',d.desc);
 if(mod){
  h+='<div class="grid"><div>'+sel('mkIcon','Planet icon',artOptions('mods'),d.icon)+'</div><div>'+sel('mkFrame','Icon frame',[[1,'Positive'],[2,'Mixed'],[3,'Negative']],d.frame)+'</div></div><div class="row subsection"><strong>Effects</strong>'+sButton('plusStat','＋ Effect','lib')+'</div><p class="tight">Enter 15 for +15% or −5 for a penalty. Flat amounts use game units. Job bonuses require a working colony.</p>';
  d.stats.forEach((r,i)=>{
   const manual=!makerStats.some(x=>x[0]===r.key);
   h+='<div class="lineStat"><select aria-label="Effect '+(i+1)+'" id="stat'+i+'">'+options([...makerStats.map(([id,n])=>[id,n]),['','Custom key…']],manual?'':r.key)+'</select><input aria-label="Effect value '+(i+1)+'" id="value'+i+'" type="number" step="any" value="'+esc(r.value)+'"><span id="unit'+i+'">'+(manual?'raw':r.key.endsWith('_add')?'flat':'%')+'</span>'+sButton('minus'+i,'×')+'</div>';
   if(manual)h+=field('raw'+i,'Custom stat ID · raw game value',r.key,'placeholder="planet_…"')
  })
 }else{
  h+='<div class="grid"><div>'+field('mkLevel','Difficulty · 1 to 10',d.level,'type="number" min="1" max="10"')+'</div><div>'+sel('mkPic','Event picture',names(pics()),d.pic)+'</div></div>'+field('mkTitle','Result title',d.title,'maxlength="140"')+area('mkResult','Research result',d.result)+'<p class="tight">In the result, [From.GetName] inserts the surveyed body and [Root.GetName] the science ship. This anomaly appears only on assigned bodies. In a starting system the empire discovers it immediately and can investigate it with a science ship.</p>';
  h+='<datalist id="awardMods">'+cat.mods.map(id=>'<option value="'+esc(id)+'">'+esc(authored('mods',id)?.name||friendly(id))+'</option>').join('')+'</datalist><datalist id="awardOres">'+[...orbitalIDs,...ownKind('features').filter(x=>x.mode==='surface').map(gameKey)].map(id=>'<option value="'+esc(id)+'">'+esc(featureById(id)?.name||yieldText(orbital(id).yields))+'</option>').join('')+'</datalist>';
  d.choices.forEach((t,i)=>{
   h+='<section class="choice"><div class="row"><strong>Response '+(i+1)+'</strong>'+(d.choices.length>1?sButton('drop'+i,'Remove','danger'):'')+'</div>'+field('answer'+i,'Button text',t.text,'maxlength="200"')+'<div class="grid"><div>'+sel('prize'+i,'One-time reward',knownResources().map(x=>[x,x?resourceName(x):'None']),t.prize)+'</div><div>'+field('amount'+i,'Amount',t.amount,'type="number" min="1"')+'</div></div>'+followFields(t,i,true)+'<details '+(t.mod||t.deposit||t.script?'open':'')+'><summary>Optional planet bonuses and deposits</summary><div class="grid"><div>'+field('bonus'+i,'Planet modifier ID',t.mod,'list="awardMods" placeholder="None · select or type"')+'</div><div>'+field('days'+i,'Days · −1 permanent',t.days,'type="number" min="-1"')+'</div></div>';
   if(creations.mods.length)h+='<div class="tools">'+creations.mods.map((m,j)=>sButton('bonus'+i+'x'+j,m.name,'lib')).join('')+'</div>';
   h+=field('ore'+i,'Add deposit ID · optional',t.deposit,'list="awardOres" placeholder="Keep existing deposits"')+'<details><summary>Advanced planet effects</summary>'+area('script'+i,'Executed on the surveyed body',t.script,10000)+'</details></details></section>'
  });
  if(d.choices.length<4)h+=sButton('plusChoice','＋ Add response','lib')
 }
 h+='<details id="mkPreview"><summary>Preview generated files</summary><pre id="previewStory"></pre></details>';
 studioScreen((existing?'Edit ':'New ')+(mod?'planet modifier':'anomaly'),h,sButton('mkBack','Back')+sButton('mkSave','Save definition')+(placing(k)?sButton('mkAssign','Save & assign to '+placeName(k),'main'):''));
 if(keep)$('studio').scrollTop=top;
 const bind=(id,o,key,numeric=false)=>{const el=$(id);el.oninput=()=>{o[key]=numeric?(el.value===''?null:Number(el.value)):el.value}};
 bind('mkDesc',d,'desc');
 $('mkName').oninput=()=>{d.name=$('mkName').value;if(autoKey){const slug=d.name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60);$('mkID').value=slug;d.id=prefix+slug}};
 $('mkID').oninput=()=>{autoKey=false;d.id=prefix+$('mkID').value.toLowerCase().trim()};
 if(mod){
  bind('mkIcon',d,'icon');attachArt('mkIcon','mods');bind('mkFrame',d,'frame',true);
  $('plusStat').onclick=()=>{if(d.stats.length>=40)return studioError('Up to 40 effects.');d.stats.push({key:makerStats.find(([key])=>!d.stats.some(r=>r.key===key))?.[0]||'',value:1});drawCreation(true)};
  d.stats.forEach((r,i)=>{
   bind('value'+i,r,'value',true);
   if($('raw'+i)){
    bind('raw'+i,r,'key');
    $('raw'+i).onchange=()=>{if(makerStats.some(x=>x[0]===r.key))drawCreation(true)}
   }
   $('stat'+i).onchange=()=>{r.key=$('stat'+i).value;drawCreation(true)};
   $('minus'+i).onclick=()=>{d.stats.splice(i,1);drawCreation(true)}
  })
 }else{
  bind('mkLevel',d,'level',true);bind('mkPic',d,'pic');attachArt('mkPic','event');bind('mkTitle',d,'title');bind('mkResult',d,'result');
  if(d.choices.length<4)$('plusChoice').onclick=()=>{d.choices.push(storyChoice());drawCreation(true)};
  d.choices.forEach((t,i)=>{
   for(const [a,b,n] of [['answer','text'],['prize','prize'],['amount','amount',true],['bonus','mod'],['days','days',true],['ore','deposit'],['script','script']])bind(a+i,t,b,n);
   linkFields(t,i,true);if(d.choices.length>1)$('drop'+i).onclick=()=>{d.choices.splice(i,1);drawCreation(true)};
   creations.mods.forEach((m,j)=>$('bonus'+i+'x'+j).onclick=()=>{t.mod=m.id;$('bonus'+i).value=m.id;preview()});
  })
 }
 const preview=()=>{
  if(!$('mkPreview').open)return;
  const msg=creationIssue(k,d);$('previewStory').textContent=msg||Object.entries(storyFiles({mods:[],anomalies:[],[k]:[d]})).filter(([p])=>!p.includes('/german/')).map(([p,v])=>'# '+p+'\n'+v).join('\n')
 };
 $('mkPreview').ontoggle=preview;$('studioBody').oninput=()=>{if(draft===d)preview()};
 $('mkBack').onclick=()=>{if(discardOK()){if(deskNames[workView]){draft=null;$('studio').close()}else studioHome()}};
 const commit=assign=>studioTry(()=>{
  saveCreation(k,d,existing);draft=null;catalog();render();if(deskNames[workView]){$('studio').close();if(assign)placeCreation(k,d.id);showShelf();forgeStatus('Saved '+d.name+'. Use Save project to keep your work.');return}if(!assign){$('studio').close();forgeStatus('Saved '+d.name+'. Open its tab to edit or assign it.');return}studioHome();
  studioError('Saved '+d.name+' in this project. Save project to keep it after closing.');
  if(assign)placeCreation(k,d.id)
 });
 $('mkSave').onclick=commit(false);if(placing(k))$('mkAssign').onclick=commit(true)
}
$('studioOpen').onclick=studioHome;$('studio').onclose=showShelf;$('studioClose').onclick=closeStudio;
$('studio').oncancel=e=>{e.preventDefault();closeStudio()};
