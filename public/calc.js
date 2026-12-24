// All the money rules. No page code here, so it can be tested on its own.
const BL=['A','B'], ITEM=Object.fromEntries(BOQ.map(i=>[i.id,i])), STAGE=Object.fromEntries(STAGES.map(s=>[s.id,s]));
const stageOf=Object.fromEntries(STAGES.flatMap(s=>s.e.map(e=>[e,s.id])));
const itemsOf=Object.fromEntries(STAGES.map(s=>[s.id,BOQ.filter(i=>s.e.includes(i.e))]));
const sum=(a,f=x=>x)=>a.reduce((t,x)=>t+f(x),0);
const near=(x,n)=>Math.ceil(x/n-1e-9)*n;
// D: {spends,extras,prices,ticks,issues,settings}, each {id:doc}
function calc(D){
  const set={profit:25,selling:5,share:'cost',...(D.settings.main||{})};
  const fixed={};
  for(const i of ISSUES) if(D.issues[i.id]?.state==='accepted') for(const [it,b,c] of i.ch||[]) fixed[it+'-'+b]={...fixed[it+'-'+b],...c};
  const line=(it,b)=>{
    const [q,r,a]=it[b], o={...fixed[it.id+'-'+b],...D.prices[it.id+'-'+b]};
    const changed=(o.q!=null&&o.q!==q)||(o.r!=null&&o.r!==r);
    const nq=o.q??q,nr=o.r??r;
    return {q:nq,r:nr,bill:a,plan:changed?nq*nr:a,changed};
  };
  const L={}; for(const it of BOQ) L[it.id]={A:line(it,'A'),B:line(it,'B')};
  const billTot={A:sum(BOQ,i=>i.A[2]),B:sum(BOQ,i=>i.B[2])};
  const ratio=(a,b)=>a+b>0?{A:a/(a+b),B:b/(a+b)}:null;
  const shared=set.share==='home'?ratio(HOMES.A,HOMES.B):ratio(billTot.A,billTot.B);
  const S={};
  for(const s of STAGES){
    S[s.id]={}; for(const b of BL) S[s.id][b]={bill:sum(itemsOf[s.id],i=>i[b][2]),plan:sum(itemsOf[s.id],i=>L[i.id][b].plan),spent:0,over:0};
  }
  const sw=Object.fromEntries(STAGES.map(s=>[s.id,ratio(S[s.id].A.bill,S[s.id].B.bill)||shared]));
  const X={};
  for(const [id,x] of Object.entries(D.extras)){
    const st=STAGE[x.stage]?x.stage:'s11', w=x.block==='both'?sw[st]:{A:+(x.block==='A'),B:+(x.block==='B')};
    X[id]={...x,id,stage:st,w,plan:{A:x.amount*w.A,B:x.amount*w.B},spent:{A:0,B:0}};
    for(const b of BL) S[st][b].plan+=X[id].plan[b];
  }
  const isp={};
  for(const x of Object.values(D.spends)){
    const st=STAGE[x.stage]?x.stage:'s11';
    const it=x.item&&L[x.item], ex=x.item?.startsWith('x:')&&X[x.item.slice(2)];
    const w=x.block==='both'?(it&&ratio(it.A.plan,it.B.plan))||(ex&&ex.w)||sw[st]:{A:+(x.block==='A'),B:+(x.block==='B')};
    for(const b of BL){
      const a=x.amount*w[b]; S[st][b].spent+=a;
      if(it){isp[x.item]??={A:0,B:0};isp[x.item][b]+=a}
      else if(ex) ex.spent[b]+=a;
    }
  }
  const EPS=.5;
  for(const [id,v] of Object.entries(isp)) for(const b of BL){const o=v[b]-L[id][b].plan;if(o>EPS)S[stageOf[ITEM[id].e]][b].over+=o}
  for(const x of Object.values(X)) for(const b of BL){const o=x.spent[b]-x.plan[b];if(o>EPS)S[x.stage][b].over+=o}
  for(const s of STAGES) for(const b of BL){
    const v=S[s.id][b], steps=[...s.do,...s.ck];
    v.done=!!D.ticks[`${s.id}-done-${b}`];
    v.ticks=steps.filter(p=>D.ticks[`${s.id}-${p[0]}-${b}`]).length;
    // An explicit move wins. Without one, any tick or payment means work has begun.
    const mark=D.ticks[`${s.id}-start-${b}`];
    v.state=v.done?'done':mark?.v||(v.ticks||v.spent>0?'doing':'todo');
    v.started=v.state!=='todo'&&mark?.v==='doing'?mark.at:null; v.finished=v.done?D.ticks[`${s.id}-done-${b}`].at:null;
    v.prog=v.done?1:steps.length?v.ticks/steps.length:0;
    v.exp=v.done&&v.spent>0?v.spent:Math.max(v.plan+v.over,v.spent);
  }
  const roll=(bs,ids=STAGES.map(s=>s.id))=>{
    const c=ids.flatMap(i=>bs.map(b=>S[i][b])), w=ids.filter(i=>STAGE[i].do.length).flatMap(i=>bs.map(b=>S[i][b]));
    const o={}; for(const k of ['bill','plan','spent','exp']) o[k]=sum(c,v=>v[k]);
    o.prog=sum(w,v=>v.bill)?sum(w,v=>v.bill*v.prog)/sum(w,v=>v.bill):0;
    o.done=c.every(v=>v.done); o.ticks=sum(c,v=>v.ticks); return o;
  };
  // Each home carries the same share of the land, unless it is shared by building cost.
  const land=landCosts(D), lw=set.landShare==='cost'?ratio(billTot.A,billTot.B):ratio(HOMES.A,HOMES.B);
  const landHome=b=>land.full*lw[b]/HOMES[b];
  const price=b=>{
    const build=roll([b]).exp/HOMES[b], ground=set.landOff?0:landHome(b), cost=build+ground, p=set.profit/100, s=set.selling/100, ok=p+s<1&&p>=0&&s>=0;
    const even=s<1?cost/(1-s):NaN, rec=ok?near(cost/(1-p-s),5e5):NaN, ask=set['ask'+b]||null;
    const gain=x=>x*(1-s)-cost;
    return {cost,build,ground,even,rec,ok,ask,near:set['near'+b]||null,recGain:gain(rec),askGain:ask?gain(ask):null,outside:S.s11[b].exp/HOMES[b],sellCost:rec*s};
  };
  return {set,L,S,X,isp,roll,price,land,landHome,billTot,shared};
}
// Money spent before building starts: land, agent, legal, approvals, drawings.
// It is kept apart from the bills, and only joins them in the cost of one home.
function landCosts(D){
  const all=Object.entries(D.land||{}).map(([id,x])=>({...x,id,full:Math.max(x.amount,x.budget||0)})),on=all.filter(x=>!x.out),cats={};
  for(const x of on){const c=cats[x.cat||'Other']??={paid:0,full:0,n:0};c.paid+=x.amount;c.full+=x.full;c.n++}
  return {all,on,cats,paid:sum(on,x=>x.amount),full:sum(on,x=>x.full),left:sum(on,x=>x.full-x.amount),out:sum(all.filter(x=>x.out),x=>x.amount)};
}
const effect=(i,D)=>{const a={...D,issues:{...D.issues,[i.id]:{state:'accepted'}}},b={...D,issues:{...D.issues,[i.id]:{}}};return calc(a).roll(BL).plan-calc(b).roll(BL).plan};
// The saved records that put one stage of one block into a state.
const moveTo=(D,id,b,to,now)=>{const m=D.ticks[`${id}-start-${b}`],go={v:'doing',at:m?.v==='doing'?m.at:now};
  return {[`${id}-done-${b}`]:to==='done'?{at:now}:null,[`${id}-start-${b}`]:to==='todo'?{v:'todo',at:now}:go}};
