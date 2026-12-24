const fs=require('fs'),vm=require('vm');const c=vm.createContext({console});
vm.runInContext(['server/boq.js','server/content.js','public/calc.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+`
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
console.log(p.rec,R.price('B').rec);for(const m of materials(R,STAGES.map(s=>s.id)))console.log(m.g,m.n,m.q.A,m.q.B,m.u,m.c,m.h?m.h(m.q.A+m.q.B):'');
console.log(ok,'checks passed');`,c);
