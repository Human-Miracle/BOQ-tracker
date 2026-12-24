{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=n=>'₦'+Math.round(n).toLocaleString('en-NG'), num=(n,d=2)=>(+n).toLocaleString('en-NG',{maximumFractionDigits:d});
const M=n=>{const a=Math.abs(n);return a>=999.95e6?'₦'+num(n/1e9,2)+'bn':a>=1e6?'₦'+num(n/1e6,1)+'m':a>=1e4?'₦'+num(n/1e3,0)+'k':N(n)};
const U=u=>({m2:'m²',m3:'m³',nr:'',sum:''}[u]??u), pc=x=>Math.round(x*100)+'%';
const parse=s=>{const m=String(s).replace(/[₦,\s]/g,'').match(/^(\d*\.?\d+)(k|m|bn)?$/i);return m?+(m[1]*({k:1e3,m:1e6,bn:1e9}[m[2]?.toLowerCase()]||1)).toFixed(2):NaN};
const today=()=>{const d=new Date;return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const day=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'No date'};
const COLS=['spends','extras','prices','ticks','issues','settings'];
const D=Object.fromEntries(COLS.map(c=>[c,{}]));
let R=calc(D), db=null, dl=null, live=new Set, block='both', q='', draft=null;
try{block=localStorage.getItem('block')||'both'}catch{}
const bs=()=>block==='both'?BL:[block];

/* saving */
const chains={};
const write=(path,data)=>{
  if(!db||live.size<COLS.length){toast('Not connected yet, so that was not saved. Try again in a moment.');return Promise.resolve(false)}
  const go=async()=>{const ref=db.doc(path),f=()=>data?ref.set(data):ref.delete();
    try{await f();return true}catch(e){
      if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,700+Math.random()*600));try{await f();return true}catch{}}
      toast(e?.code==='quota_exceeded'?'Storage is full, so that was not saved.':'That was not saved. Check your connection and try again.');return false}};
  return chains[path]=(chains[path]||Promise.resolve()).then(go);
};
let tt;const toast=(t,b,f)=>{const e=$('toast');e.hidden=false;e.firstChild.textContent=t;const k=e.lastChild;k.hidden=!b;k.textContent=b||'';k.onclick=()=>{e.hidden=true;f()};clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,b?9000:5000)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* shared pieces */
const TABS=[['overview','Overview'],['stages','Stages'],['spending','Spending'],['extra-costs','Extra costs'],['checks','Checks'],['selling-price','Selling price'],['materials','Materials']];
const diff=(spent,plan,done)=>{const d=spent-plan;if(d>.5)return `<span class="over">${M(d)} over${plan>0?` (${pc(d/plan)})`:''}</span>`;if(done&&spent>0)return d<-.5?`<span class="good">${M(-d)} saved</span>`:'On budget';return spent>0?`${M(-d)} left`:'Not started'};
// One block can be over while the total still looks fine, so name it.
const hid=(id,key)=>{const t=R.roll(bs(),[id]);if(bs().length<2||t.spent-t[key]>.5)return '';return bs().filter(b=>R.S[id][b].spent-R.S[id][b][key]>.5).map(b=>`Block ${b}: ${diff(R.S[id][b].spent,R.S[id][b][key],1)}`).join('<br>')};
const track=(spent,plan)=>{const mx=Math.max(spent,plan)||1,i=Math.min(spent,plan)/mx*100;return `<div class="track"><i style="width:${i}%"></i><i style="left:${i}%;width:${Math.max(0,spent-plan)/mx*100}%"></i></div>`};
const fig=(v,l,c='')=>`<div><b class="${c}">${v}</b><span>${l}</span></div>`;
const blockName=b=>b==='both'?'Both blocks':'Block '+b;
const itemName=x=>!x.item?'General':ITEM[x.item]?.n||R.X[x.item.slice(2)]?.name||'Removed cost';
const spendList=(ids,where)=>{const a=Object.entries(D.spends).filter(([,x])=>ids(x)).sort((a,b)=>(b[1].date||'').localeCompare(a[1].date||'')||(b[1].at||0)-(a[1].at||0));
  if(!a.length)return `<p class="m">${where}</p>`;
  return `<table class="stack"><thead><tr><th>For</th><th>Stage</th><th>Block</th><th>Paid to</th><th>Date</th><th class="n">Amount</th><th></th></tr></thead><tbody>${a.map(([id,x])=>`<tr><td>${esc(itemName(x))}${x.note?`<br><small class="m">${esc(x.note)}</small>`:''}</td><td data-l="Stage">${esc((STAGE[x.stage]||STAGE.s11).n)}</td><td data-l="Block">${blockName(x.block)}</td><td data-l="Paid to">${esc(x.who)}</td><td data-l="Date">${esc(day(x.date))}</td><td class="n" data-l="Amount"><b>${N(x.amount)}</b></td><td class="a"><button class="q" data-edit="${esc(id)}">Edit</button></td></tr>`).join('')}</tbody></table>`};