// Lines that share a material, so one new price can update them all.
const matKey=i=>{const n=i.n,g=n.match(/grade (\d+)/);
  if(/^Steel bars/.test(n))return 'steel bars';
  if(g&&i.u==='m3')return 'grade '+g[1]+' concrete';
  if(/^Formwork/.test(n))return 'formwork per '+(i.u==='m'?'metre':'m²');
  if(/blockwork/i.test(n))return 'blockwork';
  return null};
const BAR={10:7.4,12:10.66,16:18.95}, BAGS={10:4.4,15:6.3,25:8};
function materials(R,ids){
  const M=new Map, add=(g,n,u,v,b,q,c,h)=>{const k=g+n;M.has(k)||M.set(k,{g,n,u,q:{A:0,B:0},k:{A:0,B:0},c:0,h});const m=M.get(k);m.q[b]+=q;m.k[b]+=c;m.c+=c};
  for(const i of ids.flatMap(s=>itemsOf[s])) for(const b of BL){
    const {q,plan}=R.L[i.id][b], n=i.n, u=i.u; let m;
    if(!q)continue;
    if(m=n.match(/^Steel bars (\d+)mm/)) add('Steel',m[1]+'mm bars','kg',0,b,q,plan,t=>`about ${Math.ceil(t/BAR[m[1]]).toLocaleString()} bars of 12m`);
    else if(/BRC/.test(n)) add('Steel','BRC mesh A142','m2',0,b,q,plan);
    else if(u==='m3'&&(m=n.match(/grade (\d+)/))) add('Concrete','Grade '+m[1]+' concrete','m3',0,b,q,plan,t=>`about ${Math.ceil(t*BAGS[m[1]]).toLocaleString()} bags of cement`);
    else if(/blockwork/i.test(n)) add('Walls','225mm hollow blocks','m2',0,b,q,plan,t=>`about ${near(t*10.5,10).toLocaleString()} blocks with 5% waste`);
    else if(u==='m2'&&/^Formwork/.test(n)) add('Timber and formwork','Formwork area','m2',0,b,q,plan,()=>'boards can be used more than once');
    else if(/^Timber/.test(n)&&(m=n.match(/\d+x\d+mm/))) add('Timber and formwork','Timber '+m[0],'m',0,b,q,plan);
    else if(/^Hardcore|^Laterite/.test(n)) add('Filling',n.split(' ')[0],'m3',0,b,q,plan);
    else if(/roofing sheet/.test(n)) add('Roof','Longspan aluminium, 0.55mm','m2',0,b,q,plan);
    else if(u==='m2'&&/^Plaster/.test(n)) add('Finishes','Plaster area','m2',0,b,q,plan);
    else if(u==='m2'&&/^Wall tiles/.test(n)) add('Finishes','Wall tiles','m2',0,b,q,plan,t=>`buy about ${Math.ceil(t*1.1).toLocaleString()} m² with 10% waste`);
    else if(u==='m2'&&/^Floor tiles/.test(n)) add('Finishes','Floor tiles','m2',0,b,q,plan,t=>`buy about ${Math.ceil(t*1.1).toLocaleString()} m² with 10% waste`);
    else if(/gypsum/.test(n)) add('Finishes','Gypsum ceiling','m2',0,b,q,plan);
    else if(m=n.match(/^(Emulsion|Textured) paint/)) add('Finishes',m[0]+' area','m2',0,b,q,plan);
    else if(/^(Aluminium|Solid core)/.test(n)) add('Doors and windows',n,'nr',0,b,q,plan);
  }
  return [...M.values()];
}
