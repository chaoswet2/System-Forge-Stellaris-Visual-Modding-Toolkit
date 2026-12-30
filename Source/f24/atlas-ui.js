let viewport={x:500,y:500,w:1040},regionPick=0,gesture=null;
const mapColor=i=>'hsl('+((169+i*137.51)%360)+' 65% 67%)';
function noteMap(t){$('mapNote').textContent=t}
function mapAction(fn){return async e=>{try{noteMap('');await fn(e)}catch(err){noteMap(err.message);forgeStatus(err.message,true)}}}
function fitChart(){
 if(!stars.length){viewport={x:500,y:500,w:1040};return}
 let xs=stars.map(s=>s.coordinate.x),ys=stars.map(s=>s.coordinate.y);
 viewport={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,w:Math.max(90,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*1.07}
}
function setView(){const {x,y,w}=viewport;$('galaxySky').setAttribute('viewBox',[x-w/2,y-w/2,w,w].join(' '))}
function drawChart(){
 const scale=viewport.w/1000,sz=scale*(stars.length>900?3.4:5),paths=[],dots=[],labels=[],seat=playerSeat(),placed=new Map(systems.map(s=>[s.id,s])),protectedPins=new Set(original.map(p=>p.id));

 const path=(arr,col,dash)=>{let d='';for(const e of arr||[]){const a=stars[data.slotOf.get(e.a)]?.coordinate,b=stars[data.slotOf.get(e.b)]?.coordinate;if(a&&b)d+='M'+a.x+' '+a.y+'L'+b.x+' '+b.y}
  if(d)paths.push('<path fill="none" stroke="'+col+'" stroke-width="'+(scale*1.35)+'" '+(dash?'stroke-dasharray="'+4*scale+' '+6*scale+'"':'')+' d="'+d+'"/>')};
 if($('showEdges').checked){path(data.map.hyperlanes,'#29415b');path(data.map.wormholes,'#825ab1',true)}
 stars.forEach((s,i)=>{
  const {x,y}=s.coordinate,pl=placed.get(i),lock=!allowed.has(i)||protectedPins.has(i),c=mapColor(data.reg[i]);
  dots.push('<circle id="starDot'+i+'" cx="'+x+'" cy="'+y+'" r="'+(lock?sz*.78:sz)+'" fill="'+(lock?'#647186':c)+'" '+(lock?'stroke="'+c+'" stroke-width="'+scale*.7+'"':'')+'/>');
  if(pl)labels.push('<g transform="translate('+x+' '+y+') scale('+scale+')"><path d="'+(pl===seat?'M0 -13 L3 -4 13 -4 5 2 8 12 0 6 -8 12 -5 2 -13 -4 -3 -4 Z':'M0 -10 L9 0 0 10 -9 0 Z')+'" fill="'+(pl===seat?'#84f7d8':pl===sys()?'#ffd27d':isStart(pl)?'#9a99ae':'#d0e7ff')+'" stroke="#06101f" stroke-width="2"/>'+(pl===sys()?'<circle r="15" fill="none" stroke="#ffd27d" stroke-width="2"/><text x="20" y="5">'+esc(pl.name)+'</text>':'')+'</g>')
 });
 $('galaxySky').innerHTML=paths.join('')+dots.join('')+labels.join('')+'<circle id="brushCircle" cx="-99999" cy="-99999" r="0" fill="#94efdb13" stroke="#a3e6dc" stroke-width="'+scale+'"/>';
 setView()
}
function atlasLegend(){
 const count=data.regions.map(()=>0);data.reg.forEach(i=>count[i]++);
 $('regionList').innerHTML=data.regions.map((n,i)=>'<button data-region="'+i+'"><i style="background:'+mapColor(i)+'"></i>'+esc(n)+'<b>'+count[i]+'</b></button>').join('');
 $('regionList').querySelectorAll('button').forEach(b=>b.onclick=()=>{regionPick=+b.dataset.region;atlasUI()});
 $('regionCount').textContent=count[regionPick]+' stars · '+(data.ext&&!regionPick?'No region flag':scopedToken('shcos_region_'+data.keys[regionPick]));
 $('undoMap').disabled=!atlasUndo.length
}
function atlasUI(){
 $('atlas').className=data.loose?'noMap':'';
 $('locate').disabled=!systems.length;$('designPick').disabled=!systems.length;
 $('exportMap').hidden=!!data.loose;$('detachMap').hidden=!!data.loose;
 if(data.loose){$('galaxyName').textContent='Attach a galaxy';$('galaxyInfo').textContent='Your systems and stories stay in the project when you import a galaxy. Choose a map or continue without one.';return}
 if(regionPick>=data.regions.length)regionPick=0;
 $('galaxyName').textContent=scenarioTitle();
 $('galaxyInfo').textContent=stars.length+' stars · '+(data.map.hyperlanes||[]).length+' lanes · '+(data.eligible.length-original.filter(p=>allowed.has(p.id)).length-systems.length)+' open positions'+(data.ext?(data.txt?' · TXT':'')+(data.json?' · JSON':''):'');
 $('exportMap').disabled=data.ext&&!data.json;
 seatMenu('atlasStart');$('atlasStartInfo').textContent=seatInfo();
 menu('designPick',systems.map((s,i)=>[i,(s===playerSeat()?'★ ':'')+s.name]),idx);menu('paintRegion',data.regions.map((r,i)=>[i,r]),regionPick);
 $('designPos').textContent=!systems.length?'Add a design in Systems to place it here.':(isStart(sys())?(sys()===playerSeat()?'Player start · ':'Standby · Select as Player start to use this slot. '):'')+'Star '+stars[sys().id].id+' · '+data.regions[sys().region];
 $('brushInfo').textContent=+$('brushSize').value?$('brushSize').value+' map units':'Single star';
 $('toolTip').textContent=({place:'Click a free colored star to move your design. Click a diamond to select another design.',brush:'Drag to recolor stars. Use Undo last stroke to reverse a change.',pan:'Drag to pan. Scroll to zoom in or out.'})[$('mapTool').value];
 atlasLegend();drawChart()
}
function pointOnSky(e){
 const p=$('galaxySky').createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform($('galaxySky').getScreenCTM().inverse())
}
function nearestStar(p){
 let best=-1,min=viewport.w*.013;
 stars.forEach((s,i)=>{const d=Math.hypot(s.coordinate.x-p.x,s.coordinate.y-p.y);if(d<min){min=d;best=i}});
 return best
}
function syncRegions(){for(const s of systems)s.region=data.reg[s.id];original=original.map(p=>({...p,region:data.reg[p.id]}))}
function paintSpace(p){
 const r=+$('brushSize').value;
 let changed=false;function mark(i){if(data.reg[i]===regionPick)return;data.reg[i]=regionPick;changed=true;const c=$('starDot'+i);if(c)c.setAttribute(allowed.has(i)&&!original.some(v=>v.id===i)?'fill':'stroke',mapColor(regionPick))}
 if(!r){const i=nearestStar(p);if(i>=0)mark(i)}
 else stars.forEach((s,i)=>{if(Math.hypot(s.coordinate.x-p.x,s.coordinate.y-p.y)<=r)mark(i)});
 if(changed)syncRegions()
}
function placeStar(i){
 if(!systems.length)return noteMap('Create a system first or choose Paint a region.');
 if(i<0)return noteMap('Zoom in and click a star.');
 const j=systems.findIndex(x=>x.id===i);
 if(j>=0){idx=j;selection=[];targetSun=0}
 else if(!allowed.has(i)||original.some(p=>p.id===i))return noteMap('Reserved position. Select a colored star.');
 else{sys().id=i;sys().region=data.reg[i]}
 render();atlasUI();noteMap(sys().name+' · star '+stars[i].id+' · '+data.regions[sys().region])
}
function zoomChart(f,p=viewport){
 const old=viewport.w,w=Math.min(100000,Math.max(18,old*f));
 viewport={x:p.x+(viewport.x-p.x)*w/old,y:p.y+(viewport.y-p.y)*w/old,w};drawChart()
}
function planChart(m,retain=false){
 const spots=retain?systems.map(s=>m.slotOf.get(stars[s.id].id)):prepareAtlas(m);
 if(!spots.every(id=>m.eligible.includes(id)))throw Error('Some designs overlap protected locations in that export. Move those designs first.');
 incoming={m,spots};$('pendingBox').hidden=false;
 $('pendingInfo').textContent=(m.map.name||'Galaxy')+' · '+m.map.solar_systems.length+' stars. '+(retain?'Attach the matching export and keep regions.':'Replace the current map and region labels. Keep all designs and stories. '+spots.filter((j,i)=>m.map.solar_systems[j].id!==stars[systems[i].id]?.id).length+' designs need new positions.')+' Review placements before exporting.'
}
function clearPending(){incoming=null;$('pendingBox').hidden=true;$('acceptMap').disabled=false}
function wireAtlas(){
 $('bringMap').onclick=()=>$('atlasInput').click();
 $('atlasInput').onchange=mapAction(async e=>{
  const list=[...e.target.files];e.target.value='';clearPending();
  if(!list.length)return;
  const j=list.filter(f=>/\.json$/i.test(f.name)),t=list.filter(f=>/\.txt$/i.test(f.name));
  if(j.length>1||t.length>1||j.length+t.length!==list.length)throw Error('Choose one map JSON and/or one TXT.');
  let json=j.length?JSON.parse((await j[0].text()).replace(/^\uFEFF/,'')):null,txt=t.length?await t[0].text():null;
  if(/^(shcos|system)-forge/.test(json?.format))throw Error('Use Open project for Forge JSON files.');
  if(json&&!txt&&json.txt_import_source?.includes?.('static_galaxy_scenario'))txt=json.txt_import_source;
  let m=atlasBuild(json,txt),retain=data.ext&&sameChart(data.map,m.map);
  if(retain)m=atlasBuild(json||data.json,txt||data.txt,{reg:m.map.solar_systems.map(s=>data.reg[data.slotOf.get(s.id)]),regions:data.regions.slice(),keys:data.keys.slice()});
  planChart(m,retain)
 });
 $('dropMap').onclick=clearPending;$('originalMap').onclick=mapAction(()=>planChart(atlasBuild(null,null)));
 $('acceptMap').onclick=mapAction(()=>{
  if(!incoming||incoming.spots.length!==systems.length)throw Error('Choose the files again after changing designs.');
  applyAtlas(incoming.m,incoming.spots);clearPending();regionPick=0;fitChart();render();atlasUI();
  noteMap(data.ext&&!data.txt?'JSON loaded. Add the original matching TXT for full scenario export.':'Map loaded. Check design positions and save the project.')
 });
 $('exportMap').onclick=mapAction(()=>{checkAll();download(projectFile('Forge_Map.json','_map.json'),mapPayload());if(playerSeat())noteMap('This JSON is for map editing. Use Export mod ZIP for the fixed player position.')});
 $('designPick').onchange=e=>{idx=+e.target.value;selection=[];targetSun=0;render();atlasUI()};
 $('locate').onclick=()=>{viewport={...stars[sys().id].coordinate,w:150};drawChart()};
 $('mapTool').onchange=atlasUI;$('showEdges').onchange=drawChart;
 $('brushSize').oninput=()=>{$('brushInfo').textContent=+$('brushSize').value?$('brushSize').value+' map units':'Single star'};
 $('paintRegion').onchange=e=>{regionPick=+e.target.value;atlasUI()};
 $('selectArea').onclick=()=>{$('mapTool').value='brush';atlasUI()};
 for(const [btn,add] of [['createRegion',true],['renameRegion',false]])$(btn).onclick=mapAction(()=>{
  const n=$('regionTitle').value.trim();if(!n||data.regions.includes(n)||/^[=+@-]/.test(n))throw Error('Enter a unique region name starting with a letter or number.');
  if(!add&&data.ext&&!regionPick)throw Error('Create a named region first. Unassigned is reserved.');
  if(add){
   if(data.regions.length>=200)throw Error('This map already has 200 regions.');
   regionPick=data.regions.length;data.regions.push(n);data.keys.push('custom_'+regionPick);$('mapTool').value='brush'
  }else data.regions[regionPick]=n;
  $('regionTitle').value='';mapUI();atlasUI()
 });
 $('undoMap').onclick=()=>{if(atlasUndo.length){data.reg=atlasUndo.pop();syncRegions();mapUI();atlasUI()}};
 $('fitMap').onclick=()=>{fitChart();drawChart()};$('zoomIn').onclick=()=>zoomChart(.65);$('zoomOut').onclick=()=>zoomChart(1.5);
 const svg=$('galaxySky');
 svg.onwheel=e=>{e.preventDefault();zoomChart(e.deltaY>0?1.2:.82,pointOnSky(e))};
 svg.onpointerdown=e=>{
  const p=pointOnSky(e),mode=e.shiftKey?'pan':$('mapTool').value;noteMap('');
  if(mode==='place'){placeStar(nearestStar(p));return}
  svg.setPointerCapture(e.pointerId);gesture={mode,p};
  if(mode==='brush'){atlasUndo.push(data.reg.slice());if(atlasUndo.length>25)atlasUndo.shift();paintSpace(p)}
 };
 svg.onpointermove=e=>{
  const p=pointOnSky(e);
  if(gesture?.mode==='pan'){viewport.x+=gesture.p.x-p.x;viewport.y+=gesture.p.y-p.y;setView();return}
  if(gesture?.mode==='brush')paintSpace(p);
  const c=$('brushCircle');if(c){c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',$('mapTool').value==='brush'?+$('brushSize').value||viewport.w*.013:0)}
  const i=nearestStar(p);
  $('atlasStatus').textContent=i<0?'Scroll to zoom · Shift + drag to pan':'#'+stars[i].id+' · '+(systems.find(s=>s.id===i)?.name||stars[i].name||original.find(s=>s.id===i)?.name||data.regions[data.reg[i]])+(allowed.has(i)&&!original.some(s=>s.id===i)?'':' · Reserved')
 };
 svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=()=>{if(!gesture)return;gesture=null;mapUI();atlasUI()};
}
