(async()=>{
run(`
resetDesigns(metaFor('Forge Deposit Test'));
const defs20=tales.workshop=[];
function item20(kind,key,name,desc,fields={}){
 const x={...newExtra(kind),key,name,desc,...fields};tales.workshop.push(x);return x
}
const amber20=item20('resources','amber','Ocean Amber','A translucent polymer recovered from the seabed.',{trade:'no'});
const resource20=gameKey(amber20);
const list20=item20('names','tides','Tidal Survey','Names from the voyages of the first oceanographic fleet.',{ships:'Gannet, Sea Mist, Sea Glass, Stormbird, Wanderer',fleets:'Sounding Fleet, Ocean Watch, Horizon Patrol',planets:'Shoal, Highwater, Estuary, Breakwater, Saltwind',leaders:'Nera Vale, Ivo Dell, Mira Lin, Jori Aster, Leta Finn'});
const species20=item20('species','shorefolk','Shorefolk','The coastal inhabitants of Pelagos.',{plural:'Shorefolk',planet:'Pelagos',star:'Niri',list:gameKey(list20)});
item20('policies','seas','Maritime Doctrine','Choose a policy for the deep ocean expeditions.');
item20('decisions','survey','Survey the Seabed','Spend Unity to collect samples of Ocean Amber.',{reward:resource20,gain:10,build:10,amount:5});
item20('edicts','outreach','Ocean Outreach','Share expedition reports with the public.',{amount:5,upkeep:1,days:360});
const e20={...blankTale('events'),when:'linked',audience:'inherit',name:'A Light Below',desc:'Our first probe returns carrying amber and a map of the submerged ridges.'};
e20.choices[0].text='Send the charts to the fleet.';connectTale('events',e20);
const e21={...blankTale('events'),when:'linked',audience:'inherit',name:'Charts Delivered',desc:'Survey vessels have received the maps. The expedition is complete.'};
connectTale('events',e21);tales.events[0].choices[0].next=tales.events[1].id;
item20('situations','expedition','Sounding the Abyss','Follow the probe under the ice.',{rate:25,reward:resource20,gain:25,event:tales.events[0].id,stages:[{title:'Lowering the probe',end:50},{title:'Exploring the seabed',end:100}]});
const s20=upgrade(demo());s20.name='Niri Reefs 023';s20.key='forge_deposit_test_niri';s20.id=null;s20.region=0;s20.bodies[1].name='Mishara';s20.bodies[1].startWorld=true;s20.adaptClimate=true;s20.vanillaStart=false;
s20.bodies.push(newBody({name:'Pelagos',cls:'pc_ocean',size:15,gap:50,angle:157,ring:false,moons:[],deposit:'',extra:'',effect:'',host:0,life:'primitive',lifeAge:'industrial_age',civKind:gameKey(species20)}));
const works={...newEconomy('districts'),key:'works',name:'Amber Works',desc:'Workshops refining the reef harvest.',produces:[{id:resource20,amount:2}]};
tales.workshop.push(works);
const reef=item20('features','reef','Golden Reefs','Layers of amber cover the ancient shoreline.',{caps:[{id:gameKey(works),amount:2}],produces:[{id:resource20,amount:1}]});
const mine=item20('features','mine','Amber Veins','Traces of amber lie beneath the crust.',{mode:'mining',icon:'d_mining_station',produces:[{id:resource20,amount:3},{id:'minerals',amount:2}]});
updateLibrary();assignFeature(s20.bodies[1],reef);assignFeature(s20.bodies[0],mine);
systems.push(s20);refreshWorkspace();checkAll()
`);
console.log(run('audit20().map(x=>x.text)'));
const files=run('outputs()');files['FIELD_TEST.txt']=`SYSTEM FORGE 0.25.1    /    STELLARIS 4.6
TEST BUILD    /    NO EXTERNAL MODS
Ocean Amber uses an automatic crystal icon. Check the strategic resources panel, not the market. Trading is disabled.

1. Open Editor/forge_deposit_test_project.json in System Forge to review the example definitions. Visual links → Show event chains displays the two linked events.
2. Extract forge_deposit_test.mod and forge_deposit_test/ together in your Stellaris user mod directory. Enable only Forge Deposit Test in a separate playset. Use a fresh game.
3. Create a regular organic empire with a standard origin. Re-select Niri Reefs 023 in the starting system menu, even for an existing empire design. Save the empire with this selection and Tidal Survey as the namelist. Inspect Pelagos for the pre-FTL Shorefolk.
4. Check for Maritime Doctrine under policies and Ocean Outreach under edicts. The edict costs 5 Unity and has 1 monthly upkeep. Try Survey the Seabed on an owned colony for 10 Ocean Amber.
5. Sounding the Abyss should start for the player, advance 25 points each month and complete at 100. Confirm it disappears and stays closed for two further monthly ticks. Check for a one-time increase of 25 Ocean Amber in addition to production and two events in sequence, A Light Below and Charts Delivered.
6. Check the capital (Mishara may use your empire homeworld name) for Golden Reefs (+1 Ocean Amber, +2 Amber Works capacity). Each built district adds 2 Ocean Amber. Check Flint for Amber Veins (+3 Ocean Amber and +2 minerals via mining station).
7. Review logs/error.log after loading and after these actions. Check for unknown triggers, missing graphics and missing localisation. Record your game version and enabled DLC when reporting issues.

Disable other top-bar mods for this test. This package tests script and editor integration. It has not been run in Stellaris.
`;
ctx.pkg=files;fs.writeFileSync((process.env.FORGE_OUT||'/mnt/data')+'/Forge_Deposit_Test_0.25.1.zip',Buffer.from(await run("zip(pkg)").arrayBuffer()))
})().catch(err=>{console.error(err);process.exit(1)})
