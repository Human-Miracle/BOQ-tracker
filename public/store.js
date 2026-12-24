// Where entries are kept: the online database when signed in, otherwise this browser.
// Both offer the same small interface to app.js.
const Store={
  key:'seven-homes-v1',
  saved(){try{return JSON.parse(localStorage.getItem(this.key))||{}}catch{return {}}},
  local(){
    const read=()=>this.saved(), subs={};
    const snap=n=>({metadata:{fromCache:false},docs:Object.entries(read()[n]||{}).map(([id,v])=>({id,data:()=>v}))});
    const put=ch=>{const all=read(),hit=new Set;for(const [path,v] of ch){const [n,id]=path.split('/');all[n]??={};hit.add(n);if(v)all[n][id]=v;else delete all[n][id]}
      try{localStorage.setItem(this.key,JSON.stringify(all))}catch{throw {code:'quota_exceeded'}}for(const n of hit)subs[n]?.(snap(n))};
    addEventListener('storage',e=>{if(e.key===this.key||e.key===null)for(const n in subs)subs[n](snap(n))});
    return {batch:async ch=>put(ch),doc:p=>({set:async v=>put([[p,v]]),delete:async()=>put([[p,null]])}),collection:n=>({onSnapshot(f){subs[n]=f;f(snap(n))}})};
  },
  async remote(){
    const subs={};let all=await Net.get('/api/data'),busy=0,turn=0,seen=Date.now();
    const snap=n=>({metadata:{fromCache:false},docs:Object.entries(all[n]||{}).map(([id,v])=>({id,data:()=>v}))});
    const put=(path,v)=>{const [n,id]=path.split('/'),old=all[n]?.[id]??null;all[n]={...all[n]};if(v)all[n][id]=v;else delete all[n][id];return old};
    // The database may return fields in another order.
    const flat=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
    // Show the change at once, and put the old entry back if saving fails.
    const batch=async(ch,fresh)=>{const old=ch.map(([p,v])=>[p,put(p,v),v]),tell=()=>{for(const n of new Set(ch.map(c=>c[0].split('/')[0])))subs[n]?.(snap(n))};
      tell();busy++;turn++;
      try{await Net.send('/api/data','POST',{changes:ch,fresh})}
      catch(e){for(const [p,o,v] of old.reverse()){const [n,id]=p.split('/');if((all[n]?.[id]??null)===v)put(p,o)}tell();throw e}
      finally{busy--}};
    // Pick up what was entered on another phone or computer.
    const pull=async()=>{if(busy||document.hidden)return;const t=turn;let d;try{d=await Net.get('/api/data')}catch{return}
      if(busy||t!==turn)return;for(const n in subs)if(flat(d[n])!==flat(all[n])){all[n]=d[n];subs[n](snap(n))}};
    for(const e of ['pointerdown','keydown'])addEventListener(e,()=>seen=Date.now(),{passive:true});
    addEventListener('visibilitychange',()=>{seen=Date.now();pull()});addEventListener('focus',pull);addEventListener('online',pull);
    setInterval(()=>{if(Date.now()-seen<240000)pull()},45000);
    return {batch,has:p=>{const [n,id]=p.split('/');return !!all[n]?.[id]},pull,doc:p=>({set:v=>batch([[p,v]]),delete:()=>batch([[p,null]])}),collection:n=>({onSnapshot(f){subs[n]=f;f(snap(n))}})};
  },
  // {db, where:'account'|'device'|'none'}
  async open(){
    if(Net.user)return {db:await this.remote(),where:'account'};
    try{localStorage.setItem('seven-homes-test','1');localStorage.removeItem('seven-homes-test');return {db:this.local(),where:'device'}}catch{return {db:null,where:'none'}}
  }
};
