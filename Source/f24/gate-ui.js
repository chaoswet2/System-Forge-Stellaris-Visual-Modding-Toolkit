function gateEditor(d){
 const sel=(id,title,rows,val)=>'<div><label for="'+id+'">'+title+'</label><select id="'+id+'">'+options(rows,val)+'</select></div>';
 const inp=(id,title,val,props)=>'<div><label for="'+id+'">'+title+'</label><input id="'+id+'" value="'+esc(val)+'" '+props+'></div>';
 const choices=gateRows(d);
 let html='<div class="gate"><div class="row"><strong>Starting conditions</strong>'+sButton('earthRule','Use Mishar + Earth','lib')+'</div><div class="grid">'+sel('taWhen','Check when',clocks,d.when)+sel('taAudience','Eligible empires',[['human','Human players'],['normal','Human and AI empires'],['ai','AI empires'],['inherit','Any recipient · linked only']],d.audience)+'</div><div class="grid">'+sel('taMatch','Requirements',[['all','All conditions must be true'],['any','At least one must be true']],d.match)+sel('taOnce','Frequency',[['once','Once per empire'],['repeat','Every matching check']],d.once?'once':'repeat')+'</div>';
 for(const kind of new Set(choices.map(r=>gateFields[r.type][1]))){
  if(gateCatalog[kind])html+='<datalist id="gateList_'+kind+'">'+designs().filter(d=>d.kind===(kind==='tech'?'tech':kind==='auth'?'authorities':kind+'s')).map(d=>'<option value="'+esc(gameKey(d))+'">'+esc(d.name)+'</option>').join('')+[...new Set([...gateCatalog[kind],...records(kind).map(x=>x.id),...(kind==='tech'?media().filter(r=>r.type==='tech').map(r=>r.id):[])])].map(id=>'<option value="'+esc(id)+'">'+esc(friendly(id))+'</option>').join('')+'</datalist>'
 }
 if(choices.some(hasAmount))html+=amountList19();
 for(const k of new Set(choices.filter(x=>gateFields[x.type][1]==='id').map(x=>x.type)))html+='<datalist id="flags'+k+'">'+records(k).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.source)+'</option>').join('')+'</datalist>';
 choices.forEach((r,i)=>{
  const kind=gateFields[r.type][1];
  html+='<div class="gateRow"><div class="testRow"><select aria-label="Condition '+(i+1)+' comparison" id="neg'+i+'">'+options([['yes','Is true'],['no','Is false']],r.not?'no':'yes')+'</select><select id="kind'+i+'" aria-label="Condition '+(i+1)+'">'+options(Object.entries(gateFields).map(([v,[n]])=>[v,n]),r.type)+'</select><button title="Remove condition" id="delRule'+i+'">×</button></div>';
  if(Object.hasOwn(modGates,r.type))html+=modRuleFields(r,i,sel,inp);else if(kind==='role')html+=inp('target'+i,'Empire role',r.value,'maxlength="60" placeholder="Mishar Empire"')+'<p>Players choose a role at game start. This is a label for your story, independent of the empire’s displayed name. For a scripted empire, use a country flag instead.</p>';
  else if(kind==='number')html+=inp('target'+i,'Minimum',r.value,'type="number" min="0" max="999999" step="1"');
  else if(['event','system','world'].includes(kind)){
   const items=gateOptions(kind,d,true);
   html+=sel('target'+i,'Choose '+(kind==='world'?'planet or moon':kind),[['',items.length?'Choose…':'No matching targets yet'],...items],r.value);
   if(kind!=='event')html+='<p>Use Export mod ZIP to include this world or system in the map.</p>'
  }else if(kind)html+=inp('target'+i,kind==='id'?'Script flag':'Search or enter an ID',r.value,kind==='id'?'list="flags'+r.type+'" placeholder="mishar_empire"':'list="gateList_'+kind+'" placeholder="Select or type a mod ID"');
  else if(r.type==='earth')html+='<p>Checks ownership of the planet marked as Earth. Holding its starbase or occupying it during a war is insufficient.</p>';
  html+='</div>'
 });
 html+='<div class="tools">'+sButton('addRule','＋ Add condition','lib')+'</div><p id="gateHint" role="status"></p><details><summary>Preview requirements and test command</summary><pre id="gatePreview"></pre></details></div>';
 return html
}
function showGateHint(d){
 try{
  checkRules(d);
  $('gateHint').textContent=({linked:'Only runs when another story calls it.',start:'Checked at startup only. Later conquests need a monthly or yearly check.',monthly:'Checks every month.',yearly:'Checks every year.'})[d.when]+(d.once?' Stops after the first success.':d.when==='linked'?' Can be triggered again.':' Can repeat while the conditions stay true.');
  $('gatePreview').textContent=gateSummary(d)+'\n\nConsole check    event '+testNamespace()+'.'+d.num+'\n\n'+gateName(d)+' = {\n    '+gateLines(d).join('\n    ')+'\n}'
 }catch(e){$('gateHint').textContent=e.message;$('gatePreview').textContent='Complete the conditions above.'}
}
function hookGate(d){
 const redraw=()=>drawTale(true);
 const listen=(id,fn)=>{$(id).oninput=e=>{fn(e.target.value);showGateHint(d)}};
 listen('taWhen',v=>{d.when=v;if(v!=='linked'&&d.audience==='inherit'){$('taAudience').value='human';d.audience='human'}});
 listen('taAudience',v=>d.audience=v);listen('taMatch',v=>d.match=v);listen('taOnce',v=>d.once=v==='once');
 $('earthRule').onclick=()=>{
  if(d.rules.length&&!confirm('Replace the conditions and timing with the Mishar Earth preset? Story text and choices stay unchanged.'))return;
  Object.assign(d,{when:'monthly',match:'all',once:true,audience:'human',rules:misharRules()});redraw()
 };
 $('addRule').onclick=()=>{if(d.rules.length>=24)return studioError('Up to 24 conditions.');d.rules.push({type:d.rules.length?'years':'earth',value:d.rules.length?'1':'',not:false});redraw()};
 d.rules.forEach((r,i)=>{
  $('delRule'+i).onclick=()=>{d.rules.splice(i,1);redraw()};
  $('kind'+i).onchange=e=>{const type=e.target.value;d.rules[i]={type,value:gateFields[type][1]==='number'?'1':'',not:r.not,...hasAmount({type})?{op:'>=',amount:'1'}:{},...hasScope19({type})?{scope:'country'}:{},...type==='trigger'?{args:''}:{}};redraw()};
  listen('neg'+i,v=>r.not=v==='no');if(Object.hasOwn(modGates,r.type))bindModRule(r,i,listen);else if(gateFields[r.type][1])listen('target'+i,v=>r.value=v.trim())
 });
 showGateHint(d)
}
function newMisharEvent(){
 const d=misharPreset();startTale('events');Object.assign(draft,d);drawTale()
}
function exportStories(){
 if(tales.events.some(d=>gateRows(d).some(r=>['system','world'].includes(r.type)))&&!confirm('Conditions reference a custom Forge world or system. The story-only ZIP does not place these. Use Export mod ZIP for the matching map. Continue with stories only?'))return;
 download(projectFile('Forge_Stories_Test.zip','_stories.zip'),zip(storyPack()));
 forgeStatus('Story ZIP exported. Extract the mod folder and .mod file together. TESTING.txt lists your event checks.')
}
