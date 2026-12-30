const types25={utility:'Utility module',laser:'Energy laser',kinetic:'Kinetic gun',missile:'Guided missile'};
const stats25=[
 ['lowHit','Minimum damage',6],['highHit','Maximum damage',16],['near','Minimum range',0],['far','Maximum range',45],
 ['accuracy','Accuracy %',90,100],['tracking','Tracking %',40,100],['windup','Windup ticks',2],['fire','Total fire time (ticks)',40],
 ['hull_damage','Hull damage %',100],['armor_damage','Armor damage %',150],['shield_damage','Shield damage %',50],
 ['shield_penetration','Shield bypass %',0,100],['armor_penetration','Armor bypass %',0,100]
];
const missile25=[['speed','Missile speed',18],['health','Missile hull',8],['armor','Missile armor',0],['shield','Missile shields',0],['evasion','Missile evasion %',0,100],['retarget_range','Retarget range',60]];
function initComponent25(d){
 d.family??='utility';d.cost??=d.alloys?[{id:'alloys',amount:d.alloys}]:[];d.upkeep??=[];
 for(const [p,,v] of [...stats25,...missile25])d[p]??=v;
 return d
}
function componentFields25(d,field,pair,handlers){
 initComponent25(d);
 const f=(p,label,mode='number',cb)=>field(d,p,label,'opt24'+p,mode,cb);
 const prev=d.family;
 function change(){
  if(d.family!=='utility'&&(prev==='utility'||confirm('Use recommended range, damage multipliers and shield bypass for this weapon? Cancel keeps your current values.'))){
   const gun=d.family==='kinetic',miss=d.family==='missile';
   Object.assign(d,{far:miss?100:gun?50:45,armor_damage:gun?50:miss?100:150,shield_damage:gun?150:miss?100:50,shield_penetration:miss?100:0})
  }
  drawDesign()
 }
 const techs=options24('tech');if(!techs.some(([x])=>x===d.techID))techs.push([d.techID,d.techID+' (unresolved)']);
 let h=pair(f('family','Component type',Object.entries(types25),change),f('size','Slot size',['small','medium','large'].map(x=>[x,friendly(x)])))+pair(f('power','Power use'),f('techID','Required technology',techs));
 if(d.family==='utility')h+=pair(f('effect','Ship bonus',schemas24.components[3][1][3].map(x=>[x,friendly(x)])),f('strength','Bonus points'));
 else{
  h+='<h3>Weapon performance</h3><p>100% deals normal damage. Bypass skips part of a defense. Fire time includes windup.</p>';
  const fields=[...stats25,...(d.family==='missile'?missile25:[])].map(([p,label])=>f(p,label));
  while(fields.length)h+=pair(fields.shift(),fields.shift()||'')
 }
 const stock=options24('stock');
 for(const bill of ['cost','upkeep']){
  const rows=d[bill];
  h+='<section class="choice"><div class="row"><h3>'+(bill==='cost'?'Construction cost':'Monthly upkeep')+'</h3>'+sButton('add25'+bill,'＋ Resource','lib')+'</div>';
  if(!rows.length)h+='<p>Free. Add a resource to charge for this component.</p>';
  handlers.push(()=>$('add25'+bill).onclick=()=>{const next=stock.find(([x])=>x===(bill==='cost'?'rare_crystals':'energy')&&!rows.some(r=>r.id===x))||stock.find(([x])=>!rows.some(r=>r.id===x));if(next){rows.push({id:next[0],amount:1});drawDesign()}});
  rows.forEach((r,i)=>{
   const key=bill+'25x'+i,opts=stock.some(([x])=>x===r.id)?stock:[[r.id,r.id+' (unresolved)'],...stock];
   h+='<div class="digAward quantity">'+field(r,'id','Resource',key+'id',opts)+field(r,'amount','Amount',key+'amount','number').replace('type="number"','type="number" step="0.001" min="0.001"')+sButton(key+'del','Remove','danger')+'</div>';
   handlers.push(()=>$(key+'del').onclick=()=>{rows.splice(i,1);drawDesign()})
  });
  h+='</section>'
 }
 return h
}
function checkPart25(d){
 initComponent25(d);
 if(!Object.hasOwn(types25,d.family))throw Error('Choose a component type.');
 if(d.family!=='utility'){
  for(const [p,label,,cap=1000000] of [...stats25,...(d.family==='missile'?missile25:[])])
   if(!Number.isInteger(d[p])||d[p]<0||d[p]>cap)throw Error(label+' must be a whole number between 0 and '+cap+'.');
  if(d.highHit<d.lowHit||!d.highHit||d.far<=d.near||d.fire<=d.windup)throw Error('Check damage limits, range and fire time. Total time must exceed windup.');
  if(d.family==='missile'&&(!d.speed||!d.health))throw Error('Missiles need speed and hull.')
 }
 const ids=new Set(options24('stock').map(([x])=>x));
 for(const bill of [d.cost,d.upkeep]){
  const seen=new Set();
  for(const {id,amount} of bill){
   if(!ids.has(id)||seen.has(id))throw Error('Unknown or repeated component resource: '+id);
   if(!Number.isFinite(amount)||amount<=0||amount>1e9||+amount.toFixed(3)!==amount)throw Error('Use a positive resource amount with up to three decimal places.');
   seen.add(id)
  }
 }
}
function componentCode25(d,L){
 initComponent25(d);
 const id=gameKey(d),gun=d.family==='kinetic',miss=d.family==='missile',weapon=d.family!=='utility',slot=d.size[0];
 const icon='icon = GFX_ship_part_'+(!weapon?'armor':gun?'mass_driver':miss?'missile':'laser')+'_1';
 const lines=['key = "'+id+'"','size = '+d.size,icon,'icon_frame = 1','power = '+(-d.power),'component_set = "'+id+'_set"'];
 if(d.techID)lines.push('prerequisites = { "'+d.techID+'" }');
 if(!weapon)lines.push('modifier = { '+d.effect+' = '+d.strength+' }');
 else{
  lines.push('type = '+(miss?'missile':'instant'),'projectile_gfx = "'+(miss?'small_missile':(gun?'mass_driver_':'infrared_laser_')+slot)+'"',
   'tags = { weapon_type_'+(gun?'kinetic':miss?'explosive':'energy')+' '+slot+'_slot }',
   'damage = { min = '+d.lowHit+' max = '+d.highHit+' }','min_range = '+d.near,'range = '+d.far,'windup = '+d.windup,'total_fire_time = '+d.fire);
  for(const p of ['accuracy','tracking','hull_damage','shield_damage','armor_damage','shield_penetration','armor_penetration'])lines.push(p+' = '+d[p]/100);
  if(miss)for(const [p] of missile25)lines.push('missile_'+p+' = '+(p==='evasion'?d[p]/100:d[p]))
 }
 lines.push('resources = {','    category = ship_components');
 for(const key of ['cost','upkeep'])if(d[key].length)lines.push('    '+key+' = { '+d[key].map(r=>r.id+' = '+r.amount).join(' ')+' }');
 lines.push('}','ai_weight = { weight = 1 }');
 L[id+'_set']=d.name;L[id+'_set_DESC']=L[id+'_DESC']=L[id+'_set_desc']=d.desc;
 return {component_sets:'component_set = { key = "'+id+'_set" '+icon+' icon_frame = 1 }\n',component_templates:(weapon?'weapon':'utility')+'_component_template = {\n    '+lines.join('\n    ')+'\n}\n'}
}
function componentPreview25(d){
 initComponent25(d);
 const bill=rows=>rows.map(r=>esc(r.amount+' × '+friendly(r.id))).join(' · ')||'Free';
 return '<div class="choice"><strong>'+esc(d.name||types25[d.family])+'</strong><p>'+esc(types25[d.family]+' · '+d.size+' · '+d.power+' power')+'</p>'+
 (d.family==='utility'?esc(d.strength+' '+friendly(d.effect)):'<strong>'+esc(d.lowHit+'–'+d.highHit+' damage · Range '+d.near+'–'+d.far)+'</strong><p>'+esc(d.accuracy+'% accuracy · '+d.tracking+'% tracking')+'</p>'+['shield','armor','hull'].map(k=>'<div>'+friendly(k)+' '+esc(d[k+'_damage'])+'% <meter min="0" max="200" value="'+Number(d[k+'_damage'])+'"></meter></div>').join(''))+'<p>Build · '+bill(d.cost)+'<br>Monthly · '+bill(d.upkeep)+'</p></div>'
}
