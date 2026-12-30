let workView='systems';
const deskNames={files24:"Mod files",links24:"Dependencies",visual:"Visual links",validate:"Validation",...editors,graphics:"Graphics",events:'Events',sites:'Archaeology',mods:'Modifiers',anomalies:'Anomalies'};
const deskLabel={events:'event',sites:'dig site',mods:'modifier',anomalies:'anomaly'};
const deskTips={
 events:'Write an empire message and the choices players can make. Choose when the game should check the requirements, who can receive the event and whether it can repeat. The story ZIP works without the bundled galaxy.',
 sites:'Write a short introduction and one to six chapters. Each excavation unlocks the next chapter. Assign the site to a world or reveal it through an anomaly.',
 mods:'Combine bonuses and penalties into a planet modifier. Apply it now or let players discover it through a story.',
 anomalies:'Describe what the science ship notices and what it finds. Each response can grant a reward, reveal a dig site or start a new event.'
};
function openDesk(k){if(typeof resetTabs24==="function")resetTabs24(k);
 if(workView==='galaxy'&&k!=='galaxy')clearPending();workView=k;
 if($('tour25').hidden===false)showLesson25(k);
 for(const v of ['systems','galaxy',...Object.keys(deskNames)]){
  $('tab'+v[0].toUpperCase()+v.slice(1)).setAttribute('aria-pressed',String(k===v));
  $('quick'+v).hidden=v!==k
 }
 $('smallMod18').hidden=k!=='systems';
 $('systemView').hidden=k!=='systems';$('atlas').hidden=k!=='galaxy';$('forgeShelf').hidden=!deskNames[k];
 if(k==='galaxy')atlasUI();else if(k==='systems')render();else showShelf()
}
function canAssign(k){if(!systems.length)return false;return k==='anomalies'||k!=='events'&&selection.length>0}
function shelfAction(fn){return ()=>{try{fn()}catch(e){forgeStatus(e.message,true)}}}
function showShelf(){
 reflectProject();
 const k=workView;if(!deskNames[k])return;if(k==="files24")return filesDesk24();if(k==="links24")return depsDesk24();if(k==="visual")return visual20();if(k==="validate")return validation20();if(k==="graphics")return graphicsDesk();if(editors[k])return designShelf(k);
 const list=tales[k]||creations[k],direct=k==='events'||k==='sites',any=canAssign(k);
 let h='<div class="shelfBox"><div class="row"><div><div class="eyebrow">Project library &nbsp; / &nbsp; '+list.length+' saved</div><h2>'+deskNames[k]+'</h2></div><div class="tools">'+sButton('newDesk','＋ New '+deskLabel[k],'main')+sButton('deskZip','Export story ZIP')+'</div></div><p>'+deskTips[k]+'</p>';
 if(k!=='events')h+='<div class="row"><span class="tip">'+(any?'Selected &nbsp; · &nbsp; '+esc(sys().name)+' / '+esc(placeName(k)):'Select a planet or moon in Systems to assign this directly.')+'</span>'+sButton('deskBody','Go to Systems','lib')+'</div>';
 h+='</div>';
 if(k==='events')h+='<div class="exampleBox"><div class="row"><strong>Mishar Empire owns Earth</strong>'+sButton('misharGate','Use example','lib')+'</div><p>Choose your story role in game. Each month, the event checks for ownership of Earth. It fires once and offers two responses. Edit the example before saving.</p></div>';
 if(k!=='mods')h+='<div class="exampleBox"><div class="row"><strong>'+(direct?'The Last Lighthouse':'Something Beneath the Waves')+'</strong>'+sButton('deskExample','Load example','lib')+'</div><p>'+(direct?'A lost beacon, a two-chapter excavation and an empire decision. After loading, open Anomalies and choose Play through on The Lost Beacon.':'A mystery in Ethanum’s oceans with two possible responses and a linked modifier.')+' No systems change until you assign it.</p></div>';
 h+='<div class="shelfGrid">';
 list.forEach((d,i)=>{
  const refs=direct?referencesTo(k,d.id):contentRefs(k,d.id);
  const info=k==='events'?gateLabel(d)+' · '+d.choices.length+' choices':k==='sites'?d.chapters.length+' chapters':k==='mods'?d.stats.length+' effects':'Difficulty '+d.level;
  h+='<div class="shelfBox"><small>'+info+'</small><h3>'+esc(d.name)+'</h3><p>'+esc(d.desc.slice(0,200))+(d.desc.length>200?'…':'')+'</p><p class="tip">'+(k==='events'?esc(gateSummary(d))+'<br>Test with <code>event '+testNamespace()+'.'+d.num+'</code><br>':'')+(refs.length?'Used by '+esc(refs.slice(0,4).join(', ')):k==='events'&&d.when!=='linked'?'Automatic':'Unassigned')+'</p><div class="tools">'+sButton('deskEdit'+i,'Edit')+(k!=='mods'?sButton('deskTry'+i,'Play through'):'')+(any?sButton('deskUse'+i,'Assign','lib'):'')+sButton('deskDelete'+i,'Delete','danger')+'</div></div>'
 });
 if(!list.length)h+='<div class="shelfBox"><strong>Start here</strong><p>Choose New '+deskLabel[k]+' above. You can edit it again after saving. Use Save project to keep your work on disk.</p></div>';
 $('forgeShelf').innerHTML=h+'</div>';
 $('newDesk').onclick=()=>direct?startTale(k):startCreation(k);
 $('deskZip').disabled=!storyCount();$('deskZip').onclick=shelfAction(exportStories);if(k==='events')$('misharGate').onclick=newMisharEvent;
 if(k!=='events')$('deskBody').onclick=()=>openDesk('systems');
 if(k!=='mods')$('deskExample').onclick=shelfAction(()=>{if(direct)lighthouse();else{loadWaves();$('studio').close()}showShelf()});
 list.forEach((d,i)=>{
  if(k!=='mods')$('deskTry'+i).onclick=()=>tryStory(k,d);
  $('deskEdit'+i).onclick=()=>direct?startTale(k,d):startCreation(k,d);
  if(any)$('deskUse'+i).onclick=shelfAction(()=>{if(k==='sites')placeSite(d);else placeCreation(k,d.id);showShelf()});
  $('deskDelete'+i).onclick=shelfAction(()=>{if(!confirm('Delete '+d.name+'?'))return;direct?removeTale(k,d.id):deleteCreation(k,d.id);catalog();render();showShelf()})
 })
}
function placeSite(d){
 if(!selection.length)throw Error('Choose a planet or moon in Systems.');
 const v=chosen();if(v.site&&v.site!==d.id&&!confirm('Replace the site on '+v.name+'?'))return;
 v.site=d.id;render();forgeStatus(d.name+' assigned to '+v.name+'.')
}
function basePrize(){return {text:'Continue.',prize:'',amount:100,next:'',delay:0,mod:''}}
function baseChapter(i){return {text:'Continue.',rewards:[],next:'',delay:0,difficulty:Math.min(i+1,6),title:'',body:''}}
function blankTale(k){
 const site=k==='sites',num=tales.next;
 return {num,id:(site?'sfd_':'sfe_')+num,name:'',desc:'',pic:site?'alien_ruins':'space_debris',...(site?{chapters:[baseChapter(0)]}:{when:'monthly',once:true,match:'all',audience:'human',rules:[],choices:[basePrize()]})}
}
function lighthouse(){
 if(authored('anomalies','sfa_lost_beacon'))throw Error('The example is already loaded. Assign The Lost Beacon in Anomalies.');
 const prev=tales,sites=cat.sites.slice();
 try{
  const e={...blankTale('events'),name:'A Light in the Dark',when:'linked',audience:'inherit',once:false,desc:'The beacon has resumed its watch. Across the ice, thousands of smaller lamps have begun to answer. Our engineers can keep the signal alive or recover its power cells.',pic:'satellite_in_orbit',choices:[{...basePrize(),text:'Keep the beacon lit.',prize:'unity',amount:300},{...basePrize(),text:'Bring the power cells home.',prize:'energy',amount:600}]};
  connectTale('events',e);
  const s={...blankTale('sites'),name:'The Last Lighthouse',desc:'A shaft beneath the beacon leads into the ice. Every few minutes, a brass counter in the wall ticks forward.',pic:'frozen',chapters:[{...baseChapter(0),title:'The Watch Room',body:'We found a table set for two and an inscription scratched into the window. It records the departure dates of ships that never came home.',rewards:[{kind:'resource',id:'society_research',amount:150}]},{...baseChapter(1),title:'The Winding Key',body:'Two enormous springs turn the lens. One stopped millennia ago. Our engineers have wound the second. The first signal will reach the far shore in a month.',text:'Wait for the reply.',next:e.id,delay:30}]};
  connectTale('sites',s);
  const a={...newCreation('anomalies'),id:'sfa_lost_beacon',name:'The Lost Beacon',desc:'A narrow beam sweeps the ice once every six hours.',title:'A Silent Harbor',result:'An abandoned lighthouse stands on a frozen shoreline. A maintenance hatch is barely visible beneath the snow.',pic:'frozen',choices:[{...storyChoice(),text:'Mark the hatch for excavation.',site:s.id},{...storyChoice(),text:'Record the coordinates and move on.',prize:'physics_research',amount:100}]};
  saveCreation('anomalies',a);
 }catch(e){tales=prev;cat.sites=sites;throw e}
 catalog();render();forgeStatus('Example loaded. Select a world in Systems, then assign The Lost Beacon in Anomalies. Leave its dig site empty for the discovery.')
}
function followFields(t,i,anomaly=false){
 const choice=(key,label,list,value)=>'<div><label for="'+key+i+'">'+label+'</label><select id="'+key+i+'">'+options(list,value||'')+'</select></div>';
 return (anomaly?choice('openSite','Reveal a dig site', [['','None'],...tales.sites.map(s=>[s.id,s.name])],t.site):'')+'<div class="grid">'+choice('nextEvent','Follow-up event',[['','End here'],...tales.events.filter(e=>e.id!==draft.id).map(e=>[e.id,e.name])],t.next)+'<div><label for="delay'+i+'">Delay in days</label><input id="delay'+i+'" type="number" min="0" max="36000" value="'+esc(t.delay??0)+'" '+(!t.next?'disabled':'')+'></div></div>'
}
function linkFields(t,i,anomaly=false){
 if(anomaly)$('openSite'+i).onchange=e=>t.site=e.target.value;
 $('nextEvent'+i).onchange=e=>{t.next=e.target.value;t.delay=Number($('delay'+i).value||0);$('delay'+i).disabled=!t.next};
 $('delay'+i).oninput=e=>t.delay=Number(e.target.value)
}
function startTale(k,d){
 studioKind=k;existing=d?.id||'';draft=d?clone(d):blankTale(k);if(k==='events'){draft.rules??=[];draft.audience??=draft.when==='linked'?'inherit':'human';draft.match??='all';draft.once??=false}draftStart=JSON.stringify(draft);drawTale()
}
function drawTale(keep=false){
 const top=$('studio').scrollTop,k=studioKind,d=draft,site=k==='sites',items=optionsIn(k,d),type=site?'chapter':'choice';
 const f=(id,label,v,ph='',area=false)=>'<label for="'+id+'">'+label+'</label>'+(area?'<textarea id="'+id+'" maxlength="4200" placeholder="'+esc(ph)+'">'+esc(v)+'</textarea>':'<input id="'+id+'" maxlength="100" placeholder="'+esc(ph)+'" value="'+esc(v)+'">');
 const sel=(id,label,rows,v)=>'<label for="'+id+'">'+label+'</label><select id="'+id+'">'+options(rows,v)+'</select>';
 let h='<p class="tip">'+deskTips[k]+'</p><div class="grid"><div>'+f('taName',site?'Site name':'Event title',d.name,site?'Sunken Archive':'The First Signal')+'</div><div>'+sel('taPic','Illustration',pics().map(x=>[x,friendly(x)]),d.pic)+'</div></div>';
 if(!site)h+=gateEditor(d);
 h+=f('taDesc',site?'What does the survey reveal?':'What happens?',d.desc,site?'Describe the find before the dig begins.':'Write the message the player will read.',true);
 items.forEach((t,i)=>{
  h+='<div class="choice"><div class="row"><strong>'+(site?'Chapter ':'Choice ')+(i+1)+'</strong><div class="tools">'+(i?sButton('upT'+i,'Move up'):'')+(items.length>1?sButton('dropT'+i,'Remove','danger'):'')+'</div></div>';
  if(site)h+='<div class="grid"><div>'+f('titleT'+i,'Chapter title',t.title)+'</div><div>'+sel('diffT'+i,'Difficulty',Array.from({length:10},(_,i)=>[i+1,(i+1)+(i<2?' · Easy':i<5?' · Moderate':' · Hard')]),t.difficulty)+'</div></div>'+f('bodyT'+i,'What do the scientists find?',t.body,'Write this chapter.',true);
  h+=f('textT'+i,'Player button',t.text);
  if(site)h+=rewardRows(t,i);
  else h+='<div class="grid"><div>'+sel('prizeT'+i,'Reward',knownResources().map(x=>[x,x?resourceName(x):'None']),t.prize)+'</div><div><label for="amtT'+i+'">Amount</label><input type="number" min="1" id="amtT'+i+'" value="'+esc(t.amount)+'" '+(!t.prize?'disabled':'')+'></div></div>';

  if(!site)h+=sel('projAction'+i,'Also grant or start (full export)',[['','None'],...designs().filter(x=>['relics','projects','situations'].includes(x.kind)).map(x=>[gameKey(x),x.name+' · '+editors[x.kind]])],t.projectAction||'');
  h+=followFields(t,i)+'</div>'
 });
 if(site)h+='<div id="digWarnings" class="caution" aria-live="polite"></div>';
 if(items.length<(site?6:4))h+=sButton('taAdd','＋ Add '+type,'lib');
 h+='<details><summary>Preview the story</summary><div id="taPreview"></div></details>';
 studioScreen((existing?'Edit ':'New ')+deskLabel[k],h,sButton('taBack','Cancel')+sButton('taSave','Save '+deskLabel[k],'main')+(site&&selection.length?sButton('taUse','Save & assign to '+chosen().name):''));
 if(keep)$('studio').scrollTop=top;
 const bind=(id,o,key,num=false)=>{$(id).oninput=e=>{o[key]=num?Number(e.target.value):e.target.value}};
 bind('taName',d,'name');bind('taPic',d,'pic');attachArt('taPic','event');bind('taDesc',d,'desc');if(!site)hookGate(d);
 items.forEach((t,i)=>{
  if(site){bind('titleT'+i,t,'title');bind('bodyT'+i,t,'body');bind('diffT'+i,t,'difficulty',true);wireRewards(t,i)}
  bind('textT'+i,t,'text');if(!site){bind('projAction'+i,t,'projectAction');bind('amtT'+i,t,'amount',true);
  $('prizeT'+i).oninput=e=>{t.prize=e.target.value;$('amtT'+i).disabled=!t.prize}}
  linkFields(t,i);
  if(i)$('upT'+i).onclick=()=>{[items[i],items[i-1]]=[items[i-1],items[i]];drawTale(true)};
  if(items.length>1)$('dropT'+i).onclick=()=>{items.splice(i,1);drawTale(true)}
 });
 if(items.length<(site?6:4))$('taAdd').onclick=()=>{items.push(site?baseChapter(items.length):basePrize());drawTale(true)};
 const preview=()=>{if(site)$('digWarnings').textContent=siteCautions(d).join(' ');$('taPreview').innerHTML='<h3>'+esc(d.name)+'</h3><p>'+esc(d.desc)+'</p>'+items.map(t=>'<div class="sample">'+(site?'<strong>'+esc(t.title)+'</strong><p>'+esc(t.body)+'</p>':'')+esc(t.text)+(site?chapterLabels(t).map(x=>' · '+esc(x)).join(''):t.prize?' · +'+esc(t.amount)+' '+esc(resourceName(t.prize)):'')+(t.mod?' · '+esc(friendly(t.mod)):'')+(t.next?' → '+esc(followID(t)?.name)+' ('+esc(t.delay)+' days)':'')+'</div>').join('')};
 $('studioBody').oninput=preview;$('studioBody').onchange=preview;preview();
 $('taBack').onclick=closeStudio;
 const save=apply=>studioTry(()=>{connectTale(k,d,existing);draft=null;catalog();render();$('studio').close();forgeStatus('Saved '+d.name+'. Use Save project to keep it on disk.');if(apply)placeSite(d);showShelf()});
 $('taSave').onclick=save(false);if(site&&selection.length)$('taUse').onclick=save(true)
}
for(const v of ['systems','galaxy',...Object.keys(deskNames)])$('tab'+v[0].toUpperCase()+v.slice(1)).onclick=()=>openDesk(v);
wireAtlas();fitChart();
function tryStory(kind,record){
 draft=null;
 const queue=[{kind,record}],history=[];
 function advance(){
  const step=queue.shift(),log=history.length?'<div class="exampleBox"><strong>Story so far</strong><p>'+history.map(esc).join('<br>')+'</p></div>':'';
  if(!step){
   studioScreen('End of preview',log+'<p>This walkthrough does not change your project or simulate game rules.</p>',sButton('runAgain','Try another path','lib')+sButton('runDone','Finish','main'));
   $('runAgain').onclick=()=>tryStory(kind,record);$('runDone').onclick=closeStudio;return
  }
  const {kind:k,record:d,index=0,delay=0}=step,site=k==='sites',anom=k==='anomalies',t=site?d.chapters[index]:null;
  const opts=site?[t]:d.choices;
  const context=site?'Excavation '+(index+1)+' / '+d.chapters.length+' · '+d.name:anom?'Anomaly · difficulty '+d.level:'Empire event'+(delay?' · '+delay+' days later':'');
  let h=(k==='events'?'<p class="tip">Preview assumes the requirements are met. '+esc(gateSummary(d))+'</p>':'')+'<p class="eyebrow">'+esc(context)+'</p>'+(anom||site&&!index?'<p>'+esc(d.desc)+'</p>':'')+'<div class="sample"><h3>'+esc(site?t.title:anom?d.title:d.name)+'</h3><p style="white-space:pre-wrap">'+esc(site?t.body:anom?d.result:d.desc)+'</p></div><p>Choose a response to follow this branch.</p>';
  const labels=opts.map(t=>[...(site?chapterLabels(t):[]),t.prize?'+'+t.amount+' '+resourceName(t.prize):'',t.mod?friendly(t.mod):'',t.deposit?friendly(t.deposit):'',t.site?'Dig site · '+taleFind('sites',t.site).name:'',t.next?followID(t).name+(t.delay?' after '+t.delay+' days':''):'',t.script?'Additional scripted effects':''].filter(Boolean).join(' · '));
  opts.forEach((v,i)=>{h+='<div class="choice">'+sButton('tryOpt'+i,v.text,'lib')+'<p>'+esc(labels[i]||'Continue without a reward')+'</p></div>'});
  studioScreen('Story preview',h+log,sButton('runDone','Exit preview'));
  $('runDone').onclick=closeStudio;
  opts.forEach((v,i)=>$('tryOpt'+i).onclick=()=>{
   history.push((site?t.title:d.name)+' — '+v.text+(labels[i]?' · '+labels[i]:''));
   if(site&&index+1<d.chapters.length)queue.unshift({kind:k,record:d,index:index+1});
   if(v.site)queue.unshift({kind:'sites',record:taleFind('sites',v.site)});
   if(v.next)queue.unshift({kind:'events',record:followID(v),delay:v.delay});
   advance()
  })
 }
 advance()
}
