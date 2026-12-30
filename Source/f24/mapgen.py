import math,json
def starter():
 stars=[];lanes=[];regions=[];spokes=10;prev=[]
 txt=['static_galaxy_scenario = {',' name="Regional galaxy"',' priority = 10',' supports_shape = elliptical',' random_hyperlanes = no',' num_empires = { min = 0 max = 47 }',' num_empire_default = 24',' advanced_empire_default = 6',' fallen_empire_max = 5',' fallen_empire_default = 3',' marauder_empire_max = 3',' marauder_empire_default = 2']
 for ring in range(1,51):
  count=2*ring-1
  now=[]
  for i in range(count):
   phase=2*math.pi*i/count
   a=phase+ring*.033
   r=ring*9+math.sin(5*phase)*2
   x=round(r*math.cos(a));y=round(r*math.sin(a))
   n=len(stars);now.append(n);regions.append(0 if ring<9 else 1+i*spokes//count)
   stars.append(dict(id=n,coordinate=dict(x=500-x,y=500+y),spawn_type='disabled',name=None,initializer=None,locked=False))
   txt.append(f' system = {{ id = "{n}" position = {{ x = {x} y = {y} }} }}')
   if prev:lanes.append(dict(a=prev[round(i*len(prev)/count)%len(prev)],b=n))
   if i and i%3:lanes.append(dict(a=n-1,b=n))
  prev=now
 for lane in lanes:txt.append(' add_hyperlane = { from = %d to = %d }'%(lane['a'],lane['b']))
 chosen=set()
 for ring in [15,25,35,45]:
  for j in range(12):
   n=(ring-1)**2+round((j+.25)*(2*ring-1)/12)
   chosen.add(n);stars[n]['spawn_type']='random'
   txt[11+n]=txt[11+n][:-1]+'initializer = random_empire_init_01 spawn_weight = { base = 100 } }'
 names=['Core']+['Sector '+str(i+1) for i in range(spokes)]
 return 'const data='+json.dumps(dict(map=dict(name='Regional galaxy',solar_systems=stars,hyperlanes=lanes,wormholes=[],nebulas=[],fallen_empire_zones=[]),txt='\n'.join(txt+['}']),regions=names,keys=[n.lower().replace(' ','_') for n in names],reg=regions,eligible=[i for i in range(len(stars)) if i not in chosen],pins=[]),separators=(',',':'))+';'
