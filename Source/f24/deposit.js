const featureModes={surface:'Surface feature',mining:'Mining station',research:'Research station'};
const featureIcons={surface:'d_levitating_rocks',mining:'d_mining_station',research:'d_engineering_research'};
const featureCats=['deposit_cat_rare','deposit_cat_rare_resource','deposit_cat_minerals','deposit_cat_energy','deposit_cat_food'];
function featureById(id){return ownKind('features').find(x=>gameKey(x)===id)}
function capacitySources(id){return ownKind('features').filter(x=>x.caps.some(r=>r.id===id))}
function featureMeta(d){return {s:[],tag:featureModes[d.mode],station:d.mode==='surface'?undefined:d.mode,yields:Object.fromEntries(d.produces.map(r=>[r.id,r.amount]))}}
function featureSummary(d){
 return [...d.produces,...d.caps].map(r=>'+'+r.amount+' '+(designs().find(x=>gameKey(x)===r.id)?.name||friendly(r.id))+(d.caps.includes(r)?' capacity':' / month')).join(' · ')
}
function checkFeature(d){
 if(!Object.hasOwn(featureModes,d.mode)||!symID(d.icon)||!featureCats.includes(d.category))throw Error('Choose a type, valid icon ID and category.');
 for(const a of [d.produces,d.caps]){
  if(!Array.isArray(a)||a.some(r=>!r||!symID(r.id)||!Number.isFinite(r.amount)||r.amount<=0||r.amount>99999||roundYield(r.amount)!==r.amount||a===d.caps&&!Number.isInteger(r.amount)))throw Error('Use positive amounts up to 99999. Capacity uses whole numbers and production allows three decimal places.');
  if(new Set(a.map(r=>r.id)).size!==a.length)throw Error('Combine duplicate entries into one amount.')
 }
 if(!d.produces.length&&!d.caps.length)throw Error('Add production or district capacity.');
 if(d.mode!=='surface'&&d.caps.length)throw Error('Only surface features can grant district capacity.')
}
function featureScript(d){
 const surface=d.mode==='surface',lines=[gameKey(d)+' = {','    icon = '+d.icon,'    is_for_colonizable = '+(surface?'yes':'no')];
 if(surface)lines.push('    category = '+d.category);
 else lines.push('    station = shipclass_'+d.mode+'_station');
 if(d.produces.length)lines.push('    resources = {','        category = '+(surface?'planet_deposits':'orbital_'+d.mode+'_deposits'),'        produces = {',...d.produces.map(r=>'            '+r.id+' = '+r.amount),'        }','    }');
 if(d.caps.length)lines.push('    planet_modifier = {',...d.caps.map(r=>'        '+r.id+'_max_add = '+r.amount),'    }');
 return [...lines,'    drop_weight = { weight = 0 }','}'].join('\n')
}
function featureChoices(k,ids){
 const a=ownKind(k).map(x=>[gameKey(x),x.name+' · Project']);
 for(const id of new Set(ids))if(id&&!a.some(x=>x[0]===id))a.push([id,k==='resources'?resourceName(id):friendly(id)]);
 return a
}
function districtChoices(){return featureChoices('districts',['district_mining','district_generator','district_farming',...records('district').map(x=>x.id)])}
function featureFields(d,field,pair,handlers){
 let h=field(d,'mode','Deposit type','depMode',Object.entries(featureModes),()=>{
  if(Object.values(featureIcons).includes(d.icon))d.icon=featureIcons[d.mode];
  drawDesign()
 });
 const surf=d.mode==='surface';
 if(surf)h+=field(d,'category','Surface category','depCategory',featureCats.map(id=>[id,friendly(id.slice(12))]));
 h+=field(d,'icon','Icon ID','depIcon').replace('<input ','<input list="depIcons" ')+'<datalist id="depIcons">'+[...Object.values(featureIcons),'d_monument','d_arid_highlands'].map(x=>'<option value="'+x+'"></option>').join('')+'</datalist>';
 function rows(p,label,items){
  const cap=p==='caps',a=d[p];
  h+='<div class="row"><strong>'+label+'</strong>'+sButton('new'+p,'＋ Add','lib')+'</div>';
  handlers.push(()=>$('new'+p).onclick=()=>{const item=items.find(([id])=>!a.some(r=>r.id===id));if(item){a.push({id:item[0],amount:1});drawDesign()}else $('studioNote').textContent='All available entries have been added.'});
  a.forEach((r,i)=>{
   const key=p+i,choices=items.some(x=>x[0]===r.id)?items:[[r.id,r.id+' · Unresolved'],...items];
   h+='<div class="digAward quantity">'+field(r,'id',cap?'District':'Resource',key,choices)+field(r,'amount',cap?'Extra slots':'Per month',key+'n','number').replace('type="number"','type="number" min="'+(cap?1:0.001)+'" step="'+(cap?1:0.001)+'"')+sButton(key+'del','Remove','danger')+'</div>';
   handlers.push(()=>$(key+'del').onclick=()=>{a.splice(i,1);drawDesign()})
  })
 }
 rows('produces',surf?'Colony production':'Station output',featureChoices('resources',[...oreKeys(),...knownResources()]));
 if(surf||d.caps.length)rows('caps','District capacity',districtChoices());
 return h+'<p>'+(surf?'Linking a project district limits it to slots provided by deposits. External districts must support capacity limits.':'Choose an uninhabitable body. One station collects all listed resources.')+' Deposits are placed manually and never spawn randomly.</p>'
}
function featurePreview(d){return '<div class="shelfBox"><small>'+featureModes[d.mode]+'</small><h3>'+esc(d.name||'New deposit')+'</h3><p>'+esc(d.desc)+'</p><strong>'+esc(featureSummary(d)||'Add an effect below')+'</strong></div>'}
function assignFeature(v,d){
 const id=gameKey(d);initOres(v);
 if(d.mode!=='surface')return addPreset(v,id);
 if(!v.cls)throw Error('Choose a planet or moon.');
 if(deposits(v).includes(id))throw Error('This feature is already assigned.');
 if(!deposits(v).length&&!v.customOre.length)v.keepDeposits=true;
 v.deposit=[...deposits(v),id].join(', ')
}
function featureBox(v){
 const a=ownKind('features'),placed=deposits(v).map(featureById).filter(x=>x?.mode==='surface');
 return '<div class="shelfBox"><div class="row"><strong>Project deposits</strong>'+sButton('makeDep','＋ New','lib')+'</div>'+placed.map((x,i)=>'<div class="row"><span>'+esc(x.name)+'<br><small>'+esc(featureSummary(x))+'</small></span>'+sButton('unplace'+i,'Remove','danger')+'</div>').join('')+(a.length?'<label for="depChoice">Deposit to add</label><select id="depChoice">'+a.map(x=>'<option value="'+esc(gameKey(x))+'">'+esc(x.name+' · '+featureModes[x.mode])+'</option>').join('')+'</select><p id="depEffects"></p>'+sButton('putDep','＋ Assign','lib'):'<small>Create a surface feature or orbital deposit.</small>')+'</div>'
}
function hookFeatures(v){
 $('makeDep').onclick=()=>{openDesk('features');editDesign('features')};
 if(!ownKind('features').length)return;
 const pick=()=>featureById($('depChoice').value)||ownKind('features')[0];
 $('depChoice').onchange=()=>{$('depEffects').textContent=featureSummary(pick())};
 $('depChoice').onchange();
 $('putDep').onclick=safe(()=>{const d=pick();assignFeature(v,d);render();forgeStatus('Assigned '+d.name+' to '+v.name)});
 deposits(v).map(featureById).filter(x=>x?.mode==='surface').forEach((d,i)=>$('unplace'+i).onclick=()=>{v.deposit=deposits(v).filter(id=>id!==gameKey(d)).join(', ');render()})
}
