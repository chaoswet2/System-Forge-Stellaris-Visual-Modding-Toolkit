(async()=>{
 const press=async id=>{assert(dom[id],id);await dom[id].onclick()};
 function write(id,value){dom[id].value=String(value);(dom[id].oninput||dom[id].onchange)({target:dom[id]})}
 run("resetDesigns(metaFor('Mishar'));refreshWorkspace();record20()");
 async function begin(k,title){await press('tab'+k);await press('newDesign');write('designName',title);write('designText','A custom entry')}
 async function save(){await press('designSave');assert.equal(run('draft'),null,dom.studioNote.textContent);run('record20()')}
 for(const k of run('Object.keys(schemas24)')){
  await begin(k[0].toUpperCase()+k.slice(1),'My '+k);await save()
 }
 assert.equal(run('designs().length'),14);
 run("systems.push(upgrade(demo()));sys().bodies[0].cls=gameKey(ownKind('worlds')[0]);const my24={...blankTale('events'),when:'start',name:'First contact',desc:'Launch a project.'};my24.choices[0].projectAction=gameKey(ownKind('projects')[0]);connectTale('events',my24);restore(saved());refreshWorkspace()");
 assert(run('cat.classes.includes(sys().bodies[0].cls)'));
 const a=run('audit20().filter(x=>x.level==="Error")');assert(!a.length,JSON.stringify(a).slice(0,500));
 const all=run("outputs()"),text=Object.values(all).join('\n');
 for(const k of ['relics','special_projects','planet_classes','component_sets','component_templates','megastructures','traits','ethics','governments/authorities','governments','armies','personalities','ascension_perks','crisis_levels','crisis_paths','menace_perks'])assert(Object.keys(all).some(p=>p.includes('/common/'+k+'/')),k);
 assert(text.includes('enable_special_project ='));assert(text.includes('activate_crisis_progression ='));assert(text.includes('on_yearly_pulse_country'));assert(text.includes('hazard_mishar_my_hazards.1'));
 run("reviseMetadata(metaFor('Renamed'));restore(saved());checkAll()");
 assert(run("sys().bodies[0].cls.startsWith('pc_renamed_')"));
 const hot=run("outputs()");
 const hazard=Object.values(hot).find(t=>typeof t==='string'&&t.startsWith('namespace = hazard_'));
 assert(/^namespace = (\w+)\r?\n\s*country_event = \{\s*id = \1\.1\b/.test(hazard));
 assert(!hazard.includes('\\ncountry_event'));
 ctx.testLayout='name = "empire_ethics_and_government_editor"\nbuttonType = { name = "ethic_militarist" }';
 const patched=run('layout241(testLayout,["ethic_test"])');
 ctx.patched=patched;
 assert(patched.includes('name = "ethic_test"')&&patched.includes('GFX_ethic_test'));
 assert.equal(run('layout241(patched,["ethic_test"])'),patched);
 assert.throws(()=>run('layout241("unrelated",[])'));
 run("tales.ethicLayout241=testLayout;restore(saved())");
 const fixed=run('outputs()');
 assert(Object.entries(fixed).some(([p,t])=>p.endsWith('/customize_species_editors.gui')&&t.includes('ethic_renamed_my_ethics')));
 assert(Object.keys(fixed).some(p=>p.endsWith('/ethics/ethic_renamed_my_ethics.dds')));
 console.log('PASS real event header line, ethics layout, deduplication and artwork');
 console.log('PASS 14 form editors, new planet class, links, save, rename, export');
 ctx.TextDecoder=TextDecoder;
 function file(p,s){const b=Buffer.from(s);return {name:p.split('/').pop(),webkitRelativePath:p,size:b.length,text:async()=>b.toString(),arrayBuffer:async()=>Uint8Array.from(b).buffer}}
 ctx.inbox=[file('Alpha/descriptor.mod','name="Alpha"\nremote_file_id="42"\ndependencies={ "Beta" }\nreplace_path="common/example"\n'),file('Alpha/common/strategic_resources/mine.txt','# do not lose\r\nsr_alpha = {\r\n max = 1200\r\n}\r\n'),file('Alpha/gfx/icons/a.dds',[0,255,1,7]),file('Alpha/localisation/english/l_english.yml','\uFEFFl_english:\n sr_alpha:0 "Alpha"\n')];
 await run('import24(inbox)');run("refreshWorkspace('files24');record20()");
 assert(dom.text24);run('filePick24=1;filesDesk24()');dom.text24.value=dom.text24.value.replace('1200','2400');dom.text24.oninput();dom.text24.onchange();run('travel20();travel20(true);restore(saved());checkAll()');
 const copy=run('outputs()');assert(copy['alpha_edited/common/strategic_resources/mine.txt'].includes('2400'));assert(copy['alpha_edited/descriptor.mod'].includes('"Beta"'));assert(!copy['alpha_edited/descriptor.mod'].includes('remote_file'));assert(copy['alpha_edited/descriptor.mod'].includes('replace_path'));assert.deepEqual([...copy['alpha_edited/gfx/icons/a.dds']],[0,255,1,7]);assert.equal(copy['alpha_edited/localisation/english/l_english.yml'].charCodeAt(0),65279);
 ctx.inbox2=[file('Beta/common/strategic_resources/mine.txt','sr_alpha = { max = 3 }')];await run('ingest(inbox2)');assert(run('conflicts24().length>=2'));assert(run('hints24()[0].used.includes("sr_alpha")'));
 assert.throws(()=>run("path24('../outside.txt')"));assert.throws(()=>run("path24('mod/C:/evil.txt')"));
 assert(run("log24('[12:22:22] File common/strategic_resources/mine.txt')[0].file===1"));
 console.log('PASS editable mod, binary, BOM, undo, dependencies, path safety, conflicts and log matching')
})().catch(err=>{console.error(err);process.exit(1)})
