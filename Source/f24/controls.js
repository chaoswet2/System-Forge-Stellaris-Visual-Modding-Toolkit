let targetSun=0;
function anomalyTarget(){return selection.length?chosen():sys().suns[targetSun]||sys().suns[0]}
function anomalyBox(v){
 let current=v.anomaly||'',label=!current&&inhabited(v)?'Random anomalies blocked by inhabitants':current==='none'?'Random anomalies blocked':current?friendly(current):'Default survey behavior';
 return '<div class="subsection"><div class="row"><strong>Anomaly</strong><button class="lib" id="anomalyAdd">'+(!current||current==='none'?'＋ Add anomaly':'Change')+'</button></div><div class="tools">'+sButton('writeAnomaly','＋ Create anomaly','lib')+(authored('anomalies',current)?sButton('editAnomaly','Edit','lib'):'')+'</div><p>'+esc(label)+'</p>'+(current&&current!=='none'?(revealAtStart(sys(),v)?'<p style="color:var(--sea)">Discovered at game start · Research with a science ship.</p>':'')+'<code>'+esc(current)+'</code><p>'+esc(sourceForID('anomalies',current))+' '+esc(lookup('anomalies',current).tag||'')+'</p>':'')+'<div class="row"><button id="anomalyOff" '+(current==='none'?'disabled':'')+'>Block random</button><button id="anomalyReset" '+(!current?'disabled':'')+'>Reset</button></div></div>'
}
function options(items,val){return items.map(([k,t])=>'<option value="'+esc(k)+'" '+(String(k)===String(val)?'selected':'')+'>'+esc(t)+'</option>').join('')}
function starControls(s){
 const n=countS(s);if(targetSun>=n)targetSun=0;
 const i=targetSun,v=s.suns[i],p=stellar(s);
 const num=(title,key,value,min,max)=>'<label>'+title+'<input data-astro="'+key+'" min="'+min+'" max="'+max+'" type="number" step="1" value="'+esc(value)+'"></label>';
 let h='<label for="layout">Configuration</label><select id="layout">'+options(Object.entries(layouts),s.layout)+'</select>';
 if(n>1){
  const ids=cat.pairs.filter(id=>countParts(id)===n);
  h+='<label for="pairSelect">Stellar combination</label><select id="pairSelect">'+options(ids.map(k=>[k,esc(lookup("pairs",k).tag||k)+' · '+k]),s.star)+'</select><p class="src">'+esc(sourceForID('pairs',s.star))+' · '+ids.length+' combinations</p>';

  h+='<div class="grid">'+(closeS(s)?num('Inner radius','inner',s.inner,5,150):'')+((wide(s)||s.layout==='pair3')?num('Outer radius','outer',s.outer,40,999):'')+num('Rotation °','rotate',s.rotate,0,359)+(n===3&&s.layout!=='close3'?num('C offset °','split',s.split,1,359):'')+'</div>';
  h+='<div class="suns">'+p.map((x,j)=>'<button data-sun="'+j+'" class="'+(i===j?'activeSun':'')+'">'+comps[j]+' · '+esc(friendly(x.component).replace(' Star',''))+'</button>').join('')+'</div>';
 }
 h+='<div class="grid"><label>Star '+comps[i]+' name<input id="sunName" maxlength="70" value="'+esc(v.name)+'" placeholder="Automatic"></label>'+num('Size','size',v.size,1,100)+'</div>';
 if(n===1)h+='<label class="check"><input type="checkbox" id="customSize" '+(s.customSize?'checked':'')+'> Set star size explicitly</label>';
 return h+oreBox(v)+anomalyBox(v)
}
function configureExtras(v,level){
 const s=sys(),sun=s.suns[targetSun];
 $('writeAnomaly').onclick=()=>startCreation('anomalies');
 if(authored('anomalies',anomalyTarget().anomaly))$('editAnomaly').onclick=()=>startCreation('anomalies',authored('anomalies',anomalyTarget().anomaly));
 $('anomalyAdd').onclick=()=>browse('anomalies');
 $('anomalyReset').onclick=()=>{anomalyTarget().anomaly='';render()};
 $('anomalyOff').onclick=()=>{anomalyTarget().anomaly='none';render()};
 if(level===1&&hosts(s).length>1)$('host').onchange=e=>{v.host=+e.target.value;render()};
 if(level)return;
 $('layout').onchange=e=>{switchLayout(s,e.target.value);targetSun=0;render();forgeStatus('Configuration updated. Planets whose previous host is unavailable move to the primary orbit group.')};
 if(countS(s)>1)$('pairSelect').onchange=e=>{s.star=e.target.value;render()};
 if(countS(s)===1)$('customSize').onchange=e=>{s.customSize=e.target.checked;paint()};
 $('sunName').oninput=e=>{sun.name=e.target.value;paint()};
 $('detail').querySelectorAll('[data-sun]').forEach(x=>x.onclick=()=>{targetSun=+x.dataset.sun;render()});
 $('detail').querySelectorAll('[data-astro]').forEach(x=>x.oninput=()=>{
  const k=x.dataset.astro;
  if(k==='size'){sun.size=+x.value;if(countS(s)===1){s.customSize=true;$('customSize').checked=true}}
  else s[k]=+x.value;
  paint()
 })
}
function generatorUI(){
 menu('genRegion',data.regions.map((r,i)=>[i,r]),sys()?.region??0);
 menu('genLayout',[['any','Mix of configurations'],...Object.entries(layouts)],'any');
 $('seed').value=Math.floor(Math.random()*1e8).toString();$('genError').textContent='';$('generator').showModal()
}
function runGenerator(){
 try{
  const seed=$('seed').value.trim()||Math.floor(Math.random()*1e8).toString();
  const created=makeRandom({layout:$('genLayout').value,region:+$('genRegion').value,amount:+$('amount').value,low:+$('minP').value,high:+$('maxP').value,seed,lifeMode:$('lifeMode').value,oreMode:$('oreMode').value,withRS:$('withRS').checked,withAnom:$('withAnom').checked,withMoons:$('withMoons').checked});
  const first=systems.length;systems.push(...created);idx=first;selection=[];targetSun=0;$('generator').close();render();
  forgeStatus('Added '+created.length+' new system'+(created.length>1?'s':'')+' in '+data.regions[sys().region]+(['primitive','presapient','either'].includes($('lifeMode').value)?' · '+created.filter(s=>s.bodies.some(inhabited)).length+' inhabited':'')+' · seed '+seed+'. Save the project to keep them.');
 }catch(e){$('genError').textContent=e.message}
}
function connectGenerator(){
 $('random').onclick=generatorUI;$('genClose').onclick=()=>$('generator').close();$('doGenerate').onclick=runGenerator;
 $('rerollSeed').onclick=()=>{$('seed').value=String(Math.floor(Math.random()*1e8))}
}
