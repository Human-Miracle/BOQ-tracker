{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=n=>'₦'+Math.round(n).toLocaleString('en-NG'), num=(n,d=2)=>(+n).toLocaleString('en-NG',{maximumFractionDigits:d});
const M=n=>{const a=Math.abs(n);return a>=999.95e6?'₦'+num(n/1e9,2)+'bn':a>=1e6?'₦'+num(n/1e6,1)+'m':a>=1e4?'₦'+num(n/1e3,0)+'k':N(n)};
const U=u=>({m2:'m²',m3:'m³',nr:'',sum:''}[u]??u), pc=x=>Math.round(x*100)+'%';
const parse=s=>{const m=String(s).replace(/[₦,\s]/g,'').match(/^(\d*\.?\d+)(k|m|bn)?$/i);return m?+(m[1]*({k:1e3,m:1e6,bn:1e9}[m[2]?.toLowerCase()]||1)).toFixed(2):NaN};
const today=()=>{const d=new Date;return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const day=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'No date'};
const COLS=['spends','extras','prices','ticks','issues','settings','land','costs'];
const D=Object.fromEntries(COLS.map(c=>[c,{}]));
let R=calc(D), db=null, dl=null, mode='', live=new Set, block='both', q='', flt={}, draft=null, moving=false, focusNext=null;
try{block=localStorage.getItem('block')||'both'}catch{}
const bs=()=>block==='both'?BL:[block];
const SN={todo:'Not started',doing:'In progress',done:'Finished'}, WORK=STAGES.filter(s=>s.do.length);

/* saving */
const chains={}, why=e=>e?.code==='quota_exceeded'?'Storage is full, so that was not saved.':e?.code==='signed-out'?'That was not saved, because you were signed out. Sign in and try again.':'That was not saved. Check your connection and try again.';
const writeAll=async(ch,fresh)=>{if(!db||live.size<COLS.length){toast('Not connected yet. Try again in a moment.');return false}try{await db.batch(ch,fresh);return true}catch(e){toast(why(e));return false}};
const write=(path,data)=>{
  if(!db||live.size<COLS.length){toast('Not connected yet, so that was not saved. Try again in a moment.');return Promise.resolve(false)}
  const go=async()=>{const ref=db.doc(path),f=()=>data?ref.set(data):ref.delete();
    try{await f();return true}catch(e){
      if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,700+Math.random()*600));try{await f();return true}catch{}}
      toast(why(e));return false}};
  return chains[path]=(chains[path]||Promise.resolve()).then(go);
};
let tt;const toast=(t,b,f)=>{const e=$('toast');e.hidden=false;e.firstChild.textContent=t;const k=e.lastChild;k.hidden=!b;k.textContent=b||'';k.onclick=()=>{e.hidden=true;f()};clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,b?9000:5000)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* shared pieces */
const I=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const NAV=[['overview','Overview',I('M3 11 12 4l9 7v9H3z')],['stages','Stages',I('M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z')],['spending','Spending',I('M3 6h18v12H3zM3 10h18')],['land','Land',I('M3 20h18M6 20V9l6-5 6 5v11M10 20v-5h4v5')],['selling-price','<span class="lg">Selling price</span><span class="sm">Price</span>',I('M4 4h8l8 8-8 8-8-8zM8 8h.01')],['checks','<span class="lg">The bills</span><span class="sm">Bills</span>',I('M6 3h12v18H6zM9 8h6M9 12h6M9 16h4')]];
const GROUP={'price-check':'stages','extra-costs':'spending',materials:'checks',stage:'stages'};
const sub=(a,on)=>`<div class="seg tabs">${a.map(([h,t])=>`<a href="#${h}" ${h===on?'aria-current="page"':''}>${t}</a>`).join('')}</div>`;
const SPEND=[['spending','Payments'],['extra-costs','Extra costs']], BILL=[['checks','Things to check'],['materials','Materials and items']];
const diff=(spent,plan,done)=>{const d=spent-plan;if(d>.5)return `<span class="over">${M(d)} over${plan>0?` (${pc(d/plan)})`:''}</span>`;if(done&&spent>0)return d<-.5?`<span class="good">${M(-d)} saved</span>`:'On budget';return spent>0?`${M(-d)} left`:'Nothing spent'};
// One block can be over while the total still looks fine, so name it.
const hid=(id,key)=>{const t=R.roll(bs(),[id]);if(bs().length<2||t.spent-t[key]>.5)return '';return bs().filter(b=>R.S[id][b].spent-R.S[id][b][key]>.5).map(b=>`Block ${b}: ${diff(R.S[id][b].spent,R.S[id][b][key],1)}`).join('<br>')};
const track=(spent,plan,c='sm')=>{const mx=Math.max(spent,plan)||1,i=Math.min(spent,plan)/mx*100;return `<div class="tr ${c}"><i style="width:${i}%"></i><i class="o" style="left:${i}%;width:${Math.max(0,spent-plan)/mx*100}%"></i></div>`};
const fig=(v,l,c='')=>`<div><b class="x ${c}">${big(v)}</b><span>${l}</span></div>`;
// Large figures: the part after the point is quieter.
const big=t=>String(t).replace(/^(.*?)(\.\d+)?(bn|m|k|%)?$/,(_,a,b,c)=>a+(b||c?`<i>${b||''}${c||''}</i>`:''));
const UP=I('M7 17 17 7M9 7h8v8'), DOT='<span class="dot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span>';
const goto=(h,l)=>`<a class="btn go" href="#${h}" aria-label="${l}">${UP}</a>`;
let gid=0;const gauge=(p,c='or')=>{const v=Math.max(0,Math.min(1,p||0))*100,id='g'+(++gid),col={or:['#ffc09a','#ff6a14'],ink:['#8b9298','#15181b'],over:['#ff9db0','#c0143a'],lt:['#ffffff66','#fff']}[c],arc='M10 62A50 50 0 0 1 110 62';return `<svg class="ga" viewBox="0 0 120 70" aria-hidden="true"><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="10" x2="110" y1="0" y2="0"><stop stop-color="${col[0]}"/><stop offset="${Math.max(.15,v/100)}" stop-color="${col[1]}"/></linearGradient><path class="tk" d="${arc}" ${c==='lt'?'style="stroke:#ffffff24"':''}/><path class="hn" d="M23 62A37 37 0 0 1 97 62" pathLength="100"/>${v>0?`<path class="vl" d="${arc}" pathLength="100" stroke="url(#${id})" stroke-dasharray="${v.toFixed(1)} 200"/>`:''}</svg>`};
const gcard=(t,v,sub,g,link='',hot='')=>`<div class="gc glass ${hot}"><div class="hd"><h2>${t}</h2>${link}</div><div class="bd"><div><b class="x">${big(v)}</b><p>${sub}</p></div>${g}</div></div>`;
const SHORT={s1:'Setup',s2:'Foundation',s3:'Floors',s4:'Walls',s5:'Roof',s6:'Services',s7:'Doors',s8:'Finishes',s9:'Paint'};
// The dearest lines of each stage, all on one scale.
const costBars=()=>{const B=bs(),G=WORK.map(s=>({s,st:stateOf(s.id),a:[...itemsOf[s.id].map(i=>[i.n,sum(B,b=>R.L[i.id][b].plan)]),...Object.values(R.X).filter(x=>x.stage===s.id).map(x=>[x.name,sum(B,b=>x.plan[b])])].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,8)})),mx=Math.max(...G.flatMap(g=>g.a.map(x=>x[1])),1);let n=0;
  return `<div class="bars8">${G.map(({s,st,a})=>`<a class="grp ${st}" data-hov="${s.id}" href="#stage-${s.id.slice(1)}" aria-label="${s.n}, ${M(rollS(s.id,B).plan)}, ${SN[st].toLowerCase()}"><span class="bs">${a.map(([k,v])=>`<i style="--h:${(v/mx*100).toFixed(1)}%;--n:${n++}" data-tip="${esc(k)}: ${M(v)}"></i>`).join('')}</span><span class="lb">${SHORT[s.id]}<span>${M(rollS(s.id,B).plan)}</span></span></a>`).join('')}</div>`};
const LOOK=[['today','Today'],['done','Finished'],['apart','Layers']];let look='today';
const turns=()=>`<button data-turn="1" aria-label="Turn the model left">${I('M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5')}</button><button data-turn="-1" aria-label="Turn the model right">${I('m15 7 5 5-5 5M20 12H9a5 5 0 0 0-5 5')}</button>`;
const ctl=()=>`<div class="ctl" id="ctl" ${Scene.ok()?'':'hidden'}><div class="seg" role="group" aria-label="Model view">${LOOK.map(([k,t])=>`<button data-look="${k}" aria-pressed="${look===k}">${t}</button>`).join('')}</div>${turns()}</div>`;
const blockName=b=>b==='both'?'Both blocks':'Block '+b, bn=a=>a.length>1?'Both blocks':'Block '+a[0];
const itemName=x=>!x.item?'General':ITEM[x.item]?.n||(x.item.startsWith('c:')?[...R.C[stOf(x).id]?.lines||[],...R.C[stOf(x).id]?.off||[]].find(l=>l.id===x.item.slice(2))?.n:'')||R.X[x.item.slice(2)]?.name||'Removed cost';
const mine=x=>block==='both'||x.block===block||x.block==='both', stOf=x=>STAGE[x.stage]||STAGE.s11;
const pays=(a,none,lim)=>{a=a.sort((a,b)=>(b[1].date||'').localeCompare(a[1].date||'')||(b[1].at||0)-(a[1].at||0));if(lim)a=a.slice(0,lim);if(!a.length)return `<p class="empty">${none}</p>`;
  return `<div>${a.map(([id,x])=>`<div class="pay"><div><b>${esc(x.item?itemName(x):stOf(x).n)}</b><br><span class="m">${esc([x.item?stOf(x).n:'',blockName(x.block),day(x.date),x.who,x.note].filter(Boolean).join(' · '))}</span></div><div style="display:grid"><b class="x">${N(x.amount)}</b><button class="q" data-edit="${esc(id)}" aria-label="Edit ${esc(itemName(x))}, ${N(x.amount)}">Edit</button></div></div>`).join('')}</div>`};
const rollS=(id,B)=>{const v=B.map(b=>R.S[id][b]);return {plan:sum(v,x=>x.plan),spent:sum(v,x=>x.spent),bill:sum(v,x=>x.bill),ticks:sum(v,x=>x.ticks),steps:sum(v,x=>x.steps),prog:sum(v,x=>x.prog)/v.length}};
const stateOf=(id,B=bs())=>{const a=B.map(b=>R.S[id][b].state);return a.every(x=>x==='done')?'done':a.every(x=>x==='todo')?'todo':'doing'};
const nextStep=(id,B)=>STAGE[id].do.find(p=>B.some(b=>!D.ticks[`${id}-${p[0]}-${b}`]));

