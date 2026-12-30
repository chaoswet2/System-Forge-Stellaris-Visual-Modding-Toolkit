const $=s=>document.getElementById(s),esc=s=>String(s).replace(/[&<>"']/g,a=>'&#'+a.charCodeAt(0)+';');
function forgeStatus(msg,bad=false){$('status').textContent=msg;$('status').className=bad?'bad':''}
function safe(f){return async e=>{try{await f(e)}catch(x){forgeStatus(x.message,true)}}}
function menu(id,arr,v){$(id).replaceChildren(...arr.map(([k,t])=>new Option(t,k,false,k===v)))}
function catalog(){
 for(let k in cat)if($(k)&&Object.hasOwn(vanilla,k))$(k).replaceChildren(...cat[k].map(x=>new Option(x,x)));
 $('libraries').textContent=Object.keys(vanilla).map(k=>cat[k].length+' '+labels[k]).join(' · ')+' · '+(sources.join(', ')||'Vanilla');
}
function color(c){return /gas_giant/.test(c)?'#e5b184':/frozen|ice|alpine|cold/.test(c)?'#aadcee':/gaia|tropical|continental/.test(c)?'#63d5af':/molten|desert|arid/.test(c)?'#ef7951':/toxic/.test(c)?'#c2db7d':/ocean/.test(c)?'#6aaafa':'#b3a5bd'}
function showTree(){
 menu('pick',systems.map((s,i)=>[i,(isStart(s)?'★ ':'')+(s.name||'Unnamed')]),idx);
 const a=$('tree');a.replaceChildren();
 function row(v,path,c){const b=document.createElement('button');b.style.paddingLeft=(9+path.length*14)+'px';b.className=String(path)===String(selection)?'on':'';const i=document.createElement('i');i.style.backgroundColor=c;b.append(i,document.createTextNode((v.name||'Unnamed')+(v.startWorld?' · Homeworld':'')+(v.life==='primitive'?' · Pre-FTL':v.life==='presapient'?' · Pre-sapients':'')));b.onclick=()=>{selection=path;render()};a.appendChild(b)}
 row(sys(),[],'#ffc471');sys().bodies.forEach((v,i)=>{row({...v,name:(hosts(sys()).length>1?hostName(sys(),v.host).replace('Star ','')+' · ':'')+v.name+(v.anomaly&&v.anomaly!=='none'?'  ?':'')},[i],color(v.cls));v.moons.forEach((m,j)=>row(m,[i,j],color(m.cls)))});
}
function mapUI(){
 if(data.loose||!systems.length)return;
 $('primitiveSol').disabled=!!data.ext;$('primitiveSol').checked=primitiveSol;
 const s=sys();$('mapNoteStart').hidden=!isStart(s);menu('region',data.regions.map((r,i)=>[i,r]),s.region);
 menu('slot',choices(s).map(i=>[i,'Slot '+stars[i].id]),s.id);let {x,y}=stars[s.id].coordinate;
 $('where').textContent='X '+(500-x)+'   ·   Y '+(y-500)+'   ·   '+data.regions[s.region]
}
function paint(){
 updateStartPanel();
 const s=sys(),points=stellar(s),orbits=indexOrbits(s);let moons=0;
 const centres=points.map((p,i)=>!i?{x:0,y:0}:p);
 let ext=55;
 for(let p of points)ext=Math.max(ext,Math.abs(p.x),Math.abs(p.y));
 for(let {b,d} of orbits){const c=centres[b.host];ext=Math.max(ext,Math.abs(c.x)+d,Math.abs(c.y)+d)}
 const scale=220/Math.max(ext,...belts(s).filter(Number.isFinite),...s.megas.map(m=>m.radius));
 let bg='<defs><radialGradient id="halo"><stop stop-color="#f8b765" stop-opacity=".42"/><stop offset="1" stop-color="#f8b765" stop-opacity="0"/></radialGradient></defs>';
 for(let a=1;a<146;a++)bg+='<circle cx="'+((a*263.13)%534-267)+'" cy="'+((a*a*131.14)%532-266)+'" r=".72" fill="#a2c2d6" opacity=".37"/>';
 let fg='',top='';
 function dot(x,y,r,c,key,ring,name,on,an){
  let a='<g transform="translate('+x+' '+y+')" data-k="'+key+'"><title>'+esc(name)+'</title>';
  if(on)a+='<circle r="'+(r+5)+'" stroke="#7cf2de" stroke-dasharray="3 3" fill="none"/>';
  a+='<circle r="'+r+'" fill="'+c+'"/>';
  if(ring)a+='<ellipse rx="'+(r*1.65)+'" ry="'+(.44*r)+'" transform="rotate(-25)" stroke="#ffedc5" fill="none" stroke-width="2"/>';
  if(on)top+='<text x="'+(x+(x>10?-r-11:r+11))+'" y="'+(y-10)+'" text-anchor="'+(x>10?'end':'start')+'">'+esc(name.slice(0,21))+'</text>';
  if(an&&an!=='none')a+='<text x="'+r+'" y="'+(-r)+'" style="fill:#ffce85;font-weight:bold">?</text>';
  return a+'<circle r="'+Math.max(6,r)+'" fill="transparent"/></g>'
 }
 for(const r of belts(s))if(Number.isFinite(r)&&r>0)bg+='<circle r="'+r*scale+'" stroke="#8a8982" fill="none" stroke-width="4" stroke-dasharray="1 4"/>';
 for(let [i,p] of points.entries()){
  const x=p.x*scale,y=p.y*scale;
  const col=/black_hole/.test(p.component)?'#010308':/neutron|pulsar|_a_|_b_|sc_a$|sc_b$/.test(p.component)?'#9ed7ff':/_m_|sc_m$/.test(p.component)?'#f68062':/_g_|sc_g$/.test(p.component)?'#fff4b7':'#ffc174';
  const r=Math.max(5,Math.min(18,p.size*(points.length===1?.49:.38)*Math.min(1,Math.sqrt(scale))));
  if(p.dist)bg+='<circle r="'+Math.max(0,p.dist*scale)+'" stroke="#72533d" stroke-dasharray="2 6" fill="none"/>';
  bg+='<circle cx="'+x+'" cy="'+y+'" r="'+r*3+'" fill="url(#halo)"/>';
  fg+=dot(x,y,r,col,'s'+i,false,p.name||s.name+(points.length>1?' '+comps[i]:''),!selection.length&&i===targetSun,p.anomaly);
  if(points.length>1)top+='<text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" style="font-size:10px">'+comps[i]+'</text>'
 }
 const angles=[points.at(-1).angle,0,0];
 for(let {i,b,d} of orbits){
  let h=b.host,c=centres[h],cx=c.x*scale,cy=c.y*scale;
  const t=(angles[h]+=b.angle)*Math.PI/180,r=(4+Math.sqrt(Math.min(100,Math.max(1,b.size)))*1.32)*Math.min(1,Math.max(.5,scale)),x=cx+d*scale*Math.cos(t),y=cy+d*scale*Math.sin(t);
  bg+='<circle cx="'+cx+'" cy="'+cy+'" data-k="'+i+'" r="'+Math.max(d*scale,0)+'" fill="none" stroke="'+(selection[0]===i?'#62cdb9':'#344964')+'" stroke-width="1.25"/>';
  fg+=dot(x,y,r,color(b.cls),String(i),b.ring,b.name,selection.length===1&&selection[0]===i,b.anomaly);
  b.moons.forEach((m,j)=>{moons++;const a=m.angle*Math.PI/180,md=r+7+j*6;fg+='<circle cx="'+x+'" cy="'+y+'" r="'+md+'" stroke="#7186a4" stroke-opacity=".5" fill="none"/>';fg+=dot(x+md*Math.cos(a),y+md*Math.sin(a),3.7,color(m.cls),i+','+j,m.ring,m.name,selection[0]===i&&selection[1]===j,m.anomaly)})
 }
 for(const z of s.megas){const t=z.angle*Math.PI/180,r=z.radius*scale;fg+='<rect transform="translate('+r*Math.cos(t)+' '+r*Math.sin(t)+') rotate(45)" width="8" height="8" fill="#eea3ea" data-k="s0"><title>'+esc(z.id)+'</title></rect>'}
 $('deps').textContent=used()||'Only vanilla IDs selected. Manual script dependencies are not detected.';
 $('chart').innerHTML=bg+fg+top;$('title').textContent=s.name+'  /  '+s.star;
 $('stats').textContent=points.length+' ★ · '+s.bodies.length+' planets · '+moons+' moons'+(isStart(s)?' · ★ '+startingWorld(s).name+(playerSeat()===s?' · Player #'+stars[s.id].id:''):data.loose?' · library':' · slot '+stars[s.id].id);
 $('geometry').textContent=orbitalCautions(s).join(' ');
 oreSummary();
 $('studioOpen').textContent='Custom content'+(contentCount()?' · '+contentCount():'');
 const defs=customDefs({});
 $('preview').textContent=scopeText(buildDefs().script+(defs?'\n# Separate file in common/deposits/shcos_forge_orbital.txt\n'+defs:'')+Object.entries({...storyFiles(),...taleFiles(),...arrivalFiles()}).filter(([k])=>!k.startsWith('localisation/')).map(([k,v])=>'\n# '+k+'\n'+v).join(''))
}
function edit(){
 const v=chosen(),level=selection.length;
 $('heading').textContent=['Star & system','Planet','Moon'][level];
 const field=(k,title,list='',type='text')=>'<label for="v_'+k+'">'+title+'</label><input data-prop="'+k+'" id="v_'+k+'" type="'+type+'" '+(type==='number'?'step="1" ':'')+(list?'list="'+list+'" ':'')+'value="'+esc(v[k])+'">';
 const area=(k,title)=>'<label for="v_'+k+'">'+title+'</label><textarea id="v_'+k+'" data-prop="'+k+'" spellcheck="false">'+esc(v[k])+'</textarea>';
 let html=field('name','Name');
 if(!level)html+=starControls(v)+(countS(v)===1?field('star','Star class','stars'):'')+field('key','Initializer ID')+field('belts','Rocky belt radii');
 else html+=(level===1&&hosts(sys()).length>1?'<label for="host">Orbits</label><select id="host">'+options(hosts(sys()).map(i=>[i,hostName(sys(),i)]),v.host)+'</select>':'')+field('cls','Planet class','classes')+lifeBox(v)+featureBox(v)+oreBox(v)+anomalyBox(v)+'<div class="grid"><div>'+field('size','Size','','number')+'</div><div>'+field('gap','Orbit gap','','number')+'</div></div>'+field('angle','Angle in degrees','','number')+'<label><input type="checkbox" data-prop="ring" '+(v.ring?'checked':'')+'> Rings</label>' +'<details><summary>Deposit IDs and surface features</summary>'+field('deposit','Standard deposit IDs','deposits')+'<p>Separate IDs with commas. Custom amounts appear in Orbital resources.</p></details>';
 html+=extraEditor(v,level);html+='<details><summary>Advanced script</summary><label for="lookup">Find a scripted effect</label><input id="lookup" list="effects"><button class="lib" data-browse="effects">Browse effects</button><p>Look up IDs here and enter the full effect call below. Verify parameters and scope in the source mod.</p>'+area('effect',level?'Body init_effect':'System init_effect')+area('extra',level?'Extra body fields':'Extra system fields')+'</details>';
 $('detail').innerHTML=html;hookExtras(v);configureExtras(v,level);attachOre();if(level){hookLife(v);hookFeatures(v)}
 $('detail').querySelectorAll('[data-prop]').forEach(x=>x.oninput=()=>{const priorKey=x.dataset.lastKey||v.key;v[x.dataset.prop]=x.type==='checkbox'?x.checked:x.type==='number'?Number(x.value):x.value;if(x.dataset.prop==='key'&&v===sys()){x.dataset.lastKey=v.key||priorKey;for(const d of designs())if(d.kind==='origins'&&d.system&&d.system===priorKey)d.system=v.key||priorKey;for(const e of tales.events)for(const r of gateRows(e))if(r.type==='system'&&r.value===priorKey&&v.key)r.value=v.key}
 if(x.dataset.prop==='cls'&&v.style&&lookup('styles',v.style).base!==v.cls){v.style='';x.onchange=()=>render()}if(x.dataset.prop==='deposit'||x.dataset.prop==='cls')refreshOre();showTree();paint();forgeStatus('Unsaved changes. Save project to keep this design.')});
 $('moon').disabled=!level;
 $('prev').disabled=!level||selection[level-1]===0;
 $('next').disabled=!level||selection[level-1]===siblings().length-1;
 $('remove').disabled=false;
}
function siblings(){return selection.length===2?sys().bodies[selection[0]].moons:sys().bodies}
function render(){
 reflectProject();$('emptyDesigns').hidden=!!systems.length;$('designSection').hidden=!systems.length;
 if(!systems.length){$('detail').innerHTML='';$('preview').textContent='';$('tree').replaceChildren();return}
 if(targetSun>=countS(sys()))targetSun=0;showTree();paint();edit();mapUI()}
$('chart').onclick=e=>{let a=e.target.closest('[data-k]');if(!a)return;if(a.dataset.k.startsWith('s')){targetSun=+a.dataset.k.slice(1);selection=[];render();return}selection=a.dataset.k?a.dataset.k.split(',').map(Number):[];render()};
$('home').onclick=()=>{selection=[];render()};
$('pick').onchange=e=>{idx=+e.target.value;selection=[];render()};
$('region').onchange=safe(e=>{let s=sys(),old=s.region;s.region=+e.target.value;if(!choices(s).length){s.region=old;mapUI();throw Error('Region full.')}roll(s);mapUI();paint()});
$('slot').onchange=e=>{sys().id=+e.target.value;mapUI();paint()};
$('roll').onclick=()=>{roll(sys());mapUI();paint()};
$('add').onclick=safe(()=>{let s=upgrade(demo()),n=systems.length+1;s.bodies=[];s.id=null;while([...systems,...stars,...original].find(v=>v.key===localKey('custom_'+n)||v.initializer===localKey('custom_'+n)||v.name==='New System '+n))n++;s.key=localKey('custom_'+n);s.name='New System '+n;selectFreeRegion(s);roll(s);idx=systems.length;systems.push(s);selection=[];render()});
$('planet').onclick=()=>{let a=sys().bodies,n=a.length;a.push(body('Planet '+(n+1),'pc_barren',14,n?25:38,(n*137+34)%360));a[n].host=hosts(sys()).includes(targetSun)?targetSun:0;selection=[n];render()};
$('moon').onclick=()=>{let i=selection[0],a=sys().bodies[i].moons,n=a.length;a.push(body('Moon '+(n+1),'pc_frozen',6,n?8:13,(n*137+80)%360));selection=[i,n];render()};
function move(delta){let a=siblings(),k=selection.length-1,i=selection[k];[a[i],a[i+delta]]=[a[i+delta],a[i]];selection[k]+=delta;render()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('remove').onclick=()=>{if(!confirm('Remove '+chosen().name+' and its contents from this project?'+(selection.length&&(chosen().startWorld||chosen().moons.some(m=>m.startWorld))?' This also turns off the empire start.':'')))return;if(!selection.length){systems.splice(idx,1);idx=Math.max(0,idx-1)}else{let a=siblings();a.splice(selection.pop(),1)}render()};
function download(name,x){
 let a=document.createElement('a');a.href=URL.createObjectURL(x instanceof Blob?x:new Blob([x],{type:'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function approve(){const all=audit20();if(all.some(x=>x.level==="Error")){openDesk("validate");throw Error("Resolve validation errors before exporting.")}const w=all.filter(x=>x.level==="Warning").map(x=>x.text);return !w.length||confirm(w.join('\n')+'\nExport anyway?')}
$('plain').onclick=safe(()=>{if(systems.some(s=>arrivals(s).length)&&!confirm('Game-start discoveries need the event and on-action files from a ZIP. A standalone initializer cannot trigger them. Download just the initializer anyway?'))return;if(systems.some(isStart)&&!confirm('A single TXT omits the names shown in empire creation. Use Export mod ZIP for a playable pack. Continue with TXT only?'))return;if(contentCount()&&!confirm('This TXT contains initializers only. Include the definitions ZIP for your custom content. Continue?'))return;if(primitiveSol&&!confirm('The Sol setting only applies to the map in Export mod ZIP. Download just the custom system definitions?'))return;if(customDefs({}))return forgeStatus('Your custom amounts need a deposit definition file. Choose Export mod ZIP to include both files.',true);if(approve())download(projectFile('shcos_forge.txt','_systems.txt'),scopeText(buildDefs().script))});
$('editFolder24').onclick=()=>openDesk('files24');$('mod').onclick=()=>$('folder').click();$('open').onclick=()=>$('load').click();
$('folder').onchange=safe(async e=>{const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;forgeStatus('Scanning scripts, resources and graphics locally…');const text=await ingest(files);record20();catalog();reflectProject();if(workView==='graphics')graphicsDesk();else if(workView==='links24')depsDesk24();forgeStatus(text)});
$('load').onchange=safe(async e=>{let f=e.target.files[0];e.target.value='';if(!f||!confirm('Replace the current workspace with this project?'))return;restore(await f.text());record20();refreshWorkspace();forgeStatus(tales.olderMap24&&!data.ext&&!data.loose?'Older bundled galaxy detected. Check all star positions in the new map before export.':'Opened '+f.name)});
$('primitiveSol').onchange=e=>{primitiveSol=e.target.checked;forgeStatus((primitiveSol?'Pre-FTL Earth selected.':'Standard Sol restored.')+' Use Export mod ZIP to apply this map setting.')};
catalog();render();connectGenerator();connectOre();
