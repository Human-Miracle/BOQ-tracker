const fs=require('fs'),vm=require('vm');const c=vm.createContext({console,process});
vm.runInContext(['server/boq.js','server/content.js','server/costs.js','public/calc.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+`
const E=()=>({spends:{},extras:{},prices:{},ticks:{},issues:{},settings:{}});
let ok=0;const eq=(n,a,b)=>{if(Math.abs(a-b)>.01)throw Error(n+': '+a+' != '+b);ok++};
let D=E(),R=calc(D);
eq('A',R.roll(['A']).bill,271041739);eq('B',R.roll(['B']).bill,495563965);eq('exp',R.roll(BL).exp,766605704);
eq('items',BOQ.length,250);
D.spends={a:{block:'A',stage:'s2',amount:40e6}};R=calc(D);eq('over',R.S.s2.A.exp,40e6);
D.spends={a:{block:'both',stage:'s2',amount:10e6}};R=calc(D);eq('split',R.S.s2.A.spent+R.S.s2.B.spent,10e6);eq('expected unchanged',R.roll(BL).exp,766605704);
D=E();D.spends={a:{block:'A',stage:'s2',item:'e1-1',amount:469600}};R=calc(D);eq('item over raises forecast',R.roll(BL).exp,766605704+100000);
D.ticks={'s2-done-A':{on:true}};R=calc(D);eq('done uses spent',R.S.s2.A.exp,469600);
D=E();D.ticks={'s2-done-A':{on:true}};eq('done w/o spend keeps plan',calc(D).S.s2.A.exp,32919069);
D=E();D.extras={l:{name:'Land',stage:'s11',block:'both',amount:70e6}};D.settings={main:{share:'home'}};R=calc(D);eq('land home',R.S.s11.A.plan,30e6);
D=E();D.prices={'e2-3-A':{r:3000}};eq('price',calc(D).roll(BL).plan,766605704+2271*500);
R=calc(E());let p=R.price('A');eq('rec',p.rec,near(271041739/3/.7,5e5));eq('margin',p.recGain,p.rec*.95-271041739/3);
for(const i of ISSUES)if(i.ch){for(const [it] of i.ch)if(!ITEM[it])throw Error(i.id);console.log(i.id,i.t,effect(i,E()),i.ch.map(c=>ITEM[c[0]].n)[0])}
eq('i1',effect(ISSUES[0],E()),-6480000);eq('i7',effect(ISSUES[6],E()),-3640560);
D=E();const st=()=>calc(D).S.s2.A.state,is=(n,x)=>{if(st()!==x)throw Error(n+': '+st());ok++},mv=(to,t)=>{for(const [k,v] of Object.entries(moveTo(D,'s2','A',to,t)))v?D.ticks[k]=v:delete D.ticks[k]};
is('new','todo');D.spends={a:{block:'A',stage:'s2',amount:5}};is('payment starts it','doing');mv('todo',1);is('moved back','todo');mv('doing',2);is('started','doing');mv('done',9);is('finished','done');
if(calc(D).S.s2.A.started!==2||calc(D).S.s2.A.finished!==9)throw Error('dates');mv('doing',12);is('reopened','doing');eq('start date kept',calc(D).S.s2.A.started,2);
D=E();D.land={a:{amount:60e6,budget:60e6,cat:'Land'},b:{amount:1e6,budget:4e6,cat:'Legal'},c:{amount:9e6,budget:9e6,cat:'Travel',out:true}};R=calc(D);
eq('land paid',R.land.paid,61e6);eq('land left',R.land.left,3e6);eq('land full',R.land.full,64e6);eq('land not counted',R.land.out,9e6);eq('land leaves the bills alone',R.roll(BL).exp,766605704);
eq('land per home',R.landHome('A'),64e6/7);eq('same for both',R.landHome('B'),64e6/7);eq('in home cost',R.price('A').cost,271041739/3+64e6/7);
D.settings={main:{landShare:'cost'}};R=calc(D);eq('land all shared out',R.landHome('A')*3+R.landHome('B')*4,64e6);D.settings={main:{landOff:true}};eq('land left out of price',calc(D).price('A').cost,271041739/3);R=calc(E());
// Cost breakdowns
for(const i of BOQ)if(i.e&&i.e!==99){const m=MAP[i.id];if(!m||(m[0][0]==='='?!KEPT[m[0].slice(1)]:m[0]!=='-'&&!JOB[m[0]]))throw Error('no job for '+i.id)}
for(const [k,[m,l]] of Object.entries(JOB)){for(const x in m)if(!PX[x])throw Error(k+x);for(const x in l)if(!LAB[x])throw Error(k+x)}
D=E();D.costs={};R=calc(D);eq('nothing changes until approved',R.roll(BL).plan,766605704);
const c2=R.C.s2.tot;D.costs={'ok-s2':{...c2}};R=calc(D);eq('approved is the plan',R.S.s2.A.plan+R.S.s2.B.plan,c2.A+c2.B);eq('bill stays',R.S.s2.A.bill,32919069);
D.costs['p-cement']={r:14000};R=calc(D);if(!R.C.s2.stale)throw Error('stale');eq('plan waits for approval',R.S.s2.A.plan,c2.A);
eq('price reaches every stage',R.C.s4.lines.find(l=>l.id==='cement').r,14000);
const c1=calc(E()).C.s1;D=E();D.costs={'ok-s1':{...c1.tot,bore:true}};R=calc(D);eq('borehole counted once',R.roll(BL).plan,766605704-4e6-3.4e6+c1.tot.A+c1.tot.B);
const c6=R.C.s6.tot;D.costs={'ok-s6':{...c6}};eq('borehole kept if only plumbing is approved',calc(D).S.s6.A.plan,c6.A+1.7e6);
D=E();D.costs={'c-1':{stage:'s2',name:'Test',A:2,B:0,r:500,b:'A'}};eq('own line',calc(D).C.s2.tot.A,c2.A+1000);
D.costs['ok-s2']={...calc(D).C.s2.tot};D.spends={a:{stage:'s2',block:'A',item:'c:x1',amount:1500}};eq('over on a line',calc(D).S.s2.A.over,500);
D.settings={main:{via:'contractor'}};R=calc(D);if(!(R.C.s2.tot.A>c2.A*1.3))throw Error('fee');
// Items people add
D=E();D.costs={'c-w':{stage:'s7',name:'Woodwork',b:'both',one:true,A:5e4,B:5e4,r:1,u:'sum',at:5}};R=calc(D);eq('item counts at once',R.roll(BL).plan,766605704+1e5);
const wl=R.C.s7.lines.find(l=>l.own);eq('counted once',wl.a.A+wl.a.B,1e5);if(boxes(R.C,'s7','A').filter(l=>l.own).length!==1)throw Error('box');
D.spends={a:{stage:'s7',block:'A',item:'c:xw',amount:1e5}};R=calc(D);eq('paying a shared item is not over',R.S.s7.A.over+R.S.s7.B.over,0);
D.spends.a.amount=13e4;R=calc(D);eq('over on a shared item',R.S.s7.A.over+R.S.s7.B.over,3e4);
D=E();D.costs={'ok-s7':{...calc(E()).C.s7.tot,at:9}};const p7=calc(D).roll(BL).plan;D.costs['c-w']={stage:'s7',name:'W',b:'A',A:1e5,B:0,r:1,u:'sum',at:10};R=calc(D);eq('added after approval',R.roll(BL).plan,p7+1e5);if(R.C.s7.stale)throw Error('item undid approval');
D.costs['ok-s7']={...R.C.s7.tot,own:R.C.s7.own,at:11};eq('approved with it, once',calc(D).roll(BL).plan,p7+1e5);D.costs['c-w'].A=2e5;R=calc(D);eq('edited later',R.roll(BL).plan,p7+2e5);if(R.C.s7.stale)throw Error('stale');delete D.costs['c-w'];R=calc(D);eq('deleted later',R.roll(BL).plan,p7);if(R.C.s7.stale)throw Error('stale 2');
D=E();const t7=calc(D).C.s7.tot;D.costs={'ok-s7':{...t7,keep:true,at:1},'c-w':{stage:'s7',name:'W',b:'B',A:0,B:1e5,r:1,at:2}};R=calc(D);eq('added when keeping the bill',R.roll(BL).plan,766605704+1e5);if(!R.C.s7.keep)throw Error('keep');
R=calc({...E(),costs:{}});for(const s of STAGES){const c=R.C[s.id];if(c){console.log(s.id,s.n,((R.S[s.id].A.bill+R.S[s.id].B.bill)/1e6).toFixed(2),'->',((c.tot.A+c.tot.B)/1e6).toFixed(2),c.lines.length);if(process.argv[2])for(const l of c.lines)console.log('   ',l.id,l.n,l.q.A,l.q.B,l.u,l.r,Math.round(l.a.A+l.a.B))}}
console.log(p.rec,R.price('B').rec);for(const m of materials(R,STAGES.map(s=>s.id)))console.log(m.g,m.n,m.q.A,m.q.B,m.u,m.c,m.h?m.h(m.q.A+m.q.B):'');
console.log(ok,'checks passed');`,c);
