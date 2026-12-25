// Current Abuja prices, and how much of each thing one unit of work uses.
// Most prices: Buildocrat Rate Book (Abuja), as at the date below. Sources disagree, so ranges are shown.
// Line keys are saved with people's ticks: never reuse or rename them.
const PRICED='2026-12-18', RB='https://rates.buildocrat.store/', MARKUP=.335;
// key:[name, unit, price, low, high, source page, note]. Materials are supply only; "fit" ones are supplied and fitted or a service.
const PX={
 cement:['Cement, 50kg bags','bag',13000,12700,15000,'prices/cement/'],
 sand:['Sharp sand','t',9000,7075,14151,'prices/sand/','A 20 tonne tipper is about ₦180,000'],
 plsand:['Plaster sand','t',9500,9434,11006,'prices/sand/','A 20 tonne tipper is about ₦190,000'],
 granite:['Granite stones, 3/4 inch','t',19000,16546,23440,'prices/granite/','A 30 tonne load is about ₦570,000'],
 block9:['9-inch blocks','block',1100,650,1250,'prices/blocks/','₦1,100 is the figure you gave. The rate book average is ₦850'],
 rb10:['10mm steel bars, 12m long','bar',8144,7404,8885,'prices/iron-rods/'],
 rb12:['12mm steel bars, 12m long','bar',11189,10123,12254,'prices/iron-rods/'],
 rb16:['16mm steel bars, 12m long','bar',19883,17989,21776,'prices/iron-rods/'],
 brc:['BRC steel mesh A142','m2',4933,0,0,'rates/'],
 formf:['Formwork boards and nails, for the foundation','m2',2811,0,0,'rates/','Allows for using boards more than once'],
 form:['Formwork boards, props and nails','m2',5000,0,0,'rates/','Allows for using boards more than once'],
 forms:['Formwork boards for the stairs','m2',7244,0,0,'rates/'],
 hard:['Hardcore stone','t',11000,8800,13200,'prices/granite/'],
 later:['Laterite filling','t',4250,3400,5100,'prices/sand/','A 20 tonne tipper is about ₦85,000'],
 dpm:['Damp-proof polythene sheet','m2',333,0,0,'rates/'],
 termite:['Anti-termite chemical','m2',683,0,0,'rates/'],
 tim6:['2x6 roofing wood, 12ft lengths','length',4000,3520,4480,'prices/timber/'],
 tim3:['2x3 roofing wood, 12ft lengths','length',2500,2000,3000,'prices/timber/'],
 treat:['Roof nails and wood preservative','m2',870,0,0,'rates/'],
 sheet:['Longspan aluminium, 0.55mm full thickness','m2',13200,0,0,'rates/','Thinner “market” 0.55mm is about ₦7,300. Ask for the thickness to be measured'],
 ridge:['Ridge caps, flashing and roofing nails','m2',743,0,0,'rates/'],
 wtile:['Wall tiles','m2',5500,4400,6600,'prices/tiles/'],
 ftile:['Floor tiles, 400x400mm','m2',5500,4400,6600,'prices/tiles/','600x600mm mid-range tiles are about ₦8,500'],
 adh:['Tile adhesive, 20kg bags','bag',6000,0,0,'rates/'],
 grout:['Tile grout','kg',1500,0,0,'rates/'],
 gyp:['Gypsum boards, 2x2 wood frame and POP','m2',7408,0,0,'rates/','Priced for standard board. Moisture-resistant board costs more'],
 putty:['Wall putty, 20kg bags','bag',17000,0,0,'rates/'],
 emul:['Emulsion paint, 20 litre buckets','bucket',50000,45000,55000,'prices/paint/'],
 text:['Textured wall coating, 25kg','bucket',45000,0,0,'rates/'],
 weather:['Weathershield paint, 20 litre buckets','bucket',95000,83600,106400,'prices/paint/'],
 wc:['Toilets, economy set','nr',82980,70000,350000,'rates/','A mid-range set is about ₦133,000'],
 basin:['Wash hand basins with pedestal and mixer tap','nr',93978,0,0,'rates/'],
 sink:['Double bowl kitchen sinks','nr',87000,0,0,'','Bill price kept. A single bowl with mixer is about ₦80,000'],
 tank3:['Water tank, 3,000 litres','nr',320000,281600,358400,'prices/water-tanks/','The nearest size above the 2,500 litres in the bill'],
 stand:['Steel tank stand, 6m high','nr',350000,200000,600000,'rates/'],
 ac:['Air conditioners, 1.5HP inverter','nr',464125,398000,660000,'rates/'],
 cfan:['Ceiling fans with regulators','nr',45000,0,0,'rates/'],
 ext9:['Fire extinguishers, 9kg','nr',33000,26400,39600,'prices/fire-safety/'],
 wirel:['Cable, conduit and boxes for light points','point',13900,0,0,'rates/'],
 wires:['Cable, conduit and boxes for sockets','point',23600,0,0,'rates/'],
 wirea:['Cable, conduit and boxes for 20A outlets','point',43000,0,0,'rates/'],
 cable25:['Main supply cable, 4x25mm²','m',24720,0,0,'rates/'],
 manhole:['Manhole materials','nr',89381,0,0,'rates/'],
 drain:['Underground drain pipe, 110mm','m',4077,0,0,'rates/'],
 alud:['Aluminium entrance doors, 1200x2400mm','nr',316800,0,0,'prices/doors-windows/','₦110,000 per m²'],
 door:['Inside doors with frame, lock and hinges','nr',141339,0,0,'prices/doors-windows/','Flush doors. A hardwood panel door is about ₦310,000'],
 win:['Aluminium casement windows with glass and net','m2',95268,75000,120000,'prices/doors-windows/'],
 // services
 septic:['Septic tank (10m³) and soakaway, built complete','nr',2378884,850000,2400000,'rates/','Sized for 3 or 4 homes. One guide gives ₦0.85m to ₦1.85m for a single home'],
 // site setup
 dozer:['Clear and level the ground: bulldozer with diesel and driver','day',662180,300000,800000,'plant/','You suggested ₦200,000. That may be enough if the ground is already fairly flat'],
 haul:['Bring the machine to site and take it back','sum',150000,0,0,'*'],
 setout:['Mark out the buildings: surveyor and two helpers','day',65237,0,0,'rates/'],
 soil:['Soil test with a report','nr',150000,0,0,'https://jiji.ng/jabi/building-and-trades-services/foundation-soil-test-before-construction-abuja-iqFZwF8bWnjuAGlA3jtHJLkF.html','Advertised price in Abuja'],
 gate:['Temporary double gate','nr',350000,0,0,'https://www.skillland.ng/cost-guides/cost-of-building-a-fence-in-nigeria-2026-block-fence-gates-and-security-features'],
 bsurvey:['Borehole: water survey','nr',100000,50000,200000,'rates/'],
 bdrill:['Borehole: drilling through rock','m',22000,0,0,'rates/','120m deep. The real depth depends on the survey'],
 bcase:['Borehole: casing pipes, 5.8m','length',18000,0,0,'rates/'],
 bpump:['Borehole: 1.5HP submersible pump','nr',380000,0,0,'rates/'],
 tank2:['Water storage tanks, 2,000 litres','nr',260000,230000,290000,'prices/water-tanks/'],
 store:['Site store and small office','sum',500000,0,0,'*'],
 toilet:['Site toilet','sum',200000,0,0,'*'],
 gen:['Petrol generator, 5.5kVA','nr',480000,299077,664615,'prices/generators/'],
 fuel:['Fuel for the generator','month',100000,0,0,'*','Allows 12 months'],
 guard:['Security guards','month',80000,60000,100000,'https://www.profolio.ng/security-officer/salary-guide','Two guards for 12 months'],
 safety:['Signboard, helmets, boots and first aid','sum',250000,0,0,'*'],
 insure:['Insurance for the building work','sum',2300000,0,0,'*','About 0.3% of the bill total. Ask an insurer for a quote'],
};
const FIT=new Set(['septic','dozer','haul','setout','soil','bsurvey','bdrill','store','toilet','fuel','guard','safety','insure']);
// Labour and machines, per unit: [name, unit, rate]. Rates include feeding, transport and idle time.
const LAB={
 clear:['Clear bush, grass and roots by hand','m2',172],strip:['Strip and keep the topsoil, by machine','m2',385],dig:['Dig pits and trenches by hand','m3',4585],
 cart:['Load and cart away soil','m3',8418],back:['Backfill and compact','m3',2864],fill:['Spread and compact hardcore and laterite','m3',3860],lay:['Lay polythene, mesh and termite treatment','m2',110],
 pourf:['Mix, pour and vibrate concrete, with mixer and water','m3',18420],pour:['Mix, pour and vibrate concrete, with mixer and water','m3',26490],
 steel:['Cut, bend and fix steel, with binding wire','kg',115],carpf:['Carpenters for foundation formwork','m2',3700],carp:['Carpenters for formwork','m2',5600],carps:['Carpenters for stair formwork','m2',8680],
 blockf:['Lay and fill foundation blocks','m2',2920],blockl:['Lay blocks','m2',1705],plas:['Plasterers, inside','m2',1806],plasx:['Plasterers, outside','m2',2260],screed:['Lay floor screed','m2',1353],
 tilew:['Fix wall tiles','m2',2497],tilef:['Lay floor tiles','m2',1884],ceil:['Fit gypsum ceilings','m2',1531],paint:['Painters, inside','m2',774],paintx:['Painters, outside','m2',1240],
 roofw:['Carpenters for the roof frame','m2',2686],roofs:['Fix roofing sheets','m2',1015],san:['Plumber to fix toilets, basins and sinks','nr',9200],tankl:['Connect the water tank','nr',53500],
 acl:['Install air conditioners','nr',21942],fanl:['Fix ceiling fans','nr',4912],pointl:['Electrician for light points','point',4667],points:['Electrician for sockets','point',5649],pointa:['Electrician for 20A outlets','point',7287],
 cablel:['Lay the main cable','m',1719],manl:['Build manholes','nr',22598],drainl:['Dig for and lay drain pipes','m',2500],doorl:['Hang doors','nr',12281],alul:['Fit entrance doors','nr',2123],winl:['Fit windows','m2',737],
 fence:['Dig, lay blocks and cast pillars for the fence','m',9100],borel:['Borehole: plumber, electrician and cable','sum',122150],
};
// Work types: materials used per unit (waste included), then labour per unit.
const C15={cement:6.592,sand:.756,granite:1.386}, C25={cement:8.343,sand:.724,granite:1.323};
const JOB={
 clear:[{},{clear:1}],strip:[{},{strip:1}],dig:[{},{dig:1}],cart:[{},{cart:1}],back:[{},{back:1}],
 termite:[{termite:1},{lay:1}],dpm:[{dpm:1},{lay:1}],brc:[{brc:1},{lay:1}],hard:[{hard:2.03},{fill:1}],later:[{later:2.33},{fill:1}],
 c10:[{cement:4.532,sand:.799,granite:1.46},{pourf:1}],c15f:[C15,{pourf:1}],c25f:[C25,{pourf:1}],c25:[C25,{pour:1}],
 r10:[{rb10:1.05/7.404},{steel:1}],r12:[{rb12:1.05/10.656},{steel:1}],r16:[{rb16:1.05/18.936},{steel:1}],
 formf:[{formf:1},{carpf:1}],form:[{form:1},{carp:1}],forms:[{forms:1},{carps:1}],
 wallf:[{block9:10.5,cement:.546,sand:.098,granite:.083},{blockf:1}],wall:[{block9:10.5,cement:.15,sand:.053},{blockl:1}],
 plas:[{cement:.097,plsand:.0335},{plas:1}],plasx:[{cement:.181,sand:.042},{plasx:1}],screed:[{cement:.377,sand:.066},{screed:1}],
 wtile:[{wtile:1.1,adh:.2625,grout:.33},{tilew:1}],ftile:[{ftile:1.08,adh:.231,grout:.385},{tilef:1}],
 gyp:[{gyp:1},{ceil:1}],emul:[{putty:.105,emul:.013125},{paint:1}],text:[{text:.063,weather:.0105},{paintx:1}],
 t6:[{tim6:1.1/3.66},{}],t3:[{tim3:1.1/3.66},{}],sheet:[{sheet:1.12,ridge:1,treat:1},{roofw:1,roofs:1}],
 wc:[{wc:1},{san:1}],basin:[{basin:1},{san:1}],sink:[{sink:1},{san:1}],tank:[{tank3:1,stand:1},{tankl:1}],ac:[{ac:1},{acl:1}],cfan:[{cfan:1},{fanl:1}],ext:[{ext9:1},{}],
 wirel:[{wirel:1},{pointl:1}],wires:[{wires:1},{points:1}],wirea:[{wirea:1},{pointa:1}],cable:[{cable25:1},{cablel:1}],
 septic:[{septic:1},{}],man:[{manhole:1},{manl:1}],drain:[{drain:1},{drainl:1}],
 alud:[{alud:1},{alul:1}],door:[{door:1},{doorl:1}],win:[{win:1},{winl:1}],
};
// Bill lines with no current price found stay at the bill's own amount, grouped under these names.
const KEPT={allow:'Extra foundation works',rail:'Steel handrails',coping:'Concrete coping on the parapets',gutter:'Roof gutter screed, tiles and flashing',rain:'Rainwater pipes',
 san:'Toilet sprays and accessories',water:'Water pipes, valves and fittings',waste:'Waste pipes and fittings',vent:'Extractor fans and air conditioner pipes',light:'Light fittings',switch:'Switches, sockets and outlets',
 data:'Data and television points',fire:'Fire alarm',db:'Distribution boards and breakers',earth:'Earthing and lightning protection',emisc:'Mains connection, sleeves and testing',bars:'Burglary proofing',mould:'Decorative moulding outside'};
