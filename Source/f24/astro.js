const comps='ABC';
const layouts={single:'Single star',close2:'Binary · shared planets',wide2:'Binary · individual orbits',close3:'Trinary · shared planets',wide3:'Trinary · individual orbits',pair3:'Trinary · close pair + distant C'};
function countS(s){return s.layout==='single'?1:Number(s.layout.slice(-1))}
function wide(s){return s.layout.startsWith('wide')}
function closeS(s){return s.layout.startsWith('close')||s.layout==='pair3'}
function hosts(s){return wide(s)?Array.from({length:countS(s)},(_,i)=>i):s.layout==='pair3'?[0,2]:[0]}
function hostName(s,i){return i===0&&closeS(s)?(s.layout==='close3'?'A + B + C':'A + B'):'Star '+comps[i]}
function countParts(k){return lookup('pairs',k).parts?.length}
function addAstro(s){
 s.layout??='single';s.single??=s.star;s.inner??=25;s.outer??=235;s.rotate??=0;s.split??=180;
 s.suns??=[0,1,2].map(i=>({size:[30,24,20][i],name:'',anomaly:''}));
 return s
}
function stellar(s){
 const n=countS(s),p=lookup('pairs',s.star).parts;
 return s.suns.slice(0,n).map((v,i)=>{
  let angle=0,dist=0;
  if(wide(s)&&i){dist=s.outer;angle=s.rotate+(i===2?s.split:0)}
  if(closeS(s)){
   dist=s.inner;angle=s.rotate+i*(s.layout==='close3'?120:180);
   if(s.layout==='pair3'&&i===2){dist=s.outer;angle=s.rotate+s.split}
  }
  const theta=angle*Math.PI/180;
  return {...v,dist,angle:angle%360,x:dist*Math.cos(theta),y:dist*Math.sin(theta),component:p?.[i]||s.star}
 })
}
function switchLayout(s,to){
 const n=countS(s);if(n===1)s.single=s.star;
 s.layout=to;
 if(to==='single')s.star=s.single||'sc_g';
 else if(countParts(s.star)!==countS(s))s.star=countS(s)===2?'sc_binary_8':'sc_trinary_1';
 for(let b of s.bodies)if(!hosts(s).includes(b.host))b.host=0;
 if(to==='pair3'&&s.split===180)s.split=90;
 if(to==='wide3'&&s.split===90)s.split=180;
}
function indexOrbits(s){
 const offsets=[closeS(s)?s.inner:0,0,0];
 return s.bodies.map((b,i)=>({i,b,d:offsets[b.host]+=b.gap}));
}
function orbitalCautions(s){
 const positions=stellar(s),msg=[];
 if(countS(s)>1){
  const reach=positions.map((v,i)=>Math.max(i===0&&closeS(s)?s.inner:0,...indexOrbits(s).filter(q=>q.b.host===i).map(q=>q.d)));
  for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){
   const a=positions[i],b=positions[j];
   if(closeS(s)&&j!==2||s.layout==='close3')continue;
   if(s.layout==='pair3'&&i===1)continue;
   const sep=i===0&&s.layout==='pair3'?s.outer:Math.hypot(a.x-b.x,a.y-b.y);
   if(sep<reach[i]+reach[j]+25)msg.push('Orbits around '+hostName(s,i)+' and '+hostName(s,j)+' may overlap. Increase outer distance or reduce orbit gaps.');
  }
 }
 return msg;
}
function validAnomaly(x,checkID,warn){
 if(!x.anomaly||x.anomaly==='none')return;
 checkID('anomalies',x.anomaly);
 const story=authored('anomalies',x.anomaly);
 if(story){
  const stations=stationSet(x);
  for(const [i,t] of story.choices.entries()){
   const deposit=orbital(t.deposit);if(t.site&&x.site)warn.add('An anomaly can reveal a site on a world that already has one. Remove the initial site first.');
   const name=story.name+' · response '+(i+1)+' on '+(x.name||'star');
   if(deposit&&stations.size&&!stations.has(deposit.station))warn.add(name+' would mix mining and research stations. Choose a compatible deposit.');
   if(t.deposit&&deposits(x).includes(t.deposit))warn.add(name+' would add a deposit already on this body.');
   if(t.mod&&x.mods?.some(m=>m.id===t.mod))warn.add(name+' would grant a modifier that is already present.');
  }
 }
 if(x.site)warn.add('Both a dig site and an anomaly are assigned to '+x.name+'. Test their event interactions.');
}
function checkAstro(s,checkID,warn,textOK){
 if(!Object.hasOwn(layouts,s.layout)||!Array.isArray(s.suns)||s.suns.length!==3)throw Error('Check the stellar configuration.');
 const n=countS(s);
 if(n===1){
  if(countParts(s.star)||/binary|trinary|quaternary|paired_/i.test(s.star))throw Error('Choose a matching layout for '+s.star);
  checkID('stars',s.star)
 }else{
  if(countParts(s.star)!==n)throw Error('Choose a matching stellar combination for '+s.name);
  checkID('pairs',s.star);

 }
 for(const [x,lo,hi] of [[s.inner,5,150],[s.outer,40,999],[s.rotate,0,359],[s.split,1,359]])if(!Number.isInteger(x)||x<lo||x>hi)throw Error('Check stellar distances and angles for '+s.name);
 if(s.layout==='pair3'&&s.inner>=s.outer)throw Error('The distant star must be outside the close pair.');
 for(const v of stellar(s)){
  if((v.name&&!textOK(v.name))||!Number.isInteger(v.size)||v.size<1||v.size>100)throw Error('Check stellar names and sizes (1–100).');
  validAnomaly(v,checkID,warn)
 }
 for(let b of s.bodies)if(!hosts(s).includes(b.host))throw Error('Check the host of '+b.name);
 for(const note of orbitalCautions(s))warn.add(s.name+' · '+note);
}
function anomalyLine(v){return v.anomaly==='none'?'anomaly = none':'anomaly = "'+v.anomaly+'"'}
function emitStars(s,out,named,emit){
 const group=stellar(s);let r=0,theta=0;
 function planets(h,indent){s.bodies.forEach((b,i)=>{if(b.host===h)emit(b,s.key+'_p'+i,false,indent)})}
 group.forEach((v,i)=>{
  const t=(v.angle-theta+360)%360;
  out.push('    planet = {');
  if(v.name||group.length>1)out.push('        name = '+named(s.key+'_star'+i,v.name||s.name+' '+comps[i]));
  out.push('        class = star','        orbit_distance = '+(v.dist-r),'        orbit_angle = '+t,'        has_ring = no');
  if(group.length>1||s.customSize)out.push('        size = '+v.size);
  if(revealAtStart(s,v))out.push('        flags = { '+arrivalFlag(v.anomaly)+' }');
  else if(v.anomaly)out.push('        '+anomalyLine(v));
  const commands=[...oreLines(v),...(!i?modLines(s.starMods):[])];
  if(commands.length)out.push('        init_effect = {',...commands.map(cmd=>'            '+cmd),'        }');
  if(i&&hosts(s).includes(i)&&s.bodies.some(b=>b.host===i)){
   out.push('        satellite_naming_policy = upper_case_roman_numerals');planets(i,1)
  }
  out.push('    }');r=v.dist;theta=v.angle;
 });
 let base=closeS(s)?s.inner:0;
 if(base!==r&&s.bodies.some(b=>!b.host))out.push('    change_orbit = '+(base-r));
 planets(0,0);
}
function makeRandom(opts){
 const {layout,region,amount,low,high,seed,withRS,withAnom,withMoons}=opts;
 if(![region,amount,low,high].every(Number.isInteger)||region<0||region>=data.regions.length||amount<1||amount>50||low<1||high>12||low>high)throw Error('Choose 1–50 systems and a planet range between 1 and 12.');
 if(layout!=='any'&&!Object.hasOwn(layouts,layout))throw Error('Choose a configuration.');
 let hash=2166136261;
 for(let c of seed)hash=Math.imul(hash^c.charCodeAt(0),16777619);
 function rand(){hash=(Math.imul(1664525,hash)+1013904223)>>>0;return hash/4294967296}
 const integer=(lo,hi)=>lo+Math.floor(rand()*(hi-lo+1)),one=a=>a[integer(0,a.length-1)];
 const slots=data.loose?Array(amount).fill(null):choices({region});if(slots.length<amount)throw Error('Only '+slots.length+' free slots in this region.');
 const names=new Set([...stars,...original,...systems].map(x=>(x.name||'').toLowerCase())),keys=new Set(systems.map(s=>s.key)),answer=[];
 function unique(){
  let base=one('Aer Al Bel Cal Cer Del Eld Er Fal Gar Hel Iri Kel Lor Lys Mar Nar Or Pel Qua Rin Sel Tal Ul Vel Vor Wyn Ze'.split(' '))+one('adan aris athis eon elia esh ian iel ion iro ora on othis ulis yr'.split(' '));
  let name=base,n=1;
  while(names.has(name.toLowerCase())||keys.has(localKey('gen_')+name.toLowerCase().replaceAll(' ','_')))name=base+' '+(++n);
  names.add(name.toLowerCase());return name
 }
 for(let j=0;j<amount;j++){
  const s=upgrade(demo());s.bodies=[];s.name=unique();s.key=localKey('gen_')+s.name.toLowerCase().replaceAll(' ','_');keys.add(s.key);
  s.id=slots.splice(integer(0,slots.length-1),1)[0];s.region=region;
  s.star=one(['sc_m','sc_k','sc_g','sc_g','sc_f','sc_a',...(withRS?cat.stars.filter(k=>!Object.hasOwn(db.stars,k)):[])]);
  switchLayout(s,layout==='any'?one(['single','single','single','close2','wide2','close3','wide3','pair3']):layout);
  const cnt=countS(s);if(cnt>1)s.star=one(cat.pairs.filter(id=>countParts(id)===cnt&&(withRS||Object.hasOwn(db.pairs,id))));
  s.inner=integer(21,32);s.rotate=integer(0,359);if(s.layout==='wide3')s.split=integer(130,223);
  s.suns.forEach((sun,i)=>{sun.size=integer(22,32)-3*i});
  const hs=hosts(s),total=integer(low,high),hosted=hs.map(()=>[]);
  for(let i=0;i<total;i++)hosted[i%hs.length].push(i);
  hosted.forEach((a,h)=>a.forEach((n,j)=>{
   const frac=(j+0.5)/a.length;
   let cls=frac<.29?one(['molten','barren','toxic']):frac<.63?one(['barren','continental','ocean','arid','toxic','alpine','gas_giant','barren']):one(['gas_giant','frozen','barren_cold','gas_giant']);
   let big=cls==='gas_giant',b=body(s.name+' '+comps[hs[h]]+(j+1),'pc_'+cls,big?integer(23,34):integer(9,21),j===0?integer(38,47):big||s.bodies.at(-1)?.moons.length?integer(32,42):integer(18,26),integer(0,359),big&&rand()<.52);
   b.host=hs[h];
   if(withMoons){let m=big?integer(0,3):rand()<.23?1:0;for(let i=0;i<m;i++)b.moons.push(body(b.name+String.fromCharCode(97+i),one(['pc_frozen','pc_barren','pc_barren_cold']),integer(4,8),i?8:13,integer(0,359)))}
   s.bodies.push(b)
  }));
  if(withAnom){
   const types={pc_gas_giant:'storms_gasgiant_category',pc_barren:'life_barren_category',pc_frozen:'life_frozen_category',pc_toxic:'life_toxic_category'};
   const candidates=s.bodies.flatMap(b=>[b,...b.moons]).filter(b=>types[b.cls]&&cat.anomalies.includes(types[b.cls]));
   if(candidates.length){let b=one(candidates);b.anomaly=types[b.cls]}
  }
  const orbs=indexOrbits(s),reach=hs.map(i=>Math.max(0,...orbs.filter(q=>q.b.host===i).map(q=>q.d)));
  s.outer=Math.max(225,...reach.map(x=>2*x+55));generateOre(s,opts.oreMode,seed);populateRandom(s,opts.lifeMode,seed);answer.push(s)
 }
 return answer
}
