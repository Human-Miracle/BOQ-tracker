// Stages, checklists, issues found in the bills, and costs the bills leave out.
// Step ids are saved with people's ticks: never reuse or renumber them.
const HOMES={A:3,B:4}, KIND={A:'4-bed',B:'5-bed'};
const SECTIONS={0:'Preliminaries',1:'Foundation',2:'Columns and beams',3:'Upper floors',4:'Staircases',5:'Roof',6:'Walls',7:'Doors',8:'Windows',9:'Wall finishes',10:'Floor finishes',11:'Ceilings',12:'Painting',13:'Plumbing, water and cooling',14:'Electrical',15:'Drainage',99:'Contingency'};
const STAGES=[
{id:'s1',n:'Site setup',e:[0],about:'Get the site, the paperwork and the team ready before any digging.',
 do:[['a','Confirm the building plan approval and land papers are in order'],['b','Do a soil test, and have the structural engineer confirm the foundation design'],['c','Agree the contract, payment stages and finish date in writing. The bills leave the completion period blank'],['d','Set up site storage, water, power, security and a toilet'],['e','Mark out the building position with a surveyor']],
 ck:[['x','Approved drawings are kept on site'],['y','Building lines and setbacks are measured and agreed']]},
{id:'s2',n:'Foundation',e:[1],about:'Everything from clearing the bush up to the ground floor slab.',
 do:[['a','Clear the site and strip the topsoil'],['b','Dig the column pits and foundation trenches'],['c','Pour the blinding, then fix the steel for the column bases'],['d','Pour the column bases and foundation strips'],['e','Build the foundation blockwork and fill it with concrete'],['f','Backfill, then add laterite and hardcore in compacted layers'],['g','Apply the anti-termite treatment and lay the damp-proof sheet'],['h','Put in any pipes that pass under the floor'],['i','Lay the BRC mesh and pour the ground floor slab']],
 ck:[['w','Engineer has inspected the dug ground before concrete'],['x','Engineer has checked the steel before each pour'],['y','Concrete test cubes were taken'],['z','Slab was kept wet for at least 7 days']]},
{id:'s3',n:'Columns, floors and stairs',e:[2,3,4],about:'The concrete skeleton that carries the building. This is the most expensive stage, and steel is most of it.',
 do:[['a','Fix the steel and formwork for the ground floor columns, then pour'],['b','Build the formwork for beams, slab and stairs'],['c','Fix the beam, slab and stair steel'],['d','Lay electrical conduits and pipe sleeves in the slab'],['e','Pour the beams, slab and stairs together'],['f','Repeat for each upper floor'],['g','Plaster, screed and tile the stairs, and fit the handrail. Leave this until the finishes stage']],
 ck:[['w','Steel sizes and spacing match the structural drawings'],['x','Engineer signed off before each pour'],['y','Concrete test cubes passed'],['z','Formwork supports stayed up until the engineer said to remove them']]},
{id:'s4',n:'Block walls',e:[6],about:'Outside and inside walls, with the lintels over doors and windows. Walls usually go up floor by floor, along with the frame.',
 do:[['a','Test a few blocks for strength before buying in bulk'],['b','Set out rooms, doors and windows on the slab'],['c','Build the walls in stretcher bond, filling every joint'],['d','Cast the lintels over openings'],['e','Leave openings for pipes, air conditioners and extractor fans']],
 ck:[['x','Walls are straight, level and plumb'],['y','Every door and window opening matches the size ordered']]},
{id:'s5',n:'Roof',e:[5],about:'Roof beams, timber, aluminium sheets, parapet walls and rainwater pipes.',
 do:[['a','Cast the roof beams'],['b','Build the parapet walls and fit the coping'],['c','Treat the timber, then fix wall plates, rafters, struts and purlins'],['d','Fix the aluminium sheets and flashing'],['e','Waterproof the gutters and fit the rainwater pipes'],['f','Plaster the parapet walls']],
 ck:[['x','Sheet thickness measured on delivery (the bill says 0.55mm)'],['y','No leaks after heavy rain or a hose test']]},
{id:'s6',n:'Plumbing, electrical and drainage',e:[13,14,15],about:'This stage happens in two parts. Pipes and cables go in before plastering. Fittings go in after tiling and painting.',
 do:[['a','Survey and drill the borehole early, since the site needs water'],['b','First part: chase the walls and lay water and waste pipes'],['c','First part: lay conduits, boxes and cables'],['d','Pressure test the pipes before plastering covers them'],['e','Build the manholes, septic tank and soakaway'],['f','Put up the tank stand and water tank'],['g','Second part: fit toilets, basins, sinks and taps'],['h','Second part: fit lights, switches, sockets and distribution boards'],['i','Second part: fit air conditioners, extractor fans and fire alarms'],['j','Test and commission everything']],
 ck:[['w','Photos taken of all pipes and cables before plastering'],['x','Water pipes held pressure with no leaks'],['y','Earthing was tested'],['z','Septic tank and soakaway are well away from the borehole']]},
{id:'s7',n:'Doors and windows',e:[7,8],about:'Aluminium windows and entrance doors, inside doors and burglary proofing.',
 do:[['a','Measure every opening on site before ordering'],['b','Fix the burglary proofing before plastering'],['c','Fit the door frames'],['d','Fit the windows after plastering'],['e','Hang the doors after tiling, and protect them from paint']],
 ck:[['x','Windows open, lock and keep water out'],['y','Doors close without rubbing on the tiles']]},
{id:'s8',n:'Plaster, tiles and ceilings',e:[9,10,11],about:'The surfaces people will see and touch. Start only when the first part of plumbing and electrical is tested.',
 do:[['a','Plaster inside walls, columns, beams and slab undersides'],['b','Plaster outside and add the mouldings'],['c','Waterproof the bathroom floors'],['d','Screed the walls and floors that will be tiled'],['e','Fix the ceiling supports and gypsum ceiling'],['f','Tile the bathroom and kitchen walls'],['g','Tile the floors and skirting']],
 ck:[['x','Bathrooms held standing water for 24 hours with no leak'],['y','No tiles sound hollow when tapped'],['z','Spare tiles were kept for repairs']]},
{id:'s9',n:'Painting',e:[12],about:'The last big job before handover. Plaster must be fully dry first.',
 do:[['a','Let the plaster dry fully, then fill and sand it'],['b','Prime all surfaces'],['c','Paint inside with two coats of emulsion'],['d','Paint outside with textured paint'],['e','Touch up after the fittings go in'],['f','Walk through every home and list what needs fixing']],
 ck:[['x','No damp patches or flaking paint'],['y','Every item on the fix list is closed']]},
{id:'s10',n:'Contingency',e:[99],about:'Money set aside for surprises. Record spending here only when a cost truly belongs nowhere else.',do:[],ck:[]},
{id:'s11',n:'Costs outside the bills',e:[],about:'Land, fees, kitchens, outside works and anything else the two bills leave out.',do:[],ck:[]}
];
// ch: [item, block, {q,r}] is what changes when the correction is accepted.
const ISSUES=[
{id:'i1',t:'Decorative lights may have an extra zero',b:'B',s:'s6',w:'Block B prices them at ₦400,000 each. Block A prices the same light at ₦40,000.',fix:'Use ₦40,000 each',ch:[['e14-3','B',{r:40000}]]},
{id:'i2',t:'Too many fire alarm panels',b:'B',s:'s6',w:'Block B has 12 panels for 4 homes. Block A has 3 panels for 3 homes.',fix:'Use 4 panels, one per home',ch:[['e14-28','B',{q:4}]]},
{id:'i3',t:'Fire extinguishers have no price',b:'B',s:'s6',w:'Block B lists 12 extinguishers but leaves the price empty, so the total misses them.',fix:'Use Block A’s price of ₦80,000 each',ch:[['e13-78','B',{r:80000}]]},
{id:'i4',t:'Not enough toilets and basins',b:'B',s:'s6',w:'Block B has 15 toilets, basins and spray sets, the same as the smaller Block A. But it has 24 small doors, 24 small windows and 24 extractor fans, which suggests 24 toilets.',fix:'Use 24 of each. Check this against the drawings',ch:[['e13-1','B',{q:24}],['e13-2','B',{q:24}],['e13-3','B',{q:24}]]},
{id:'i5',t:'Lighting wiring looks too low',b:'B',s:'s6',w:'Block B wires 16 lighting points for 227 light fittings. Block A wires 68 points for 118 fittings.',fix:'Use 131 points, the same ratio as Block A. This is an estimate',ch:[['e14-11','B',{q:131}]]},
{id:'i6',t:'Roof beams have almost no steel',b:'both',s:'s5',w:'Each block has under 40kg of steel for 11m³ of roof beam concrete. The other beams in these bills use far more per m³.',fix:'Use about 120kg per m³. This is an estimate, so ask your engineer for the real figure',ch:[['e5-4','A',{q:1302}],['e5-4','B',{q:1303}]]},
{id:'i7',t:'Stair finishes may be counted twice',b:'both',s:'s8',w:'Screed and tiles for stair treads and risers appear under Staircases and again under Floor Finishes.',fix:'Remove the second set. First check that it is not for the entrance steps',ch:['e10-2','e10-3','e10-6','e10-7'].flatMap(i=>[[i,'A',{q:0}],[i,'B',{q:0}]])},
{id:'i8',t:'Contingency is very small',b:'both',s:'s10',w:'₦3m is about 0.4% of the project. Building projects usually keep 5 to 10%, because prices and site conditions change.',fix:'Raise it to 5% of the building cost in each bill',ch:[['e99-1','A',{r:13377000}],['e99-1','B',{r:24603000}]]},
{id:'i9',t:'Prices may be out of date',b:'both',s:'s3',w:'The bills are dated 2025. Get fresh quotes for steel, cement, blocks and roofing first, since they move the total most. You can change any price on its stage page.'},
{id:'i10',t:'Preliminaries look low',b:'both',s:'s1',w:'₦2m per block must cover site setup, security, water, power, insurance and supervision for the whole job. Ask what it includes.'},
{id:'i11',t:'Socket wiring looks low',b:'both',s:'s6',w:'Block A wires 30 points for 87 sockets, and Block B wires 36 points for 176. Ask whether one point covers several sockets.'},
{id:'i12',t:'Water tanks may be too small',b:'both',s:'s6',w:'Each block gets one 2,500 litre tank, shared by 3 homes in Block A and 4 homes in Block B. Ask your plumber whether that is enough.'},
{id:'i13',t:'Door stops have a broken formula',b:'both',s:'s7',w:'A hidden line for brass door stops at ₦6,500 each shows an error in both files, so it is not in the totals. It is a small cost.'}
];
const MISSING=[
['land','Land','Purchase price, or its value today if you already own it'],
['legal','Land papers and survey','Survey plan, title documents and legal fees'],
['permit','Building approval','Planning permit and local government charges'],
['fees','Professional fees','Architect, engineers, quantity surveyor and site supervision'],
['kitchen','Kitchen cabinets and worktops','Not in either bill'],
['wardrobe','Wardrobes','Not in either bill'],
['fence','Fence, gate and security post','Not in either bill'],
['paving','Paving, landscaping and outside lights','Not in either bill'],
['power','Generator, inverter or transformer','The bills only allow for a mains connection'],
['finance','Loan interest and bank charges','Skip this if you are not borrowing'],
['tax','Taxes','Ask your accountant which ones apply']
];
