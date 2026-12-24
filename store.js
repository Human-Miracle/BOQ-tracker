// Where entries are kept. On claude.ai that is the page's own database.
// Anywhere else (such as Vercel) it is this browser, with the same small interface.
const Store={
  key:'seven-homes-v1',
  local(){
    const read=()=>{try{return JSON.parse(localStorage.getItem(this.key))||{}}catch{return {}}}, subs={};
    const snap=n=>({metadata:{fromCache:false},docs:Object.entries(read()[n]||{}).map(([id,v])=>({id,data:()=>v}))});
    const put=(path,v)=>{const [n,id]=path.split('/'),all=read();all[n]??={};if(v)all[n][id]=v;else delete all[n][id];
      try{localStorage.setItem(this.key,JSON.stringify(all))}catch{throw {code:'quota_exceeded'}}subs[n]?.(snap(n))};
    addEventListener('storage',e=>{if(e.key===this.key||e.key===null)for(const n in subs)subs[n](snap(n))});
    return {doc:p=>({set:async v=>put(p,v),delete:async()=>put(p,null)}),collection:n=>({onSnapshot(f){subs[n]=f;f(snap(n))}})};
  },
  // {db, where:'cloud'|'device'|'none'}
  async open(){
    if(!self.claude?.use){try{localStorage.setItem('seven-homes-test','1');localStorage.removeItem('seven-homes-test');return {db:this.local(),where:'device'}}catch{return {db:null,where:'none'}}}
    const db=await self.claude.use('db').catch(()=>null);return {db,where:db?'cloud':'none'};
  }
};