// Which work type each bill line is: [job, how many units per bill unit]. A dash means it is counted elsewhere.
const MAP={};
const map=(sec,s)=>{for(const p of s.split(' ')){const [r,j,f]=p.split(':'),[a,b]=r.split('-');for(let i=+a;i<=+(b||a);i++)MAP[`e${sec}-${i}`]=[j,+(f||1)]}};
map(1,'1:clear 2:strip 3-4:dig 5:cart 6:back 7:termite 8:hard 9:later 10:dpm 11:c10 12-14:c15f 15-16:c25f 17:r10 18:r12 19:r16 20:brc 21-22:formf:.25 23:formf 24:formf:.25 25:wallf 26:=allow');
map(2,'1-2:c25 3:r10 4:r16 5-6:form');
map(3,'1:c25 2:r12 3:form:.25 4:form');
map(4,'1-2:c25 3:r10 4:r12 5:r16 6-7:forms 8-10:forms:.25 11:forms 12-15:plas 16:screed 17:screed:.5 18:screed:.3 19:ftile 20:ftile:.36 21:ftile:.18 22:=rail');
map(5,'1:=coping 2:c25 3:r10 4:r12 5:form 6-9:t6 10:t3 11:sheet 12:=gutter 13:wall 14:plasx 15-18:=gutter 19-22:=rain');
map(6,'1:c25 2:r10 3:r12 4:form 5:wall');
map(7,'1:alud 2-4:door');
map(8,'1:win:1.35 2:win:.9 3:win:.45 4-6:=bars');
map(9,'1-2:plas 3-4:plasx 5-6:plas 7:=mould 8-9:plas 10-11:wtile');
map(10,'1-2:screed 3:screed:.4 4:screed:.15 5-6:ftile 7:ftile:.4 8:ftile:.15');
map(11,'1:plas 2:gyp 3:-');
map(12,'1:emul 2-5:text 6:emul');
map(13,'1:wc 2:basin 3:=san 4:sink 5:=san 6-50:=water 51-70:=waste 71:tank 72:=water 73:- 74:ac 75-77:=vent 78:ext');
map(14,'1-4:=light 5:=switch 6:cfan 7-10:=switch 11:wirel 12-15:=switch 16:wires 17:wirea 18-22:=data 23-30:=fire 31-32:=db 33-35:=earth 36:cable 37-43:=emisc');
map(15,'1:man 2:septic 3:- 4:drain');
// Site setup is one lump sum in the bills, so its lines are written out here, for the whole site.
// The borehole replaces the one the bills price in each block.
const FENCE=175, BORE='e13-73', BAR12=.79;
const SITE=F=>[['dozer',1],['haul',1],['setout',3],['soil',2],['block9',25.2*F],['cement',1.62*F],['sand',.27*F],['granite',.2625*F],['rb12',BAR12*F],['l_fence',F],['gate',1],
 ['bsurvey',1],['bdrill',120],['bcase',22],['bpump',1],['l_borel',1],['tank2',2],['stand',1],['store',1],['toilet',1],['gen',1],['fuel',12],['guard',24],['ext9',2],['safety',1],['insure',1]];
const SITEN={block9:'Blocks for the fence',cement:'Cement for the fence, 50kg bags',sand:'Sharp sand for the fence',granite:'Concrete stones for the fence',rb12:'Steel for the fence pillars, 12mm bars',stand:'Steel tank stand, 6m high'};
const SURPRISE=.05;
const CNOTE={s1:'The fence is the biggest cost here. It is priced 2.4m high and not plastered. One borehole serves both blocks, and replaces the two priced under Plumbing.',s3:'The bills price steel at ₦2,500 per kg, fixed. Today it costs about ₦1,250 per kg, fixed, and that is most of the difference.',
 s5:'Priced with full-thickness 0.55mm aluminium.',s6:'The borehole is now under Site setup. The bills price each tank and stand at ₦2.75m, far above today’s price for that size, so ask what else that covers.',
 s9:'Includes wall putty to smooth the walls before painting. The bills only mention paint, so ask whether they allow for it.',
 s10:'Set at 5% of all the other stages. Builders often keep 5% to 10% for surprises, but the bills only allow ₦3m.'};