/* drawing: each part fills in as its stage progresses */
const drawing=()=>{
  const part=(s,b,col,d)=>{const p=R.S[s][b].prog;return `<path d="${d}" fill="${col}" fill-opacity="${p.toFixed(2)}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"><title>Block ${b}, ${STAGE[s].n}: ${pc(p)} done</title></path>`};
  const box=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}z`;
  const bld=(b,x,bays,fl,bw)=>{const g=290,fh=54,w=bays*bw,top=g-fl*fh;let wall='',fr='',win='',strip='',ft='';
    for(let f=0;f<fl;f++){const y=g-(f+1)*fh;fr+=box(x-3,y,w+6,6);for(let k=0;k<bays;k++){const X=x+k*bw;wall+=box(X+6,y+6,bw-6,fh-6);
      if(f===0){win+=box(X+14,g-34,15,34)+box(X+37,g-34,bw-46,18)}else win+=box(X+14,y+18,(bw-28)/2,22)+box(X+18+(bw-28)/2,y+18,(bw-28)/2,22)}}
    for(let k=0;k<=bays;k++){fr+=box(x+k*bw,top+6,6,fl*fh-6);ft+=box(x+k*bw-7,g+22,20,9)+box(x+k*bw,g+6,6,16)}
    strip=box(x+6,top+6,w-6,8)+(fl>2?box(x+6,top+6+fh,w-6,8):'');
    const pipe=x+w+16;
    return `<g opacity="${bs().includes(b)?1:.28}">`+part('s2',b,'#b9c2cd',ft+box(x-5,g,w+16,6))+part('s4',b,'#c9b8a2',wall)+part('s8',b,'#efe7da',wall)+part('s9',b,'#e39a1d',strip)+part('s3',b,'#98a4b3',fr)+part('s7',b,'#8fd0ee',win)+part('s5',b,'#d8432b',`M${x-12} ${top}L${x+22} ${top-32}H${x+w-16}L${x+w+18} ${top}z`)+part('s6',b,'#54c3a4',box(pipe,g-70,3,70)+box(pipe+19,g-70,3,70)+`M${pipe-3} ${g-70}v-24q14-9 28 0v24z`+box(pipe-1,g+10,24,16))+`<text x="${x+w/2}" y="346" fill="#fff" text-anchor="middle" font-size="15" font-weight="700">Block ${b}: ${HOMES[b]} × ${KIND[b]}</text></g>`};
  return `<svg viewBox="0 0 640 358" role="img" aria-label="Drawing of the two blocks. Parts fill with colour as stages are finished."><path d="M0 296H640" stroke="#fff" stroke-width="2"/><path d="M0 296H640V358H0z" fill="#0f2f69" fill-opacity=".55"/>${bld('A',22,3,2,64)}${bld('B',296,4,3,70)}</svg>`};

const missing=()=>MISSING.filter(m=>!D.issues['miss-'+m[0]]&&!Object.values(R.X).some(x=>x.k===m[0]));
/* views */
const V={
 overview(){const t=R.roll(bs()),homes=sum(bs(),b=>HOMES[b]),d=t.exp-t.bill,any=t.spent>0||t.ticks>0;
  const next=STAGES.filter(s=>s.do.length).flatMap(s=>s.do.flatMap(p=>bs().filter(b=>!D.ticks[`${s.id}-${p[0]}-${b}`]&&!R.S[s.id][b].done).map(b=>({s,p,b})))).reduce((a,x)=>{const o=a.find(y=>y.s===x.s&&y.p===x.p);o?o.b+=' and '+x.b:a.push({...x});return a},[]).slice(0,4);
  const open=ISSUES.filter(i=>!D.issues[i.id]?.state).length;
  const head=t.spent?`${M(t.spent)} spent, ${M(Math.max(0,t.exp-t.spent))} to go`:`${M(t.exp)} to finish ${homes} homes`;
  return {hero:`<div class="g"><div class="t"><h1>${head}</h1><p>${any?`Work is about ${pc(t.prog)} complete. The drawing fills in as you tick off steps.`:'Nothing is recorded yet. The drawing fills in as you tick off steps.'}</p><button class="p" data-spend>Record spending</button></div>${drawing()}</div>`,
  main:`<section><div class="figs">${fig(M(t.bill),'The bills said')}${fig(M(t.exp),'Expected final cost',d>.5?'over':'')}${fig(Math.abs(d)<1?'On budget':M(Math.abs(d)),d>1?'More than the bills':d<-1?'Less than the bills':'Compared with the bills',d>1?'over':d<-1?'good':'')}${fig(M(t.spent),'Spent so far')}${fig(pc(t.prog),'Work complete')}</div>
  ${open?`<p class="note">${open} points in the bills need checking, and some could change your total. <a href="#checks" style="color:inherit;font-weight:700">See the checks</a></p>`:''}</section>
  <section><h2>Budget and spending by stage</h2><div>${stageRows()}</div></section>
  <div class="two"><div><h2>What to do next</h2>${next.length?next.map(x=>`<a class="row" href="#stage-${x.s.id.slice(1)}"><div><b>${esc(x.p[1])}</b><br><span class="m">${x.s.n}, Block ${x.b}</span></div></a>`).join(''):'<p>Every step is ticked off.</p>'}</div>
  <div><h2>Latest spending</h2>${Object.entries(D.spends).filter(([,x])=>block==='both'||x.block===block||x.block==='both').sort((a,b)=>(b[1].at||0)-(a[1].at||0)).slice(0,4).map(([,x])=>`<div class="row"><div><b>${esc(itemName(x))}</b><br><span class="m">${esc((STAGE[x.stage]||STAGE.s11).n)}, ${esc(day(x.date))}</span></div><div class="r">${N(x.amount)}</div></div>`).join('')||'<p class="m">Nothing recorded yet. Add what you have already paid, starting with the largest amounts.</p>'}</div></div>`}},
 stages(){return {main:`<section><h1>What needs doing, stage by stage</h1><p class="m">Open a stage to see its steps, materials and every priced item. Some stages overlap on site.</p><div>${stageRows(1)}</div></section>`}},
 stage(id){const s=STAGE[id],t=R.roll(bs(),[id]),i=STAGES.indexOf(s),B=bs();
  const steps=(a,h)=>a.length?`<div><h2>${h}</h2><div>${a.map(p=>{const k=B.map(b=>`${id}-${p[0]}-${b}`);return `<div class="step ${k.every(x=>D.ticks[x])?'done':''}"><span>${esc(p[1])}</span><span class="act">${B.map((b,j)=>`<button class="tick" id="t-${k[j]}" data-tick="${k[j]}" aria-pressed="${!!D.ticks[k[j]]}" aria-label="Block ${b} done: ${esc(p[1])}">${D.ticks[k[j]]?'✓ ':''}${b}</button>`).join('')}</span></div>`}).join('')}</div></div>`:'';
  const mats=materials(R,[id]), ex=Object.values(R.X).filter(x=>x.stage===id);
  return {main:`<section><a href="#stages" style="color:var(--link);font-weight:600">All stages</a><div class="head"><h1>${s.n}</h1><div class="act"><button class="p" data-spend="${id}">Record spending</button><button data-extra="${id}">Add a cost</button></div></div><p style="max-width:65ch">${s.about}</p>
  <div class="figs">${fig(M(t.bill),'The bills said')}${Math.abs(t.plan-t.bill)>1?fig(M(t.plan),'Your plan now'):''}${fig(M(t.spent),'Spent so far')}${fig(diff(t.spent,t.bill||t.plan,t.done),t.bill?'Against the bills':'Against your plan')}${fig(M(t.exp),'Expected final cost')}</div>
  ${B.length>1&&t.spent?`<div>${B.map(b=>{const v=R.S[id][b],k=v.bill||v.plan;return `<div class="row"><div><b>Block ${b}</b><br><span class="m">${N(v.spent)} spent, ${v.bill?'the bill said':'you planned'} ${N(k)}</span></div><div class="r">${diff(v.spent,k,v.done)}</div><div class="full">${track(v.spent,k)}</div></div>`}).join('')}</div>`:track(t.spent,t.bill||t.plan)}
  <div class="act">${B.map(b=>{const v=R.S[id][b];return `<button data-tick="${id}-done-${b}" id="t-${id}-done-${b}" aria-pressed="${v.done}" class="tick">${v.done?'✓ ':''}Block ${b} ${v.done?'finished':'finished?'}</button>`}).join('')}<span class="m">Mark a block finished once everything is paid. The app then uses what you really spent.</span></div>
  ${B.some(b=>R.S[id][b].done&&!R.S[id][b].spent&&R.S[id][b].plan)?'<p class="note">This stage is marked finished with no spending recorded, so the plan amount is still used in your totals.</p>':''}</section>
  ${s.do.length?`<div class="two">${steps(s.do,'What to do')}${steps(s.ck,'Check before moving on')}</div>`:''}
  ${mats.length?`<section><h2>Main materials</h2>${matTable(mats)}</section>`:''}
  ${ex.length||id==='s11'?`<section><div class="head"><h2>Costs you added</h2></div>${extraTable(ex)}</section>`:''}
  ${itemsOf[id].length?`<section><h2>Every item in the bills</h2>${itemsOf[id].length>30?`<label>Find an item<input id="q" type="search" value="${esc(q)}" placeholder="Try pipe, switch or tile"></label>`:''}${itemTable(itemsOf[id])}</section>`:''}
  <section><h2>Spending in this stage</h2>${spendList(x=>(STAGE[x.stage]?x.stage:'s11')===id&&(block==='both'||x.block===block||x.block==='both'),'Nothing recorded for this stage yet.')}</section>
  <div class="head">${i?`<a href="#stage-${STAGES[i-1].id.slice(1)}" style="color:var(--link)">Previous: ${STAGES[i-1].n}</a>`:'<span></span>'}${STAGES[i+1]?`<a href="#stage-${STAGES[i+1].id.slice(1)}" style="color:var(--link)">Next: ${STAGES[i+1].n}</a>`:''}</div>`}},
 spending(){const f=x=>(block==='both'||x.block===block||x.block==='both')&&(!q||[itemName(x),x.who,x.note,(STAGE[x.stage]||STAGE.s11).n].join(' ').toLowerCase().includes(q.toLowerCase())),t=sum(Object.values(D.spends).filter(f),x=>x.amount);
  return {main:`<section><div class="head"><h1>${t?M(t)+' recorded':'Record your spending'}</h1><div class="act"><button class="p" data-spend>Record spending</button><button data-export>Download spreadsheet</button></div></div><p class="m">Payments for both blocks appear in full here. The app shares them out in the stage totals.</p><label>Find a payment<input id="q" type="search" value="${esc(q)}" placeholder="Supplier, item or note"></label>${spendList(f,q?'No payment matches that.':'Nothing recorded yet. Add what you have already paid, starting with the largest amounts.')}</section>`}},
 'extra-costs'(){const ex=Object.values(R.X),left=missing(),no=MISSING.filter(m=>D.issues['miss-'+m[0]]);
  return {main:`<section><div class="head"><h1>Costs the bills leave out</h1><button class="p" data-extra="s11">Add a cost</button></div><p class="m" style="max-width:65ch">Add what you expect each one to cost. They count towards your final cost and selling price straight away.</p>${extraTable(ex)}</section>
  ${left.length?`<section><h2>Not added yet</h2><div>${left.map(m=>`<div class="step"><span><b>${m[1]}</b><br><span class="m">${m[2]}</span></span><span class="act"><button data-miss="${m[0]}">Add</button><button class="q" data-issue="miss-${m[0]}" data-st="dismissed">Not needed</button></span></div>`).join('')}</div></section>`:''}${no.length?`<section><h2>Not needed</h2><div>${no.map(m=>`<div class="step"><span>${m[1]}</span><button data-issue="miss-${m[0]}">Undo</button></div>`).join('')}</div></section>`:''}`}},
 checks(){const g=[[],[]];for(const i of ISSUES)g[D.issues[i.id]?.state?1:0].push(i);
  const c=i=>{const st=D.issues[i.id]?.state,e=i.ch&&effect(i,D);return `<div class="card ${st?'off':''}"><div class="head"><h3>${i.t}</h3><span class="m">${blockName(i.b)}</span></div><p>${i.w}</p>${i.ch?`<p><b>${i.fix}.</b> ${Math.abs(e)>1?`Changes the plan by <b style="white-space:nowrap" class="${e>0?'over':'good'}">${e>0?'+':'−'}${N(Math.abs(e))}</b>.`:'A price you typed yourself is being used instead.'}</p>`:''}<div class="act">${st?`<b>${st==='accepted'?'Correction applied':'Checked, nothing changed'}</b><button data-issue="${i.id}">Undo</button>`:`${i.ch?`<button class="p" data-issue="${i.id}" data-st="accepted">Apply correction</button>`:''}<button data-issue="${i.id}" data-st="dismissed">${i.ch?'Leave as it is':'Mark as checked'}</button><a href="#stage-${i.s.slice(1)}" style="color:var(--link)">See stage</a>`}</div></div>`};
  return {main:`<section><h1>${g[0].length?`${g[0].length} things to check in the bills`:'Every point has been checked'}</h1><p class="m" style="max-width:65ch">Confirm these with your quantity surveyor before applying them. You can undo any of them.</p><div class="two">${g[0].map(c).join('')}</div></section>${g[1].length?`<section><h2>Dealt with</h2><div class="two">${g[1].map(c).join('')}</div></section>`:''}`}},
 'selling-price'(){const P=Object.fromEntries(BL.map(b=>[b,R.price(b)])),B=bs(),land=!missing().some(m=>m[0]==='land'),miss=missing();
  const set=R.set,inp=(k,l,h,money)=>`<label>${l}<input id="set-${k}" data-set="${k}" ${money?'data-money':''} inputmode="decimal" autocomplete="off" value="${set[k]==null?'':money?num(set[k]):esc(set[k])}">${h?`<small>${h}</small>`:''}</label>`;
  const card=b=>{const p=P[b];if(!p.ok)return `<div class="card"><h2>${KIND[b]} home</h2><p class="over">Profit and selling costs must add up to less than 100%.</p></div>`;
   const parts=[['c1','Building cost',p.cost-p.outside],['c2','Costs outside the bills',p.outside],['c3','Selling costs',p.sellCost],['c4','Your profit',p.recGain]];
   const mk=p.near?p.rec>p.near?`<p class="note">This is ${M(p.rec-p.near)} above the similar home you entered. Selling at that price would leave you ${p.near*(1-set.selling/100)-p.cost>=0?'a profit':'a loss'} of ${M(Math.abs(p.near*(1-set.selling/100)-p.cost))} per home.</p>`:`<p>This is ${p.near-p.rec<1?'the same as':M(p.near-p.rec)+' below'} the similar home you entered${p.near-p.rec<1?'':', so you may have room to ask for more'}.</p>`:'';
   return `<div class="card"><h2>${KIND[b]} home, Block ${b}</h2><div><span class="m">Recommended price</span><div class="big">${N(p.rec)}</div></div><div class="stk" aria-hidden="true">${parts.map(x=>`<i class="${x[0]}" style="width:${Math.max(0,x[2])/p.rec*100}%"></i>`).join('')}</div><div class="kv">${parts.map(x=>`<i class="${x[0]}"></i><span>${x[1]}</span><b>${M(x[2])}</b>`).join('')}</div><p>Break-even price: <b>${N(p.even)}</b>. Below this you lose money.</p>${mk}${p.ask?`<p>At your price of ${N(p.ask)}, you ${p.askGain>=0?'make':'lose'} <b class="${p.askGain>=0?'good':'over'}">${M(Math.abs(p.askGain))}</b> per home.</p>`:''}</div>`};
  const pr=b=>P[b].ask||P[b].rec,rev=sum(B,b=>pr(b)*HOMES[b]),cost=sum(B,b=>P[b].cost*HOMES[b]),sell=rev*set.selling/100;
  return {main:`<section><h1>What to sell each home for</h1>${miss.length?`<p class="note">${land?'':'<b>The land is not included yet, so these prices are too low.</b> '}${miss.length} ${miss.length===1?'cost is':'costs are'} still missing. <a href="#extra-costs" style="color:inherit;font-weight:700">Add them</a></p>`:''}<div class="two">${B.map(card).join('')}</div></section>
  ${B.every(b=>P[b].ok)?`<section><h2>If you sell ${B.length>1?'all seven':'every home in Block '+B[0]}</h2><div class="figs">${fig(M(rev),'Total sales')}${fig(M(cost),'Expected final cost')}${fig(M(sell),'Selling costs')}${fig(M(Math.abs(rev-sell-cost)),rev-sell-cost>=0?'Your profit':'Your loss',rev-sell-cost>=0?'good':'over')}</div><p class="m">Uses your own price where you typed one, and the recommended price where you did not.</p></section>`:''}
  <section><h2>Change the numbers</h2><div class="fields">${inp('profit','Profit you want (%)','Share of the selling price')}${inp('selling','Selling costs (%)','Agent and marketing')}<label>Share joint costs by<select id="set-share" data-set="share"><option value="cost" ${set.share!=='home'?'selected':''}>Building cost of each block</option><option value="home" ${set.share==='home'?'selected':''}>Number of homes</option></select><small>For land and other joint costs</small></label></div>
  <div class="fields">${B.map(b=>inp('near'+b,`Similar ${KIND[b]} nearby (₦)`,'What one sells for in the area',1)+inp('ask'+b,`Your ${KIND[b]} price (₦)`,'Leave empty to use ours',1)).join('')}</div></section>`}},
 materials(){return {main:`<section><h1>Materials for the whole job</h1><p class="m" style="max-width:65ch">Quantities come from the bills and your changes. Bags, bars and block counts are estimates for planning, so confirm them before ordering. Cement for blockwork, plaster and screed is not included. Costs are the bill amounts for that work and may include labour.</p>${matTable(materials(R,STAGES.map(s=>s.id)))}</section><section><h2>Find any item in the bills</h2><label>Search<input id="q" type="search" value="${esc(q)}" placeholder="Try door, pump or paint"></label>${q.length>1?itemTable(BOQ):'<p class="m">Type at least two letters.</p>'}</section>`}}
};
const stageRows=all=>STAGES.map(s=>{const t=R.roll(bs(),[s.id]),n=(s.do.length+s.ck.length)*bs().length;return `<a class="row" href="#stage-${s.id.slice(1)}"><div><h3>${s.n}</h3><span class="m">${t.plan||t.spent?`${M(t.spent)} spent of ${M(t.plan)}`:'Nothing added yet'}${all&&n?`. ${t.done?'Finished':`${t.ticks} of ${n} steps ticked`}`:''}</span></div><div class="r">${t.plan||t.spent?[hid(s.id,'plan'),diff(t.spent,t.plan,t.done)].filter(Boolean).join('<br>'):''}</div><div class="full">${track(t.spent,t.plan)}</div></a>`}).join('');
const matTable=a=>{const B=bs();let g='';a=a.filter(m=>B.some(b=>m.q[b])).sort((x,y)=>x.g.localeCompare(y.g));return `<table class="stack"><thead><tr><th>Material</th>${B.map(b=>`<th class="n">Block ${b}</th>`).join('')}${B.length>1?'<th class="n">Total</th>':''}<th>In practice</th></tr></thead><tbody>${a.map(m=>{const t=sum(B,b=>m.q[b]),h=m.g!==g?`<tr class="sec"><td colspan="5">${g=m.g}</td></tr>`:'';return h+`<tr><td>${m.n}</td>${B.map(b=>`<td class="n" data-l="Block ${b}">${num(m.q[b])} ${U(m.u)}</td>`).join('')}${B.length>1?`<td class="n" data-l="Total"><b>${num(t)} ${U(m.u)}</b></td>`:''}<td data-l="In practice">${m.h?m.h(t):''}</td></tr>`}).join('')}</tbody></table>`};
const extraTable=a=>a.length?`<table class="stack"><thead><tr><th>Cost</th><th>Stage</th><th>Block</th><th class="n">Expected</th><th class="n">Spent</th><th></th></tr></thead><tbody>${a.map(x=>{const sp=sum(BL,b=>x.spent[b]);return `<tr><td>${esc(x.name)}${x.note?`<br><small class="m">${esc(x.note)}</small>`:''}</td><td data-l="Stage">${STAGE[x.stage].n}</td><td data-l="Block">${blockName(x.block)}</td><td class="n" data-l="Expected"><b>${N(x.amount)}</b></td><td class="n" data-l="Spent">${sp?`${N(sp)}<br>${diff(sp,x.amount)}`:'₦0'}</td><td class="a"><button class="q" data-spend="${x.stage}" data-item="x:${esc(x.id)}" data-b="${x.block}">Spend</button><button class="q" data-xedit="${esc(x.id)}">Edit</button></td></tr>`}).join('')}</tbody></table>`:'<p class="m">You have not added any yet.</p>';
const itemTable=a=>{const B=bs();if(q)a=a.filter(i=>(i.n+' '+SECTIONS[i.e]).toLowerCase().includes(q.toLowerCase()));if(!a.length)return '<p class="m">No item matches that.</p>';let g=null;
  return `<table class="stack"><thead><tr><th>Item</th><th>Quantity and price</th><th class="n">Plan</th><th class="n">Spent</th><th></th></tr></thead><tbody>${a.map(i=>{const l=R.L[i.id],pl=sum(B,b=>l[b].plan),sp=sum(B,b=>R.isp[i.id]?.[b]||0),ch=B.some(b=>l[b].changed);
   const h=i.e!==g?`<tr class="sec"><td colspan="5">${SECTIONS[g=i.e]}</td></tr>`:'';
   return h+`<tr><td>${i.n}<br><small class="m">Bill ${B.map(b=>`${b} page 2/${i[b][3]}${i[b][4]?', '+(i[b][4].length>2?i[b][4]:'item '+i[b][4]):''}`).join('; ')}</small></td><td data-l="Quantity">${i.u==='sum'?'Lump sum':B.map(b=>`${B.length>1?b+': ':''}${num(l[b].q)} ${U(i.u)} at ${N(l[b].r)}`).join('<br>')}${ch?'<br><small class="over">Changed from the bill</small>':''}</td><td class="n" data-l="Plan">${N(pl)}</td><td class="n" data-l="Spent">${sp?`${N(sp)}<br>${diff(sp,pl)}`:'₦0'}</td><td class="a"><button class="q" data-spend="${stageOf[i.e]}" data-item="${i.id}">Spend</button><button class="q" data-price="${i.id}">Change</button></td></tr>`}).join('')}</tbody></table>`};

/* render, keeping the focused field as it was */
const route=()=>{const h=location.hash.slice(1),m=h.match(/^stage-(\d+)$/);return m&&STAGE['s'+m[1]]?['stage','s'+m[1]]:V[h]&&h!=='stage'?[h]:['overview']};
const render=()=>{
  const [v,a]=route(),x=V[v](a),f=document.activeElement,k=f?.id&&($('main').contains(f))?{id:f.id,v:f.value,s:f.selectionStart,e:f.selectionEnd}:null;
  $('nav').innerHTML=TABS.map(t=>`<a href="#${t[0]}" ${t[0]===(v==='stage'?'stages':v)?'aria-current="page"':''}>${t[1]}</a>`).join('');
  $('hero').innerHTML=x.hero?`<div class="w hero">${x.hero}</div>`:'';$('main').innerHTML=x.main;
  for(const b of document.querySelectorAll('[data-block]'))b.setAttribute('aria-pressed',b.dataset.block===block);
  if(k){const e=$(k.id);if(e){e.focus({preventScroll:true});if('value' in e&&e.tagName==='INPUT'){e.value=k.v;try{e.setSelectionRange(k.s,k.e)}catch{}}}}
};
let raf;const refresh=()=>{R=calc(D);cancelAnimationFrame(raf);raf=requestAnimationFrame(render)};

/* dialogs */
const stageOpts=STAGES.map(s=>`<option value="${s.id}">${s.n}</option>`).join('');$('spStage').innerHTML=$('exStage').innerHTML=stageOpts;
const fillItems=v=>{const s=$('spStage').value,ex=Object.values(R.X).filter(x=>x.stage===s);let g='';for(const e of STAGE[s].e)g+=`<optgroup label="${SECTIONS[e]}">${BOQ.filter(i=>i.e===e).map(i=>`<option value="${i.id}">${i.n}</option>`).join('')}</optgroup>`;
  $('spItem').innerHTML=`<option value="">The stage in general</option>${ex.length?`<optgroup label="Costs you added">${ex.map(x=>`<option value="x:${esc(x.id)}">${esc(x.name)}</option>`).join('')}</optgroup>`:''}${g}`;$('spItem').value=v||'';if($('spItem').selectedIndex<0)$('spItem').value=''};
let sp={},xe={},pr=null,dateTouched=false;
const preview=()=>{const a=parse($('spAmount').value),s=$('spStage').value,b=$('spBlock').value,it=$('spItem').value;
  if(!(a>0)){$('spPrev').hidden=true;return}$('spPrev').hidden=false;
  const D2={...D,spends:{...D.spends,[sp.id||'new']:{amount:a,stage:s,block:b,item:it}}},R2=calc(D2),B=b==='both'?BL:[b];
  const isX=it.startsWith('x:'),src=!it?null:isX?R2.X[it.slice(2)]:null;
  const pl=!it?R2.roll(B,[s]).bill||R2.roll(B,[s]).plan:sum(B,k=>isX?src?.plan[k]||0:R2.L[it][k].plan),n=!it?R2.roll(B,[s]).spent:sum(B,k=>isX?src?.spent[k]||0:R2.isp[it]?.[k]||0);
  $('spPrev').innerHTML=`After this: <b>${N(n)}</b> spent of ${N(pl)}. ${pl||n?diff(n,pl):''}`};
const openSpend=(o={})=>{sp={id:o.id};$('spT').textContent=o.id?'Edit spending':'Record spending';$('spStage').value=o.stage||'s2';$('spBlock').value=o.block||(block==='both'?'A':block);fillItems(o.item);$('spAmount').value=o.amount?num(o.amount):'';$('spDate').value=o.date||today();dateTouched=!!o.id;$('spWho').value=o.who||'';$('spNote').value=o.note||'';$('spErr').textContent='';$('spDel').hidden=!o.id;$('spMore').hidden=!!o.id;preview();$('spendDlg').open||$('spendDlg').showModal();$('spAmount').focus()};
const openExtra=(o={})=>{xe={id:o.id,k:o.k};$('exT').textContent=o.id?'Edit this cost':'Add a cost to the plan';$('exName').value=o.name||'';$('exAmount').value=o.amount?num(o.amount):'';$('exStage').value=o.stage||'s11';$('exBlock').value=o.block||'both';$('exNote').value=o.note||'';$('exErr').textContent='';$('exDel').hidden=!o.id;$('extraDlg').open||$('extraDlg').showModal();(o.name?$('exAmount'):$('exName')).focus()};
const openPrice=id=>{pr=id;const i=ITEM[id],l=R.L[id],B=bs(),lump=i.u==='sum';$('prSub').textContent=i.n+(U(i.u)?`, measured in ${U(i.u)}`:'');
  for(const b of BL){$('prQ'+b).value=num(l[b].q);$('prR'+b).value=num(l[b].r);$(`prQ${b}l`).hidden=lump||!B.includes(b);$(`prR${b}l`).hidden=!B.includes(b);$(`prR${b}l`).firstChild.textContent=`Block ${b} ${lump?'amount':'price each'} (₦)`}
  const k=matKey(i),n=k?BOQ.filter(j=>matKey(j)===k).length:0;$('prAllL').hidden=n<2;$('prAll').checked=false;$('prAllT').textContent=`Use the new price for all ${n} lines of ${k}`;$('prErr').textContent='';$('priceDlg').showModal()};
$('spendForm').onsubmit=async e=>{e.preventDefault();const more=e.submitter?.value==='more',a=parse($('spAmount').value);
  if(!(a>0)){$('spErr').textContent='Type the amount, for example 12,300,000 or 12.3m.';$('spAmount').focus();return}
  const id=sp.id||newId(),x={amount:a,stage:$('spStage').value,block:$('spBlock').value,item:$('spItem').value,date:dateTouched&&$('spDate').value?$('spDate').value:today(),who:$('spWho').value.trim(),note:$('spNote').value.trim(),at:D.spends[sp.id]?.at||Date.now()};
  sp.id=id;if(!await write('spends/'+id,x)){$('spErr').textContent='Not saved. Your entry is still here, so you can try again.';return}
  if(more)openSpend({stage:x.stage,block:x.block});else $('spendDlg').close();toast(`${N(a)} saved.`)};
$('spDel').onclick=async()=>{const id=sp.id,o={...D.spends[id]};if(await write('spends/'+id)){$('spendDlg').close();toast('Spending deleted.','Undo',()=>write('spends/'+id,o))}};
$('extraForm').onsubmit=async e=>{e.preventDefault();const n=$('exName').value.trim(),a=parse($('exAmount').value);
  if(!n||!(a>0)){$('exErr').textContent=!n?'Give this cost a name.':'Type the expected cost, for example 5,000,000 or 5m.';return}
  const x={name:n,amount:a,stage:$('exStage').value,block:$('exBlock').value,note:$('exNote').value.trim(),at:D.extras[xe.id]?.at||Date.now()};if(xe.k)x.k=xe.k;xe.id??=newId();
  if(await write('extras/'+xe.id,x)){$('extraDlg').close();toast(`${n} added to your plan.`)}else $('exErr').textContent='Not saved. Try again.'};
$('exDel').onclick=async()=>{const id=xe.id,o={...D.extras[id]};if(await write('extras/'+id)){$('extraDlg').close();toast('Cost deleted.','Undo',()=>write('extras/'+id,o))}};
$('priceForm').onsubmit=async e=>{e.preventDefault();const i=ITEM[pr],B=bs(),v={};
  for(const b of B){v[b]={q:parse($('prQ'+b).value),r:parse($('prR'+b).value)};if(!(v[b].q>=0&&v[b].r>=0)){$('prErr').textContent='Use numbers only, for example 2,800.';return}}
  let ok=true;const l=R.L[pr],jobs=[];for(const b of B){const o={...D.prices[pr+'-'+b]};if(v[b].q!==l[b].q)o.q=v[b].q;if(v[b].r!==l[b].r)o.r=v[b].r;if(Object.keys(o).length)jobs.push([pr+'-'+b,o]);
    if($('prAll').checked)for(const j of BOQ)if(j!==i&&matKey(j)===matKey(i))jobs.push([j.id+'-'+b,{...D.prices[j.id+'-'+b],r:v[b].r}])}
  $('prErr').textContent=jobs.length>4?'Saving…':'';for(const [k,o] of jobs)if(ok)ok=await write('prices/'+k,o);
  if(ok){$('priceDlg').close();toast('Plan updated.')}else $('prErr').textContent='Not everything was saved. Try again.'};
$('prReset').onclick=async()=>{for(const b of bs())if(D.prices[pr+'-'+b])await write('prices/'+pr+'-'+b);$('priceDlg').close();toast('Your typed changes to this item were removed.')};
$('spendForm').oninput=e=>{if(e.target.id==='spStage')fillItems();if(e.target.id==='spDate')dateTouched=true;preview()};
for(const i of ['spAmount','exAmount'])$(i).onblur=e=>{const n=parse(e.target.value);if(n>=0)e.target.value=num(n)};

/* spreadsheet */
const loadX=()=>window.XLSX?Promise.resolve():new Promise((y,n)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=y;s.onerror=n;document.head.append(s)});
const book=()=>{const W=XLSX.utils.book_new(),add=(n,r,w)=>{const s=XLSX.utils.aoa_to_sheet(r);s['!cols']=w.map(wch=>({wch}));XLSX.utils.book_append_sheet(W,s,n)},r=x=>Math.round(x*100)/100;
  add('Stages',[['Stage','Block','Bill','Plan now','Spent','Spent minus bill','Expected final cost','Finished'],...STAGES.flatMap(s=>BL.map(b=>{const v=R.S[s.id][b];return [s.n,b,r(v.bill),r(v.plan),r(v.spent),r(v.spent-v.bill),r(v.exp),v.done?'Yes':'No']}))],[34,7,16,16,16,18,20,9]);
  add('Spending',[['Date','Stage','Block','For','Paid to','Note','Amount'],...Object.values(D.spends).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(x=>[x.date,(STAGE[x.stage]||STAGE.s11).n,x.block,itemName(x),x.who,x.note,x.amount])],[12,30,8,44,24,30,16]);
  add('Extra costs',[['Cost','Stage','Block','Expected','Spent','Note'],...Object.values(R.X).map(x=>[x.name,STAGE[x.stage].n,x.block,x.amount,r(x.spent.A+x.spent.B),x.note])],[34,30,8,16,16,30]);
  add('Bill items',[['Section','Item','Block','Quantity','Unit','Price each','Bill amount','Plan now','Spent'],...BOQ.flatMap(i=>BL.map(b=>{const l=R.L[i.id][b];return [SECTIONS[i.e],i.n,b,l.q,U(i.u),l.r,l.bill,r(l.plan),r(R.isp[i.id]?.[b]||0)]}))],[28,54,7,11,8,14,16,16,16]);
  add('Selling price',[['Home','Cost per home','Break-even','Recommended','Profit per home','Your price'],...BL.map(b=>{const p=R.price(b);return [KIND[b]+' (Block '+b+')',r(p.cost),r(p.even),p.ok?p.rec:'',p.ok?r(p.recGain):'',p.ask||'']})],[20,18,18,18,18,18]);
  return XLSX.write(W,{type:'array',bookType:'xlsx'})};
const exportX=async()=>{if(!dl)return toast('Downloads are not available in this view. Open the page in a browser.');try{await loadX();await dl.save({filename:`build-tracker-${today()}.xlsx`,data:book()});toast('Spreadsheet saved.')}catch(e){if(e?.code!=='declined')toast('The spreadsheet could not be saved. Try again, or open the page in a browser.')}};

/* events */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('close' in d)b.closest('dialog').close();
  else if(d.block){block=d.block;try{localStorage.setItem('block',block)}catch{}render()}
  else if('spend' in d)openSpend({stage:d.spend||undefined,item:d.item,block:d.b});
  else if(d.edit&&D.spends[d.edit])openSpend({...D.spends[d.edit],id:d.edit});
  else if('extra' in d)openExtra({stage:d.extra});
  else if(d.xedit&&D.extras[d.xedit])openExtra({...D.extras[d.xedit],id:d.xedit});
  else if(d.miss){const m=MISSING.find(x=>x[0]===d.miss);openExtra({name:m[1],k:m[0]})}
  else if(d.price)openPrice(d.price);
  else if(d.tick)write('ticks/'+d.tick,D.ticks[d.tick]?null:{at:Date.now()});
  else if(d.issue)write('issues/'+d.issue,d.st?{state:d.st,at:Date.now()}:null);
  else if('export' in d)exportX()});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;render()}});
document.addEventListener('change',e=>{const k=e.target.dataset?.set;if(!k)return;const s={...D.settings.main},t=e.target;
  if(k==='share')s.share=t.value;else if(!t.value.trim()&&t.dataset.money!=null)delete s[k];else{const n=parse(t.value.replace('%',''));if(!(n>=0)||(t.dataset.money==null&&n>=100)){toast(t.dataset.money!=null?'Type a price, for example 150m.':'Type a percentage from 0 to 99.');return}s[k]=n;t.value=num(n)}
  write('settings/main',s)});
addEventListener('hashchange',()=>{q='';document.activeElement?.blur();render();scrollTo(0,0)});

/* keep an open form through a page update */
const FORM={spendDlg:['spAmount','spStage','spBlock','spItem','spDate','spWho','spNote'],extraDlg:['exName','exAmount','exStage','exBlock','exNote'],priceDlg:['prQA','prRA','prQB','prRB']};
self.claude?.hot?.snapshot(()=>{const d=Object.keys(FORM).find(k=>$(k).open);return d?{d,sp,xe,pr,dateTouched,f:FORM[d].map(i=>$(i).value)}:{}});
const restore=()=>{const s=draft;draft=null;if(!s?.d)return;if(s.d==='spendDlg'){openSpend({...s.sp,stage:s.f[1]});fillItems(s.f[3])}else if(s.d==='extraDlg')openExtra(s.xe);else if(ITEM[s.pr])openPrice(s.pr);sp=s.sp||sp;xe=s.xe||xe;dateTouched=s.dateTouched;FORM[s.d].forEach((i,j)=>$(i).value=s.f[j]);preview()};
self.claude?.hot?.ready?.(s=>{draft=s;if(live.size===COLS.length)restore()});

/* start */
render();
(async()=>{
  const st=$('status'),say=t=>st.innerHTML=t?`<div class="w">${t}</div>`:'';
  say('Loading your saved spending…');
  const timer=setTimeout(()=>say('Your saved data can’t be reached yet, so the figures below may be out of date. The page will keep trying.'),10000);
  const c=self.claude;c?.use?.('downloads').then(x=>dl=x).catch(()=>{});
  db=await c?.use?.('db').catch(()=>null)??null;
  if(!db){clearTimeout(timer);say('Saving is not available here. Open this page on claude.ai while signed in. You can still read the plan.');return}
  for(const n of COLS)db.collection(n).onSnapshot(s=>{D[n]=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
    if(!s.metadata.fromCache&&!live.has(n)){live.add(n);if(live.size===COLS.length){clearTimeout(timer);say('');refresh();restore();return}}refresh()},
    ()=>{clearTimeout(timer);live.delete(n);say('The connection to your saved data was lost. Reload the page to carry on.')});
})();
}