/* drawing: each part fills in as its stage progresses */
const drawing=()=>{
  const part=(s,b,col,d)=>{const p=R.S[s][b].prog;return `<path d="${d}" fill="${col}" fill-opacity="${p.toFixed(2)}" stroke="#111" stroke-width="1.6" stroke-linejoin="round"><title>Block ${b}, ${STAGE[s].n}: ${pc(p)} done</title></path>`};
  const box=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}z`;
  const bld=(b,x,bays,fl,bw)=>{const g=290,fh=54,w=bays*bw,top=g-fl*fh;let wall='',fr='',win='',strip='',ft='';
    for(let f=0;f<fl;f++){const y=g-(f+1)*fh;fr+=box(x-3,y,w+6,6);for(let k=0;k<bays;k++){const X=x+k*bw;wall+=box(X+6,y+6,bw-6,fh-6);
      if(f===0){win+=box(X+14,g-34,15,34)+box(X+37,g-34,bw-46,18)}else win+=box(X+14,y+18,(bw-28)/2,22)+box(X+18+(bw-28)/2,y+18,(bw-28)/2,22)}}
    for(let k=0;k<=bays;k++){fr+=box(x+k*bw,top+6,6,fl*fh-6);ft+=box(x+k*bw-7,g+22,20,9)+box(x+k*bw,g+6,6,16)}
    strip=box(x+6,top+6,w-6,8)+(fl>2?box(x+6,top+6+fh,w-6,8):'');
    const pipe=x+w+16;
    return `<g opacity="${bs().includes(b)?1:.28}">`+part('s2',b,'#b9c2cd',ft+box(x-5,g,w+16,6))+part('s4',b,'#c9b8a2',wall)+part('s8',b,'#efe7da',wall)+part('s9',b,'#e39a1d',strip)+part('s3',b,'#98a4b3',fr)+part('s7',b,'#8fd0ee',win)+part('s5',b,'#d8432b',`M${x-12} ${top}L${x+22} ${top-32}H${x+w-16}L${x+w+18} ${top}z`)+part('s6',b,'#54c3a4',box(pipe,g-70,3,70)+box(pipe+19,g-70,3,70)+`M${pipe-3} ${g-70}v-24q14-9 28 0v24z`+box(pipe-1,g+10,24,16))+`<text x="${x+w/2}" y="346" fill="#111" text-anchor="middle" font-size="15" font-weight="700">Block ${b}: ${HOMES[b]} × ${KIND[b]}</text></g>`};
  return `<svg viewBox="0 0 640 358" role="img" aria-label="Drawing of the two blocks. Parts fill with colour as stages are finished."><path d="M0 296H640" stroke="#111" stroke-width="2"/><path d="M0 296H640V358H0z" fill="#cfd5d9"/>${bld('A',22,3,2,64)}${bld('B',296,4,3,70)}</svg>`};

const COVER={land:'Land',legal:'Legal',permit:'Approval'};
const missing=()=>MISSING.filter(m=>!(COVER[m[0]]&&!R.set.landOff&&R.land.cats[COVER[m[0]]])&&!D.issues['miss-'+m[0]]&&!Object.values(R.X).some(x=>x.k===m[0]));

/* the board: one card per stage, split in two when the blocks are at different points */
const cards=()=>WORK.flatMap(s=>{const g={};for(const b of bs())(g[R.S[s.id][b].state]??=[]).push(b);return Object.entries(g).map(([st,B])=>({s,st,B}))});
const card=({s,st,B})=>{const v=rollS(s.id,B),key=`${s.id}:${B.join('')}`,n=v.steps,nx=nextStep(s.id,B),k=(to,t,c='')=>`<button class="${c}" data-move="${to}" data-card="${key}">${t}</button>`;
  return `<article class="cd ${st}" draggable="true" data-key="${key}" style="view-transition-name:c-${s.id}-${B.join('')}"><div class="t"><h3><a id="card-${s.id}-${B.join('')}" href="#stage-${s.id.slice(1)}">${s.n}</a></h3><span class="chip">${bn(B)}</span></div>
  ${st==='todo'?`<div class="t"><span class="m">Budget ${M(v.plan)}${v.spent?`, ${M(v.spent)} already spent`:''}</span></div><div class="act">${k('doing','Start','p')}</div>`
  :st==='doing'?`<div class="bd"><div><b class="x">${big(M(v.spent))}</b><br><span class="m">of ${M(v.plan)}</span></div>${gauge(v.spent/(v.plan||1),v.spent-v.plan>.5?'over':'or')}</div><div class="t"><b>${diff(v.spent,v.plan)}</b><span class="m">${v.ticks} of ${n} boxes</span></div>${nx?`<p class="m">Next: ${nx[1]}</p>`:''}<div class="act"><button class="p" data-spend="${s.id}" data-b="${B.length>1?'both':B[0]}">Add spending</button>${k('done','Finish')}${k('todo','Move back','q')}</div>`
  :`<div class="t"><span><b>${M(v.spent)}</b> <span class="m">spent</span></span><b>${!v.spent?'<span class="m">No spending recorded</span>':B.some(b=>!R.S[s.id][b].spent)?`<span class="m">None recorded for Block ${B.find(b=>!R.S[s.id][b].spent)}</span>`:diff(v.spent,v.plan,true)}</b></div><div class="act">${k('doing','Reopen')}${v.spent?'':`<button class="q" data-spend="${s.id}" data-b="${B.length>1?'both':B[0]}">Add spending</button>`}</div>`}</article>`};
const EMPTY={todo:'Every stage has been started.',doing:'Nothing in progress. Drag a stage here, or press Start on its card.',done:'Finished stages land here, with what you saved or overspent.'};
const openBoxes=(id,B)=>B.flatMap(b=>[...STAGE[id].do,...STAGE[id].ck,...boxes(R.C,id,b).map(l=>['c_'+l.id,l.n])].filter(p=>!D.ticks[`${id}-${p[0]}-${b}`]).map(p=>({k:`${id}-${p[0]}-${b}`,b,n:p[1]})));
let fin=null;
const move=async(id,B,to,sure)=>{
  // A stage is only finished once every box is ticked.
  if(to==='done'&&!sure){const a=openBoxes(id,B);if(a.length){fin={id,B,a};const names=[...new Set(a.map(x=>x.n))];$('fiT').textContent=`${names.length} ${names.length===1?'box is':'boxes are'} not ticked`;$('fiB').innerHTML=`<p>Tick everything in ${esc(STAGE[id].n)} for ${bn(B)==='Both blocks'?'both blocks':bn(B)} before you mark it finished.</p><ul>${names.slice(0,6).map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${names.length>6?`<p class="m">and ${names.length-6} more</p>`:''}`;$('finDlg').showModal();return}}
  const old={};const now=Date.now();moving=true;focusNext=null;
  const jobs=B.flatMap(b=>Object.entries(moveTo(D,id,b,to,now)));for(const [k] of jobs)old[k]=D.ticks[k]||null;
  const res=await Promise.all(jobs.filter(([k,v])=>v||D.ticks[k]).map(([k,v])=>write('ticks/'+k,v)));if(res.includes(false))return;
  const v=rollS(id,B);toast(`${STAGE[id].n}, ${bn(B).toLowerCase().replace(/ (a|b)$/,x=>x.toUpperCase())}: ${SN[to].toLowerCase()}.${to==='done'&&!v.spent?' No spending is recorded for it yet.':''}`,'Undo',()=>{moving=true;for(const k in old)write('ticks/'+k,old[k])})};

/* views */
const V={
 overview(){const t=R.roll(bs()),homes=sum(bs(),b=>HOMES[b]),d=t.exp-t.bill,c=cards().filter(x=>x.st==='doing'),up=cards().find(x=>x.st==='todo'),open=ISSUES.filter(i=>!D.issues[i.id]?.state).length,mx=Math.max(...STAGES.map(s=>{const r=rollS(s.id,bs());return Math.max(r.plan,r.spent)}));
  const nd=sum(bs(),b=>WORK.filter(s=>R.S[s.id][b].state==='done').length),nt=WORK.length*bs().length,over=t.spent-t.exp>.5;
  return `<div class="dash"><div class="scene" id="scene">${Scene.ok()?'':drawing()}${bs().map(b=>{const w=WORK.filter(s=>R.S[s.id][b].state==='doing').pop();return `<div class="pin" data-pin="${b}" style="opacity:0"><button class="bk" data-block="${block===b?'both':b}" aria-label="${block===b?'Show both blocks':'Show only block '+b}"><b>Block ${b}</b><small>${HOMES[b]} × ${KIND[b]}</small><b class="x">${big(pc(R.roll([b]).prog))}</b></button></div>${w?`<div class="pin wk" data-pin="${b}" data-s="${w.id}" style="opacity:0"><a href="#stage-${w.id.slice(1)}">${SHORT[w.id]} in progress</a></div>`:''}`}).join('')}</div>
  <div class="ttl"><h1><span class="huge" data-count="${t.exp}">${big(M(t.exp))}</span><span>to finish ${homes===7?'seven':homes===4?'four':'three'} homes</span></h1><p>${Math.abs(d)<1?'Right on what the bills said.':`<b class="${d>0?'over':'good'}">${M(Math.abs(d))} ${d>0?'more':'less'} than the bills said.</b>`}</p></div>
  <nav class="list glass" aria-label="Stages">${WORK.map(s=>{const st=stateOf(s.id);return `<a class="${st}" data-hov="${s.id}" href="#stage-${s.id.slice(1)}" aria-label="${s.n}, ${SN[st].toLowerCase()}, ${M(rollS(s.id,bs()).plan)}">${DOT}${s.n}<span>${M(rollS(s.id,bs()).plan)}</span></a>`}).join('')}</nav>${ctl()}
  <div class="pan glass"><div class="hd"><h2>What costs the most</h2><div class="key"><span>Not started</span><span class="doing">In progress</span><span class="done">Finished</span></div></div>${costBars()}</div>
  <div class="side">${gcard('Work done',pc(t.prog),`${nd} of ${nt} block stages finished`,gauge(t.prog,'ink'),goto('stages','Open the board'))}
  ${gcard('Money spent',M(t.spent),`${M(Math.max(0,t.exp-t.spent))} still to spend`,gauge(t.spent/t.exp,over?'over':'or'),goto('spending','Open spending'),t.spent?'hot':'')}
  <div class="gc glass"><div class="hd"><h2>Sell each home for</h2>${goto('selling-price','Open selling price')}</div>${bs().map(b=>{const p=R.price(b);return `<div class="pr"><span>${KIND[b]}, Block ${b}<br><small>Break-even ${M(p.even)}</small></span><b class="x">${p.ok?big(M(p.ask||p.rec)):'–'}</b></div>`}).join('')}${missing().some(m=>m[0]==='land')?'<p class="m"><a href="#land">Add the land cost</a>. These are too low without it.</p>':R.land.full&&!R.set.landOff?`<p class="m">Includes <a href="#land">${M(R.land.full)} for land and fees</a>.</p>`:''}</div></div></div>
  <section><div class="crd"><div class="head"><h2>${c.length?'On site now':up?'Ready to start':'Every stage is finished'}</h2><a class="btn" href="#stages">Open the board</a></div>${c.length||up?`<div class="board">${(c.length?c:[up]).map(card).join('')}</div>`:''}</div></section>
  <section><div class="crd"><h2>Stage by stage</h2><div class="rows">${STAGES.map(s=>{const r=rollS(s.id,bs()),st=s.do.length?stateOf(s.id):'';return `<a class="${st}" href="#stage-${s.id.slice(1)}"><h3>${s.n}</h3><div class="tb"><div style="width:${Math.max(r.plan,r.spent)/mx*100}%">${track(r.spent,r.plan,'')}</div></div><div class="r">${M(r.plan)}${r.spent?`<br><small>${[hid(s.id,'plan'),diff(r.spent,r.plan,st==='done'&&bs().every(b=>R.S[s.id][b].spent>0))].filter(Boolean).join('<br>')}</small>`:''}</div></a>`}).join('')}</div></div></section>
  <section class="duo st"><div class="crd"><h2>Latest payments</h2>${pays(Object.entries(D.spends).filter(([,x])=>mine(x)),'No payments yet. Add what you have already paid, starting with the largest amounts.',4)}</div><div class="crd dk"><h2>${open?'Check the bills':'The bills are checked'}</h2><b class="x" style="font-size:84px">${open}</b><p class="lead">${open?'things look wrong in the prices and quantities. Fixing them could change your total.':'points left. You have dealt with every one.'}</p><div><a class="btn" href="#checks">${open?'Check them':'See them'}</a></div></div></section>`},
 'price-check'(){const B=bs(),A=STAGES.filter(s=>R.C[s.id]),row=s=>{const c=R.C[s.id],t=sum(B,b=>c.tot[b]),b=sum(B,b=>R.S[s.id][b].bill),bl=itemsOf[s.id].length;return `<div class="pcr"><a href="#stage-${s.id.slice(1)}"><h3>${s.n}</h3><span class="m">${c.ok?(c.stale?'Approved, but the breakdown has changed since':'Approved'):c.keep?'Keeping the bill':'To review'}</span></a><div><span class="m">Bill</span><b>${M(b)}</b></div><div><span class="m">Current prices</span><b>${M(t)}</b></div><div><span class="m">Difference</span><b>${gap(t-b)}</b></div><div class="act">${okBtns(s.id)}</div></div>`};
  const T=sum(A,s=>sum(B,b=>R.C[s.id].tot[b])),W=sum(A,s=>sum(B,b=>R.S[s.id][b].bill)),left=A.filter(s=>open(s.id)).length;
  return `<section class="pg"><div class="hero"><div><h1>Check the budget against current prices</h1><p class="lead">Each stage is priced again using Abuja prices from ${day(PRICED)}. Nothing changes in your plan until you approve it, and the bill always stays for comparison.</p>${viaSeg()}</div><div class="gc glass"><h2>At current prices</h2><b class="x">${big(M(T))}</b><p>The bills said ${M(W)}. ${gap(T-W)}</p><p><b>${left?`${left} of ${A.length} stages to review`:'Every stage reviewed'}</b></p></div></div></section>
  <section><div class="crd">${A.map(row).join('')}</div></section><section><p class="note">These are published prices, not quotes. Get at least three local quotes before you commit to a large order. Most prices come from the <a href="${RB}" target="_blank" rel="noopener">Buildocrat Rate Book for Abuja</a>.</p></section>`},
 stages(){const c=cards(),left=STAGES.filter(s=>open(s.id)).length;return `<section class="pg">${left?`<a class="ban" href="#price-check"><span><b>${left} ${left===1?'stage has':'stages have'} a new cost breakdown to review.</b> See whether the bill amounts are enough at current prices.</span><span class="btn">Review costs</span></a>`:''}<div class="head"><h1>Move the build along</h1><p class="lead" style="max-width:24em">Drag a stage across, or use its buttons. Adding a payment to a stage starts it for you.</p></div><div class="board">${['todo','doing','done'].map(st=>{const a=c.filter(x=>x.st===st);return `<div class="col ${st}" data-col="${st}"><header><h2>${SN[st]}</h2><b>${a.length}</b></header>${a.map(card).join('')||`<p class="empty">${EMPTY[st]}</p>`}</div>`}).join('')}</div></section>
  <section><div class="crd"><h2>Also in your plan</h2><div class="rows">${STAGES.filter(s=>!s.do.length).map(s=>{const r=rollS(s.id,bs());return `<a href="#stage-${s.id.slice(1)}"><h3>${s.n}</h3><div class="tb">${track(r.spent,r.plan)}</div><div class="r">${r.plan?M(r.plan):'Nothing added'}</div></a>`}).join('')}</div></div></section>`},
 stage(id){const s=STAGE[id],B=bs(),t=R.roll(B,[id]),i=STAGES.indexOf(s),mats=materials(R,[id]),ex=Object.values(R.X).filter(x=>x.stage===id),pay=Object.entries(D.spends).filter(([,x])=>stOf(x).id===id&&mine(x)),base=t.bill||t.plan;
  const dt=x=>new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const steps=(a,h)=>a.length?`<div class="crd"><h2>${h}</h2><div>${a.map(p=>{const k=B.map(b=>`${id}-${p[0]}-${b}`);return `<div class="step ${k.every(x=>D.ticks[x])?'ok':''}"><span>${p[1]}</span><span class="act">${B.map((b,j)=>`<button class="tick" id="t-${k[j]}" data-tick="${k[j]}" aria-pressed="${!!D.ticks[k[j]]}" aria-label="Block ${b}: ${esc(p[1])}">${D.ticks[k[j]]?'✓ ':''}${b}</button>`).join('')}</span></div>`}).join('')}</div></div>`:'';
  const ov=t.spent-base>.5;
  return `<div class="dash one"><div class="scene" id="scene">${Scene.ok()?'':drawing()}</div><div class="ttl"><a class="btn" href="#stages">${I('M19 12H5M11 6l-6 6 6 6')}Back to the board</a><h1>${s.n}</h1><p class="lead">${s.about}</p>${s.do.length?`<div class="sw">${B.map(b=>{const v=R.S[id][b];return `<div><span class="s3" role="group" aria-label="Block ${b} status">${['todo','doing','done'].map(x=>`<button id="sw-${b}-${x}" class="${x}" data-move="${x}" data-card="${id}:${b}" aria-pressed="${v.state===x}">${SN[x]}</button>`).join('')}</span><span><b>Block ${b}</b>${v.finished?`, finished ${dt(v.finished)}`:v.started?`, started ${dt(v.started)}`:''}</span></div>`}).join('')}</div>`:''}</div>
  <div class="ctl" id="ctl" ${Scene.ok()?'':'hidden'}>${turns()}</div>
  <div class="side">${gcard('Spent so far',M(t.spent),`${t.bill?'The bills said':'You planned'} ${M(base)}<br><b>${hid(id,'bill')||diff(t.spent,base,t.done)}</b>`,gauge(t.spent/(base||1),ov?'over':'or'),'',t.spent?'hot':'')}
  ${s.do.length?gcard('Work done',pc(t.prog),`${B.reduce((n,b)=>n+R.S[id][b].ticks,0)} of ${B.reduce((n,b)=>n+R.S[id][b].steps,0)} boxes ticked`,gauge(t.prog,'ink')):''}
  <div class="gc glass"><h2 style="font-size:17px">Expected final cost</h2><b class="x">${big(M(t.exp))}</b>${Math.abs(t.plan-t.bill)>1&&t.bill?`<p class="m">Your plan is now ${M(t.plan)}</p>`:''}</div></div></div>
  ${costCard(id,B)}
  <section><div class="crd"><div class="head"><h2>Spending</h2><div class="act"><button class="p" data-spend="${id}">Add spending</button><button data-extra="${id}">Add a cost to the plan</button></div></div>
  <div class="duo"><div>${B.map(b=>{const v=R.S[id][b],k=v.bill||v.plan;return `<div style="display:grid;gap:8px;padding-bottom:12px"><div class="t" style="display:flex;justify-content:space-between;gap:12px"><b>Block ${b}</b><b>${diff(v.spent,k,v.done)}</b></div>${track(v.spent,k,'')}<span class="m">${N(v.spent)} spent. ${R.C[id]?.ok?`Your approved budget is ${N(R.C[id].ok[b])}. `:''}${v.bill?'The bill said':'You planned'} ${N(k)}.</span></div>`}).join('')}${B.some(b=>R.S[id][b].done&&!R.S[id][b].spent&&R.S[id][b].plan)?'<p class="note">A block is finished with no spending recorded, so your totals still use the plan amount.</p>':''}</div><div>${pays(pay,'No payments for this stage yet.')}</div></div></div></section>
  ${s.do.length?`<section><div class="duo">${steps(s.do,'What to do')}${steps(s.ck,'Check before moving on')}</div></section>`:''}
  ${ex.length||id==='s11'?`<section><div class="crd"><h2>Costs you added</h2>${extraTable(ex)}</div></section>`:''}
  ${mats.length?`<section><div class="crd"><h2>Main materials</h2>${matTable(mats)}</div></section>`:''}
  ${itemsOf[id].length?`<section><div class="crd"><h2>Every item in the bills</h2>${R.C[id]?.ok?'<p class="note">You approved the cost breakdown as the budget for this stage, so these bill items are kept for reference only.</p>':''}${itemsOf[id].length>30?`<label>Find an item<input id="q" type="search" value="${esc(q)}" placeholder="Try pipe, switch or tile"></label>`:''}${itemTable(itemsOf[id])}</div></section>`:''}
  <section><div class="head">${i?`<a class="btn" href="#stage-${STAGES[i-1].id.slice(1)}">← ${STAGES[i-1].n}</a>`:'<span></span>'}${STAGES[i+1]?`<a class="btn" href="#stage-${STAGES[i+1].id.slice(1)}">${STAGES[i+1].n} →</a>`:''}</div></section>`},
 spending(){const B=bs(),r=R.roll(B),left=Math.max(0,r.exp-r.spent),all=Object.entries(D.spends).filter(([,x])=>mine(x)),fs=flt.spend,
   a=all.filter(([,x])=>(!fs||stOf(x).id===fs)&&has(itemName(x),x.who,x.note,stOf(x).n)),used=STAGES.filter(s=>all.some(([,x])=>stOf(x).id===s.id)),who={};
  for(const [,x] of all)if(x.who){const k=x.who.trim();who[k]??={t:0,n:0};who[k].t+=x.amount;who[k].n++}
  const W=Object.entries(who).sort((x,y)=>y[1].t-x[1].t).slice(0,5);
  if(!all.length)return `<section class="pg">${sub(SPEND,'spending')}<div class="hero"><div><h1>No payments yet</h1><p class="lead">Record what you pay and to whom. The app compares it with the bills as you go.</p></div><div class="crd"><h2>Start with your biggest payments</h2><p>Type an amount like 12.3m, choose the stage, and save. You’ll see how far over or under you are before you save.</p><div class="act"><button class="p" data-spend>Add your first payment</button></div></div></div></section>`;
  return `<section class="pg">${sub(SPEND,'spending')}<div class="hero"><div><h1><span>Paid so far</span><b class="fg">${big(M(r.spent))}</b></h1><p class="lead">${M(left)} still to spend, out of an expected ${M(r.exp)}.</p><div class="pil" role="img" aria-label="${pc(r.spent/r.exp)} of the expected cost is paid"><i style="width:${Math.max(3,Math.min(100,r.spent/r.exp*100))}%"></i><span></span><span>${pc(r.spent/r.exp)} paid</span></div></div>${months(all.map(x=>x[1]))}</div></section>
  <section class="two"><div class="crd led"><div class="bar1"><h2>${fs?STAGE[fs].n:'Payments'}</h2><span class="m">${a.length} ${a.length===1?'payment':'payments'}, ${N(sum(a,x=>x[1].amount))}</span></div>
   <div class="find">${finder('Supplier, stage or note','Find a payment')}<select id="f-spend" data-fsel="spend" aria-label="Show one stage"><option value="">All stages</option>${used.map(s=>`<option value="${s.id}" ${fs===s.id?'selected':''}>${s.n}</option>`).join('')}</select></div>
   ${ledger(a.map(([id,x])=>({id,x,date:x.date,at:x.at,amount:x.amount,t:x.item?itemName(x):stOf(x).n,m:[x.item?stOf(x).n:'',x.block==='both'?'Both blocks':'Block '+x.block,x.who,x.note],k:'edit'})),'No payment matches that.')}</div>
  <div class="aside"><div class="crd"><h2>By stage</h2><div class="fl">${used.map(s=>{const v=rollS(s.id,B),dn=stateOf(s.id)==='done';return `<button id="f-spend-${s.id}" data-flt="spend:${s.id}" aria-pressed="${fs===s.id}" class="${dn?'done':''}"><span>${s.n}</span><b>${M(v.spent)}</b>${track(v.spent,v.plan)}<small>${diff(v.spent,v.plan,dn)}</small><small>of ${M(v.plan)}</small></button>`}).join('')}</div></div>
  ${W.length?`<div class="crd"><h2>Who you paid most</h2><div class="fl">${W.map(([k,v],i)=>`<button id="f-who-${i}" data-q="${esc(k)}" aria-pressed="${q===k}"><span>${esc(k)}</span><b>${M(v.t)}</b>${track(v.t,W[0][1].t)}<small>${v.n} ${v.n===1?'payment':'payments'}</small></button>`).join('')}</div></div>`:''}</div></section>`},
 'extra-costs'(){const ex=Object.values(R.X),left=missing(),no=MISSING.filter(m=>D.issues['miss-'+m[0]]),tot=sum(ex,x=>x.amount),all=MISSING.length,dec=all-left.length;
  return `<section class="pg">${sub(SPEND,'extra-costs')}<div class="hero"><div><h1><span>Costs the bills leave out</span><b class="fg">${big(M(tot))}</b></h1><p class="lead">Type what you expect each one to cost. It joins your final cost and selling price straight away.</p></div>
   ${gcard('Decided',`${dec}<i> of ${all}</i>`,left.length?`${left.length} still to add or rule out`:'Nothing is missing',gauge(dec/all,left.length?'or':'ink'))}</div></section>
  ${left.length?`<section><h2>Still to decide</h2><div class="tiles">${left.map(m=>`<form class="crd tl" data-quick="${m[0]}" novalidate><div class="ic">${I(ICO[m[0]]||ICO.x)}</div><h3>${m[1]}</h3><p class="m">${m[2]}</p><div class="qa"><input id="qk-${m[0]}" data-keep inputmode="decimal" autocomplete="off" placeholder="₦ Amount" aria-label="Expected cost of ${m[1]}"><button class="p" aria-label="Add ${m[1]}">Add</button></div><button type="button" class="q" data-issue="miss-${m[0]}" data-st="dismissed" aria-label="${m[1]} not needed">Not needed</button></form>`).join('')}</div></section>`:''}
  <section><div class="head"><h2>${ex.length?'In your plan':'Something else?'}</h2><button data-extra="s11">Add another cost</button></div>${ex.length?`<div class="tiles">${ex.map(x=>{const s=sum(BL,b=>x.spent[b]);return `<div class="crd tl on"><div class="ic">${I(ICO[x.k]||ICO.x)}</div><h3>${esc(x.name)}</h3><b class="x">${big(M(x.amount))}</b>${track(s,x.amount)}<p class="m">${s?`${M(s)} spent, ${diff(s,x.amount)}`:'Nothing spent yet'}<br>${esc([blockName(x.block),x.stage==='s11'?'':STAGE[x.stage].n,x.note].filter(Boolean).join(' · '))}</p><div class="act"><button data-spend="${x.stage}" data-item="x:${esc(x.id)}" data-b="${x.block}" aria-label="Add spending on ${esc(x.name)}">Add spending</button><button class="q" data-xedit="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">Edit</button></div></div>`}).join('')}</div>`:'<p class="m">Add any other cost you know about, such as insurance or security.</p>'}</section>
  ${no.length?`<section><h2>Not needed</h2><div class="sub">${no.map(m=>`<button data-issue="miss-${m[0]}" aria-label="Bring back ${m[1]}">${m[1]} <u>Undo</u></button>`).join('')}</div></section>`:''}`},
 checks(){const c=ISSUES.map(i=>({i,st:D.issues[i.id]?.state,e:i.ch?effect(i,D):0})),kind=x=>x.st?'done':!x.i.ch||Math.abs(x.e)<=1?'ask':x.e>0?'add':'save',G={add:[],save:[],ask:[],done:[]};for(const x of c)G[kind(x)].push(x);
  const open=c.length-G.done.length,net=sum([...G.add,...G.save],x=>x.e),now=R.roll(BL).plan,f=G[flt.chk]?.length?flt.chk:'',tot=k=>M(sum(G[k],x=>Math.abs(x.e)));
  const tile=(k,v,t,s)=>`<button class="crd kt ${k}" id="f-chk-${k}" data-flt="chk:${k}" aria-pressed="${f===k}" ${G[k].length?'':'disabled'}><span>${t}</span><b class="x">${big(v)}</b><small>${s}</small></button>`,n=(k,w='item')=>`${G[k].length} ${G[k].length===1?w:w+'s'}`;
  const card=({i,st,e})=>`<article class="crd ck ${st?'done':''}"><div class="hd"><span class="m">${blockName(i.b)}, <a href="#stage-${i.s.slice(1)}">${STAGE[i.s].n}</a></span>${i.ch&&Math.abs(e)>1?`<b class="tag ${e>0?'over':'good'}">${e>0?'Adds':'Saves'} ${M(Math.abs(e))}</b>`:`<b class="tag">${st?'Dealt with':'Ask'}</b>`}</div><h3>${i.t}</h3><p>${i.w}</p>${i.ch?`<p class="fix"><b>Suggested</b>${i.fix}.${Math.abs(e)>1?'':' A price you typed yourself is being used instead.'}</p>`:''}<div class="act">${st?`<b>${st==='accepted'?'Correction applied':i.ch?'Left as it is':'Checked'}</b><button class="q" data-issue="${i.id}" aria-label="Undo: ${i.t}">Undo</button>`:`${i.ch?`<button class="p" data-issue="${i.id}" data-st="accepted">Apply correction</button>`:''}<button data-issue="${i.id}" data-st="dismissed">${i.ch?'Leave as it is':'Mark as checked'}</button>`}</div></article>`;
  const NM={add:'May be missing from the bills',save:'May be priced too high',ask:'Ask your quantity surveyor',done:'Dealt with'};
  return `<section class="pg">${sub(BILL,'checks')}<div class="hero"><div><h1><span>Possible mistakes in the bills</span><b class="fg">${open?`${open}<i> to check</i>`:'All checked'}</b></h1><p class="lead">Confirm these with your quantity surveyor before you apply them. You can undo any of them.</p></div>${gcard(net?'If you apply every correction':'Your budget now',net?`${net>0?'+':'−'}${M(Math.abs(net))}`:M(now),net?`Your building budget would go from ${M(now)} to about ${M(now+net)}`:'No corrections left to apply','')}</div>
  <div class="kts" role="group" aria-label="Show one kind">${tile('add',tot('add'),'Could add',n('add'))}${tile('save',tot('save'),'Could save',n('save'))}${tile('ask',String(G.ask.length),'To ask about','No price change')}${tile('done',String(G.done.length),'Dealt with',G.done.length?'You can undo these':'None yet')}</div></section>
  ${['add','save','ask','done'].filter(k=>G[k].length&&(!f||f===k)).map(k=>`<section><h2>${NM[k]}</h2><div class="cks">${G[k].sort((x,y)=>Math.abs(y.e)-Math.abs(x.e)).map(card).join('')}</div></section>`).join('')}`},
 'selling-price'(){const P=Object.fromEntries(BL.map(b=>[b,R.price(b)])),B=bs(),miss=missing(),set=R.set,land=!miss.some(m=>m[0]==='land');
  const inp=(k,l,h)=>`<label>${l}<input id="set-${k}" data-set="${k}" data-money inputmode="decimal" autocomplete="off" placeholder="${h}" value="${set[k]==null?'':num(set[k])}"></label>`;
  const slide=(k,l,mx)=>{mx=Math.max(mx,set[k]);return `<label class="sl"><span>${l}</span><output data-live="o-${k}">${num(set[k])}%</output><input type="range" id="set-${k}" data-set="${k}" data-slide min="0" max="${mx}" step="0.5" value="${set[k]}" style="--v:${set[k]/mx*100}%"></label>`};
  const home=b=>{const p=P[b];if(!p.ok)return `<h2>${KIND[b]} home in Block ${b}</h2><p class="over">Profit and selling costs must add up to less than 100%.</p>`;
   const parts=[['c1','Building',p.build-p.outside],['c5','Land and fees',p.ground],['c2','Costs outside the bills',p.outside],['c3','Selling costs',p.sellCost],['c4','Your profit',p.recGain]].filter(x=>x[2]>.5),g=p.near&&p.near*(1-set.selling/100)-p.cost;
   const pts=[['even','Break-even',p.even],['rec','Recommended',p.rec],...(p.near?[['near','Similar home',p.near]]:[]),...(p.ask?[['ask','Your price',p.ask]]:[])].sort((x,y)=>x[2]-y[2]),lo=Math.min(...pts.map(x=>x[2])),hi=Math.max(...pts.map(x=>x[2])),w=(hi-lo)||hi*.1,a0=lo-w*.18,a1=hi+w*.18,at=v=>((v-a0)/(a1-a0)*100).toFixed(2);
   const mk=p.near?p.rec>p.near?`<p class="note">This is ${M(p.rec-p.near)} above the similar home. Selling at that price would leave you a ${g>=0?'profit':'loss'} of ${M(Math.abs(g))} per home.</p>`:`<p>This is ${p.near-p.rec<1?'the same as':M(p.near-p.rec)+' below'} the similar home${p.near-p.rec<1?'':', so you may have room to ask for more'}.</p>`:'';
   return `<div class="hd"><h2>${KIND[b]} home in Block ${b}</h2><span class="chip">${HOMES[b]} homes</span></div><b class="x">${N(p.rec)}</b>
   <div class="rul"><div class="ln" style="--e:${at(p.even)}%" role="img" aria-label="${pts.map(x=>`${x[1]} ${M(x[2])}`).join(', ')}">${pts.map(x=>`<i class="${x[0]}" style="left:${at(x[2])}%"></i>`).join('')}</div><ul>${pts.map(x=>`<li class="${x[0]}"><i></i>${x[1]}<b>${M(x[2])}</b></li>`).join('')}</ul></div>
   <div class="stk" aria-hidden="true">${parts.map(x=>`<i class="${x[0]}" data-tip="${x[1]}: ${M(x[2])}" style="width:${x[2]/p.rec*100}%"></i>`).join('')}</div><div class="kv">${parts.map(x=>`<i class="${x[0]}"></i><span>${x[1]}</span><b>${M(x[2])}</b>`).join('')}</div>${mk}${p.ask?`<p>At your price of ${N(p.ask)}, you ${p.askGain>=0?'make':'lose'} <b class="${p.askGain>=0?'good':'over'}">${M(Math.abs(p.askGain))}</b> per home.</p>`:''}`};
  const pr=b=>P[b].ask||P[b].rec,rev=sum(B,b=>pr(b)*HOMES[b]),cost=sum(B,b=>P[b].cost*HOMES[b]),sell=rev*set.selling/100,pf=rev-sell-cost,ok=B.every(b=>P[b].ok);
  return `<section class="pg"><h1>Sell each home for</h1>${set.landOff&&R.land.full?`<a class="ban" href="#land"><span><b>${M(R.land.full)} for land and fees is left out of these prices.</b> You chose this on the Land page.</span><span class="btn">Change it</span></a>`:miss.length?`<a class="ban" href="#extra-costs"><span>${land?`<b>${miss.length} ${miss.length===1?'cost is':'costs are'} still undecided.</b> The real prices may need to be higher.`:'<b>The land is not included yet.</b> These prices are too low without it.'}</span><span class="btn">${miss.length===1?'Decide it':'Decide them'}</span></a>`:''}</section>
  <section class="sell"><div class="crd dk pnl"><h2>Try different numbers</h2>${slide('profit','Profit you want',50)}${slide('selling','Agent and marketing costs',20)}
   <div class="rcp" data-live="rcp">${B.map(b=>`<div><span>${KIND[b]} home</span><b class="x">${P[b].ok?big(M(P[b].rec)):'–'}</b></div>`).join('')}</div>
   <div class="sum" data-live="sum">${ok?`<span>${pf>=0?'Your profit':'Your loss'} if you sell ${B.length>1?'all seven':'all of Block '+B[0]}</span><b class="x ${pf>=0?'good':'over'}">${big(M(Math.abs(pf)))}</b><div class="kv ksum"><span>Total sales</span><b>${M(rev)}</b><span>${R.land.full&&!set.landOff?'Building, land and fees':'Building'}</span><b>− ${M(cost)}</b><span>Selling costs</span><b>− ${M(sell)}</b></div>${B.some(b=>P[b].ask)?'<p class="m">Uses your own price where you typed one.</p>':''}`:''}</div>
   <div class="ops"><span>Share joint costs by</span>${opt('share',[['cost','Building cost'],['home','Number of homes']],set.share==='home'?'home':'cost')}</div></div>
  <div class="hs">${B.map(b=>`<div class="crd hm"><div data-live="h-${b}" class="lv">${home(b)}</div><div class="fields">${inp('near'+b,'A similar home nearby sells for','For example 150m')}${inp('ask'+b,'The price you want to ask','Optional')}</div></div>`).join('')}</div></section>`},
 land(){const L=R.land,B=bs(),imp=D.settings['land-import'],C=Object.entries(L.cats).sort((x,y)=>y[1].full-x[1].full),f=flt.land,
   a=L.all.filter(x=>(!f||(x.cat||'Other')===f)&&has(x.name,x.cat,x.who,x.note)),twice=Object.values(R.X).filter(x=>COVER[x.k]&&L.cats[COVER[x.k]]),names=[...new Set(L.all.map(x=>x.cat||'Other'))].sort();
  const add=`<div class="act"><button class="p" data-land>Add a cost</button><button data-sheet>Import from Excel</button></div>`;
  if(!L.all.length)return `<section class="pg"><div class="hero"><div><h1>What did you spend before building?</h1><p class="lead">The land, agent, legal work, approvals and drawings. These stay apart from the bills, and show what each home really costs.</p></div><div class="crd"><h2>Bring in your expense tracker</h2><p>Import your Budget and Expense Tracker file, or add the costs one at a time.</p>${add}</div></div></section>`;
  const home=b=>{const g=R.landHome(b),h=R.roll([b]).exp/HOMES[b],t=g+h;return `<div class="crd"><div class="hd"><h2>One ${KIND[b]} home</h2><span class="chip">Block ${b}</span></div><b class="x">${N(t)}</b><div class="stk" aria-hidden="true"><i class="c5" style="width:${g/t*100}%"></i><i class="c1" style="flex:1"></i></div><div class="kv"><i class="c5"></i><span>Land and fees</span><b>${N(g)}</b><i class="c1"></i><span>Building</span><b>${N(h)}</b></div></div>`};
  return `<section class="pg"><div class="head end"><div><h1><span>Spent before building</span><b class="fg">${big(M(L.paid))}</b></h1><p class="lead">${L.left>.5?`${M(L.left)} is still to pay. `:''}This stays apart from the bills.</p></div>${add}</div>
  ${twice.length?`<p class="note">You also have ${twice.map(x=>esc(x.name)).join(' and ')} in <a href="#extra-costs">Extra costs</a>. Remove it from one place, or it counts twice.</p>`:''}
  <div class="crd"><div class="big" aria-hidden="true">${C.map(([k,c],i)=>`<i class="k${i%8} ${f&&f!==k?'dim':''}" data-tip="${esc(k)}: ${M(c.full)}" style="flex:${c.full} 1 0">${c.full/L.full>.17?`<span>${esc(k)}</span>`:''}</i>`).join('')}</div>
   <div class="lgd" role="group" aria-label="Show one type of cost">${C.map(([k,c],i)=>`<button id="f-land-${i}" data-flt="land:${esc(k)}" aria-pressed="${f===k}"><i class="k${i%8}"></i><span>${esc(k)}</span><b class="x">${big(M(c.paid))}</b><small>${c.full-c.paid>.5?`${M(c.full-c.paid)} to pay`:`${c.n} ${c.n===1?'payment':'payments'}`}</small></button>`).join('')}</div>${L.out?`<p class="m">${M(L.out)} more is marked as not part of these homes.</p>`:''}</div></section>
  <section><h2>What one home costs you</h2><div class="homes">${B.map(home).join('')}</div><div class="ops rw"><div><span>Share land between homes</span>${opt('landShare',[['home','Equally'],['cost','By building cost']],R.set.landShare==='cost'?'cost':'home')}</div><div><span>In your selling prices</span>${opt('landOff',[['','Included'],['1','Left out']],R.set.landOff?'1':'')}</div></div></section>
  <section><div class="crd led"><div class="bar1"><h2>${f?esc(f):'Every cost'}</h2><span class="m">${a.length} ${a.length===1?'cost':'costs'}, ${N(sum(a,x=>x.amount))}</span></div><div class="find">${finder('Agent, approval or drawings','Find a cost')}<select id="f-land" data-fsel="land" aria-label="Show one type of cost"><option value="">All types</option>${names.map(k=>`<option ${f===k?'selected':''}>${esc(k)}</option>`).join('')}</select></div>
   ${ledger(a.map(x=>({id:x.id,x,date:x.date,at:x.at,amount:x.amount,t:x.name,m:[x.cat,x.who,x.note],k:'ledit',chip:x.out?'Not counted':'',s:x.full-x.amount>.5?`${M(x.full-x.amount)} to pay`:''})),'No cost matches that.',true)}</div></section>
  ${imp?.diff?.length?`<section><details class="crd"><summary><span><b>${imp.diff.length} ${imp.diff.length===1?'item does':'items do'} not match in your Excel file</b><small>The app uses the Expense Tracker tab. Open to compare.</small></span></summary><table class="stack"><thead><tr><th>Item</th><th>Tab</th><th class="n">Paid in that tab</th><th class="n">Budget in that tab</th><th class="n">Paid in Expense Tracker</th></tr></thead><tbody>${imp.diff.map(x=>`<tr><td>${esc(x.name)}${x.note?`<br><small class="m">${esc(x.note)}</small>`:''}</td><td data-l="Tab">${esc(x.tab)}</td><td class="n" data-l="Paid there">${N(x.paid)}</td><td class="n" data-l="Budget there">${N(x.budget)}</td><td class="n" data-l="Tracker"><b>${N(x.tracker)}</b></td></tr>`).join('')}</tbody></table><div class="act"><button data-landok>These are fine, hide this</button></div></details></section>`:''}`},
 materials(){const B=bs(),A=materials(R,STAGES.map(s=>s.id)).filter(m=>B.some(b=>m.q[b])),qt=m=>sum(B,b=>m.q[b]),of=f=>sum(A.filter(f),qt),G=[...new Set(A.map(m=>m.g))].sort(),f=G.includes(flt.mat)?flt.mat:'';
  const bags=sum(A.filter(m=>m.g==='Concrete'),m=>Math.ceil(qt(m)*(BAGS[m.n.match(/\d+/)]||0))),kg=of(m=>m.g==='Steel'&&m.u==='kg'),wall=of(m=>m.g==='Walls'),tiles=of(m=>/tiles/.test(m.n));
  const top=[['Concrete','Cement for concrete',bags.toLocaleString(),'bags'],['Steel','Steel bars',num(kg/1000,1),'tonnes'],['Walls','Hollow blocks',near(wall*10.5,10).toLocaleString(),'blocks'],['Finishes','Floor and wall tiles',Math.ceil(tiles*1.1).toLocaleString(),'m²']];
  return `<section class="pg">${sub(BILL,'materials')}<h1>Everything to buy</h1><p class="lead">Planning estimates from the bills and your changes. Confirm them before you order.</p><div class="kts" role="group" aria-label="Show one kind of material">${top.map(([g,t,v,u])=>`<button class="crd kt" id="f-top-${g}" data-flt="mat:${g}" aria-pressed="${f===g}"><span>${t}</span><b class="x">${v}</b><small>${u}</small></button>`).join('')}</div></section>
  <section><div class="crd led"><div class="find">${finder('Try door, pump or paint','Find any item in the bills')}<select id="f-mat" data-fsel="mat" aria-label="Show one kind of material" ${q.length>1?'disabled':''}><option value="">All materials</option>${G.map(g=>`<option ${f===g?'selected':''}>${g}</option>`).join('')}</select></div>${q.length>1?itemTable(BOQ):buyTable(f?A.filter(m=>m.g===f):A)}<p class="m">Costs are what the bills allow for these lines, so they can include labour. Cement for blockwork, plaster and screed is not counted here.</p></div></section>`}
};
/* pieces for the pages above */
const has=(...a)=>!q||a.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const finder=(ph,l)=>`<div class="fi">${I('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21')}<input id="q" type="search" value="${esc(q)}" placeholder="${ph}" aria-label="${l}"></div>`;
const opt=(k,a,v)=>`<div class="seg" role="group">${a.map(([x,t])=>`<button id="o-${k}-${x||0}" data-opt="${k}:${x}" aria-pressed="${v===x}">${t}</button>`).join('')}</div>`;
const MON=(y,m,o={month:'short'})=>new Date(y,m,1).toLocaleDateString('en-GB',o);
const months=a=>{const v={};for(const x of a)if(x.date){const k=x.date.slice(0,7);v[k]=(v[k]||0)+x.amount}const ks=Object.keys(v).sort();if(!ks.length)return '';
  let [y,m]=ks.at(-1).split('-').map(Number);const out=[];for(let i=0;i<8;i++){const k=`${y}-${String(m).padStart(2,'0')}`;out.unshift([k,v[k]||0,MON(y,m-1),y]);if(k<=ks[0])break;if(!--m){m=12;y--}}
  while(out.length<6){const [k]=out[0];let [Y,Mo]=k.split('-').map(Number);if(!--Mo){Mo=12;Y--}out.unshift([`${Y}-${String(Mo).padStart(2,'0')}`,0,MON(Y,Mo-1),Y])}
  const mx=Math.max(...out.map(x=>x[1]));return `<div class="crd mo"><div class="hd"><h2>Month by month</h2><span class="m">Most in one month: ${M(mx)}</span></div><div class="mb">${out.map(([k,n,l],i)=>`<div class="${n&&i===out.length-1?'now':''}" ${n?`data-tip="${l}: ${N(n)}"`:''}><b>${n?M(n):''}</b><i style="height:calc((100% - 58px)*${(n/mx).toFixed(4)})"></i><span>${l}</span></div>`).join('')}</div></div>`};
// One tappable row per payment, grouped by month (or by year for older, sparser costs).
const ledger=(a,none,yearly)=>{if(!a.length)return `<p class="empty">${none}</p>`;a=[...a].sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.at||0)-(x.at||0));const g=new Map;
  for(const r of a){const k=r.date?.slice(0,yearly?4:7)||'';g.has(k)||g.set(k,[]);g.get(k).push(r)}
  return [...g].map(([k,r])=>`<div class="lg1"><h3><span>${!k?'No date':yearly?k:MON(+k.slice(0,4),+k.slice(5)-1,{month:'long',year:'numeric'})}</span><span>${N(sum(r,x=>x.amount))}</span></h3>${r.map(x=>{const [,m,d]=(x.date||'').split('-');return `<button class="lr" data-${x.k}="${esc(x.id)}" aria-label="Edit ${esc(x.t)}, ${N(x.amount)}, ${day(x.date)}"><span class="dt">${d?`<b>${+d}</b>${MON(2000,m-1)}`:'–'}</span><span class="tx"><b>${esc(x.t)}</b>${x.chip?`<span class="chip">${x.chip}</span>`:''}<small>${esc(x.m.filter(Boolean).join(' · '))}</small></span><span class="am"><b class="x">${N(x.amount)}</b>${x.s?`<small>${x.s}</small>`:''}</span>${I('m9 6 6 6-6 6')}</button>`}).join('')}</div>`).join('')};
const ICO={land:'M3 20h18M6 20V9l6-5 6 5v11',legal:'M6 3h9l4 4v14H6zM9 12h7M9 16h5',permit:'M6 3h12v18H6zM9 12l2 2 4-4',fees:'M4 20 20 4M4 20h6M4 20v-6M14 4h6v6',kitchen:'M4 4h16v16H4zM4 11h16M9 7v1M9 14v2',wardrobe:'M5 3h14v17H5zM12 3v17M10 11v2M14 11v2M7 20v2M17 20v2',fence:'M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M2 11h20M2 17h20',paving:'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6',power:'M13 2 5 14h6l-1 8 8-12h-6z',finance:'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18',tax:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',x:'M12 5v14M5 12h14'};
const matTable=a=>{const B=bs();let g='';a=a.filter(m=>B.some(b=>m.q[b])).sort((x,y)=>x.g.localeCompare(y.g));return `<table class="stack"><thead><tr><th>Material</th>${B.map(b=>`<th class="n">Block ${b}</th>`).join('')}${B.length>1?'<th class="n">Total</th>':''}<th>In practice</th></tr></thead><tbody>${a.map(m=>{const t=sum(B,b=>m.q[b]),h=m.g!==g?`<tr class="sec"><td colspan="5">${g=m.g}</td></tr>`:'';return h+`<tr><td>${m.n}</td>${B.map(b=>`<td class="n" data-l="Block ${b}">${num(m.q[b])} ${U(m.u)}</td>`).join('')}${B.length>1?`<td class="n" data-l="Total"><b>${num(t)} ${U(m.u)}</b></td>`:''}<td data-l="In practice">${m.h?m.h(t):''}</td></tr>`}).join('')}</tbody></table>`};
const buyTable=a=>{const B=bs();let g='';a=[...a].sort((x,y)=>x.g.localeCompare(y.g));const cs=m=>sum(B,b=>m.k[b]);return `<table class="stack mt"><thead><tr><th>Material</th><th>Order about</th>${B.length>1?B.map(b=>`<th class="n">Block ${b}</th>`).join(''):''}<th class="n">Total</th><th class="n">In the bills</th></tr></thead><tbody>${a.map(m=>{const t=sum(B,b=>m.q[b]),h=m.g!==g?`<tr class="sec"><td colspan="${B.length>1?6:4}">${g=m.g}<span>${M(sum(a.filter(x=>x.g===g),cs))}</span></td></tr>`:'',w=m.h?m.h(t).replace(/^(buy )?about /,''):'';return h+`<tr><td>${m.n}</td><td data-l="Order about">${w}</td>${B.length>1?B.map(b=>`<td class="n" data-l="Block ${b}">${num(m.q[b])} ${U(m.u)}</td>`).join(''):''}<td class="n" data-l="Total"><b>${num(t)} ${U(m.u)}</b></td><td class="n" data-l="In the bills">${M(cs(m))}</td></tr>`}).join('')}</tbody></table>`};
const extraTable=a=>a.length?`<table class="stack"><thead><tr><th>Cost</th><th>Stage</th><th>Block</th><th class="n">Expected</th><th class="n">Spent</th><th></th></tr></thead><tbody>${a.map(x=>{const sp=sum(BL,b=>x.spent[b]);return `<tr><td>${esc(x.name)}${x.note?`<br><small class="m">${esc(x.note)}</small>`:''}</td><td data-l="Stage">${STAGE[x.stage].n}</td><td data-l="Block">${blockName(x.block)}</td><td class="n" data-l="Expected"><b>${N(x.amount)}</b></td><td class="n" data-l="Spent">${sp?`${N(sp)}<br>${diff(sp,x.amount)}`:'₦0'}</td><td class="a"><button class="q" data-spend="${x.stage}" data-item="x:${esc(x.id)}" data-b="${x.block}">Spend</button><button class="q" data-xedit="${esc(x.id)}">Edit</button></td></tr>`}).join('')}</tbody></table>`:'<p class="m">You have not added any yet.</p>';
const itemTable=a=>{const B=bs();if(q)a=a.filter(i=>(i.n+' '+SECTIONS[i.e]).toLowerCase().includes(q.toLowerCase()));if(!a.length)return '<p class="m">No item matches that.</p>';let g=null;
  return `<table class="stack"><thead><tr><th>Item</th><th>Quantity and price</th><th class="n">Plan</th><th class="n">Spent</th><th></th></tr></thead><tbody>${a.map(i=>{const l=R.L[i.id],pl=sum(B,b=>l[b].plan),sp=sum(B,b=>R.isp[i.id]?.[b]||0),ch=B.some(b=>l[b].changed);
   const h=i.e!==g?`<tr class="sec"><td colspan="5">${SECTIONS[g=i.e]}</td></tr>`:'';
   return h+`<tr><td>${i.n}<br><small class="m">Bill ${B.map(b=>`${b} page 2/${i[b][3]}${i[b][4]?', '+(i[b][4].length>2?i[b][4]:'item '+i[b][4]):''}`).join('; ')}</small></td><td data-l="Quantity">${i.u==='sum'?'Lump sum':B.map(b=>`${B.length>1?b+': ':''}${num(l[b].q)} ${U(i.u)} at ${N(l[b].r)}`).join('<br>')}${ch?'<br><small class="m">Changed from the bill</small>':''}</td><td class="n" data-l="Plan">${N(pl)}</td><td class="n" data-l="Spent">${sp?`${N(sp)}<br>${diff(sp,pl)}`:'₦0'}</td><td class="a"><button class="q" data-spend="${stageOf[i.e]}" data-item="${i.id}">Spend</button><button class="q" data-price="${i.id}">Change</button></td></tr>`}).join('')}</tbody></table>`};


/* cost breakdown of a stage */
const open=id=>{const c=R.C[id];return !!c&&(c.stale||!c.ok&&!c.keep)&&!bothDone(id)}, bothDone=id=>STAGE[id].do.length>0&&BL.every(b=>R.S[id][b].done);
const gap=d=>Math.abs(d)<500?'About the same':`<span class="${d>0?'over':'good'}">${M(Math.abs(d))} ${d>0?'more':'less'}</span>`;
const okBtns=id=>{const c=R.C[id],t=c.tot.A+c.tot.B;return c.ok&&!c.stale?`<b class="good">✓ Approved</b><button class="q" data-okc="${id}" data-v="no" aria-label="Undo approval of ${STAGE[id].n}">Undo</button>`:c.ok?`<button class="p" data-okc="${id}" data-v="yes">Approve ${M(t)}</button><button class="q" data-okc="${id}" data-v="no" aria-label="Undo approval of ${STAGE[id].n}">Undo</button>`:c.keep?`<b>Keeping the bill</b><button class="q" data-okc="${id}" data-v="no" aria-label="Review ${STAGE[id].n} again">Review again</button>`:`<button class="p" data-okc="${id}" data-v="yes">Approve ${M(t)}</button><button data-okc="${id}" data-v="keep">Keep the bill</button>`};
const viaSeg=()=>{const v=R.set.via||'direct';return `<div class="ops"><div class="seg" role="group" aria-label="Who buys the materials">${[['direct','I buy and hire myself'],['contractor','A contractor does it all']].map(([k,t])=>`<button id="via-${k}" data-opt="via:${k}" aria-pressed="${v===k}">${t}</button>`).join('')}</div><p class="m">${v==='direct'?'Costs only, with no contractor’s profit.':'Adds 33.5% for the contractor’s overheads, profit and VAT.'}</p></div>`};
const GR=[['m','Materials to buy'],['l','Labour and machines'],['s','Services and site costs'],['k','Kept at the bill’s price'],['c','Added by you']];
const qty=x=>Number(x.toFixed(x<10?2:1)).toLocaleString('en-NG');
const PL={bag:'bags',block:'blocks',bar:'bars',length:'lengths',bucket:'buckets',day:'days',month:'months',point:'points',t:'tonnes'};
const uq=(q,u)=>q===1||!PL[u]?(u==='t'?'tonne':U(u)):PL[u];
const srcOf=l=>!l.src?'':l.src==='*'?'An allowance, no published price found':`<a href="${l.src.startsWith('http')?l.src:RB+l.src}" target="_blank" rel="noopener" aria-label="Price source for ${esc(l.n)}">Source</a>`;
const costLine=(id,l,B)=>{const T=x=>sum(B,b=>x[b]),work=STAGE[id].do.length>0,all=l.one?BL:B.filter(b=>l.q[b]>0||l.todo&&(l.b==='both'||l.b===b)),k=all.map(b=>`${id}-c_${l.id}-${b}`),on=k.length>0&&k.every(x=>D.ticks[x]),sp=T(R.csp[id+':'+l.id]||{A:0,B:0}),a=T(l.a);
  const box=!work?'':l.one||k.length<2?`<button class="bx" id="t-${k[0]}" data-ticks="${k.join(' ')}" role="checkbox" aria-checked="${on}" aria-label="${esc(l.n)}${l.one?'':', Block '+all[0]}">${on?'✓':''}</button>`:k.map((x,j)=>`<button class="bx" id="t-${x}" data-ticks="${x}" role="checkbox" aria-checked="${!!D.ticks[x]}" aria-label="${esc(l.n)}, Block ${all[j]}">${all[j]}</button>`).join('');
  const q=l.one?l.q.A+l.q.B:T(l.q),how=l.todo?'No cost added':l.u==='sum'?'':`${qty(q)} ${uq(q,l.u)} at ${N(l.r)}${l.one&&B.length<2?', half for this block':''}`;
  const rng=l.hi&&l.r===l.r0?`Range ${N(l.lo)} to ${N(l.hi)}`:'';
  return `<div class="cl ${on?'ok':''}"><div class="bxs">${box}</div><div class="nm"><b>${esc(l.n)}</b><span>${how}${l.changed||l.r!==l.r0&&l.r0?`${how?'. ':''}Changed by you`:''}</span><span class="m">${[rng,l.note&&esc(l.note),l.r===l.r0?srcOf(l):''].filter(Boolean).join(' · ')}</span></div><div class="am"><b>${l.todo?'':N(a)}</b>${sp?`<span class="m">${N(sp)} paid<br>${diff(sp,a,on)}</span>`:''}</div><div class="ed">${l.fixed?'':`<button class="q" data-cost="${id}:${l.id}" aria-label="Change ${esc(l.n)}">Change</button>`}${work?`<button class="q" data-spend="${id}" data-item="c:${l.id}" data-b="${l.one||all.length>1?'both':all[0]}" aria-label="Add a payment for ${esc(l.n)}">Paid</button>`:''}</div></div>`};
const costCard=(id,B)=>{const c=R.C[id];if(!c)return '';const t=sum(B,b=>c.tot[b]),bill=sum(B,b=>R.S[id][b].bill),work=STAGE[id].do.length>0,vis=c.lines.filter(l=>B.some(b=>l.q[b]>0)||l.todo&&(l.b==='both'||B.includes(l.b))||l.changed),keys=B.flatMap((b,j)=>boxes(R.C,id,b).filter(l=>!l.one||!j).map(l=>`${id}-c_${l.id}-${b}`)),n=keys.filter(k=>D.ticks[k]).length,fee=sum(B,b=>c.fee[b]),guess=vis.filter(l=>l.src==='*'&&l.r===l.r0).length;
  const more=t-bill,dupF=id==='s1'&&vis.some(l=>l.id==='block9')&&Object.values(R.X).find(x=>x.k==='fence');
  return `<section id="costs"><div class="crd cost"><div class="head"><h2>Cost breakdown</h2>${viaSeg()}</div>
  <div class="cv"><div><span class="m">The bill said</span><b class="x">${big(M(bill))}</b></div><div><span class="m">At current prices</span><b class="x">${big(M(t))}</b></div><div><span class="m">Difference</span><b class="x">${gap(more)}</b></div></div>
  <div class="ban"><span>${c.ok?(c.stale?`<b>You approved ${M(sum(B,b=>c.ok[b]))}, but the breakdown now adds up to ${M(t)}.</b> Your plan still uses the approved amount.`:`<b>Approved${c.ok.at?' on '+day(new Date(c.ok.at).toISOString().slice(0,10)):''}.</b> This breakdown is now the budget for this stage.`):c.keep?'<b>You chose to keep the bill amount.</b> Your plan has not changed.':`<b>${Math.abs(more)<bill*.02?'The bill amount looks about right.':more>0?`The bill amount looks ${M(more)} too low.`:`This stage could cost ${M(-more)} less than the bill.`}</b> Your plan still uses the bill until you approve${B.length<2?'. Approving covers both blocks':''}.`}</span><span class="act">${okBtns(id)}</span></div>
  ${CNOTE[id]?`<p>${CNOTE[id]}</p>`:''}${dupF?`<p class="note">You also have “${esc(dupF.name)}” (${N(dupF.amount)}) under Extra costs. Keep the fence in only one place, so it is not counted twice.</p>`:''}
  ${id==='s1'?`<form class="fnc" data-fence><label for="fence">Fence length in metres</label><input id="fence" data-keep inputmode="decimal" placeholder="${num(D.costs.fence?.m??FENCE)}"><button>Update</button><span class="m">${D.costs.fence?`Set by you to ${num(D.costs.fence.m)}m.`:`${FENCE}m is an estimate, from the 1,918 m² the bills clear. Measure your boundary and change it.`}</span></form>`:''}
  ${work?`<div class="pg1"><div class="tr sm"><i style="width:${keys.length?n/keys.length*100:0}%"></i></div><span class="m">${n} of ${keys.length} cost boxes ticked. Tick a line when it is bought or done.</span></div>`:''}
  ${(id==='s1'?[GR[2],GR[0],GR[1],GR[3],GR[4]]:GR).map(([g,h])=>{const a=vis.filter(l=>l.g===g);return a.length?`<div class="cg"><h3>${h}<span>${N(sum(a,l=>sum(B,b=>l.a[b])))}</span></h3>${a.map(l=>costLine(id,l,B)).join('')}</div>`:''}).join('')}
  ${fee?`<div class="cg"><h3>Contractor’s overheads, profit and VAT<span>${N(fee)}</span></h3></div>`:''}
  <div class="cg tot"><h3>Total<span>${N(t)}</span></h3></div>
  <div class="act">${id==='s10'?'':`<button data-newcost="${id}">Add your own line</button>`}${c.off.length?`<button class="q" data-back="${id}">Bring back ${c.off.length} removed ${c.off.length===1?'line':'lines'}</button>`:''}</div>
  <p class="m">Prices checked ${day(PRICED)}. They are published prices, so confirm them with local quotes.${guess?` ${guess} ${guess===1?'amount is an allowance':'amounts are allowances'} with no published price, marked in the list.`:''}</p></div></section>`};

/* render, keeping the focused field as it was */
const route=()=>{const h=location.hash.slice(1),m=h.match(/^stage-(\d+)$/);return m&&STAGE['s'+m[1]]?['stage','s'+m[1]]:V[h]&&h!=='stage'?[h]:['overview']};
const model=()=>{const el=$('scene');if(!el||!Scene.start())return;el.querySelector(':scope>svg')?.remove();if($('ctl'))$('ctl').hidden=false;
  const [v,a]=route(),wide=innerWidth>900,st={};for(const s of WORK)st[s.id]={A:R.S[s.id].A.state,B:R.S[s.id].B.state};
  const pins=[...el.querySelectorAll('[data-pin]')].map(e=>({el:e,b:e.dataset.pin,s:e.dataset.s})),mid=innerWidth>1240;
  Scene.set(st,bs());Scene.mount(el,v==='stage'?{focus:STAGE[a].do.length?a:null,zoom:mid?.68:wide?.62:.95,el:.3,shift:mid?[.02,.05]:wide?[-.06,.06]:[0,.02],pins}:{shift:mid?[0,-.07]:wide?[-.1,.03]:[0,.06],zoom:mid?.63:wide?.62:.86,el:.34,pins,open:s=>location.hash='stage-'+s.slice(1),label:(s,b)=>`${STAGE[s].n}, Block ${b}: ${SN[R.S[s][b].state].toLowerCase()}`,onHover:s=>{for(const x of document.querySelectorAll('[data-hov]'))x.classList.toggle('on',x.dataset.hov===s)}})};
const render=()=>{
  const [v,a]=route(),html=V[v](a),f=document.activeElement,k=f?.id&&$('main').contains(f)?{id:f.id,v:f.value,s:f.selectionStart,e:f.selectionEnd}:null;
  const rl=document.querySelector('.bars8')?.scrollLeft,kp=[...$('main').querySelectorAll('[data-keep]')].filter(e=>e.value).map(e=>[e.id,e.value]),dt=!!$('main').querySelector('details[open]');gid=0;$('tip').hidden=true;
  $('nav').innerHTML=NAV.map(t=>`<a href="#${t[0]}" ${t[0]===(GROUP[v]||v)?'aria-current="page"':''}>${t[2]}${t[1]}</a>`).join('');
  $('main').innerHTML=html;for(const [id,x] of kp)if($(id))$(id).value=x;if(dt&&$('main').querySelector('details'))$('main').querySelector('details').open=true;if(rl)document.querySelector('.bars8')?.scrollTo(rl,0);model();
  for(const b of document.querySelectorAll('[data-block]'))b.setAttribute('aria-pressed',b.dataset.block===block);
  if(k){const e=$(k.id);if(e){e.focus({preventScroll:true});if(e.tagName==='INPUT'){e.value=k.v;try{e.setSelectionRange(k.s,k.e)}catch{}}}}
};
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const smooth=f=>{if(document.startViewTransition&&!calm.matches&&!document.hidden){const t=document.startViewTransition(f);t.ready?.catch(()=>{});t.finished?.catch(()=>{})}else f()};
let it;const enter=()=>{const m=$('main');m.classList.add('in');clearTimeout(it);it=setTimeout(()=>m.classList.remove('in'),2600)};
let raf;const refresh=()=>{R=calc(D);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(moving){moving=false;smooth(render)}else render()})};
const count=()=>{const e=document.querySelector('[data-count]');if(!e||calm.matches)return;const n=+e.dataset.count,t0=performance.now(),s=t=>{if(!e.isConnected)return;const x=Math.min(1,(t-t0)/1100),y=1-(1-x)**4;e.innerHTML=big(x<1?'₦'+(n*y/1e6).toFixed(1)+'m':M(n));if(x<1)requestAnimationFrame(s)};requestAnimationFrame(s)};
self.sceneReady=()=>model();

/* dialogs */
const stageOpts=STAGES.map(s=>`<option value="${s.id}">${s.n}</option>`).join('');$('spStage').innerHTML=$('exStage').innerHTML=stageOpts;
const fillItems=v=>{const s=$('spStage').value,ex=Object.values(R.X).filter(x=>x.stage===s);let g='';for(const e of STAGE[s].e)g+=`<optgroup label="${R.C[s]?'Bill: ':''}${SECTIONS[e]}">${BOQ.filter(i=>i.e===e).map(i=>`<option value="${i.id}">${i.n}</option>`).join('')}</optgroup>`;
  $('spItem').innerHTML=`<option value="">The stage in general</option>${ex.length?`<optgroup label="Costs you added">${ex.map(x=>`<option value="x:${esc(x.id)}">${esc(x.name)}</option>`).join('')}</optgroup>`:''}${R.C[s]&&s!=='s10'?`<optgroup label="Cost breakdown">${R.C[s].lines.map(l=>`<option value="c:${l.id}">${esc(l.n)}</option>`).join('')}</optgroup>`:''}${g}`;$('spItem').value=v||'';if($('spItem').selectedIndex<0)$('spItem').value=''};
let sp={},xe={},pr=null,dateTouched=false;
const preview=()=>{const a=parse($('spAmount').value),s=$('spStage').value,b=$('spBlock').value,it=$('spItem').value;
  if(!(a>0)){$('spPrev').hidden=true;return}$('spPrev').hidden=false;
  const D2={...D,spends:{...D.spends,[sp.id||'new']:{amount:a,stage:s,block:b,item:it}}},R2=calc(D2),B=b==='both'?BL:[b];
  const isC=it.startsWith('c:'),cl=isC&&R2.C[s]?.lines.find(l=>l.id===it.slice(2)),isX=it.startsWith('x:'),src=!it?null:isX?R2.X[it.slice(2)]:null;
  const pl=!it?R2.roll(B,[s]).bill||R2.roll(B,[s]).plan:sum(B,k=>isC?cl?.a[k]||0:isX?src?.plan[k]||0:R2.L[it][k].plan),n=!it?R2.roll(B,[s]).spent:sum(B,k=>isC?R2.csp[s+':'+it.slice(2)]?.[k]||0:isX?src?.spent[k]||0:R2.isp[it]?.[k]||0);
  $('spPrev').innerHTML=`After this: <b>${N(n)}</b> spent of ${N(pl)}. ${pl||n?diff(n,pl):''}`};
const pick=()=>{for(const b of document.querySelectorAll('[data-pk]'))b.setAttribute('aria-pressed',b.dataset.pk===$('spBlock').value)};
const openSpend=(o={})=>{sp={id:o.id};$('spT').textContent=o.id?'Edit spending':'Add spending';$('spStage').value=o.stage||'s2';$('spBlock').value=o.block||(block==='both'?'A':block);fillItems(o.item);$('spAmount').value=o.amount?num(o.amount):'';$('spDate').value=o.date||today();dateTouched=!!o.id;$('spWho').value=o.who||'';$('spNote').value=o.note||'';$('spErr').textContent='';$('spDel').hidden=!o.id;pick();$('spMore').hidden=!!o.id;preview();$('spendDlg').open||$('spendDlg').showModal();$('spAmount').focus()};
const openExtra=(o={})=>{xe={id:o.id,k:o.k};$('exT').textContent=o.id?'Edit this cost':'Add a cost';$('exName').value=o.name||'';$('exAmount').value=o.amount?num(o.amount):'';$('exStage').value=o.stage||'s11';$('exBlock').value=o.block||'both';$('exNote').value=o.note||'';$('exErr').textContent='';$('exDel').hidden=!o.id;$('extraDlg').open||$('extraDlg').showModal();(o.name?$('exAmount'):$('exName')).focus()};
const openPrice=id=>{pr=id;const i=ITEM[id],l=R.L[id],B=bs(),lump=i.u==='sum';$('prSub').textContent=i.n+(U(i.u)?`, measured in ${U(i.u)}`:'');
  for(const b of BL){$('prQ'+b).value=num(l[b].q);$('prR'+b).value=num(l[b].r);$(`prQ${b}l`).hidden=lump||!B.includes(b);$(`prR${b}l`).hidden=!B.includes(b);$(`prR${b}l`).firstChild.textContent=`Block ${b} ${lump?'amount':'price each'} (₦)`}
  const k=matKey(i),n=k?BOQ.filter(j=>matKey(j)===k).length:0;$('prAllL').hidden=n<2;$('prAll').checked=false;$('prAllT').textContent=`Use the new price for all ${n} lines of ${k}`;$('prErr').textContent='';$('priceDlg').showModal()};
$('spendForm').onsubmit=async e=>{e.preventDefault();const more=e.submitter?.value==='more',a=parse($('spAmount').value);
  if(!(a>0)){$('spErr').textContent='Type the amount, for example 12,300,000 or 12.3m.';$('spAmount').focus();return}
  const id=sp.id||newId(),x={amount:a,stage:$('spStage').value,block:$('spBlock').value,item:$('spItem').value,date:dateTouched&&$('spDate').value?$('spDate').value:today(),who:$('spWho').value.trim(),note:$('spNote').value.trim(),at:D.spends[sp.id]?.at||Date.now()};
  const wake=(x.block==='both'?BL:[x.block]).filter(b=>STAGE[x.stage].do.length&&R.S[x.stage][b].state==='todo');
  sp.id=id;if(!await write('spends/'+id,x)){$('spErr').textContent='Not saved. Your entry is still here, so you can try again.';return}
  if(more)openSpend({stage:x.stage,block:x.block});else $('spendDlg').close();for(const b of wake)if(D.ticks[`${x.stage}-start-${b}`]?.v!=='doing')await write(`ticks/${x.stage}-start-${b}`,{v:'doing',at:Date.now()});
  toast(`${N(a)} saved.${wake.length?` ${STAGE[x.stage].n} is now in progress.`:''}`)};
$('spDel').onclick=async()=>{const id=sp.id,o={...D.spends[id]};if(await write('spends/'+id)){$('spendDlg').close();toast('Spending deleted.','Undo',()=>write('spends/'+id,o))}};
$('extraForm').onsubmit=async e=>{e.preventDefault();const n=$('exName').value.trim(),a=parse($('exAmount').value);
  if(!n||!(a>0)){$('exErr').textContent=!n?'Give this cost a name.':'Type the expected cost, for example 5,000,000 or 5m.';return}
  const x={name:n,amount:a,stage:$('exStage').value,block:$('exBlock').value,note:$('exNote').value.trim(),at:D.extras[xe.id]?.at||Date.now()};if(xe.k)x.k=xe.k;xe.id??=newId();
  if(await write('extras/'+xe.id,x)){$('extraDlg').close();toast(`${n} added to your plan.`)}else $('exErr').textContent='Not saved. Try again.'};
$('exDel').onclick=async()=>{const id=xe.id,o={...D.extras[id]};if(await write('extras/'+id)){$('extraDlg').close();toast('Cost deleted.','Undo',()=>write('extras/'+id,o))}};
let cd={};
const openCost=(id,lid)=>{const l=lid?R.C[id].lines.find(x=>x.id===lid):null,own=!l||!!l.own,lump=l&&!own&&l.u==='sum'&&!l.px,one=!!l?.one;cd={id,l,own,one,lump};
  $('coT').textContent=!l?'Add your own line':own?'Edit your line':'Change this line';$('coNameL').hidden=!own;$('coUnitL').hidden=!own;$('coSub').textContent=own?`This adds a box to ${STAGE[id].n}. Leave the price empty if you only want something to tick off.`:l.n;
  $('coName').value=l?.n||'';$('coUnit').value=l?.u&&l.u!=='nr'?l.u:'';
  $('coQAl').firstElementChild.textContent=one?'Quantity for the whole site':lump?'Block A amount (₦)':'Block A quantity';$('coQBl').firstElementChild.textContent=lump?'Block B amount (₦)':'Block B quantity';$('coQBl').hidden=one;$('coRl').hidden=lump;
  $('coQA').value=l?num(one?l.q.A+l.q.B:l.q.A):'';$('coQB').value=l?num(l.q.B):'';$('coR').value=l&&!l.todo||l?.r?num(l.r):'';
  $('coAllL').hidden=!l?.px;$('coAll').checked=true;$('coDel').textContent=own?'Delete':'Remove this line';$('coDel').hidden=!l;$('coReset').hidden=!l?.changed;$('coErr').textContent='';$('costDlg').showModal();$(own?'coName':one||lump?'coQA':'coR').focus()};
$('costForm').onsubmit=async e=>{e.preventDefault();const {id,l,own,one,lump}=cd,v=i=>{const t=$(i).value.trim();return t?parse(t):0},qa=v('coQA'),qb=one?0:v('coQB'),pr=lump?1:v('coR'),bad=t=>{$('coErr').textContent=t};
  if(![qa,qb,pr].every(x=>x>=0&&x<1e12))return bad('Use numbers only, for example 1,100.');
  const jobs=[];
  if(own){const n=$('coName').value.trim().slice(0,120);if(!n)return bad('Give this line a name.');if(pr>0&&!(qa+qb>0))return bad('Type a quantity too. Use 1 for a single amount.');if(qa+qb>0&&!pr)return bad('Type the price each too, or leave the quantities empty.');
    const old=l&&D.costs[l.own];jobs.push([ 'costs/'+(l?l.own:'c-'+newId()),{stage:id,name:n,u:$('coUnit').value.trim().slice(0,20)||'nr',A:qa,B:qb,r:pr,b:qa+qb>0?'both':old?.b||block,at:old?.at||Date.now()}])}
  else{const k=`l-${id}-${l.id}`,o={...D.costs[k]};delete o.off;const A=one?qa/2:qa,Bq=one?qa/2:qb;if(A!==l.q.A||Bq!==l.q.B){o.A=A;o.B=Bq}
    if(!lump&&pr!==l.r){if(l.px&&$('coAll').checked){delete o.r;jobs.push(['costs/p-'+l.px,{r:pr}])}else o.r=pr}
    if(Object.keys(o).length)jobs.push(['costs/'+k,o]);else if(D.costs[k])jobs.push(['costs/'+k,null])}
  if(!jobs.length||await writeAll(jobs)){$('costDlg').close();if(jobs.length)toast(own?`${$('coName').value.trim()} saved.`:'Breakdown updated.')}else bad('Not saved. Try again.')};
$('coDel').onclick=async()=>{const {id,l}=cd,p='costs/'+(l.own||`l-${id}-${l.id}`),o=D.costs[p.slice(6)]?{...D.costs[p.slice(6)]}:null;if(await write(p,l.own?null:{...o,off:true})){$('costDlg').close();toast(`${l.n} removed.`,'Undo',()=>write(p,o))}};
$('coReset').onclick=async()=>{const {id,l}=cd;if(await write(`costs/l-${id}-${l.id}`)){$('costDlg').close();toast('Back to the suggested figures.')}};
const approve=async(id,v)=>{const c=R.C[id],p='costs/ok-'+id,o=D.costs['ok-'+id]?{...D.costs['ok-'+id]}:null;
  if(await write(p,v==='no'?null:{...c.tot,at:Date.now(),...(v==='keep'?{keep:true}:c.bore?{bore:true}:{})}))toast(v==='yes'?`${M(c.tot.A+c.tot.B)} approved for ${STAGE[id].n}. Your plan and selling prices are updated.`:v==='keep'?`Keeping the bill for ${STAGE[id].n}.`:'Approval removed. Your plan uses the bill again.','Undo',()=>write(p,o))};
$('finForm').onsubmit=async e=>{e.preventDefault();const f=fin;$('finDlg').close();if(await writeAll(f.a.map(x=>['ticks/'+x.k,{at:Date.now()}])))move(f.id,f.B,'done',true)};
let la={},shIn=null;
const openLand=(o={})=>{la={id:o.id};$('laT').textContent=o.id?'Edit this cost':'Add a cost';$('laName').value=o.name||'';$('laAmount').value=o.id?num(o.amount):'';$('laBudget').value=o.budget>o.amount?num(o.budget):'';$('laCat').value=o.cat||'Land';$('laDate').value=o.id?o.date||'':today();$('laWho').value=o.who||'';$('laNote').value=o.note||'';$('laIn').checked=!o.out;$('laErr').textContent='';$('laDel').hidden=!o.id;$('landDlg').showModal();(o.id?$('laAmount'):$('laName')).focus()};
$('landForm').onsubmit=async e=>{e.preventDefault();const name=$('laName').value.trim(),a=$('laAmount').value.trim()?parse($('laAmount').value):0,b=$('laBudget').value.trim()?parse($('laBudget').value):a;
  if(!name||!(a>=0)||!(b>=0)||!(a||b)){$('laErr').textContent=!name?'Give this cost a name.':'Type the amount, for example 6,000,000 or 6m.';return}
  const x={...D.land[la.id],name,amount:a,budget:Math.max(a,b),cat:$('laCat').value.trim()||'Other',date:$('laDate').value,who:$('laWho').value.trim(),note:$('laNote').value.trim(),at:D.land[la.id]?.at||Date.now()};if($('laIn').checked)delete x.out;else x.out=true;la.id??=newId();
  if(await write('land/'+la.id,x)){$('landDlg').close();toast(`${name} saved.`)}else $('laErr').textContent='Not saved. Try again.'};
$('laDel').onclick=async()=>{const id=la.id,o={...D.land[id]};if(await write('land/'+id)){$('landDlg').close();toast('Cost deleted.','Undo',()=>write('land/'+id,o))}};
/* reading the Budget and Expense Tracker workbook. It is read in this browser; only the rows are saved. */
const hash=s=>{let a=5381,b=52711;for(const c of s){const n=c.codePointAt(0);a=Math.imul(a,33)^n;b=Math.imul(b,31)+n|0}return (a>>>0).toString(36)+(b>>>0).toString(36)};
const readSheet=wb=>{
  const rows=n=>{const s=wb.SheetNames.find(x=>x.toLowerCase().includes(n));return s?XLSX.utils.sheet_to_json(wb.Sheets[s],{defval:'',raw:true}).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k.trim().toLowerCase(),v]))):null};
  const T=v=>String(v??'').trim().slice(0,600),A=v=>typeof v==='number'?Math.max(0,v):Math.max(0,parse(v)||0),
    date=v=>{if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);return d?[d.y,d.m,d.d].map(x=>String(x).padStart(2,'0')).join('-'):''}return T(v).match(/^\d{4}-\d\d-\d\d/)?.[0]||''},key=s=>T(s).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,20);
  const main=rows('expense tracker');if(!main)return null;const out=[],seen={},tot={};
  main.forEach((r,i)=>{const name=T(r.item),amount=A(r['amount paid']),budget=Math.max(amount,A(r['estimated budget']));if(!name||!(amount||budget))return;
    const d=date(r.date),k=hash(d+'|'+name.toLowerCase()),n=seen[k]=(seen[k]||0)+1;tot[key(name)]=(tot[key(name)]||0)+amount;
    out.push(['x'+k+(n>1?'-'+n:''),{name,amount,budget,cat:T(r.category)||'Other',date:d,who:T(r['owner/vendor']),note:T(r.notes),phase:T(r.phase),at:Date.now()+i}])});
  const diff=[['phase 1 budget','Phase 1 Budget'],['approval budget','Approval Budget']].flatMap(([s,tab])=>(rows(s)||[]).filter(r=>T(r.item)).map(r=>({name:T(r.item),tab,paid:A(r['amount paid']),budget:A(r['estimated budget']),note:T(r.notes),tracker:tot[key(r.item)]||0})).filter(x=>Math.abs(x.paid-x.tracker)>.5));
  return {out,diff}};
const openSheet=async f=>{let r;try{if(f.size>8e6)throw 0;toast('Reading your sheet…');await loadX();r=readSheet(XLSX.read(await f.arrayBuffer()))}catch{toast('That file could not be read. Save it as .xlsx and try again.');return}
  if(!r?.out.length){toast('No “Expense Tracker” tab with payments was found in that file.');return}
  const fresh=r.out.filter(([id])=>!D.land[id]),had=r.out.length-fresh.length;shIn={...r,fresh};$('toast').hidden=true;
  $('shBody').innerHTML=`<p><b>${fresh.length} ${fresh.length===1?'cost':'costs'}, ${N(sum(fresh,x=>x[1].amount))} paid</b>, from your Expense Tracker tab.${had?` ${had} already here will be left as they are.`:''}</p>${fresh.length?`<div class="shl">${fresh.map(([,x])=>`<div class="pay"><div><b>${esc(x.name)}</b><br><span class="m">${esc([x.cat,day(x.date)].join(' · '))}</span></div><b>${N(x.amount)}</b></div>`).join('')}</div>`:''}<p class="m">Your Phase 1 Budget and Approval Budget tabs repeat these items, so they are compared, not added again.${r.diff.length?` ${r.diff.length} ${r.diff.length===1?'item differs':'items differ'}, and will be listed on the page.`:''}</p>`;
  $('shGo').disabled=!fresh.length;$('sheetDlg').showModal()};
$('sheetForm').onsubmit=async e=>{e.preventDefault();$('shGo').disabled=true;const n=shIn.fresh.length;
  if(await writeAll([...shIn.fresh.map(([id,x])=>['land/'+id,x]),['settings/land-import',{at:Date.now(),diff:shIn.diff}]])){$('sheetDlg').close();toast(`${n} ${n===1?'cost':'costs'} added.`)}else $('shGo').disabled=false};
$('priceForm').onsubmit=async e=>{e.preventDefault();const i=ITEM[pr],B=bs(),v={};
  for(const b of B){v[b]={q:parse($('prQ'+b).value),r:parse($('prR'+b).value)};if(!(v[b].q>=0&&v[b].r>=0)){$('prErr').textContent='Use numbers only, for example 2,800.';return}}
  let ok=true;const l=R.L[pr],jobs=[];for(const b of B){const o={...D.prices[pr+'-'+b]};if(v[b].q!==l[b].q)o.q=v[b].q;if(v[b].r!==l[b].r)o.r=v[b].r;if(Object.keys(o).length)jobs.push([pr+'-'+b,o]);
    if($('prAll').checked)for(const j of BOQ)if(j!==i&&matKey(j)===matKey(i))jobs.push([j.id+'-'+b,{...D.prices[j.id+'-'+b],r:v[b].r}])}
  $('prErr').textContent=jobs.length>4?'Saving…':'';for(const [k,o] of jobs)if(ok)ok=await write('prices/'+k,o);
  if(ok){$('priceDlg').close();toast('Plan updated.')}else $('prErr').textContent='Not everything was saved. Try again.'};
$('prReset').onclick=async()=>{for(const b of bs())if(D.prices[pr+'-'+b])await write('prices/'+pr+'-'+b);$('priceDlg').close();toast('Your typed changes to this item were removed.')};
$('spendForm').oninput=e=>{if(e.target.id==='spStage')fillItems();if(e.target.id==='spDate')dateTouched=true;preview()};
for(const i of ['spAmount','exAmount','laAmount','laBudget'])$(i).onblur=e=>{const n=parse(e.target.value);if(n>=0)e.target.value=num(n)};

/* spreadsheet */
const loadX=()=>window.XLSX?Promise.resolve():new Promise((y,n)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=y;s.onerror=n;document.head.append(s)});
const book=()=>{const W=XLSX.utils.book_new(),add=(n,r,w)=>{const s=XLSX.utils.aoa_to_sheet(r);s['!cols']=w.map(wch=>({wch}));XLSX.utils.book_append_sheet(W,s,n)},r=x=>Math.round(x*100)/100;
  add('Stages',[['Stage','Block','Bill','Plan now','Spent','Spent minus bill','Expected final cost','Status'],...STAGES.flatMap(s=>BL.map(b=>{const v=R.S[s.id][b];return [s.n,b,r(v.bill),r(v.plan),r(v.spent),r(v.spent-v.bill),r(v.exp),SN[v.state]]}))],[34,7,16,16,16,18,20,13]);
  add('Spending',[['Date','Stage','Block','For','Paid to','Note','Amount'],...Object.values(D.spends).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(x=>[x.date,(STAGE[x.stage]||STAGE.s11).n,x.block,itemName(x),x.who,x.note,x.amount])],[12,30,8,44,24,30,16]);
  add('Extra costs',[['Cost','Stage','Block','Expected','Spent','Note'],...Object.values(R.X).map(x=>[x.name,STAGE[x.stage].n,x.block,x.amount,r(x.spent.A+x.spent.B),x.note])],[34,30,8,16,16,30]);
  add('Land and fees',[['Date','Category','Cost','Paid','Still to pay','Paid to','Note','Counted'],...R.land.all.map(x=>[x.date,x.cat,x.name,x.amount,x.full-x.amount,x.who,x.note,x.out?'No':'Yes'])],[12,14,44,16,16,22,44,9]);
  add('Bill items',[['Section','Item','Block','Quantity','Unit','Price each','Bill amount','Plan now','Spent'],...BOQ.flatMap(i=>BL.map(b=>{const l=R.L[i.id][b];return [SECTIONS[i.e],i.n,b,l.q,U(i.u),l.r,l.bill,r(l.plan),r(R.isp[i.id]?.[b]||0)]}))],[28,54,7,11,8,14,16,16,16]);
  add('Cost breakdown',[['Stage','Line','Block','Quantity','Unit','Price each','Cost','Paid','Ticked'],...STAGES.flatMap(s=>(R.C[s.id]?.lines||[]).flatMap(l=>BL.filter(b=>l.q[b]>0||l.todo).map(b=>[s.n,l.n,b,l.q[b],U(l.u),l.r,r(l.a[b]),r(R.csp[s.id+':'+l.id]?.[b]||0),D.ticks[`${s.id}-c_${l.id}-${b}`]?'Yes':'No'])))],[30,54,7,11,9,14,16,16,8]);
  add('Selling price',[['Home','Cost per home','Break-even','Recommended','Profit per home','Your price'],...BL.map(b=>{const p=R.price(b);return [KIND[b]+' (Block '+b+')',r(p.cost),r(p.even),p.ok?p.rec:'',p.ok?r(p.recGain):'',p.ask||'']})],[20,18,18,18,18,18]);
  return XLSX.write(W,{type:'array',bookType:'xlsx'})};
const save=async(filename,data,type)=>{
  if(dl)return dl.save({filename,data});
  if(self.claude?.use)throw 0;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const offer=async(f,ok)=>{try{await f();toast(ok)}catch(e){if(e?.code!=='declined')toast('The file could not be saved. Try again, or open the page in another browser.')}};
const exportX=()=>offer(async()=>{await loadX();await save(`build-tracker-${today()}.xlsx`,book(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')},'Spreadsheet saved.');
const backup=()=>offer(()=>save(`build-tracker-backup-${today()}.json`,JSON.stringify({app:'seven-homes',v:1,data:D}),'application/json'),'Backup saved.');
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x);
const restoreFile=async f=>{let d;try{d=JSON.parse(await f.text());if(d.app!=='seven-homes'||!isO(d.data))throw 0}catch{toast('That is not a backup from this app.');return}
  const jobs=[];for(const c of COLS)if(isO(d.data[c]))for(const [id,x] of Object.entries(d.data[c])){if(!/^[\w-]{1,80}$/.test(id)||!isO(x))continue;if(c==='land'&&!(x.amount>=0&&x.budget>=0))continue;if((c==='spends'||c==='extras')&&!(typeof x.amount==='number'&&x.amount>0&&['A','B','both'].includes(x.block)))continue;jobs.push([c+'/'+id,x])}
  if(!jobs.length){toast('That backup has no entries in it.');return}
  toast(`Restoring ${jobs.length} entries…`);if(await writeAll(jobs))toast(`${jobs.length} entries restored.`)};

/* events */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('close' in d)b.closest('dialog').close();
  else if(d.pk){$('spBlock').value=d.pk;pick();preview()}
  else if(d.block){block=d.block;try{localStorage.setItem('block',block)}catch{}smooth(render)}
  else if(d.move){const [id,B]=d.card.split(':');if([...B].some(x=>R.S[id][x].state!==d.move))move(id,[...B],d.move)}
  else if('spend' in d){const [v,a]=route(),on=cards().find(x=>x.st==='doing');openSpend({stage:d.spend||(v==='stage'?a:on?.s.id)||undefined,item:d.item,block:d.b})}
  else if(d.edit&&D.spends[d.edit])openSpend({...D.spends[d.edit],id:d.edit});
  else if('extra' in d)openExtra({stage:d.extra});
  else if(d.xedit&&D.extras[d.xedit])openExtra({...D.extras[d.xedit],id:d.xedit});
  else if('land' in d)openLand();
  else if('sheet' in d)$('xls').click();
  else if(d.flt){const i=d.flt.indexOf(':'),k=d.flt.slice(0,i),x=d.flt.slice(i+1);flt[k]=flt[k]===x?'':x;if(k==='mat')q='';render()}
  else if(d.q){q=q===d.q?'':d.q;render()}
  else if(d.opt){const [k,x]=d.opt.split(':'),s={...D.settings.main};s[k]=k==='landOff'?!!x:x;write('settings/main',s)}
  else if('landok' in d)write('settings/land-import');
  else if(d.ledit&&D.land[d.ledit])openLand({...D.land[d.ledit],id:d.ledit});
  else if(d.miss){const m=MISSING.find(x=>x[0]===d.miss);openExtra({name:m[1],k:m[0]})}
  else if(d.price)openPrice(d.price);
  else if(d.tick){const [id,,b]=d.tick.split('-');if(!D.ticks[d.tick]&&D.ticks[`${id}-start-${b}`]?.v==='todo')write(`ticks/${id}-start-${b}`,{v:'doing',at:Date.now()});write('ticks/'+d.tick,D.ticks[d.tick]?null:{at:Date.now()})}
  else if(d.ticks){const ks=d.ticks.split(' '),on=ks.every(k=>D.ticks[k]),now=Date.now(),J=[];for(const k of ks){const [id,,b]=k.split('-');if(!on&&D.ticks[`${id}-start-${b}`]?.v==='todo')J.push([`ticks/${id}-start-${b}`,{v:'doing',at:now}]);J.push(['ticks/'+k,on?null:{at:now}])}
    const id=ks[0].split('-')[0],B=[...new Set(ks.map(k=>k.split('-')[2]))].filter(b=>!R.S[id][b].done),last=!on&&B.length>0&&openBoxes(id,B).every(x=>ks.includes(x.k));writeAll(J).then(ok=>{if(ok&&last)toast(`Every box in ${STAGE[id].n} is ticked for ${bn(B)==='Both blocks'?'both blocks':bn(B)}.`,'Mark finished',()=>move(id,B,'done'))})}
  else if(d.cost)openCost(...d.cost.split(':'));
  else if(d.newcost)openCost(d.newcost);
  else if(d.okc)approve(d.okc,d.v);
  else if(d.back)writeAll(R.C[d.back].off.map(l=>{const k=`l-${d.back}-${l.id}`,o={...D.costs[k]};delete o.off;return ['costs/'+k,Object.keys(o).length?o:null]}));
  else if(d.issue)write('issues/'+d.issue,d.st?{state:d.st,at:Date.now()}:null);
  else if(d.look){look=d.look;Scene.look(look);document.body.dataset.look=look;for(const x of document.querySelectorAll('[data-look]'))x.setAttribute('aria-pressed',x.dataset.look===look)}
  else if(d.turn)Scene.turn(d.turn*Math.PI/6);
  else if('export' in d)exportX();else if('backup' in d)backup();else if('restore' in d)$('file').click();else if('out' in d)signOut();else if(d.bring)bring(d.bring==='yes')});
$('xls').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openSheet(f)};
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)restoreFile(f)};
for(const i of ['spendDlg','extraDlg','priceDlg'])$(i).addEventListener('click',e=>{if(e.target===$(i)&&i==='priceDlg')$(i).close()});
document.addEventListener('mouseover',e=>{const a=e.target.closest?.('[data-hov]');if(Scene.ok()&&a&&a!==e.relatedTarget?.closest?.('[data-hov]'))Scene.hover(a.dataset.hov)});
document.addEventListener('mouseout',e=>{if(Scene.ok()&&e.target.closest?.('[data-hov]')&&!e.relatedTarget?.closest?.('[data-hov]'))Scene.hover(null)});
let drag=null;const unhit=()=>document.querySelectorAll('.hit').forEach(x=>x.classList.remove('hit'));
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('[data-key]');if(!c)return;drag=c.dataset.key;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag);e.dataTransfer.setDragImage(c,20,20);requestAnimationFrame(()=>c.classList.add('drag'))});
document.addEventListener('dragover',e=>{const c=drag&&e.target.closest?.('[data-col]');if(!c)return;e.preventDefault();if(!c.classList.contains('hit')){unhit();c.classList.add('hit')}});
document.addEventListener('drop',e=>{const c=drag&&e.target.closest?.('[data-col]');if(!c)return;e.preventDefault();const [id,B]=drag.split(':');if([...B].some(x=>R.S[id][x].state!==c.dataset.col))move(id,[...B],c.dataset.col)});
document.addEventListener('dragend',()=>{drag=null;unhit();document.querySelector('.drag')?.classList.remove('drag')});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;render()}});
// Sliders show their effect while they move, and save when let go.
document.addEventListener('input',e=>{const t=e.target,k=t.dataset?.set;if(t.dataset?.slide==null)return;D.settings={...D.settings,main:{...D.settings.main,[k]:+t.value}};R=calc(D);t.style.setProperty('--v',t.value/t.max*100+'%');
  const x=document.createElement('template');x.innerHTML=V['selling-price']();for(const n of x.content.querySelectorAll('[data-live]')){const o=document.querySelector(`main [data-live="${n.dataset.live}"]`);if(o)o.innerHTML=n.innerHTML}});
document.addEventListener('submit',e=>{if(e.target.dataset?.fence==null)return;e.preventDefault();const i=$('fence'),n=parse(i.value);if(!(n>=0&&n<1e5)){toast('Type the length in metres, for example 120.');return}i.value='';write('costs/fence',{m:n})});
document.addEventListener('submit',async e=>{const f=e.target,k=f.dataset?.quick;if(!k)return;e.preventDefault();const i=f.querySelector('input'),a=parse(i.value),m=MISSING.find(x=>x[0]===k),b=f.querySelector('.p');
  if(!(a>0)){toast('Type the amount, for example 5,000,000 or 5m.');i.focus();return}b.disabled=true;const id=newId();
  if(await write('extras/'+id,{name:m[1],amount:a,stage:'s11',block:'both',note:'',k,at:Date.now()}))toast(`${m[1]} added to your plan.`,'Undo',()=>write('extras/'+id));else b.disabled=false});
document.addEventListener('change',e=>{const s=e.target.dataset?.fsel;if(s){flt[s]=e.target.value;render()}});
document.addEventListener('change',e=>{const k=e.target.dataset?.set;if(!k)return;const s={...D.settings.main},t=e.target;
  if(!t.value.trim()&&t.dataset.money!=null)delete s[k];else{const n=parse(t.value.replace('%',''));if(!(n>=0)||(t.dataset.money==null&&n>=100)){toast(t.dataset.money!=null?'Type a price, for example 150m.':'Type a percentage from 0 to 99.');return}s[k]=n;if(t.type!=='range')t.value=num(n)}
  write('settings/main',s)});
addEventListener('hashchange',()=>{q='';flt={};document.activeElement?.blur();if(look!=='today'){document.body.dataset.look=look='today';Scene.ok()&&Scene.look(look)}smooth(()=>{enter();render();scrollTo(0,0);count()})});
// Names and amounts for the chart bars.
document.addEventListener('pointermove',e=>{const t=$('tip'),b=e.pointerType==='mouse'&&e.target.closest?.('[data-tip]');t.hidden=!b;if(b){t.textContent=b.dataset.tip;t.style.transform=`translate(${Math.min(e.clientX+14,innerWidth-244)}px,${e.clientY-t.offsetHeight-12}px)`}});

/* keep an open form through a page update */
const FORM={spendDlg:['spAmount','spStage','spBlock','spItem','spDate','spWho','spNote'],extraDlg:['exName','exAmount','exStage','exBlock','exNote'],priceDlg:['prQA','prRA','prQB','prRB']};
self.claude?.hot?.snapshot(()=>{const d=Object.keys(FORM).find(k=>$(k).open);return d?{d,sp,xe,pr,dateTouched,f:FORM[d].map(i=>$(i).value)}:{}});
const restore=()=>{const s=draft;draft=null;if(!s?.d)return;if(s.d==='spendDlg'){openSpend({...s.sp,stage:s.f[1]});fillItems(s.f[3])}else if(s.d==='extraDlg')openExtra(s.xe);else if(ITEM[s.pr])openPrice(s.pr);sp=s.sp||sp;xe=s.xe||xe;dateTouched=s.dateTouched;FORM[s.d].forEach((i,j)=>$(i).value=s.f[j]);preview()};
self.claude?.hot?.ready?.(s=>{draft=s;if(live.size===COLS.length)restore()});

/* entries made in this browser before there were accounts */
const old=()=>{if(mode!=='account')return [];try{if(localStorage.getItem('seven-homes-moved'))return []}catch{return []}
  const a=Store.saved();return COLS.flatMap(c=>isO(a[c])?Object.entries(a[c]).filter(([id,x])=>/^[\w-]{1,80}$/.test(id)&&isO(x)).map(([id,x])=>[c+'/'+id,x]):[]).filter(([p])=>!db.has(p))};
const offerOld=()=>{const a=old(),e=$('bring');e.hidden=!a.length;if(!a.length)return;const n=a.filter(x=>x[0].startsWith('spends/')).length;
  e.innerHTML=`<p><b>This browser has ${a.length} ${a.length===1?'entry':'entries'} from before you had an account${n?`, including ${n} ${n===1?'payment':'payments'}`:''}.</b> Add them online so they show on every device.</p><div class="act"><button class="p" data-bring="yes">Add them</button><button data-bring="no">Leave them out</button></div>`};
const bring=async yes=>{const a=old();if(yes&&a.length&&!await writeAll(a,true))return;try{localStorage.setItem('seven-homes-moved','1')}catch{}$('bring').hidden=true;if(yes)toast(`${a.length} ${a.length===1?'entry':'entries'} added online.`)};
const signOut=async()=>{try{await Net.send('/api/session','DELETE',{});location.reload()}catch(e){toast(e.message)}};

/* start */
document.body.classList.add('on');enter();render();count();
(async()=>{
  const st=$('status'),say=t=>st.textContent=t;
  const timer=setTimeout(()=>say('Your saved data can’t be reached yet, so these figures may be out of date. The page will keep trying.'),10000);
  self.claude?.use?.('downloads').then(x=>dl=x).catch(()=>{});
  try{({db,where:mode}=await Store.open())}catch(e){clearTimeout(timer);say(`${e?.message||'Your saved entries could not be reached.'} Reload the page to try again.`);return}
  $('where').textContent=mode==='device'?'Your entries are saved in this browser on this device only. Back up often, and use Restore to move them to another device.':mode==='account'?`Signed in as ${Net.user.name}. Your entries are saved online and show on every device you sign in on.`:'';
  document.querySelector('[data-out]').hidden=mode!=='account';
  if(!db){clearTimeout(timer);say('Saving is not available here, because this browser is blocking storage. You can still read the plan.');return}
  for(const n of COLS)db.collection(n).onSnapshot(s=>{D[n]=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
    if(!s.metadata.fromCache&&!live.has(n)){live.add(n);if(live.size===COLS.length){clearTimeout(timer);say('');refresh();restore();offerOld();return}}refresh()},
    ()=>{clearTimeout(timer);live.delete(n);say('The connection to your saved data was lost. Reload the page to carry on.')});
})();
}
