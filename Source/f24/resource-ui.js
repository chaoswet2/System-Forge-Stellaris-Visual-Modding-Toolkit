function oreBox(v){
 const a=oreEntries(v);
 let h='<div class="oreBox"><div class="row"><strong>Orbital resources</strong><button class="lib" id="oreAdd">＋ Add resource</button></div><div id="oreRows">'+oreRows(v)+'</div><label class="check"><input id="oreKeep" type="checkbox" '+(v.keepDeposits?'checked':'')+'> Keep generated deposits</label></div>';
 return h
}
function oreRows(v){
 let a=oreEntries(v);
 const warnings=[];
 if(stationSet(v).size>1)warnings.push('Mixed stations. Move one deposit to another body.');
 if(v.cls&&lookup('classes',v.cls).tag==='Colonizable')warnings.push('Colonizable world. Prefer an uninhabitable body for orbital mining.');
 if(a.length&&v.keepDeposits)warnings.push('Random deposits may change the result.');
 return a.map((e,j)=>'<div class="oreLine"><div><strong>'+esc(yieldText(e.yields))+'</strong><p>'+stationName(e.station)+' · '+esc(e.custom?'Custom':sourceForID('deposits',e.id))+'</p><code>'+esc(e.id)+'</code></div><button data-rm-ore="'+j+'" aria-label="Remove '+esc(e.id)+'">×</button></div>').join('')+(!a.length?'<p>Assign energy, minerals, rare resources or research.</p>':'')+warnings.map(t=>'<p class="caution">'+t+'</p>').join('')
}
function useOreTarget(){return selection.length?chosen():sys().suns[targetSun]}
function removeOre(v,n){
 const e=oreEntries(v)[n];if(!e)return;
 if(e.custom)v.customOre.splice(e.i,1);else v.deposit=deposits(v).filter((x,i)=>i!==e.i).join(', ')
}
function attachOre(){
 const v=useOreTarget();
 $('oreAdd').onclick=openOre;
 $('oreKeep').onchange=e=>{v.keepDeposits=e.target.checked;refreshOre();paint()};
 bindRemove();
}
function refreshOre(){if(selection.length&&$('lifeNotes'))$('lifeNotes').innerHTML=lifeNotes(chosen());$('oreRows').innerHTML=oreRows(useOreTarget());bindRemove()}
function bindRemove(){
 $('oreRows').querySelectorAll('[data-rm-ore]').forEach(x=>x.onclick=()=>{removeOre(useOreTarget(),+x.dataset.rmOre);render();forgeStatus('Removed the selected orbital deposit.')})
}
function openOre(){
 const v=useOreTarget();
 $('oreTitle').textContent='Orbital resources · '+(v.name||sys().name+' '+comps[targetSun]);
 const sorted=oreKeys().sort((a,b)=>{const priorit=k=>k==='energy'?-2:k==='minerals'?-1:0;return priorit(a)-priorit(b)||resourceName(a).localeCompare(resourceName(b))});
 const initial=selection.length?'minerals':'energy';
 menu('oreType',sorted.map(k=>[k,resourceName(k)+(ores[k]?.s.includes(0)?'':' · '+(records('stock').find(x=>x.id===k)?.source||sourceForID('resources',k)))]),initial);
 menu('oreMod',[[-1,'All sources'],...providers.map((p,i)=>[i,p]).filter(([i])=>orbitalIDs.some(k=>orbital(k).s.includes(i)))],-1);
 $('oreStation').value=[...stationSet(v)][0]||defaultStation(initial);
 $('oreValue').value=3;$('oreMessage').textContent='';$('oreFind').value='';$('oreKind').value='all';
 previewAmount();showPresets();$('oreDialog').showModal()
}
function submitOre(fn){
 try{const v=useOreTarget();fn(v);$('oreDialog').close();render();forgeStatus('Resource added. Save project to keep your changes. Use Export mod ZIP to include custom deposits.')}
 catch(err){$('oreMessage').textContent=err.message}
}
function previewAmount(){
 const key=$('oreType').value,n=Number($('oreValue').value),station=$('oreStation').value;
 const id=matchPreset(key,n,station),deps=records('stock').find(x=>x.id===key)?.requires||ores[key]?.tech||[];
 $('oreHint').textContent=(n>0&&n<=99999&&roundYield(n)===n?(id?'Uses '+id:'Creates a custom deposit in the mod ZIP.'):'Use 0.001 to 99,999 with up to 3 decimal places.')+(deps.length?'  ·  Tech listed by source — '+deps.join(', '):'');
 $('oreMessage').textContent='';
}
function showPresets(){
 const fields=$('oreFind').value.trim().toLowerCase().split(/\s+/),src=+$('oreMod').value,st=$('oreKind').value;
 const ids=orbitalIDs.filter(id=>{
  const d=orbital(id);if((src!==-1&&!d.s.includes(src))||(st!=='all'&&d.station!==st))return false;
  const text=[id,sourceForID('deposits',id),...Object.keys(d.yields),yieldText(d.yields)].join(' ').toLowerCase();
  return fields.every(q=>text.includes(q))
 });
 function rank(id){const keys=Object.keys(orbital(id).yields);return keys.includes('energy')?0:keys.includes('minerals')?1:2}
 ids.sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b,'en',{numeric:true}));
 $('oreCount').textContent=ids.length+' presets';
 const list=$('oreMatches');list.scrollTop=0;list.replaceChildren();
 for(const id of ids){
  const d=orbital(id),btn=document.createElement('button');btn.className='result';
  btn.innerHTML='<div class="row"><strong>'+esc(yieldText(d.yields))+'</strong><span class="station '+d.station+'">'+stationName(d.station)+'</span></div><code>'+esc(id)+'</code> <span class="src"> · '+esc(sourceForID('deposits',id))+'</span>';
  btn.onclick=()=>submitOre(v=>addPreset(v,id));list.append(btn);
 }
 if(!ids.length)list.textContent='No matching preset. You can set an amount above.'
}
function oreSummary(){
 const {values,rows,mining,research}=totals(sys());
 $('oreSum').innerHTML=Object.entries(values).map(([k,n])=>'<span class="yield">'+esc(resourceName(k))+' <b>+'+n+'</b></span>').join('')||'<p>No orbital deposits assigned yet.</p>';
 $('oreCounts').textContent=mining+' mining · '+research+' research';
 $('oreBodies').innerHTML=rows.map(e=>'<button class="oreJump" data-jump="'+e.path+'">'+esc(e.label)+' <span>'+esc(yieldText(e.yields))+'</span></button>').join('');
 $('oreBodies').querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>{const p=btn.dataset.jump;if(p.startsWith('s')){selection=[];targetSun=+p.slice(1)}else selection=p.split(',').map(Number);render()});
}
function connectOre(){
 $('oreClose').onclick=()=>$('oreDialog').close();
 $('oreType').onchange=()=>{$('oreStation').value=[...stationSet(useOreTarget())][0]||defaultStation($('oreType').value);previewAmount()};
 $('oreStation').onchange=previewAmount;$('oreValue').oninput=previewAmount;
 $('oreChoose').onclick=()=>submitOre(v=>amountOre(v,$('oreType').value,Number($('oreValue').value),$('oreStation').value));
 $('oreFind').oninput=showPresets;$('oreKind').onchange=showPresets;$('oreMod').onchange=showPresets;
}
