let browseType='',pickAction=null;
function friendly(id){if(id?.startsWith('pc_')){const x=ownKind('worlds').find(x=>gameKey(x)===id);if(x)return x.name;}if(id?.startsWith('d_')&&featureById(id))return featureById(id).name;const custom=authored('mods',id)||authored('anomalies',id)||authored('sites',id);return custom?custom.name:id.replace(/^(?:pc|sc|pm|d)_/,'').replace(/_world_effect$/,'').replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase())}
function statsAt(k,id){
 const z=lookup(k,id),st=z.stats||[];
 return st.length?'<div class="numbers">'+st.map(a=>{let [stat,n]=a.split(' ');let v=Number(n),pct=/_mult$/.test(stat)||['pop_happiness','pop_environment_tolerance','planet_orbital_bombardment_damage'].includes(stat);return '<span title="'+esc(a)+'">'+esc(friendly(stat.replace(/_(add|mult)$/,'')))+'</span><b>'+(v>0?'+':'')+(pct?Math.round(v*100000)/1000+'%':v)+'</b>'}).join('')+'</div>':''
}
function selectItem(k,id,fn){
 const v=chosen();
 if(k==='anomalies')anomalyTarget().anomaly=id;
 else if(k==='mods'){
  const a=v.bodies?v.starMods:v.mods;
  if(a.some(m=>m.id===id)||lookup('styles',v.style||'').mod===id)throw Error('This modifier is already present.');
  a.push({id,days:-1,mult:1})
 }else if(k==='stars')v.star=id;
 else if(k==='classes'){v.cls=id;if(v.style&&lookup('styles',v.style).base!==id)v.style=''}
 else if(k==='styles'){const z=lookup(k,id);if(v.mods.some(m=>m.id===z.mod))throw Error('Remove the matching modifier before applying this style.');v.cls=z.base;v.style=id}
 else if(k==='deposits'&&featureById(id))assignFeature(v,featureById(id));else if(k==='deposits'){v.deposit=[...deposits(v),id].join(', ')}
 else if(k==='sites')v.site=id;
 else if(k==='megas')v.megas.push({id,radius:100+v.megas.length*18,angle:((v.megas.length+1)*67)%360});
 else if(k==='effects'){if($('lookup'))$('lookup').value=id;return}
 render();forgeStatus(friendly(id)+' selected  ·  '+sourceForID(k,id)+'. Save the project to keep your changes.');
}
function browse(k){
 browseType=k;
 $('listTitle').textContent=k==='deposits'?'Surface features and other deposits':labels[k];$('query').value='';$('scope').textContent=({anomalies:'Choose one category. Check body type, DLC and event prerequisites. Hints show referenced classes, not guaranteed compatibility.',mods:'Shows likely planet modifiers. Star, habitat, event and other special entries may require additional conditions.',megas:'Unowned placement only. Some stages require an owner, a host planet or an event.',styles:'Sets a matching base class and applies the visual preset. The floating preset skips unique events.',sites:'Dig sites may require DLC, event targets or a specific world. Choose one per body.',classes:'Dummy classes used for artwork are excluded where identified.',effects:'Select a name to copy it to the lookup field. Supply parameters and check scope in your own script.'})[k]||'Choose an entry. Definitions stay in their source mods.';
 const entries=providers.map((p,i)=>[i,p]).filter(([i])=>cat[k].some(id=>lookup(k,id).s.includes(i)));
 menu('source',[[-1,'All sources'],...entries,...(cat[k].some(id=>!lookup(k,id).s.length)?[[-2,'Local files & project']]:[])],-1);
 $('pickError').textContent='';drawList();$('picker').showModal();$('query').focus()
}
function drawList(){
 let k=browseType,term=$('query').value.toLowerCase().trim().split(/\s+/),src=+$('source').value;
 let ids=(k==='deposits'?[...ownKind('features').map(gameKey),...cat[k]]:cat[k]).filter(id=>{if(k==='deposits'&&orbital(id))return false;
   let z=lookup(k,id);if(src===-2&&z.s.length||src>=0&&!z.s.includes(src))return false;
   let all=[id,friendly(id),authored(k,id)?.desc||'',z.tag||'',sourceForID(k,id),...(z.stats||[])].join(' ').toLowerCase();
   return term.every(x=>all.includes(x))
 });
 const match=$('query').value.trim().toLowerCase().replace(/ /g,'_');
 ids.sort((a,b)=>Number(b===match)-Number(a===match)||Number(b.endsWith(match))-Number(a.endsWith(match))||friendly(a).localeCompare(friendly(b)));
 $('totals').textContent=ids.length+' results';
 const list=$('matches');list.scrollTop=0;list.replaceChildren();let n=0;
 function page(){
  let chunk=ids.slice(n,n+55);n+=chunk.length;
  for(let id of chunk){
   let z=lookup(k,id),el=document.createElement('button');el.className='result';el.type='button';
   el.innerHTML='<div class="row"><strong>'+esc(friendly(id))+'</strong><span class="src">'+esc(sourceForID(k,id))+'</span></div><code>'+esc(id)+'</code>'+(z.tag?' <span class="note">'+esc(z.tag)+'</span>':'')+statsAt(k,id);
   el.onclick=()=>{try{selectItem(k,id);$('picker').close()}catch(e){$('pickError').textContent=e.message}};
   list.append(el)
  }
  if(n<ids.length){let more=document.createElement('button');more.textContent='Show more';more.onclick=()=>{more.remove();page()};list.append(more)}
 }
 if(ids.length)page();else list.textContent='No matches. Try a shorter search or another mod.'
}
$('query').oninput=drawList;$('source').onchange=drawList;$('dismiss').onclick=()=>$('picker').close();
function extraEditor(v,level){
 const list=level?v.mods:v.starMods;
 const btn=(k,label)=>'<button type="button" class="lib" data-browse="'+k+'">'+label+'</button>';
 const head=(id,k,n)=>'<div class="row"><b>'+esc(friendly(id))+'</b><button title="Remove" aria-label="Remove '+esc(id)+'" data-del="'+k+'" data-i="'+n+'">×</button></div><code>'+esc(id)+'</code><p class="src">'+esc(sourceForID(k,id))+'</p>';
 const num=(title,k,n,x,y)=>'<div><label>'+title+'<input type="number" step="'+(x==='mult'?'0.1':'1')+'" data-n="'+k+'" data-i="'+n+'" data-f="'+x+'" value="'+esc(y)+'"></label></div>';
 let html='<div class="tools">'+(level?btn('classes','Classes')+(cat.styles.length?btn('styles','Landscapes'):'')+btn('deposits','Surface features'):(countS(v)===1?btn('stars','Star catalog'):'')+btn('megas','＋ Structure'))+'</div>';
 if(level&&v.style)html+='<div class="card">'+head(v.style,'styles',0)+'<p>Sets '+esc(lookup('styles',v.style).base)+' and adds '+esc(lookup('styles',v.style).mod)+'.</p></div>';
 html+='<div class="row subsection"><strong>'+(level?'Planet modifiers':'Primary star modifiers')+'</strong>'+btn('mods','＋ Add')+'</div>';
 if(!level)html+='<p>Applies to A. Use star-compatible modifiers here. Select a planet or moon to edit its modifiers.</p>';
 if(level)html+='<div class="tools">'+sButton('writeMod','＋ Create modifier','lib')+'</div>';
 if(level)html+='<label class="check"><input type="checkbox" data-prop="natural" '+(v.natural?'checked':'')+'> Suppress random modifiers</label>';
 list.forEach((m,n)=>{html+='<div class="card">'+head(m.id,'mods',n)+statsAt('mods',m.id)+'<div class="grid">'+num('Days','mods',n,'days',m.days)+num('Multiplier','mods',n,'mult',m.mult)+'</div></div>'});
 if(list.length)html+='<p>−1 days means permanent. Values above show the base definition before scaling. Scripted and conditional effects may differ.</p>';
 if(level){
  html+='<div class="row subsection"><strong>Archaeology</strong>'+btn('sites',v.site?'Change':'＋ Site')+sButton('writeSite','＋ Create site','lib')+'</div>'+(v.site?'<div class="card">'+head(v.site,'sites',0)+'</div>':'');
 }else{
  v.megas.forEach((m,n)=>{html+='<div class="card">'+head(m.id,'megas',n)+'<div class="grid">'+num('Radius','megas',n,'radius',m.radius)+num('Angle','megas',n,'angle',m.angle)+'</div><p>Unowned, system-level placement.</p></div>'})
 }
 return html
}
function hookExtras(v){
 const box=$('detail');if(selection.length)$('writeSite').onclick=()=>startTale('sites');if(selection.length)$('writeMod').onclick=()=>startCreation('mods');
 box.querySelectorAll('[data-browse]').forEach(x=>x.onclick=()=>browse(x.dataset.browse));
 box.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{
  let k=x.dataset.del,i=+x.dataset.i;
  if(k==='sites')v.site='';else if(k==='styles')v.style='';else (k==='megas'?v.megas:v.bodies?v.starMods:v.mods).splice(i,1);
  render();forgeStatus('Removed. Save project to keep your changes.')
 });
 box.querySelectorAll('[data-n]').forEach(x=>x.oninput=()=>{
  let k=x.dataset.n,i=+x.dataset.i;
  (k==='megas'?v.megas:v.bodies?v.starMods:v.mods)[i][x.dataset.f]=Number(x.value);paint();
 });
}
function mishar(){
 const s=upgrade(demo());let n=1;
 while(systems.some(p=>p.key===localKey('sky_'+n)||p.name==='Skyreach '+n))n++;
 s.name='Skyreach '+n;s.key=localKey('sky_'+n);s.region=1;selectFreeRegion(s);roll(s);
 const b=s.bodies[1];b.name='Windward';b.size=22;b.natural=true;b.mods=[];
 idx=systems.length;systems.push(s);selection=[1];render();forgeStatus('Skyreach added to the active map. Windward is a continental world. Its map slot is editable.');
}
$('skyDemo').onclick=safe(mishar);
