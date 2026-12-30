// One ordered list for each dig stage. Older saves had a single payout and a modifier.
function upgradeChapters(sites){
 for(const d of sites)for(const t of d.chapters){
  if(t.rewards===undefined){
   t.rewards=[];
   if(t.prize)t.rewards.push({kind:'resource',id:t.prize,amount:t.amount});
   if(t.mod)t.rewards.push({kind:'modifier',id:t.mod})
  }
  delete t.prize;delete t.amount;delete t.mod
 }
}
function checkChapter(t,i,site){
 const lead=site.name+' · Chapter '+(i+1)+' — ';
 if(!Array.isArray(t.rewards))throw Error(lead+'invalid reward list.');
 const seen=new Set();
 for(const [j,r] of t.rewards.entries()){
  const msg=lead+'reward '+(j+1)+' — ';
  if(!r||!['resource','modifier','deposit'].includes(r.kind)||typeof r.id!=='string'||!idOK.test(r.id))throw Error(msg+'choose a reward or remove the empty row.');
  const key=r.kind+'/'+r.id;
  if(seen.has(key))throw Error(msg+(r.kind==='resource'?'combine payments of the same resource in one amount.':'this bonus is already listed.'));
  seen.add(key);
  if(r.kind==='resource'&&(!knownResources().includes(r.id)||!Number.isSafeInteger(r.amount)||r.amount<1||r.amount>1000000000))throw Error(msg+'choose a resource and a whole amount from 1 to 1,000,000,000.');
  if(r.kind==='modifier'&&!cat.mods.includes(r.id))throw Error(msg+'choose a known planet modifier.');
  if(r.kind==='deposit'&&!orbitalIDs.includes(r.id)&&!featureById(r.id))throw Error(msg+'choose a deposit.')
 }
}
function chapterEffects(t){
 return t.rewards.map(r=>{
  if(r.kind==='resource')return 'owner = { add_resource = { '+r.id+' = '+r.amount+' } }';
  if(r.kind==='modifier')return 'fromfrom.planet = { add_modifier = { modifier = '+r.id+' days = -1 } }';
  return 'fromfrom.planet = { add_deposit = '+r.id+' }'
 })
}
function siteCautions(site){
 const rewards=site.chapters.flatMap(t=>t.rewards),ore=rewards.filter(r=>r.kind==='deposit'&&orbital(r.id));
 const warnings=new Set(),stations=new Set(ore.map(r=>orbital(r.id).station));
 if(stations.size>1)warnings.add('This site adds both mining and research deposits. Choose one station type per body.');
 if(!ore.length)return [];
 for(const s of systems)for(const {v,label} of bodyList(s)){
  const a=authored('anomalies',v.anomaly);
  const links=a?a.choices.filter(t=>t.site===site.id):[];
  if(v.site!==site.id&&!links.length)continue;
  const assigned=[...deposits(v),...links.map(t=>t.deposit).filter(Boolean)];
  const current=new Set([...stationSet(v),...assigned.map(id=>orbital(id)?.station).filter(Boolean)]);
  const name=s.name+' / '+label+' — ';
  if([...stations].some(st=>[...current].some(c=>c!==st)))warnings.add(name+'the reward would mix mining and research deposits. Use a one-time payout or choose the same station type.');
  if(ore.some(r=>assigned.includes(r.id)))warnings.add(name+'this orbital deposit is already assigned.');
  if(lookup('classes',v.cls).tag==='Colonizable')warnings.add(name+'orbital deposits may be inaccessible on habitable worlds.')
 }
 return [...warnings]
}
function chapterLabels(t){
 return t.rewards.filter(r=>r.id).map(r=>r.kind==='resource'?'+'+r.amount+' '+resourceName(r.id):r.kind==='modifier'?friendly(r.id)+' (permanent)':yieldText(orbital(r.id).yields)+' (orbital)')
}
function rewardRows(t,i){
 let html='<div class="digAwards"><div class="row"><strong>Chapter rewards</strong><small>Granted together</small></div>';
 for(const [j,r] of t.rewards.entries()){
  const suffix=i+'x'+j,one=r.kind==='resource',mod=r.kind==='modifier';
  const label=one?'One-time reward':mod?'Permanent planet bonus':'Deposit';
  let data=one?knownResources().filter(Boolean).map(k=>[k,resourceName(k)]):mod?creations.mods.map(m=>[m.id,m.name]):orbitalIDs.map(id=>{
   const d=orbital(id);
   return [id,yieldText(d.yields)+' · '+stationName(d.station)+' · '+id]
  }).sort((a,b)=>a[1].replace(/^\+[\d.]+ /,'').localeCompare(b[1].replace(/^\+[\d.]+ /,''),'en',{numeric:true}));
  if(r.kind==='deposit')data.unshift(...ownKind('features').filter(x=>x.mode==='surface').map(x=>[gameKey(x),x.name+' · Surface']));
  if(mod&&r.id&&!data.some(v=>v[0]===r.id))data.push([r.id,friendly(r.id)]);
  const choices=[['','Choose '+(one?'a resource':mod?'a bonus':'a deposit')],...data];
  html+='<div class="digAward'+(one?' quantity':'')+'"><div><label for="digItem'+suffix+'">'+label+'</label><select id="digItem'+suffix+'">'+options(choices,r.id)+'</select></div>';
  if(one)html+='<div><label for="digAmt'+suffix+'">Amount</label><input id="digAmt'+suffix+'" type="number" step="1" min="1" max="1000000000" value="'+esc(r.amount)+'"></div>';
  html+='<button type="button" class="danger" id="digDrop'+suffix+'" aria-label="Remove reward '+(j+1)+' from chapter '+(i+1)+'">Remove</button></div>'
 }
 html+='<div class="tools">'+sButton('digAdd'+i,'＋ Add reward','lib')+sButton('digMod'+i,'＋ Planet bonus','lib')+sButton('digOre'+i,'＋ Deposit','lib')+'</div>';
 if(t.rewards.some(r=>r.kind==='deposit'))html+='<p class="tight">Surface features benefit colonies. Orbital deposits require a matching station on the dig site world.</p>';
 return html+'</div>'
}
function wireRewards(t,i){
 function add(kind){
  if(kind==='modifier'&&!creations.mods.length)return studioError('Create a planet bonus in Modifiers first. Save your dig site before switching tabs.');
  const r={kind,id:''};
  if(kind==='resource')r.amount=100;
  t.rewards.push(r);drawTale(true);$('digItem'+i+'x'+(t.rewards.length-1)).focus()
 }
 $('digAdd'+i).onclick=()=>add('resource');
 $('digMod'+i).onclick=()=>add('modifier');
 $('digOre'+i).onclick=()=>add('deposit');
 t.rewards.forEach((r,j)=>{
  const suffix=i+'x'+j;
  $('digItem'+suffix).onchange=e=>{r.id=e.target.value;studioError()};
  if(r.kind==='resource')$('digAmt'+suffix).oninput=e=>{r.amount=Number(e.target.value)};
  $('digDrop'+suffix).onclick=()=>{t.rewards.splice(j,1);drawTale(true)}
 })
}
