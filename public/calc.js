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
  const C=costs(D,L), CO=D.costs||{};
  const billTot={A:sum(BOQ,i=>i.A[2]),B:sum(BOQ,i=>i.B[2])};
  const ratio=(a,b)=>a+b>0?{A:a/(a+b),B:b/(a+b)}:null;
  const shared=set.share==='home'?ratio(HOMES.A,HOMES.B):ratio(billTot.A,billTot.B);
  const S={};
  for(const s of STAGES){
    S[s.id]={}; for(const b of BL) S[s.id][b]={bill:sum(itemsOf[s.id],i=>i[b][2]),plan:sum(itemsOf[s.id],i=>L[i.id][b].plan),spent:0,over:0};
  }
  const sw=Object.fromEntries(STAGES.map(s=>[s.id,ratio(S[s.id].A.bill,S[s.id].B.bill)||shared]));
  // An approved breakdown replaces the bill as that stage's plan. The bill itself never changes.
  for(const s of STAGES){const ok=CO['ok-'+s.id];if(C[s.id]&&ok&&!ok.keep)for(const b of BL)S[s.id][b].plan=C[s.id].ok[b];
    // Items people add count straight away, with or without that approval.
    else if(C[s.id])for(const b of BL)S[s.id][b].plan+=C[s.id].own[b]}
  // The bills price a borehole in each block. It stays there until Site setup is approved with its own.
  const bore=!!(CO['ok-s1']&&!CO['ok-s1'].keep&&CO['ok-s1'].bore), s6ok=CO['ok-s6']&&!CO['ok-s6'].keep;
  for(const b of BL){if(bore&&!s6ok)S.s6[b].plan-=L[BORE][b].plan;if(!bore&&s6ok)S.s6[b].plan+=L[BORE][b].plan}
  const X={};
  for(const [id,x] of Object.entries(D.extras)){
    const st=STAGE[x.stage]?x.stage:'s11', w=x.block==='both'?sw[st]:{A:+(x.block==='A'),B:+(x.block==='B')};
    X[id]={...x,id,stage:st,w,plan:{A:x.amount*w.A,B:x.amount*w.B},spent:{A:0,B:0}};
    for(const b of BL) S[st][b].plan+=X[id].plan[b];
  }
  const isp={}, csp={};
  for(const x of Object.values(D.spends)){
    const st=STAGE[x.stage]?x.stage:'s11';
    const it=x.item&&L[x.item], ex=x.item?.startsWith('x:')&&X[x.item.slice(2)], cl=x.item?.startsWith('c:')&&C[st]?.lines.find(l=>l.own&&l.one&&'c:'+l.id===x.item);
    const w=cl?cl.w:x.block==='both'?(it&&ratio(it.A.plan,it.B.plan))||(ex&&ex.w)||sw[st]:{A:+(x.block==='A'),B:+(x.block==='B')};
    for(const b of BL){
      const a=x.amount*w[b]; S[st][b].spent+=a;
      if(it){isp[x.item]??={A:0,B:0};isp[x.item][b]+=a}
      else if(ex) ex.spent[b]+=a;
      else if(x.item?.startsWith('c:')){const k=st+':'+x.item.slice(2);csp[k]??={A:0,B:0};csp[k][b]+=a}
    }
  }
  const EPS=.5;
  for(const [id,v] of Object.entries(isp)) if(!C[stageOf[ITEM[id].e]]?.ok) for(const b of BL){const o=v[b]-L[id][b].plan;if(o>EPS)S[stageOf[ITEM[id].e]][b].over+=o}
  for(const x of Object.values(X)) for(const b of BL){const o=x.spent[b]-x.plan[b];if(o>EPS)S[x.stage][b].over+=o}
  for(const [k,v] of Object.entries(csp)){const [st,id]=k.split(':'),l=C[st]?.lines.find(l=>l.id===id&&(C[st].ok||l.own));if(l)for(const b of BL){const o=v[b]-l.a[b];if(o>EPS)S[st][b].over+=o}}
  for(const s of STAGES) for(const b of BL){
    const v=S[s.id][b], steps=[...s.do,...s.ck,...boxes(C,s.id,b).map(l=>['c_'+l.id])];v.steps=steps.length;
    v.done=!!D.ticks[`${s.id}-done-${b}`];
    // Finishing a block closes all its boxes.
    v.ticks=v.done?steps.length:steps.filter(p=>D.ticks[`${s.id}-${p[0]}-${b}`]).length;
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
    o.done=c.every(v=>v.done); o.ticks=sum(c,v=>v.ticks);o.steps=sum(c,v=>v.steps); return o;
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
  return {set,L,S,X,C,csp,isp,roll,price,land,landHome,billTot,shared};
}
// What each stage should cost at current prices: the bill's quantities turned into materials and labour.
// D.costs holds the changes people make: p-<price>, l-<stage>-<line>, c-<own line>, ok-<stage>, fence.
const EACH=new Set(['bag','bar','block','length','nr','bucket','m2','point','m']);
const boxes=(C,s,b)=>STAGE[s].do.length&&C[s]?C[s].lines.filter(l=>l.q[b]>0||l.todo&&(l.b==='both'||l.b===b)):[];
function costs(D,L){
  const O=D.costs||{}, out={}, mk=(D.settings.main||{}).via==='contractor'?MARKUP:0;
  const price=k=>O['p-'+k]?.r??PX[k][2];
  for(const s of STAGES){
    if(!itemsOf[s.id].length||s.id==='s10')continue;
    const M=new Map, add=(id,b,q,o)=>{M.has(id)||M.set(id,{id,q:{A:0,B:0},...o()});M.get(id).q[b]+=q};
    const mat=(k,b,q,n)=>add(k,b,q,()=>{const [t,u,r,lo,hi,src,note]=PX[k];return {n:n||t,u,r:price(k),r0:r,lo,hi,src,note,px:k,g:FIT.has(k)?'s':'m'}});
    const lab=(k,b,q)=>add('l_'+k,b,q,()=>({n:LAB[k][0],u:LAB[k][1],r:LAB[k][2],r0:LAB[k][2],src:'labour/',g:'l'}));
    if(s.id==='s1'){for(const [k,q] of SITE(O.fence?.m??FENCE))for(const b of BL)k.startsWith('l_')?lab(k.slice(2),b,q/2):mat(k,b,q/2,SITEN[k])}
    else for(const i of itemsOf[s.id]){const [j,f]=MAP[i.id];if(j==='-')continue;
      for(const b of BL){const l=L[i.id][b];
        if(j[0]==='='){if(l.plan)add('k_'+j.slice(1),b,l.plan,()=>({n:KEPT[j.slice(1)],u:'sum',r:1,r0:1,g:'k'}));continue}
        if(!l.q)continue;
        for(const [k,q] of Object.entries(JOB[j][0]))mat(k,b,l.q*f*q);
        for(const [k,q] of Object.entries(JOB[j][1]))lab(k,b,l.q*f*q)}}
    const one=s.id==='s1', up=(x,u,g)=>g==='l'?Math.round(x*100)/100:u==='t'?near(x,.5):u==='kg'?Math.ceil(x):EACH.has(u)?Math.ceil(x-1e-6):x;
    let lines=[...M.values()].map(l=>{
      if(one){const t=up(l.q.A+l.q.B,l.u,l.g);l.q={A:t/2,B:t/2}}else for(const b of BL)l.q[b]=up(l.q[b],l.u,l.g);
      l.q0={...l.q};const o=O[`l-${s.id}-${l.id}`];if(o){for(const b of BL)if(o[b]!=null)l.q[b]=o[b];if(o.r!=null)l.r=o.r;l.off=!!o.off;l.changed=o.r!=null||BL.some(b=>o[b]!=null);l.d=o.d;l.p=o.p}
      l.one=one;return l});
    const off=lines.filter(l=>l.off);lines=lines.filter(l=>!l.off&&(l.q.A>0||l.q.B>0||l.changed));
    // An item for both blocks is one thing with one amount. Its share of each block follows the bill, as payments do.
    const t={A:sum(itemsOf[s.id],i=>i.A[2]),B:sum(itemsOf[s.id],i=>i.B[2])},w={A:t.A/(t.A+t.B),B:t.B/(t.A+t.B)};
    for(const [id,c] of Object.entries(O).filter(([k,c])=>k.startsWith('c-')&&c.stage===s.id).sort((a,b)=>(a[1].at||0)-(b[1].at||0))){const A=c.A||0,B=c.B||0,one=!!c.one&&c.b==='both';
      lines.push({id:'x'+id.slice(2),own:id,at:c.at||0,n:c.name,u:c.u||'nr',q:one?{A:(A+B)*w.A,B:(A+B)*w.B}:{A,B},r:c.r||0,g:'c',b:c.b||'both',one,w,d:c.d,p:c.p,todo:!((A||B)&&c.r)})}
    for(const l of lines)l.a={A:l.q.A*l.r,B:l.q.B*l.r};
    out[s.id]=total(s.id,lines,off);
  }
  const rest={};for(const b of BL)rest[b]=sum(Object.values(out),c=>c.tot[b])*SURPRISE;
  const l10=[{id:'surprise',n:'Money kept for surprises',u:'sum',r:1,q:rest,a:{...rest},g:'k',fixed:true,note:'5% of the other stages'}];
  out.s10=total('s10',l10,[]);
  function total(id,lines,off){
    const fee={},tot={};for(const b of BL){fee[b]=id==='s10'?0:sum(lines.filter(l=>'mls'.includes(l.g)),l=>l.a[b])*mk;tot[b]=Math.round(sum(lines,l=>l.a[b])+fee[b])}
    // Added items are kept out of the approval, so adding one never undoes it. d.own is what they came to on the day.
    const d=O['ok-'+id],own={},was={},M=lines.filter(l=>l.own);
    for(const b of BL){own[b]=Math.round(sum(M,l=>l.a[b]));was[b]=d?.own?.[b]??Math.round(sum(M.filter(l=>d&&l.at<=(d.at||0)),l=>l.a[b]))}
    const same=x=>BL.every(b=>Math.abs(d[b]-was[b]-tot[b]+own[b])<=x),ok=d&&!d.keep?{...d,A:d.A-was.A+own.A,B:d.B-was.B+own.B}:null;
    return {lines,off,fee,tot,own,ok,keep:!!d?.keep&&same(1),stale:!!ok&&!same(2),bore:id==='s1'&&lines.some(l=>l.id==='bdrill')};
  }
  return out;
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
