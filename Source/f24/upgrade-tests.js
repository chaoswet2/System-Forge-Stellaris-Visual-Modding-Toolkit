(async()=>{
 const press=async id=>{assert(dom[id],id);await dom[id].onclick()};
 function write(id,value){dom[id].value=String(value);(dom[id].oninput||dom[id].onchange)({target:dom[id]})}
 run("resetDesigns(metaFor('Forge Weapons Test'));refreshWorkspace();record20()");
 assert(run("paths25.all[1].length===42 && ['systems','galaxy',...Object.keys(deskNames)].every(k=>paths25.all[1].includes(k)&&lessons25[k].length===5)"));
 await press('learn25');
 for(const k of run('paths25.all[1]')){write('lesson25',k);assert.equal(run('workView'),k)}
 write('path25','gun');await press('mark25');await press('next25');await press('next25');assert.equal(run('workView'),'components');await press('newDesign');assert(dom.studioBody.innerHTML.includes('Amber Optics'));await press('designCancel');await press('hide25');
 async function begin(k,title){run('openDesk("'+k+'")');await press('newDesign');write('designName',title);write('designText','A custom entry')}
 async function save(){await press('designSave');assert.equal(run('draft'),null,dom.studioNote.textContent);run('record20()')}
 const descriptions={laser:'A crystal lens concentrates the beam into a narrow lance.',kinetic:'A magnetic accelerator fires dense slugs at enemy shields.',missile:'Guided missiles track their targets through the debris of Niri.',utility:'Dense layers of armor protect the hull from incoming fire.'};
 for(const [family,name,stock] of [['laser','Amber Lance','rare_crystals'],['kinetic','Reef Cannon','volatile_motes'],['missile','Niri Missile','exotic_gases'],['utility','Tidal Armor','sr_dark_matter']]){
  await begin('components',name);write('designText',descriptions[family]);write('opt24family',family);await press('add25cost');write('cost25x1id',stock);
  await press('add25upkeep');write('upkeep25x0id','energy');write('upkeep25x0amount',0.1);
  if(family==='utility')await press('cost25x0del');
  await save()
 }
 run('restore(saved());refreshWorkspace()');
 const files=run('outputs()'),str=Object.values(files).join('\n');
 for(const key of ['rare_crystals = 1','volatile_motes = 1','exotic_gases = 1','cost = { sr_dark_matter = 1 }','energy = 0.1','accuracy = 0.9','missile_health = 8','damage = { min = 6 max = 16 }','mass_driver_s','infrared_laser_s'])assert(str.includes(key),key);
 assert.equal(str.match(/weapon_component_template =/g).length,3);
 assert.throws(()=>run('checkPart25({...designs()[0],far:0})'));
 assert.throws(()=>run('checkPart25({...designs()[0],cost:[{id:"energy",amount:-1}]})'));
 assert(!run('audit20().some(x=>x.level==="Error")'));
 for(const lang of ['english','german']){
  const loc=Object.entries(files).find(([path])=>path.endsWith('_l_'+lang+'.yml'))?.[1];
  assert(loc,lang);
  for(const [key,family] of Object.entries({niri_missile:'missile',amber_lance:'laser',reef_cannon:'kinetic',tidal_armor:'utility'})){
   const id='sfpart_forge_weapons_test_'+key;
   for(const suffix of ['_set_DESC','_DESC','_set_desc','_desc']){
    const expected=id+suffix+':0 "'+descriptions[family]+'"';
    assert.equal(loc.split(/\r?\n/).filter(line=>line.trim()===expected).length,1,lang+' '+expected)
   }
  }
 }
 console.log('PASS component description keys for all four components in English and German localisation files');
 const dir=process.env.FORGE_OUT;
 files['WEAPON_TEST.txt']='Start a new game with only Forge Weapons Test enabled. No research is required. In the ship designer disable automatic designs, then open a corvette with small weapon and utility slots. Compare the three weapons and Tidal Armor. Amber Lance uses one rare crystal, Reef Cannon one volatile mote and Niri Missile one exotic gas in addition to 15 alloys each. Tidal Armor costs one dark matter with no alloys. All four use 0.1 energy per month. Hover over Niri Missile. The description should read: Guided missiles track their targets through the debris of Niri. Check the other three descriptions, range, accuracy and damage. An insufficient stockpile may prevent construction. Check logs/error.log for sfpart_forge_weapons_test. Open the JSON under Editor in System Forge to change the designs.';
 ctx.pkg=files;fs.writeFileSync(dir+'/Forge_Weapons_Test_0.25.1.zip',Buffer.from(await run("zip(pkg)").arrayBuffer()));
 fs.writeFileSync(dir+'/Forge_Weapons_Test_0.25.1.json',run('saved()'));
 run("const old25=JSON.parse(saved());old25.format='system-forge-24';old25.tales.workshop=[{...newExtra('components'),name:'Legacy',key:'legacy',desc:'Old module',alloys:27}];restore(JSON.stringify(old25));refreshWorkspace()");
 assert(run("Object.values(outputs()).join('').includes('alloys = 27')"));
 await begin('resources','Ocean Amber');await save();
 await begin('components','Amber Beam');write('opt24family','laser');write('cost25x0id',run("gameKey(ownKind('resources')[0])"));await save();
 run("openDesk('resources')");await press('de0');write('designID','amber_new');await save();
 assert(run("ownKind('components')[1].cost[0].id===gameKey(ownKind('resources')[0])"));
 function file(p,s){const b=Buffer.from(s);return {name:p.split('/').pop(),webkitRelativePath:p,size:b.length,text:async()=>b.toString(),arrayBuffer:async()=>Uint8Array.from(b).buffer}}
 ctx.inbox=[file('Beta/common/strategic_resources/mine.txt','sr_alpha = { max = 3 }')];await run('ingest(inbox)');
 await begin('components','Scanned Shield');await press('add25upkeep');write('upkeep25x0id','sr_alpha');await save();
 assert(run("Object.values(outputs()).join('').includes('upkeep = { sr_alpha = 1 }')"));
 for(const title of ['Optics','Amplification']){await begin('tech',title);await save()}
 run("openDesk('visual')");await press('port25x1');await press('node200');
 assert(run("ownKind('tech')[0].requires.includes(gameKey(ownKind('tech')[1]))"));
 await press('port25x0');await press('node201');assert(!run("ownKind('tech')[1].requires.length"));
 dom.move25x0.onkeydown({key:'ArrowRight',preventDefault(){}});
 run("restore(saved());refreshWorkspace('visual')");assert(run("Object.keys(tales.layout25.tech).length===1"));
 await press('auto25');assert(!run("tales.layout25.tech"));
 run("for(const name of ['Signal','Echo'])connectTale('events',{...blankTale('events'),when:'start',name,desc:'Survey'})");
 await press('switch20');await press('port25x0');await press('node201');
 assert(run("tales.events[0].choices[0].next===tales.events[1].id"));
 await press('pick25x0');await press('unlink20');assert(!run('tales.events[0].choices[0].next'));
 await begin('trees','Depths');await press('tree25x1');await press('tree25x5');assert.equal(run('draft.nodes[1].name'),'Legacy');for(let i=0;i<7;i++)write('n'+i+'xdesc','Tradition '+i);await save();
 console.log('PASS 42 lessons, four component types, resource references, legacy migration, diagram connections, cycle guard, saved positions and tradition swaps')
})().catch(err=>{console.error(err);process.exit(1)})
