function newScience(k){
 const common={kind:k,name:'',key:'',desc:''};
 return k==='tech'?{...common,area:'physics',category:'computing',tier:1,cost:2000,weight:60,icon:techIcons()[0],requires:[],stats:[]}:
 {...common,shape:'tree_12_11',perk:true,nodes:['Adoption','First steps','Shared purpose','New horizons','Cooperation','Legacy','Completion'].map(name=>({name,desc:'',stats:[]}))}
}
function requireFields(d,handlers){let h='';
  const refs=[...new Set([...designs().filter(x=>x.kind==='tech'&&x!==existing).map(gameKey),...media().filter(r=>r.type==='tech').map(r=>r.id),...records("tech").map(r=>r.id),...gateCatalog.tech])];
  h+='<div class="row"><strong>Prerequisites</strong>'+sButton('addNeed','＋ Prerequisite','lib')+'</div><p>All prerequisites must be researched. Choose a project, vanilla or scanned technology, or type an external ID.</p><datalist id="techList">'+refs.map(id=>'<option value="'+esc(id)+'">'+esc(designs().find(x=>gameKey(x)===id)?.name||friendly(id))+'</option>').join('')+'</datalist>';
  h+=quickLinks16(d,handlers,'tech')+reusePrerequisites(d,handlers);
  d.requires.forEach((v,i)=>{
   h+='<div class="digAward"><input aria-label="Required technology" id="need'+i+'" list="techList" value="'+esc(v)+'">'+sButton('cutNeed'+i,'Remove','danger')+'</div>';
   handlers.push(()=>{$('need'+i).oninput=e=>{d.requires[i]=e.target.value.trim();$('designPreview').textContent=designScript(d);$('liveDesign').innerHTML=previewDesign(d)};$('cutNeed'+i).onclick=()=>{d.requires.splice(i,1);drawDesign()}})
  });
  handlers.push(()=>$('addNeed').onclick=()=>{d.requires.push('');drawDesign();$('need'+(d.requires.length-1)).focus()})
 return h}
function scienceFields(d,field,pair,handlers){
 let h=field(d,'desc','Description','designText','area');
 const rows=a=>a.map(x=>[x,friendly(x)]);
 if(d.kind==='tech'){
  h+=pair(field(d,'area','Research area','techArea',rows(Object.keys(branches)),()=>{d.category=branches[d.area][0];drawDesign()}),field(d,'category','Category','techCategory',rows(branches[d.area])));
  h+=pair(field(d,'tier','Tier · 1 to 5','techTier','number'),field(d,'cost','Base research cost','techCost','number'));
  h+=pair(field(d,'weight','Draw weight','techWeight','number'),field(d,'icon','Technology icon','techIcon',rows(techIcons())));
  h+='<label class="check"><input id="techRare" type="checkbox" '+(d.rare?'checked':'')+'> Rare technology</label>';
  handlers.push(()=>$('techRare').onchange=e=>{d.rare=e.target.checked;$('designPreview').textContent=designScript(d);$('liveDesign').innerHTML=previewDesign(d)});
  h+=requireFields(d,handlers)
 }else{
  h+=tradition25(d,handlers);
  h+=field(d,'shape','Tree layout','treeShape',[['tree_12_11','Expansion · two branches with a fork'],['tree_11_111','Discovery · two parallel branches']],()=>drawDesign());
  h+='<label class="check"><input id="perkSlot" type="checkbox" '+(d.perk?'checked':'')+'> Grant an ascension perk slot on completion</label><p>Each numbered entry follows the requirements of its layout. The game applies adoption and completion automatically. Custom tree artwork needs separate setup.</p>';
  handlers.push(()=>$('perkSlot').onchange=e=>{d.perk=e.target.checked;$('designPreview').textContent=designScript(d);$('liveDesign').innerHTML=previewDesign(d)})
 }
 nodes15(d).forEach((item,i)=>{
  const prefix='n'+i+'x',parent=d.kind==='trees'?shapes[d.shape][i-1]:0;
  let title=d.kind==='tech'?'Research effects':i===0?'Adoption':i===6?'Completion':i+' · Requires '+(parent?'tradition '+parent:'adoption');
  h+='<section class="choice"><div class="row"><strong>'+title+'</strong>'+sButton(prefix+'add','＋ Effect','lib')+'</div>';
  if(d.kind==='trees')h+=field(item,'name','Name',prefix+'name','text',()=>{$('tree25x'+i).textContent=item.name})+field(item,'desc','Description',prefix+'desc','area');
  item.stats.forEach((r,j)=>{
   const key=prefix+j;
   h+='<div class="digAward quantity">'+field(r,'key','Country effect',key+'stat',Object.entries(countryEffects),()=>drawDesign())+field(r,'value',r.key.endsWith('_add')?'Amount':'Percent',key+'value','number')+sButton(key+'del','Remove','danger')+'</div>';
   handlers.push(()=>$(key+'del').onclick=()=>{item.stats.splice(j,1);drawDesign()})
  });
  handlers.push(()=>$(prefix+'add').onclick=()=>{const key=Object.keys(countryEffects).find(x=>!item.stats.some(r=>r.key===x));if(!key)return studioError('All available effects are listed.');item.stats.push({key,value:key.endsWith('_add')?1:10});drawDesign()});
  h+='</section>'
 });
 return h
}
function graphicsDesk(){
 const all=symbolRows19();
 $('forgeShelf').innerHTML=artDeskHTML()+'<div class="shelfBox"><div class="row"><h2>Graphics & mod definitions</h2>'+sButton('rescan','Scan mod folder','main')+'</div><p>Choose an unpacked mod root to index common, events, interface and gfx. Search by ID, prerequisite or file. Use scanned IDs in Events → Starting conditions. Static IDs, simple parameters and direct technology prerequisites stay in this project. Scope, mod load order and dynamic IDs need manual checks. Keep the source mods enabled. Scans only store references. Uploaded artwork is included in your mod.</p><div class="grid"><input aria-label="Search assets" id="gfxFilter" placeholder="Search ID, folder or mod"><select aria-label="Filter by kind" id="gfxType">'+options([['','All entries'],['sprite','Sprites'],['texture','Textures'],...Object.entries(symbolNames)],'')+'</select></div><p id="gfxCount"></p><div id="gfxRows"></div></div>';
 const draw=()=>{
  const text=($('gfxFilter').value||'').trim().toLowerCase(),kind=$('gfxType').value;
  const list=all.filter(r=>(!kind||r.type===kind)&&[r.source,r.id,r.path,r.file,r.requires,r.params,r.number].join(' ').toLowerCase().includes(text));
  $('gfxCount').textContent=list.length+' matches · '+all.length+' indexed'+(list.length>100?' · Showing the first 100. Refine the search.':'');
  $('gfxRows').innerHTML=list.slice(0,100).map(r=>'<div class="shelfBox" style="overflow-wrap:anywhere"><small>'+esc(r.source)+' · '+esc(symbolNames[r.type]||r.type)+'</small><div><code>'+esc((r.type==='constant'?'@':r.type==='scriptValue'?'value:':'')+r.id)+'</code></div>'+esc(r.file?symbolNote(r):r.path||'')+'</div>').join('')
 };
 wireArtDesk();$('gfxFilter').oninput=draw;$('gfxType').onchange=draw;$('rescan').onclick=()=>$('folder').click();draw()
}
