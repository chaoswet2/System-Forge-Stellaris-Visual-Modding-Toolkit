// A selectable empire supplies its own system. Reserve a spawn point, never a second fixed initializer.
function playerSeat(){
 if(data.loose)return null;
 const starts=systems.filter(isStart);
 return starts.find(s=>s.playerSlot===true)||starts.find(s=>s.playerSlot===undefined)||null
}
function seatLabel(s){
 const star=stars[s.id],p=star.coordinate;
 return s.name+' · #'+star.id+' · X '+(500-p.x)+' · Y '+(p.y-500)
}
function seatMenu(id){
 if(data.loose){$(id+'Box').hidden=true;return}
 const seat=playerSeat(),items=systems.flatMap((s,i)=>isStart(s)?[[i,s.name+' · #'+stars[s.id].id]]:[]);
 $(id+'Box').hidden=!items.length;
 menu(id,[[-1,'Use map defaults'],...items],seat?systems.indexOf(seat):-1)
}
function seatInfo(){
 const seat=playerSeat();
 return seat?'The player starts at '+seatLabel(seat)+'. Select '+seat.name+' in empire creation and use Export mod ZIP. This position applies to the host even if you pick another empire.':'Map defaults apply. Choose a player start to reserve a position.'
}
function wirePlayerSeat(){
 for(const id of ['playerStart','atlasStart'])$(id).onchange=e=>{
  const n=Number(e.target.value);
  if(n!==-1&&!isStart(systems[n]))return;
  for(const [i,s] of systems.entries())if(isStart(s))s.playerSlot=i===n;
  if(n>=0&&id==='atlasStart'){idx=n;selection=[];targetSun=0}
  render();if(id==='atlasStart')atlasUI();
  forgeStatus(n<0?'Restored the original map spawn rules.':'Player start set to '+seatLabel(systems[n])+'. Export the full mod ZIP.')
 }
}
function seatHelp(){
 const s=playerSeat();if(!s)return '';
 return '\n\nFIXED PLAYER START\n'+seatLabel(s)+'\nEnable the current Paint a Galaxy mod and this full mod. In empire creation choose '+s.name+' as your starting solar system. Start a new game with the exported scenario. The first player (multiplayer host) uses this position regardless of which empire they choose. Other players and AI retain the map’s other spawn points. The separate starts ZIP and map JSON alone do not enforce the reservation.\n'
}
function playerMapJSON(txt){
 const seat=playerSeat();if(!seat)return txt;
 const map=JSON.parse(txt),id=stars[seat.id].id;
 for(const star of map.solar_systems){
  if(star.id===id)star.spawn_type='preferred';
  else if(star.spawn_type==='preferred')star.spawn_type='enabled'
 }
 return JSON.stringify(map)
}
function reservePlayer(txt){
 const seat=playerSeat();if(!seat)return txt;
 // Parse the finished scenario: Paint IDs can be non-sequential and in a different order than the JSON.
 const rows=readScenario(txt).solar_systems,id=stars[seat.id].id,points=rows.filter(s=>s.id===id);
 if(points.length!==1||points[0].name||points[0].initializer||points[0].weight)throw Error('Choose a free player position in Galaxy. Check star #'+id+'.');
 const host='has_country_flag = painted_galaxy_host';
 const edits=[[points[0].end,points[0].end,' initializer = random_empire_init_01 spawn_weight = { base = 0 modifier = { add = 100000 '+host+' } } ']];
 for(const star of rows){
  const w=star.weight;if(!w)continue;
  const exclude=' modifier = { factor = 0 '+host+' } ';
  if(w.block)edits.push([w.end,w.end,exclude]);
  else edits.push([w.at,w.end,'{ base = '+txt.slice(w.at,w.end)+' '+exclude+'}'])
 }
 let end=txt.length,parts=[];
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])){parts.push(txt.slice(b,end),v);end=a}
 parts.push(txt.slice(0,end));
 return parts.reverse().join('')
}
