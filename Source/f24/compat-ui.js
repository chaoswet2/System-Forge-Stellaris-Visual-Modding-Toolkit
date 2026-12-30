function modRuleFields(r,i,sel,inp){
 const kind=r.type,rows=records(kind);
 const base=kind==='mega'?cat.megas:kind==='stock'?oreKeys():[];
 const project=designs().filter(x=>x.kind===kind+'s').map(gameKey);
 const ids=[...new Set([...rows.map(x=>x.id),...project,...base])];
 const suggestions=ids.map(id=>'<option value="'+esc(id)+'">'+esc(friendly(id))+'</option>').join('');
 let html=inp('target'+i,'Search or enter an ID',r.value,'list="modList'+i+'" placeholder="Type part of an ID"')+'<datalist id="modList'+i+'">'+suggestions+'</datalist>';
 if(rows.length)html+='<details><summary>Browse '+rows.length+' scanned entries</summary>'+sel('browse'+i,'Choose from installed definitions',[['','Choose an entry…'],...rows.map(x=>[x.id,x.id+' · '+x.source])],r.value)+'</details>';
 html+='<p id="modTip'+i+'" style="overflow-wrap:anywhere"></p>';
 if(hasScope19(r))html+=sel('scope'+i,'Where should the check run?',Object.entries(contexts).map(([v,[s]])=>[v,s]),r.scope)+'<p>Verify the scope in the source mod. A planet check runs on any one owned planet. Multiple conditions may match different planets.</p>';
 if(hasAmount(r))html+='<div class="grid">'+sel('op'+i,'Comparison',compareOps.map((x,j)=>[x,['At least','More than','Exactly','Less than','At most'][j]]),r.op)+inp('amount'+i,'Amount or scripted value',r.amount,'list="amountList19"')+'</div>';
 if(kind==='trigger')html+=inp('args'+i,'Arguments · leave empty for a yes/no trigger',r.args,'placeholder="TYPE = dyson_sphere_5, COUNT = 1" maxlength="1500"')+'<p>Use comma-separated names and simple values. Check the original trigger for optional arguments and required event targets.</p>';
 if(kind==='mega')html+='<p>Match the exact stage and star variant. Upgraded and restored versions can have different IDs. Use “At least one” for alternative stages.</p>';
 return html
}
function note19(r,i){
 const match=records(r.type).filter(x=>x.id===r.value);
 $('modTip'+i).textContent=match.length?(match.length>1?'Multiple definitions · check mod load order. ':'')+match.map(x=>x.source+' / '+symbolNote(x)).join(' • '):r.value?'Manual or bundled ID. Verify it in the active playset.':'Scan an unpacked mod folder to add its IDs. Keep the supplying mod enabled.'
}
function bindModRule(r,i,listen){
 const update=v=>{r.value=v.trim();note19(r,i)};
 listen('target'+i,update);
 if(records(r.type).length)$('browse'+i).onchange=e=>{$('target'+i).value=e.target.value;update(e.target.value);showGateHint(draft)};
 if(hasAmount(r)){listen('amount'+i,v=>r.amount=v.trim());listen('op'+i,v=>r.op=v)}
 if(hasScope19(r))listen('scope'+i,v=>r.scope=v);
 if(r.type==='trigger')listen('args'+i,v=>r.args=v);
 note19(r,i)
}
function amountList19(){
 const rows=[...records('constant').map(x=>['@'+x.id,x.source+' · '+x.number]),...records('scriptValue').filter(x=>!x.params.length).map(x=>['value:'+x.id,x.source])];
 return '<datalist id="amountList19">'+rows.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</datalist>'
}
function symbolRows19(){
 const found=new Set(symbols().map(x=>JSON.stringify([x.type,x.source,x.id])));
 return [...symbols(),...media().filter(x=>!found.has(JSON.stringify([x.type,x.source,x.id])))]
}
function reusePrerequisites(d,handlers){
 const items=symbols().filter(x=>x.requires.length).sort((a,b)=>a.id.localeCompare(b.id));
 if(!items.length)return '';
 handlers.push(()=>{
  const pick=$('reusePick'),filter=$('reuseFilter'),hint=$('reuseHint');
  const current=()=>pick.value===''?null:items[Number(pick.value)];
  const show=()=>{const row=current();hint.textContent=row?'Requires '+row.requires.join(', '):'Choose a definition to review its technologies.';$('reuseAdd').disabled=!row};
  filter.oninput=()=>{
   const q=(filter.value||'').trim().toLowerCase().split(/\s+/);
   const options19=items.map((r,i)=>[i,r.id+' · '+r.source+' · '+r.type]).filter(([,label])=>q.every(t=>label.toLowerCase().includes(t)));
   pick.innerHTML=options([['',options19.length?'Choose a definition…':'No matching definitions'],...options19],'');show()
  };
  pick.onchange=show;filter.oninput();
  $('reuseAdd').onclick=()=>{
   const row=current();if(!row)return;
   const next=[...new Set([...d.requires.filter(Boolean),...row.requires])];
   if(next.includes(gameKey(d)))return studioError('A technology cannot require itself.');
   d.requires=next;drawDesign()
  }
 });
 return '<details><summary>Reuse technology requirements from a scanned definition</summary><p>Copies the listed prerequisite IDs into this design. Conditional scripts and other restrictions stay in the source mod.</p><input id="reuseFilter" aria-label="Filter by mod or definition" placeholder="Search a mod, building or megastructure"><select id="reusePick" aria-label="Source definition"></select><p id="reuseHint"></p>'+sButton('reuseAdd','Add these prerequisites','lib')+'</details>'
}
