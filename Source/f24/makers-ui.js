function extraFields(d,field,pair,handlers){
 const k=d.kind,f=(key,label,mode='text')=>field(d,key,label,'m'+key,mode),opts=a=>a.map(x=>[x,friendly(x)]),res=knownResources().filter(Boolean).map(x=>[x,resourceName(x)]);
 let h=field(d,'desc','Description','designText','area');if(k==="components")return h+componentFields25(d,field,pair,handlers);if(schema24(k))return h+fields24(d,field,pair);if(k==='features')return h+featureFields(d,field,pair,handlers);
 const bonus=(x,i)=>pair(field(x,'stat','Empire effect','stat'+i,Object.entries(countryEffects),()=>drawDesign()),field(x,'power',x.stat.endsWith('_add')?'Amount':'Percent','power'+i,'number'));
 const repeat=(key,cap,title,max,create)=>{
  h+='<div class="row"><strong>'+title+'</strong>'+sButton('more20','＋ Add','lib')+'</div>';
  d[key].forEach((x,i)=>{
   h+='<section class="choice">'+field(x,'title',cap+' '+(i+1),'title'+i)+(key==='options'?bonus(x,i):field(x,'end','End progress · last stage must end at 100','end'+i,'number'))+sButton('remove20'+i,'Remove','danger')+'</section>';
   handlers.push(()=>$('remove20'+i).onclick=()=>{if(d[key].length===(key==='options'?2:1))return studioError('Keep the minimum number of entries.');d[key].splice(i,1);drawDesign()})
  });
  handlers.push(()=>$('more20').onclick=()=>{if(d[key].length>=max)return studioError('Maximum '+max+' entries.');create();drawDesign()})
 };
 if(k==='resources')h+=pair(f('max','Maximum stockpile','number'),f('trade','Market trading',[['yes','Enabled'],['no','Disabled']]))+pair(f('batch','Units per trade','number'),f('priceUnit','Price per batch','number'))+f('icon','Resource icon · upload in Graphics',[['','Automatic crystal icon'],...uploads().filter(x=>x.role==='resources').map(a=>[a.key,a.key])])+f('display','Strategic resources panel',[['auto','Register in top bar and sectors'],['external','External UI patch handles this']])+'<p>Automatic registration replaces two shared interface lists. Scan the matching resource patch to merge standard list entries. Custom layouts need a separate patch. Market trading is independent.</p>';
 if(k==='policies'){h+=f('group','Policy category',opts(['economy','society','research','diplomacy','military']));repeat('options','Option','Policy choices',8,()=>d.options.push({title:'',stat:'army_damage_mult',power:5}))}
 if(k==='edicts')h+=bonus(d,0)+pair(f('days','Duration in days · −1 for ongoing','number'),f('upkeep','Monthly upkeep','number'));
 if(d.price)h+=pair(f('price','Cost resource',res),f('amount','Activation cost','number'));
 if(d.reward)h+=pair(f('reward','Reward resource',res),f('gain','Amount · 0 to skip','number'));
 if(k==='decisions')h+=f('modifier','Planet modifier',[['','None'],...creations.mods.map(x=>[x.id,x.name])])+pair(f('duration','Modifier days','number'),f('build','Enactment days','number'));
 if(d.requires)h+=requireFields(d,handlers);
 if(k==='names'){
  h+=f('category','Category',opts(['Humanoid','Mammalian','Reptilian','Avian','Arthropoid','Molluscoid','Fungoid','Plantoid','Machine']));
  for(const [key,label] of Object.entries(nameFields))h+=f(key,label,'area')
 }
 if(k==='species'){
  const bank=(p,label,ids)=>f(p,label).replace('<input ','<input list="bank20'+p+'" ')+'<datalist id="bank20'+p+'">'+[...new Set(ids)].map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>';
  h+=f('plural','Plural')+pair(f('planet','Homeworld name'),f('star','Home system name'))+pair(bank('family','Class ID',['HUM','MAM','REP','AVI','ART','MOL','FUN','PLANT',...records('family').map(x=>x.id)]),bank('portrait','Portrait ID',['human',...records('portrait').map(x=>x.id)]))+bank('list','Namelist ID · optional',[...ownKind('names').map(gameKey),...records('namelist').map(x=>x.id),'HUM1','HUMAN1'])+f('traits','Trait IDs · separate with commas','area')+'<p>Match the portrait to the class. The organic trait is included. Assign to a pre-FTL world to use the exact portrait and traits. The random species name pool uses the names only.</p>';
  ownKind('traits').forEach((x,i)=>{h+=sButton('tr20'+i,'＋ '+x.name);handlers.push(()=>$('tr20'+i).onclick=()=>{d.traits=[...new Set([...listNames(d.traits),gameKey(x)])].join(', ');drawDesign()})})
 }
 if(k==='situations'){
  h+=pair(f('start','Start',[['player','Players at game start'],['manual','From an external script']]),f('rate','Monthly progress','number'))+pair(f('pic','Illustration',opts(pics())),f('event','On completion',[['','No event'],...tales.events.map(e=>[e.id,e.name])]));
  repeat('stages','Stage','Progress stages',10,()=>{const a=d.stages;a.push({title:'',end:100});a.forEach((s,i)=>s.end=Math.round(100*(i+1)/a.length))})
 }
 return h
}
function extraPreview(d){if(d.kind==="components")return componentPreview25(d);if(schema24(d.kind))return preview24(d);if(d.kind==='features')return featurePreview(d);
 let h='<div class="eyebrow">Preview · '+extraEditors[d.kind]+'</div><h2>'+esc(d.name||'Untitled')+'</h2><small>'+esc(gameKey(d))+'</small><p>'+esc(d.desc)+'</p>';
 function line(label,value){h+='<div class="flow"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>'}
 if(d.kind==='resources'){h+=previewArt(d.icon,'resources');line('Storage',d.max);if(d.trade==='yes')line(d.batch+' units',d.priceUnit+' credits')}
 if(d.price)line('Cost',d.amount+' '+resourceName(d.price));
 if(d.reward)line('Reward',d.gain+' '+resourceName(d.reward));
 if(d.kind==='edicts'){line('Duration',d.days===-1?'Ongoing':d.days+' days');line('Upkeep',d.upkeep)}
 for(const x of d.options||(d.stat?[d]:[])){if(x.title)h+='<section>'+esc(x.title)+'</section>';line(countryEffects[x.stat],x.power+(x.stat.endsWith('_add')?'':'%'))}
 if(d.kind==='names')for(const [p,label] of Object.entries(nameFields))line(label,listNames(d[p]).length+' · '+(listNames(d[p])[0]||'—'));
 if(d.kind==='species'){line(d.family,d.portrait);line(d.star,d.planet);line('Traits',d.traits)}
 if(d.stages){h+=previewArt(d.pic,'event');for(const s of d.stages){line(s.title,s.end+'%');h+='<progress max="100" value="'+Number(s.end)+'"></progress>'}line('Estimated duration',d.rate>0?Math.ceil(100/d.rate)+' months':'—')}
 if(d.requires?.length)line('Required technology',d.requires.join(', '));
 return h
}
