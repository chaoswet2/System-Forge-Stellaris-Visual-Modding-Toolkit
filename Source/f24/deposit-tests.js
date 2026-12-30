(async()=>{
 const press=async id=>{assert(dom[id],id);await dom[id].onclick()};
 function write(id,value){dom[id].value=String(value);(dom[id].oninput||dom[id].onchange)({target:dom[id]})}
 run("resetDesigns(metaFor('Mishar'));refreshWorkspace();record20()");
 async function begin(k,title){await press('tab'+k);await press('newDesign');write('designName',title);write('designText','A custom entry')}
 async function save(){await press('designSave');assert.equal(run('draft'),null,dom.studioNote.textContent);run('record20()')}
 await begin('Resources','Amber');await save();
 await begin('Districts','Amber Works');await save();
 await begin('Features','Golden Reefs');await press('newproduces');await press('newcaps');write('caps0n',2);write('produces0n',1.25);await save();
 assert(run("designScript(designs()[2]).includes('district_mishar_amber_works_max_add = 2')"));
 assert(run("designScript(designs()[1]).includes('always = no')"));
 await begin('Features','Under Ice');write('depMode','research');await press('newproduces');await save();
 await begin('Features','Mine');write('depMode','mining');await press('newproduces');await save();
 run("systems.push(upgrade(demo()));refreshWorkspace();openDesk('systems');selection=[1];render()");
 dom.depChoice.value='d_mishar_golden_reefs';await press('putDep');
 assert.equal(run("chosen().deposit"),'d_mishar_golden_reefs');await press('unplace0');assert.equal(run("chosen().deposit"),'');await press('putDep');
 run("selection=[2,0];render()");dom.depChoice.value='d_mishar_under_ice';await press('putDep');
 assert.equal(run("totals(sys()).values.sr_mishar_amber"),1);
 assert.throws(()=>run("assignFeature(chosen(),designs()[4])"),/station/);
 assert.throws(()=>run("checkFeature({...designs()[2],mode:'research'})"),/surface/);
 assert.throws(()=>run("checkFeature({...designs()[2],caps:[{id:'district_mining',amount:0.1}]})"),/whole/);
 run("assignFeature(sys().bodies[0],designs()[4]);restore(saved());reviseMetadata(metaFor('Coral'));checkAll()");
 assert.equal(run("totals(sys()).values.sr_coral_amber"),2);
 assert(run("sys().bodies[1].deposit==='d_coral_golden_reefs'"));
 assert(run("externalLinks20(designs()[1]).length===1"));
 assert(run("externalLinks20(designs()[2]).length===1"));
 const all=Object.values(run('outputs()')).join('\n');
 for(const s of ['district_coral_amber_works_max_add = 2','sr_coral_amber = 1.25','add_deposit = d_coral_golden_reefs','add_deposit = d_coral_under_ice','category = orbital_research_deposits','category = orbital_mining_deposits','category = planet_deposits','d_coral_golden_reefs_desc'])assert(all.includes(s),s)
 console.log('PASS deposit editors, assignment, stations, capacities, relinking and export')
})().catch(err=>{console.error(err);process.exit(1)})
